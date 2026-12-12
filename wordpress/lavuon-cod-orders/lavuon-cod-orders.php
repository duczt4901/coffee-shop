<?php
/**
 * Plugin Name: La Vuon COD Orders
 * Description: Receive COD orders from the La Vuon storefront.
 * Version: 1.1.3
 * Requires Plugins: woocommerce
 * Requires PHP: 7.4
 */

namespace LaVuon\COD;

use Automattic\WooCommerce\Checkout\Helpers\ReserveStock;
use Automattic\WooCommerce\Utilities\FeaturesUtil;
use Automattic\WooCommerce\Utilities\OrderUtil;

defined( 'ABSPATH' ) || exit;

const SOURCE = 'lavuon-cod';
const FINALIZE_HOOK = 'lavuon_cod_finalize_orders';
const DEFAULT_FREE_SHIPPING_THRESHOLD = 500000;
const POLICY_OPTION = 'lavuon_cod_policy';

function shipping_amount( $value, $max ) {
	if ( ! is_string( $value ) && ! is_int( $value ) ) {
		return false;
	}
	$value = trim( (string) $value );
	if ( $value === '' ) {
		return null;
	}
	return preg_match( '/^[0-9]+$/D', $value ) && (float) $value <= $max ? (int) $value : false;
}

function policy_settings() {
	$settings = get_option( POLICY_OPTION );
	if ( is_array( $settings ) ) {
		return $settings;
	}
	$cod = get_option( 'woocommerce_cod_settings', array() );
	return array(
		'lavuon_storefront_enabled'      => $cod['lavuon_storefront_enabled'] ?? 'no',
		'lavuon_free_shipping_threshold' => $cod['lavuon_free_shipping_threshold'] ?? (string) DEFAULT_FREE_SHIPPING_THRESHOLD,
		'lavuon_shipping_fee'            => $cod['lavuon_shipping_fee'] ?? '',
	);
}

function sanitize_policy( $settings ) {
	$threshold = shipping_amount( $settings['lavuon_free_shipping_threshold'] ?? '', 1000000000 );
	$fee       = shipping_amount( $settings['lavuon_shipping_fee'] ?? '', 1000000 );
	if ( $threshold === false || $fee === false ) {
		add_settings_error( POLICY_OPTION, 'lavuon_invalid_shipping', 'Phí và ngưỡng giao hàng phải là số nguyên không âm trong khoảng hiển thị.' );
		return policy_settings();
	}
	return array(
		'lavuon_storefront_enabled'      => ( $settings['lavuon_storefront_enabled'] ?? '' ) === 'yes' ? 'yes' : 'no',
		'lavuon_free_shipping_threshold' => (string) $threshold,
		'lavuon_shipping_fee'            => (string) $fee,
	);
}

add_action( 'admin_init', static function () {
	register_setting( POLICY_OPTION, POLICY_OPTION, array(
		'type'              => 'array',
		'sanitize_callback' => __NAMESPACE__ . '\\sanitize_policy',
	) );
} );
add_filter( 'option_page_capability_' . POLICY_OPTION, static function () { return 'manage_woocommerce'; } );
add_action( 'admin_menu', static function () {
	add_submenu_page( 'woocommerce', 'Đặt hàng Là Vườn', 'Đặt hàng Là Vườn', 'manage_woocommerce', 'lavuon-cod-orders', __NAMESPACE__ . '\\render_policy_settings' );
} );

