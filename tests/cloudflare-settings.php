<?php
// Offline WordPress/ACF boundary. No real HTTP, plugin activation or credentials.
use function LaVuon\SiteSettings\{cloudflare_save, cloudflare_hook, cloudflare_field, render_cloudflare, revision, request_build, confirmed_preview, release_matches, check_release};
defined( 'PHP_SAPI' ) && PHP_SAPI === 'cli' || exit;
define( 'ABSPATH', __DIR__ );
define( 'AUTH_KEY', bin2hex( random_bytes( 32 ) ) );
function get_current_blog_id() { return 1; }
function add_action( ...$args ) {}
function get_field( $key ) { return $GLOBALS['acf'][ $key ] ?? ''; }
function update_field( $key, $value ) { $GLOBALS['acf'][ $key ] = $value; }
function delete_field( $key ) { unset( $GLOBALS['acf'][ $key ] ); }
function get_option( $key, $fallback = false ) { return $GLOBALS['options'][ $key ] ?? $fallback; }
function update_option( $key, $value ) { $GLOBALS['options'][ $key ] = $value; return true; }
function delete_option( $key ) { unset( $GLOBALS['options'][ $key ] ); }
function add_option( $key, $value ) { return ! get_option( $key ) && update_option( $key, $value ); }
function set_transient( $key, $value, $ttl ) { return update_option( $key, $value ); }
function get_transient( $key ) { return get_option( $key ); }
function wp_generate_uuid4() { return '01234567-89ab-4cde-8123-' . bin2hex( random_bytes( 6 ) ); }
function wp_is_uuid( $id ) { return strlen( $id ) === 36; }
function wp_safe_remote_post( $url, $args ) {
	$GLOBALS['sent'][] = $url;
	return [ 'success' => true, 'result' => [ 'build_uuid' => wp_generate_uuid4() ] ];
}
function wp_safe_remote_get() { return $GLOBALS['release']; }
function wp_remote_retrieve_body( $r ) { return json_encode( $r ); }
function wp_remote_retrieve_response_code() { return 200; }
function is_wp_error() { return false; }
function trailingslashit( $url ) { return $url . '/'; }
function current_user_can() { return true; }
function esc_html( $v ) { return htmlspecialchars( $v ); }
function esc_attr( $v ) { return htmlspecialchars( $v ); }
function esc_url( $v ) { return $v; }
function admin_url( $v ) { return $v; }
function settings_url( $v ) { return $v; }
function wp_nonce_field() {}
function check( $ok, $label ) { if ( ! $ok ) throw new \Exception( $label ); }
require __DIR__ . '/../wordpress/lavuon-site-settings/cloudflare.php';
require __DIR__ . '/../wordpress/lavuon-site-settings/publishing.php';
$base = 'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/';
$preview = $base . wp_generate_uuid4();
$production = $base . wp_generate_uuid4();
$origin = 'https://preview.lavuon.cafe';
check( ! cloudflare_hook( 'production' ), 'no default hook' );
$id = revision();
request_build( 'production', $id );
check( empty( $sent ), 'no unconfigured build' );
foreach ( [ 'https://other.example', $production . '?extra', $production . '/x', 'http://localhost', $production . '#bad' ] as $bad ) {
	check( cloudflare_save( 'production', [ 'hook' => $bad ] ) !== '', 'invalid hook' );
}
check( ! cloudflare_save( 'production', [ 'hook' => $production ] ), 'save production' );
check( ! cloudflare_save( 'production', [ 'hook' => '' ] ) && cloudflare_hook( 'production' ) === $production, 'empty retains value' );
check( cloudflare_save( 'preview', [ 'hook' => $production, 'origin' => $origin ] ) !== '', 'separate workers' );
check( ! cloudflare_save( 'preview', [ 'hook' => $preview, 'origin' => $origin ] ), 'save preview' );
ob_start();
render_cloudflare();
$html = ob_get_clean();
check( strpos( $html, $base ) === false && strpos( json_encode( $acf, JSON_UNESCAPED_SLASHES ), $base ) === false, 'secret not rendered or stored in plaintext' );
check( strpos( $html, 'Preview Hook' ) !== false, 'preview control' );
$field = cloudflare_field( 'production' );
$acf[ $field ] = get_field( cloudflare_field( 'preview' ) );
check( ! cloudflare_hook( 'production' ), 'wrong target fails closed' );
check( ! cloudflare_save( 'production', [ 'hook' => $production ] ), 'replace' );
request_build( 'production', $id );
check( empty( $sent ), 'do not skip preview' );
request_build( 'preview', $id );
request_build( 'preview', $id );
check( $sent === [ $preview ], 'preview only with duplicate protection' );
$pending = get_option( 'lavuon_pending' );
$release = [ 'revision' => $id, 'target' => 'preview', 'marker' => str_repeat( '0', 64 ), 'commit' => str_repeat( 'a', 40 ) ];
check_release( 'preview' );
check( ! confirmed_preview( $id ), 'reject stale marker' );
$release['marker'] = $pending['marker'];
check_release( 'preview' );
check( confirmed_preview( $id ) && ! get_option( 'lavuon_pending' ), 'confirmed preview' );
request_build( 'production', $id, 'outdated' );
check( $sent === [ $preview ], 'stale approval' );
request_build( 'production', $id, $release['marker'] );
check( $sent === [ $preview, $production ], 'approved production' );
$query = [ 'lv_build' => get_option( 'lavuon_pending' )['marker'], 'lv_target' => 'production', 'lv_commit' => $release['commit'] ];
check( release_matches( $query ), 'same commit' );
check( ! release_matches( [ 'lv_commit' => str_repeat( 'b', 40 ) ] + $query ), 'different commit' );
$release['marker'] = $query['lv_build'];
$release['target'] = 'production';
check_release( 'production' );
check( ! get_option( 'lavuon_pending' ), 'production status' );
update_option( 'lavuon_revision', wp_generate_uuid4() );
check( ! confirmed_preview( revision() ) && ! release_matches( $query ), 'changed content' );
check( release_matches( [ 'lv_build' => str_repeat( 'c', 64 ) ] + $query ), 'Git pushes stay independent' );
check( ! cloudflare_save( 'preview', [ 'remove' => 1 ] ) && ! cloudflare_hook( 'preview' ) && cloudflare_hook( 'production' ) === $production, 'remove only preview' );
echo "Cloudflare preview, production and Git checks passed.\n";
