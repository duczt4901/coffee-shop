<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

function layout() {
	static $pages;
	if ( $pages === null ) $pages = json_decode( file_get_contents( __DIR__ . '/layout.json' ), true );
	return $pages;
}

function migrated() {
	return (int) get_option( 'lavuon_content_version', 1 ) === 2;
}

function settings_url( $tab ) {
	return add_query_arg( [ 'page' => MENU, 'tab' => $tab ], admin_url( 'options-general.php' ) );
}

function settings_tabs() {
	$tabs = [
		'technical' => [ 'SEO và liên kết', '/^site_technical_/', 'Chỉnh chuyển hướng 301 cho đường dẫn cũ. Đồng bộ và dựng lại website để áp dụng.' ],
		'business' => [ 'Doanh nghiệp và dịch vụ', '/^site_business_/', 'Điện thoại, email và mạng xã hội lấy từ Liên hệ. Tên và logo lấy từ Yoast. Bỏ trống thông tin chưa xác nhận.' ],
		'contact' => [ 'Liên hệ', '/^site_(?:phone|zalo_url|facebook_|email|address_)/', 'Hiển thị ở chân trang, trang Liên hệ và các nút liên lạc.' ],
		'policy' => [ 'Chính sách bán hàng', '/^site_policy_/', 'Các mục [trống] sẽ hiển thị trên website. Điền theo hồ sơ và quy định thực tế trước khi bán hàng. Mục không áp dụng cần ghi rõ. Phí và ngưỡng miễn phí lấy từ WooCommerce → Phí giao hàng.' ],
		'nav' => [ 'Điều hướng', '/^site_(?:nav_|drawer_)/', 'Thứ tự liên kết chính dùng chung cho menu và chân trang.' ],
		'footer' => [ 'Footer và tư vấn', '/^site_(?:footer_|contact_)/', 'Nhãn và nội dung biểu mẫu tư vấn trên toàn website.' ],
		'explore' => [ 'Khám phá Là Vườn', '/^site_(?:image_)?explore_/', 'Ba thẻ dẫn đến Về chúng tôi, Câu chuyện và Hợp tác bán sỉ.' ],
		'images' => [ 'Thương hiệu', '/^site_image_(?!explore_)/', 'Logo và ảnh chân trang. Chỉnh tên và ảnh chia sẻ chung ở Yoast.' ],
	];
	if ( migrated() ) {
		$tabs['benefits'] = [ 'Quyền lợi', '/^home_benefit/', 'Hiển thị tại Trang chủ và chi tiết sản phẩm. {free_shipping} sẽ hiện thành ' . number_format( shipping_threshold(), 0, ',', '.' ) . ' ₫. Chỉnh mức này trong WooCommerce → Phí giao hàng.' ];
	}
	$tabs['publish'] = [ 'Xuất bản website', '', 'Dựng bản xem trước, kiểm tra phiên bản rồi mở trang để duyệt. Push Git lên nhánh production vẫn tự động deploy.' ];
	$tabs['cloudflare'] = [ 'Cloudflare', '', 'Dùng hai Deploy Hook riêng cho bản xem trước và website chính. Lưu cấu hình không kích hoạt deploy.' ];
	$tabs['migration'] = [ 'Chuyển dữ liệu', '', 'Chuyển nguồn biên tập Quyền lợi, phí giao hàng và Hỏi đáp.' ];
	return $tabs;
}

function home_value( $key, $default ) {
	$id = layout()['home']['id'];
	return metadata_exists( 'post', $id, $key ) ? get_post_meta( $id, $key, true ) : $default;
}

function shipping_threshold() {
	return (int) get_option( 'lavuon_shipping_threshold', home_value( 'home_free_shipping_threshold', 500000 ) );
}

function shipping_fee() {
	return (int) get_option( 'lavuon_shipping_fee', home_value( 'home_shipping_fee', 30000 ) ?: 30000 );
}

