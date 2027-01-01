<?php
/**
 * Plugin Name: Là Vườn Site Settings
 * Description: Storefront settings and Yoast SEO for the static Là Vườn website.
 * Version: 2.10.0
 * Requires PHP: 7.4
 */

namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

const OPTION = 'lavuon_site_settings';
const LEGACY_PAGE = 293;
const MENU = 'lavuon-site-settings';

require_once __DIR__ . '/editor.php';
require_once __DIR__ . '/questions.php';
require_once __DIR__ . '/cloudflare.php';
require_once __DIR__ . '/publishing.php';
require_once __DIR__ . '/business.php';
require_once __DIR__ . '/technical.php';

function fields() {
	static $fields;
	if ( $fields === null ) {
		$fields = json_decode( file_get_contents( __DIR__ . '/fields.json' ), true );
	}
	return $fields;
}

function valid_image( $value ) {
	$id = absint( $value );
	return in_array( get_post_mime_type( $id ), [ 'image/jpeg', 'image/png', 'image/webp' ], true ) ? $id : 0;
}

function clean_field( $value, $field ) {
	if ( isset( $field['choices'] ) ) {
		return array_values( array_intersect( array_unique( array_filter( (array) $value, 'is_string' ) ), array_keys( $field['choices'] ) ) );
	}
	if ( ! is_scalar( $value ) ) {
		return $field['default'];
	}
	switch ( $field['type'] ?? 'text' ) {
		case 'image':
			return valid_image( $value );
		case 'email':
			return sanitize_email( $value );
		case 'url':
			return esc_url_raw( trim( $value ), [ 'https' ] );
		case 'zalo':
			return preg_match( '~^https://zalo\.me/\w[\w-]+/?$~D', trim( $value ) ) ? trim( $value ) : '';
		case 'phone':
			$value = sanitize_text_field( $value );
			return preg_match( '/^[+]?\d{7,15}$/D', preg_replace( '/[ .()-]/', '', $value ) ) && preg_match( '/^[+\d .()-]+$/D', $value ) ? $value : '';
		case 'textarea':
			return sanitize_textarea_field( $value );
		default:
			return sanitize_text_field( $value );
	}
}

function values() {
	$saved = get_option( OPTION, [] );
	$output = [];
	foreach ( fields() as $key => $field ) {
		$output[ $key ] = $saved[ $key ] ?? $field['default'];
		if ( in_array( $key, [ 'site_address_1', 'site_address_2', 'site_address_3', 'site_email' ], true )
			&& preg_match( '/^(?:Lorem Ipsum — Dolor Sit Amet|123 Lorem Ipsum|Consectetur Adipiscing Elit|lorem@example\.com)$/iu', $output[ $key ] ) ) {
			$output[ $key ] = $field['default'];
		}
		if ( strpos( $key, 'home_benefit' ) === 0 && ( ! migrated() || ! isset( $saved[ $key ] ) ) ) {
			$output[ $key ] = home_value( $key, $field['default'] );
		}
	}
	return $output;
}

function sanitize_settings( $input ) {
	$saved = get_option( OPTION, [] );
	$output = $saved;
	foreach ( fields() as $key => $field ) {
		if ( ! array_key_exists( $key, (array) $input ) || ( isset( $saved[ $key ] ) && $input[ $key ] === $saved[ $key ] ) ) {
			continue;
		}
		if ( strpos( $key, 'site_technical_' ) === 0 ) {
			$rows = clean_technical_rows( $key, $input[ $key ] );
			if ( $rows === false ) return $saved;
			$output[ $key ] = $rows;
			continue;
		}
		if ( $key === 'site_business_services' ) {
			$rows = clean_services( $input[ $key ] );
			if ( $rows === false ) return $saved;
			$output[ $key ] = $rows;
			continue;
		}
		$value = clean_field( $input[ $key ], $field );
		if ( $key === 'site_policy_email' && $value !== '' && $value !== '[trống]' && ! is_email( $value ) ) {
			add_settings_error( OPTION, $key, 'Kiểm tra email tiếp nhận khiếu nại.' );
			return $saved;
		}
		if ( ( ! empty( $field['required'] ) && ( $value === '' || $value === [] ) ) ||
			( $value === '' && is_scalar( $input[ $key ] ) && trim( $input[ $key ] ) !== '' ) ) {
			add_settings_error( OPTION, $key, sprintf( 'Vui lòng kiểm tra mục “%s”.', $field['label'] ) );
			return $saved;
		}
		$output[ $key ] = $value;
	}
	if ( isset( $input['site_business_street'] ) && ! valid_business( $output ) ) return $saved;
	return $output;
}

