import { siteContent } from "./page-content";

// Keep builds from pre-2.5 WordPress snapshots readable while the shop fills out its terms.
const fields: Record<string, unknown> = siteContent;
export const policyVersion = "v1-" + (fields.site_release_revision || "snapshot");
export const unsetPolicy = "[trống]";
export function policy(key: string) {
    const value = fields["site_policy_" + key];
    return typeof value === "string" && value.trim() ? value.trim() : unsetPolicy;
}
