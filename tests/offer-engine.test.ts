import assert from 'node:assert/strict'
import test from 'node:test'
import { runPreliminaryBuyoutSimulation } from '../lib/domain/offers/economics'
import { createOfferMoney, moneyToMajor, parseMoneyMinor } from '../lib/domain/offers/money'
import { buildOfferSimulationPresetInput } from '../lib/domain/offers/presets'
import { getOfferPolicyById, isPolicyAllowedForApprovedOffer, isPolicyAllowedForSimulation } from '../lib/domain/offers/policy'
import type { OfferMarketReference, OfferSimulationInput } from '../lib/domain/offers/types'
import type { MarketValuation } from '../lib/domain/market/types'
import { createSellLeadSnapshot } from '../lib/domain/leads/snapshots'
import { formatLeadTelegram } from '../lib/server/leads/formatters/telegram'

test('money uses integer minor units and validates invalid input', () => {
  assert.equal(parseMoneyMinor('123.45'), 12345)
  assert.equal(parseMoneyMinor(0), 0)
  assert.equal(moneyToMajor(createOfferMoney('1000')), 1000)
  assert.throws(() => parseMoneyMinor('-1'), /Negative/)
  assert.throws(() => parseMoneyMinor('1.234'), /Invalid/)
  assert.throws(() => parseMoneyMinor(Number.POSITIVE_INFINITY), /Invalid/)
  assert.throws(() => parseMoneyMinor('999999999999999'), /range/)
})

test('complete scenario is deterministic and separates resale proceeds from buyout budget', () => {
  const input = presetInput('clean_vehicle', availableMarketReference)
  const first = runPreliminaryBuyoutSimulation(input, fixedNow)
  const second = runPreliminaryBuyoutSimulation(input, fixedNow)
  const base = first.scenarios.find((scenario) => scenario.scenario === 'base')

  assert.deepEqual(first, second)
  assert.equal(first.mode, 'simulation')
  assert.equal(first.policy.status, 'experimental')
  assert.equal(first.policy.approvedForAutomaticCalculation, false)
  assert.equal(base?.status, 'calculable_with_warnings')
  assert.ok(base?.resaleAssumption?.proceeds)
  assert.notEqual(base?.maximumAcquisitionBudget?.amountMinor, base?.resaleAssumption?.proceeds?.amountMinor)
})

test('explicit zero repair and zero risk reserve remain known inputs', () => {
  const input = presetInput('clean_vehicle', availableMarketReference)
  input.costs = input.costs.map((cost) => cost.category === 'repairs' ? { ...cost, money: createOfferMoney('0'), verified: true } : cost)
  input.riskReserve = { money: createOfferMoney('0'), verified: true, dimensions: { market: 'explicit zero' } }
  const result = runPreliminaryBuyoutSimulation(input, fixedNow)
  const base = result.scenarios.find((scenario) => scenario.scenario === 'base')

  assert.equal(base?.missingInputs.includes('base: repairs'), false)
  assert.equal(base?.missingInputs.includes('base: risk reserve'), false)
})

test('missing repair estimate is not treated as zero', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('repairs_needed_missing_estimate', availableMarketReference), fixedNow)
  const base = result.scenarios.find((scenario) => scenario.scenario === 'base')

  assert.equal(base?.status, 'invalid')
  assert.ok(base?.missingInputs.includes('base: repairs'))
  assert.ok(base?.missingInputs.includes('base: risk reserve'))
})

test('missing market valuation requires explicit manual resale assumption', () => {
  const input = presetInput('clean_vehicle', { status: 'missing' })
  input.resaleAssumptions = []
  const result = runPreliminaryBuyoutSimulation(input, fixedNow)

  assert.equal(result.scenarioStatus, 'manual_resale_required')
  assert.ok(result.missingInputs.some((item) => item.includes('expected resale proceeds')))
})

test('currency mismatch is invalid', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('currency_mismatch', availableMarketReference), fixedNow)

  assert.equal(result.scenarioStatus, 'invalid')
  assert.ok(result.scenarios.some((scenario) => scenario.reasons.includes('Currency mismatch')))
})

test('costs exceeding resale proceeds are non-viable and not clamped to zero', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('costs_exceed_resale', availableMarketReference), fixedNow)
  const base = result.scenarios.find((scenario) => scenario.scenario === 'base')

  assert.equal(result.scenarioStatus, 'non_viable')
  assert.equal(base?.status, 'non_viable')
  assert.ok((base?.maximumAcquisitionBudget?.amountMinor ?? 1) < 0)
})

test('conservative base optimistic scenario ordering is explicit', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('clean_vehicle', availableMarketReference), fixedNow)
  const budgets = result.scenarios.map((scenario) => scenario.maximumAcquisitionBudget?.amountMinor ?? 0)

  assert.deepEqual(result.scenarios.map((scenario) => scenario.scenario), ['conservative', 'base', 'optimistic'])
  assert.ok(budgets[0] < budgets[1])
  assert.ok(budgets[1] < budgets[2])
})

