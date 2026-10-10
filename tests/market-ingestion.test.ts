import assert from 'node:assert/strict'
import test from 'node:test'
import { configuredImportExchangeRates } from '../lib/domain/calculators/import'
import { defaultMarketFreshnessConfig } from '../lib/domain/market/freshness'
import { buildObservationIdentity } from '../lib/domain/market/identity'
import { parseMarketObservationImport } from '../lib/domain/market/ingestion'
import { InMemoryMarketObservationRepository } from '../lib/domain/market/observation-repository'
import { evaluateVehicleMarket } from '../lib/domain/market/service'
import { toCustomerSafeMarketValuation, validateVehicleMarketQuery } from '../lib/server/market/validation'

const importedAt = '2026-10-01T12:00:00.000Z'

test('valid normalized observation imports with stable identity', () => {
  const result = parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [listing('a', 26000)],
  }, configuredImportExchangeRates)

  assert.equal(result.ok, true)
  assert.equal(result.observations.length, 1)
  assert.equal(result.observations[0].id, 'partner:a')
  assert.equal(result.observations[0].firstObservedAt, importedAt)
  assert.equal(result.observations[0].lastObservedAt, importedAt)
})

test('ingestion rejects invalid year negative price and negative mileage', () => {
  const result = parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [
      listing('bad-year', 26000, { year: 3025 }),
      listing('bad-price', -1),
      listing('bad-mileage', 26000, { mileageKm: -10 }),
    ],
  }, configuredImportExchangeRates)

  assert.equal(result.ok, false)
  assert.equal(result.errors.length, 3)
})

test('fingerprint identity is deterministic without external id', () => {
  const first = buildObservationIdentity({ providerId: 'manual', make: 'BMW', model: 'X3', year: 2021, priceAmount: 26000, priceCurrency: 'USD', mileageKm: 84000 })
  const second = buildObservationIdentity({ providerId: 'manual', make: 'BMW', model: 'X3', year: 2021, priceAmount: 26000, priceCurrency: 'USD', mileageKm: 84000 })

  assert.equal(first, second)
  assert.equal(first.includes('fp:'), true)
})

test('repository upsert preserves firstObservedAt and updates price and lastObservedAt', async () => {
  const repository = new InMemoryMarketObservationRepository()
  const first = parseMarketObservationImport({
    providerId: 'partner',
    importedAt: '2026-10-01T08:00:00.000Z',
    listings: [listing('same', 26000, { observedAt: '2026-10-01T08:00:00.000Z' })],
  }, configuredImportExchangeRates).observations
  const second = parseMarketObservationImport({
    providerId: 'partner',
    importedAt: '2026-10-01T12:00:00.000Z',
    listings: [listing('same', 25000, { observedAt: '2026-10-01T12:00:00.000Z' })],
  }, configuredImportExchangeRates).observations

  assert.deepEqual(await repository.upsertMany(first), { inserted: 1, updated: 0, total: 1 })
  assert.deepEqual(await repository.upsertMany(second), { inserted: 0, updated: 1, total: 1 })
  const found = await repository.search(query())

  assert.equal(found.length, 1)
  assert.equal(found[0].price.originalAmount, 25000)
  assert.equal(found[0].firstObservedAt, '2026-10-01T08:00:00.000Z')
  assert.equal(found[0].lastObservedAt, '2026-10-01T12:00:00.000Z')
})

test('repository batch health records internal ingestion metadata', async () => {
  const repository = new InMemoryMarketObservationRepository()
  const observations = parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [listing('batch-a', 26000)],
  }, configuredImportExchangeRates).observations

  await repository.upsertMany(observations)
  await repository.recordIngestionBatch({
    id: 'batch-test',
    providerId: 'partner',
    startedAt: importedAt,
    completedAt: importedAt,
    receivedCount: 1,
    acceptedCount: 1,
    rejectedCount: 0,
    insertedCount: 1,
    updatedCount: 0,
    status: 'completed',
  })

  const health = await repository.getHealth(new Date(importedAt))
  assert.equal(health.storage, 'available')
  assert.equal(health.observationsAvailable, true)
  assert.equal(health.totalObservations, 1)
  assert.equal(health.freshObservations, 1)
  assert.equal(health.latestIngestionAt, importedAt)
  assert.deepEqual(health.providerCounts, [{ providerId: 'partner', count: 1 }])
})

test('partial import validates valid records and rejects invalid records deterministically', () => {
  const result = parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [
      listing('valid-a', 26000),
      listing('bad-year', 26000, { year: 3025 }),
      listing('valid-b', 27000),
    ],
  }, configuredImportExchangeRates)

  assert.equal(result.ok, false)
  assert.equal(result.observations.length, 2)
  assert.equal(result.errors.length, 1)
  assert.equal(result.diagnostics.acceptedCount, 2)
  assert.equal(result.diagnostics.rejectedCount, 1)
})

test('unknown currency without FX is stored but not normalized', () => {
  const result = parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [listing('rub', 2_500_000, { currency: 'RUB' })],
  }, configuredImportExchangeRates)

  assert.equal(result.observations.length, 1)
  assert.equal(result.observations[0].price.normalizedUsd, undefined)
  assert.equal(result.diagnostics.fxUnavailableCount, 1)
})

