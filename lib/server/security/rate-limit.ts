import { createHash } from 'node:crypto'

export interface RateLimitPolicy {
  name: string
  windowMs: number
  max: number
}

export interface RateLimitExceeded {
  ok: false
  retryAfterSeconds: number
}

export type RateLimitResult = { ok: true } | RateLimitExceeded

const buckets = new Map<string, number[]>()

export function checkRateLimit(request: Request, policy: RateLimitPolicy): RateLimitResult {
  const now = Date.now()
  const key = `${policy.name}:${clientKey(request)}`
  const cutoff = now - policy.windowMs
  const hits = (buckets.get(key) ?? []).filter((hit) => hit > cutoff)

  if (hits.length >= policy.max) {
    const retryAfterMs = Math.max(1, hits[0] + policy.windowMs - now)
    buckets.set(key, hits)
    return { ok: false, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) }
  }

  hits.push(now)
  buckets.set(key, hits)
  prune(now)
  return { ok: true }
}

export function resetRateLimitsForTests() {
  buckets.clear()
}

function clientKey(request: Request) {
  const trustProxy = process.env.TRUST_PROXY_HEADERS === 'true'
  const ip = trustProxy
    ? firstHeaderValue(request.headers.get('x-forwarded-for')) ?? request.headers.get('x-real-ip') ?? 'unknown'
    : request.headers.get('x-real-ip') ?? 'untrusted-proxy'

  return createHash('sha256').update(ip).digest('hex')
}

function firstHeaderValue(value: string | null) {
  return value?.split(',')[0]?.trim() || undefined
}

function prune(now: number) {
  if (buckets.size < 5000) return
  for (const [key, hits] of buckets) {
    const fresh = hits.filter((hit) => now - hit < 60 * 60 * 1000)
    if (fresh.length) buckets.set(key, fresh)
    else buckets.delete(key)
  }
}
