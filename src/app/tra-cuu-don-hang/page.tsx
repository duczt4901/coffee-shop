import type { Metadata } from "next";
import Link from "next/link";
import { OrderLookup } from "./OrderLookup";
import print from "@/styles/CoffeePrint.module.css";
import styles from "./OrderLookup.module.css";

export const metadata: Metadata = {
    title: "Tra cứu đơn hàng | Là Vườn Coffee",
    alternates: null, openGraph: null, twitter: null,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function Page() {
    return (
        <div data-page="order-lookup" data-coffee-print="before after" className={print.sprigs}>
            <section className={styles.lookup} data-section="order-lookup" aria-labelledby="lookup-title">
                <header>
                    <h1 id="lookup-title">Tra cứu đơn hàng</h1>
                    <p>Mã tra cứu có trên biên nhận và trong bản tóm tắt tải về sau khi đặt hàng.</p>
                </header>
                <OrderLookup />
                <p>Chưa có mã hoặc đã mất mã? <Link href="/lien-he/">Liên hệ Là Vườn</Link></p>
            </section>
        </div>
    );
}
