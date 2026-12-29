<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

const TOPICS = [ 'ca-phe', 'cach-pha', 'bao-quan', 'dat-hang', 'hop-tac' ];
const QUESTION_TYPE = 'lavuon_faq';

function topics() {
	$labels = [];
	foreach ( TOPICS as $i => $key ) {
		$labels[ $key ] = get_post_meta( layout()['faq']['id'], 'faq_title_' . ( $i + 1 ), true ) ?: $key;
	}
	return $labels;
}

add_action( 'init', static function () {
	register_post_type( QUESTION_TYPE, [
		'labels' => [ 'name' => 'Hỏi đáp', 'singular_name' => 'Câu hỏi', 'add_new_item' => 'Thêm câu hỏi', 'edit_item' => 'Sửa câu hỏi', 'search_items' => 'Tìm câu hỏi' ],
		'public' => false, 'publicly_queryable' => false, 'show_ui' => true, 'show_in_menu' => migrated(),
		'rewrite' => false, 'query_var' => false, 'show_in_rest' => false, 'menu_icon' => 'dashicons-editor-help',
		'supports' => [ 'title', 'editor', 'revisions', 'page-attributes' ],
	] );
} );

add_filter( 'user_can_richedit', static function ( $enabled ) {
	return is_admin() && get_post_type() === QUESTION_TYPE ? false : $enabled;
} );

function question_key( $id ) {
	return get_post_meta( $id, '_lavuon_source', true ) ?: 'post-' . $id;
}

function published_questions() {
	$rows = [];
	foreach ( get_posts( [
		'post_type' => QUESTION_TYPE, 'post_status' => 'publish', 'numberposts' => -1,
		'has_password' => false, 'orderby' => [ 'menu_order' => 'ASC', 'ID' => 'ASC' ],
	] ) as $post ) {
		$rows[] = [
			'id' => question_key( $post->ID ),
			'topic' => get_post_meta( $post->ID, '_lavuon_topic', true ) ?: TOPICS[0],
			'question' => $post->post_title, 'answer' => $post->post_content,
		];
	}
	return $rows;
}

function question_selection() {
	return get_option( 'lavuon_question_selection', [
		'wholesale' => array_values( array_filter( (array) get_post_meta( layout()['wholesale']['id'], 'wholesale_faq_selection', true ) ) ),
		'products' => [ 'q17', 'q25', 'q29' ],
	] );
}

function question_locations( $key ) {
	$uses = [ 'Trang FAQ' ];
	foreach ( question_selection() as $name => $ids ) {
		if ( in_array( $key, $ids, true ) ) $uses[] = layout()[ $name ]['title'];
	}
	if ( in_array( $key, [ 'q25', 'q29' ], true ) ) $uses[] = 'Mục bắt buộc dưới nút mua';
	return $uses;
}

