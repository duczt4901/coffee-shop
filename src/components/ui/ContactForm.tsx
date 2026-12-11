"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ZALO_URL } from "@/data/contact";
import { siteContent as content } from "@/data/page-content";
import { Button } from "./Button";
import { LinkMarker } from "./LinkMarker";
import styles from "./ContactForm.module.css";

const subscribe = () => () => {};
const phonePattern = String.raw`\+?(?:[\s.\(\)\-]*[0-9]){7,15}[\s.\(\)\-]*`;

export function ContactForm() {
    const endpoint = process.env.NEXT_PUBLIC_CONTACT_ENDPOINT?.trim();
    const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
    const disabled = !endpoint && !hydrated;
    const [draft, setDraft] = useState("");
    const [notice, setNotice] = useState("");
    const messageRef = useRef<HTMLTextAreaElement>(null);

    function prepareMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const name = String(values.get("name") ?? "").trim();
        const phone = String(values.get("contactInfo") ?? "").trim();
        setDraft(`${content.site_contact_message_intro}\n${content.site_contact_name}: ${name}\n${content.site_contact_phone}: ${phone}`);
        setNotice(content.site_contact_draft_hint);
    }

    async function copyMessage() {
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
            <form method="post" action={endpoint || undefined} onSubmit={endpoint ? undefined : prepareMessage} onInput={draft ? () => { setDraft(""); setNotice(""); } : undefined}>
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
                <Button type="submit" fullWidth className={styles.submit} disabled={disabled}>
                    {content.site_contact_submit}
                    <LinkMarker />
                </Button>
            </form>

            {draft && (
                <div className={styles.draft}>
                    <textarea ref={messageRef} aria-label={content.site_contact_message_label} value={draft} readOnly rows={4} />
                    <div className={styles.actions}>
                        <button type="button" onClick={copyMessage}>{content.site_contact_copy}</button>
                        <a href={ZALO_URL} target="_blank" rel="noreferrer">{content.site_contact_zalo}</a>
                    </div>
                </div>
            )}
            <p role="status" className={notice ? styles.notice : "sr-only"}>{notice}</p>
        </div>
    );
}
