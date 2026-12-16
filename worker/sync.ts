// Keep a provider's retry deadline separate from the last good snapshot.
const retryKey = "retry-after";

export interface SyncStore {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options: { expirationTtl: number }): Promise<void>;
}

export class SyncDeferred extends Error {
    constructor(readonly seconds: number) {
        super("source_retry_after");
    }
}

export async function syncFetch(source: "address" | "policy", store: SyncStore | undefined, send: typeof fetch): Promise<typeof fetch> {
    if (store) {
        let until = 0;
        try {
            until = Number(await store.get(retryKey));
        } catch {
            console.warn({ event: "sync_deadline_read_failed", source });
        }
        if (Number.isSafeInteger(until) && until > Date.now()) throw new SyncDeferred(Math.ceil((until - Date.now()) / 1000));
    }
    return async (url, init) => {
        const response = await send(url, init);
        const retry = response.headers.get("Retry-After")?.trim();
        if (response.ok || !retry) return response;
        const until = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
        const seconds = Math.ceil((until - Date.now()) / 1000);
        if (!Number.isSafeInteger(until) || seconds <= 0) return response;
        try {
            await store?.put(retryKey, String(until), { expirationTtl: Math.max(60, seconds) });
        } catch {
            console.error({ event: "sync_deadline_write_failed", source });
        }
        throw new SyncDeferred(seconds);
    };
}
