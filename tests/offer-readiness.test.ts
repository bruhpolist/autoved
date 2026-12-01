import assert from 'node:assert/strict'
import test from 'node:test'
import { createSellLeadSnapshot } from '../lib/domain/leads/snapshots'
import { buildLeadSummary } from '../lib/domain/leads/summary'
import { evaluateOfferReadiness } from '../lib/domain/offers/readiness'
import { buildOfferEconomicsBreakdown } from '../lib/domain/offers/economics'
import type { OfferPolicy } from '../lib/domain/offers/types'
import type { MarketValuation } from '../lib/domain/market/types'
import { formatLeadTelegram } from '../lib/server/leads/formatters/telegram'
import { validateLeadRequest } from '../lib/server/leads/validation'

const vehicle = {
  makeName: 'BMW',
  modelName: 'X3',
  vehicleYear: 2021,
  engineVariantId: 'engine',
  engineLabel: '2,0 л · Дизель · 190 л.с. · Полный · Автомат',
  fuelType: 'diesel',
  engineCapacityCc: 1995,
  powerHp: 190,
}

const condition = {
  mileageKm: 84000,
  mechanicalCondition: 'running_no_known_issues' as const,
  bodyCondition: 'minor_defects' as const,
  seriousAccidentHistory: 'no' as const,
  documentsStatus: 'ok' as const,
}

test('offer readiness routes complete direct sale to specialist review without automatic offer', () => {
  const readiness = evaluateOfferReadiness({
    vehicle,
    condition,
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })

  assert.equal(readiness.acquisitionPath, 'direct_buyout')
  assert.equal(readiness.vehicleIdentificationComplete, true)
  assert.equal(readiness.conditionInformationComplete, true)
  assert.equal(readiness.marketEvidenceStatus, 'available')
  assert.equal(readiness.commercialPolicyStatus, 'unavailable')
  assert.equal(readiness.automaticCalculationPermitted, false)
  assert.equal(readiness.status, 'commercial_policy_unavailable')
  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'inspection'))
})

test('offer readiness keeps trade-in as distinct acquisition path', () => {
  const readiness = evaluateOfferReadiness({
    vehicle,
    condition,
    sellerIntent: { type: 'trade_in', desiredVehicleText: 'Volvo XC60' },
    marketValuation: availableMarket,
  })

  assert.equal(readiness.acquisitionPath, 'trade_in')
  assert.equal(readiness.automaticCalculationPermitted, false)
})

test('offer readiness asks customer for missing engine only when not manually deferred', () => {
  const readiness = evaluateOfferReadiness({
    vehicle: { makeName: 'BMW', modelName: 'X5', vehicleYear: 2016 },
    condition,
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })

  assert.equal(readiness.customerRequirements.length, 0)
  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'engine_identification'))
})

test('offer readiness treats missing mileage as customer-resolvable', () => {
  const readiness = evaluateOfferReadiness({
    vehicle,
    condition: { ...condition, mileageKm: undefined },
    sellerIntent: { type: 'sell' },
  })

  assert.equal(readiness.status, 'needs_customer_information')
  assert.ok(readiness.customerRequirements.some((item) => item.code === 'mileage'))
})

test('condition issues create specialist requirements without monetary deductions', () => {
  const readiness = evaluateOfferReadiness({
    vehicle,
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'needs_repair',
      bodyCondition: 'damaged_or_needs_repair',
      seriousAccidentHistory: 'yes',
      documentsStatus: 'has_nuances',
    },
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })
  const serialized = JSON.stringify(readiness)

  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'repair_estimate'))
  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'body_repair_estimate'))
  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'accident_history'))
  assert.ok(readiness.specialistRequirements.some((item) => item.code === 'document_review'))
  assert.equal(serialized.includes('2000'), false)
  assert.equal(serialized.includes('deduction'), false)
})

test('market evidence states distinguish available insufficient and missing', () => {
  assert.equal(evaluateOfferReadiness({ vehicle, condition, sellerIntent: { type: 'sell' }, marketValuation: availableMarket }).marketEvidenceStatus, 'available')
  assert.equal(evaluateOfferReadiness({ vehicle, condition, sellerIntent: { type: 'sell' }, marketValuation: insufficientMarket }).marketEvidenceStatus, 'insufficient')
  assert.equal(evaluateOfferReadiness({ vehicle, condition, sellerIntent: { type: 'sell' } }).marketEvidenceStatus, 'missing')
})

