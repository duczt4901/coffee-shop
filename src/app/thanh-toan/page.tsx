import type { Metadata } from "next";
import { CheckoutPage } from "@/components/commerce/CheckoutPage";

export const metadata: Metadata = { title: "Thanh toán | Là Vườn Coffee", alternates: null, openGraph: null, twitter: null, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };
export default function Page() {
    return <CheckoutPage />;
}
