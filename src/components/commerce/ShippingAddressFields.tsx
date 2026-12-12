"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ADDRESS_CATALOG_PATH, type VietnamAddressCatalog } from "@/lib/vietnam-addresses";
import { ShippingAddressSelect } from "./ShippingAddressSelect";
import styles from "./Commerce.module.css";

export function ShippingAddressFields({ id }: { id: string }) {
    const [catalog, setCatalog] = useState<VietnamAddressCatalog | null>();
    const [attempt, setAttempt] = useState(0);
    const [provinceCode, setProvinceCode] = useState("");
    const [wardCode, setWardCode] = useState("");
    const wards = catalog?.wards[provinceCode] ?? [];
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
    }, [attempt]);

    return (
        <>
            <ShippingAddressSelect
                id={cityId}
                name="city"
                label="Tỉnh / Thành phố"
                placeholder={catalog === undefined ? "Đang tải danh sách tỉnh / thành phố…" : "Chọn tỉnh / thành phố"}
                options={catalog?.provinces ?? []}
                value={provinceCode}
                disabled={!catalog}
                onChange={code => {
                    if (code === provinceCode) return;
                    setProvinceCode(code);
                    setWardCode("");
                }}
            />
            <ShippingAddressSelect
                key={provinceCode}
                id={wardId}
                name="ward"
                label="Phường / Xã / Đặc khu"
                placeholder={provinceCode ? "Chọn phường / xã / đặc khu" : "Chọn tỉnh / thành phố trước"}
                options={wards}
                value={wardCode}
                disabled={!provinceCode}
                onChange={setWardCode}
            />

            <div data-reveal-skip className={`${styles.addressHelp} ${styles.wide}`}>
                {catalog === null && (
                    <>
                        <span role="status">Chưa tải được danh mục địa chỉ.</span>
                        <button type="button" onClick={() => {
                            setCatalog(undefined);
                            setAttempt(current => current + 1);
                        }}>Thử tải lại</button>
                        <Link href="/lien-he/">Liên hệ cửa hàng</Link>
                    </>
                )}
                <a href="https://diachiviet.com/du-lieu-mo/" target="_blank" rel="noopener noreferrer">Nguồn địa chỉ: Địa Chỉ Việt (CC BY 4.0)</a>
            </div>
        </>
    );
}