function render_policy_settings() {
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		return;
	}
	$settings = policy_settings();
	?>
	<div class="wrap">
		<h1>Đặt hàng Là Vườn</h1>
		<p>Cấu hình dưới đây áp dụng cho lavuon.cafe. Bật <a href="<?php echo esc_url( admin_url( 'admin.php?page=wc-settings&tab=checkout&section=cod' ) ); ?>">Thanh toán khi nhận hàng</a> trong WooCommerce để nhận đơn COD.</p>
		<p>Quản lý người nhận tại <a href="<?php echo esc_url( admin_url( 'admin.php?page=wc-settings&tab=email' ) ); ?>">Email đơn hàng WooCommerce</a>.</p>
		<?php settings_errors(); ?>
		<form method="post" action="options.php">
			<?php settings_fields( POLICY_OPTION ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="lavuon_storefront_enabled">Nhận đơn COD</label></th>
					<td><input id="lavuon_storefront_enabled" type="checkbox" name="lavuon_cod_policy[lavuon_storefront_enabled]" value="yes" <?php checked( $settings['lavuon_storefront_enabled'] ?? '', 'yes' ); ?>> Bật nhận đơn từ lavuon.cafe</td>
				</tr>
				<tr>
					<th scope="row"><label for="lavuon_free_shipping_threshold">Ngưỡng miễn phí giao hàng (₫)</label></th>
					<td>
						<input id="lavuon_free_shipping_threshold" type="number" min="0" max="1000000000" step="1" name="lavuon_cod_policy[lavuon_free_shipping_threshold]" value="<?php echo esc_attr( $settings['lavuon_free_shipping_threshold'] ?? DEFAULT_FREE_SHIPPING_THRESHOLD ); ?>" aria-describedby="lavuon_threshold_help">
						<p class="description" id="lavuon_threshold_help">Để trống để tắt miễn phí theo ngưỡng. Nhập 0 để miễn phí mọi đơn.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="lavuon_shipping_fee">Phí giao hàng (₫)</label></th>
					<td>
						<input id="lavuon_shipping_fee" type="number" min="0" max="1000000" step="1" name="lavuon_cod_policy[lavuon_shipping_fee]" value="<?php echo esc_attr( $settings['lavuon_shipping_fee'] ?? '' ); ?>" aria-describedby="lavuon_fee_help">
						<p class="description" id="lavuon_fee_help">Áp dụng khi đơn chưa đủ ngưỡng miễn phí. Để trống nếu cửa hàng xác nhận phí qua điện thoại.</p>
					</td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}

function checkout_policy() {
	if ( ! function_exists( 'get_woocommerce_currency' ) || get_woocommerce_currency() !== 'VND' || wc_tax_enabled() ) {
		return error( 'lavuon_order_unavailable', 503 );
	}
	$cod       = get_option( 'woocommerce_cod_settings', array() );
	$settings  = policy_settings();
	$threshold = shipping_amount( $settings['lavuon_free_shipping_threshold'] ?? DEFAULT_FREE_SHIPPING_THRESHOLD, 1000000000 );
	$fee       = shipping_amount( $settings['lavuon_shipping_fee'] ?? '', 1000000 );
	if ( $threshold === false || $fee === false ) {
		return error( 'lavuon_order_unavailable', 503 );
	}
	return array(
		'enabled'               => ( $cod['enabled'] ?? '' ) === 'yes' && ( $settings['lavuon_storefront_enabled'] ?? '' ) === 'yes',
		'freeShippingThreshold' => $threshold,
		'shippingFee'           => $fee,
	);
}

function checkout_config_response() {
	$policy = checkout_policy();
	return is_wp_error( $policy ) ? $policy : response( $policy, 200 );
}

function table_name() {
	global $wpdb;
	return $wpdb->prefix . 'lavuon_checkouts';
}

register_activation_hook( __FILE__, static function () {
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$table   = table_name();
	$collate = $wpdb->get_charset_collate();
	dbDelta( "CREATE TABLE $table (
		checkout_id char(36) NOT NULL,
		request_hash char(64) NOT NULL,
		order_id bigint unsigned DEFAULT NULL,
		receipt text DEFAULT NULL,
		needs_review tinyint NOT NULL DEFAULT 0,
		created_at datetime NOT NULL,
		PRIMARY KEY  (checkout_id),
		UNIQUE KEY order_id (order_id),
		KEY needs_review (needs_review,created_at)
	) ENGINE=InnoDB $collate;" );
} );

add_action( 'before_woocommerce_init', static function () {
	if ( class_exists( FeaturesUtil::class ) ) {
		FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
	}
} );

add_action( 'rest_api_init', static function () {
	register_rest_route( 'lavuon/v1', '/cod-orders', array(
		array(
			'methods'             => 'GET',
			'callback'            => __NAMESPACE__ . '\\checkout_config_response',
			'permission_callback' => __NAMESPACE__ . '\\authorize',
		),
		array(
			'methods'             => 'POST',
			'callback'            => __NAMESPACE__ . '\\create_order',
			'permission_callback' => __NAMESPACE__ . '\\authorize',
		),
	) );
} );

