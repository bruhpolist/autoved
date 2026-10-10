import assert from 'node:assert/strict'
import test from 'node:test'
import { createSellLeadSnapshot } from '../lib/domain/leads/snapshots'
import { buildLeadSummary } from '../lib/domain/leads/summary'
import { selectComparableListings } from '../lib/domain/market/comparables'
import { buildVehicleMarketQuery } from '../lib/domain/market/query'
import { calculateMadDiagnostics, calculateMarketStatistics, removePriceOutliers } from '../lib/domain/market/statistics'
import { evaluateMarketValuation, evaluateMarketValuationFromListings } from '../lib/domain/market/valuation'
import type { MarketListing, VehicleMarketProvider, VehicleMarketQuery } from '../lib/domain/market/types'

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

test('market query is built from structured seller vehicle fields', () => {
  const built = buildVehicleMarketQuery({
    makeId: 'bmw',
    makeName: 'BMW',
    modelId: 'x3',
    modelName: 'X3',
    vehicleYear: 2021,
    generationName: 'G01 · 2017–2024',
    fuelType: 'diesel',
    engineCapacityCc: 1995,
    powerHp: 190,
    drivetrain: 'all',
    transmission: 'automatic',
  }, { mileageKm: 84000 })

  assert.deepEqual(built, query)
})

test('market query normalizes real BMW X5 seller taxonomy values at the domain boundary', () => {
  const built = buildVehicleMarketQuery({
    makeId: 'bmw',
    makeName: 'BMW',
    modelId: 'x5',
    modelName: 'X5',
    vehicleYear: 2016,
    generationName: 'X5 (2014) · 2014–2018',
    fuelType: 'Gasoline',
    engineCapacityCc: 2979,
    powerHp: 306,
    drivetrain: 'All Wheel Drive',
    transmission: 'Eight-speed automatic with Steptronic',
  }, { mileageKm: 160000 })

  assert.deepEqual(built, {
    make: 'BMW',
    model: 'X5',
    generation: undefined,
    year: 2016,
    engine: { fuelType: 'gasoline', engineCapacityCc: 2979, powerHp: 306 },
    drivetrain: 'all',
    transmission: 'automatic',
    mileageKm: 160000,
  })
})

test('market query normalizes Toyota RAV4 taxonomy values without brand-specific rules', () => {
  const built = buildVehicleMarketQuery({
    makeId: 'toyota',
    makeName: 'Toyota',
    modelId: 'rav4',
    modelName: 'RAV4',
    vehicleYear: 2020,
    generationName: 'RAV4 5 Doors (2018) · 2018–2026',
    fuelType: 'Hybrid Gasoline',
    engineCapacityCc: 2487,
    powerHp: 222,
    drivetrain: 'All Wheel Drive',
    transmission: 'CVT',
  }, { mileageKm: 100000 })

  assert.deepEqual(built, {
    make: 'Toyota',
    model: 'RAV4',
    generation: undefined,
    year: 2020,
    engine: { fuelType: 'gasoline hybrid', engineCapacityCc: 2487, powerHp: 222 },
    drivetrain: 'all',
    transmission: 'cvt',
    mileageKm: 100000,
  })
})

test('market query keeps reliable generation codes but drops display labels without identity', () => {
  assert.equal(buildVehicleMarketQuery({
    makeName: 'BMW',
    modelName: 'X3',
    vehicleYear: 2021,
    generationName: 'G01 · 2017–2024',
  })?.generation, 'G01')
  assert.equal(buildVehicleMarketQuery({
    makeName: 'BMW',
    modelName: 'X5',
    vehicleYear: 2016,
    generationName: 'X5 (2014) · 2014–2018',
  })?.generation, undefined)
})

test('market query normalizes make and model diacritics for provider-domain matching', () => {
  assert.equal(buildVehicleMarketQuery({
    makeName: 'Škoda',
    modelName: 'Octavia',
    vehicleYear: 2020,
  })?.make, 'Skoda')
})

test('comparable selection accepts exact generation matches and nearby years', () => {
  const result = selectComparableListings(query, [
    listing('exact', 26000, { year: 2021, mileageKm: 82000 }),
    listing('near-year', 25200, { year: 2020, mileageKm: 90000 }),
    listing('near-year-2', 27100, { year: 2022, mileageKm: 76000 }),
  ])

  assert.equal(result.comparableListings.length, 3)
  assert.equal(result.comparableListings[0].level, 'A')
  assert.ok(result.comparableListings.some((match) => match.listing.id === 'near-year'))
})

test('known different generations are rejected instead of mixed', () => {
  const result = selectComparableListings(query, [
    listing('wrong-generation', 22000, { generation: 'F25', year: 2021 }),
  ])

  assert.equal(result.comparableListings.length, 0)
  assert.equal(result.rejectedListings[0].reasons.includes('Другое поколение'), true)
})

