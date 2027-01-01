"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { wholesaleSelection } from "@/lib/wholesale";
import { CONTACT_ACTION, contactTopics, isContactTopic } from "@/lib/contact-topics";
import { runTurnstile } from "@/lib/checkout-turnstile";
import { measure } from "@/lib/analytics";
import { contactContent, siteContent as content } from "@/data/page-content";
import { SelectField } from "./SelectField";
import { Button } from "./Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import styles from "./ContactForm.module.css";

const subscribe = () => () => {};
const phonePattern = String.raw`\+?(?:[\s.\(\)\-]*[0-9]){7,15}[\s.\(\)\-]*`;

function ContactFields({ initialTopic = "ca-phe", product = "", placement = "footer" }: {
    initialTopic?: keyof typeof contactTopics; product?: string; placement?: string;
}) {
    const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
    const challenge = useRef<HTMLDivElement>(null);
    const active = useRef<AbortController | null>(null);
    const [posting, setPosting] = useState(false);
    const [notice, setNotice] = useState("");
    const sent = useButtonFeedback();
    const topicId = useId();
    const [selectedTopic, setSelectedTopic] = useState<string>(initialTopic);
    const privacyNoticeId = useId();
    const viewed = useRef(false);
    useEffect(() => () => active.current?.abort(), []);
    useEffect(() => {
        if (placement === "footer") return;
        const view = () => {
            if (!viewed.current && measure("contact_form_view", { topic: initialTopic, placement })) viewed.current = true;
        };
        view();
        window.addEventListener("lavuon:analytics-ready", view);
        return () => window.removeEventListener("lavuon:analytics-ready", view);
    }, [initialTopic, placement]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (active.current || sent.complete || !challenge.current) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        const topic = fields.get("topic");
        const context = { topic: isContactTopic(topic) ? topic : "khac", placement, product };
        measure("contact_submit", context);
        const controller = new AbortController();
        active.current = controller;
        const signal = (ms: number) => AbortSignal.any([controller.signal, AbortSignal.timeout(ms)]);
        setPosting(true);
        setNotice("");
        try {
            const config = await fetch("/api/contact", { cache: "no-store", signal: signal(8000) });
            if (!config.ok) throw new Error();
            const { siteKey } = await config.json();
            if (!siteKey || !challenge.current) throw new Error();
            const token = await runTurnstile(challenge.current, siteKey, controller.signal, CONTACT_ACTION);
            const response = await fetch("/api/contact", {
                method: "POST", headers: { "Content-Type": "application/json" }, redirect: "error", signal: signal(18000),
                body: JSON.stringify({ name: fields.get("name"), phone: fields.get("contactInfo"), topic: fields.get("topic"),
                    product, message: fields.get("needs"), consent: true, token }),
            });
            if (response.status === 429) return setNotice("Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau một phút.");
            if (!response.ok || (await response.json()).sent !== true) throw new Error();
            measure("generate_lead", context);
            form.reset();
            setSelectedTopic(initialTopic);
            sent.confirm();
            setNotice("Là Vườn đã nhận yêu cầu và sẽ liên hệ lại với bạn.");
        } catch {
            if (!controller.signal.aborted) setNotice("Chưa xác nhận được yêu cầu. Vui lòng thử lại hoặc liên hệ trực tiếp với Là Vườn.");
        } finally {
            active.current = null;
            if (!controller.signal.aborted) setPosting(false);
        }
    }

    return <div className={styles.form}>
        <form method="post" action="/api/contact" onSubmit={submit} onChange={() => { setNotice(""); sent.reset(); }}>
            <fieldset className={styles.inputs} disabled={!hydrated || posting}>
                <div className={styles.fields}>
                    <label>{content.site_contact_name}
                        <input name="name" autoComplete="name" required pattern={String.raw`.*\S.*`} maxLength={100} />
                    </label>
                    <label>{content.site_contact_phone}
                        <input name="contactInfo" type="tel" autoComplete="tel" required pattern={phonePattern} maxLength={24} />
                    </label>
                </div>
                <SelectField
                    id={topicId} name="topic" label="Chủ đề liên hệ" placeholder="Chọn chủ đề liên hệ"
                    options={Object.entries(contactTopics)} value={selectedTopic} disabled={!hydrated || posting}
                    onChange={value => {
                        setSelectedTopic(value);
                        setNotice("");
                        sent.reset();
                    }}
                />
                {product && <p data-contact-quote className={styles.formHint}>{product}</p>}
                <label className={styles.needs}>{contactContent.contact_message_label}
                    <textarea name="needs" rows={3} maxLength={600} />
                </label>
            </fieldset>
            <div className={styles.submitArea}>
                <Button type="submit" dark fullWidth disabled={!hydrated || posting} aria-disabled={sent.complete || undefined} aria-describedby={privacyNoticeId}
                    feedback={{ icon: "send", pending: posting, complete: sent.complete, successLabel: "Đã gửi yêu cầu" }}>
                    {posting ? "Đang gửi…" : content.site_contact_submit}
                </Button>
                <div ref={challenge} data-turnstile-slot data-reveal-skip />
            </div>
            <p id={privacyNoticeId} className={styles.consentNotice}>
                Khi bấm “{content.site_contact_submit}”, bạn đồng ý để Là Vườn dùng thông tin vừa nhập để liên hệ tư vấn về yêu cầu này
                theo <a href="/bao-mat/" target="_blank" rel="noreferrer" className={styles.privacyLink}>chính sách bảo mật</a>.
                Là Vườn không dùng thông tin này để gửi tin khuyến mãi.
            </p>
            <p role="status" className={notice ? styles.notice : "sr-only"}>{notice}</p>
        </form>
    </div>;
}

function ContactFromLink() {
    const params = useSearchParams();
    const product = wholesaleSelection(params);
    const topic = params.get("chu-de");
    const initialTopic = isContactTopic(topic) ? topic : params.get("mau-thu") === "1" ? "mau-thu"
        : product || params.get("bao-gia") === "1" ? "ban-si" : "ca-phe";
    return <ContactFields key={initialTopic + product} initialTopic={initialTopic} product={product} placement="contact_page" />;
}

export function ContactForm({ contactPage = false }: { contactPage?: boolean }) {
    return contactPage ? <Suspense fallback={<ContactFields />}><ContactFromLink /></Suspense> : <ContactFields />;
}