add_action( 'add_meta_boxes', static function ( $type, $post ) {
	if ( $type === QUESTION_TYPE ) {
		add_meta_box( 'lavuon-topic', 'Nhóm và nơi sử dụng', static function ( $post ) {
			wp_nonce_field( 'lavuon-question', 'lavuon_question_nonce' );
			echo '<select name="lavuon_topic" aria-label="Nhóm câu hỏi">';
			foreach ( topics() as $id => $label ) {
				echo '<option value="' . esc_attr( $id ) . '" ' . selected( $id, get_post_meta( $post->ID, '_lavuon_topic', true ), false ) . '>' . esc_html( $label ) . '</option>';
			}
			echo '</select><p>' . esc_html( implode( ' · ', question_locations( question_key( $post->ID ) ) ) ) . '</p>';
			echo '<p>Nhập văn bản thuần. Chỉnh tên nhóm ở Trang FAQ. Gỡ khỏi các trang đã chọn trước khi chuyển câu hỏi sang nháp.</p>';
		}, $type, 'side', 'high' );
	}
	if ( $type !== 'page' || ! migrated() ) return;
	foreach ( [ 'wholesale', 'products' ] as $name ) {
		if ( $post->ID !== layout()[ $name ]['id'] ) continue;
		add_meta_box( 'lavuon-selection', 'Câu hỏi hiển thị · ' . layout()[ $name ]['title'], static function () use ( $name ) {
			wp_nonce_field( 'lavuon-selection', 'lavuon_selection_nonce' );
			$chosen = question_selection()[ $name ];
			$items = array_column( published_questions(), null, 'id' );
			echo '<p>Chọn theo thứ tự hiển thị. Bỏ chọn để ẩn. Các câu giống nhau chỉ hiển thị một lần.</p>';
			echo '<div id="lavuon-picks">';
			foreach ( array_merge( $chosen, [ '' ] ) as $key ) {
				echo '<p><select name="lavuon_picks[]" style="max-width:100%" aria-label="Câu hỏi"><option value="">— Bỏ chọn —</option>';
				if ( $key && ! isset( $items[ $key ] ) ) echo '<option selected value="' . esc_attr( $key ) . '">Câu chưa xuất bản · ' . esc_html( $key ) . '</option>';
				foreach ( $items as $id => $item ) {
					echo '<option value="' . esc_attr( $id ) . '" ' . selected( $key, $id, false ) . '>' . esc_html( $item['question'] ) . '</option>';
				}
				echo '</select></p>';
			}
			echo '</div><button type="button" class="button" id="lavuon-more">Thêm vị trí</button>';
			?>
			<script>document.getElementById('lavuon-more').onclick=function(){
				const list=document.getElementById('lavuon-picks'), row=list.lastElementChild.cloneNode(true);
				row.querySelector('select').value=''; list.append(row); row.querySelector('select').focus();
			};</script>
			<?php
		}, $type, 'normal', 'high' );
	}
}, 10, 2 );

add_action( 'save_post', static function ( $id ) {
	if ( wp_is_post_revision( $id ) || wp_is_post_autosave( $id ) || ! current_user_can( 'edit_post', $id ) ) return;
	if ( get_post_type( $id ) === QUESTION_TYPE && wp_verify_nonce( $_POST['lavuon_question_nonce'] ?? '', 'lavuon-question' ) ) {
		$key = sanitize_key( $_POST['lavuon_topic'] ?? '' );
		if ( in_array( $key, TOPICS, true ) ) update_post_meta( $id, '_lavuon_topic', $key );
	}
	if ( ! migrated() || ! wp_verify_nonce( $_POST['lavuon_selection_nonce'] ?? '', 'lavuon-selection' ) ) return;
	foreach ( [ 'wholesale', 'products' ] as $name ) {
		if ( $id !== layout()[ $name ]['id'] ) continue;
		$selection = question_selection();
		$picks = array_filter( array_map( 'sanitize_key', (array) ( $_POST['lavuon_picks'] ?? [] ) ) );
		$selection[ $name ] = array_values( array_unique( array_intersect( $picks, array_column( published_questions(), 'id' ) ) ) );
		update_option( 'lavuon_question_selection', $selection );
	}
}, 10 );

add_filter( 'manage_lavuon_faq_posts_columns', static function ( $columns ) {
	$columns['uses'] = 'Nhóm và nơi sử dụng';
	return $columns;
} );
add_action( 'manage_lavuon_faq_posts_custom_column', static function ( $column, $id ) {
	if ( $column === 'uses' ) {
		$topic = get_post_meta( $id, '_lavuon_topic', true );
		echo esc_html( ( topics()[ $topic ] ?? $topic ) . ' · ' . implode( ', ', question_locations( question_key( $id ) ) ) );
	}
}, 10, 2 );

