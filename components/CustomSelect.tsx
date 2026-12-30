"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./ui/Select.module.css";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  variant?: "default" | "compact" | "crm";
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

export default function CustomSelect({
  id, name, label, value, options, onChange,
  placeholder = "Выберите", className = "", buttonClassName = "",
  variant = "default", disabled = false, invalid, describedBy,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pointerOpen = useRef<boolean | null>(null);
  const generatedId = useId();
  const triggerId = id ?? `${generatedId}-trigger`;
  const listboxId = `${generatedId}-list`;
  const selected = options.find(option => option.value === value);
  const compact = variant === "compact";
  const searchable = options.length > 8;
  const visibleOptions = options.filter(option => option.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()));

  function close(returnFocus = false) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    const focusTarget = menuRef.current?.querySelector<HTMLElement>(
      searchable ? "input" : '[aria-selected="true"]:not(:disabled), [role="option"]:not(:disabled)',
    );
    focusTarget?.focus();
    focusTarget?.scrollIntoView({ block: "nearest" });
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, searchable]);

  return (
    <div ref={rootRef} className={`${styles.root} ${compact ? styles.compact : ""} ${className}`} data-open={open && !disabled}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={event => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
        if (open && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          if (event.target instanceof HTMLInputElement && ["Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)') ?? []);
          const index = items.indexOf(document.activeElement as HTMLButtonElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
            : event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
          items[next]?.focus();
        }
      }}>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      {label && <label htmlFor={triggerId} className={styles.label}>{label}</label>}
      <button ref={triggerRef} id={triggerId} type="button" role="combobox"
        aria-label={label ?? (id ? undefined : selected?.label ?? placeholder)} aria-haspopup="listbox" aria-expanded={open && !disabled} aria-controls={listboxId}
        aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled}
        onPointerDown={() => {pointerOpen.current=open;}}
        onPointerCancel={() => {pointerOpen.current=null;}}
        onClick={() => {
          const wasOpen=pointerOpen.current ?? open;
          pointerOpen.current=null;
          if(wasOpen)close(true);else{setQuery("");setOpen(true);}
        }}
        onKeyDown={event => {
          if (!open && ["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault(); setQuery(""); setOpen(true);
          }
        }}
        className={`${styles.trigger} ${buttonClassName}`}>

        <span className={selected ? "" : styles.placeholder}>{selected?.label ?? placeholder}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"
          className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined }}>
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && !disabled && <div ref={menuRef} className={styles.menu}>
        {searchable && <div className={styles.search}>
          <input aria-label={`Поиск: ${label ?? "варианты"}`} type="search" value={query} placeholder="Найти…"
            onChange={event => setQuery(event.target.value)} className="w-full border border-slate bg-snow px-3 py-2 text-sm" />
        </div>}
        <div id={listboxId} role="listbox" aria-label={label ?? placeholder}
          className={styles.options}>
          {visibleOptions.map(option => <button key={option.value} type="button" role="option"
            aria-selected={option.value === value} disabled={option.disabled} tabIndex={-1}
            onClick={() => { onChange(option.value); close(true); }}
            className={styles.option}>

            <span>{option.label}</span>{option.value === value && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0"><path d="m5 12 4 4L19 6" /></svg>}
          </button>)}
          {!visibleOptions.length && <p role="status" className={styles.message}>Ничего не найдено</p>}
        </div>
      </div>}
    </div>
  );
}
