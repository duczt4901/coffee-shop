"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDownIcon } from "@/components/ui/Chevron";
import { measure } from "@/lib/analytics";
import type { CheckoutType } from "@/lib/commerce";
import styles from "../commerce/Commerce.module.css";

const normalize = (text: string) => text.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");

export function SelectField({ id, name, label, placeholder, options, value, onChange, disabled, checkoutType }: {
    id: string;
    name: "city" | "ward" | "topic";
    checkoutType?: CheckoutType;
    label: string;
    placeholder: string;
    options: [string, string][];
    value: string;
    onChange: (code: string) => void;
    disabled: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const searchable = name !== "topic";
    const expanded = open && !disabled;
    const selected = options.findIndex(([code]) => code === value);
    const selectedName = options[selected]?.[1] ?? "";
    const search = normalize(query.trim());
    const matches = search ? options.filter(([, option]) => normalize(option).includes(search)) : options;
    const listId = `${id}-options`;
    const panelId = `${id}-picker`;

    useEffect(() => {
        if (!expanded) return;
        if (searchable) measure("address_open", { field: name, checkout_type: checkoutType });
        const dismiss = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", dismiss);
        return () => document.removeEventListener("pointerdown", dismiss);
    }, [expanded, name, searchable, checkoutType]);

    useEffect(() => {
        if (expanded) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
    }, [active, expanded]);

    const close = () => {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
    };
    const choose = (code: string) => {
        if (searchable) measure("address_select", { field: name, checkout_type: checkoutType });
        onChange(code);
        close();
    };
    const handleKey = (event: KeyboardEvent<HTMLInputElement | HTMLButtonElement>) => {
        if (event.nativeEvent.isComposing) return;
        if (!expanded) {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setActive(Math.max(0, selected));
                setOpen(true);
            }
            return;
        }
        if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.key === "Enter" || (!searchable && event.key === " ")) {
            event.preventDefault();
            const option = matches[active];
            if (option) choose(option[0]);
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setActive(index => Math.max(0, Math.min(matches.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
        }
    };

    return (
        <div ref={root} data-reveal="block" className={`${styles.field} ${styles.addressField}`} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}>
            <label id={`${id}-label`} htmlFor={id}>
                {label} <span className={styles.requiredMark} aria-hidden="true">*</span>
                <span className="sr-only"> (bắt buộc)</span>
            </label>
            <button
                ref={trigger}
                id={id}
                type="button"
                className={styles.addressTrigger}
                data-address-control={searchable ? name : undefined}
                role={searchable ? undefined : "combobox"}
                aria-activedescendant={!searchable && expanded ? `${listId}-${active}` : undefined}
                onKeyDown={searchable ? undefined : handleKey}
                disabled={disabled}
                aria-expanded={expanded}
                aria-controls={expanded ? (searchable ? panelId : listId) : undefined}
                aria-labelledby={`${id}-label ${id}-value`}
                onClick={() => {
                    setQuery("");
                    setActive(Math.max(0, selected));
                    setOpen(!expanded);
                }}
            >
                <span id={`${id}-value`}>{selectedName || placeholder}</span>
                <ChevronDownIcon open={expanded} />
            </button>
            <input type="hidden" name={name} value={searchable ? selectedName : value} />
            {expanded && (
                <div id={panelId} className={styles.addressPanel}>
                    {searchable && <input
                        autoFocus
                        type="search"
                        role="combobox"
                        aria-label={`Tìm ${label.toLocaleLowerCase("vi")}`}
                        aria-autocomplete="list"
                        aria-expanded="true"
                        aria-controls={listId}
                        aria-activedescendant={matches[active] ? `${listId}-${active}` : undefined}
                        placeholder="Tìm trong danh sách"
                        autoComplete="off"
                        value={query}
                        onChange={event => {
                            setQuery(event.currentTarget.value);
                            setActive(0);
                            if (list.current) list.current.scrollTop = 0;
                        }}
                        onKeyDown={handleKey}
                    />}
                    <ul ref={list} id={listId} role="listbox" aria-labelledby={`${id}-label`} className={styles.addressOptions} data-lenis-prevent>
                        {matches.map(([code, option], index) => (
                            <li
                                key={code}
                                id={`${listId}-${index}`}
                                role="option"
                                aria-selected={code === value}
                                className={index === active ? styles.addressOptionActive : undefined}
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => choose(code)}
                            >{option}</li>
                        ))}
                    </ul>
                    {matches.length === 0 && <p role="status" className={styles.addressEmpty}>Không tìm thấy kết quả.</p>}
                </div>
            )}
        </div>
    );
}
