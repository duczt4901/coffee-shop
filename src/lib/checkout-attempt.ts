// One unresolved COD purchase per browser origin. Store no form fields or Turnstile tokens.
type Quote = { subtotal: number; shippingFee: number | null };
type Attempt = { id: string; digest: string; created: number; uncertain: boolean; quote: Quote; earlier?: Quote[]; confirmed?: boolean };
export type CartRepair = { before: string; after: string };
type Journal = Attempt | CartRepair;
const key = "current";
const lock = "lavuon-cod";
const day = 86400000;

export const uncertainMessage = "Chưa xác nhận được kết quả đặt hàng. Giữ nguyên thông tin để kiểm tra lại đơn hoặc liên hệ cửa hàng trước khi đặt đơn mới.";
export const changedMessage = "Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại sản phẩm và tổng tiền trước khi đặt.";
export const storageMessage = "Không thể lưu mã giao dịch trên thiết bị này. Vui lòng cho phép lưu dữ liệu hoặc liên hệ cửa hàng.";

// Resolve only after commit, before sending anything to WooCommerce.
function journal(value?: Journal | null): Promise<Journal | undefined> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("lavuon-checkout", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("attempt");
        request.onblocked = request.onerror = () => reject(new Error(storageMessage));
        request.onsuccess = () => {
            const db = request.result;
            try {
                const tx = db.transaction("attempt", value === undefined ? "readonly" : "readwrite");
                const store = tx.objectStore("attempt");
                const read = value === undefined ? store.get(key) : undefined;
                if (value === null) store.delete(key);
                else if (value) store.put(value, key);
                tx.onabort = () => reject(new Error(storageMessage));
                tx.oncomplete = () => resolve(read?.result);
            } catch {
                reject(new Error(storageMessage));
            } finally {
                db.close();
            }
        };
    });
}

export async function withCheckoutLock<T>(operation: () => Promise<T>): Promise<T> {
    if (!navigator.locks || !globalThis.indexedDB) throw new Error(storageMessage);
    return navigator.locks.request(lock, { ifAvailable: true }, async acquired => {
        if (!acquired) throw new Error("Một tab khác đang xử lý đơn hàng. Vui lòng kiểm tra tab đó.");
        return operation();
    });
}

export async function repairCart(apply: (value: CartRepair) => boolean) {
    await navigator.locks.request(lock, { ifAvailable: true }, async acquired => {
        if (!acquired) return;
        const record = await journal();
        if (record && "before" in record && apply(record)) await journal(null);
    });
}

async function fingerprint(id: string, canonical: string) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + canonical));
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function startAttempt(canonical: string, quote: Quote) {
    const previous = await journal();
    if (previous && "before" in previous) throw new Error("Hãy tải lại trang để đồng bộ giỏ hàng sau khi đặt đơn.");
    const now = Date.now();
    const same = previous && now - previous.created < day && previous.digest === await fingerprint(previous.id, canonical);
    if (previous?.confirmed) return { unresolved: previous.id, confirmed: true } as const;
    if (previous?.uncertain && !same) return { unresolved: previous.id, confirmed: false } as const;
    const id = same ? previous.id : crypto.randomUUID();
    // Multiple requests may lose their responses. Either one could have won the Woo lock.
    const prior = same && previous.uncertain ? [previous.quote, ...(previous.earlier ?? [])] : [];
    const earlier = prior.filter(q => q.subtotal !== quote.subtotal || q.shippingFee !== quote.shippingFee);
    const attempt: Attempt = {
        id,
        digest: same ? previous.digest : await fingerprint(id, canonical),
        created: same ? previous.created : now,
        uncertain: true,
        quote, earlier,
    };
    await journal(attempt);
    return {
        id: attempt.id,
        quotes: prior.length ? prior : [quote],
        async replayed() {
            // A replay cannot have created a new order at the latest price.
            if (previous?.uncertain) await journal(previous);
        },
        async rejected() {
            // Even a Woo conflict can precede the original POST arriving at Woo.
            if (previous?.uncertain) {
                await journal(previous);
                return false;
            }
            await journal({ ...attempt, uncertain: false });
            return true;
        },
        async completed(repair: CartRepair | undefined, cartChanged: boolean) {
            await journal(cartChanged ? { ...attempt, uncertain: false, confirmed: true } : repair ?? null);
        },
    };
}

// The customer has explicitly confirmed the result with the shop. Never forget a newer attempt.
export async function acknowledgeAttempt(id: string) {
    await withCheckoutLock(async () => {
        const current = await journal();
        if (current && "id" in current && current.id === id) await journal(null);
    });
}
