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
			'lavuon_shipping_threshold' => 'Phí giao hàng', 'lavuon_shipping_fee' => 'Phí giao hàng',
			'lavuon_content_version' => 'Nguồn dữ liệu',
			'blogname' => 'Thương hiệu', 'blogdescription' => 'Thương hiệu', 'wpseo_titles' => 'SEO', 'wpseo_social' => 'SEO' ];
		if ( isset( $map[ $name ] ) ) mark_changed( $map[ $name ] );
	} );
}

function history_entry( $message, $id ) {
	$history = get_option( 'lavuon_history', [] );
	array_unshift( $history, [ 'time' => time(), 'id' => $id, 'message' => $message ] );
	update_option( 'lavuon_history', array_slice( $history, 0, 20 ), false );
}

function publication_config() {
	return [
		'preview' => [
			'label' => 'Bản xem trước',
			'hook' => cloudflare_hook( 'preview' ),
			'site' => defined( 'LAVUON_PREVIEW_URL' ) ? LAVUON_PREVIEW_URL : get_option( 'lavuon_cloudflare_origin', '' ),
		],
		'production' => [
			'label' => 'Website chính',
			'hook' => cloudflare_hook( 'production' ),
			'site' => 'https://lavuon.cafe',
		],
	];
}

function confirmed_preview( $id ) {
	$ready = get_option( 'lavuon_preview_ready' );
	return is_array( $ready ) && ( $ready['revision'] ?? '' ) === $id && ! empty( $ready['commit'] ) ? $ready : null;
}

// Only WordPress-triggered builds carry an approval constraint. Git pushes
// use independent Cloudflare build IDs and always read the latest content.
function release_matches( $query ) {
	$marker = $query['lv_build'] ?? '';
	if ( ! is_string( $marker ) || ! preg_match( '/^[a-f0-9]{64}$/D', $marker ) ) return true;
	$pending = get_option( 'lavuon_pending' );
	$request = ( $pending['marker'] ?? '' ) === $marker ? $pending : get_transient( 'lavuon_build_' . $marker );
	if ( ! $request ) return true;
	if ( $request['revision'] !== revision() || $request['target'] !== ( $query['lv_target'] ?? '' ) ) return false;
	if ( $request['target'] === 'preview' ) return true;
	$ready = confirmed_preview( $request['revision'] );
	return $ready && $ready['marker'] === $request['preview'] && $ready['commit'] === ( $query['lv_commit'] ?? '' );
}

function read_release( $target, $site ) {
	$response = wp_safe_remote_get( trailingslashit( $site ) . 'lavuon-release.json?v=' . wp_generate_uuid4(), [
		'timeout' => 6, 'redirection' => 0, 'limit_response_size' => 2048,
		'headers' => [ 'Cache-Control' => 'no-cache' ],
	] );
	$data = json_decode( wp_remote_retrieve_body( $response ), true );
	if ( wp_remote_retrieve_response_code( $response ) !== 200 || ( $data['target'] ?? '' ) !== $target ||
		! wp_is_uuid( $data['revision'] ?? '' ) || ! is_string( $data['marker'] ?? null ) ||
		! preg_match( '/^[a-f0-9]{64}$/D', $data['marker'] ) || ! is_string( $data['commit'] ?? null ) ||
		! preg_match( '/^[a-f0-9]{40}$/D', $data['commit'] ) ) return null;
	return [ 'revision' => $data['revision'], 'marker' => $data['marker'], 'commit' => $data['commit'] ];
}

function request_build( $target, $id, $approved = '' ) {
	$config = publication_config();
	$hook = $config[ $target ]['hook'] ?? '';
	if ( ! $hook || ! $config[ $target ]['site'] ) return 'Cần cấu hình Cloudflare.';
	$pending = get_option( 'lavuon_pending' );
	if ( $pending && $pending['revision'] === $id && time() < $pending['time'] + 1800 ) return 'Đang chờ bản dựng. Hãy kiểm tra phiên bản.';
	$request = [ 'time' => time(), 'revision' => $id, 'target' => $target ];
	if ( $target === 'production' ) {
		$ready = confirmed_preview( $id );
		if ( ! $ready || $ready['marker'] !== $approved || ! $config['preview']['site'] ||
			read_release( 'preview', $config['preview']['site'] ) !== $ready ) return 'Hãy dựng và kiểm tra lại bản xem trước.';
		$request['preview'] = $approved;
	}
	if ( $id !== revision() || get_option( 'lavuon_pending' ) !== $pending ) return 'Nội dung hoặc yêu cầu đã thay đổi.';
	if ( $pending ) delete_option( 'lavuon_pending' );
	if ( ! add_option( 'lavuon_pending', $request, '', false ) ) return 'Đang có yêu cầu khác.';
	if ( $target === 'preview' ) delete_option( 'lavuon_preview_ready' );
	$response = wp_safe_remote_post( $hook, [ 'timeout' => 12, 'redirection' => 0, 'limit_response_size' => 8192 ] );
	$status = wp_remote_retrieve_response_code( $response );
	$data = json_decode( wp_remote_retrieve_body( $response ), true );
	$uuid = $data['result']['build_uuid'] ?? '';
	if ( is_wp_error( $response ) || $status < 200 || $status >= 300 || empty( $data['success'] ) || ! wp_is_uuid( $uuid ) ) {
		delete_option( 'lavuon_pending' );
		return 'Chưa xác nhận được yêu cầu. Kiểm tra lịch sử Builds trên Cloudflare trước khi thử lại.';
	}
	$marker = hash( 'sha256', $uuid );
	set_transient( 'lavuon_build_' . $marker, $request, 86400 );
	if ( get_option( 'lavuon_pending' ) === $request ) update_option( 'lavuon_pending', $request + [ 'marker' => $marker ], false );
	return $config[ $target ]['label'] . ' · Cloudflare đã nhận yêu cầu. Bấm Kiểm tra phiên bản khi build xong.';
}

