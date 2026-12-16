<?php
// Run through WP-CLI eval-file on a disposable local WordPress/WooCommerce installation.
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! in_array( wp_parse_url( home_url(), PHP_URL_HOST ), array( 'localhost', '127.0.0.1' ), true ) ) {
	throw new RuntimeException( 'This test requires local WordPress.' );
}
$secret = getenv( 'LAVUON_TEST_ORDER_SECRET' ) ?: ( defined( 'LAVUON_ORDER_SECRET' ) ? LAVUON_ORDER_SECRET : '' );
if ( ! $secret || ( defined( 'LAVUON_ORDER_SECRET_HASH' ) && ! hash_equals( LAVUON_ORDER_SECRET_HASH, hash( 'sha256', $secret ) ) ) ) {
	throw new RuntimeException( 'Set LAVUON_TEST_ORDER_SECRET to match the disposable site.' );
}
add_filter( 'pre_wp_mail', '__return_true' );
add_filter( 'pre_http_request', static function () { return new WP_Error( 'offline_test' ); } );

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
$submit = static function ( $body, $authenticate = true ) use ( $secret ) {
	$request = new WP_REST_Request( 'POST', '/lavuon/v1/cod-orders' );
	$request->set_header( 'Content-Type', 'application/json' );
	if ( $authenticate ) {
		$request->set_header( 'X-Lavuon-Order-Secret', $secret );
	}
	$request->set_body( wp_json_encode( $body ) );
	return rest_do_request( $request );
};

