<?php
/**
 * Plugin Name: Là Vườn · Thông báo Zalo
 * Description: Quản lý mẫu báo đơn của chủ cửa hàng trong WooCommerce bằng ACF.
 * Version: 1.3.0
 */
namespace LaVuon\Zalo;
defined('ABSPATH') || exit;

function schema() {
    static $group;
    if (!$group) {
        $group = json_decode(file_get_contents(__DIR__ . '/acf-zalo.json'), true)[0];
    }
    return $group;
}

add_action('acf/init', static function () {
    acf_add_local_field_group(schema());
});

function current_template() {
    $group = schema();
    $field = $group['fields'][0];
    $value = get_field($field['key'], 'option', false);
    $value = is_string($value) ? trim(str_replace("\r\n", "\n", $value)) : '';
    $value = preg_replace('/^─+\n/mu', '', $value);
    if ($value === '' || $value === $group['lavuon_previous_default'] || $value === $group['lavuon_previous_rows']) {
        return $field['default_value'];
    }
    return $value;
}

add_action('admin_menu', static function () {
    $hook = add_submenu_page('woocommerce', 'Thông báo Zalo', 'Thông báo Zalo', 'manage_options',
        'lavuon-zalo', __NAMESPACE__ . '\\render_settings');
    if ($hook) {
        add_action('load-' . $hook, static function () {
            if (function_exists('acf_enqueue_scripts')) acf_enqueue_scripts();
        });
    }
}, 80);

function render_settings() {
    if (!current_user_can('manage_options')) wp_die('Bạn không có quyền sửa mẫu.');
    if (!function_exists('acf_render_field_wrap')) {
        echo '<div class="notice notice-error"><p>Hãy bật Advanced Custom Fields.</p></div>';
        return;
    }
    $group = schema();
    $field = $group['fields'][0];
    $variables = $group['lavuon_variables'];
    $value = current_template();
    $error = '';
    if (isset($_POST['lavuon_zalo_save'])) {
        check_admin_referer('lavuon_zalo_save');
        $raw = $_POST['acf'][$field['key']] ?? null;
        if (!is_string($raw)) wp_die('Thiếu trường mẫu tin.');
        $allowed = array_fill_keys(['b', 'strong', 'i', 'em', 'u'], []);
        $value = trim(str_replace("\r\n", "\n", wp_kses(wp_unslash($raw), $allowed)));
        if ($value === '') $value = $field['default_value'];
        $rest = str_replace(array_map(static function ($name) { return '{' . $name . '}'; },
            array_keys($variables)), '', $value);
        if (strpbrk($rest, '{}') !== false) {
            $error = 'Chưa lưu. Kiểm tra tên biến và dấu ngoặc nhọn theo bảng bên dưới.';
        } elseif (preg_match('/^.{1501}/us', $value)) {
            $error = 'Chưa lưu. Mẫu tối đa 1.500 ký tự.';
        } else {
            update_field($field['key'], $value, 'option');
            if (current_template() !== $value) $error = 'Không lưu được mẫu. Hãy thử lại.';
        }
        echo '<div class="notice ' . ($error ? 'notice-error' : 'notice-success') . '"><p>'
            . esc_html($error ?: 'Đã lưu mẫu tin cho các lần báo đơn tiếp theo.') . '</p></div>';
    }
    ?>
    <div class="wrap">
        <h1>Thông báo Zalo</h1>
        <p>Bot gửi tin này đến chủ cửa hàng khi website nhận yêu cầu đặt hàng. Thay đổi có hiệu lực sau khi lưu.</p>
        <p>Mẫu chỉ nên chứa nội dung báo đơn. Không nhập token hay mã ghép. Chỉ thêm thông tin cá nhân khi cần thiết.</p>
        <form method="post">
            <?php wp_nonce_field('lavuon_zalo_save'); ?>
            <div class="acf-fields">
                <?php
                $field['prefix'] = 'acf';
                $field['value'] = $value;
                acf_render_field_wrap($field);
                ?>
            </div>
            <?php submit_button('Lưu mẫu tin', 'primary', 'lavuon_zalo_save'); ?>
        </form>
        <h2>Biến có thể dùng</h2>
        <p>Ví dụ, nhập <code>Tiền hàng: {subtotal}</code>. Khi gửi, Bot thay biến bằng giá trị của đơn. Nếu tin vượt 2.000 ký tự sau khi thay biến, Bot dùng mẫu rút gọn.</p>
        <table class="widefat striped">
            <thead><tr><th scope="col">Biến</th><th scope="col">Nội dung hiển thị</th></tr></thead>
            <tbody>
            <?php foreach ($variables as $name => $hint) : ?>
                <tr><th scope="row"><code><?php echo esc_html('{' . $name . '}'); ?></code></th>
                    <td><?php echo esc_html($hint); ?></td></tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>
    <?php
}

add_action('rest_api_init', static function () {
    register_rest_route('wc/v3', '/lavuon-zalo-template', [
        'methods' => 'GET',
        'permission_callback' => static function () {
            return current_user_can('edit_shop_orders') && current_user_can('read_private_shop_orders');
        },
        'callback' => static function ( $request ) {
            if (!function_exists('get_field')) return new \WP_Error('acf_unavailable', 'ACF chưa bật.', ['status' => 503]);
            $template = current_template();
            if ($request->get_header('x-lavuon-zalo-html') !== '1') {
                $template = wp_strip_all_tags($template);
            }
            // Older Workers reject the entire template if they encounter an unknown variable.
            if ($request->get_header('x-lavuon-order-time') !== '1') {
                $template = str_replace([' - {order_time}', '{order_time}'], '', $template);
            }
            $response = rest_ensure_response(['template' => $template]);
            $response->header('Cache-Control', 'private, no-store');
            return $response;
        },
    ]);
});
