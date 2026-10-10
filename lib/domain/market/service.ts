import { summarizeFreshness, splitObservationsByFreshness, type MarketFreshnessConfig } from './freshness'
import { observationToListing } from './identity'
import type { MarketObservationRepository } from './observation-repository'
import { evaluateMarketValuationFromListings } from './valuation'
import type { MarketObservation, MarketValuation, VehicleMarketQuery } from './types'

export interface VehicleMarketEvaluationServiceOptions {
  now?: Date
  freshness?: MarketFreshnessConfig
  additionalObservations?: MarketObservation[]
  providerFailures?: Array<{ provider: string; reason: string }>
  persistenceFailures?: Array<{ provider: string; reason: string }>
}

export async function evaluateVehicleMarket(
  query: VehicleMarketQuery,
  repository: MarketObservationRepository,
  options: VehicleMarketEvaluationServiceOptions = {}
): Promise<MarketValuation> {
  const startedAt = Date.now()
  const requestId = `market_${startedAt.toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  const now = options.now ?? new Date()
  const storedObservations = await repository.search(query)
  const observations = dedupeObservations([...storedObservations, ...(options.additionalObservations ?? [])])
  const { freshOrAging, stale } = splitObservationsByFreshness(observations, now, options.freshness)

  if (!freshOrAging.length && stale.length) {
    const evaluatedAt = now.toISOString()
    console.info('market_valuation', {
      requestId,
      make: query.make,
      model: query.model,
      year: query.year,
      observationCount: observations.length,
      comparableCount: 0,
      status: 'insufficient_data',
      reason: 'stale_data',
      durationMs: Date.now() - startedAt,
    })
    return {
      status: 'insufficient_data',
      reason: 'Найдены только устаревшие рыночные наблюдения',
      evaluatedAt,
      diagnostics: {
        providers: [...new Set(stale.map((observation) => observation.source.providerId))],
        fetchedAt: evaluatedAt,
        rawCount: observations.length,
        comparableCount: 0,
        outlierCount: 0,
        providerFailures: options.providerFailures ?? [],
        persistenceFailures: options.persistenceFailures,
        freshness: 'stale',
      },
    }
  }

  const listings = freshOrAging.map(observationToListing)
  const freshness = summarizeFreshness(freshOrAging, now, options.freshness)
  const valuation = evaluateMarketValuationFromListings(query, listings, {
    providers: [...new Set(freshOrAging.map((observation) => observation.source.providerId))],
    fetchedAt: now.toISOString(),
    providerFailures: options.providerFailures ?? [],
  })
  valuation.diagnostics.persistenceFailures = options.persistenceFailures
  if (valuation.status === 'available') {
    valuation.freshness = freshness
    valuation.diagnostics.freshness = freshness
  } else {
    valuation.diagnostics.freshness = freshness
  }

  console.info('market_valuation', {
    requestId,
    make: query.make,
    model: query.model,
    year: query.year,
    observationCount: observations.length,
    comparableCount: valuation.diagnostics.comparableCount,
    status: valuation.status,
    durationMs: Date.now() - startedAt,
  })

  return valuation
}

export function dedupeObservations(observations: MarketObservation[]) {
  const byIdentity = new Map<string, MarketObservation>()
  observations.forEach((observation) => {
    const key = observationIdentityKey(observation)
    const existing = byIdentity.get(key)
    if (!existing || Date.parse(observation.lastObservedAt) >= Date.parse(existing.lastObservedAt)) {
      byIdentity.set(key, observation)
    }
  })
  return [...byIdentity.values()]
}

function observationIdentityKey(observation: MarketObservation) {
  const providerId = observation.source.providerId
  const externalId = observation.source.externalId
  if (externalId) return `${providerId}:external:${externalId}`
  return `${providerId}:id:${observation.id}`
}