$config = static function ( $authenticate = true ) use ( $secret ) {
	$request = new WP_REST_Request( 'GET', '/lavuon/v1/cod-orders' );
	if ( $authenticate ) {
		$request->set_header( 'X-Lavuon-Order-Secret', $secret );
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
$public_policy = array( 'enabled' => true, 'freeShippingThreshold' => 500000, 'shippingFee' => 30000 );
$expect( $config()->get_data() === $public_policy + array( 'queueHealth' => array( 'oldestSeconds' => 0, 'manual' => 0 ) ), 'Expected configured policy and an empty queue' );
$requoted = $submit( $input );
$expect( $requoted->get_status() === 409 && $requoted->get_data()['code'] === 'lavuon_shipping_changed', 'WordPress accepted a stale shipping quote' );
$expect( $requoted->get_data()['data']['checkoutConfig'] === $public_policy, 'Stale quote rejection must include only the public policy' );
$policy['lavuon_shipping_fee'] = '';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );

$expect( $submit( $input, false )->get_status() === 401, 'An unsigned order was accepted' );
$missing_quote = $submit( array_replace( $input, array( 'quote' => null ) ) );
$expect( $missing_quote->get_status() === 409 && $missing_quote->get_data()['code'] === 'lavuon_product_changed', 'Replay-only request created an order' );
foreach ( array( 'name', 'city', 'ward', 'address' ) as $field ) {
	$invalid = $input;
	$invalid['customer'][ $field ] = '<b>x</b>';
	$rejected = $submit( $invalid );
	$expect( $rejected->get_status() === 400 && $rejected->get_data()['code'] === 'lavuon_order_invalid', "Missing sanitized $field accepted" );
}
add_filter( 'woocommerce_order_hold_stock_minutes', '__return_zero' );
$expect( $submit( $input )->get_status() === 503, 'Accepted an order without its stock hold' );
remove_filter( 'woocommerce_order_hold_stock_minutes', '__return_zero' );
global $wpdb;
$table = \LaVuon\COD\table_name();
$hpos = \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled();
$status_sql = $hpos ? "SELECT status FROM {$wpdb->prefix}wc_orders WHERE id = %d" : "SELECT post_status FROM {$wpdb->posts} WHERE ID = %d";
$failed_id = 0;
$fail_item = static function ( $item ) use ( &$failed_id ) {
	if ( $item instanceof WC_Order_Item_Product ) {
		$failed_id = $item->get_order_id();
		throw new RuntimeException( 'QA interrupted item save' );
	}
};
add_action( 'woocommerce_before_order_item_object_save', $fail_item );
$partial = $submit( $input );
remove_action( 'woocommerce_before_order_item_object_save', $fail_item );
$expect( $failed_id && $partial->get_status() === 503, 'Partial order produced a receipt' );
$expect( ! $wpdb->get_var( $wpdb->prepare( $status_sql, $failed_id ) )
	&& ! $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM $table WHERE checkout_id = %s", $input['checkoutId'] ) )
	&& ! $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM {$wpdb->prefix}woocommerce_order_items WHERE order_id = %d", $failed_id ) )
	&& (int) wc_get_held_stock_quantity( $product ) === 0, 'Partial order escaped rollback' );
$first = $submit( $input );
$expect( $first->get_status() === 201, 'Woo order was not created: ' . $first->get_status() );
$receipt = $first->get_data();
$expect( $receipt['subtotal'] === 238000 && $receipt['shippingFee'] === null && $receipt['total'] === null, 'Receipt changed the quote' );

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
$replace_receipt = static function ( $value ) use ( $wpdb, $table, $order_id ) {
	$wpdb->update( $table, array( 'receipt' => wp_json_encode( $value ) ), array( 'order_id' => $order_id ) );
};
$replace_receipt( array_replace( $receipt, array( 'subtotal' => 238001 ) ) );
$expect( $submit( $input )->get_status() === 503, 'Accepted a plausible but different subtotal' );
$replace_receipt( array_replace( $receipt, array( 'total' => 238000 ) ) );
$expect( $submit( $input )->get_status() === 503, 'Accepted a known total with an unknown shipping fee' );
$replace_receipt( $receipt );
$policy['lavuon_storefront_enabled'] = 'yes';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$expect( $submit( array_replace( $input, array( 'requestHash' => hash( 'sha256', 'changed' ) ) ) )->get_status() === 409, 'A changed order reused the checkout ID' );

$stale = array_replace( $input, array( 'checkoutId' => wp_generate_uuid4() ) );
$changed = $submit( $stale );
$expect( $changed->get_status() === 409 && $changed->get_data()['code'] === 'lavuon_price_changed'
	&& $changed->get_data()['data']['unitPrice'] === 139000 && $changed->get_data()['data']['index'] === 0, 'Stale line price not identified' );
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
$tick = static function () { do_action( \LaVuon\COD\FINALIZE_HOOK ); };
$row = static function ( $id ) use ( $table, $wpdb ) {
	return $wpdb->get_row( $wpdb->prepare( "SELECT * FROM $table WHERE order_id = %d", $id ) );
};
$make_due = static function ( $id ) use ( $table, $wpdb ) {
	$wpdb->update( $table, array( 'next_attempt_at' => null ), array( 'order_id' => $id ) );
};
// Ten unreadable rows must back off. Simulate four previous failures on nine.
$missing = 2000000000 + wp_rand( 1, 100000 );
for ( $i = 0; $i < 10; ++$i ) {
	$expect( 1 === $wpdb->insert( $table, array(
		'checkout_id' => wp_generate_uuid4(), 'request_hash' => hash( 'sha256', $tracking . $i ),
		'order_id' => $missing + $i, 'needs_review' => 1, 'attempts' => $i ? 4 : 0, 'created_at' => gmdate( 'Y-m-d H:i:s', time() - 300 ),
	) ), 'Failed to seed queue' );
}
$tick();
$expect( $row( $missing )->last_reason === 'order_unreadable' && $row( $missing )->next_attempt_at, 'Missing order was discarded' );
$expect( (int) $row( $missing + 1 )->needs_review === 2 && (int) $row( $missing + 1 )->attempts === 5, 'Retries were not bounded' );
$health = $config()->get_data()['queueHealth'];
$expect( $health['oldestSeconds'] >= 300 && $health['manual'] === 9, 'Downstream monitor cannot see the stalled queue' );
$expect( (int) $row( $order_id )->attempts === 0, 'First run exceeded budget' );
// A concurrent scheduler owns this order. No attempt or hook until it releases.
$other = new wpdb( DB_USER, DB_PASSWORD, DB_NAME, DB_HOST );
$lock = 'lavuon-' . md5( $wpdb->dbname . ':' . $table . ':' . $order_id );
$expect( (string) $other->get_var( $other->prepare( 'SELECT GET_LOCK(%s,0)', $lock ) ) === '1', 'Cannot acquire test lock' );
$tick();
$expect( (int) $row( $order_id )->attempts === 0, 'Ignored concurrent lock' );
$other->close();
// The first lookup fails transiently. Retrying the same row must process it once.
$miss = static function ( $class, $type, $id ) use ( $order_id ) {
	return (int) $id === (int) $order_id ? '' : $class;
};
if ( \Automattic\WooCommerce\Utilities\OrderUtil::orders_cache_usage_is_enabled() ) {
	wc_get_container()->get( \Automattic\WooCommerce\Caches\OrderCache::class )->remove( $order_id );
}
add_filter( 'woocommerce_order_class', $miss, 10, 3 );
$tick();
remove_filter( 'woocommerce_order_class', $miss );
$expect( $row( $order_id )->last_reason === 'order_unreadable' && $row( $order_id )->next_attempt_at, 'Transient read lost the job' );
$make_due( $order_id );
// Lose the flag update after the transition. Force the retry to re-read the real order.
$drop_result = static function ( $sql ) use ( $table ) {
	return strpos( $sql, "UPDATE " . chr(96) . $table . chr(96) ) === 0 && strpos( $sql, "'processed'" ) !== false ? 'SELECT 1 WHERE 0' : $sql;
};
add_filter( 'query', $drop_result );
$tick();
remove_filter( 'query', $drop_result );
$expect( $row( $order_id )->last_reason === 'running' && $row( $order_id )->next_attempt_at, 'Lost result did not preserve retry' );
$make_due( $order_id );
do_action( \LaVuon\COD\FINALIZE_HOOK );
do_action( \LaVuon\COD\FINALIZE_HOOK );
$expect( wc_get_order( $order_id )->has_status( 'on-hold' ), 'Order was not marked on hold' );
$expect( (int) wc_get_product( $product->get_id() )->get_stock_quantity() === 6, 'Woo stock was not reduced once' );
$expect( (int) wc_get_held_stock_quantity( wc_get_product( $product->get_id() ) ) === 0, 'Stock hold remains after reduction' );
$expect( $mail_hook_calls === 1 && $admin_mail_calls === 1, 'New Order notification was not triggered exactly once' );
$expect( '0' === (string) $wpdb->get_var( $wpdb->prepare( "SELECT needs_review FROM $table WHERE order_id = %d", $order_id ) ), 'Completed finalization is still queued' );
$edited = wc_get_order( $order_id );
$edited->set_total( 248000 );
$edited->save();
$expect( $submit( $input )->get_data() === $receipt, 'Later editing changed the original receipt' );

// Expire the hold, let another checkout claim the final units, then retry the old one.
$policy['lavuon_shipping_fee'] = '';
update_option( \LaVuon\COD\POLICY_OPTION, $policy );
$last = array_replace( $input, array(
	'checkoutId' => wp_generate_uuid4(), 'items' => array( array( 'slug' => $product->get_slug(), 'quantity' => 6 ) ),
	'quote' => array( 'unitPrices' => array( 139000 ), 'shippingFee' => 0 ),
) );
$find_id = static function ( $body ) use ( $wpdb, $table ) {
	return (int) $wpdb->get_var( $wpdb->prepare( "SELECT order_id FROM $table WHERE checkout_id = %s", $body['checkoutId'] ) );
};
$expect( $submit( $last )->get_status() === 201, 'Failed to hold final units' );
$expired_id = $find_id( $last );
$other_cart = array_replace( $last, array( 'checkoutId' => wp_generate_uuid4() ) );
$expect( $submit( $other_cart )->get_status() === 409, 'Duplicate sale of final units' );
$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->wc_reserved_stock} SET expires = NOW() - INTERVAL 1 MINUTE WHERE order_id = %d", $expired_id ) );
$expect( $submit( $other_cart )->get_status() === 201, 'Expired reservation still blocked stock' );
$winner = $find_id( $other_cart );
$tick();
$expect( (int) $row( $expired_id )->needs_review === 2 && $row( $expired_id )->last_reason === 'stock_unavailable'
	&& wc_get_order( $expired_id )->has_status( 'pending' ), 'Expired order bypassed the competing reservation' );
