<?php
/**
 * Plugin Name: Là Vườn – Woo REST order guard
 * Description: Install as a must-use plugin. Applies only to tagged storefront orders.
 */

defined( 'ABSPATH' ) || exit;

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

    // Serialize this storefront's writes through Woo's synchronous on-hold stock reduction.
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
