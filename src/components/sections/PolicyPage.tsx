import Link from "next/link";
import type { ReactNode } from "react";
import { PHONE_HREF, ZALO_PHONE, ZALO_URL } from "@/data/contact";
import { policy, unsetPolicy } from "@/data/sales-policy";
import styles from "./PolicyPage.module.css";

export function PolicyFields({ items }: { items: Record<string, string> }) {
    return <dl className={styles.fields}>
        {Object.entries(items).map(([key, label]) => (
            <div key={key}><dt>{label}</dt><dd>{policy(key)}</dd></div>
        ))}
    </dl>;
}

export function SupportContacts() {
    const email = policy("email");
    return <address className={styles.contacts}>
        <a href={PHONE_HREF}>{ZALO_PHONE}</a>
        <a href={ZALO_URL} rel="noreferrer" target="_blank">Nhắn Zalo</a>
        {email === unsetPolicy ? <span>Email {email}</span> : <a href={`mailto:${email}`}>{email}</a>}
    </address>;
}

type Section = { id: string; title: string; content: ReactNode };

export function PolicyPage({ title, sections, privacy = false }: { title: string; sections: Section[]; privacy?: boolean }) {
    return (
        <article data-page={privacy ? "privacy" : "sales-policy"} className={styles.page} aria-labelledby="policy-title">
            <h1 id="policy-title">{title}</h1>
            <div className={styles.layout}>
                <nav aria-label="Mục lục" className={styles.contents}>
                    {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
                    <Link href={privacy ? "/chinh-sach/" : "/bao-mat/"}>{privacy ? "Chính sách mua hàng" : "Bảo mật và cookie"}</Link>
                </nav>
                <div className={styles.copy}>
                    {sections.map(({ id, title, content }) => (
                        <section key={id} id={id} aria-labelledby={`title-${id}`}>
                            <h2 id={`title-${id}`}>{title}</h2>
                            {content}
                        </section>
                    ))}
                </div>
            </div>
        </article>
    );
}