$expect( (int) $row( $winner )->needs_review === 0 && (int) wc_get_product( $product->get_id() )->get_stock_quantity() === 0, 'Final stock mismatch' );
$expect( $submit( $last )->get_status() === 200 && $submit( $other_cart )->get_status() === 200, 'Review lost the receipts' );
wc_get_order( $expired_id )->update_status( 'cancelled' );
$wpdb->update( $table, array( 'needs_review' => 1, 'attempts' => 0 ), array( 'order_id' => $expired_id ) );
$tick();
$expect( $row( $expired_id )->last_reason === 'cancelled' && (int) $row( $expired_id )->needs_review === 0, 'Cancelled order reopened' );
$wpdb->query( $wpdb->prepare( "DELETE FROM $table WHERE order_id BETWEEN %d AND %d AND last_reason = 'order_unreadable'", $missing, $missing + 9 ) );

// Replenish two units. An expired hold with enough free stock can be renewed.
wc_update_product_stock( $product->get_id(), 2 );
$extra = array_replace( $input, array(
	'checkoutId' => wp_generate_uuid4(), 'quote' => array( 'unitPrices' => array( 139000 ), 'shippingFee' => null ),
) );
$expect( $submit( $extra )->get_status() === 201, 'Expected a fresh reservation for replenished stock' );
$extra_id = $find_id( $extra );
add_filter( 'woocommerce_order_get_created_via', '__return_empty_string' );
$tick();
remove_filter( 'woocommerce_order_get_created_via', '__return_empty_string' );
$expect( $row( $extra_id )->last_reason === 'wrong_source' && (int) $row( $extra_id )->needs_review === 2
	&& wc_get_order( $extra_id )->has_status( 'pending' ), 'Wrong-source order was modified' );