function authorize( $request ) {
	$received = $request->get_header( 'X-Lavuon-Order-Secret' );
	if ( ! is_string( $received ) || ! preg_match( '/^[a-zA-Z0-9_-]{32,}$/D', $received ) ) {
		return false;
	}
	if ( defined( 'LAVUON_ORDER_SECRET_HASH' ) ) {
		$hash = LAVUON_ORDER_SECRET_HASH;
		return is_string( $hash ) && preg_match( '/^[a-f0-9]{64}$/D', $hash )
			&& hash_equals( $hash, hash( 'sha256', $received ) );
	}
	$expected = defined( 'LAVUON_ORDER_SECRET' ) ? LAVUON_ORDER_SECRET : '';
	return is_string( $expected ) && preg_match( '/^[a-zA-Z0-9_-]{32,}$/D', $expected )
		&& hash_equals( $expected, $received );
}

function error( $code, $status ) {
	return new \WP_Error( $code, $code, array( 'status' => $status ) );
}

function response( $receipt, $status ) {
	return new \WP_REST_Response( $receipt, $status, array( 'Cache-Control' => 'no-store' ) );
}

function supports_transactions() {
	global $wpdb;
	// Woo may still synchronize to posts when HPOS is active.
	$tables = array( table_name(), $wpdb->posts, $wpdb->postmeta, $wpdb->prefix . 'woocommerce_order_items',
		$wpdb->prefix . 'woocommerce_order_itemmeta', $wpdb->prefix . 'wc_reserved_stock' );
	if ( OrderUtil::custom_orders_table_usage_is_enabled() ) {
		foreach ( array( 'wc_orders', 'wc_orders_meta', 'wc_order_addresses', 'wc_order_operational_data' ) as $suffix ) {
			$tables[] = $wpdb->prefix . $suffix;
		}
	}
	$placeholders = implode( ',', array_fill( 0, count( $tables ), '%s' ) );
	// Only the placeholder list is interpolated. The database values are prepared below.
	$count = $wpdb->get_var( $wpdb->prepare(
		"SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()
		 AND ENGINE = 'InnoDB' AND TABLE_NAME IN ($placeholders)",
		$tables
	) );
	return (int) $count === count( $tables );
}

