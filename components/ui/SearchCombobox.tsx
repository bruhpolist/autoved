"use client";

import { useEffect, useId, useMemo, useRef, useState } from 'react'

export interface SearchComboboxOption {
  value: string
  label: string
  disabled?: boolean
}

interface SearchComboboxProps {
  label: string
  value: string
  inputValue: string
  options: SearchComboboxOption[]
  onInputChange: (value: string) => void
  onChange: (value: string) => void
  onClear?: () => void
  placeholder?: string
  disabled?: boolean | null
  emptyText?: string
  moreText?: string
  limit?: number
}

export default function SearchCombobox({
  label,
  value,
  inputValue,
  options,
  onInputChange,
  onChange,
  onClear,
  placeholder = 'Начните вводить',
  disabled = false,
  emptyText = 'Ничего не найдено',
  moreText = 'Продолжайте вводить для уточнения',
  limit = 10,
}: SearchComboboxProps) {
  const isDisabled = normalizeComboboxDisabled(disabled)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [visibleCount, setVisibleCount] = useState(limit)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()
  const visibleOptions = useMemo(() => options.slice(0, visibleCount), [options, visibleCount])
  const effectiveActiveIndex = Math.min(activeIndex, Math.max(visibleOptions.length - 1, 0))
  const activeOption = visibleOptions[effectiveActiveIndex]
  const showMore = options.length > visibleOptions.length

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  const selectOption = (option?: SearchComboboxOption) => {
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
  }

  const resetVisibleOptions = () => {
    setVisibleCount(limit)
    setActiveIndex(0)
  }

  const loadMoreOptions = () => {
    if (!showMore) return
    setVisibleCount((count) => Math.min(count + limit, options.length))
  }

  return (
    <div ref={rootRef} className="relative">
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">
        {label}
      </label>
      <div
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open && activeOption ? `${listboxId}-${activeOption.value}` : undefined}
        className={`flex min-h-11 w-full items-center border bg-snow px-4 transition-colors focus-within:border-navy ${open ? 'border-navy' : 'border-slate'} ${isDisabled ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        <input
          ref={inputRef}
          value={inputValue}
          disabled={isDisabled}
          placeholder={placeholder}
          onFocus={() => {
            if (isDisabled) return
            resetVisibleOptions()
            setOpen(true)
          }}
          onChange={(event) => {
            resetVisibleOptions()
            onInputChange(event.target.value)
            setOpen(true)
          }}
          onKeyDown={(event) => {
            if (isDisabled) return
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setOpen(true)
              const isAtVisibleEnd = effectiveActiveIndex >= visibleOptions.length - 1
              const nextIndex = showMore && isAtVisibleEnd
                ? effectiveActiveIndex + 1
                : Math.min(effectiveActiveIndex + 1, Math.max(visibleOptions.length - 1, 0))
              setActiveIndex(nextIndex)
              if (showMore && isAtVisibleEnd) {
                loadMoreOptions()
              }
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActiveIndex(Math.max(effectiveActiveIndex - 1, 0))
            }
            if (event.key === 'Enter') {
              if (open && activeOption) {
                event.preventDefault()
                selectOption(activeOption)
              }
            }
            if (event.key === 'Escape') {
              setOpen(false)
            }
          }}
          className="min-w-0 flex-1 appearance-none border-0 bg-transparent py-3 text-sm font-semibold text-ink shadow-none !outline-none !ring-0 placeholder:text-stone/50 focus:!border-0 focus:!outline-none focus:!ring-0 focus-visible:!outline-none focus-visible:!ring-0 disabled:cursor-not-allowed"
          style={{ outline: 'none', boxShadow: 'none' }}
        />
        {(value || inputValue) && !isDisabled && (
          <button
            type="button"
            aria-label="Очистить"
            onClick={() => {
              resetVisibleOptions()
              onClear?.()
              inputRef.current?.focus()
              setOpen(true)
            }}
            className="ml-2 grid h-8 w-8 place-items-center text-stone outline-none ring-0 hover:text-ink focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
          >
            ×
          </button>
        )}
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className={`ml-2 shrink-0 text-stone transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {open && !isDisabled && (
        <div
          id={listboxId}
          role="listbox"
          onScroll={(event) => {
            const list = event.currentTarget
            if (list.scrollTop + list.clientHeight >= list.scrollHeight - 8) {
              loadMoreOptions()
            }
          }}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[80] max-h-72 overflow-y-auto border border-slate bg-snow shadow-[0_18px_45px_rgba(17,17,16,0.14)]"
        >
          {visibleOptions.length > 0 ? (
            visibleOptions.map((option, index) => {
              const active = index === effectiveActiveIndex
              const selected = option.value === value
              return (
                <button
                  id={`${listboxId}-${option.value}`}
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(option)}
                  className={`flex min-h-11 w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${active ? 'bg-mist text-ink' : 'text-ink hover:bg-mist'} ${selected ? 'font-bold text-navy' : 'font-medium'}`}
                >
                  <span>{option.label}</span>
                  {selected && <span aria-hidden="true">✓</span>}
                </button>
              )
            })
          ) : (
            <div className="px-4 py-3 text-sm text-stone">{emptyText}</div>
          )}
          {showMore && <div className="border-t border-slate px-4 py-3 text-xs text-stone">{moreText}</div>}
        </div>
      )}
    </div>
  )
}

export function normalizeComboboxDisabled(disabled?: boolean | null) {
  return disabled === true
}