test('offer economics distinguishes explicit zero from unknown and has no production policy defaults', () => {
  const policy: OfferPolicy = {
    policyVersion: 'synthetic-test-policy',
    currency: 'USD',
    approvedForAutomaticCalculation: true,
    requiredCosts: ['inspection', 'repairs'],
  }
  const breakdown = buildOfferEconomicsBreakdown(policy, {
    inspection: { amount: 0, currency: 'USD', verified: true },
  })

  assert.equal(breakdown.knownCosts.inspection, 0)
  assert.deepEqual(breakdown.missingCosts, ['repairs'])
  assert.equal(breakdown.calculationPermitted, false)
})

test('sell lead snapshot carries readiness but no automatic monetary offer', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle,
    condition,
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.valuation.offerReadiness?.automaticCalculationPermitted, false)
  assert.equal(serialized.includes('targetMargin'), false)
  assert.equal(serialized.includes('riskReserve'), false)
  assert.equal(serialized.includes('vehicle_acquisition_amount'), false)
  assert.equal(validateLeadRequest({ contact: { name: 'Иван', phone: '+375 29 000-00-00' }, snapshot }).ok, true)
})

test('customer sell summary stays curated while telegram includes readiness requirements', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle,
    condition: { ...condition, documentsStatus: 'needs_clarification' },
    sellerIntent: { type: 'trade_in', desiredVehicleText: 'BMW X5' },
    marketValuation: insufficientMarket,
  })
  const summary = buildLeadSummary(snapshot)
  const telegram = formatLeadTelegram({
    leadId: 'lead-test',
    receivedAt: '2026-10-01T00:00:00.000Z',
    source: 'sell_vehicle',
    leadIntent: 'sell',
    contact: { name: 'Иван', phone: '+375 29 000-00-00' },
    snapshot,
  })
  const serializedSummary = JSON.stringify(summary)

  assert.equal(serializedSummary.includes('policyVersion'), false)
  assert.equal(serializedSummary.includes('automaticCalculationPermitted'), false)
  assert.ok(summary.rows.some((row) => row.label === 'Предложение AutoVed'))
  assert.ok(telegram.includes('<b>📝 Для специалиста</b>'))
  assert.ok(telegram.includes('Проверить'))
  assert.equal(telegram.includes('targetMargin'), false)
})

test('offer readiness is isolated from market valuation and provider DTOs', () => {
  const marketBefore = JSON.stringify(availableMarket)
  const readiness = evaluateOfferReadiness({
    vehicle: { ...vehicle, powerHp: 999 },
    condition,
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })

  assert.equal(JSON.stringify(availableMarket), marketBefore)
  assert.equal(JSON.stringify(readiness).includes('kufar'), false)
  assert.equal(readiness.automaticCalculationPermitted, false)
})

const availableMarket: MarketValuation = {
  status: 'available',
  range: { low: 24000, high: 28000, currency: 'USD' },
  median: 26000,
  comparableCount: 8,
  confidence: 'low',
  evaluatedAt: '2026-10-01T00:00:00.000Z',
  freshness: 'fresh',
  diagnostics: {
    providers: ['fake'],
    fetchedAt: '2026-10-01T00:00:00.000Z',
    rawCount: 8,
    comparableCount: 8,
    outlierCount: 0,
    providerFailures: [],
    matchQuality: 'usable',
    rawComparableCount: 8,
    priceDispersion: 0.2,
    valuation: {
      candidateCount: 8,
      comparableCount: 8,
      matchLevels: { A: 0, B: 8, C: 0 },
      attributeCoverage: { generation: 0, fuel: 1, engineCapacity: 1, power: 0, drivetrain: 1, transmission: 1, mileage: 1 },
      priceDispersion: 0.2,
      mileageDistribution: { veryClose: 4, close: 4, acceptable: 0, far: 0, unknown: 0 },
      outlierCount: 0,
      confidenceReasons: ['synthetic low confidence'],
    },
  },
}

const insufficientMarket: MarketValuation = {
  status: 'insufficient_data',
  reason: 'Недостаточно сопоставимых объявлений',
  evaluatedAt: '2026-10-01T00:00:00.000Z',
  diagnostics: {
    providers: ['fake'],
    fetchedAt: '2026-10-01T00:00:00.000Z',
    rawCount: 2,
    comparableCount: 0,
    outlierCount: 0,
    providerFailures: [],
    freshness: 'fresh',
  },
}
