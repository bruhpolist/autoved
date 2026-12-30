"use client";

import { useState, type InputHTMLAttributes } from "react";
import { formatNumberInput, normalizeNumberInput } from "./number-input";

type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "onChange"> & {
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string) => void;
  grouping?: boolean;
  emptyZero?: boolean;
};

export default function NumberInput({
  value, defaultValue = "", onValueChange, grouping = true, emptyZero = false, name, disabled, ...props
}: NumberInputProps) {
  const external = emptyZero && Number(value ?? defaultValue) === 0 ? "" : String(value ?? defaultValue);
  const [draft, setDraft] = useState(external);
  const raw = value !== undefined && Number(normalizeNumberInput(draft)) !== Number(normalizeNumberInput(external)) ? external : draft;
  const formatted = formatNumberInput(raw, grouping);
  return <>
    {name && <input type="hidden" name={name} value={normalizeNumberInput(raw)} disabled={disabled} />}
    <input {...props} type="text" inputMode={props.inputMode ?? "decimal"} disabled={disabled} value={formatted}
      onKeyDown={event => {
        props.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const input = event.currentTarget;
        const cursor = input.selectionStart ?? 0;
        if (cursor !== input.selectionEnd) return;
        if (event.key === "Backspace" && input.value[cursor - 1] === " ") input.setSelectionRange(cursor - 2, cursor);
        if (event.key === "Delete" && input.value[cursor] === " ") input.setSelectionRange(cursor, cursor + 2);
      }}
      onChange={event => {
        const input = event.currentTarget;
        const next = normalizeNumberInput(input.value);
        if (!/^\d*(?:\.\d*)?$/.test(next)) {
          input.value = formatted;
          return;
        }
        const significantBeforeCursor = normalizeNumberInput(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
        const numeric = next === "." ? "0." : next;
        setDraft(numeric);
        onValueChange?.(numeric);
        const display = formatNumberInput(numeric, grouping);
        input.value = display;
        let cursor = 0;
        let count = 0;
        while (cursor < display.length && count < significantBeforeCursor + (next === "." ? 1 : 0)) {
          if (display[cursor] !== " ") count++;
          cursor++;
        }
        input.setSelectionRange(cursor, cursor);
      }} />
  </>;
}