function prepare_order( $input, $policy ) {
	$items = $input['items'] ?? null;
	$quote = $input['quote'] ?? null;
	$unit_prices = $quote['unitPrices'] ?? null;
	if ( ! is_array( $items ) || ! $items || count( $items ) > 20 || ! is_array( $unit_prices )
		|| count( $items ) !== count( $unit_prices ) || ! array_key_exists( 'shippingFee', $quote ) ) {
		return error( 'lavuon_product_changed', 400 );
	}
	$order = new \WC_Order();
	$order->set_created_via( SOURCE );
	$order->set_status( 'pending' );
	$order->set_payment_method( 'cod' );
	$order->set_payment_method_title( 'Thanh toán khi nhận hàng (COD)' );
	$order->set_currency( 'VND' );
	$customer = $input['customer'];
	$address = array(
		'first_name' => sanitize_text_field( $customer['name'] ),
		'address_1'  => sanitize_text_field( $customer['address'] ),
		'address_2'  => sanitize_text_field( $customer['ward'] ),
		'city'       => sanitize_text_field( $customer['city'] ),
		'country'    => 'VN',
		'phone'      => sanitize_text_field( $customer['phone'] ),
	);
	$order->set_address( $address + array( 'email' => sanitize_email( $customer['email'] ) ), 'billing' );
	$order->set_address( $address, 'shipping' );
	$order->set_customer_note( sanitize_textarea_field( $input['notes'] ) );

	$subtotal = 0;
	$seen     = array();
	foreach ( $items as $index => $item ) {
		$slug = $item['slug'] ?? '';
		$qty  = $item['quantity'] ?? 0;
		if ( ! is_string( $slug ) || ! preg_match( '/^[a-z0-9-]+$/D', $slug ) || ! is_int( $qty ) || $qty < 1 || $qty > 99 ) {
			return error( 'lavuon_product_changed', 400 );
		}
		$post = get_page_by_path( $slug, OBJECT, 'product' );
		$parent = $post && $post->post_type === 'product' && $post->post_status === 'publish' ? wc_get_product( $post->ID ) : false;
		$product = isset( $item['variationId'] ) && is_int( $item['variationId'] ) ? wc_get_product( $item['variationId'] ) : $parent;
		if ( ! $parent || ! $product || $product->get_status() !== 'publish' || ! $product->is_purchasable()
			|| ! $product->is_in_stock() || ! $product->has_enough_stock( $qty ) || isset( $seen[ $product->get_id() ] )
			|| ( $parent->is_type( 'variable' )
				? ( ! $product->is_type( 'variation' ) || $product->get_parent_id() !== $parent->get_id() )
				: $product->get_id() !== $parent->get_id() )
			|| ( $product->is_sold_individually() && $qty > 1 ) ) {
			return error( 'lavuon_product_changed', 400 );
		}
		$expected = $unit_prices[ $index ] ?? null;
		$current  = $product->get_price();
		if ( ! is_int( $expected ) || $expected < 0 || ! preg_match( '/^\d+(\.0+)?$/D', (string) $current ) || (int) $current !== $expected ) {
			return error( 'lavuon_product_changed', 409 );
		}
		$seen[ $product->get_id() ] = true;
		$subtotal += $expected * $qty;
		$line = new \WC_Order_Item_Product();
		$line->set_product( $product );
		$line->set_quantity( $qty );
		$line->set_subtotal( $expected * $qty );
		$line->set_total( $expected * $qty );
		$order->add_item( $line );
	}

	$threshold    = $policy['freeShippingThreshold'];
	$shipping_fee = $threshold !== null && $subtotal >= $threshold ? 0 : $policy['shippingFee'];
	if ( $shipping_fee !== $quote['shippingFee'] ) {
		return new \WP_Error( 'lavuon_shipping_changed', 'lavuon_shipping_changed', array( 'status' => 409, 'checkoutConfig' => $policy ) );
	}
	$shipping = new \WC_Order_Item_Shipping();
	$shipping->set_method_title( $shipping_fee === null ? 'Phí giao hàng sẽ được xác nhận qua điện thoại' : 'Giao hàng' );
	$shipping->set_total( $shipping_fee ?? 0 );
	$order->add_item( $shipping );
	$order->update_meta_data( '_lavuon_shipping_pending', $shipping_fee === null ? 'yes' : 'no' );
	$order->set_shipping_total( $shipping_fee ?? 0 );
	$order->set_total( $subtotal + ( $shipping_fee ?? 0 ) );
	return array( $order, $subtotal, $shipping_fee );
}