test('known target generation with unknown listing generation remains usable but not exact', () => {
  const result = selectComparableListings(query, [
    listing('unknown-generation', 26000, { generation: undefined, year: 2021 }),
  ])

  assert.equal(result.comparableListings.length, 1)
  assert.equal(result.comparableListings[0].level, 'B')
  assert.equal(result.comparableListings[0].diagnostics.sameGeneration, 'unknown')
})

test('unknown target and unknown listing generation remain broad comparable candidates', () => {
  const broad: VehicleMarketQuery = {
    make: 'BMW',
    model: 'X5',
    year: 2020,
    mileageKm: 100000,
  }
  const result = selectComparableListings(broad, [
    listing('x5-unknown', 52000, {
      make: 'BMW',
      model: 'X5',
      generation: undefined,
      year: 2020,
      fuelType: 'diesel',
      engineCapacityCc: 3000,
      powerHp: undefined,
    }),
  ])

  assert.equal(result.comparableListings.length, 1)
  assert.equal(result.comparableListings[0].diagnostics.sameGeneration, 'unknown')
})

test('real BMW X5 seller query remains comparable to provider 3.0L automatic AWD listings', () => {
  const bmwX5 = buildVehicleMarketQuery({
    makeName: 'BMW',
    modelName: 'X5',
    vehicleYear: 2016,
    generationName: 'X5 (2014) · 2014–2018',
    fuelType: 'Gasoline',
    engineCapacityCc: 2979,
    powerHp: 306,
    drivetrain: 'All Wheel Drive',
    transmission: 'Eight-speed automatic with Steptronic',
  }, { mileageKm: 160000 })
  assert.ok(bmwX5)

  const result = selectComparableListings(bmwX5, [
    {
      ...listing('x5-3l', 30000, {
        make: 'BMW',
        model: 'X5',
        generation: undefined,
        year: 2016,
        mileageKm: 150000,
        fuelType: 'gasoline',
        engineCapacityCc: 3000,
        powerHp: undefined,
        drivetrain: 'all',
        transmission: 'automatic',
      }),
    },
  ])

  assert.equal(result.comparableListings.length, 1)
  assert.equal(result.comparableListings[0].level, 'B')
  assert.equal(result.comparableListings[0].diagnostics.engineMatched, 'match')
  assert.equal(result.comparableListings[0].diagnostics.drivetrainMatch, 'match')
  assert.equal(result.comparableListings[0].diagnostics.transmissionMatch, 'match')
})

test('diesel gasoline hybrid and EV powertrains remain distinct', () => {
  const result = selectComparableListings(query, [
    listing('gasoline', 25000, { fuelType: 'gasoline' }),
    listing('hybrid', 25000, { fuelType: 'hybrid gasoline' }),
    listing('electric', 25000, { fuelType: 'electric' }),
    listing('diesel', 26000, { fuelType: 'diesel' }),
  ])

  assert.deepEqual(result.comparableListings.map((match) => match.listing.id), ['diesel'])
  assert.equal(result.rejectedListings.length, 3)
})

test('gasoline hybrid is not treated as plain gasoline or diesel hybrid', () => {
  const hybridQuery: VehicleMarketQuery = {
    ...query,
    engine: { fuelType: 'gasoline hybrid', engineCapacityCc: 2500 },
  }
  const result = selectComparableListings(hybridQuery, [
    listing('gasoline', 25000, { fuelType: 'gasoline', engineCapacityCc: 2500 }),
    listing('diesel-hybrid', 26000, { fuelType: 'diesel hybrid', engineCapacityCc: 2500 }),
    listing('gasoline-hybrid', 27000, { fuelType: 'hybrid gasoline', engineCapacityCc: 2500 }),
  ])

  assert.deepEqual(result.comparableListings.map((match) => match.listing.id), ['gasoline-hybrid'])
})

test('engine capacity tolerance accepts provider 3.0L for 2993cc but rejects 2.0 vs 3.0', () => {
  const diesel3 = { ...query, engine: { fuelType: 'diesel', engineCapacityCc: 2993 } }
  const result = selectComparableListings(diesel3, [
    listing('provider-3l', 30000, { engineCapacityCc: 3000 }),
    listing('two-liter', 25000, { engineCapacityCc: 2000 }),
  ])

  assert.deepEqual(result.comparableListings.map((match) => match.listing.id), ['provider-3l'])
  assert.equal(result.rejectedListings.find((entry) => entry.listing.id === 'two-liter')?.reasons[0], 'Недостаточно похожая конфигурация')
})

