"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./Select.module.css";
import { normalizeComboboxDisabled } from "./combobox-state";
export { normalizeComboboxDisabled } from "./combobox-state";

export interface SearchComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}
interface SearchComboboxProps {
  id?: string;
  label: string;
  value: string;
  inputValue: string;
  options: SearchComboboxOption[];
  onInputChange: (value: string) => void;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  disabled?: boolean | null;
  emptyText?: string;
  moreText?: string;
  limit?: number;
}

export default function SearchCombobox({
  id, label, value, inputValue, options, onInputChange, onChange, onClear,
  placeholder = "Начните вводить", disabled = false, emptyText = "Ничего не найдено",
  moreText = "Продолжайте вводить для уточнения", limit = 10,
}: SearchComboboxProps) {
  const isDisabled = normalizeComboboxDisabled(disabled);
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const listboxId = `${generatedId}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pointerOpen = useRef<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollTarget, setScrollTarget] = useState<{value: string} | null>(null);
  const [visibleCount, setVisibleCount] = useState(limit);
  const visibleOptions = options.slice(0, visibleCount);
  const currentIndex = Math.min(activeIndex, Math.max(visibleOptions.length - 1, 0));
  const activeOption = visibleOptions[currentIndex];
  const showMore = options.length > visibleCount;

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    if (open && scrollTarget) document.getElementById(`${listboxId}-${scrollTarget.value}`)?.scrollIntoView({block:"nearest"});
  }, [open, scrollTarget, listboxId]);

  function start() {
    if (isDisabled) return;
    const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
    setActiveIndex(selectedIndex);
    setVisibleCount(Math.max(limit, selectedIndex + 1));
    setScrollTarget(options[selectedIndex] ? {value:options[selectedIndex].value} : null);
    setOpen(true);
  }
  function select(option?: SearchComboboxOption) {
    if (!option || option.disabled) return;
    onChange(option.value);
    inputRef.current?.focus();
    setOpen(false);
  }
  function move(step: number) {
    let next = open ? currentIndex + step : 0;
    while (options[next]?.disabled) next += step;
    next = Math.max(0, Math.min(next, options.length - 1));
    setVisibleCount(count => Math.max(count, next + 1));
    setActiveIndex(next);
    setScrollTarget(options[next] ? {value:options[next].value} : null);
    setOpen(true);
  }

  return <div ref={rootRef} className={`${styles.root} ${isDisabled ? styles.disabled : ""}`} data-open={open && !isDisabled}
    onBlur={event => {
      const root = event.currentTarget;
      if (!root.contains(event.relatedTarget)) requestAnimationFrame(() => {
        if (!root.contains(document.activeElement)) setOpen(false);
      });
    }}>
    <label htmlFor={inputId} className={styles.label}>{label}</label>
    <div className={styles.field}
      onPointerDown={event=>{if(!(event.target as HTMLElement).closest("button"))pointerOpen.current=open;}}
      onPointerCancel={()=>{pointerOpen.current=null;}}
      onClick={event=>{
        if((event.target as HTMLElement).closest("button")||isDisabled)return;
        const wasOpen=pointerOpen.current ?? open;
        pointerOpen.current=null;
        inputRef.current?.focus();
        if(wasOpen)setOpen(false);else start();
      }}>
      <input ref={inputRef} id={inputId} role="combobox" aria-label={label} aria-autocomplete="list"
        aria-expanded={open && !isDisabled} aria-controls={listboxId}
        aria-activedescendant={open && activeOption ? `${listboxId}-${activeOption.value}` : undefined}
        autoComplete="off" value={inputValue} disabled={isDisabled} placeholder={placeholder} className={styles.input}
        onFocus={start}
        onChange={event => {setVisibleCount(limit);setActiveIndex(0);setScrollTarget(null);onInputChange(event.target.value);setOpen(true);}}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {event.preventDefault();move(event.key === "ArrowDown" ? 1 : -1);}
          if (event.key === "Enter" && open) {event.preventDefault();select(activeOption);}
          if (event.key === "Escape" && open) {event.preventDefault();event.stopPropagation();setOpen(false);}
        }} />
      {(value || inputValue) && !isDisabled && <button type="button" className={styles.clear} aria-label={`Очистить: ${label}`}
        onClick={() => {setActiveIndex(0);setVisibleCount(limit);onClear?.();inputRef.current?.focus();setOpen(true);}}>×</button>}
      <svg className={styles.chevron} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"
        aria-hidden="true" style={{transform:open ? "rotate(180deg)" : undefined}}><path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
    {open && !isDisabled && <div id={listboxId} role="listbox" aria-label={label} className={styles.menu}
      onScroll={event => {const list=event.currentTarget;if(list.scrollTop+list.clientHeight>=list.scrollHeight-8)setVisibleCount(count=>Math.min(count+limit,options.length));}}>
      {visibleOptions.map((option,index) => <button key={option.value} id={`${listboxId}-${option.value}`} type="button" role="option"
        tabIndex={-1} disabled={option.disabled} aria-selected={option.value===value} data-active={index===currentIndex}
        className={styles.option} onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActiveIndex(index)} onClick={() => select(option)}>
        <span>{option.label}</span>{option.value===value && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}
      </button>)}
      {!visibleOptions.length && <div className={styles.message}>{emptyText}</div>}
      {showMore && <div className={styles.message}>{moreText}</div>}
    </div>}
  </div>;
}
