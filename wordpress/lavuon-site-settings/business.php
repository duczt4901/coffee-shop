<?php
namespace LaVuon\SiteSettings;

defined( 'ABSPATH' ) || exit;

function service_columns() {
	return [
		'name' => 'Tên dịch vụ', 'description' => 'Mô tả', 'url' => 'URL công khai trên lavuon.cafe (tùy chọn)',
		'area' => 'Khu vực (phân cách bằng dấu chấm phẩy)', 'price' => 'Giá cố định (VND, để trống nếu báo giá riêng)',
	];
}

function render_services( $name, $rows ) {
	$rows = is_array( $rows ) ? array_values( $rows ) : [];
	$rows[] = [];
	foreach ( $rows as $index => $row ) {
		echo '<fieldset><legend><strong>Dịch vụ ' . ( $index + 1 ) . '</strong></legend>';
		foreach ( service_columns() as $key => $label ) {
			printf( '<p><label>%s<br><input class="regular-text" type="%s" maxlength="500" name="%s" value="%s"></label></p>',
				esc_html( $label ), $key === 'url' ? 'url' : 'text',
				esc_attr( $name . '[' . $index . '][' . $key . ']' ), esc_attr( $row[ $key ] ?? '' ) );
		}
		echo '</fieldset>';
	}
}

function business_error( $message ) {
	add_settings_error( OPTION, 'business', $message );
	return false;
}

function clean_services( $rows ) {
	if ( ! is_array( $rows ) ) return business_error( 'Kiểm tra danh sách dịch vụ.' );
	$result = [];
	foreach ( $rows as $row ) {
		$item = [];
		foreach ( service_columns() as $key => $label ) {
			$item[ $key ] = sanitize_text_field( $row[ $key ] ?? '' );
		}
		if ( ! array_filter( $item, 'strlen' ) ) continue;
		if ( $item['name'] === '' || $item['description'] === '' || in_array( $item['name'], array_column( $result, 'name' ), true ) )
			return business_error( 'Mỗi dịch vụ cần tên riêng và mô tả.' );
		if ( $item['url'] && ! preg_match( '~^https://lavuon\.cafe/[^\s]*$~iD', $item['url'] ) )
			return business_error( 'Dùng URL https://lavuon.cafe/ cho dịch vụ.' );
		if ( $item['price'] !== '' && ! preg_match( '/^[1-9]\d{0,11}$/D', $item['price'] ) )
			return business_error( 'Giá dịch vụ phải là số đồng nguyên dương.' );
		$result[] = $item;
	}
	return $result;
}

function valid_business( $values ) {
	$v = static function ( $key ) use ( $values ) { return $values[ 'site_business_' . $key ] ?? ''; };
	if ( $v( 'map' ) && ! preg_match( '~^https://(?:(?:www\.|maps\.)?google\.com(?:\.vn)?|maps\.app\.goo\.gl|goo\.gl)/~i', $v( 'map' ) ) )
		return business_error( 'Hãy nhập liên kết HTTPS từ Google Maps.' );
	if ( $v( 'street' ) || $v( 'locality' ) || $v( 'region' ) || $v( 'country' ) || $v( 'postal' ) ) {
		if ( ! $v( 'street' ) || ! $v( 'locality' ) || ! $v( 'region' ) || ! preg_match( '/^[a-z]{2}$/iD', $v( 'country' ) ) )
			return business_error( 'Điền số nhà, địa phương, tỉnh và mã quốc gia gồm hai chữ cái.' );
	}
	$lat = $v( 'latitude' );
	$lng = $v( 'longitude' );
	if ( ( $lat !== '' || $lng !== '' ) && ( ! is_numeric( $lat ) || ! is_numeric( $lng ) || abs( (float) $lat ) > 90 || abs( (float) $lng ) > 180 ) )
		return business_error( 'Kiểm tra lại cặp tọa độ.' );
	for ( $i = 1; $i <= 7; $i++ ) {
		$hours = $v( 'hours_' . $i );
		if ( $hours === '' ) continue;
		foreach ( explode( ',', $hours ) as $range ) {
			if ( ! preg_match( '/^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d)$/D', trim( $range ), $parts ) || $parts[1] === $parts[2] )
				return business_error( 'Kiểm tra giờ mở cửa, ví dụ 07:00-11:30, 13:00-18:00.' );
		}
	}
	return true;
}
