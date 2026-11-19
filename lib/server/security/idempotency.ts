import { createHash } from 'node:crypto'

export interface StoredIdempotentResponse {
  status: number
  body: unknown
}

type Entry =
  | { payloadHash: string; status: 'processing'; expiresAt: number }
  | { payloadHash: string; status: 'complete'; response: StoredIdempotentResponse; expiresAt: number }

const TTL_MS = 10 * 60 * 1000
const entries = new Map<string, Entry>()

export function payloadHash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

export function normalizeIdempotencyKey(value: string | null) {
  if (!value) return undefined
  const trimmed = value.trim()
  return /^[A-Za-z0-9._:-]{8,120}$/.test(trimmed) ? trimmed : null
}

export function beginIdempotentRequest(key: string | undefined, hash: string) {
  prune()
  if (!key) return { status: 'started' as const }

  const existing = entries.get(key)
  if (!existing) {
    entries.set(key, { payloadHash: hash, status: 'processing', expiresAt: Date.now() + TTL_MS })
    return { status: 'started' as const }
  }

  if (existing.payloadHash !== hash) return { status: 'conflict' as const }
  if (existing.status === 'complete') return { status: 'replay' as const, response: existing.response }
  return { status: 'processing' as const }
}

export function completeIdempotentRequest(key: string | undefined, hash: string, response: StoredIdempotentResponse) {
  if (!key) return
  entries.set(key, { payloadHash: hash, status: 'complete', response, expiresAt: Date.now() + TTL_MS })
}

export function clearIdempotentRequest(key: string | undefined) {
  if (!key) return
  entries.delete(key)
}

export function resetIdempotencyForTests() {
  entries.clear()
}

function prune() {
  const now = Date.now()
  for (const [key, entry] of entries) {
    if (entry.expiresAt <= now) entries.delete(key)
  }
}
