"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import { useEffect, useState } from "react";
import { ADDRESS_CATALOG_PATH, type VietnamAddressCatalog } from "@/lib/vietnam-addresses";
import { SelectField } from "@/components/ui/SelectField";
import { measure } from "@/lib/analytics";
import type { CheckoutType } from "@/lib/commerce";
import styles from "./Commerce.module.css";

export function ShippingAddressFields({ id, active = true, checkoutType }: { id: string; active?: boolean; checkoutType: CheckoutType }) {
    const [catalog, setCatalog] = useState<VietnamAddressCatalog | null>();
    const [retrying, setRetrying] = useState(false);
    const { complete, visible, confirm } = useButtonFeedback();
    const [provinceCode, setProvinceCode] = useState("");
    const [wardCode, setWardCode] = useState("");
    const wards = catalog?.wards[provinceCode] ?? [];
    const cityId = `${id}-city`;
    const wardId = `${id}-ward`;

    useEffect(() => {
        if (!active || catalog !== undefined) return;
        const controller = new AbortController();
        fetch(ADDRESS_CATALOG_PATH, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]) })
            .then(async response => {
                if (!response.ok) throw new Error("Address catalogue unavailable");
                const data = await response.json() as VietnamAddressCatalog;
                if (!Array.isArray(data.provinces) || !data.provinces.length || !data.wards) throw new Error("Address catalogue unavailable");
                if (controller.signal.aborted) return;
                setCatalog(data);
                if (retrying) confirm();
                setRetrying(false);
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                setCatalog(null);
                measure("checkout_error", { reason: "address_catalog", checkout_type: checkoutType });
                setRetrying(false);
            });
        return () => controller.abort();
    }, [active, catalog, retrying, confirm, checkoutType]);

    return (
        <>
            <SelectField
                id={cityId}
                name="city"
                checkoutType={checkoutType}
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
            <SelectField
                key={provinceCode}
                id={wardId}
                name="ward"
                checkoutType={checkoutType}
                label="Phường / Xã / Đặc khu"
                placeholder={provinceCode ? "Chọn phường / xã / đặc khu" : "Chọn tỉnh / thành phố trước"}
                options={wards}
                value={wardCode}
                disabled={!provinceCode}
                onChange={setWardCode}
            />

            <div data-reveal="block" className={`${styles.addressHelp} ${styles.wide}`}>
                {catalog === null && <span role="status">Chưa tải được danh mục địa chỉ.</span>}
                {(catalog === null || retrying || visible) && (
                    <Button inline disabled={catalog !== null} aria-live="polite"
                        onClick={() => { setRetrying(true); setCatalog(undefined); }}
                        feedback={{ icon: "address", pending: retrying, complete, successLabel: "Đã tải địa chỉ" }}>
                        {retrying ? "Đang tải…" : "Thử tải lại"}
                    </Button>
                )}
                {catalog === null && <Link href="/lien-he/">Liên hệ cửa hàng</Link>}
                <a href="https://diachiviet.com/du-lieu-mo/" target="_blank" rel="noopener noreferrer">Nguồn địa chỉ: Địa Chỉ Việt (CC BY 4.0)</a>
            </div>
        </>
    );
}
