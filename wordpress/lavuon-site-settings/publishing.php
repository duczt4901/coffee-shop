<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

function revision() {
	$id = get_option( 'lavuon_revision' );
	if ( ! $id ) {
		add_option( 'lavuon_revision', wp_generate_uuid4() );
		$id = get_option( 'lavuon_revision' );
	}
	return $id;
}

function mark_changed( $area ) {
	$areas = get_option( 'lavuon_changed', [] );
	$areas[ $area ] = time();
	update_option( 'lavuon_changed', $areas, false );
	update_option( 'lavuon_revision', wp_generate_uuid4() );
}

function record_post( $id, $post ) {
	if ( ! $post || wp_is_post_revision( $id ) || wp_is_post_autosave( $id ) ) return;
	if ( $post->post_type === 'page' ) {
		foreach ( layout() as $page ) {
			if ( $page['id'] === $id ) mark_changed( $page['title'] );
		}
	}
	if ( $post->post_type === QUESTION_TYPE ) mark_changed( 'Hỏi đáp' );
	if ( in_array( $post->post_type, [ 'product', 'product_variation' ], true ) ) mark_changed( 'Sản phẩm' );
	if ( $post->post_type === 'attachment' ) mark_changed( 'Thư viện ảnh' );
}

add_action( 'wp_after_insert_post', __NAMESPACE__ . '\\record_post', 99, 2 );
add_action( 'deleted_post', __NAMESPACE__ . '\\record_post', 10, 2 );
foreach ( [ 'woocommerce_product_set_stock', 'woocommerce_variation_set_stock', 'woocommerce_product_set_stock_status', 'woocommerce_variation_set_stock_status' ] as $hook ) {
	add_action( $hook, static function () { mark_changed( 'Sản phẩm' ); } );
}
foreach ( [ 'updated_option', 'added_option' ] as $hook ) {
	add_action( $hook, static function ( $name ) {
		$map = [ OPTION => 'Nội dung chung', 'lavuon_question_selection' => 'Hỏi đáp',
			'lavuon_shipping_threshold' => 'Phí giao hàng', 'lavuon_content_version' => 'Nguồn dữ liệu',
			'blogname' => 'Thương hiệu', 'blogdescription' => 'Thương hiệu', 'wpseo_titles' => 'SEO', 'wpseo_social' => 'SEO' ];
		if ( isset( $map[ $name ] ) ) mark_changed( $map[ $name ] );
	} );
}

function publication_config() {
	return [
		'preview' => [
			'label' => 'Dựng bản xem trước',
			'hook' => defined( 'LAVUON_PREVIEW_HOOK' ) ? LAVUON_PREVIEW_HOOK : '',
			'site' => defined( 'LAVUON_PREVIEW_URL' ) ? LAVUON_PREVIEW_URL : '',
		],
		'production' => [
			'label' => 'Xuất bản website',
			'hook' => defined( 'LAVUON_PUBLISH_HOOK' ) ? LAVUON_PUBLISH_HOOK : '',
			'site' => 'https://lavuon.cafe',
		],
	];
}

function history_entry( $message, $id ) {
	$history = get_option( 'lavuon_history', [] );
	array_unshift( $history, [ 'time' => time(), 'id' => $id, 'message' => $message ] );
	update_option( 'lavuon_history', array_slice( $history, 0, 20 ), false );
}

function request_build( $target, $config, $id ) {
	if ( ! $config['hook'] || ! $config['site'] || strpos( $config['hook'], 'https://' ) !== 0 ) return 'Chưa cấu hình bản dựng.';
	if ( $target === 'production' && get_option( 'lavuon_preview_ready' ) !== $id ) return 'Nội dung đã thay đổi. Hãy xem trước lại.';
	$pending = get_option( 'lavuon_pending' );
	if ( $pending && time() < $pending['time'] + 1800 ) return 'Có bản dựng đang chờ. Hãy kiểm tra phiên bản.';
	if ( $pending ) delete_option( 'lavuon_pending' );
	if ( ! add_option( 'lavuon_pending', [ 'time' => time(), 'revision' => $id, 'target' => $target ], '', false ) ) return 'Đang có yêu cầu khác.';
	$result = wp_safe_remote_post( $config['hook'], [
		'timeout' => 12, 'redirection' => 0,
		'headers' => [ 'Content-Type' => 'application/json' ],
		'body' => wp_json_encode( [ 'revision' => $id, 'target' => $target ] ),
	] );
	$status = wp_remote_retrieve_response_code( $result );
	if ( is_wp_error( $result ) || $status < 200 || $status >= 300 ) {
		if ( ! is_wp_error( $result ) ) delete_option( 'lavuon_pending' );
		return 'Chưa xác nhận được yêu cầu. Kiểm tra dịch vụ triển khai trước khi gửi lại.';
	}
	return 'Đã gửi yêu cầu. Kiểm tra phiên bản sau khi dựng xong.';
}