test('policy is experimental-only for simulation and cannot approve offers', () => {
  const policy = getOfferPolicyById('autoved-experimental-direct-buyout-v1')

  assert.equal(isPolicyAllowedForSimulation(policy), true)
  assert.equal(isPolicyAllowedForApprovedOffer(policy), false)
  assert.equal(policy?.approvedForAutomaticCalculation, false)
})

test('condition gates block specialist-only scenarios without hidden deductions', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('documentation_uncertainty', availableMarketReference), fixedNow)
  const serialized = JSON.stringify(result)

  assert.equal(result.scenarioStatus, 'blocked_specialist_verification')
  assert.ok(serialized.includes('Document status requires specialist verification'))
  assert.equal(serialized.includes('minus 15'), false)
})

test('low confidence market is calculable with warnings', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('low_confidence_market', availableMarketReference), fixedNow)

  assert.equal(result.scenarioStatus, 'calculable_with_warnings')
  assert.ok(result.warnings.some((warning) => warning.includes('low')))
})

test('trade-in is represented but requires its own commercial policy', () => {
  const result = runPreliminaryBuyoutSimulation(presetInput('trade_in_boundary', availableMarketReference), fixedNow)

  assert.equal(result.acquisitionPath, 'trade_in')
  assert.equal(result.scenarioStatus, 'blocked_specialist_verification')
})

test('sell lead and telegram do not expose experimental simulation amounts', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: inputVehicle,
    condition: inputCondition,
    sellerIntent: { type: 'sell' },
    marketValuation: availableMarket,
  })
  const telegram = formatLeadTelegram({
    leadId: 'lead-test',
    receivedAt: fixedNow.toISOString(),
    source: 'sell_vehicle',
    leadIntent: 'sell',
    contact: { name: 'Иван', phone: '+375 29 000-00-00' },
    snapshot,
  })
  const serialized = JSON.stringify(snapshot)

  assert.equal(serialized.includes('PreliminaryBuyoutSimulation'), false)
  assert.equal(serialized.includes('maximumAcquisitionBudget'), false)
  assert.equal(telegram.includes('Maximum acquisition'), false)
})

function presetInput(presetId: Parameters<typeof buildOfferSimulationPresetInput>[0]['presetId'], marketReference: OfferMarketReference): OfferSimulationInput {
  return buildOfferSimulationPresetInput({
    presetId,
    marketReference,
    vehicle: inputVehicle,
    mileageKm: inputCondition.mileageKm,
  })
}

const fixedNow = new Date('2026-10-08T00:00:00.000Z')

const inputVehicle = {
  makeName: 'BMW',
  modelName: 'X5',
  vehicleYear: 2020,
  generationId: 'bmw-x5-x5-2018',
  engineVariantId: 'bmw-x5-x5-2018-xdrive-30d-8at-7-seats-awd-265-hp',
  engineLabel: 'xDrive 30d 8AT AWD',
}

const inputCondition = {
  mileageKm: 120000,
  mechanicalCondition: 'running_no_known_issues' as const,
  bodyCondition: 'no_visible_damage' as const,
  seriousAccidentHistory: 'no' as const,
  documentsStatus: 'ok' as const,
}

const availableMarketReference: OfferMarketReference = {
  status: 'available',
  median: createOfferMoney('50000'),
  range: { low: createOfferMoney('45000'), high: createOfferMoney('55000') },
  confidence: 'low',
  freshness: 'fresh',
  comparableCount: 24,
  querySpecificity: 'broad',
}

const availableMarket: MarketValuation = {
  status: 'available',
  range: { low: 45000, high: 55000, currency: 'USD' },
  median: 50000,
  comparableCount: 24,
  confidence: 'low',
  evaluatedAt: fixedNow.toISOString(),
  freshness: 'fresh',
  diagnostics: {
    providers: ['fake'],
    fetchedAt: fixedNow.toISOString(),
    rawCount: 24,
    comparableCount: 24,
    outlierCount: 0,
    providerFailures: [],
    querySpecificity: 'broad',
    matchQuality: 'usable',
    rawComparableCount: 24,
    priceDispersion: 0.2,
    valuation: {
      candidateCount: 24,
      comparableCount: 24,
      matchLevels: { A: 0, B: 24, C: 0 },
      attributeCoverage: { generation: 0, fuel: 1, engineCapacity: 1, power: 0, drivetrain: 1, transmission: 1, mileage: 1 },
      priceDispersion: 0.2,
      mileageDistribution: { veryClose: 8, close: 8, acceptable: 8, far: 0, unknown: 0 },
      outlierCount: 0,
      confidenceReasons: ['synthetic'],
    },
  },
}
