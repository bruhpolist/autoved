import 'server-only'

import type { MarketObservation, MarketObservationImport, VehicleMarketQuery } from '../../../domain/market/types'
import type { MarketRetrievalEvidence, MarketRetrievalPolicy } from '../../../domain/market/retrieval-policy'

export type ProviderObservationInput = Record<string, unknown>

export interface AuthorizedMarketFeedContext {
  now?: Date
}

export interface MarketProviderDiagnostics {
  providerId: string
  endpoint?: string
  attempted?: boolean
  mappingStatus?: 'mapped' | 'unavailable'
  reason?: MarketProviderDiagnosticReason
  stopReason?: MarketRetrievalStopReason
  lowLevelStopReason?: MarketRetrievalStopReason
  retrievalLimitReached?: boolean
  retrievalPolicy?: MarketRetrievalPolicy
  retrievalEvidence?: MarketRetrievalEvidence
  fieldAudit?: {
    rawObservationCount: number
    normalizedObservationCount: number
    fields: Array<{
      fact: string
      providerField: string
      example?: string
      providerKnown: number
      normalized: number
      derived: number
      unknown: number
      destination: string
      meaning: string
    }>
    taxonomyEnrichment?: {
      evaluated: number
      unique: number
      ambiguous: number
      unresolved: number
      notEvaluated: number
    }
  }
  config?: {
    candidateTarget?: number
    maxPages?: number
    pageSize?: number
    maxObservations?: number
    maxRequests?: number
    requestTimeoutMs?: number
  }
  searchPasses?: string[]
  passDiagnostics?: Array<{
    pass: string
    year: number
    mapped: boolean
    constrained: boolean
    status?: number
    requestCount: number
    pageCount: number
    rawCount: number
    normalizedCount: number
    rejectedCount: number
    duplicateRawCount?: number
    cacheHitCount?: number
    stopReason?: MarketRetrievalStopReason
    hasNextPage?: boolean
  }>
  requestCount: number
  pageCount?: number
  httpStatuses?: number[]
  cacheHitCount?: number
  rawCount: number
  normalizedCount: number
  rejectedCount: number
  duplicateRawCount?: number
  deduplicatedCount?: number
  durationMs: number
  status: 'success' | 'partial' | 'failed'
}

export type MarketRetrievalStopReason =
  | 'evidence_sufficient'
  | 'provider_exhausted'
  | 'candidate_target_reached'
  | 'max_pages_reached'
  | 'max_observations_reached'
  | 'request_budget_reached'
  | 'timeout'
  | 'request_error'
  | 'mapping_unavailable'
  | 'provider_zero_results'
  | 'normalization_zero_results'

export type MarketProviderDiagnosticReason =
  | 'provider_access_denied'
  | 'provider_rate_limited'
  | 'provider_disabled'
  | 'provider_not_registered'
  | 'mapping_unavailable'
  | 'provider_not_attempted'
  | 'provider_timeout'
  | 'provider_http_error'
  | 'provider_parse_error'
  | 'provider_zero_results'
  | 'normalization_zero_results'
  | 'fx_unavailable'
  | 'stored_zero'
  | 'persistence_failure'
  | 'insufficient_comparables'
  | 'provider_search_failed'

export interface MarketSearchProviderResult {
  observations: MarketObservation[]
  diagnostics: MarketProviderDiagnostics
}

export interface MarketFeedProvider {
  id: string
  fetchObservations(context?: AuthorizedMarketFeedContext): Promise<ProviderObservationInput[]>
}

export type AuthorizedMarketFeed = MarketFeedProvider

export interface MarketSearchProvider {
  id: string
  search(query: VehicleMarketQuery): Promise<MarketSearchProviderResult>
}

export interface NormalizedAuthorizedMarketFeed {
  providerId: string
  importedAt: string
  listings: ProviderObservationInput[]
}

export function toMarketObservationImport(
  feed: MarketFeedProvider,
  listings: ProviderObservationInput[],
  context: AuthorizedMarketFeedContext = {}
): MarketObservationImport {
  return {
    providerId: feed.id,
    importedAt: (context.now ?? new Date()).toISOString(),
    listings,
  }
}