function migrate() {
	if ( get_option( OPTION, null ) !== null ) {
		return;
	}
	$source = (int) apply_filters( 'lavuon_legacy_site_page_id', LEGACY_PAGE );
	$legacy = [];
	if ( get_post_type( $source ) === 'page' ) {
		foreach ( fields() as $key => $field ) {
			if ( metadata_exists( 'post', $source, $key ) ) {
				$legacy[ $key ] = get_post_meta( $source, $key, true );
			}
		}
	}
	add_option( OPTION, sanitize_settings( $legacy ) );
	if ( ! class_exists( '\WPSEO_Options' ) || get_post_type( $source ) !== 'page' ) {
		return;
	}
	$description = sanitize_textarea_field( get_post_meta( $source, 'site_description', true ) );
	if ( $description !== '' && get_option( 'blogdescription' ) === '' ) {
		update_option( 'blogdescription', $description );
	}
	foreach ( [ 'website_name' => 'site_name', 'alternate_website_name' => 'site_short_name' ] as $option => $field ) {
		$value = sanitize_text_field( get_post_meta( $source, $field, true ) );
		if ( $value !== '' && ! \WPSEO_Options::get( $option ) ) {
			\WPSEO_Options::set( $option, $value );
		}
	}
	$share = valid_image( get_post_meta( $source, 'site_image_share', true ) );
	if ( $share && ! \WPSEO_Options::get( 'og_default_image' ) && ! \WPSEO_Options::get( 'og_default_image_id' ) ) {
		\WPSEO_Options::set( 'og_default_image', wp_get_attachment_url( $share ) );
		\WPSEO_Options::set( 'og_default_image_id', $share );
	}
}

register_activation_hook( __FILE__, __NAMESPACE__ . '\\migrate' );

add_action( 'admin_menu', static function () {
	add_options_page( 'Cấu hình Là Vườn', 'Là Vườn', 'manage_options', MENU, __NAMESPACE__ . '\\render_settings' );
} );

add_action( 'admin_init', static function () {
	register_setting( MENU, OPTION, [ 'type' => 'array', 'sanitize_callback' => __NAMESPACE__ . '\\sanitize_settings' ] );
} );

add_action( 'admin_enqueue_scripts', static function ( $hook ) {
	if ( $hook === 'settings_page_' . MENU ) {
		wp_enqueue_media();
		wp_enqueue_script( MENU, plugins_url( 'media.js', __FILE__ ), [ 'media-editor' ], '1.0.0', true );
	}
} );

