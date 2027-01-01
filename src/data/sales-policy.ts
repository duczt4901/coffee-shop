import { siteContent } from "./page-content";

// Keep builds from pre-2.5 WordPress snapshots readable while the shop fills out its terms.
const fields: Record<string, unknown> = siteContent;
export const policyVersion = "v1-" + (fields.site_release_revision || "snapshot");
export const unsetPolicy = "[trống]";
export function policy(key: string) {
    const value = fields["site_policy_" + key];
    return typeof value === "string" && value.trim() ? value.trim() : unsetPolicy;
}

export function policyEntries(labels: Record<string, string>) {
    const entries: [string, string][] = [];
    const missing: string[] = [];
    for (const [key, label] of Object.entries(labels)) {
        const value = policy(key);
        if (value === unsetPolicy) missing.push(label);
        else entries.push([label, value]);
    }
    return { entries, missing };
}

export const deliveryLabels = {
    carrier: "Đơn vị giao hàng",
    delivery: "Thời gian dự kiến",
    tax: "Thuế và phí khác",
};