function check_release( $target ) {
	$pending = get_option( 'lavuon_pending' );
	if ( empty( $pending['marker'] ) || ( $pending['target'] ?? '' ) !== $target ) return 'Không có bản dựng đang chờ.';
	$config = publication_config();
	$data = read_release( $target, $config[ $target ]['site'] );
	if ( ! $data || $data['marker'] !== $pending['marker'] || get_option( 'lavuon_pending' ) !== $pending ) return 'Chưa thấy bản dựng mới. Kiểm tra lịch sử Builds trên Cloudflare.';
	delete_option( 'lavuon_pending' );
	if ( $data['revision'] !== $pending['revision'] || $data['revision'] !== revision() ) return 'Nội dung đã thay đổi. Hãy dựng lại bản xem trước.';
	update_option( 'lavuon_cloudflare_last_' . $target, time(), false );
	if ( $target === 'preview' ) {
		update_option( 'lavuon_preview_ready', $data, false );
		return 'Bản xem trước đã sẵn sàng. Mở trang để duyệt trước khi deploy.';
	}
	$ready = confirmed_preview( $data['revision'] );
	if ( ! $ready || $data['commit'] !== $ready['commit'] ) return 'Mã nguồn đã thay đổi. Hãy kiểm tra website chính.';
	delete_option( 'lavuon_changed' );
	return 'Đã xác nhận bản deploy trên lavuon.cafe.';
}

add_action( 'admin_post_lavuon_publish', static function () {
	if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Không đủ quyền.' );
	check_admin_referer( 'lavuon-publish-v24' );
	$id = revision();
	$target = $_POST['target'] ?? '';
	if ( ! in_array( $target, [ 'preview', 'production' ], true ) || ( $_POST['revision'] ?? '' ) !== $id ) wp_die( 'Hãy tải lại trang xuất bản.' );
	$message = isset( $_POST['check'] ) ? check_release( $target ) : request_build( $target, $id, $_POST['approved'] ?? '' );
	history_entry( $message, $id );
	wp_safe_redirect( settings_url( 'publish' ) );
	exit;
} );

function render_publication() {
	$id = revision();
	$ready = confirmed_preview( $id );
	$pending = get_option( 'lavuon_pending' );
	$busy = $pending && $pending['revision'] === $id && time() < $pending['time'] + 1800;
	$config = publication_config();
	$history = get_option( 'lavuon_history', [] );
	if ( $history ) echo '<p role="status">' . esc_html( $history[0]['message'] ) . '</p>';
	if ( $busy ) echo '<p>Đang chờ Cloudflare. Nếu build lỗi, có thể gửi lại sau 30 phút.</p>';
	foreach ( $config as $target => $entry ) {
		$preview = $target === 'preview';
		$enabled = $entry['hook'] && $entry['site'];
		$checking = $busy && ( $pending['target'] ?? '' ) === $target;
		?>
		<h2><?php echo $preview ? '1. Xem trước' : '2. Xuất bản lên lavuon.cafe'; ?></h2>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'lavuon-publish-v24' ); ?>
			<input type="hidden" name="action" value="lavuon_publish">
			<input type="hidden" name="revision" value="<?php echo esc_attr( $id ); ?>">
			<input type="hidden" name="target" value="<?php echo esc_attr( $target ); ?>">
			<?php if ( $checking ) : ?>
				<button class="button button-primary" name="check" value="1">Kiểm tra phiên bản</button>
			<?php else : ?>
				<?php if ( ! $preview && $ready ) : ?><input type="hidden" name="approved" value="<?php echo esc_attr( $ready['marker'] ); ?>"><?php endif; ?>
				<button class="button button-primary" <?php disabled( ! $enabled || $busy || ( ! $preview && ! $ready ) ); ?>><?php echo $preview ? 'Dựng bản xem trước' : 'Deploy website'; ?></button>
			<?php endif; ?>
			<?php if ( ! $enabled ) : ?><a href="<?php echo esc_url( settings_url( 'cloudflare' ) ); ?>">Cấu hình Cloudflare</a>
			<?php elseif ( ! $preview || $ready ) : ?><a class="button" href="<?php echo esc_url( $entry['site'] ); ?>" target="_blank" rel="noopener"><?php echo $preview ? 'Mở bản xem trước' : 'Mở website'; ?></a><?php endif; ?>
		</form>
		<?php
	}
	echo '<h2>Lịch sử gần đây</h2>';
	foreach ( $history as $entry ) {
		echo '<p>' . esc_html( wp_date( 'd/m/Y H:i', $entry['time'] ) . ' · ' . substr( $entry['id'], 0, 8 ) . ' · ' . $entry['message'] ) . '</p>';
	}
}
