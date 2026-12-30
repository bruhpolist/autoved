import 'server-only'

import { evaluateVehicleMarket } from '@/lib/domain/market/service'
import { selectComparableListings, summarizeComparableSelection } from '@/lib/domain/market/comparables'
import { observationToListing } from '@/lib/domain/market/identity'
import type { MarketObservationRepository } from '@/lib/domain/market/observation-repository'
import type { MarketObservation, VehicleMarketQuery } from '@/lib/domain/market/types'
import { getMarketObservationRepository } from './repository'
import { getEnabledMarketSearchProviders } from './providers/registry'
import type { MarketProviderDiagnostics, MarketSearchProvider } from './providers/types'

export interface MarketValuationOrchestrationDiagnostics {
  providers: MarketProviderDiagnostics[]
  persistenceFailures: Array<{ provider: string; reason: string }>
}

export async function evaluateVehicleMarketForRequest(
  query: VehicleMarketQuery,
  options: {
    repository?: MarketObservationRepository
    providers?: MarketSearchProvider[]
    now?: Date
  } = {}
) {
  const startedAt = Date.now()
  const repository = options.repository ?? getMarketObservationRepository()
  const providers = options.providers ?? getEnabledMarketSearchProviders()
  const storedBefore = await repository.search(query).catch(() => [] as MarketObservation[])
  logMarketRuntime('market_valuation_runtime_start', {
    make: query.make,
    model: query.model,
    year: query.year,
    storedObservationCount: storedBefore.length,
    enabledProviders: providers.map((provider) => provider.id),
  })
  const providerResults = await searchLiveProviders(query, providers)
  const persistenceFailures: Array<{ provider: string; reason: string }> = []

  if (providerResults.observations.length) {
    try {
      await repository.upsertMany(providerResults.observations)
    } catch {
      persistenceFailures.push({ provider: 'market_repository', reason: 'persistence_failed' })
    }
  }

  const valuation = await evaluateVehicleMarket(query, repository, {
    now: options.now,
    additionalObservations: providerResults.observations,
    providerFailures: providerResults.providerFailures,
    persistenceFailures: persistenceFailures.length ? persistenceFailures : undefined,
  })
  const storedAfter = await repository.search(query).catch(() => [] as MarketObservation[])
  const comparableSelection = selectComparableListings(query, storedAfter.map(observationToListing))
  logMarketRuntime('market_valuation_runtime_complete', {
    make: query.make,
    model: query.model,
    year: query.year,
    queryGeneration: query.generation,
    queryFuelType: query.engine?.fuelType,
    queryEngineCapacityCc: query.engine?.engineCapacityCc,
    queryPowerHp: query.engine?.powerHp,
    queryDrivetrain: query.drivetrain,
    queryTransmission: query.transmission,
    queryMileageKm: query.mileageKm,
    storedObservationCount: storedBefore.length,
    enabledProviders: providers.map((provider) => provider.id),
    providerDiagnostics: providerResults.diagnostics,
    liveObservationCount: providerResults.observations.length,
    deduplicatedObservationCount: storedAfter.length,
    comparableSelection: summarizeComparableSelection(comparableSelection),
    comparableCount: valuation.diagnostics.comparableCount,
    valuationStatus: valuation.status,
    valuationReason: valuation.status === 'insufficient_data' ? valuation.reason : undefined,
    durationMs: Date.now() - startedAt,
  })

  return {
    valuation,
    diagnostics: {
      providers: providerResults.diagnostics,
      persistenceFailures,
    } satisfies MarketValuationOrchestrationDiagnostics,
  }
}

async function searchLiveProviders(query: VehicleMarketQuery, providers: MarketSearchProvider[]) {
  const observations: MarketObservation[] = []
  const diagnostics: MarketProviderDiagnostics[] = []
  const providerFailures: Array<{ provider: string; reason: string }> = []

  await Promise.all(providers.map(async (provider) => {
    const startedAt = Date.now()
    try {
      const result = await provider.search(query)
      observations.push(...result.observations)
      diagnostics.push(result.diagnostics)
    } catch (error) {
      const reason = providerFailureReason(error)
      providerFailures.push({ provider: provider.id, reason })
      diagnostics.push({
        providerId: provider.id,
        attempted: true,
        reason,
        requestCount: 1,
        rawCount: 0,
        normalizedCount: 0,
        rejectedCount: 0,
        durationMs: Date.now() - startedAt,
        status: 'failed',
      })
    }
  }))

  return { observations, diagnostics, providerFailures }
}

function logMarketRuntime(event: string, payload: Record<string, unknown>) {
  if (process.env.NODE_ENV !== 'development') return
  console.info(event, JSON.stringify(payload))
}

function providerFailureReason(error: unknown): import('./providers/types').MarketProviderDiagnosticReason {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('aborted') || message.includes('AbortError')) return 'provider_timeout'
  if (message.includes('avby_access_denied')) return 'provider_access_denied'
  if (message.includes('avby_rate_limited')) return 'provider_rate_limited'
  if (message.includes('avby_timeout')) return 'provider_timeout'
  if (message.includes('kufar_timeout')) return 'provider_timeout'
  if (message.includes('avby_parse_error')) return 'provider_parse_error'
  if (message.includes('avby_mapping_unavailable')) return 'mapping_unavailable'
  if (message.includes('kufar_http_') || message.includes('avby_http_error')) return 'provider_http_error'
  if (message.includes('kufar_malformed_response')) return 'provider_parse_error'
  if (message.includes('kufar_malformed_catalog')) return 'provider_parse_error'
  return 'provider_search_failed'
}
