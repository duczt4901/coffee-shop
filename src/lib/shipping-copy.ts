import { freeShippingThreshold, shippingFee } from "@/lib/checkout-config";
import { formatPrice } from "@/lib/commerce";

const threshold = formatPrice(freeShippingThreshold);
const fee = formatPrice(shippingFee);

export function formatShippingCopy(text: string) {
    return text.replaceAll("{free_shipping}", threshold).replaceAll("{shipping_fee}", fee);
}
