// Older WordPress snapshots reference the previous heading in both page copy and product descriptions.
export function formatProductCopy(text: string) {
    return text.replaceAll("Thông tin hạt cà phê", "Về hạt cà phê");
}