function check_release( $target, $config ) {
	$pending = get_option( 'lavuon_pending' );
	$expected = $pending && $pending['target'] === $target ? $pending['revision'] : revision();
	$url = trailingslashit( $config['site'] ) . 'lavuon-release.json?v=' . rawurlencode( $expected );
	$response = wp_safe_remote_get( $url, [ 'timeout' => 8, 'redirection' => 0, 'limit_response_size' => 2048 ] );
	$data = json_decode( wp_remote_retrieve_body( $response ), true );
	if ( wp_remote_retrieve_response_code( $response ) !== 200 || ( $data['revision'] ?? '' ) !== $expected || ( $data['target'] ?? '' ) !== $target ) {
		return 'Chưa thấy đúng phiên bản. Kiểm tra hàng đợi hoặc nhật ký dựng website.';
	}
	if ( $pending && $pending['target'] === $target ) delete_option( 'lavuon_pending' );
	if ( $expected !== revision() ) return 'Bản dựng trước đã xong, có nội dung mới cần xem trước.';
	update_option( 'lavuon_' . $target . '_ready', $expected, false );
	if ( $target === 'production' ) delete_option( 'lavuon_changed' );
	return $target === 'production' ? 'Website đã cập nhật.' : 'Bản xem trước đã sẵn sàng.';
}

add_action( 'admin_post_lavuon_publish', static function () {
	if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Không đủ quyền.' );
	check_admin_referer( 'lavuon-publish' );
	$target = sanitize_key( $_POST['target'] ?? '' );
	$config = publication_config()[ $target ] ?? null;
	if ( ! $config || ! $config['site'] ) wp_die( 'Chưa cấu hình website.' );
	$id = revision();
	if ( ( $_POST['revision'] ?? '' ) !== $id ) wp_die( 'Dữ liệu đã thay đổi. Mở lại trang xuất bản.' );
	$message = isset( $_POST['check'] ) ? check_release( $target, $config ) : request_build( $target, $config, $id );
	history_entry( $config['label'] . ' · ' . $message, $id );
	wp_safe_redirect( settings_url( 'publish' ) );
	exit;
} );

function render_publication() {
	$id = revision();
	$current = get_option( 'lavuon_production_ready' ) === $id;
	$preview = get_option( 'lavuon_preview_ready' ) === $id;
	$pending = get_option( 'lavuon_pending' );
	echo '<h2>' . esc_html( $current ? 'Đã cập nhật' : ( $preview ? 'Sẵn sàng xuất bản' : 'Cần xem trước' ) ) . ' · ' . esc_html( substr( $id, 0, 8 ) ) . '</h2>';
	echo '<p>' . esc_html( implode( ' · ', array_keys( get_option( 'lavuon_changed', [] ) ) ) ) . '</p>';
	echo '<p>Bản dựng dùng tất cả nội dung đã công khai trên WordPress và các thiết lập đã lưu. Bài viết và bản nháp được loại trừ.</p>';
	if ( $pending ) echo '<p>Đang chờ xác nhận bản dựng ' . esc_html( substr( $pending['revision'], 0, 8 ) ) . '. Kiểm tra nhật ký nếu quá 30 phút.</p>';
	foreach ( publication_config() as $target => $config ) {
		$enabled = $config['hook'] && $config['site'];
		?>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'lavuon-publish' ); ?>
			<input type="hidden" name="action" value="lavuon_publish">
			<input type="hidden" name="revision" value="<?php echo esc_attr( $id ); ?>">
			<input type="hidden" name="target" value="<?php echo esc_attr( $target ); ?>">
			<p><button class="button button-primary" <?php disabled( ! $enabled || ( $target === 'production' && ! $preview ) ); ?>><?php echo esc_html( $config['label'] ); ?></button>
			<?php if ( $enabled ) : ?><button class="button" name="check" value="1">Kiểm tra phiên bản</button>
			<a class="button" href="<?php echo esc_url( $config['site'] ); ?>" target="_blank" rel="noopener">Mở trang</a>
			<?php else : ?>Chưa kết nối dịch vụ triển khai.<?php endif; ?></p>
		</form>
		<?php
	}
	echo '<h2>Lịch sử gần đây</h2>';
	foreach ( get_option( 'lavuon_history', [] ) as $entry ) {
		echo '<p>' . esc_html( wp_date( 'd/m/Y H:i', $entry['time'] ) . ' · ' . substr( $entry['id'], 0, 8 ) . ' · ' . $entry['message'] ) . '</p>';
	}
}
