import { siteContent } from "./page-content";
import pageFields from "../../wordpress/page-fields.json";

export const ZALO_PHONE = siteContent.site_phone;
export const PHONE_HREF = `tel:${ZALO_PHONE.replace(/[ .()-]/g, "")}`;
export const ZALO_URL = siteContent.site_zalo_url || `https://zalo.me/${PHONE_HREF.slice(4)}`;
const social: { site_facebook_url?: string; site_facebook_handle?: string; site_phone: string } = siteContent;
const facebook = social.site_facebook_url ?? "";
export const FACEBOOK_URL = /^https:\/\/(?:www\.|m\.)?(?:facebook\.com|fb\.com)\//i.test(facebook) ? facebook : "#";
export const FACEBOOK_HANDLE = "/" + (social.site_facebook_handle || pageFields.site.fields.site_facebook_handle.default).trim().replace(/^[/@]+/, "");
export const ZALO_HANDLE = "/" + (siteContent.site_zalo_url ? new URL(ZALO_URL).pathname.replace(/^\/+|\/+$/g, "") : PHONE_HREF.slice(4));

export function publicContactEmail(value: string) {
    return /@example\.(com|net|org)$/i.test(value) ? "" : value;
}

export const CONTACT_EMAIL = publicContactEmail(siteContent.site_email);