add_action( 'admin_menu', static function () {
	if ( ! migrated() ) return;
	add_submenu_page( 'woocommerce', 'Phí giao hàng', 'Phí giao hàng', 'manage_woocommerce', 'lavuon-shipping', __NAMESPACE__ . '\\shipping_page' );
} );

function shipping_page() {
	if ( ! current_user_can( 'manage_woocommerce' ) ) return;
	if ( isset( $_POST['amount'] ) ) {
		check_admin_referer( 'lavuon-shipping' );
		$limits = [ 'options' => [ 'min_range' => 1, 'max_range' => 999999999999 ] ];
		$amount = filter_var( $_POST['amount'], FILTER_VALIDATE_INT, $limits );
		$fee = filter_var( $_POST['fee'] ?? null, FILTER_VALIDATE_INT, $limits );
		if ( $amount && $fee ) {
			update_option( 'lavuon_shipping_threshold', $amount );
			update_option( 'lavuon_shipping_fee', $fee );
			if ( shipping_threshold() === $amount && shipping_fee() === $fee ) {
				echo '<div class="notice notice-success"><p>Đã lưu. Xuất bản website để áp dụng mức mới.</p></div>';
			} else {
				echo '<div class="notice notice-error"><p>Chưa lưu đủ hai mức. Vui lòng kiểm tra và thử lại.</p></div>';
			}
		} else {
			echo '<div class="notice notice-error"><p>Nhập số đồng nguyên dương, không dùng dấu phân cách.</p></div>';
		}
	}
	?>
	<div class="wrap"><h1>Phí giao hàng · Website Là Vườn</h1>
	<p>Đơn COD có tiền hàng đạt ngưỡng được miễn phí giao hàng. Đơn dưới ngưỡng áp dụng phí cố định một lần cho cả đơn.</p>
	<form method="post"><?php wp_nonce_field( 'lavuon-shipping' ); ?>
	<table class="form-table" role="presentation">
	<tr><th scope="row"><label for="amount">Miễn phí giao hàng từ</label></th>
	<td><input id="amount" type="number" name="amount" min="1" step="1" max="999999999999" required value="<?php echo esc_attr( shipping_threshold() ); ?>"> ₫</td></tr>
	<tr><th scope="row"><label for="fee">Phí giao hàng cố định</label></th>
	<td><input id="fee" type="number" name="fee" min="1" step="1" max="999999999999" required value="<?php echo esc_attr( shipping_fee() ); ?>"> ₫</td></tr>
	</table>
	<?php submit_button( 'Lưu mức giao hàng' ); ?></form></div>
	<?php
}

// The field names and ACF IDs stay unchanged. Filter only the page editor.
add_filter( 'acf/prepare_field', static function ( $field ) {
	if ( ! is_admin() || ! function_exists( 'get_current_screen' ) ) return $field;
	$screen = get_current_screen();
	if ( ! $screen || $screen->post_type !== 'page' || $screen->base !== 'post' ) return $field;
	$key = $field['_name'] ?? $field['name'] ?? '';
	if ( migrated() && preg_match( '/^(home_benefit|home_free_shipping_threshold$|home_shipping_fee$|faq_question_answer_|wholesale_faq_selection$)/', $key ) ) return false;
	foreach ( layout() as $page ) {
		foreach ( $page['sections'] as $section => $labels ) {
			if ( ! isset( $labels[ $key ] ) ) continue;
			$field['label'] = $labels[ $key ];
			$field['instructions'] = str_replace( 'Cập nhật rồi build/deploy để website nhận nội dung mới.', '', $field['instructions'] ?? '' );
			return $field;
		}
	}
	return $field;
}, 5 );

add_action( 'admin_enqueue_scripts', static function ( $hook ) {
	if ( ! in_array( $hook, [ 'post.php', 'post-new.php' ], true ) || get_current_screen()->post_type !== 'page' ) return;
	$id = absint( $_GET['post'] ?? 0 );
	foreach ( layout() as $page ) {
		if ( $id !== $page['id'] ) continue;
		wp_enqueue_script( 'lavuon-editor', plugins_url( 'editor.js', __FILE__ ), [], '2.0.0', true );
		wp_add_inline_style( 'common', '.acf-field[data-lavuon-hidden]{display:none!important}' );
		wp_localize_script( 'lavuon-editor', 'lavuonPage', $page );
	}
} );

