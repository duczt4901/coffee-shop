<?php
/**
 * Plugin Name: Là Vườn – Đồng bộ tra cứu đơn hàng
 * Description: Đồng bộ trạng thái và chi tiết đơn WooCommerce với Worker Là Vườn qua REST có xác thực.
 * Version: 1.1.0
 */

namespace LaVuon\OrderSync;

defined( 'ABSPATH' ) || exit;

const NUMBER_KEY = '_lavuon_order_number';

// Keep the database ID for REST URLs, payments and relations. Woo renders this
// number in its order list, customer emails and order details.
add_filter( 'woocommerce_order_number', static function ( $original, $order ) {
    $number = (string) $order->get_meta( NUMBER_KEY, true, 'edit' );
    return preg_match( '/^[0-9]{10,25}$/D', $number ) ? $number : $original;
}, 20, 2 );

foreach ( array( 'woocommerce_shop_order_search_fields', 'woocommerce_order_table_search_query_meta_keys' ) as $hook ) {
    add_filter( $hook, static function ( $fields ) {
        $fields[] = NUMBER_KEY;
        return $fields;
    } );
}

function table_name() {
    global $wpdb;
    return $wpdb->prefix . 'lavuon_order_changes';
}

register_activation_hook( __FILE__, static function () {
    global $wpdb;
    $table = table_name();
    $created = $wpdb->query( "CREATE TABLE IF NOT EXISTS {$table} (
        revision bigint unsigned NOT NULL AUTO_INCREMENT,
        order_id bigint unsigned NOT NULL,
        PRIMARY KEY (revision),
        UNIQUE KEY order_id (order_id)
    ) ENGINE=InnoDB" );
    if ( false === $created ) {
        wp_die( 'Không thể tạo bảng đồng bộ đơn hàng.' );
    }
    update_option( 'lavuon_sync_seed', 1, false );
} );

// Only the latest revision per order is needed. Keep deleted IDs as tombstones.
function changed( $id ) {
    global $wpdb;
    if ( $id && false === $wpdb->replace( table_name(), array( 'order_id' => absint( $id ) ), array( '%d' ) ) ) {
        update_option( 'lavuon_sync_seed', 1, false );
        error_log( 'lavuon_order_sync_index_failed' );
    }
}

foreach ( array( 'trash_order', 'untrash_order', 'delete_order', 'order_refunded', 'saved_order_items' ) as $event ) {
    add_action( 'woocommerce_' . $event, __NAMESPACE__ . '\\changed', 100 );
}
add_action( 'woocommerce_after_order_object_save', static function ( $order ) {
    if ( 'shop_order' === $order->get_type() ) {
        changed( $order->get_id() );
    }
}, 100 );
add_action( 'woocommerce_refund_deleted', static function ( $refund_id, $id ) { changed( $id ); }, 100, 2 );

// Cover orders created before activation, in small pages on authenticated polls.
function seed() {
    $page = (int) get_option( 'lavuon_sync_seed', 0 );
    if ( ! $page ) {
        return;
    }
    $ids = wc_get_orders( array(
        'type' => 'shop_order', 'limit' => 25, 'page' => $page,
        'return' => 'ids', 'orderby' => 'ID', 'order' => 'ASC',
    ) );
    global $wpdb;
    if ( $ids ) {
        $values = implode( ',', array_map( static function ( $id ) { return '(' . absint( $id ) . ')'; }, $ids ) );
        if ( false === $wpdb->query( 'REPLACE INTO ' . table_name() . " (order_id) VALUES {$values}" ) ) {
            throw new \RuntimeException( 'seed' );
        }
    }
    update_option( 'lavuon_sync_seed', count( $ids ) === 25 ? $page + 1 : 0, false );
}

function phone( $order ) {
    return preg_replace( '/^\+84/', '0', preg_replace( '/[\s.()-]/', '', $order->get_billing_phone() ) );
}

// Storefront codes are independent. This second credential also covers phone and historical orders.
function code( $order ) {
    return strtoupper( substr( hash_hmac( 'sha256', 'lavuon-lookup:' . $order->get_id() . ':' . phone( $order ), wp_salt( 'auth' ) ), 0, 24 ) );
}

function visible( $order ) {
    return $order && 'shop_order' === $order->get_type() && 'VND' === $order->get_currency()
        && ! in_array( $order->get_status(), array( 'trash', 'auto-draft', 'checkout-draft', 'draft' ), true )
        && preg_match( '/^0[35789][0-9]{8}$/D', phone( $order ) );
}

add_action( 'woocommerce_admin_order_data_after_order_details', static function ( $order ) {
    if ( current_user_can( 'edit_shop_orders' ) && current_user_can( 'read_private_shop_orders' ) && visible( $order ) ) {
        echo '<p class="form-field form-field-wide"><strong>Mã tra cứu cấp lại</strong><br><code>'
            . esc_html( implode( '-', str_split( code( $order ), 4 ) ) )
            . '</code><br>Chỉ cung cấp sau khi xác minh người đặt.</p>';
    }
} );

