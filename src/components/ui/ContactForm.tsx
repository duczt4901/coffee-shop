"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { wholesaleSelection } from "@/lib/wholesale";
import { ZALO_URL } from "@/data/contact";
import { siteContent as content, wholesaleContent } from "@/data/page-content";
import { Button } from "./Button";
import styles from "./ContactForm.module.css";

const subscribe = () => () => {};
const phonePattern = String.raw`\+?(?:[\s.\(\)\-]*[0-9]){7,15}[\s.\(\)\-]*`;

function contactEndpoint(value?: string) {
    if (!value) return;
    try {
        const url = new URL(value);
        if (url.protocol === "https:" && !url.username && !url.password && !url.hash) return url.href;
    } catch {
        // Invalid or relative receivers fall back to the local draft.
    }
}

function ContactFields({ quote = "" }: { quote?: string }) {
    const endpoint = contactEndpoint(process.env.NEXT_PUBLIC_CONTACT_ENDPOINT?.trim());
    const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
    const disabled = !endpoint && !hydrated;
    const [draft, setDraft] = useState<string | null>(null);
    const [notice, setNotice] = useState("");
    const messageRef = useRef<HTMLTextAreaElement>(null);
    const hintId = useId();

    useEffect(() => {
        if (draft) messageRef.current?.focus();
    }, [draft]);

    function prepareMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const name = String(values.get("name") ?? "").trim();
        const phone = String(values.get("contactInfo") ?? "").trim();
        const needs = String(values.get("needs") ?? "").trim();
        setDraft([content.site_contact_message_intro, quote, needs, `${content.site_contact_name}: ${name}`, `${content.site_contact_phone}: ${phone}`].filter(Boolean).join("\n"));
        setNotice("");
        if (draft) messageRef.current?.focus();
    }

    async function copyMessage() {
        if (!draft?.trim()) return;
        try {
            await navigator.clipboard.writeText(draft);
            setNotice(content.site_contact_copied);
        } catch {
            messageRef.current?.focus();
            messageRef.current?.select();
            setNotice(content.site_contact_copy_manual);
        }
    }

    return (
        <div className={styles.form}>
            <form method="post" action={endpoint || undefined} onSubmit={endpoint ? undefined : prepareMessage} onInput={draft !== null ? () => { setDraft(null); setNotice(""); } : undefined}>
                {quote && <p data-contact-quote className={styles.formHint}>{quote}</p>}
                <div className={styles.fields}>
                    <label>
                        {content.site_contact_name}
                        <input name="name" type="text" autoComplete="name" enterKeyHint="next" required pattern={String.raw`.*\S.*`} maxLength={100} disabled={disabled} />
                    </label>
                    <label>
                        {content.site_contact_phone}
                        <input name="contactInfo" type="tel" autoComplete="tel" enterKeyHint="done" required pattern={phonePattern} maxLength={24} disabled={disabled} />
                    </label>
                </div>
                {quote && (
                    <div className={styles.needs}>
                        <input type="hidden" name="request" value={quote} />
                        <label htmlFor={`${hintId}-needs`}>{wholesaleContent.wholesale_contact_title}</label>
                        <textarea id={`${hintId}-needs`} name="needs" rows={3} maxLength={600} disabled={disabled} aria-describedby={`${hintId}-guide`} />
                        <p id={`${hintId}-guide`} className={styles.formHint}>{wholesaleContent.wholesale_contact_intro}</p>
                    </div>
                )}
                {!endpoint && <p id={hintId} className={styles.formHint}>{content.site_contact_draft_hint}</p>}
                <Button type="submit" dark fullWidth disabled={disabled} aria-describedby={endpoint ? undefined : hintId}>
                    {endpoint ? content.site_contact_submit : "Soạn tin nhắn Zalo"}
                </Button>
            </form>

            {draft !== null && (
                <div className={styles.draft}>
                    <textarea ref={messageRef} aria-label={content.site_contact_message_label} aria-describedby={hintId} value={draft} onChange={event => { setDraft(event.target.value); setNotice(""); }} rows={quote ? 6 : 4} />
                    <div className={styles.actions}>
                        <Button onClick={copyMessage} disabled={!draft.trim()}>{content.site_contact_copy}</Button>
                        <Button href={ZALO_URL} dark target="_blank" rel="noreferrer">{content.site_contact_zalo}</Button>
                    </div>
                </div>
            )}
            <p role="status" className={notice ? styles.notice : "sr-only"}>{notice}</p>
        </div>
    );
}

function ContactFromQuote() {
    const params = useSearchParams();
    const quoteCoffee = wholesaleSelection(params);
    const request = params.get("mau-thu") === "1" ? wholesaleContent.wholesale_benefit_3_title : wholesaleContent.wholesale_contact_cta;
    const quote = quoteCoffee ? `${request} · ${quoteCoffee}` : params.get("bao-gia") === "1" ? request : "";
    return <ContactFields key={quote} quote={quote} />;
}

export function ContactForm() {
    const pathname = usePathname();
    if (pathname !== "/lien-he" && pathname !== "/lien-he/") return <ContactFields />;

    return <Suspense fallback={<ContactFields />}><ContactFromQuote /></Suspense>;
}