test('missing engine facts are tracked as unknown rather than known matches', () => {
  const result = selectComparableListings(query, [
    listing('known', 26000),
    listing('unknown-engine', 25000, { engineCapacityCc: undefined, powerHp: undefined }),
  ])
  const unknown = result.comparableListings.find((match) => match.listing.id === 'unknown-engine')
  const known = result.comparableListings.find((match) => match.listing.id === 'known')

  assert.equal(known?.diagnostics.engineMatched, 'match')
  assert.equal(unknown?.diagnostics.engineMatched, 'unknown')
  assert.ok((known?.score ?? 0) < (unknown?.score ?? 0))
})

test('transmission differences affect comparable quality without model-specific price rules', () => {
  const result = selectComparableListings(query, [
    listing('automatic', 26000, { transmission: 'automatic' }),
    listing('manual', 25000, { transmission: 'manual' }),
  ])

  const automatic = result.comparableListings.find((match) => match.listing.id === 'automatic')
  const manual = result.comparableListings.find((match) => match.listing.id === 'manual')
  assert.equal(automatic?.diagnostics.transmissionMatch, 'match')
  assert.equal(manual?.diagnostics.transmissionMatch, 'mismatch')
  assert.equal(automatic?.level, 'A')
  assert.equal(manual?.level, 'B')
})

test('mileage distance affects comparable relevance diagnostics without price correction', () => {
  const result = selectComparableListings(query, [
    listing('close-mileage', 26000, { mileageKm: 85000 }),
    listing('far-mileage', 26000, { mileageKm: 180000 }),
  ])

  const close = result.comparableListings.find((match) => match.listing.id === 'close-mileage')
  const far = result.comparableListings.find((match) => match.listing.id === 'far-mileage')
  assert.ok(close)
  assert.ok(far)
  assert.ok((close?.score ?? 0) < (far?.score ?? 0))
  assert.equal(close?.diagnostics.mileageRelevance, 'very_close')
  assert.equal(far?.diagnostics.mileageRelevance, 'far')
  assert.equal('priceAdjustment' in (far?.diagnostics ?? {}), false)
})

test('outlier removal uses IQR and retains diagnostics', () => {
  const result = removePriceOutliers([
    listing('a', 24000),
    listing('b', 24500),
    listing('c', 25000),
    listing('d', 25200),
    listing('e', 26000),
    listing('outlier', 99000),
  ])

  assert.equal(result.method, 'iqr')
  assert.equal(result.included.length, 5)
  assert.equal(result.excluded[0].listing.id, 'outlier')
  assert.equal(result.excluded[0].reason, 'Ценовой выброс по IQR')
})

test('market statistics calculate median and quartiles from normalized USD', () => {
  const stats = calculateMarketStatistics([
    listing('a', 24000),
    listing('b', 25000),
    listing('c', 26000),
    listing('d', 27000),
    listing('e', 28000),
  ])

  assert.equal(stats?.sampleSize, 5)
  assert.equal(stats?.medianPrice, 26000)
  assert.equal(stats?.lowerQuartile, 25000)
  assert.equal(stats?.upperQuartile, 27000)
})

test('MAD diagnostics are available without replacing current IQR range semantics', () => {
  const diagnostics = calculateMadDiagnostics([
    listing('a', 24000),
    listing('b', 25000),
    listing('c', 26000),
    listing('d', 27000),
    listing('e', 90000),
  ])

  assert.equal(diagnostics?.medianPrice, 26000)
  assert.ok((diagnostics?.medianAbsoluteDeviation ?? 0) > 0)
  assert.ok((diagnostics?.outsideThreeSigmaCount ?? 0) >= 1)
})

test('small sample is insufficient or low confidence, not a precise claim', () => {
  const valuation = evaluateMarketValuationFromListings(query, [
    listing('a', 25000),
    listing('b', 26000),
  ], { providers: ['fake'], fetchedAt: '2026-10-01T00:00:00.000Z', providerFailures: [] })

  assert.equal(valuation.status, 'insufficient_data')
})

test('mixed currencies are not silently combined without FX normalization', () => {
  const valuation = evaluateMarketValuationFromListings(query, [
    listing('a', 25000),
    listing('b', 26000),
    listing('c', 27000),
    listing('d', 28000),
    { ...listing('byn', 90000), price: { amount: 90000, currency: 'BYN' } },
  ], { providers: ['fake'], fetchedAt: '2026-10-01T00:00:00.000Z', providerFailures: [] })

  assert.equal(valuation.status, 'insufficient_data')
  assert.equal(valuation.reason, 'Есть объявления в разных валютах без нормализации в USD')
})