add_action( 'add_meta_boxes', static function ( $type, $post ) {
	if ( $type === 'page' && in_array( $post->ID, array_column( layout(), 'id' ), true ) ) {
		add_meta_box( 'lavuon-sources', 'Là Vườn · Nội dung dùng chung', static function () {
			echo '<p>Thay đổi tại đây chỉ hiển thị sau khi xuất bản website.</p>';
			foreach ( [ 'contact', 'nav', 'benefits', 'explore', 'publish' ] as $tab ) {
				if ( isset( settings_tabs()[ $tab ] ) ) echo '<p><a href="' . esc_url( settings_url( $tab ) ) . '">' . esc_html( settings_tabs()[ $tab ][0] ) . '</a></p>';
			}
			if ( migrated() ) echo '<p><a href="' . esc_url( admin_url( 'edit.php?post_type=lavuon_faq' ) ) . '">Thư viện hỏi đáp</a></p>';
		}, $type, 'side' );
	}
	if ( $type === 'product' ) {
		add_meta_box( 'lavuon-catalog', 'Là Vườn · Kiểm tra sản phẩm', __NAMESPACE__ . '\\product_notes', 'product', 'side' );
	}
}, 10, 2 );

function product_notes( $post ) {
	echo '<p>Mô tả ngắn nằm dưới tên. Mô tả dài và ảnh xen chữ nằm dưới thông tin hạt. Dùng tiêu đề cấp 2–4, đoạn văn, liên kết, danh sách và ảnh.</p>';
	if ( ! function_exists( 'wc_get_product' ) ) return;
	$product = wc_get_product( $post->ID );
	if ( ! $product ) return;
	$issues = [];
	if ( ! $product->get_image_id() ) $issues[] = 'Thiếu ảnh chính';
	if ( ! $product->get_short_description() ) $issues[] = 'Thiếu mô tả ngắn';
	$labels = array_map( static function ( $attribute ) { return wc_attribute_label( $attribute->get_name() ); }, $product->get_attributes() );
	foreach ( array_diff( [ 'Khối lượng', 'Xuất xứ', 'Sơ chế', 'Giống', 'Độ cao', 'Mức rang' ], $labels ) as $label ) $issues[] = 'Thiếu thuộc tính ' . $label;
	if ( $product->is_type( 'variable' ) ) {
		$sizes = [];
		foreach ( $product->get_children() as $id ) {
			$item = wc_get_product( $id );
			if ( ! $item || $item->get_status() !== 'publish' ) continue;
			$attrs = $item->get_attributes();
			$size = reset( $attrs );
			if ( count( $attrs ) !== 1 || ! $size || in_array( $size, $sizes, true ) ) $issues[] = 'Kiểm tra khối lượng biến thể #' . $id;
			$sizes[] = $size;
			if ( (float) $item->get_price() <= 0 ) $issues[] = 'Kiểm tra giá biến thể #' . $id;
		}
		if ( ! $sizes ) $issues[] = 'Thiếu biến thể đang bán';
	} elseif ( (float) $product->get_price() <= 0 ) $issues[] = 'Kiểm tra giá';
	if ( ! $product->is_in_stock() ) $issues[] = 'Sản phẩm đang hết hàng';
	foreach ( $issues as $issue ) echo '<p>• ' . esc_html( $issue ) . '</p>';
}

add_filter( 'allowed_block_types_all', static function ( $allowed, $context ) {
	if ( ( $context->post->post_type ?? '' ) !== 'post' || $allowed === false ) return $allowed;
	$supported = [ 'core/paragraph', 'core/heading', 'core/image', 'core/list', 'core/list-item', 'core/quote', 'core/separator', 'core/preformatted', 'core/code' ];
	return is_array( $allowed ) ? array_values( array_intersect( $allowed, $supported ) ) : $supported;
}, 10, 2 );
