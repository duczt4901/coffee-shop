import { contactContent, siteContent, siteSettingsConfigured } from "./page-content";

export const ZALO_PHONE = siteContent.site_phone;
export const PHONE_HREF = `tel:${ZALO_PHONE.replace(/[ .()-]/g, "")}`;
export const ZALO_URL = siteContent.site_zalo_url || `https://zalo.me/${PHONE_HREF.slice(4)}`;

export const CONTACT_ADDRESS = (siteSettingsConfigured
    ? [siteContent.site_address_1, siteContent.site_address_2, siteContent.site_address_3]
    : [contactContent.contact_address_1, contactContent.contact_address_2, contactContent.contact_address_3]).filter(Boolean);
export const CONTACT_EMAIL = siteSettingsConfigured ? siteContent.site_email : contactContent.contact_email_1;
