import { siteContent } from "./page-content";

export const ZALO_PHONE = siteContent.site_phone;
export const PHONE_HREF = `tel:${ZALO_PHONE.replace(/[ .()-]/g, "")}`;
export const ZALO_URL = siteContent.site_zalo_url || `https://zalo.me/${PHONE_HREF.slice(4)}`;

export function publicContactEmail(value: string) {
    return /@example\.(com|net|org)$/i.test(value) ? "" : value;
}

const sampleAddress = /^(Lorem Ipsum — Dolor Sit Amet|123 Lorem Ipsum|Consectetur Adipiscing Elit)$/i;
export const CONTACT_ADDRESS = [siteContent.site_address_1, siteContent.site_address_2, siteContent.site_address_3].filter(Boolean);
export const CONTACT_EMAIL = siteContent.site_email;
export const SEO_ADDRESS = CONTACT_ADDRESS.filter(line => !sampleAddress.test(line));
export const SEO_EMAIL = publicContactEmail(CONTACT_EMAIL);
