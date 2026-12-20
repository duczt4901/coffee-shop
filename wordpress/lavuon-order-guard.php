<?php
/**
 * Plugin Name: Là Vườn – Woo REST order guard
 * Description: Protect storefront references and register the seller review status.
 * Version: 2.0.0
 */

defined( 'ABSPATH' ) || exit;

// Woo validates the requested REST status before dispatch. Without this plugin the
// review status is unavailable, so a new Worker cannot silently bypass the claim.
add_filter( 'woocommerce_register_shop_order_post_statuses', static function ( $statuses ) {
    $statuses['wc-lavuon-review'] = array(
        'label'                     => 'Chờ cửa hàng xác nhận',
        'public'                    => false,
        'exclude_from_search'       => false,
        'show_in_admin_all_list'    => true,
        'show_in_admin_status_list' => true,
        'label_count'               => _n_noop( 'Chờ cửa hàng xác nhận (%s)', 'Chờ cửa hàng xác nhận (%s)' ),
    );
    return $statuses;
} );
add_filter( 'wc_order_statuses', static function ( $statuses ) {
    $statuses['wc-lavuon-review'] = 'Chờ cửa hàng xác nhận';
    return $statuses;
} );

// Read the authoritative claim, never a cached search result. Old timestamps and
// interrupted writes stay claimed until reconciled, even when no order is visible.
add_action( 'rest_api_init', static function () {
    register_rest_route( 'wc/v3', '/lavuon-requests/(?P<reference>[0-9a-f-]{36})', array(
        'methods' => 'GET',
        'permission_callback' => static function () {
            return current_user_can( 'edit_shop_orders' ) && current_user_can( 'read_private_shop_orders' );
        },
        'callback' => static function ( $request ) {
            global $wpdb;
            $ref = $request->get_url_params()['reference'];
            if ( ! wp_is_uuid( $ref ) || ! function_exists( 'wc_get_order' ) ) {
                return new WP_Error( 'lavuon_bad_probe', 'Unavailable.', array( 'status' => 503 ) );
            }
            $marker = $wpdb->get_var( $wpdb->prepare(
                "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s",
                'lavuon_ref_' . $ref
            ) );
            if ( $wpdb->last_error ) {
                return new WP_Error( 'lavuon_probe_failed', 'Unavailable.', array( 'status' => 503 ) );
            }
            $reply = array( 'version' => 2, 'reference' => $ref, 'state' => 'claimed' );
            if ( null === $marker ) {
                $reply['state'] = 'available';
            } elseif ( preg_match( '/^created:([0-9]+)$/', $marker, $match ) ) {
                $order = wc_get_order( (int) $match[1] );
                $reply['state'] = 'review';
                if ( $order && $ref === $order->get_meta( 'lavuon_reference' )
                    && 'cod' === $order->get_payment_method() && 'lavuon-review' === $order->get_status()
                    && ! $order->get_date_paid() ) {
                    $reply['state'] = 'created';
                    $reply['id'] = $order->get_id();
                }
            } elseif ( 'stock' === $marker ) {
                $reply['state'] = 'review';
            }
            $response = new WP_REST_Response( $reply );
            $response->header( 'Cache-Control', 'private, no-store' );
            return $response;
        },
    ) );
} );

