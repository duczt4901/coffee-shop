import type { Metadata } from "next";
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
                <OrderLookup>
                    <svg className={styles.placeholder} viewBox="0 0 360 220" aria-hidden="true" fill="currentColor">
                        <path opacity=".13" d="M10 193Q44 162 175 162T350 193Z" />
                        <ellipse opacity=".25" cx="181" cy="195" rx="78" ry="5" />
                        <g opacity=".35">
                            <path d="M46 185v-15q-21-3 1-48 22 45 2 48v15zm28-11v-12q-15-4 1-38 17 34 2 38v12zm233 12v-14q-18-4 1-45 21 41 2 45v14zm-31-9v-14q-13-2 1-35 16 33 2 35v14z"/>
                        </g>
                        <g transform="rotate(24 185 99)">
                            <rect x="128" y="27" width="114" height="146" rx="8" />
                            <path fill="var(--surface)" d="M136 36h98v100q-7 20-27 29h-71z"/>
                            <path fill="var(--background)" d="M136 36h98v76q-2 19-30 20 5 20-15 33h-53z"/>
                            <path fill="var(--muted-foreground)" d="M154 22h62v22h-62z"/>
                            <path d="M144 69q-27 13-51 1 29 28 74 9zM154 102q-20 14-60 12 47 27 87-7z"/>
                            <path fill="var(--background)" d="M171 78q-36 25-76-7 39 7 59-9zM182 106q-45 30-89 8 40 3 59-21z"/>
                        </g>
                    </svg>
                </OrderLookup>
            </section>
        </div>
    );
}
