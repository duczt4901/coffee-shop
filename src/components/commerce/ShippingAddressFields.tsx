"use client";

import { useEffect, useState } from "react";
import { ADDRESS_CATALOG_PATH, type VietnamAddressCatalog } from "@/lib/vietnam-addresses";
import styles from "./Commerce.module.css";

const MANUAL_WARD = "manual";

export function ShippingAddressFields({ id }: { id: string }) {
    const [catalog, setCatalog] = useState<VietnamAddressCatalog | null>();
    const [provinceCode, setProvinceCode] = useState("");
    const [wardCode, setWardCode] = useState("");
    const [manual, setManual] = useState(false);
    const enterManually = manual || catalog === null;
    const wards = catalog?.wards[provinceCode] ?? [];
    const provinceName = catalog?.provinces.find(([code]) => code === provinceCode)?.[1] ?? "";
    const wardName = wards.find(([code]) => code === wardCode)?.[1] ?? "";
    const cityId = `${id}-city`;
    const wardId = `${id}-ward`;

    useEffect(() => {
        const controller = new AbortController();
        fetch(ADDRESS_CATALOG_PATH, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]) })
            .then(async response => {
                if (!response.ok) throw new Error("Address catalogue unavailable");
                const data = await response.json() as VietnamAddressCatalog;
                if (!Array.isArray(data.provinces) || !data.provinces.length || !data.wards) throw new Error("Address catalogue unavailable");
                if (!controller.signal.aborted) setCatalog(data);
            })
            .catch(() => {
                if (!controller.signal.aborted) setCatalog(null);
            });
        return () => controller.abort();
    }, []);

    return (
        <>
            <label htmlFor={cityId} className={styles.field}>
                Tỉnh / Thành phố *
                {enterManually ? (
                    <input id={cityId} name="city" defaultValue={provinceName} required autoComplete="shipping address-level1" minLength={2} maxLength={100} />
                ) : (
                    <>
                        <select id={cityId} required autoComplete="shipping address-level1" value={provinceCode} onChange={event => {
                            setProvinceCode(event.currentTarget.value);
                            setWardCode("");
                        }}>
                            <option value="" disabled>{catalog ? "Chọn tỉnh / thành phố" : "Đang tải danh sách tỉnh / thành phố…"}</option>
                            {catalog?.provinces.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                        </select>
                        <input type="hidden" name="city" value={provinceName} />
                    </>
                )}
            </label>

            <div className={styles.field}>
                <label htmlFor={wardId}>Phường / Xã / Đặc khu *</label>
                {enterManually ? (
                    <input id={wardId} name="ward" defaultValue={wardName} required autoComplete="shipping address-level2" minLength={2} maxLength={100} />
                ) : (
                    <>
                        <select id={wardId} required disabled={!provinceCode} autoComplete="shipping address-level2" value={wardCode} onChange={event => setWardCode(event.currentTarget.value)}>
                            <option value="" disabled>{provinceCode ? "Chọn phường / xã / đặc khu" : "Chọn tỉnh / thành phố trước"}</option>
                            {wards.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                            <option value={MANUAL_WARD}>Không tìm thấy, nhập tay</option>
                        </select>
                        {wardCode === MANUAL_WARD ? (
                            <>
                                <label htmlFor={`${wardId}-manual`}>Tên phường / xã / đặc khu *</label>
                                <input id={`${wardId}-manual`} name="ward" required autoComplete="shipping address-level2" minLength={2} maxLength={100} />
                            </>
                        ) : <input type="hidden" name="ward" value={wardName} />}
                    </>
                )}
            </div>

            <div data-reveal-skip className={`${styles.addressHelp} ${styles.wide}`}>
                {catalog === null ? (
                    <span role="status">Chưa tải được danh mục. Bạn có thể nhập địa chỉ bằng tay.</span>
                ) : (
                    <button type="button" onClick={() => setManual(value => !value)}>
                        {manual ? "Chọn địa chỉ từ danh sách" : "Nhập địa chỉ bằng tay"}
                    </button>
                )}
                <a href="https://diachiviet.com/du-lieu-mo/" target="_blank" rel="noopener noreferrer">Nguồn địa chỉ: Địa Chỉ Việt (CC BY 4.0)</a>
            </div>
        </>
    );
}
