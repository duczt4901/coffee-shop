import { version as bundledVersion } from "../public/data/vietnam-addresses.json";
import { downloadAddressCatalog, type VietnamAddressCatalog } from "../src/lib/vietnam-addresses";
import { syncFetch, SyncDeferred, type SyncStore } from "./sync";

const KEY = "current";

type Metadata = { version: string; provinces?: number; wards?: number };
export type AddressCatalogStore = SyncStore & {
    getWithMetadata(key: string): Promise<{ value: string | null; metadata: Metadata | null }>;
    put(key: string, value: string, options: { metadata: Metadata }): Promise<void>;
};

function validOption(row: unknown, code: RegExp): row is [string, string] {
    return Array.isArray(row) && row.length === 2 && typeof row[0] === "string" && code.test(row[0])
        && typeof row[1] === "string" && row[1].trim().length >= 2 && row[1].length <= 100;
}

function validCatalog(data: VietnamAddressCatalog, metadata: Metadata) {
    if (!data || typeof data.version !== "string" || data.version !== metadata.version || data.version < bundledVersion
        || !/^\d{4}-\d{2}-\d{2}$/.test(data.version) || !(Date.parse(data.version) <= Date.now())
        || new Date(data.version).toISOString().slice(0, 10) !== data.version
        || !Array.isArray(data.provinces) || !data.provinces.length || !data.wards || typeof data.wards !== "object" || Array.isArray(data.wards)
        || Object.keys(data.wards).length !== data.provinces.length || Object.keys(data).length !== 3) return false;
    const provinces = new Set<string>();
    const wards = new Set<string>();
    for (const province of data.provinces) {
        if (!validOption(province, /^\d{2}$/) || provinces.has(province[0])) return false;
        provinces.add(province[0]);
        const rows = data.wards[province[0]];
        if (!Array.isArray(rows) || !rows.length) return false;
        for (const ward of rows) {
            if (!validOption(ward, /^\d{5}$/) || wards.has(ward[0])) return false;
            wards.add(ward[0]);
        }
    }
    return (metadata.provinces === undefined || metadata.provinces === provinces.size)
        && (metadata.wards === undefined || metadata.wards === wards.size);
}

async function readCatalog(store: AddressCatalogStore) {
    const { value, metadata } = await store.getWithMetadata(KEY);
    if (!value || !metadata) return null;
    try {
        if (validCatalog(JSON.parse(value), metadata)) return { value, version: metadata.version };
    } catch {
        // Treat malformed JSON like other invalid snapshots, including during repair.
    }
    console.warn({ event: "address_cache_invalid" });
    return null;
}

export async function refreshAddressCatalog(store: AddressCatalogStore, send: typeof fetch = fetch) {
    let stage = "read";
    try {
        const previous = await readCatalog(store);
        stage = "source";
        const next = await downloadAddressCatalog(previous?.version ?? bundledVersion, await syncFetch("address", store, send));
        if (!next) return;
        const metadata = { version: next.version, provinces: next.provinces.length, wards: Object.values(next.wards).reduce((sum, rows) => sum + rows.length, 0) };
        if (!validCatalog(next, metadata)) throw new Error("address_invalid");
        stage = "write";
        await store.put(KEY, JSON.stringify(next), { metadata });
        console.info({ event: "address_refreshed", version: next.version });
    } catch (error) {
        if (error instanceof SyncDeferred) {
            console.warn({ event: "address_deferred", retryAfter: error.seconds });
            throw error;
        }
        console.error({ event: "address_refresh_failed", stage });
        throw new Error("address_refresh_failed");
    }
}

export async function currentAddressCatalog(store: AddressCatalogStore | undefined) {
    try {
        const current = store && await readCatalog(store);
        if (current) {
            console.info({ event: "address_cache_hit", ageSeconds: Math.floor((Date.now() - Date.parse(current.version)) / 1000) });
            return new Response(current.value, { headers: {
                "Content-Type": "application/json; charset=utf-8",
                "Cache-Control": "public, max-age=300",
            } });
        }
    } catch {
        console.warn({ event: "address_cache_read_failed" });
    }
    console.warn({ event: "address_bundled_fallback", ageSeconds: Math.floor((Date.now() - Date.parse(bundledVersion)) / 1000) });
    return null;
}
