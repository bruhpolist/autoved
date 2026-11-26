import type { MarketProviderDiagnostics } from '../types'

export type KufarSearchPass = 'strong' | 'moderate' | 'broad'

export interface KufarProviderConfig {
  endpoint: string
  requestTimeoutMs: number
  maxPages: number
  pageSize: number
  maxObservations: number
  candidateTarget: number
  maxRequests: number
  cacheTtlMs: number
}

export interface KufarMappedVehicle {
  make: {
    label: string
    value: string
  }
  model: {
    label: string
    value: string
  }
  generation?: {
    label: string
    value: string
  }
}

export interface KufarSearchRequest {
  endpoint: string
  params: URLSearchParams
  pass: KufarSearchPass
  year: number
  cacheKey: string
}

export interface KufarSearchSummary {
  endpoint: string
  passes: KufarSearchPass[]
  requestCount: number
  pageCount: number
  rawCount: number
  normalizedCount: number
  rejectedCount: number
  deduplicatedCount: number
  status: MarketProviderDiagnostics['status']
  durationMs: number
}

export interface KufarRawResponse {
  ads?: KufarRawAd[]
  total?: number
  pagination?: {
    pages?: Array<{
      label?: string
      num?: number
      token?: string | null
    }>
  }
}

export interface KufarRawAdParameter {
  pl?: string
  vl?: string
  p?: string
  v?: string | number | boolean
  pu?: string
}

export interface KufarRawAd {
  ad_id?: number | string
  ad_link?: string
  ad_parameters?: KufarRawAdParameter[]
  subject?: string
  list_time?: string
  price_byn?: string | number
  price_usd?: string | number
  currency?: string
  company_ad?: boolean
  remuneration_type?: string
  type?: string
}
