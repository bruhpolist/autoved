import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyMarketQuerySpecificity, evaluateRetrievalEvidence, buildMarketRetrievalPolicy } from '../lib/domain/market/retrieval-policy'
import type { MarketListing, VehicleMarketQuery } from '../lib/domain/market/types'

const broadQuery: VehicleMarketQuery = {
  make: 'BMW',
  model: 'X5',
  year: 2016,
  mileageKm: 150000,
}

const configuredQuery: VehicleMarketQuery = {
  ...broadQuery,
  engine: { fuelType: 'diesel', engineCapacityCc: 2993, powerHp: 381 },
  drivetrain: 'all',
  transmission: 'automatic',
}

test('query specificity distinguishes broad partially configured configured and highly configured targets', () => {
  assert.equal(classifyMarketQuerySpecificity(broadQuery), 'broad')
  assert.equal(classifyMarketQuerySpecificity({ ...broadQuery, engine: { fuelType: 'diesel' } }), 'partially_configured')
  assert.equal(classifyMarketQuerySpecificity(configuredQuery), 'configured')
  assert.equal(classifyMarketQuerySpecificity({ ...configuredQuery, generation: 'G05' }), 'highly_configured')
  assert.equal(classifyMarketQuerySpecificity({ ...configuredQuery, engine: { ...configuredQuery.engine, powerHp: 381 } }), 'configured')
})

test('configured strong evidence can be sufficient without moderate widening', () => {
  const policy = buildMarketRetrievalPolicy(configuredQuery, { maxPages: 2, maxObservations: 80 })
  const evidence = evaluateRetrievalEvidence(
    configuredQuery,
    Array.from({ length: 12 }, (_, index) => listing(`strong-${index}`, 30000 + index * 300, { retrievalPass: 'strong' })),
    policy,
    ['strong']
  )

  assert.equal(evidence.querySpecificity, 'configured')
  assert.equal(evidence.evidenceSufficient, true)
  assert.deepEqual(evidence.passProvenance, { strong: 12, moderate: 0, broad: 0 })
})

test('broad strong-only evidence requires moderate widening even with enough first-pass rows', () => {
  const policy = buildMarketRetrievalPolicy(broadQuery, { maxPages: 2, maxObservations: 80 })
  const evidence = evaluateRetrievalEvidence(
    broadQuery,
    Array.from({ length: 24 }, (_, index) => listing(`broad-${index}`, 25000 + index * 120, { retrievalPass: 'strong', year: 2015 + (index % 3) })),
    policy,
    ['strong']
  )

  assert.equal(evidence.querySpecificity, 'broad')
  assert.equal(evidence.evidenceSufficient, false)
  assert.ok(evidence.reasons.includes('broad_query_needs_moderate_widening'))
})

test('broad abundant strong evidence can stop without fetching an exhaustive market', () => {
  const policy = buildMarketRetrievalPolicy(broadQuery, { maxPages: 2, maxObservations: 80 })
  const evidence = evaluateRetrievalEvidence(
    broadQuery,
    Array.from({ length: 40 }, (_, index) => listing(`abundant-${index}`, 25000 + (index % 5) * 100, {
      retrievalPass: 'strong',
      year: 2015 + (index % 3),
    })),
    policy,
    ['strong']
  )

  assert.equal(evidence.evidenceSufficient, true)
  assert.ok(evidence.finalSampleSize >= 32)
  assert.equal(evidence.passProvenance.strong, 40)
})

test('broad evidence becomes sufficient after bounded moderate widening and year representation', () => {
  const policy = buildMarketRetrievalPolicy(broadQuery, { maxPages: 2, maxObservations: 80 })
  const evidence = evaluateRetrievalEvidence(
    broadQuery,
    Array.from({ length: 30 }, (_, index) => listing(`mixed-${index}`, 25000 + index * 120, {
      retrievalPass: index < 15 ? 'strong' : 'moderate',
      year: 2014 + (index % 5),
    })),
    policy,
    ['strong', 'moderate']
  )

  assert.equal(evidence.evidenceSufficient, true)
  assert.equal(evidence.passProvenance.strong, 15)
  assert.equal(evidence.passProvenance.moderate, 15)
})

test('missing provider power remains unknown and does not create power coverage', () => {
  const policy = buildMarketRetrievalPolicy(configuredQuery, { maxPages: 2, maxObservations: 80 })
  const evidence = evaluateRetrievalEvidence(
    configuredQuery,
    Array.from({ length: 12 }, (_, index) => listing(`power-${index}`, 30000 + index * 300, { powerHp: undefined })),
    policy,
    ['strong']
  )

  assert.equal(evidence.attributeCoverage.power, 0)
  assert.equal(evidence.evidenceSufficient, true)
})

function listing(id: string, price: number, overrides: Partial<MarketListing> = {}): MarketListing {
  return {
    id,
    provider: 'test',
    make: 'BMW',
    model: 'X5',
    year: overrides.year ?? 2016,
    price: { amount: price, currency: 'USD', normalizedUsd: price },
    mileageKm: 150000,
    fuelType: 'diesel',
    engineCapacityCc: 3000,
    powerHp: 381,
    drivetrain: 'all',
    transmission: 'automatic',
    observedAt: '2026-10-01T00:00:00.000Z',
    retrievalPass: overrides.retrievalPass,
    ...overrides,
  }
}
