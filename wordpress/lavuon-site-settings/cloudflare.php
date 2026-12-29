<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

function cloudflare_group() {
	static $group;
	if ( ! $group ) $group = json_decode( file_get_contents( __DIR__ . '/acf-cloudflare.json' ), true )[0];
	return $group;
}

add_action( 'acf/init', static function () {
	acf_add_local_field_group( cloudflare_group() );
} );

function cloudflare_field( $target ) {
	return 'field_lavuon_cloudflare_' . $target;
}

// Use only server-side constants. wp_salt() can fall back to database values.
function cloudflare_key( $target ) {
	if ( ! function_exists( 'sodium_crypto_secretbox' ) || ! function_exists( 'sodium_crypto_secretbox_open' ) ) return '';
	$secret = defined( 'LAVUON_CLOUDFLARE_KEY' ) ? LAVUON_CLOUDFLARE_KEY : ( defined( 'AUTH_KEY' ) ? AUTH_KEY : '' );
	if ( ! is_string( $secret ) || strlen( $secret ) < 32 || strpos( $secret, 'put your unique phrase here' ) !== false ) return '';
	return hash_hkdf( 'sha256', $secret, 32, 'lavuon/cloudflare/v1/' . get_current_blog_id() . '/' . $target );
}

function valid_cloudflare_hook( $url ) {
	return is_string( $url ) && preg_match( '#\Ahttps://api\.cloudflare\.com/client/v4/workers/builds/deploy_hooks/[a-zA-Z0-9_-]{16,256}\z#', $url );
}

function cloudflare_stored( $target ) {
	return function_exists( 'get_field' ) ? get_field( cloudflare_field( $target ), 'option', false ) : '';
}

function cloudflare_hook( $target ) {
	$constant = $target === 'preview' ? 'LAVUON_PREVIEW_HOOK' : 'LAVUON_PUBLISH_HOOK';
	if ( defined( $constant ) ) return valid_cloudflare_hook( constant( $constant ) ) ? constant( $constant ) : '';
	$value = cloudflare_stored( $target );
	if ( ! is_string( $value ) || substr( $value, 0, 3 ) !== 'v1:' ) return '';
	$key = cloudflare_key( $target );
	$data = base64_decode( substr( $value, 3 ), true );
	if ( ! $key || ! $data || strlen( $data ) < 41 ) return '';
	$url = sodium_crypto_secretbox_open( substr( $data, 24 ), substr( $data, 0, 24 ), $key );
	return valid_cloudflare_hook( $url ) ? $url : '';
}

function cloudflare_save( $target, $input ) {
	if ( ! in_array( $target, [ 'preview', 'production' ], true ) || ! function_exists( 'update_field' ) ) return 'Thiếu ACF hoặc đích không hợp lệ.';
	if ( defined( $target === 'preview' ? 'LAVUON_PREVIEW_HOOK' : 'LAVUON_PUBLISH_HOOK' ) ) return 'Hook do máy chủ quản lý.';
	if ( ! empty( $input['remove'] ) ) {
		delete_field( cloudflare_field( $target ), 'option' );
		if ( cloudflare_stored( $target ) ) return 'Không xóa được hook.';
		if ( $target === 'preview' ) delete_option( 'lavuon_cloudflare_origin' );
	} else {
		$url = is_string( $input['hook'] ?? null ) ? trim( $input['hook'] ) : '';
		$origin = is_string( $input['origin'] ?? null ) ? rtrim( trim( $input['origin'] ), '/' ) : '';
		if ( $target === 'preview' && ! defined( 'LAVUON_PREVIEW_URL' ) ) {
			if ( ! preg_match( '#\Ahttps://(?:[a-z0-9-]+\.)+(?:workers\.dev|lavuon\.cafe)\z#i', $origin ) || strtolower( $origin ) === 'https://www.lavuon.cafe' ) {
				return 'Nhập địa chỉ HTTPS của trang xem trước trên workers.dev hoặc tên miền con của lavuon.cafe, không kèm đường dẫn.';
			}
		}
		if ( $url === '' && ( $target !== 'preview' || defined( 'LAVUON_PREVIEW_URL' ) || $origin === get_option( 'lavuon_cloudflare_origin', '' ) ) ) return '';
		if ( $url !== '' ) {
			if ( ! valid_cloudflare_hook( $url ) ) return 'Cần URL Deploy Hook của Cloudflare Workers Builds.';
			$other = $target === 'preview' ? 'production' : 'preview';
			if ( $url === publication_config()[ $other ]['hook'] ) return 'Hai môi trường phải dùng hai hook riêng.';
			$key = cloudflare_key( $target );
			if ( ! $key ) return 'Cần Sodium và khóa máy chủ hợp lệ để lưu hook.';
			$nonce = random_bytes( SODIUM_CRYPTO_SECRETBOX_NONCEBYTES );
			$encrypted = 'v1:' . base64_encode( $nonce . sodium_crypto_secretbox( $url, $nonce, $key ) );
			update_field( cloudflare_field( $target ), $encrypted, 'option' );
			if ( cloudflare_hook( $target ) !== $url ) return 'Không xác nhận được hook vừa lưu.';
		}
		if ( $target === 'preview' && ! defined( 'LAVUON_PREVIEW_URL' ) ) {
			update_option( 'lavuon_cloudflare_origin', $origin, false );
			if ( get_option( 'lavuon_cloudflare_origin' ) !== $origin ) return 'Không lưu được địa chỉ xem trước.';
		}
	}
	delete_option( 'lavuon_preview_ready' );
	delete_option( 'lavuon_pending' );
	return '';
}

