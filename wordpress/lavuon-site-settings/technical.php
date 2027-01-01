<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

function technical_columns( $key ) {
	return [ 'from' => 'Đường dẫn cũ', 'to' => 'Đường dẫn mới' ];
}

function render_technical_rows( $key, $name, $rows ) {
	$columns = technical_columns( $key );
	$rows[] = [];
	echo '<div style="overflow:auto"><table class="widefat striped"><thead><tr>';
	foreach ( $columns as $label ) echo '<th scope="col">' . esc_html( $label ) . '</th>';
	echo '</tr></thead><tbody>';
	foreach ( $rows as $n => $row ) {
		echo '<tr>';
		foreach ( $columns as $col => $label ) {
			printf( '<td><input type="text" aria-label="%s" name="%s" value="%s" size="32"></td>',
				esc_attr( $label . ' ' . ( $n + 1 ) ), esc_attr( $name . '[' . $n . '][' . $col . ']' ), esc_attr( $row[ $col ] ?? '' ) );
		}
		echo '</tr>';
	}
	echo '</tbody></table></div>';
}

function clean_technical_rows( $key, $rows ) {
	if ( ! is_array( $rows ) ) return business_error( 'Danh sách SEO không hợp lệ.' );
	$out = $seen = [];
	foreach ( $rows as $row ) {
		$r = [];
		foreach ( technical_columns( $key ) as $col => $label ) {
			$r[ $col ] = trim( sanitize_text_field( $row[ $col ] ?? '' ) );
		}
		if ( ! array_filter( $r, 'strlen' ) ) continue;
		if ( isset( $r['from'] ) ) {
			foreach ( [ 'from', 'to' ] as $col ) {
				if ( ! preg_match( '~^/(?:[a-z0-9_-]+/)*[a-z0-9_-]*$~D', $r[ $col ] ) ||
					preg_match( '~^/(api|gio-hang|thanh-toan|tra-cuu-don-hang|images|videos|data|_next|404)(/|$)~', $r[ $col ] ) )
					return business_error( 'Kiểm tra đường dẫn chuyển hướng.' );
				$r[ $col ] = rtrim( $r[ $col ], '/' ) . '/';
			}
			if ( $r['from'] === '/' || $r['from'] === $r['to'] ) return business_error( 'Không chuyển hướng trang chủ hoặc về chính nó.' );
			$id = $r['from'];
		}
		if ( isset( $seen[ $id ] ) ) return business_error( 'Đường dẫn cũ bị trùng.' );
		$seen[ $id ] = true;
		$out[] = $r;
	}
	if ( $key === 'site_technical_redirects' ) {
		foreach ( $out as $r ) if ( isset( $seen[ $r['to'] ] ) ) return business_error( 'Hãy chuyển thẳng đến trang cuối.' );
	}
	return $out;
}
