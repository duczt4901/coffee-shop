export const ADDRESS_CATALOG_PATH = "/data/vietnam-addresses.json";

type AddressOption = [code: string, name: string];

export type VietnamAddressCatalog = {
    version: string;
    provinces: AddressOption[];
    wards: Record<string, AddressOption[]>;
};

const ROOT = "https://diachiviet.com/api/v1/";

type Metadata = { built: string; files: { tinh: { rows: number }; xa: { rows: number } } };
type Document<Row> = { ngay: string; dong: Row[] };
type Province = { ma_tinh: string; ten_day_du: string; so_don_vi_cap_xa: number };
type Ward = { ma_xa: string; ten: string; ma_tinh: string };

async function download<T>(file: string, send: typeof fetch): Promise<T> {
    const response = await send(ROOT + file, { signal: AbortSignal.timeout(8000), redirect: "manual" });
    if (!response.ok) throw new Error(`Address catalogue ${file} returned ${response.status}`);
    return response.json() as Promise<T>;
}

function checkedOption(code: string, name: string, digits: RegExp): AddressOption {
    if (typeof code !== "string" || !digits.test(code) || typeof name !== "string" || name.trim().length < 2 || name.length > 100) {
        throw new Error("Invalid administrative unit");
    }
    return [code, name.trim()];
}

export async function downloadAddressCatalog(previousVersion: string, send: typeof fetch = fetch): Promise<VietnamAddressCatalog | null> {
    const meta = await download<Metadata>("meta.json", send);
    const builtDate = new Date(meta.built);
    if (!Number.isFinite(builtDate.getTime()) || builtDate.toISOString().slice(0, 10) !== meta.built) {
        throw new Error("Invalid address catalogue version");
    }
    if (meta.built <= previousVersion) return null;

    const [provinceDoc, wardDoc] = await Promise.all([
        download<Document<Province>>("tinh.json", send),
        download<Document<Ward>>("xa.json", send),
    ]);
    if (provinceDoc.ngay !== meta.built || wardDoc.ngay !== meta.built
        || !Array.isArray(provinceDoc.dong) || !Array.isArray(wardDoc.dong)
        || !provinceDoc.dong.length || provinceDoc.dong.length !== meta.files?.tinh?.rows
        || !wardDoc.dong.length || wardDoc.dong.length !== meta.files?.xa?.rows) {
        throw new Error("Incomplete or mixed-version address catalogue");
    }

    const wards: VietnamAddressCatalog["wards"] = {};
    const provinces = provinceDoc.dong.map(row => {
        const option = checkedOption(row.ma_tinh, row.ten_day_du, /^\d{2}$/);
        if (wards[option[0]] || !Number.isSafeInteger(row.so_don_vi_cap_xa) || row.so_don_vi_cap_xa < 1) throw new Error("Invalid province list");
        wards[option[0]] = [];
        return option;
    });
    const wardCodes = new Set<string>();
    for (const row of wardDoc.dong) {
        const option = checkedOption(row.ma_xa, row.ten, /^\d{5}$/);
        if (typeof row.ma_tinh !== "string" || !/^\d{2}$/.test(row.ma_tinh) || !wards[row.ma_tinh] || wardCodes.has(option[0])) {
            throw new Error("Invalid ward list");
        }
        wardCodes.add(option[0]);
        wards[row.ma_tinh].push(option);
    }
    for (const row of provinceDoc.dong) {
        if (wards[row.ma_tinh].length !== row.so_don_vi_cap_xa) throw new Error("Missing wards for a province");
    }
    return { version: meta.built, provinces, wards };
}
