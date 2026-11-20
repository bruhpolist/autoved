"use client";

import { useEffect, useId, useRef, useState } from 'react'
import { trackLeadEvent } from '@/lib/domain/leads/analytics'
import { buildLeadSummary, type LeadSummaryViewModel } from '@/lib/domain/leads/summary'
import type { LeadContact, LeadRequest, LeadSnapshot } from '@/lib/domain/leads/types'

interface LeadModalProps {
  open: boolean
  snapshot?: LeadSnapshot
  initialComment?: string
  initialContact?: Partial<LeadContact>
  heading?: string
  supportingCopy?: string
  onClose: () => void
}

export default function LeadModal({
  open,
  snapshot,
  initialComment = '',
  initialContact,
  heading = 'Ваш запрос в AutoVed',
  supportingCopy = 'Проверим доступные варианты, уточним детали и свяжемся с вами по этому запросу.',
  onClose,
}: LeadModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [name, setName] = useState(initialContact?.name ?? '')
  const [phone, setPhone] = useState(initialContact?.phone ?? '')
  const [telegram, setTelegram] = useState(initialContact?.telegram ?? '')
  const [comment, setComment] = useState(initialComment)
  const [website, setWebsite] = useState('')
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')
  const idempotencyKeyRef = useRef('')

  useEffect(() => {
    if (!open || !snapshot) return
    idempotencyKeyRef.current = createLeadSubmissionKey()
    trackLeadEvent('lead_modal_opened', { source: snapshot.source, intent: snapshot.leadIntent })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button, input, textarea, [href], [tabindex]:not([tabindex="-1"])')
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose, snapshot])

  if (!open || !snapshot) return null

  const canSubmit = name.trim().length >= 2 && phone.trim().length >= 5 && status !== 'pending'

  const submit = async () => {
    if (!canSubmit) return
    setStatus('pending')
    setError('')
    trackLeadEvent('lead_submission_started', { source: snapshot.source, intent: snapshot.leadIntent })
    const payload: LeadRequest = {
      contact: { name, phone, telegram: telegram || undefined },
      snapshot,
      comment: comment || undefined,
      website,
    }
    const response = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKeyRef.current || createLeadSubmissionKey() },
      body: JSON.stringify(payload),
    }).catch(() => undefined)
    if (!response?.ok) {
      setStatus('error')
      setError('Не удалось отправить запрос. Попробуйте ещё раз.')
      trackLeadEvent('lead_submission_failed', { source: snapshot.source, intent: snapshot.leadIntent })
      return
    }
    setStatus('success')
    trackLeadEvent('lead_submission_succeeded', { source: snapshot.source, intent: snapshot.leadIntent })
  }

  return (
    <div className="fixed inset-x-0 bottom-0 top-16 z-[120] flex items-center justify-center overflow-y-auto bg-ink/45 px-4 py-4 md:py-8" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-modal-title"
        className="mx-auto flex max-h-[calc(100dvh-6rem)] w-full max-w-[680px] flex-col overflow-hidden border border-slate bg-snow shadow-[0_24px_80px_rgba(17,17,16,0.22)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate p-5 md:p-6">
          <div>
            <h2 id="lead-modal-title" className="text-2xl font-extrabold text-ink">{heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone">{supportingCopy}</p>
          </div>
          <button ref={closeRef} type="button" aria-label="Закрыть" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center border border-slate text-xl text-stone hover:text-ink focus:border-navy focus:outline-none">×</button>
        </div>

        <div className="overflow-y-auto p-5 md:p-6">
          <LeadSummary snapshot={snapshot} />

          {status === 'success' ? (
            <div role="status" aria-live="polite" className="mt-6 border border-slate bg-sand p-5">
              <h3 className="mb-2 text-xl font-extrabold text-ink">Запрос отправлен</h3>
              <p className="text-sm leading-relaxed text-stone">Мы получили параметры автомобиля и расчёт. Свяжемся с вами, чтобы уточнить детали и предложить варианты.</p>
              <button type="button" onClick={onClose} className="mt-5 bg-navy px-5 py-3 text-sm font-bold text-sand hover:bg-navy-dark">Закрыть</button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <LeadInput label="Имя" value={name} onChange={setName} placeholder="Как к вам обращаться" autoComplete="name" />
              <LeadInput label="Телефон" value={phone} onChange={setPhone} placeholder="+375 29 000-00-00" type="tel" autoComplete="tel" />
              <LeadInput label="Telegram, если удобнее" value={telegram} onChange={setTelegram} placeholder="@username" />
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">Комментарий</label>
                <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} className="w-full resize-none border border-slate bg-snow px-4 py-3 text-sm font-semibold text-ink placeholder:text-stone/50 focus:border-navy focus:outline-none" />
              </div>
              <input className="hidden" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} aria-hidden="true" />
              {status === 'error' && <p role="alert" className="border border-slate bg-sand p-3 text-sm text-ink">{error}</p>}
              <p className="text-xs leading-relaxed text-stone">Отправляя запрос, вы соглашаетесь на обработку контактных данных для связи по вашему запросу.</p>
              <button type="button" disabled={!canSubmit} onClick={submit} className={`w-full px-5 py-3.5 text-sm font-bold ${canSubmit ? 'bg-navy text-sand hover:bg-navy-dark' : 'cursor-not-allowed bg-mist text-stone'}`}>
                {status === 'pending' ? 'Отправляем…' : 'Отправить запрос'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function createLeadSubmissionKey() {
  return `lead:${crypto.randomUUID()}`
}

function LeadSummary({ snapshot }: { snapshot: LeadSnapshot }) {
  const summary = buildLeadSummary(snapshot)
  return (
    <div className="border border-slate bg-sand p-4">
      <LeadSummaryContent summary={summary} />
    </div>
  )
}

function LeadSummaryContent({ summary }: { summary: LeadSummaryViewModel }) {
  return (
    <>
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">{summary.eyebrow}</p>
      <p className="text-lg font-extrabold text-ink">{summary.title}</p>
      {summary.subtitle && <p className="mt-1 text-sm font-semibold text-navy">{summary.subtitle}</p>}
      {summary.rows.length > 0 && (
        <div className="mt-4 space-y-2 text-sm">
          {summary.rows.map((row) => <SummaryRow key={`${row.label}:${row.value}`} label={row.label} value={row.value} emphasis={row.emphasis} />)}
        </div>
      )}
    </>
  )
}

function SummaryRow({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-stone">{label}</span>
      <span className={`text-right font-bold ${emphasis ? 'text-navy' : 'text-ink'}`}>{value}</span>
    </div>
  )
}

function LeadInput({ label, value, onChange, placeholder, type = 'text', autoComplete }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; autoComplete?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">{label}</label>
      <input id={id} type={type} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full border border-slate bg-snow px-4 py-3 text-sm font-semibold text-ink placeholder:text-stone/50 focus:border-navy focus:outline-none" />
    </div>
  )
}