function snapshot( $row ) {
    $id = (int) $row->order_id;
    $order = wc_get_order( $id );
    $key = array( 'id' => $id, 'revision' => (int) $row->revision );
    if ( ! visible( $order ) ) {
        return $key + array( 'deleted' => true );
    }
    $items = array();
    foreach ( $order->get_items() as $item ) {
        $items[] = array(
            'name' => wp_strip_all_tags( $item->get_name() ),
            'quantity' => (int) $item->get_quantity(),
            'amount' => (int) round( $item->get_total() + $item->get_total_tax() ),
        );
    }
    $modified = $order->get_date_modified() ?: $order->get_date_created();
    return $key + array(
        'reference' => (string) $order->get_meta( 'lavuon_reference' ),
        'phone' => phone( $order ), 'code' => code( $order ),
        'details' => array(
            'number' => (string) $order->get_order_number(),
            'status' => (string) $order->get_status(),
            'updated' => $modified ? $modified->getTimestamp() : time(),
            'items' => $items,
            'shipping' => (int) round( $order->get_shipping_total() + $order->get_shipping_tax() ),
            'total' => (int) round( $order->get_total() ),
            'refunded' => (int) round( $order->get_total_refunded() ),
        ),
    );
}

function poll( $request ) {
    global $wpdb;
    $table = table_name();
    try {
        if ( ! function_exists( 'wc_get_orders' ) ) {
            throw new \RuntimeException( 'woo' );
        }
        seed();
        $head = (int) $wpdb->get_var( "SELECT MAX(revision) FROM {$table}" );
        if ( $wpdb->last_error ) {
            throw new \RuntimeException( 'head' );
        }
        $changes = array();
        $after = $request->get_param( 'after' );
        if ( null !== $after && $head > (int) $after ) {
            $rows = $wpdb->get_results( $wpdb->prepare(
                "SELECT revision,order_id FROM {$table} WHERE revision > %d AND revision <= %d ORDER BY revision LIMIT 20",
                (int) $after, $head
            ) );
            if ( $wpdb->last_error ) {
                throw new \RuntimeException( 'changes' );
            }
            $changes = array_map( __NAMESPACE__ . '\\snapshot', $rows );
        }
        $response = new \WP_REST_Response( array( 'version' => 1, 'revision' => $head, 'changes' => $changes ) );
        $response->header( 'Cache-Control', 'private, no-store' );
        return $response;
    } catch ( \Throwable $e ) {
        return new \WP_Error( 'lavuon_sync_unavailable', 'Sync unavailable.', array( 'status' => 503 ) );
    }
}

add_action( 'rest_api_init', static function () {
    // Reconcile previously accepted storefront orders only. A retry after a lost
    // reply must not change an existing number, fire order emails or create an order.
    register_rest_route( 'wc/v3', '/lavuon-order-numbers', array(
        'methods' => 'POST',
        'permission_callback' => static function () {
            return current_user_can( 'edit_shop_orders' ) && current_user_can( 'read_private_shop_orders' );
        },
        'callback' => static function ( $request ) {
            $rows = $request->get_param( 'orders' );
            if ( ! is_array( $rows ) || count( $rows ) > 10 ) {
                return new \WP_Error( 'lavuon_invalid_orders', 'Invalid batch.', array( 'status' => 400 ) );
            }
            $saved = array();
            foreach ( $rows as $row ) {
                $id = absint( $row['woo_id'] ?? 0 );
                $ref = $row['reference'] ?? '';
                $number = $row['number'] ?? '';
                if ( ! $id || ! is_string( $ref ) || ! wp_is_uuid( $ref ) || ! is_string( $number )
                    || ! preg_match( '/^[0-9]{10,25}$/D', $number ) || ! current_user_can( 'edit_shop_order', $id ) ) {
                    continue;
                }
                $order = wc_get_order( $id );
                if ( ! $order || 'shop_order' !== $order->get_type() || $ref !== $order->get_meta( 'lavuon_reference' ) ) {
                    continue;
                }
                if ( '' === $order->get_meta( NUMBER_KEY ) ) {
                    $order->update_meta_data( NUMBER_KEY, $number );
                    $order->save_meta_data();
                    $order->read_meta_data( true );
                    changed( $id );
                }
                if ( $number === $order->get_meta( NUMBER_KEY ) ) {
                    $saved[] = $id;
                }
            }
            return new \WP_REST_Response( array( 'saved' => $saved ), 200, array( 'Cache-Control' => 'private, no-store' ) );
        },
    ) );
    register_rest_route( 'wc/v3', '/lavuon-sync', array(
        'methods' => 'GET',
        'permission_callback' => static function () {
            return current_user_can( 'edit_shop_orders' ) && current_user_can( 'read_private_shop_orders' );
        },
        'callback' => __NAMESPACE__ . '\\poll',
        'args' => array( 'after' => array( 'type' => 'integer', 'minimum' => 0 ) ),
    ) );
} );