function render_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$values = values();
	$sections = settings_tabs();
	$tab = sanitize_key( $_GET['tab'] ?? 'contact' );
	if ( ! isset( $sections[ $tab ] ) ) $tab = 'contact';
	list( $label, $pattern, $hint ) = $sections[ $tab ];
	?>
	<div class="wrap">
		<h1>Cấu hình Là Vườn</h1>
		<p>Quản lý thông tin liên hệ, menu và nội dung dùng chung. Tên website, ảnh chia sẻ và SEO chỉnh trong <a href="<?php echo esc_url( admin_url( 'admin.php?page=wpseo_page_settings' ) ); ?>">Yoast SEO</a>.</p>
		<nav class="nav-tab-wrapper" aria-label="Nhóm cài đặt">
			<?php foreach ( $sections as $id => $section ) : ?>
				<a class="nav-tab <?php echo $tab === $id ? 'nav-tab-active' : ''; ?>" href="<?php echo esc_url( settings_url( $id ) ); ?>"><?php echo esc_html( $section[0] ); ?></a>
			<?php endforeach; ?>
		</nav>
		<p><?php echo esc_html( $hint ); ?></p>
		<?php if ( $tab === 'publish' ) : render_publication();
		elseif ( $tab === 'cloudflare' ) : render_cloudflare();
		elseif ( $tab === 'migration' ) : render_migration();
		else : ?>
		<form method="post" action="options.php">
			<?php settings_fields( MENU ); ?>
				<h2><?php echo esc_html( $label ); ?></h2>
				<table class="form-table" role="presentation">
					<?php foreach ( array_filter( fields(), static function ( $key ) use ( $pattern ) { return preg_match( $pattern, $key ); }, ARRAY_FILTER_USE_KEY ) as $key => $field ) : ?>
						<tr>
							<th scope="row"><label for="<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $field['label'] ); ?></label></th>
							<td><?php render_field( $key, $field, $values[ $key ] ); ?></td>
						</tr>
					<?php endforeach; ?>
				</table>
			<?php submit_button( 'Lưu nhóm ' . $label ); ?>
		</form>
		<?php endif; ?>
	</div>
	<?php
}

function render_field( $key, $field, $value ) {
	$name = OPTION . '[' . $key . ']';
	$type = $field['type'] ?? 'text';
	if ( strpos( $key, 'site_technical_' ) === 0 ) {
		render_technical_rows( $key, $name, $value );
	} elseif ( $key === 'site_business_services' ) {
		render_services( $name, $value );
	} elseif ( isset( $field['choices'] ) ) {
		for ( $position = 0; $position < count( $field['choices'] ); $position++ ) {
			?>
			<select id="<?php echo esc_attr( $position === 0 ? $key : $key . '-' . $position ); ?>" name="<?php echo esc_attr( $name . '[]' ); ?>" aria-label="<?php echo esc_attr( 'Vị trí ' . ( $position + 1 ) ); ?>">
				<option value="">—</option>
				<?php foreach ( $field['choices'] as $choice => $label ) : ?>
					<option value="<?php echo esc_attr( $choice ); ?>" <?php selected( $value[ $position ] ?? '', $choice ); ?>><?php echo esc_html( $label ); ?></option>
				<?php endforeach; ?>
			</select>
			<?php
		}
	} elseif ( $type === 'image' ) {
		?>
		<div data-lavuon-media>
			<input type="hidden" id="<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $name ); ?>" value="<?php echo esc_attr( $value ); ?>">
			<p data-lavuon-preview><?php echo wp_get_attachment_image( $value, 'thumbnail' ); ?></p>
			<button type="button" class="button" data-lavuon-select>Chọn ảnh</button>
			<button type="button" class="button-link" data-lavuon-remove>Bỏ chọn</button>
		</div>
		<?php
	} elseif ( $type === 'textarea' || strlen( $field['default'] ) > 100 ) {
		?><textarea class="large-text" rows="3" id="<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $name ); ?>" maxlength="10000"><?php echo esc_textarea( $value ); ?></textarea><?php
	} else {
		$input = [ 'email' => 'email', 'zalo' => 'url', 'url' => 'url', 'phone' => 'tel' ][ $type ] ?? 'text';
		?><input class="regular-text" type="<?php echo esc_attr( $input ); ?>" id="<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $name ); ?>" value="<?php echo esc_attr( $value ); ?>" maxlength="10000" <?php echo empty( $field['required'] ) ? '' : 'required'; ?>><?php
	}
	if ( ! empty( $field['instructions'] ) ) {
		?><p class="description"><?php echo esc_html( $field['instructions'] ); ?></p><?php
	}
}