$wpdb->update( $table, array( 'needs_review' => 1, 'attempts' => 0 ), array( 'order_id' => $extra_id ) );
$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->wc_reserved_stock} SET expires = NOW() - INTERVAL 1 MINUTE WHERE order_id = %d", $extra_id ) );
$mail_failures = 0;
$fail_mail = static function () use ( &$mail_failures ) {
	++$mail_failures;
	return false;
};
add_filter( 'pre_wp_mail', $fail_mail, 99 );
$tick();
$expect( $row( $extra_id )->last_reason === 'mail_unconfirmed' && $row( $extra_id )->next_attempt_at, 'Mail failure was silently settled' );
$initial_failures = $mail_failures;
$make_due( $extra_id );
$tick();
remove_filter( 'pre_wp_mail', $fail_mail, 99 );
$expect( $initial_failures > 0 && $mail_failures === $initial_failures && (int) wc_get_product( $product->get_id() )->get_stock_quantity() === 0,
	"Mail retry repeated order side effects ($initial_failures to $mail_failures)" );
// Simulate operator confirmation by sending only the known-failed New Order message.
WC()->mailer()->get_emails()['WC_Email_New_Order']->trigger( $extra_id );
$make_due( $extra_id );
$tick();
$expect( (int) $row( $extra_id )->needs_review === 0 && $row( $extra_id )->last_reason === 'processed', 'Delayed email was not reconciled' );

// Match both ways Woo represents a weight, with stock shared at the parent.
global $wc_product_attributes;
foreach ( array( 'custom', 'taxonomy' ) as $kind ) {
	$weight = new WC_Product_Attribute();
	$value = '250 g';
	if ( 'taxonomy' === $kind ) {
		$slug = 'weight-' . $tracking;
		$tax = wc_attribute_taxonomy_name( $slug );
		$attribute_id = wc_create_attribute( array( 'name' => 'Khối lượng', 'slug' => $slug ) );
		$expect( ! is_wp_error( $attribute_id ), 'Could not create test attribute' );
		register_taxonomy( $tax, 'product' );
		$wc_product_attributes[ $tax ] = wc_get_attribute_taxonomies()[ 'id:' . $attribute_id ];
		$term = wp_insert_term( $value, $tax );
		$weight->set_id( $attribute_id );
		$weight->set_name( $tax );
		$weight->set_options( array( (int) $term['term_id'] ) );
		$value = get_term( $term['term_id'], $tax )->slug;
	} else {
		$weight->set_name( 'Khối lượng' );
		$weight->set_options( array( $value ) );
	}
	$weight->set_variation( true );
	$parent = new WC_Product_Variable();
	$parent->set_name( 'QA ' . $kind . ' ' . $tracking );
	$parent->set_slug( 'qa-' . $kind . '-' . $tracking );
	$parent->set_status( 'publish' );
	$parent->set_attributes( array( $weight ) );
	$parent->set_manage_stock( true );
	$parent->set_stock_quantity( 1 );
	$parent->save();
	$variant = new WC_Product_Variation();
	$variant->set_parent_id( $parent->get_id() );
	$variant->set_attributes( array( sanitize_title( $weight->get_name() ) => $value ) );
	$variant->set_status( 'publish' );
	$variant->set_regular_price( '119000' );
	$variant->save();
	WC_Product_Variable::sync( $parent );
	$body = array_replace( $input, array(
		'checkoutId' => wp_generate_uuid4(),
		'items' => array( array( 'slug' => $parent->get_slug(), 'variationId' => $variant->get_id(), 'quantity' => 1 ) ),
	) );
	$expect( $submit( $body )->get_status() === 409, "Missing $kind weight accepted" );
	$body['quote']['sizeLabels'] = array( '500 g' );
	$mismatch = $submit( $body );
	$expect( $mismatch->get_status() === 409 && $mismatch->get_data()['code'] === 'lavuon_product_changed'
		&& ! $find_id( $body ), "Mismatched $kind weight accepted" );
	$body['quote']['sizeLabels'] = array( '250 g' );
	$accepted = $submit( $body );
	$expect( $accepted->get_status() === 201 && (int) wc_get_held_stock_quantity( $parent ) === 1, "Valid $kind weight not reserved" );
	$tick();
	$expect( (int) wc_get_product( $parent->get_id() )->get_stock_quantity() === 0, 'Variation did not reduce parent stock' );
	$body['quote'] = null;
	$replayed = $submit( $body );
	$expect( $replayed->get_status() === 200 && $replayed->get_data() === $accepted->get_data(), 'Variation replay lost receipt' );
}
$expect( $config()->get_data()['queueHealth'] === array( 'oldestSeconds' => 0, 'manual' => 0 ), 'Stale queue health' );

