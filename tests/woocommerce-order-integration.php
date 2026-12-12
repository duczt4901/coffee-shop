<?php
// Run through WP-CLI eval-file on a disposable local WordPress/WooCommerce installation.
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! in_array( wp_parse_url( home_url(), PHP_URL_HOST ), array( 'localhost', '127.0.0.1' ), true ) ) {
	throw new RuntimeException( 'This test requires local WordPress.' );
}

$expect = static function ( $condition, $message ) {
	if ( ! $condition ) {
		throw new RuntimeException( $message );
	}
};

$tracking = strtolower( wp_generate_password( 12, false ) );
$product = new WC_Product_Simple();
$product->set_name( 'La Vuon COD QA ' . $tracking );
$product->set_slug( 'lavuon-cod-qa-' . $tracking );
$product->set_status( 'publish' );
$product->set_regular_price( '119000' );
$product->set_price( '119000' );
$product->set_manage_stock( true );
$product->set_stock_quantity( 8 );
$product->save();

$input = array(
	'checkoutId'  => wp_generate_uuid4(),
	'requestHash' => hash( 'sha256', $tracking ),
	'customer'    => array(
		'name' => 'QA La Vuon', 'address' => '123 Test Street', 'ward' => 'Test Ward',
		'city' => 'Test City', 'phone' => '0912345678', 'email' => '',
	),
	'items'       => array( array( 'slug' => $product->get_slug(), 'quantity' => 2 ) ),
	'quote'       => array( 'unitPrices' => array( 119000 ), 'shippingFee' => null ),
	'notes'       => 'QA order only',
);
$submit = static function ( $body, $authenticate = true ) {
	$request = new WP_REST_Request( 'POST', '/lavuon/v1/cod-orders' );
	$request->set_header( 'Content-Type', 'application/json' );
	if ( $authenticate ) {
		$request->set_header( 'X-Lavuon-Order-Secret', LAVUON_ORDER_SECRET );
	}
	$request->set_body( wp_json_encode( $body ) );
	return rest_do_request( $request );
};

$config = static function ( $authenticate = true ) {
	$request = new WP_REST_Request( 'GET', '/lavuon/v1/cod-orders' );
	if ( $authenticate ) {
		$request->set_header( 'X-Lavuon-Order-Secret', LAVUON_ORDER_SECRET );
	}
	return rest_do_request( $request );
};
$policy = array(
	'lavuon_storefront_enabled'      => 'no',
	'lavuon_free_shipping_threshold' => '500000',
	'lavuon_shipping_fee'            => '',
);
update_option( 'woocommerce_cod_settings', array( 'enabled' => 'yes' ) );
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$expect( $config( false )->get_status() === 401, 'COD config must require the Worker secret' );
$expect( $config()->get_data()['enabled'] === false && $submit( $input )->get_status() === 503, 'Paused checkout accepted a new order' );
$policy['lavuon_storefront_enabled'] = 'yes';
$policy['lavuon_shipping_fee'] = '30000';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$expect( $config()->get_data() === array( 'enabled' => true, 'freeShippingThreshold' => 500000, 'shippingFee' => 30000 ), 'Config did not read the WooCommerce settings' );
$requoted = $submit( $input );
$expect( $requoted->get_status() === 409 && $requoted->get_data()['code'] === 'lavuon_shipping_changed', 'WordPress accepted a stale shipping quote' );
$expect( $requoted->get_data()['data']['checkoutConfig'] === $config()->get_data(), 'WordPress did not return the current policy with the stale quote rejection' );
$policy['lavuon_shipping_fee'] = '';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );

$expect( $submit( $input, false )->get_status() === 401, 'An unsigned order was accepted' );
$first = $submit( $input );
$expect( $first->get_status() === 201, 'Woo order was not created: ' . $first->get_status() );
$receipt = $first->get_data();
$expect( $receipt['subtotal'] === 238000 && $receipt['shippingFee'] === null && $receipt['total'] === null, 'Receipt changed the quote' );