// WordPress has already authenticated the request and checked route permissions.
add_filter( 'rest_dispatch_request', static function ( $result, $request, $route, $handler ) {
    if ( null !== $result ) {
        return $result;
    }
    $path = untrailingslashit( $request->get_route() );
    if ( '/wc/v3/payment_gateways/cod' === $path && 'GET' === $request->get_method() ) {
        header( 'X-Lavuon-Order-Guard: 1' );
    }
    if ( '/wc/v3/orders' !== $path || 'POST' !== $request->get_method() ) {
        return null;
    }
    $refs = array_filter( (array) $request['meta_data'], static fn( $item ) => 'lavuon_reference' === ( $item['key'] ?? null ) );
    if ( ! $refs ) {
        return null;
    }
    $ref = reset( $refs )['value'] ?? null;
    if ( 1 !== count( $refs ) || ! is_string( $ref ) || ! wp_is_uuid( $ref ) ) {
        return new WP_Error( 'lavuon_bad_reference', 'Invalid reference.', array( 'status' => 400 ) );
    }

    // One atomic claim using the unique option_name index. Never release on timeout or cancellation.
    global $wpdb;
    $claimed = $wpdb->query( $wpdb->prepare(
        "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %s, 'no')",
        'lavuon_ref_' . strtolower( $ref ), gmdate( 'c' )
    ) );
    if ( 1 !== $claimed ) {
        return new WP_Error( 'lavuon_reference_unconfirmed', 'Check order reference.', array( 'status' => 409 ) );
    }

    // The review status does not reserve stock. Check availability before creating a request.
    if ( 'lavuon-review' === $request['status'] ) {
        if ( '2' !== $request->get_header( 'X-Lavuon-Guard' ) ) {
            return null; // Preserve the legacy synchronous client during rollout.
        }
        $key = 'lavuon_ref_' . strtolower( $ref );
        $needed = array();
        foreach ( $request['line_items'] as $item ) {
            $product = wc_get_product( ( $item['variation_id'] ?? 0 ) ?: $item['product_id'] );
            $valid = $product && $product->is_in_stock() && $product->is_purchasable()
                && ( empty( $item['variation_id'] ) || $product->get_parent_id() === (int) $item['product_id'] );
            if ( $valid && $product->managing_stock() ) {
                $id = $product->get_stock_managed_by_id();
                $needed[ $id ] = ( $needed[ $id ] ?? 0 ) + $item['quantity'];
                $valid = $product->get_stock_quantity() - wc_get_held_stock_quantity( $product ) >= $needed[ $id ];
            }
            if ( ! $valid ) {
                $wpdb->update( $wpdb->options, array( 'option_value' => 'stock' ), array( 'option_name' => $key ) );
                return new WP_Error( 'lavuon_stock_changed', 'Stock changed.', array( 'status' => 409 ) );
            }
        }
        $created = call_user_func( $handler['callback'], $request );
        if ( $created instanceof WP_REST_Response && 201 === $created->get_status() ) {
            $id = absint( $created->get_data()['id'] ?? 0 );
            if ( $id ) {
                $wpdb->update( $wpdb->options, array( 'option_value' => 'created:' . $id ), array( 'option_name' => $key ) );
            }
        }
        return $created;
    }

    // Keep the old Worker safe during rollout and rollback of on-hold orders.
    $lock = 'lavuon_' . md5( DB_NAME . ':' . $wpdb->prefix );
    if ( '1' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 5)', $lock ) ) ) {
        return new WP_Error( 'lavuon_busy', 'Cannot lock stock.', array( 'status' => 503 ) );
    }
    try {
        $needed = array();
        foreach ( $request['line_items'] as $item ) {
            $product = wc_get_product( ( $item['variation_id'] ?? 0 ) ?: $item['product_id'] );
            if ( ! $product || ! $product->is_in_stock() || ! $product->is_purchasable() ) {
                return new WP_Error( 'lavuon_stock_changed', 'Stock changed.', array( 'status' => 409 ) );
            }
            if ( $product->managing_stock() ) {
                $id = $product->get_stock_managed_by_id();
                $needed[ $id ] = ( $needed[ $id ] ?? 0 ) + $item['quantity'];
                if ( $product->get_stock_quantity() - wc_get_held_stock_quantity( $product ) < $needed[ $id ] ) {
                    return new WP_Error( 'lavuon_stock_changed', 'Stock changed.', array( 'status' => 409 ) );
                }
            }
        }
        return call_user_func( $handler['callback'], $request );
    } finally {
        $wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
    }
}, PHP_INT_MAX, 4 );