// Woo can report its calculated new quantity even if no stock row changed.
wc_update_product_stock( $product->get_id(), 4 );
$broken = array_replace( $extra, array( 'checkoutId' => wp_generate_uuid4() ) );
$expect( $submit( $broken )->get_status() === 201, 'Could not prepare stock failure' );
$broken_id = $find_id( $broken );
$ignored_updates = 0;
$ignore_decrease = static function ( $sql, $id, $value, $operation ) use ( $product, &$ignored_updates ) {
	if ( $operation === 'decrease' && (int) $id === $product->get_id() ) {
		++$ignored_updates;
		return $sql . ' AND 1=0';
	}
	return $sql;
};
$notifications = 0;
$count_notifications = static function () use ( &$notifications ) { ++$notifications; };
add_action( 'woocommerce_order_status_pending_to_on-hold_notification', $count_notifications );
add_filter( 'woocommerce_update_product_stock_query', $ignore_decrease, 99, 4 );
$tick();
remove_filter( 'woocommerce_update_product_stock_query', $ignore_decrease, 99 );
$tick();
$expect( $ignored_updates === 1 && $row( $broken_id )->last_reason === 'stock_unconfirmed'
	&& (int) $row( $broken_id )->needs_review === 2 && (int) $row( $broken_id )->stock_verified === 0, 'Silent stock failure was settled' );
$expect( (int) $wpdb->get_var( $wpdb->prepare( "SELECT meta_value FROM {$wpdb->postmeta} WHERE post_id = %d AND meta_key = '_stock'", $product->get_id() ) ) === 4
	&& $wpdb->get_var( $wpdb->prepare( $status_sql, $broken_id ) ) === 'wc-pending'
	&& (int) wc_get_held_stock_quantity( $product ) === 2 && $notifications === 0, 'Failed stock write escaped rollback' );

// A second DB connection cancels after the scheduler read pending, before its lock.
$raced = array_replace( $extra, array( 'checkoutId' => wp_generate_uuid4() ) );
$expect( $submit( $raced )->get_status() === 201, 'Could not prepare cancellation race' );
$race_id = $find_id( $raced );
$other = new wpdb( DB_USER, DB_PASSWORD, DB_NAME, DB_HOST );
$cancelled = false;
$cancel_before_lock = static function ( $sql ) use ( $other, $wpdb, $status_sql, $hpos, $race_id, &$cancelled ) {
	if ( ! $cancelled && $sql === $wpdb->prepare( $status_sql, $race_id ) . ' FOR UPDATE' ) {
		$cancelled = true;
		$other->update( $hpos ? $wpdb->prefix . 'wc_orders' : $wpdb->posts,
			array( ( $hpos ? 'status' : 'post_status' ) => 'wc-cancelled' ), array( ( $hpos ? 'id' : 'ID' ) => $race_id ) );
	}
	return $sql;
};
add_filter( 'query', $cancel_before_lock );
$tick();
remove_filter( 'query', $cancel_before_lock );
$other->close();
remove_action( 'woocommerce_order_status_pending_to_on-hold_notification', $count_notifications );
$expect( $cancelled && $wpdb->get_var( $wpdb->prepare( $status_sql, $race_id ) ) === 'wc-cancelled'
	&& (int) $row( $race_id )->needs_review === 2 && $notifications === 0, 'Concurrent cancellation was lost' );
// Remove only these artificial failed fixtures from the disposable queue.
foreach ( array( $broken_id, $race_id ) as $fixture_id ) {
	$wpdb->delete( $table, array( 'order_id' => $fixture_id, 'needs_review' => 2 ) );
	$wpdb->delete( $wpdb->wc_reserved_stock, array( 'order_id' => $fixture_id ) );
	wc_get_order( $fixture_id )->delete( true );
}
$mode = \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled() ? 'HPOS' : 'legacy';
WP_CLI::success( "Verified Woo COD $mode quotes, durable replay, queue fairness, retries, locks, lost results, expiry, stock and mail hooks." );