function create_order( $request ) {
	global $wpdb;
	$input = $request->get_json_params();
	$id    = $input['checkoutId'] ?? '';
	$hash  = $input['requestHash'] ?? '';
	if ( ! is_string( $id ) || ! wp_is_uuid( $id ) || ! is_string( $hash ) || ! preg_match( '/^[a-f0-9]{64}$/D', $hash ) ) {
		return error( 'lavuon_order_invalid', 400 );
	}
	if ( ! function_exists( 'wc_get_order' ) || ! supports_transactions() ) {
		return error( 'lavuon_order_unavailable', 503 );
	}

	ignore_user_abort( true );
	$table = table_name();
	$reconnect_retries = $wpdb->reconnect_retries;
	// Reconnecting during a transaction would let later Woo queries run in autocommit.
	$wpdb->reconnect_retries = 0;
	$started = false;
	$committed = false;
	try {
		if ( false === $wpdb->query( 'START TRANSACTION' ) ) {
			throw new \RuntimeException( 'idempotency_begin' );
		}
		$started = true;
		$connection = $wpdb->get_var( 'SELECT CONNECTION_ID()' );
		// The primary key serializes parallel requests for an individual checkout.
		$inserted = $wpdb->query( $wpdb->prepare(
			"INSERT INTO $table (checkout_id, request_hash, created_at) VALUES (%s, %s, UTC_TIMESTAMP())
			 ON DUPLICATE KEY UPDATE checkout_id = checkout_id",
			$id, $hash
		) );
		if ( false === $inserted ) {
			throw new \RuntimeException( 'idempotency_write' );
		}
		$row = $wpdb->get_row( $wpdb->prepare( "SELECT request_hash, order_id, receipt FROM $table WHERE checkout_id = %s", $id ) );
		if ( ! $row ) {
			throw new \RuntimeException( 'idempotency_read' );
		}
		if ( ! hash_equals( $row->request_hash, $hash ) ) {
			return error( 'lavuon_order_changed', 409 );
		}
		if ( $row->receipt !== null ) {
			if ( ! wc_get_order( (int) $row->order_id ) ) {
				return error( 'lavuon_order_changed', 409 );
			}
			return response( json_decode( $row->receipt, true ), 200 );
		}
		$policy = checkout_policy();
		if ( is_wp_error( $policy ) ) {
			return $policy;
		}
		if ( ! $policy['enabled'] ) {
			return error( 'lavuon_checkout_paused', 503 );
		}
		$prepared = prepare_order( $input, $policy );
		if ( is_wp_error( $prepared ) ) {
			return $prepared;
		}
		list( $order, $subtotal, $shipping_fee ) = $prepared;
		$order_id = $order->save();
		if ( ! $order_id || $wpdb->last_error ) {
			throw new \RuntimeException( 'woocommerce_save' );
		}
		if ( get_option( 'woocommerce_manage_stock' ) === 'yes' ) {
			// Keep available stock reserved until WooCommerce applies its on-hold transition.
			( new ReserveStock() )->reserve_stock_for_order( $order, 60 );
		}
		$receipt = array(
			'orderNumber' => (string) $order->get_order_number(),
			'subtotal'    => $subtotal,
			'shippingFee' => $shipping_fee,
			'total'       => $shipping_fee === null ? null : $subtotal + $shipping_fee,
		);
		if ( 1 !== $wpdb->update( $table, array( 'order_id' => $order_id, 'receipt' => wp_json_encode( $receipt ), 'needs_review' => 1 ),
			array( 'checkout_id' => $id ), array( '%d', '%s', '%d' ), array( '%s' ) )
			|| ! $connection || $connection !== $wpdb->get_var( 'SELECT CONNECTION_ID()' )
			|| false === $wpdb->query( 'COMMIT' ) ) {
			throw new \RuntimeException( 'idempotency_commit' );
		}
		$committed = true;
		return response( $receipt, 201 );
	} catch ( \Automattic\WooCommerce\Checkout\Helpers\ReserveStockException $error ) {
		return error( 'lavuon_product_changed', 409 );
	} catch ( \Throwable $error ) {
		error_log( 'La Vuon COD transaction failed.' );
		return error( 'lavuon_order_unavailable', 503 );
	} finally {
		if ( $started && ! $committed ) {
			$wpdb->query( 'ROLLBACK' );
		}
		$wpdb->reconnect_retries = $reconnect_retries;
	}
}

add_action( 'action_scheduler_init', static function () {
	if ( ! as_has_scheduled_action( FINALIZE_HOOK, array(), SOURCE ) ) {
		as_schedule_recurring_action( time() + 60, 60, FINALIZE_HOOK, array(), SOURCE, true );
	}
} );
add_action( FINALIZE_HOOK, __NAMESPACE__ . '\\finalize_orders' );

function finalize_orders() {
	global $wpdb;
	$table = table_name();
	if ( ! function_exists( 'wc_get_order' ) ) {
		return;
	}
	$ids = $wpdb->get_col( "SELECT order_id FROM $table WHERE needs_review = 1 ORDER BY created_at LIMIT 10" );
	foreach ( $ids as $id ) {
		$lock = 'lavuon-' . md5( $wpdb->dbname . ':' . $table . ':' . $id );
		if ( '1' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 0)', $lock ) ) ) {
			continue;
		}
		try {
			$order = wc_get_order( $id );
			if ( $order && $order->get_created_via() === SOURCE && $order->has_status( 'pending' ) && ! $order->update_status( 'on-hold' ) ) {
				continue;
			}
			$wpdb->update( $table, array( 'needs_review' => 0 ), array( 'order_id' => (int) $id ), array( '%d' ), array( '%d' ) );
		} catch ( \Throwable $error ) {
			error_log( 'La Vuon COD order status transition failed.' );
		} finally {
			$wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
		}
	}
}

add_filter( 'woocommerce_email_enabled_customer_on_hold_order', static function ( $enabled, $order ) {
	return $enabled && ! ( $order instanceof \WC_Order && $order->get_created_via() === SOURCE
		&& $order->get_meta( '_lavuon_shipping_pending' ) === 'yes' );
}, 10, 2 );
