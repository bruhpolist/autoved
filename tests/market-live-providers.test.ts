import assert from 'node:assert/strict'
import test from 'node:test'
import { parseMarketObservationImport } from '../lib/domain/market/ingestion'
import { InMemoryMarketObservationRepository } from '../lib/domain/market/observation-repository'
import type { MarketObservation, VehicleMarketQuery } from '../lib/domain/market/types'
import { dedupeObservations, evaluateVehicleMarket } from '../lib/domain/market/service'
import { evaluateVehicleMarketForRequest } from '../lib/server/market/valuation-orchestrator'
import type { MarketSearchProvider } from '../lib/server/market/providers/types'

const now = '2026-10-01T12:00:00.000Z'
const query: VehicleMarketQuery = {
  make: 'BMW',
  model: 'X3',
  generation: 'G01',
  year: 2021,
  engine: { fuelType: 'diesel', engineCapacityCc: 1995, powerHp: 190 },
  drivetrain: 'all',
  transmission: 'automatic',
  mileageKm: 84000,
}

test('live provider result normalizes into MarketObservation and upserts into repository', async () => {
  const repository = new InMemoryMarketObservationRepository()
  const provider = providerWith('live-partner', liveObservations(['a', 'b', 'c', 'd']))

  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(query, {
    repository,
    providers: [provider],
    now: new Date(now),
  })
  const stored = await repository.search(query)

  assert.equal(valuation.status, 'available')
  assert.equal(stored.length, 4)
  assert.equal(diagnostics.providers[0].providerId, 'live-partner')
  assert.equal(diagnostics.providers[0].rawCount, 4)
  assert.equal(diagnostics.providers[0].normalizedCount, 4)
})

test('stored and live same external id are counted once', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(liveObservations(['a', 'b', 'c', 'd'], { importedAt: '2026-10-01T08:00:00.000Z' }))
  const liveDuplicate = liveObservations(['a'], { importedAt: now, priceOffset: 500 })

  const valuation = await evaluateVehicleMarket(query, repository, {
    now: new Date(now),
    additionalObservations: liveDuplicate,
  })

  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') {
    assert.equal(valuation.diagnostics.rawCount, 4)
  }
  assert.equal(dedupeObservations([...(await repository.search(query)), ...liveDuplicate]).length, 4)
})

test('live search success and persistence failure are represented separately', async () => {
  const repository = new PersistenceFailingRepository()
  const provider = providerWith('live-partner', liveObservations(['a', 'b', 'c', 'd']))

  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(query, {
    repository,
    providers: [provider],
    now: new Date(now),
  })

  assert.equal(valuation.status, 'available')
  assert.equal(diagnostics.providers[0].status, 'success')
  assert.deepEqual(diagnostics.persistenceFailures, [{ provider: 'market_repository', reason: 'persistence_failed' }])
  assert.deepEqual(valuation.diagnostics.persistenceFailures, [{ provider: 'market_repository', reason: 'persistence_failed' }])
})

test('provider failure does not invalidate stored observations', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(liveObservations(['a', 'b', 'c', 'd']))
  const failingProvider: MarketSearchProvider = {
    id: 'failing-live',
    async search() {
      throw new Error('network')
    },
  }

  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(query, {
    repository,
    providers: [failingProvider],
    now: new Date(now),
  })

  assert.equal(valuation.status, 'available')
  assert.equal(diagnostics.providers[0].status, 'failed')
  assert.deepEqual(valuation.diagnostics.providerFailures, [{ provider: 'failing-live', reason: 'provider_search_failed' }])
})

test('provider zero results preserve diagnostic reason through orchestrator', async () => {
  const repository = new InMemoryMarketObservationRepository()
  const zeroProvider: MarketSearchProvider = {
    id: 'zero-live',
    async search() {
      return {
        observations: [],
        diagnostics: {
          providerId: 'zero-live',
          attempted: true,
          mappingStatus: 'mapped',
          reason: 'provider_zero_results',
          requestCount: 1,
          pageCount: 1,
          rawCount: 0,
          normalizedCount: 0,
          rejectedCount: 0,
          durationMs: 1,
          status: 'partial',
        },
      }
    },
  }

  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(query, {
    repository,
    providers: [zeroProvider],
    now: new Date(now),
  })

  assert.equal(valuation.status, 'insufficient_data')
  assert.equal(diagnostics.providers[0].reason, 'provider_zero_results')
  assert.equal(diagnostics.providers[0].attempted, true)
})

test('zero enabled live providers preserves stored-only behavior', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(liveObservations(['a', 'b', 'c', 'd']))

  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(query, {
    repository,
    providers: [],
    now: new Date(now),
  })

  assert.equal(valuation.status, 'available')
  assert.deepEqual(diagnostics.providers, [])
})

test('price change uses existing price history while unchanged price does not duplicate', async () => {
  const repository = new InMemoryMarketObservationRepository()
  const yesterday = liveObservations(['price'], { importedAt: '2026-09-30T12:00:00.000Z', basePrice: 80000, currency: 'BYN' })
  const unchangedToday = liveObservations(['price'], { importedAt: now, basePrice: 80000, currency: 'BYN' })
  const changedToday = liveObservations(['price'], { importedAt: '2026-10-01T13:00:00.000Z', basePrice: 78000, currency: 'BYN' })

  await repository.upsertMany(yesterday)
  await repository.upsertMany(unchangedToday)
  await repository.upsertMany(changedToday)

  assert.equal(repository.getPriceHistoryForTest(yesterday[0].id).length, 2)
})

function providerWith(id: string, observations: MarketObservation[]): MarketSearchProvider {
  return {
    id,
    async search() {
      return {
        observations,
        diagnostics: {
          providerId: id,
          requestCount: 1,
          rawCount: observations.length,
          normalizedCount: observations.length,
          rejectedCount: 0,
          durationMs: 1,
          status: 'success',
        },
      }
    },
  }
}

function liveObservations(externalIds: string[], options: {
  importedAt?: string
  priceOffset?: number
  basePrice?: number
  currency?: string
} = {}) {
  const importedAt = options.importedAt ?? now
  const parsed = parseMarketObservationImport({
    providerId: 'live-partner',
    importedAt,
    listings: externalIds.map((externalId, index) => ({
      externalId,
      make: 'BMW',
      model: 'X3',
      generation: 'G01',
      year: 2021,
      price: (options.basePrice ?? 25000 + index * 1000) + (options.priceOffset ?? 0),
      currency: options.currency ?? 'USD',
      mileageKm: 84000 + index * 1000,
      fuelType: 'diesel',
      engineCapacityCc: 1995,
      powerHp: 190,
      drivetrain: 'all',
      transmission: 'automatic',
      sourceUrl: `https://authorized.example/listings/${externalId}`,
      observedAt: importedAt,
    })),
  })
  assert.equal(parsed.errors.length, 0)
  return parsed.observations
}

class PersistenceFailingRepository extends InMemoryMarketObservationRepository {
  async upsertMany(_observations: MarketObservation[]): Promise<{ inserted: number; updated: number; total: number }> {
    void _observations
    throw new Error('db_down')
  }
}
