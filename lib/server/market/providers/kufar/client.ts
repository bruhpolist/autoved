import 'server-only'

import type { KufarProviderConfig, KufarRawResponse, KufarSearchRequest } from './types'

const cache = new Map<string, { expiresAt: number; response: KufarRawResponse }>()

export interface KufarPageResult {
  response: KufarRawResponse
  requestCount: number
  status: number
}

export async function fetchKufarPage(request: KufarSearchRequest, config: KufarProviderConfig, cursor?: string): Promise<KufarPageResult> {
  const params = new URLSearchParams(request.params)
  if (cursor) params.set('cursor', cursor)
  const cacheKey = cursor ? `${request.cacheKey}:cursor=${cursor}` : request.cacheKey
  const cached = cache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return { response: cached.response, requestCount: 0, status: 200 }

  const url = `${request.endpoint}?${params.toString()}`
  let attempts = 0
  let lastStatus = 0
  while (attempts < 3) {
    attempts += 1
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs)
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          accept: 'application/json',
          'user-agent': 'AutoVed market valuation/1.0',
        },
      })
      lastStatus = response.status
      if (response.status === 429 || response.status >= 500) {
        if (attempts >= 3) throw new Error(`kufar_http_${response.status}`)
        await wait(retryDelayMs(response.headers.get('retry-after'), attempts))
        continue
      }
      if (!response.ok) throw new Error(`kufar_http_${response.status}`)
      const payload = await response.json() as unknown
      const parsed = parseKufarResponse(payload)
      cache.set(cacheKey, { expiresAt: Date.now() + config.cacheTtlMs, response: parsed })
      return { response: parsed, requestCount: attempts, status: response.status }
    } catch (error) {
      if (attempts >= 3) throw error
      await wait(200 * attempts)
    } finally {
      clearTimeout(timeout)
    }
  }
  throw new Error(`kufar_http_${lastStatus || 'failed'}`)
}

export function clearKufarCache() {
  cache.clear()
}

export function parseKufarResponse(value: unknown): KufarRawResponse {
  if (!isRecord(value)) throw new Error('kufar_malformed_response')
  const ads = Array.isArray(value.ads) ? value.ads.filter(isRecord) : []
  const pagination = isRecord(value.pagination) ? value.pagination : undefined
  const pages = Array.isArray(pagination?.pages) ? pagination.pages.filter(isRecord).map((page) => ({
    label: stringValue(page.label),
    num: numberValue(page.num),
    token: page.token === null ? null : stringValue(page.token),
  })) : undefined

  return {
    ads,
    total: numberValue(value.total),
    pagination: pages ? { pages } : undefined,
  }
}

export function nextCursor(response: KufarRawResponse) {
  return response.pagination?.pages?.find((page) => page.label === 'next')?.token ?? undefined
}

function retryDelayMs(retryAfter: string | null, attempts: number) {
  const seconds = Number(retryAfter)
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, 3000)
  return 250 * attempts
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringValue(value: unknown) {
  return typeof value === 'string' ? value : undefined
}

function numberValue(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}
