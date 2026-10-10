import 'server-only'

import type { KufarProviderConfig } from './types'

export const KUFAR_PROVIDER_ID = 'kufar'
export const KUFAR_PRIMARY_ENDPOINT = 'https://api.kufar.by/search-api/v2/search/rendered-paginated'

export function getKufarProviderConfig(): KufarProviderConfig {
  return {
    endpoint: process.env.KUFAR_SEARCH_ENDPOINT || KUFAR_PRIMARY_ENDPOINT,
    requestTimeoutMs: numberFromEnv('KUFAR_REQUEST_TIMEOUT_MS', 4500, 1000, 15000),
    maxPages: numberFromEnv('KUFAR_MAX_PAGES', 2, 1, 5),
    pageSize: numberFromEnv('KUFAR_PAGE_SIZE', 30, 1, 50),
    maxObservations: numberFromEnv('KUFAR_MAX_OBSERVATIONS', 80, 1, 150),
    candidateTarget: numberFromEnv('KUFAR_CANDIDATE_TARGET', 16, 4, 80),
    maxRequests: numberFromEnv('KUFAR_MAX_REQUESTS', 18, 3, 40),
    cacheTtlMs: numberFromEnv('KUFAR_CACHE_TTL_MS', 60_000, 5_000, 10 * 60_000),
  }
}

function numberFromEnv(name: string, fallback: number, min: number, max: number) {
  const parsed = Number(process.env[name])
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}
