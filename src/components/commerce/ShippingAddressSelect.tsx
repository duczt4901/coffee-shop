"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDownIcon } from "@/components/ui/Chevron";
import styles from "./Commerce.module.css";

const normalize = (text: string) => text.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");

export function ShippingAddressSelect({ id, name, label, placeholder, options, value, onChange, disabled }: {
    id: string;
    name: "city" | "ward";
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
    const expanded = open && !disabled;
    const selected = options.findIndex(([code]) => code === value);
    const selectedName = options[selected]?.[1] ?? "";
    const search = normalize(query.trim());
    const matches = search ? options.filter(([, option]) => normalize(option).includes(search)) : options;
    const listId = `${id}-options`;
    const panelId = `${id}-picker`;

    useEffect(() => {
        if (!expanded) return;
        const dismiss = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", dismiss);
        return () => document.removeEventListener("pointerdown", dismiss);
    }, [expanded]);

    useEffect(() => {
        if (expanded) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
    }, [active, expanded]);

    const close = () => {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
    };
    const choose = (code: string) => {
        onChange(code);
        close();
    };
    const handleSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.key === "Enter") {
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
                data-address-control={name}
                disabled={disabled}
                aria-expanded={expanded}
                aria-controls={expanded ? panelId : undefined}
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
            <input type="hidden" name={name} value={selectedName} />
            {expanded && (
                <div id={panelId} className={styles.addressPanel}>
                    <input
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
                        onKeyDown={handleSearchKey}
                    />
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