add_action( 'rest_api_init', static function () {
	register_rest_route( 'lavuon/v1', '/site-settings', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'callback' => __NAMESPACE__ . '\\public_settings',
	] );
	register_rest_route( 'lavuon/v1', '/seo', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'args' => [
			'products' => [
				'required' => true,
				'validate_callback' => static function ( $ids ) {
					return is_string( $ids ) && 1 === preg_match( '/^[1-9][0-9]{0,9}(?:,[1-9][0-9]{0,9}){0,99}$/D', $ids );
				},
			],
		],
		'callback' => static function ( $request ) {
			$products = [];
			foreach ( array_unique( explode( ',', $request['products'] ) ) as $id ) {
				$head = product_seo( [ 'id' => (int) $id ] );
				if ( is_wp_error( $head ) ) return $head;
				$products[ $id ] = $head;
			}
			return [ 'products' => (object) $products ];
		},
	] );
	register_rest_route( 'lavuon/v1', '/product-seo/(?P<id>[1-9]\d*)', [
		'methods' => 'GET',
		'permission_callback' => '__return_true',
		'callback' => __NAMESPACE__ . '\\product_seo',
	] );
	register_rest_field( [ 'page', 'post' ], 'lavuon_share_image_id', [
		'get_callback' => static function ( $post ) {
			return valid_image( get_post_meta( $post['id'], '_yoast_wpseo_opengraph-image-id', true ) );
		},
		'schema' => [ 'type' => 'integer', 'minimum' => 0, 'readonly' => true, 'context' => [ 'view' ] ],
	] );
} );

function public_settings( $request = null ) {
	if ( $request && ! release_matches( $request ) ) {
		return new \WP_Error( 'lavuon_release_changed', 'Hãy dựng lại bản xem trước.', [ 'status' => 409 ] );
	}
	$fields = values();
	$media = array_intersect_key( $fields, array_filter( fields(), static function ( $field ) {
		return ( $field['type'] ?? '' ) === 'image';
	} ) );
	$fields = array_diff_key( $fields, $media );
	$name = get_bloginfo( 'name' );
	$seo = [ 'productBatch' => true, 'name' => $name, 'description' => get_bloginfo( 'description' ) ];
	if ( class_exists( '\WPSEO_Options' ) ) {
		$seo['name'] = \WPSEO_Options::get( 'website_name' ) ?: $name;
		$seo['shortName'] = (string) \WPSEO_Options::get( 'alternate_website_name' );
		$seo['organization'] = \WPSEO_Options::get( 'company_or_person' ) === 'company' ? ( \WPSEO_Options::get( 'company_name' ) ?: $seo['name'] ) : '';
		$seo['breadcrumbs'] = (bool) \WPSEO_Options::get( 'breadcrumbs-enable' );
		$seo['separator'] = (string) \WPSEO_Options::get( 'breadcrumbs-sep' );
		$seo['sitemap'] = (bool) \WPSEO_Options::get( 'enable_xml_sitemap' );
		$seo['openGraph'] = (bool) \WPSEO_Options::get( 'opengraph' );
		$seo['twitter'] = (bool) \WPSEO_Options::get( 'twitter' );
		$seo['public'] = (bool) get_option( 'blog_public' );
		$media['site_image_share'] = valid_image( \WPSEO_Options::get( 'og_default_image_id' ) );
		$media['organization_logo'] = valid_image( \WPSEO_Options::get( 'company_logo_id' ) );
	}
	$result = [ 'fields' => $fields, 'images' => (object) $media, 'seo' => $seo, 'revision' => revision() ];
	if ( migrated() ) {
		$result['storefront'] = [
			'version' => 2,
			'threshold' => shipping_threshold(),
			'shippingFee' => shipping_fee(),
			'faq' => published_questions(),
			'selection' => question_selection(),
		];
	} else {
		foreach ( array_keys( $fields ) as $key ) {
			if ( strpos( $key, 'home_benefit' ) === 0 ) unset( $result['fields'][ $key ] );
		}
	}
	return $result;
}