add_action( 'admin_post_lavuon_cloudflare', static function () {
	if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Không đủ quyền.' );
	check_admin_referer( 'lavuon-hooks-v24' );
	$input = wp_unslash( $_POST );
	$error = cloudflare_save( $input['target'] ?? '', $input );
	if ( $error ) wp_die( esc_html( $error ), '', [ 'back_link' => true ] );
	wp_safe_redirect( add_query_arg( 'saved', '1', settings_url( 'cloudflare' ) ) );
	exit;
} );

function render_cloudflare() {
	if ( ! current_user_can( 'manage_options' ) ) return;
	if ( isset( $_GET['saved'] ) ) echo '<div class="notice notice-success"><p>Đã cập nhật cấu hình Cloudflare.</p></div>';
	if ( ! function_exists( 'update_field' ) || ! cloudflare_key( 'preview' ) ) {
		echo '<div class="notice notice-error"><p>Cần ACF, PHP Sodium và khóa máy chủ để lưu hook.</p></div>';
	}
	$config = publication_config();
	foreach ( cloudflare_group()['fields'] as $field ) {
		$target = substr( $field['name'], strlen( 'lavuon_cloudflare_' ) );
		$managed = defined( $target === 'preview' ? 'LAVUON_PREVIEW_HOOK' : 'LAVUON_PUBLISH_HOOK' );
		$stored = cloudflare_stored( $target );
		$state = $config[ $target ]['hook'] ? 'Đã cấu hình' : ( $stored ? 'Không đọc được, cần nhập lại' : 'Chưa cấu hình' );
		?>
		<h2><?php echo esc_html( $field['label'] . ' · ' . $state ); ?></h2>
		<?php if ( $managed ) { echo '<p>Máy chủ quản lý hook này.</p>'; continue; } ?>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" autocomplete="off">
			<?php wp_nonce_field( 'lavuon-hooks-v24' ); ?>
			<input type="hidden" name="action" value="lavuon_cloudflare">
			<input type="hidden" name="target" value="<?php echo esc_attr( $target ); ?>">
			<?php if ( $target === 'preview' && ! defined( 'LAVUON_PREVIEW_URL' ) ) : ?>
				<p><label>Địa chỉ trang xem trước<br><input class="regular-text" type="url" name="origin" placeholder="https://preview.lavuon.cafe" value="<?php echo esc_attr( $config['preview']['site'] ); ?>" required></label></p>
			<?php endif; ?>
			<p><label><?php echo esc_html( $field['label'] ); ?><br>
				<input class="regular-text" type="password" name="hook" autocomplete="new-password" maxlength="350" placeholder="<?php echo $stored ? '••••••••••••' : 'Dán URL Deploy Hook'; ?>">
			</label></p>
			<p><button class="button button-primary">Lưu <?php echo esc_html( $field['label'] ); ?></button>
			<?php if ( $stored ) : ?>
				<button class="button" type="submit" name="remove" value="1" formnovalidate>Xóa <?php echo esc_html( $field['label'] ); ?></button>
			<?php endif; ?></p>
		</form>
		<?php
	}
	echo '<p>Xóa hook ở đây chỉ ngắt kết nối. Để thu hồi URL, hãy xóa hook trên Cloudflare.</p>';
	echo '<p><a href="' . esc_url( settings_url( 'publish' ) ) . '">Xem trạng thái và xuất bản website</a></p>';
	foreach ( $config as $target => $entry ) {
		$last = get_option( 'lavuon_cloudflare_last_' . $target );
		if ( $last ) echo '<p>' . esc_html( $entry['label'] . ' · Đã xác nhận lúc ' . wp_date( 'd/m/Y H:i', $last ) ) . '</p>';
	}
}
