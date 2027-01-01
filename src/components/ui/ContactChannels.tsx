import { CONTACT_EMAIL, FACEBOOK_HANDLE, FACEBOOK_URL, PHONE_HREF, publicContactEmail, ZALO_HANDLE, ZALO_PHONE, ZALO_URL } from "@/data/contact";
import { contactContent } from "@/data/page-content";
import { businessContact } from "@/data/seo";
import styles from "./ContactChannels.module.css";

export function ContactChannels({ footer = false }: { footer?: boolean }) {
    const emails = footer ? [CONTACT_EMAIL] : [CONTACT_EMAIL, ...[
        contactContent.contact_email_2, contactContent.contact_email_3, contactContent.contact_email_4,
    ].map(publicContactEmail)];
    const phoneRow = ZALO_PHONE && <dd><a href={PHONE_HREF}>{ZALO_PHONE}</a></dd>;
    const emailRows = Array.from(new Set(emails.filter(Boolean))).map(email =>
        <dd key={email}><a href={`mailto:${email}`}>{email}</a></dd>);
    const { addressText: address, mapUrl, schedule, area } = businessContact;
    const addressRow = address && <dd><a href={mapUrl}>{address}</a></dd>;
    return <dl className={styles.channels} data-footer={footer || undefined}>
        {footer ? (phoneRow || emailRows.length > 0 || addressRow) && <div>
            <dt>Kết nối</dt>
            {phoneRow}{emailRows}{addressRow}
        </div> : <>
            {phoneRow && <div><dt>{contactContent.contact_h2_2}</dt>{phoneRow}</div>}
            {emailRows.length > 0 && <div><dt>Email</dt>{emailRows}</div>}
            {addressRow && <div><dt>{contactContent.contact_h2_1}</dt>{addressRow}</div>}
            {schedule.length > 0 && <div><dt>Giờ mở cửa</dt>{schedule.map(item =>
                <dd key={item.day}>{item.label} · {item.time}</dd>)}</div>}
            {area && <div><dt>Khu vực phục vụ</dt><dd>{area}</dd></div>}
        </>}
        <div>
            <dt>Mạng xã hội</dt>
            <dd><a href={FACEBOOK_URL} aria-label={`Facebook ${FACEBOOK_HANDLE}`}>
                <svg className={styles.facebook} viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M13.6 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.7-.1-1.5-.2-2.4-.2-2.5 0-4.2 1.5-4.2 4.3v2.2H7.6V13h2.8v8z" /></svg>
                {FACEBOOK_HANDLE}
            </a></dd>
            {(ZALO_PHONE || ZALO_HANDLE.length > 1) && <dd><a href={ZALO_URL} aria-label={`Zalo ${ZALO_HANDLE}`}>
                <span className={styles.zalo} aria-hidden="true" />{ZALO_HANDLE}
            </a></dd>}
        </div>
    </dl>;
}