add_filter( 'wpseo_exclude_from_sitemap_by_post_ids', static function ( $ids ) {
	$source = (int) apply_filters( 'lavuon_legacy_site_page_id', LEGACY_PAGE );
	if ( get_post_type( $source ) === 'page' && metadata_exists( 'post', $source, 'site_nav_order' ) ) {
		$ids[] = $source;
	}
	return $ids;
} );

// Mirror only intentionally public ACF text fields. The Woo Store API does
// not expose product ACF, so include these in the existing Yoast batch.
function public_product_meta( $id ) {
	$result = [];
	if ( ! function_exists( 'acf_get_field_groups' ) || ! function_exists( 'acf_get_fields' ) ) {
		return $result;
	}
	foreach ( acf_get_field_groups( [ 'post_id' => $id ] ) as $group ) {
		if ( empty( $group['show_in_rest'] ) || empty( $group['active'] ) ) continue;
		foreach ( acf_get_fields( $group ) ?: [] as $field ) {
			$key = $field['name'] ?? '';
			if ( ! preg_match( '/^seo_meta_[a-z][a-z0-9_]{0,79}$/D', $key )
				|| preg_match( '/secret|token|password|api_key|verification/', $key )
				|| ! in_array( $field['type'] ?? '', [ 'text', 'number' ], true ) ) continue;
			$value = get_post_meta( $id, $key, true );
			if ( is_string( $value ) && '' !== trim( $value ) && strlen( $value ) <= 512 ) {
				$result[ $key ] = sanitize_text_field( $value );
			}
		}
	}
	return $result;
}

function product_seo( $request ) {
	$id = (int) $request['id'];
	$post = get_post( $id );
	if ( ! $post || $post->post_type !== 'product' || $post->post_status !== 'publish' || $post->post_password !== '' ) {
		return new \WP_Error( 'lavuon_product_unavailable', 'Sản phẩm không công khai.', [ 'status' => 404 ] );
	}
	$extra = public_product_meta( $id );
	$meta = function_exists( 'YoastSEO' ) ? YoastSEO()->meta->for_post( $id ) : false;
	if ( ! $meta ) {
		return $extra ?: null;
	}
	$fields = [
		'title' => 'title', 'description' => 'description', 'canonical' => 'canonical',
		'og_title' => 'open_graph_title', 'og_description' => 'open_graph_description', 'og_type' => 'open_graph_type',
		'og_locale' => 'open_graph_locale', 'og_site_name' => 'open_graph_site_name',
		'article_publisher' => 'open_graph_article_publisher', 'article_author' => 'open_graph_article_author',
		'article_published_time' => 'open_graph_article_published_time', 'article_modified_time' => 'open_graph_article_modified_time',
		'twitter_card' => 'twitter_card', 'twitter_title' => 'twitter_title', 'twitter_description' => 'twitter_description',
		'twitter_creator' => 'twitter_creator', 'twitter_site' => 'twitter_site', 'twitter_image' => 'twitter_image',
	];
	$data = [];
	foreach ( $fields as $field => $property ) {
		$value = $meta->{$property};
		if ( is_string( $value ) && $value !== '' ) {
			$data[ $field ] = $value;
		}
	}
	$robots = [ 'index' => in_array( 'noindex', (array) $meta->robots, true ) ? 'noindex' : 'index' ];
	foreach ( (array) $meta->robots as $directive ) {
		$key = explode( ':', $directive, 2 )[0];
		$robots[ $key ] = $directive;
	}
	$data['lavuon_share_image_id'] = valid_image( get_post_meta( $id, '_yoast_wpseo_opengraph-image-id', true ) );
	$data['robots'] = $robots;
	$data['schema'] = $meta->schema ?: null;
	$data['og_image'] = [];
	foreach ( (array) $meta->open_graph_images as $image ) {
		if ( is_array( $image ) && ! empty( $image['url'] ) ) {
			$data['og_image'][] = array_intersect_key( $image, array_flip( [ 'url', 'width', 'height', 'type', 'alt' ] ) );
		}
	}
	return $data + $extra;
}
