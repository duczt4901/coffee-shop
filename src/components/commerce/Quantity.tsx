"use client";

import { MAX_QUANTITY } from "@/lib/commerce";
import styles from "./Commerce.module.css";

export function Quantity({ value, onChange, label = "Số lượng", max = MAX_QUANTITY, disabled = false }: { value: number; onChange: (quantity: number) => void; label?: string; max?: number; disabled?: boolean }) {
    return (
        <div className={styles.quantity}>
            <button type="button" aria-label={`Giảm ${label.toLocaleLowerCase("vi")}`} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>
                −
            </button>
            <input
                aria-label={label}
                type="number"
                inputMode="numeric"
                min={1}
                max={max}
                disabled={disabled}
                value={value}
                onChange={(event) => {
                    const next = event.currentTarget.valueAsNumber;
                    if (Number.isInteger(next) && next >= 1 && next <= max) onChange(next);
                }}
            />
            <button type="button" aria-label={`Tăng ${label.toLocaleLowerCase("vi")}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
                +
            </button>
        </div>
    );
}