test('fresh observations produce valuation through repository service', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [
      listing('a', 24000),
      listing('b', 25000),
      listing('c', 26000),
      listing('d', 27000),
      listing('e', 28000),
    ],
  }, configuredImportExchangeRates).observations)

  const valuation = await evaluateVehicleMarket(query(), repository, { now: new Date(importedAt) })
  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') {
    assert.equal(valuation.freshness, 'fresh')
    assert.equal(valuation.comparableCount, 5)
  }
})

test('stale observations do not produce a false current valuation', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(parseMarketObservationImport({
    providerId: 'partner',
    importedAt: '2026-09-01T00:00:00.000Z',
    listings: [listing('a', 24000, { observedAt: '2026-09-01T00:00:00.000Z' })],
  }, configuredImportExchangeRates).observations)

  const valuation = await evaluateVehicleMarket(query(), repository, { now: new Date(importedAt), freshness: defaultMarketFreshnessConfig })
  assert.equal(valuation.status, 'insufficient_data')
  assert.equal(valuation.reason, 'Найдены только устаревшие рыночные наблюдения')
  assert.equal(valuation.diagnostics.freshness, 'stale')
})

test('mixed fresh and stale observations use fresh or aging only', async () => {
  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [
      listing('fresh-a', 24000),
      listing('fresh-b', 25000),
      listing('fresh-c', 26000),
      listing('fresh-d', 27000),
      listing('stale', 99000, { observedAt: '2026-09-01T00:00:00.000Z' }),
    ],
  }, configuredImportExchangeRates).observations)

  const valuation = await evaluateVehicleMarket(query(), repository, { now: new Date(importedAt) })
  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') assert.equal(valuation.diagnostics.rawCount, 4)
})

test('repository empty and FX unavailable return safe insufficient data', async () => {
  const empty = await evaluateVehicleMarket(query(), new InMemoryMarketObservationRepository(), { now: new Date(importedAt) })
  assert.equal(empty.status, 'insufficient_data')

  const repository = new InMemoryMarketObservationRepository()
  await repository.upsertMany(parseMarketObservationImport({
    providerId: 'partner',
    importedAt,
    listings: [
      listing('rub-a', 2_400_000, { currency: 'RUB' }),
      listing('rub-b', 2_500_000, { currency: 'RUB' }),
      listing('rub-c', 2_600_000, { currency: 'RUB' }),
      listing('rub-d', 2_700_000, { currency: 'RUB' }),
    ],
  }, configuredImportExchangeRates).observations)
  const fxUnavailable = await evaluateVehicleMarket(query(), repository, { now: new Date(importedAt) })
  assert.equal(fxUnavailable.status, 'insufficient_data')
})

test('public valuation query validation rejects unsafe payloads and returns customer-safe shape', () => {
  assert.equal(validateVehicleMarketQuery({ make: 'BMW', model: 'X3', year: 2021, url: 'https://example.com' }).ok, true)
  assert.equal(validateVehicleMarketQuery({ make: 'BMW', model: 'X3', year: 3025 }).ok, false)

  const safe = toCustomerSafeMarketValuation({
    status: 'available',
    range: { low: 24000, high: 27000, currency: 'USD' },
    median: 25500,
    comparableCount: 5,
    confidence: 'medium',
    evaluatedAt: importedAt,
    freshness: 'fresh',
    diagnostics: {
      providers: ['partner'],
      fetchedAt: importedAt,
      rawCount: 5,
      comparableCount: 5,
      outlierCount: 0,
      providerFailures: [],
      freshness: 'fresh',
      matchQuality: 'usable',
      rawComparableCount: 5,
      priceDispersion: 0.1,
      valuation: {
        candidateCount: 5,
        comparableCount: 5,
        matchLevels: { A: 0, B: 5, C: 0 },
        attributeCoverage: {
          generation: 0,
          fuel: 1,
          engineCapacity: 1,
          power: 0,
          drivetrain: 1,
          transmission: 1,
          mileage: 1,
        },
        priceDispersion: 0.1,
        mileageDistribution: {
          veryClose: 1,
          close: 2,
          acceptable: 2,
          far: 0,
          unknown: 0,
        },
        outlierCount: 0,
        confidenceReasons: ['Есть сопоставимые предложения'],
      },
    },
  })
  const serialized = JSON.stringify(safe)

  assert.equal(serialized.includes('providers'), false)
  assert.equal(serialized.includes('rawCount'), false)
  assert.equal(serialized.includes('sourceUrl'), false)
})

function query() {
  return {
    make: 'BMW',
    model: 'X3',
    generation: 'G01',
    year: 2021,
    engine: { fuelType: 'diesel', engineCapacityCc: 1995, powerHp: 190 },
    drivetrain: 'all',
    transmission: 'automatic',
    mileageKm: 84000,
  }
}

function listing(externalId: string, price: number, overrides: Record<string, unknown> = {}) {
  return {
    externalId,
    make: 'BMW',
    model: 'X3',
    generation: 'G01',
    year: 2021,
    price,
    currency: 'USD',
    mileageKm: 84000,
    fuelType: 'diesel',
    engineCapacityCc: 1995,
    powerHp: 190,
    drivetrain: 'all',
    transmission: 'automatic',
    observedAt: importedAt,
    ...overrides,
  }
}
