import 'server-only'

import type { MarketObservation, MarketRetrievalPass, VehicleMarketQuery } from '@/lib/domain/market/types'
import { observationToListing } from '@/lib/domain/market/identity'
import {strictMarketRejectionReasons} from '@/lib/domain/market/filters'
import { buildMarketRetrievalPolicy, evaluateRetrievalEvidence } from '@/lib/domain/market/retrieval-policy'
import type { MarketRetrievalStopReason, MarketSearchProvider, MarketSearchProviderResult } from '../types'
import { KUFAR_PROVIDER_ID, getKufarProviderConfig } from './config'
import { fetchKufarPage, nextCursor } from './client'
import { normalizeKufarAd } from './normalizer'
import { buildKufarSearchRequests } from './request'
import { resolveVehicleMarketQueryToKufar } from './taxonomy'
import type { KufarProviderConfig, KufarSearchPass } from './types'
import { KufarFieldAuditCollector } from './audit'

const searchPasses: KufarSearchPass[] = ['strong', 'moderate', 'broad']

export class KufarMarketSearchProvider implements MarketSearchProvider {
  readonly id = KUFAR_PROVIDER_ID

  constructor(private readonly config: KufarProviderConfig = getKufarProviderConfig()) {}

  async search(query: VehicleMarketQuery): Promise<MarketSearchProviderResult> {
    const startedAt = Date.now()
    const resolution = await resolveVehicleMarketQueryToKufar(query, this.config)
    const mapping = resolution.mapping
    if (!mapping) {
      return {
        observations: [],
        diagnostics: {
          providerId: this.id,
          endpoint: this.config.endpoint,
          attempted: resolution.requestCount > 0,
          mappingStatus: 'unavailable',
          reason: 'mapping_unavailable',
          stopReason: 'mapping_unavailable',
          retrievalLimitReached: false,
          config: providerDiagnosticConfig(this.config),
          searchPasses: [],
          requestCount: resolution.requestCount,
          pageCount: 0,
          httpStatuses: [],
          cacheHitCount: resolution.cacheHitCount,
          rawCount: 0,
          normalizedCount: 0,
          rejectedCount: 0,
          deduplicatedCount: 0,
          durationMs: Date.now() - startedAt,
          status: 'failed',
        },
      }
    }

    const observations = new Map<string, MarketObservation>()
    const seenRawIds = new Set<string>()
    let requestCount = resolution.requestCount
    let pageCount = 0
    let rawCount = 0
    let rejectedCount = 0
    let duplicateRawCount = 0
    let cacheHitCount = resolution.cacheHitCount
    const httpStatuses: number[] = []
    const passDiagnostics: NonNullable<MarketSearchProviderResult['diagnostics']['passDiagnostics']> = []
    const executedPasses: MarketRetrievalPass[] = []
    const observedAt = new Date()
    let stopReason: MarketRetrievalStopReason | undefined
    let lowLevelStopReason: MarketRetrievalStopReason | undefined
    let retrievalEvidence: ReturnType<typeof evaluateRetrievalEvidence> | undefined
    const fieldAudit = new KufarFieldAuditCollector()
    const retrievalPolicy = buildMarketRetrievalPolicy(query, {
      maxRequests: this.config.maxRequests,
      maxPages: this.config.maxPages,
      maxObservations: this.config.maxObservations,
    })

    for (const pass of query.matchMode==='strict'?['strong'] as const:searchPasses) {
      executedPasses.push(pass)
      const requests = buildKufarSearchRequests(query, mapping, pass, this.config)
      for (const request of requests) {
        if (requestCount >= retrievalPolicy.maxRequests) {
          lowLevelStopReason = 'request_budget_reached'
          break
        }
        const passDiagnostic: NonNullable<MarketSearchProviderResult['diagnostics']['passDiagnostics']>[number] = {
          pass,
          year: request.year,
          mapped: true,
          constrained: pass === 'strong',
          requestCount: 0,
          pageCount: 0,
          rawCount: 0,
          normalizedCount: 0,
          rejectedCount: 0,
          duplicateRawCount: 0,
          cacheHitCount: 0,
        }
        let cursor: string | undefined
        for (let page = 0; page < this.config.maxPages && observations.size < this.config.maxObservations && requestCount < retrievalPolicy.maxRequests; page += 1) {
          const result = await fetchKufarPage(request, this.config, cursor)
          passDiagnostic.status = result.status
          requestCount += result.requestCount
          passDiagnostic.requestCount += result.requestCount
          if (result.requestCount === 0) {
            cacheHitCount += 1
            passDiagnostic.cacheHitCount = (passDiagnostic.cacheHitCount ?? 0) + 1
          }
          httpStatuses.push(result.status)
          pageCount += 1
          passDiagnostic.pageCount += 1
          const ads = result.response.ads ?? []
          rawCount += ads.length
          passDiagnostic.rawCount += ads.length

          for (const ad of ads) {
            fieldAudit.observeRaw(ad)
            const rawId = ad.ad_id === undefined || ad.ad_id === null ? undefined : String(ad.ad_id)
            if (rawId && seenRawIds.has(rawId)) {
              duplicateRawCount += 1
              passDiagnostic.duplicateRawCount = (passDiagnostic.duplicateRawCount ?? 0) + 1
              continue
            }
            if (rawId) seenRawIds.add(rawId)
            const normalized = normalizeKufarAd(ad, { mapping, observedAt })
            if (!normalized.ok) {
              rejectedCount += 1
              passDiagnostic.rejectedCount += 1
              continue
            }
            if(query.matchMode==='strict'&&strictMarketRejectionReasons(query,observationToListing(normalized.observation)).length){rejectedCount++;passDiagnostic.rejectedCount++;continue}
            observations.set(normalized.observation.id, {
              ...normalized.observation,
              retrieval: { pass },
            })
            passDiagnostic.normalizedCount += 1
            if (observations.size >= this.config.maxObservations) break
          }

          cursor = nextCursor(result.response)
          passDiagnostic.hasNextPage = Boolean(cursor)
          passDiagnostic.stopReason = pageStopReason({
            cursor,
            page,
            maxPages: this.config.maxPages,
            observationCount: observations.size,
            maxObservations: this.config.maxObservations,
          })
          if (!cursor) break
        }
        passDiagnostics.push(passDiagnostic)
        if(query.matchMode==='strict'&&passDiagnostic.stopReason==='max_pages_reached')lowLevelStopReason='max_pages_reached'
        if (requestCount >= retrievalPolicy.maxRequests) {
          lowLevelStopReason = 'request_budget_reached'
          break
        }
        if (observations.size >= this.config.maxObservations) {
          lowLevelStopReason = 'max_observations_reached'
          break
        }
      }
      retrievalEvidence = evaluateRetrievalEvidence(
        query,
        [...observations.values()].map(observationToListing),
        retrievalPolicy,
        executedPasses
      )
      if (retrievalEvidence.evidenceSufficient && !(query.matchMode==='strict'&&lowLevelStopReason)) {
        stopReason = 'evidence_sufficient'
        break
      }
      if (lowLevelStopReason) {
        stopReason = lowLevelStopReason
        break
      }
      if (observations.size >= this.config.maxObservations) {
        stopReason = 'max_observations_reached'
        break
      }
    }
    lowLevelStopReason ??= rawCount === 0
      ? 'provider_zero_results'
      : observations.size === 0
        ? 'normalization_zero_results'
        : 'provider_exhausted'
    stopReason ??= lowLevelStopReason
    retrievalEvidence ??= evaluateRetrievalEvidence(
      query,
      [...observations.values()].map(observationToListing),
      retrievalPolicy,
      executedPasses
    )
    const reason = rawCount === 0
      ? 'provider_zero_results'
      : observations.size === 0
        ? 'normalization_zero_results'
        : undefined

    return {
      observations: [...observations.values()],
      diagnostics: {
        providerId: this.id,
        endpoint: this.config.endpoint,
        attempted: true,
        mappingStatus: 'mapped',
        reason,
        stopReason,
        lowLevelStopReason,
        retrievalLimitReached: stopReason === 'max_pages_reached' || stopReason === 'max_observations_reached' || stopReason === 'request_budget_reached',
        retrievalPolicy,
        retrievalEvidence,
        fieldAudit: fieldAudit.build([...observations.values()]),
        config: providerDiagnosticConfig(this.config),
        searchPasses: executedPasses,
        passDiagnostics,
        requestCount,
        pageCount,
        httpStatuses,
        cacheHitCount,
        rawCount,
        normalizedCount: observations.size,
        rejectedCount,
        duplicateRawCount,
        deduplicatedCount: observations.size,
        durationMs: Date.now() - startedAt,
        status: reason || rejectedCount > 0 || (query.matchMode==='strict'&&['max_pages_reached','max_observations_reached','request_budget_reached'].includes(stopReason)) ? 'partial' : 'success',
      },
    }
  }
}

function pageStopReason({
  cursor,
  page,
  maxPages,
  observationCount,
  maxObservations,
}: {
  cursor?: string
  page: number
  maxPages: number
  observationCount: number
  maxObservations: number
}): MarketRetrievalStopReason {
  if (observationCount >= maxObservations) return 'max_observations_reached'
  if (cursor && page + 1 >= maxPages) return 'max_pages_reached'
  return 'provider_exhausted'
}

function providerDiagnosticConfig(config: KufarProviderConfig) {
  return {
    candidateTarget: config.candidateTarget,
    maxPages: config.maxPages,
    pageSize: config.pageSize,
    maxObservations: config.maxObservations,
    requestTimeoutMs: config.requestTimeoutMs,
    maxRequests: config.maxRequests,
  }
}