test('available market valuation is an asking-price estimate with deterministic confidence', () => {
  const valuation = evaluateMarketValuationFromListings(query, [
    listing('a', 24000),
    listing('b', 24500),
    listing('c', 25000),
    listing('d', 25500),
    listing('e', 26000),
    listing('f', 26500),
    listing('g', 27000),
    listing('h', 27500),
  ], { providers: ['fake'], fetchedAt: '2026-10-01T00:00:00.000Z', providerFailures: [] })

  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') {
    assert.equal(valuation.range.currency, 'USD')
    assert.equal(valuation.comparableCount, 8)
    assert.equal(valuation.confidence, 'high')
    assert.equal(valuation.diagnostics.rawCount, 8)
    assert.equal(valuation.diagnostics.outlierCount, 0)
    assert.equal(valuation.diagnostics.valuation.matchLevels.A, 8)
  }
})

test('customer comparableCount follows final statistical sample after outlier filtering', () => {
  const valuation = evaluateMarketValuationFromListings(query, [
    listing('a', 24000),
    listing('b', 24500),
    listing('c', 25000),
    listing('d', 25500),
    listing('e', 26000),
    listing('outlier', 99000),
  ])

  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') {
    assert.equal(valuation.diagnostics.rawComparableCount, 6)
    assert.equal(valuation.diagnostics.outlierCount, 1)
    assert.equal(valuation.comparableCount, 5)
    assert.equal(valuation.diagnostics.comparableCount, 5)
  }
})

test('many weak or incomplete comparables do not create high confidence', () => {
  const valuation = evaluateMarketValuationFromListings(query, [
    listing('a', 24000, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('b', 24500, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('c', 25000, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('d', 25500, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('e', 26000, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('f', 26500, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('g', 27000, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
    listing('h', 27500, { engineCapacityCc: undefined, powerHp: undefined, drivetrain: undefined, transmission: undefined }),
  ], { providers: ['fake'], fetchedAt: '2026-10-01T00:00:00.000Z', providerFailures: [] })

  assert.equal(valuation.status, 'available')
  if (valuation.status === 'available') {
    assert.equal(valuation.confidence, 'low')
    assert.ok(valuation.diagnostics.valuation.confidenceReasons.some((reason) => reason.includes('сильных')))
  }
})

test('no provider and provider failure return safe fallback without fake valuation', async () => {
  const noProvider = await evaluateMarketValuation(query)
  assert.equal(noProvider.status, 'insufficient_data')
  assert.equal(noProvider.reason, 'Нет подключённого провайдера рыночных объявлений')

  const failingProvider: VehicleMarketProvider = {
    id: 'failing',
    async search() {
      throw new Error('network_down')
    },
  }
  const failed = await evaluateMarketValuation(query, [failingProvider])
  assert.equal(failed.status, 'insufficient_data')
  assert.equal(failed.reason, 'Провайдеры рыночных объявлений недоступны')
  assert.equal(failed.diagnostics.providerFailures[0].provider, 'failing')
})

test('fake provider is usable only through provider boundary in tests', async () => {
  const fakeProvider: VehicleMarketProvider = {
    id: 'fake',
    async search() {
      return [listing('a', 25000), listing('b', 26000), listing('c', 27000), listing('d', 28000)]
    },
  }
  const valuation = await evaluateMarketValuation(query, [fakeProvider])
  assert.equal(valuation.status, 'available')
})

test('sell lead snapshot serializes concise market valuation context only', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeName: 'BMW',
      modelName: 'X3',
      vehicleYear: 2021,
      generationName: 'G01 · 2017–2024',
      fuelType: 'diesel',
      engineCapacityCc: 1995,
      powerHp: 190,
    },
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'minor_defects',
    },
    sellerIntent: { type: 'sell' },
  })
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.valuation.market?.status, 'insufficient_data')
  assert.equal(serialized.includes('providerRaw'), false)
  assert.equal(serialized.includes('listings'), false)
})

test('customer summary does not leak provider/internal market fields', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: { makeName: 'BMW', modelName: 'X3', vehicleYear: 2021 },
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'minor_defects',
    },
    sellerIntent: { type: 'sell' },
  })
  const summary = buildLeadSummary(snapshot)
  const serialized = JSON.stringify(summary)

  assert.equal(serialized.includes('providers'), false)
  assert.equal(serialized.includes('rawCount'), false)
  assert.equal(serialized.includes('providerFailures'), false)
})

function listing(id: string, price: number, overrides: Partial<MarketListing> = {}): MarketListing {
  return {
    id,
    provider: 'fake',
    make: 'BMW',
    model: 'X3',
    generation: 'G01',
    year: 2021,
    price: { amount: price, currency: 'USD', normalizedUsd: price },
    mileageKm: 84000,
    fuelType: 'diesel',
    engineCapacityCc: 1995,
    powerHp: 190,
    drivetrain: 'all',
    transmission: 'automatic',
    location: 'Минск',
    sellerType: 'dealer',
    observedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  }
}