function transfer_content() {
	if ( migrated() ) return;
	$pages = layout();
	$raw = [];
	foreach ( [ 'home', 'faq', 'wholesale', 'products' ] as $name ) {
		$id = $pages[ $name ]['id'];
		if ( get_post_type( $id ) !== 'page' ) wp_die( 'Kiểm tra ID trang ' . esc_html( $name ) );
		foreach ( $pages[ $name ]['sections'] as $fields ) {
			foreach ( array_keys( $fields ) as $key ) $raw[ $name ][ $key ] = get_post_meta( $id, $key, true );
		}
	}
	$questions = [];
	for ( $i = 1; $i <= 33; $i += 2 ) {
		$title = $raw['faq'][ 'faq_question_answer_' . $i ];
		$answer = $raw['faq'][ 'faq_question_answer_' . ( $i + 1 ) ];
		if ( ! trim( $title ) || ! trim( $answer ) ) wp_die( 'Kiểm tra cặp câu hỏi ' . intval( $i ) );
		$questions[ 'q' . $i ] = [ $title, $answer, TOPICS[ $i < 9 ? 0 : ( $i < 17 ? 1 : ( $i < 23 ? 2 : ( $i < 31 ? 3 : 4 ) ) ) ] ];
	}
	$threshold = home_value( 'home_free_shipping_threshold', 500000 );
	if ( ! filter_var( $threshold, FILTER_VALIDATE_INT, [ 'options' => [ 'min_range' => 1 ] ] ) ) wp_die( 'Kiểm tra ngưỡng giao hàng.' );
	$selected = question_selection();
	foreach ( $selected as $keys ) {
		if ( array_diff( $keys, array_keys( $questions ) ) ) wp_die( 'Kiểm tra lựa chọn câu hỏi của các trang.' );
	}
	$backup = [ 'pages' => $raw, 'settings' => get_option( OPTION, [] ), 'time' => time() ];
	if ( ! get_option( 'lavuon_before_v2' ) && ! add_option( 'lavuon_before_v2', $backup, '', false ) ) wp_die( 'Chưa lưu được bản sao nội dung.' );
	foreach ( $questions as $key => [ $title, $answer, $topic ] ) {
		$found = get_posts( [ 'post_type' => QUESTION_TYPE, 'post_status' => 'any', 'meta_key' => '_lavuon_source', 'meta_value' => $key, 'fields' => 'ids' ] );
		if ( $found ) continue;
		$id = wp_insert_post( wp_slash( [
			'post_type' => QUESTION_TYPE, 'post_status' => 'publish', 'post_title' => $title, 'post_content' => $answer,
			'menu_order' => (int) substr( $key, 1 ), 'meta_input' => [ '_lavuon_source' => $key, '_lavuon_topic' => $topic ],
		] ), true );
		if ( is_wp_error( $id ) ) wp_die( esc_html( $id->get_error_message() ) );
	}
	$rows = array_column( published_questions(), null, 'id' );
	foreach ( $questions as $key => [ $title, $answer ] ) {
		if ( ( $rows[ $key ]['question'] ?? '' ) !== $title || $rows[ $key ]['answer'] !== $answer ) wp_die( 'Dữ liệu câu hỏi chưa khớp. Giữ nguồn cũ.' );
	}
	$benefits = array_filter( values(), static function ( $key ) {
		return strpos( $key, 'home_benefit' ) === 0;
	}, ARRAY_FILTER_USE_KEY );
	update_option( OPTION, $benefits + $backup['settings'] );
	$saved = get_option( OPTION, [] );
	foreach ( $benefits as $key => $value ) {
		if ( ( $saved[ $key ] ?? null ) !== $value ) wp_die( 'Kiểm tra nội dung Quyền lợi. Giữ nguồn cũ.' );
	}
	update_option( 'lavuon_shipping_threshold', (int) $threshold );
	update_option( 'lavuon_question_selection', $selected );
	if ( (int) get_option( 'lavuon_shipping_threshold' ) !== (int) $threshold || get_option( 'lavuon_question_selection' ) !== $selected ) wp_die( 'Chưa lưu đủ dữ liệu.' );
	update_option( 'lavuon_content_version', 2 );
}