global $wpdb;
$table = \LaVuon\COD\table_name();
$order_id = $wpdb->get_var( $wpdb->prepare( "SELECT order_id FROM $table WHERE checkout_id = %s", $input['checkoutId'] ) );
$stored = wc_get_order( $order_id );
$expect( $stored && $stored->get_payment_method() === 'cod' && $stored->has_status( 'pending' ), 'Expected a pending Woo COD order' );
$expect( (float) $stored->get_total() === 238000.0 && count( $stored->get_items() ) === 1, 'Woo order totals differ from the quote' );
$expect( (int) wc_get_held_stock_quantity( $product ) === 2, 'Stock was not reserved while finalization is pending' );

$overflow = array_replace( $input, array(
	'checkoutId' => wp_generate_uuid4(),
	'items'      => array( array( 'slug' => $product->get_slug(), 'quantity' => 7 ) ),
) );
$count_orders = static function () {
	return count( wc_get_orders( array( 'created_via' => \LaVuon\COD\SOURCE, 'return' => 'ids', 'limit' => -1 ) ) );
};
$before_overflow = $count_orders();
$expect( $submit( $overflow )->get_status() === 409, 'A second checkout exceeded free stock' );
$expect( $count_orders() === $before_overflow, 'Stock rejection left an orphan Woo order' );

$product->set_regular_price( '139000' );
$product->set_price( '139000' );
$product->save();
$policy['lavuon_shipping_fee'] = '30000';
$policy['lavuon_storefront_enabled'] = 'no';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$retry = $submit( array_replace( $input, array( 'quote' => null ) ) );
$expect( $retry->get_status() === 200 && $retry->get_data() === $receipt, 'A replay lost the original receipt after a catalog update' );
$policy['lavuon_storefront_enabled'] = 'yes';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$expect( $submit( array_replace( $input, array( 'requestHash' => hash( 'sha256', 'changed' ) ) ) )->get_status() === 409, 'A changed order reused the checkout ID' );

$stale = array_replace( $input, array( 'checkoutId' => wp_generate_uuid4() ) );
$expect( $submit( $stale )->get_status() === 409, 'A stale quote was accepted' );
$expect( ! $wpdb->get_var( $wpdb->prepare( "SELECT order_id FROM $table WHERE checkout_id = %s", $stale['checkoutId'] ) ), 'A stale quote wrote an order' );

$expect( as_has_scheduled_action( \LaVuon\COD\FINALIZE_HOOK, array(), \LaVuon\COD\SOURCE ), 'No recurring Action Scheduler recovery job' );
$admin_mail_calls = 0;
$mail_hook_calls = 0;
add_filter( 'pre_wp_mail', static function ( $result, $mail ) use ( $stored, &$admin_mail_calls ) {
	if ( strpos( $mail['subject'], '#' . $stored->get_order_number() ) !== false ) {
		++$admin_mail_calls;
	}
	return true;
}, 10, 2 );
add_action( 'woocommerce_order_status_pending_to_on-hold_notification', static function ( $id ) use ( $order_id, &$mail_hook_calls ) {
	if ( (int) $id === (int) $order_id ) {
		++$mail_hook_calls;
	}
} );
WC()->mailer();
do_action( \LaVuon\COD\FINALIZE_HOOK );
do_action( \LaVuon\COD\FINALIZE_HOOK );
$expect( wc_get_order( $order_id )->has_status( 'on-hold' ), 'Order was not marked on hold' );
$expect( (int) wc_get_product( $product->get_id() )->get_stock_quantity() === 6, 'Woo stock was not reduced once' );
$expect( (int) wc_get_held_stock_quantity( wc_get_product( $product->get_id() ) ) === 0, 'Stock hold remains after reduction' );
$expect( $mail_hook_calls === 1 && $admin_mail_calls === 1, 'New Order notification was not triggered exactly once' );
$expect( '0' === (string) $wpdb->get_var( $wpdb->prepare( "SELECT needs_review FROM $table WHERE order_id = %d", $order_id ) ), 'Completed finalization is still queued' );

WP_CLI::success( 'Woo COD auth, create, checkout replay, stale quote, status, stock and native notification hook verified.' );
