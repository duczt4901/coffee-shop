import { version as bundledVersion } from "../public/data/vietnam-addresses.json";
import { downloadAddressCatalog } from "../src/lib/vietnam-addresses";

const KEY = "current";

export type AddressCatalogStore = {
    getWithMetadata(key: string): Promise<{ value: string | null; metadata: { version?: string } | null }>;
    put(key: string, value: string, options: { metadata: { version: string } }): Promise<void>;
};

export async function refreshAddressCatalog(store: AddressCatalogStore, send: typeof fetch = fetch) {
    const { metadata } = await store.getWithMetadata(KEY);
    const previous = metadata?.version ?? bundledVersion;
    const next = await downloadAddressCatalog(previous > bundledVersion ? previous : bundledVersion, send);
    if (!next) return;
    await store.put(KEY, JSON.stringify(next), { metadata: { version: next.version } });
    console.info("Address catalogue updated", next.version);
}

export async function currentAddressCatalog(store: AddressCatalogStore | undefined) {
    if (!store) return null;
    try {
        const { value, metadata } = await store.getWithMetadata(KEY);
        if (value && metadata?.version && metadata.version >= bundledVersion) return new Response(value, { headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=300",
        } });
    } catch {
        // Keep checkout usable if the KV binding cannot be read.
    }
    return null;
}