// Explicit, one-time import. Never overwrite edited questions or republish drafts.
add_action( 'admin_post_lavuon_practical_faq', static function () {
	if ( ! current_user_can( 'manage_options' ) || ! current_user_can( 'publish_posts' ) || ! migrated() ) wp_die( 'Không thể nhập câu hỏi.' );
	check_admin_referer( 'lavuon-practical-faq' );
	$rows = json_decode( file_get_contents( __DIR__ . '/practical-faq.json' ), true );
	if ( ! $rows || get_option( 'lavuon_practical_faq_done' ) || ! add_option( 'lavuon_faq_import_lock', time(), '', false ) ) wp_die( 'Kiểm tra trạng thái nhập câu hỏi.' );
	register_shutdown_function( static function () { delete_option( 'lavuon_faq_import_lock' ); } );
	foreach ( $rows as $index => $row ) {
		$key = 'practical-' . $index;
		$found = get_posts( [
			'post_type' => QUESTION_TYPE, 'post_status' => [ 'publish', 'draft', 'private', 'pending', 'trash', 'future' ],
			'meta_key' => '_lavuon_practical', 'meta_value' => $key, 'fields' => 'ids',
		] );
		if ( $found ) continue;
		$id = wp_insert_post( wp_slash( [
			'post_type' => QUESTION_TYPE, 'post_status' => 'publish', 'menu_order' => 40 + $index,
			'post_title' => $row['question'], 'post_content' => $row['answer'],
			'meta_input' => [ '_lavuon_practical' => $key, '_lavuon_topic' => $row['topic'] ],
		] ), true );
		if ( is_wp_error( $id ) ) wp_die( esc_html( $id->get_error_message() ) );
	}
	update_option( 'lavuon_practical_faq_done', 1 );
	wp_safe_redirect( admin_url( 'edit.php?post_type=' . QUESTION_TYPE ) );
	exit;
} );

function render_migration() {
	$active = migrated();
	if ( $active && ! get_option( 'lavuon_practical_faq_done' ) ) {
		?>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'lavuon-practical-faq' ); ?>
			<input type="hidden" name="action" value="lavuon_practical_faq">
			<?php submit_button( 'Thêm 9 câu hỏi thực tế vào Hỏi đáp' ); ?>
		</form>
		<?php
	}
	echo '<p>' . ( $active ? 'Đang dùng thư viện Hỏi đáp và cấu hình chung. Các trường cũ vẫn được lưu.' : 'Nguồn hiện tại là các trang ACF. Sao chép 17 câu hỏi, quyền lợi, lựa chọn của trang bán sỉ và ngưỡng giao hàng. Giữ lại dữ liệu gốc.' ) . '</p>';
	echo '<p>Chỉ chuyển nguồn sau khi đã sao lưu và đối chiếu với bản dựng tương thích. Khi quay lại nguồn cũ, thay đổi ở thư viện mới vẫn được lưu riêng.</p>';
	?>
	<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
	<?php wp_nonce_field( 'lavuon-transfer' ); ?>
	<input type="hidden" name="action" value="lavuon_transfer">
	<input type="hidden" name="direction" value="<?php echo $active ? 'legacy' : 'v2'; ?>">
	<?php submit_button( $active ? 'Dùng lại nguồn ACF cũ' : 'Sao lưu nội dung và chuyển nguồn', 'secondary' ); ?>
	</form>
	<?php
}

add_action( 'admin_post_lavuon_transfer', static function () {
	if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Không đủ quyền.' );
	check_admin_referer( 'lavuon-transfer' );
	if ( ! add_option( 'lavuon_transfer_lock', time(), '', false ) ) wp_die( 'Đang chuyển dữ liệu. Hãy kiểm tra trạng thái trước khi thử lại.' );
	register_shutdown_function( static function () { delete_option( 'lavuon_transfer_lock' ); } );
	if ( ( $_POST['direction'] ?? '' ) === 'legacy' ) update_option( 'lavuon_content_version', 1 );
	elseif ( get_option( 'lavuon_transfer_complete' ) ) update_option( 'lavuon_content_version', 2 );
	else {
		transfer_content();
		if ( migrated() ) update_option( 'lavuon_transfer_complete', 1 );
	}
	wp_safe_redirect( settings_url( 'migration' ) );
	exit;
} );
