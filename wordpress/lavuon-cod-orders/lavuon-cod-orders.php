<?php
/**
 * Plugin Name: La Vuon COD Orders
 * Description: Receive COD orders from the La Vuon storefront.
 * Version: 1.2.0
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
const MAX_ATTEMPTS = 5;
const HOLD_MINUTES = 60;
const SCHEMA_OPTION = 'lavuon_cod_schema';
const SCHEMA_VERSION = '4';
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
	global $wpdb;
	$policy = checkout_policy();
	if ( is_wp_error( $policy ) ) {
		return $policy;
	}
	// Only the authenticated Worker sees queue health. Never attach it to a requote.
	$table = table_name();
	$health = $wpdb->get_row( "SELECT
		(SELECT TIMESTAMPDIFF(SECOND, MIN(created_at), UTC_TIMESTAMP()) FROM $table WHERE needs_review = 1) AS oldest,
		(SELECT COUNT(*) FROM $table WHERE needs_review = 2) AS manual_count" );
	if ( $health ) {
		$policy['queueHealth'] = array( 'oldestSeconds' => max( 0, (int) $health->oldest ), 'manual' => (int) $health->manual_count );
	} else {
		queue_event( 0, 0, 'queue_read_failed' );
	}
	return response( $policy, 200 );
}

function table_name() {
	global $wpdb;
	return $wpdb->prefix . 'lavuon_checkouts';
}

function install_schema() {
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$table   = table_name();
	$collate = $wpdb->get_charset_collate();
	dbDelta( "CREATE TABLE $table (
		checkout_id char(36) NOT NULL,
		request_hash char(64) NOT NULL,
		order_id bigint unsigned DEFAULT NULL,
		receipt text DEFAULT NULL,
		receipt_version tinyint unsigned NOT NULL DEFAULT 1,
		stock_verified tinyint unsigned NOT NULL DEFAULT 0,
		needs_review tinyint NOT NULL DEFAULT 0,
		attempts smallint unsigned NOT NULL DEFAULT 0,
		next_attempt_at datetime DEFAULT NULL,
		last_reason varchar(40) NOT NULL DEFAULT '',
		created_at datetime NOT NULL,
		PRIMARY KEY  (checkout_id),
		UNIQUE KEY order_id (order_id),
		KEY needs_review (needs_review,created_at),
		KEY due (needs_review,next_attempt_at,created_at)
	) ENGINE=InnoDB $collate;" );
	if ( false !== $wpdb->query( "SELECT attempts, next_attempt_at, last_reason, receipt_version, stock_verified FROM $table LIMIT 0" ) ) {
		update_option( SCHEMA_OPTION, SCHEMA_VERSION );
	} else {
		error_log( 'La Vuon COD schema_upgrade_failed' );
	}
}
register_activation_hook( __FILE__, __NAMESPACE__ . '\\install_schema' );
add_action( 'plugins_loaded', static function () {
	if ( get_option( SCHEMA_OPTION ) !== SCHEMA_VERSION ) {
		install_schema();
	}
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
	$tables = array( table_name(), $wpdb->posts, $wpdb->postmeta, $wpdb->comments, $wpdb->commentmeta, $wpdb->prefix . 'woocommerce_order_items',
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

// Match the single explicit weight the storefront reads from the Woo Store API.
function matches_weight( $parent, $variation, $expected ) {
	if ( ! is_string( $expected ) || '' === $expected ) {
		return false;
	}
	$attributes = array_filter( $parent->get_attributes(), static function ( $attribute ) {
		return $attribute->get_variation();
	} );
	$values = $variation->get_attributes();
	if ( count( $attributes ) !== 1 || count( $values ) !== 1 ) {
		return false;
	}
	$attribute = reset( $attributes );
	$name = $attribute->get_name();
	$value = $values[ sanitize_title( $name ) ] ?? '';
	if ( '' === $value || 'Khối lượng' !== wc_attribute_label( $name, $parent ) ) {
		return false;
	}
	if ( $attribute->is_taxonomy() ) {
		$term = get_term_by( 'slug', $value, $name );
		if ( ! $term || ! in_array( $term->term_id, $attribute->get_options(), true ) ) {
			return false;
		}
		$value = $term->name;
	} elseif ( ! in_array( $value, $attribute->get_options(), true ) ) {
		return false;
	}
	$text = html_entity_decode( wp_strip_all_tags( $value ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	return trim( preg_replace( '/\s+/u', ' ', $text ) ) === $expected;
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
	$customer = $input['customer'] ?? null;
	if ( ! is_array( $customer ) ) {
		return error( 'lavuon_order_invalid', 400 );
	}
	foreach ( array( 'name', 'address', 'ward', 'city', 'phone', 'email' ) as $field ) {
		if ( ! is_string( $customer[ $field ] ?? null ) ) {
			return error( 'lavuon_order_invalid', 400 );
		}
	}
	$address = array(
		'first_name' => sanitize_text_field( $customer['name'] ),
		'address_1'  => sanitize_text_field( $customer['address'] ),
		'address_2'  => sanitize_text_field( $customer['ward'] ),
		'city'       => sanitize_text_field( $customer['city'] ),
		'country'    => 'VN',
		'phone'      => sanitize_text_field( $customer['phone'] ),
	);
	$email = sanitize_email( $customer['email'] );
	if ( ! preg_match( '/^.{2,100}$/uD', $address['first_name'] )
		|| ! preg_match( '/^.{5,300}$/uD', $address['address_1'] )
		|| ! preg_match( '/^.{2,100}$/uD', $address['address_2'] )
		|| ! preg_match( '/^.{2,100}$/uD', $address['city'] )
		|| ! preg_match( '/^0[35789][0-9]{8}$/D', $address['phone'] )
		|| ( '' !== $customer['email'] && ( $email !== $customer['email'] || ! is_email( $email ) ) ) ) {
		return error( 'lavuon_order_invalid', 400 );
	}
	$order->set_address( $address + array( 'email' => $email ), 'billing' );
	$order->set_address( $address, 'shipping' );
	$order->set_customer_note( sanitize_textarea_field( $input['notes'] ?? '' ) );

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
				? ( ! $product->is_type( 'variation' ) || $product->get_parent_id() !== $parent->get_id()
					|| ! is_array( $quote['sizeLabels'] ?? null ) || count( $quote['sizeLabels'] ) !== count( $items )
					|| ! matches_weight( $parent, $product, $quote['sizeLabels'][ $index ] ?? null ) )
				: isset( $item['variationId'] ) || $product->get_id() !== $parent->get_id() )
			|| ( $product->is_sold_individually() && $qty > 1 ) ) {
			return new \WP_Error( 'lavuon_product_changed', 'lavuon_product_changed', array( 'status' => 409, 'index' => $index ) );
		}
		$expected = $unit_prices[ $index ] ?? null;
		$current  = $product->get_price();
		if ( ! is_int( $expected ) || $expected < 0 || ! preg_match( '/^\d+(\.0+)?$/D', (string) $current ) ) {
			return error( 'lavuon_product_changed', 409 );
		}
		if ( (int) $current !== $expected ) {
			return new \WP_Error( 'lavuon_price_changed', 'lavuon_price_changed', array(
				'status' => 409, 'index' => $index, 'unitPrice' => (int) $current,
			) );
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

// Check actual Woo holds, including variations sharing parent stock. A disabled or
// shortened hold filter can make reserve_stock_for_order() return without a hold.
function has_reservation( $order ) {
	global $wpdb;
	$required = array();
	foreach ( $order->get_items() as $item ) {
		$product = $item->get_product();
		if ( ! $product ) {
			return false;
		}
		if ( $product->managing_stock() && ! $product->backorders_allowed() ) {
			$id = $product->get_stock_managed_by_id();
			$required[ $id ] = ( $required[ $id ] ?? 0 ) + $item->get_quantity();
		}
	}
	if ( ! $required ) {
		return true;
	}
	$rows = $wpdb->get_results( $wpdb->prepare(
		"SELECT product_id, stock_quantity FROM {$wpdb->wc_reserved_stock}
		 WHERE order_id = %d AND expires > NOW() + INTERVAL 30 SECOND", $order->get_id()
	) );
	foreach ( (array) $rows as $row ) {
		if ( (float) $row->stock_quantity === (float) ( $required[ $row->product_id ] ?? 0 ) ) {
			unset( $required[ $row->product_id ] );
		}
	}
	return ! $required;
}

function reserve_order( $order ) {
	( new ReserveStock() )->reserve_stock_for_order( $order, HOLD_MINUTES );
	if ( ! has_reservation( $order ) ) {
		throw new \RuntimeException( 'reservation_missing' );
	}
}

// Cross-check the original quote independently of current prices and later order edits.
function receipt_digest( $id, $hash, $subtotal, $shipping_fee ) {
	return hash( 'sha256', wp_json_encode( array( strtolower( $id ), $hash, $subtotal, $shipping_fee ) ) );
}

function valid_receipt( $order, $row, $id, $receipt ) {
	if ( ! $order || $order->get_created_via() !== SOURCE || ! is_array( $receipt ) || count( $receipt ) !== 4
		|| ! isset( $receipt['orderNumber'], $receipt['subtotal'] ) || ! array_key_exists( 'shippingFee', $receipt )
		|| ! array_key_exists( 'total', $receipt ) || $receipt['orderNumber'] !== (string) $order->get_order_number()
		|| ! is_int( $receipt['subtotal'] ) || $receipt['subtotal'] < 0 ) {
		return false;
	}
	$fee = $receipt['shippingFee'];
	if ( ( null !== $fee && ( ! is_int( $fee ) || $fee < 0 ) )
		|| $receipt['total'] !== ( null === $fee ? null : $receipt['subtotal'] + $fee ) ) {
		return false;
	}
	// Older orders predate the independent digest. Never invent one from live totals.
	return (int) $row->receipt_version === 1 || ( (int) $row->receipt_version === 2
		&& receipt_digest( $id, $row->request_hash, $receipt['subtotal'], $fee ) === $order->get_meta( '_lavuon_receipt_digest' ) );
}

// Woo may swallow a save_items() exception and still return the order ID.
// Check persisted item data, independently of the order object's in-memory items.
function saved_lines_match( $order_id, $expected, $fee ) {
	global $wpdb;
	$total_sql = OrderUtil::custom_orders_table_usage_is_enabled()
		? "SELECT total_amount FROM {$wpdb->prefix}wc_orders WHERE id = %d"
		: "SELECT meta_value FROM {$wpdb->postmeta} WHERE post_id = %d AND meta_key = '_order_total'";
	$total = $wpdb->get_var( $wpdb->prepare( $total_sql, $order_id ) );
	if ( ! is_numeric( $total ) || (float) $total !== array_sum( array_column( $expected, 1 ) ) + (float) $fee ) {
		return false;
	}
	$rows = $wpdb->get_results( $wpdb->prepare(
		"SELECT i.order_item_id, i.order_item_type, m.meta_key, m.meta_value
		FROM {$wpdb->prefix}woocommerce_order_items i
		LEFT JOIN {$wpdb->prefix}woocommerce_order_itemmeta m ON m.order_item_id = i.order_item_id
			AND m.meta_key IN ('_product_id','_variation_id','_qty','_line_subtotal','_line_total','cost')
		WHERE i.order_id = %d", $order_id
	) );
	if ( ! $rows ) {
		return false;
	}
	$items = array();
	foreach ( $rows as $row ) {
		if ( ! is_numeric( $row->meta_value ) || isset( $items[ $row->order_item_type ][ $row->order_item_id ][ $row->meta_key ] ) ) {
			return false;
		}
		$items[ $row->order_item_type ][ $row->order_item_id ][ $row->meta_key ] = (float) $row->meta_value;
	}
	if ( count( $items ) !== 2 || count( $items['shipping'] ?? array() ) !== 1
		|| ( reset( $items['shipping'] )['cost'] ?? null ) !== (float) $fee ) {
		return false;
	}
	foreach ( $items['line_item'] ?? array() as $line ) {
		$key = ( $line['_product_id'] ?? '' ) . ':' . ( $line['_variation_id'] ?? '' );
		if ( ! isset( $expected[ $key ] ) || ( $line['_qty'] ?? null ) !== $expected[ $key ][0]
			|| ( $line['_line_total'] ?? null ) !== $expected[ $key ][1]
			|| ( $line['_line_subtotal'] ?? null ) !== $expected[ $key ][1] ) {
			return false;
		}
		unset( $expected[ $key ] );
	}
	return ! $expected;
}

function begin_transaction() {
	global $wpdb;
	// START TRANSACTION would silently commit an outer transaction. Setting
	// characteristics for the next transaction fails if one is already active.
	return false !== $wpdb->query( 'SET TRANSACTION READ WRITE' )
		&& false !== $wpdb->query( 'START TRANSACTION' );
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
		if ( ! begin_transaction() ) {
			throw new \RuntimeException( 'idempotency_begin' );
		}
		$started = true;
		$connection = $wpdb->get_var( 'SELECT CONNECTION_ID()' );
		if ( ! $connection || false === $wpdb->query( 'SAVEPOINT lavuon_checkout' ) ) {
			throw new \RuntimeException( 'transaction_check' );
		}
		// The primary key serializes parallel requests for an individual checkout.
		$inserted = $wpdb->query( $wpdb->prepare(
			"INSERT INTO $table (checkout_id, request_hash, created_at) VALUES (%s, %s, UTC_TIMESTAMP())
			 ON DUPLICATE KEY UPDATE checkout_id = checkout_id",
			$id, $hash
		) );
		if ( false === $inserted ) {
			throw new \RuntimeException( 'idempotency_write' );
		}
		$row = $wpdb->get_row( $wpdb->prepare( "SELECT request_hash, order_id, receipt, receipt_version FROM $table WHERE checkout_id = %s", $id ) );
		if ( ! $row ) {
			throw new \RuntimeException( 'idempotency_read' );
		}
		if ( ! hash_equals( $row->request_hash, $hash ) ) {
			return error( 'lavuon_order_changed', 409 );
		}
		if ( $row->receipt !== null ) {
			$order = wc_get_order( (int) $row->order_id );
			$receipt = json_decode( $row->receipt, true );
			if ( ! valid_receipt( $order, $row, $id, $receipt ) ) {
				error_log( sprintf( 'La Vuon COD receipt_unconfirmed order=%d', $row->order_id ) );
				return error( 'lavuon_order_unavailable', 503 );
			}
			return response( $receipt, 200 );
		}
		if ( 1 !== $inserted || $row->order_id !== null || get_option( SCHEMA_OPTION ) !== SCHEMA_VERSION ) {
			return error( 'lavuon_order_unavailable', 503 );
		}
		if ( ! isset( $input['quote'] ) ) {
			return error( 'lavuon_product_changed', 409 );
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
		$expected = array();
		foreach ( $order->get_items() as $item ) {
			$expected[ $item->get_product_id() . ':' . $item->get_variation_id() ] = array( (float) $item->get_quantity(), (float) $item->get_total() );
		}
		$order->update_meta_data( '_lavuon_receipt_digest', receipt_digest( $id, $hash, $subtotal, $shipping_fee ) );
		$order_id = $order->save();
		if ( ! $order_id || $wpdb->last_error || ( method_exists( $order, 'get_last_save_error' ) && $order->get_last_save_error() )
			|| (float) $order->get_total( 'edit' ) !== (float) ( $subtotal + ( $shipping_fee ?? 0 ) )
			|| ! saved_lines_match( $order_id, $expected, $shipping_fee ) ) {
			throw new \RuntimeException( 'woocommerce_save' );
		}
		if ( get_option( 'woocommerce_manage_stock' ) === 'yes' ) {
			// Keep available stock reserved until WooCommerce applies its on-hold transition.
			reserve_order( $order );
		}
		$receipt = array(
			'orderNumber' => (string) $order->get_order_number(),
			'subtotal'    => $subtotal,
			'shippingFee' => $shipping_fee,
			'total'       => $shipping_fee === null ? null : $subtotal + $shipping_fee,
		);
		// A plugin's implicit commit or a deadlock can end a transaction on the same connection.
		if ( false === $wpdb->query( 'RELEASE SAVEPOINT lavuon_checkout' )
			|| 1 !== $wpdb->update( $table, array( 'order_id' => $order_id, 'receipt' => wp_json_encode( $receipt ), 'needs_review' => 1, 'receipt_version' => 2 ),
			array( 'checkout_id' => $id ), array( '%d', '%s', '%d', '%d' ), array( '%s' ) )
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

// needs_review: 0 settled, 1 automatically scheduled, 2 operator review.
function queue_event( $id, $attempt, $reason ) {
	error_log( sprintf( 'La Vuon COD finalize order=%d attempt=%d reason=%s', $id, $attempt, $reason ) );
}

function stock_matches( $order, $processed ) {
	global $wpdb;
	$reduced = $order->get_data_store()->get_stock_reduced( $order->get_id() );
	if ( $wpdb->last_error || ( ! $processed && $reduced ) || ! $order->get_items() ) {
		return false;
	}
	foreach ( $order->get_items() as $item ) {
		$product = $item->get_product();
		$quantity = (float) $item->get_meta( '_reduced_stock' );
		if ( ! $product || $wpdb->last_error ) {
			return false;
		}
		if ( $processed && $product->managing_stock() ) {
			if ( ! $reduced || $quantity !== (float) $item->get_quantity() ) {
				return false;
			}
		} elseif ( $quantity !== 0.0 ) {
			return false;
		}
	}
	return true;
}

function locked_status( $id ) {
	global $wpdb;
	$sql = OrderUtil::custom_orders_table_usage_is_enabled()
		? "SELECT status FROM {$wpdb->prefix}wc_orders WHERE id = %d FOR UPDATE"
		: "SELECT post_status FROM {$wpdb->posts} WHERE ID = %d FOR UPDATE";
	return $wpdb->get_var( $wpdb->prepare( $sql, $id ) );
}

function locked_stock( $id ) {
	global $wpdb;
	$values = $wpdb->get_col( $wpdb->prepare(
		"SELECT meta_value FROM {$wpdb->postmeta} WHERE post_id = %d AND meta_key = '_stock' FOR UPDATE", $id
	) );
	return count( $values ) === 1 && is_numeric( $values[0] ) ? (float) $values[0] : null;
}

// Compare actual SQL changes, since Woo's _reduced_stock can be set even if the
// stock UPDATE silently matched zero rows. Commit before New Order notification.
function transition_with_stock_check( $order ) {
	global $wpdb;
	$id = $order->get_id();
	$table = table_name();
	$expected = array();
	$allow_backorders = array();
	foreach ( $order->get_items() as $item ) {
		$product = $item->get_product();
		if ( ! $product ) {
			return false;
		}
		if ( $product->managing_stock() ) {
			$owner = $product->get_stock_managed_by_id();
			$expected[ $owner ] = ( $expected[ $owner ] ?? 0 ) + $item->get_quantity();
			$allow_backorders[ $owner ] = ( $allow_backorders[ $owner ] ?? true ) && $product->backorders_allowed();
		}
	}
	ksort( $expected, SORT_NUMERIC );
	if ( ! begin_transaction() ) {
		return false;
	}
	$retries = $wpdb->reconnect_retries;
	$wpdb->reconnect_retries = 0;
	$committed = false;
	$verify = static function ( $changed_id ) use ( $wpdb, $table, $order, $id, &$expected, &$committed ) {
		if ( (int) $changed_id !== $id || $committed ) {
			return;
		}
		foreach ( $expected as $owner => $quantity ) {
			if ( locked_stock( $owner ) !== $quantity ) {
				throw new \RuntimeException( 'stock_mismatch' );
			}
		}
		if ( ( method_exists( $order, 'get_last_save_error' ) && $order->get_last_save_error() )
			|| locked_status( $id ) !== 'wc-on-hold' || false === $wpdb->query( 'RELEASE SAVEPOINT lavuon_stock' )
			|| 1 !== $wpdb->query( $wpdb->prepare(
				"UPDATE $table SET stock_verified = 1 WHERE order_id = %d AND needs_review = 1 AND stock_verified = 0", $id
			) ) || false === $wpdb->query( 'COMMIT' ) ) {
			throw new \RuntimeException( 'stock_unconfirmed' );
		}
		$committed = true;
	};
	try {
		if ( false === $wpdb->query( 'SAVEPOINT lavuon_stock' ) || 'wc-pending' !== locked_status( $id ) ) {
			return false;
		}
		foreach ( $expected as $owner => $quantity ) {
			$before = locked_stock( $owner );
			if ( null === $before || ( $before < $quantity && ! $allow_backorders[ $owner ] ) ) {
				return false;
			}
			$expected[ $owner ] = $before - $quantity;
		}
		// A wait for the order or stock lock can outlast the prior hold.
		if ( ! has_reservation( $order ) ) {
			return false;
		}
		// Woo reduces at priority 10, releases at 11, then emits pending_to_on-hold.
		add_action( 'woocommerce_order_status_on-hold', $verify, 12 );
		$order->update_status( 'on-hold' );
		return $committed;
	} finally {
		remove_action( 'woocommerce_order_status_on-hold', $verify, 12 );
		if ( ! $committed ) {
			$wpdb->query( 'ROLLBACK' );
			clean_post_cache( $id );
			foreach ( array_keys( $expected ) as $owner ) {
				clean_post_cache( $owner );
			}
			if ( OrderUtil::orders_cache_usage_is_enabled() ) {
				wc_get_container()->get( \Automattic\WooCommerce\Caches\OrderCache::class )->remove( $id );
			}
		}
		$wpdb->reconnect_retries = $retries;
	}
}

function finalize_order( $id ) {
	global $wpdb;
	$table = table_name();
	$order = wc_get_order( $id );
	if ( ! $order ) {
		return array( 1, 'order_unreadable' );
	}
	if ( $order->get_created_via() !== SOURCE || $order->get_payment_method() !== 'cod' ) {
		return array( 2, 'wrong_source' );
	}
	if ( $order->has_status( 'pending' ) ) {
		if ( ! stock_matches( $order, false )
			|| '0' !== (string) $wpdb->get_var( $wpdb->prepare( "SELECT stock_verified FROM $table WHERE order_id = %d", $id ) ) ) {
			return array( 2, 'pending_stock_mismatch' );
		}
		// Renew an expired or missing hold through Woo's atomic stock check.
		if ( ! has_reservation( $order ) ) {
			reserve_order( $order );
		}
		if ( ! transition_with_stock_check( $order ) ) {
			return array( 2, 'stock_unconfirmed' );
		}
		$order = wc_get_order( $id );
		if ( ! $order ) {
			return array( 1, 'order_unreadable' );
		}
	}
	$cancelled = $order->has_status( 'cancelled' );
	if ( ! $cancelled && ! $order->has_status( array( 'on-hold', 'processing', 'completed' ) ) ) {
		return array( 2, 'unexpected_status' );
	}
	if ( ! $cancelled && '1' !== (string) $wpdb->get_var( $wpdb->prepare( "SELECT stock_verified FROM $table WHERE order_id = %d", $id ) ) ) {
		return array( 2, 'stock_unconfirmed' );
	}
	if ( ! stock_matches( $order, ! $cancelled ) ) {
		return array( 2, 'stock_mismatch' );
	}
	$held = $wpdb->get_var( $wpdb->prepare(
		"SELECT COUNT(*) FROM {$wpdb->wc_reserved_stock} WHERE order_id = %d AND stock_quantity > 0 AND expires > NOW()", $id
	) );
	if ( '0' !== (string) $held ) {
		return array( 1, 'hold_unconfirmed' );
	}
	if ( ! $cancelled && ! $order->get_new_order_email_sent() ) {
		// A deferred mailer may still finish. Never re-trigger a transition to resend.
		return array( 1, 'mail_unconfirmed' );
	}
	return array( 0, $cancelled ? 'cancelled' : 'processed' );
}

function finalize_orders() {
	global $wpdb;
	$table = table_name();
	if ( ! function_exists( 'wc_get_order' ) || get_option( SCHEMA_OPTION ) !== SCHEMA_VERSION || ! supports_transactions() ) {
		queue_event( 0, 0, 'queue_unavailable' );
		return;
	}
	$due = 'needs_review = 1 AND (next_attempt_at IS NULL OR next_attempt_at <= UTC_TIMESTAMP())';
	$age = $wpdb->get_var( "SELECT TIMESTAMPDIFF(MINUTE, MIN(created_at), UTC_TIMESTAMP()) FROM $table WHERE needs_review = 1" );
	if ( (int) $age >= HOLD_MINUTES - 10 ) {
		error_log( sprintf( 'La Vuon COD finalize oldest_minutes=%d', $age ) );
	}
	// Read past locked rows, but limit actual attempts per scheduler run.
	$ids = $wpdb->get_col( "SELECT order_id FROM $table WHERE $due ORDER BY COALESCE(next_attempt_at, created_at), order_id LIMIT 20" );
	if ( $wpdb->last_error ) {
		queue_event( 0, 0, 'queue_read_failed' );
		return;
	}
	$budget = 10;
	foreach ( $ids as $id ) {
		$id = (int) $id;
		$lock = 'lavuon-' . md5( $wpdb->dbname . ':' . $table . ':' . $id );
		if ( '1' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 0)', $lock ) ) ) {
			continue;
		}
		try {
			$row = $wpdb->get_row( $wpdb->prepare( "SELECT attempts FROM $table WHERE order_id = %d AND $due", $id ) );
			if ( ! $row ) {
				if ( $wpdb->last_error ) {
					queue_event( $id, 0, 'queue_read_failed' );
				}
				continue;
			}
			$attempt = (int) $row->attempts + 1;
			$delay = 1 << min( 4, $attempt - 1 );
			// Record the attempt before hooks run. Even a process crash yields the next slot.
			if ( 1 !== $wpdb->query( $wpdb->prepare(
				"UPDATE $table SET attempts = %d, next_attempt_at = UTC_TIMESTAMP() + INTERVAL %d MINUTE,
				 last_reason = 'running' WHERE order_id = %d AND attempts = %d AND $due",
				$attempt, $delay, $id, $row->attempts
			) ) ) {
				queue_event( $id, $attempt, 'claim_failed' );
				continue;
			}
			try {
				list( $state, $reason ) = $attempt > MAX_ATTEMPTS ? array( 2, 'interrupted' ) : finalize_order( $id );
			} catch ( \Automattic\WooCommerce\Checkout\Helpers\ReserveStockException $error ) {
				list( $state, $reason ) = array( 2, 'stock_unavailable' );
			} catch ( \Throwable $error ) {
				list( $state, $reason ) = array( 1, 'woo_exception' );
			}
			if ( $state === 1 && $attempt >= MAX_ATTEMPTS ) {
				$state = 2;
			}
			$changes = array( 'needs_review' => $state, 'last_reason' => $reason );
			if ( $state !== 1 ) {
				$changes['next_attempt_at'] = null;
			}
			if ( 1 !== $wpdb->update( $table, $changes, array( 'order_id' => $id, 'needs_review' => 1, 'attempts' => $attempt ) ) ) {
				queue_event( $id, $attempt, 'result_write_failed' );
			} elseif ( $state !== 0 ) {
				queue_event( $id, $attempt, ( $state === 2 ? 'review_' : 'retry_' ) . $reason );
			}
			if ( --$budget === 0 ) {
				break;
			}
		} catch ( \Throwable $error ) {
			queue_event( $id, 0, 'queue_exception' );
		} finally {
			$wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
		}
	}
}

add_filter( 'woocommerce_email_enabled_customer_on_hold_order', static function ( $enabled, $order ) {
	return $enabled && ! ( $order instanceof \WC_Order && $order->get_created_via() === SOURCE
		&& $order->get_meta( '_lavuon_shipping_pending' ) === 'yes' );
}, 10, 2 );
