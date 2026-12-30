import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  calculateConsumerImportPlan,
  calculateImportPlan,
  buildImportCalculationTrace,
  deriveImportConsumerIntent,
  litersToCubicCentimeters,
  normalizeImportInput,
  type ConsumerImportInput,
  type ImportCalculationInput,
} from '../lib/domain/calculators/import'
import { createImportLeadSnapshot, type ImportLeadSnapshot } from '../lib/domain/calculators/import-lead'
import { deriveActiveImportScenario } from '../lib/domain/calculators/import-scenario'
import { buildLeadSummary } from '../lib/domain/leads/summary'
import { formatLeadTelegram } from '../lib/server/leads/formatters/telegram'
import { formatImportLead } from '../lib/server/leads/importLead'
import { validateLeadRequest } from '../lib/server/leads/validation'
import { validateImportLeadRequest } from '../lib/server/leads/validateImportLead'

const rates = {
  eurToUsd: { rate: 1.1, effectiveAt: '2026-09-28', source: 'manual' as const },
  usdToByn: { rate: 3.25, effectiveAt: '2026-09-28', source: 'manual' as const },
}

const basePersonal: ImportCalculationInput = {
  mode: 'vehiclePrice',
  vehiclePrice: 20000,
  releaseDate: '2022-01-01',
  engineCapacity: 1984,
  fuelType: 'gasoline',
  propulsionType: 'ice',
  sourceMarket: 'europe',
  destinationMarket: 'belarus',
  dealStructure: 'personal',
  exchangeRates: rates,
  calculationDate: '2026-09-28',
}

test('personal Europe to Belarus calculates >3 <=5 years engine bracket', () => {
  const result = calculateImportPlan(basePersonal)
  assert.equal(result.confidence, 'verifiedEstimate')
  assert.equal(result.regulatoryBreakdown?.ageBand, 'gt3lte5')
  assert.equal(result.regulatoryBreakdown?.customsDutyEUR, 5356.8)
  assert.equal(result.regulatoryBreakdown?.recyclingFeeBYN, 1282.02)
})

test('personal <=3 years value bracket uses greater of percent and cc minimum', () => {
  const result = calculateImportPlan({
    ...basePersonal,
    vehiclePrice: 9000,
    releaseDate: '2024-01-01',
    engineCapacity: 998,
  })
  assert.equal(result.confidence, 'verifiedEstimate')
  assert.equal(result.regulatoryBreakdown?.ageBand, 'lte3')
  assert.equal(result.regulatoryBreakdown?.customsDutyEUR, 4418.18)
})

test('personal >5 years engine bracket boundary', () => {
  const result = calculateImportPlan({
    ...basePersonal,
    releaseDate: '2019-01-01',
    engineCapacity: 2301,
  })
  assert.equal(result.regulatoryBreakdown?.ageBand, 'gt5')
  assert.equal(result.regulatoryBreakdown?.customsDutyEUR, 11505)
})

test('missing engine capacity requires clarification', () => {
  const result = calculateImportPlan({ ...basePersonal, engineCapacity: undefined })
  assert.equal(result.confidence, 'partialEstimate')
  assert.ok(result.missingInputs.includes('engineCapacity'))
})

test('boundary model year without release date requires clarification', () => {
  const result = calculateImportPlan({ ...basePersonal, releaseDate: undefined, vehicleYear: 2021 })
  assert.ok(result.missingInputs.includes('releaseDate'))
})

test('pure EV and hybrid require clarification for personal customs', () => {
  const ev = calculateImportPlan({ ...basePersonal, propulsionType: 'electric', fuelType: undefined })
  const hybrid = calculateImportPlan({ ...basePersonal, propulsionType: 'hybrid', fuelType: 'hybrid' })
  assert.ok(ev.missingInputs.includes('evTariffReliefEligibility'))
  assert.ok(hybrid.missingInputs.includes('tnvedClassification'))
})

test('Russia to Belarus union goods do not charge third-country customs', () => {
  const result = calculateImportPlan({
    ...basePersonal,
    sourceMarket: 'russia',
    eaeuStatus: 'union_goods',
  })
  assert.equal(result.customs.status, 'notApplicable')
  assert.equal(result.confidence, 'verifiedEstimate')
})

test('Russia to Belarus unknown status requires clarification', () => {
  const result = calculateImportPlan({
    ...basePersonal,
    sourceMarket: 'russia',
    eaeuStatus: 'unknown',
  })
  assert.ok(result.missingInputs.includes('eaeuStatus'))
})

test('business Europe to Belarus does not invent duty or VAT', () => {
  const result = calculateImportPlan({
    ...basePersonal,
    dealStructure: 'business',
  })
  assert.ok(result.missingInputs.includes('tnvedClassification'))
  assert.equal(result.businessComponents?.importDuty.status, 'requiresClarification')
  assert.equal(result.businessComponents?.importVAT.status, 'requiresClarification')
  assert.equal(result.businessComponents?.recyclingFee.status, 'calculated')
})

test('reverse solver stays under budget and is monotonic', () => {
  const low = calculateImportPlan({ ...basePersonal, mode: 'totalBudget', totalBudget: 25000, vehiclePrice: undefined })
  const high = calculateImportPlan({ ...basePersonal, mode: 'totalBudget', totalBudget: 30000, vehiclePrice: undefined })
  assert.equal(low.confidence, 'verifiedEstimate')
  assert.equal(high.confidence, 'verifiedEstimate')
  assert.ok((low.estimatedTotal ?? 0) <= 25000)
  assert.ok((high.estimatedTotal ?? 0) <= 30000)
  assert.ok((high.searchBudget ?? 0) >= (low.searchBudget ?? 0))
  assert.ok((low.riskReserve.amount ?? 0) > 0)
  assert.equal(low.riskReserve.customerVisible, false)
})

test('consumer yearFrom remains a search preference in total-budget mode', () => {
  const input: ConsumerImportInput = {
    mode: 'totalBudget',
    totalBudget: 26000,
    sourceMarket: 'europe',
    yearFrom: 2021,
    engineType: 'gasoline',
    engineVolumeLiters: 2,
    vehiclePreference: { bodyType: 'crossover', drivetrain: 'front' },
  }
  const normalized = normalizeImportInput(input)
  assert.equal(normalized.vehicleYear, undefined)
  assert.equal(normalized.vehiclePreference?.yearFrom, 2021)
  assert.equal(normalized.releaseDate, undefined)
  assert.equal(normalized.dealStructure, 'undetermined')
})

test('consumer adapter converts liters to cubic centimeters without floating-point drift', () => {
  assert.equal(litersToCubicCentimeters(1), 1000)
  assert.equal(litersToCubicCentimeters(1.5), 1500)
  assert.equal(litersToCubicCentimeters(1.6), 1600)
  assert.equal(litersToCubicCentimeters(2), 2000)
  assert.equal(litersToCubicCentimeters(2.5), 2500)
  assert.equal(litersToCubicCentimeters(3), 3000)
})

test('EV consumer input does not request or pass displacement', () => {
  const normalized = normalizeImportInput({
    mode: 'vehiclePrice',
    vehiclePrice: 33000,
    sourceMarket: 'europe',
    vehicleYear: 2024,
    engineType: 'electric',
    engineVolumeLiters: 2,
  })
  assert.equal(normalized.propulsionType, 'electric')
  assert.equal(normalized.engineCapacity, undefined)
})

test('known vehicle 2024 uses year only without requiring a date', () => {
  const normalized = normalizeImportInput({
    mode: 'vehiclePrice',
    vehiclePrice: 33000,
    sourceMarket: 'europe',
    vehicleYear: 2024,
    engineType: 'gasoline',
    engineVolumeLiters: 2,
  })
  assert.equal(normalized.vehicleYear, 2024)
  assert.equal(normalized.releaseDate, undefined)
})

test('boundary vehicle year is specialist clarification without consumer date input', () => {
  const result = calculateConsumerImportPlan({
    mode: 'vehiclePrice',
    vehiclePrice: 33000,
    sourceMarket: 'europe',
    vehicleYear: 2021,
    engineType: 'gasoline',
    engineVolumeLiters: 2,
  })
  assert.ok(result.customs.reason?.includes('Возрастную категорию'))
  assert.ok(result.missingInputs.includes('releaseDate'))
})

test('consumer form does not expose regulatory or currency mechanics', () => {
  const source = readFileSync('app/(public)/import/page.tsx', 'utf8')
  assert.equal(source.includes('Дата выпуска'), false)
  assert.equal(source.includes('Структура расчёта'), false)
  assert.equal(source.includes('Статус ЕАЭС'), false)
  assert.equal(source.includes('Силовая установка'), false)
  assert.equal(source.includes('Курс EUR'), false)
  assert.equal(source.includes('Курс USD'), false)
  assert.equal(source.includes('TN ВЭД'), false)
  assert.equal(source.includes('ТН ВЭД'), false)
  assert.equal(source.includes('type=\"date\"'), false)
  assert.equal(source.includes('Марка / модель'), false)
  assert.ok(source.includes('label=\"Марка\"'))
  assert.ok(source.includes('label=\"Модель\"'))
})

test('planning estimates produce useful safe search ranges', () => {
  const scenarios: ConsumerImportInput[] = [
    { mode: 'totalBudget', totalBudget: 20000, sourceMarket: 'europe', yearFrom: 2021, engineType: 'gasoline', engineVolumeLiters: 1.6 },
    { mode: 'totalBudget', totalBudget: 25000, sourceMarket: 'europe', yearFrom: 2021, engineType: 'gasoline', engineVolumeLiters: 2 },
    { mode: 'totalBudget', totalBudget: 30000, sourceMarket: 'europe', yearFrom: 2021, engineType: 'diesel', engineVolumeLiters: 2 },
    { mode: 'totalBudget', totalBudget: 40000, sourceMarket: 'europe', yearFrom: 2022, engineType: 'gasoline', engineVolumeLiters: 2 },
    { mode: 'totalBudget', totalBudget: 33500, sourceMarket: 'any', yearFrom: 2021, engineType: 'gasoline', engineVolumeLiters: 1.6 },
  ]

  for (const scenario of scenarios) {
    const result = calculateConsumerImportPlan(scenario)
    const planning = result.planningEstimate
    assert.ok(planning, `missing planning estimate for ${scenario.totalBudget}`)
    assert.ok(planning.safeSearchMin > 0)
    assert.ok(planning.safeSearchMax > planning.safeSearchMin)
    assert.ok(planning.safeSearchMax < (scenario.totalBudget as number))
    assert.ok(planning.estimatedAllInMax <= (scenario.totalBudget as number))
    assert.ok(Number.isFinite(planning.safeSearchMin))
    assert.ok(Number.isFinite(planning.safeSearchMax))
  }
})

test('planning search range is monotonic as total budget increases', () => {
  const budgets = [20000, 25000, 30000, 40000]
  const ranges = budgets.map((totalBudget) => calculateConsumerImportPlan({
    mode: 'totalBudget',
    totalBudget,
    sourceMarket: 'europe',
    yearFrom: 2021,
    engineType: 'gasoline',
    engineVolumeLiters: 2,
  }).planningEstimate)

  for (let i = 1; i < ranges.length; i += 1) {
    assert.ok((ranges[i]?.safeSearchMin ?? 0) >= (ranges[i - 1]?.safeSearchMin ?? 0))
    assert.ok((ranges[i]?.safeSearchMax ?? 0) >= (ranges[i - 1]?.safeSearchMax ?? 0))
  }
})

test('consumer import intent is derived from mode and vehicle flow', () => {
  assert.equal(deriveImportConsumerIntent('totalBudget', 'helpChoose'), 'budget_discovery')
  assert.equal(deriveImportConsumerIntent('totalBudget', 'knownModel'), 'budget_specific_vehicle')
  assert.equal(deriveImportConsumerIntent('vehiclePrice', 'knownModel'), 'known_price_specific_vehicle')
  assert.equal(deriveImportConsumerIntent('vehiclePrice', 'helpChoose'), 'known_price_discovery')
})

test('active scenario selector isolates inactive known vehicle and discovery drafts', () => {
  const knownVehicleDraft = {
    makeId: 'bmw',
    makeName: 'BMW',
    modelId: 'bmw-x5',
    modelName: 'X5',
    vehicleYear: 2026,
    engineVariantId: 'bmw-x5-2026-30d',
    engineLabel: '3,0 л · MHEV дизель · 286 л.с. · Полный',
    fuelType: 'Mild Hybrid Diesel',
    engineType: 'hybrid' as const,
    engineCapacityCc: 2993,
    powerHp: 286,
    drivetrain: 'all' as const,
    transmission: '8-speed automatic',
  }
  const discoveryDraft = {
    bodyType: 'crossover',
    yearFrom: 2016,
    engineType: 'gasoline' as const,
    engineVolumeLiters: 2,
    drivetrain: 'all' as const,
  }

  const discovery = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
    sourceMarket: 'europe',
    knownVehicleDraft,
    discoveryDraft,
  })
  assert.equal(discovery.intent, 'budget_discovery')
  assert.equal(discovery.vehicleIdentity, undefined)
  assert.equal(discovery.input.vehiclePreference?.makeName, undefined)
  assert.equal(discovery.input.vehiclePreference?.modelName, undefined)
  assert.equal(discovery.input.vehiclePreference?.vehicleYear, undefined)
  assert.equal(discovery.input.vehiclePreference?.engineVariantId, undefined)
  assert.equal(discovery.input.vehicleYear, undefined)
  assert.equal(discovery.input.engineCapacityCc, undefined)
  assert.equal(discovery.input.engineVolumeLiters, 2)
  assert.equal(discovery.input.vehiclePrice, undefined)
  assert.equal(discovery.input.totalBudget, 58500)

  const restoredKnown = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft,
    discoveryDraft,
  })
  assert.equal(restoredKnown.intent, 'budget_specific_vehicle')
  assert.equal(restoredKnown.vehicleIdentity, 'BMW X5 · 2026')
  assert.equal(restoredKnown.input.vehiclePreference?.engineVariantId, 'bmw-x5-2026-30d')
  assert.equal(restoredKnown.input.engineCapacityCc, 2993)
})

test('active scenario selector isolates total budget and known price drafts', () => {
  const base = {
    sourceMarket: 'any' as const,
    knownVehicleDraft: {
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2026,
      engineType: 'diesel' as const,
      engineCapacityCc: 2993,
    },
    discoveryDraft: {
      bodyType: 'crossover',
      yearFrom: 2016,
      engineType: 'gasoline' as const,
      engineVolumeLiters: 2,
      drivetrain: 'all' as const,
    },
  }
  const totalBudget = deriveActiveImportScenario({
    ...base,
    mode: 'totalBudget',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
  })
  assert.equal(totalBudget.input.totalBudget, 58500)
  assert.equal(totalBudget.input.vehiclePrice, undefined)

  const knownPrice = deriveActiveImportScenario({
    ...base,
    mode: 'vehiclePrice',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
  })
  assert.equal(knownPrice.input.totalBudget, undefined)
  assert.equal(knownPrice.input.vehiclePrice, 27000)
  assert.equal(knownPrice.intent, 'known_price_specific_vehicle')

  const knownPriceDiscovery = deriveActiveImportScenario({
    ...base,
    mode: 'vehiclePrice',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
  })
  assert.equal(knownPriceDiscovery.intent, 'known_price_discovery')
  assert.equal(knownPriceDiscovery.vehicleIdentity, undefined)
  assert.equal(knownPriceDiscovery.input.vehiclePreference?.makeName, undefined)
  assert.equal(knownPriceDiscovery.input.vehiclePreference?.engineVariantId, undefined)
  assert.equal(knownPriceDiscovery.input.vehiclePrice, 27000)
  assert.equal(knownPriceDiscovery.input.totalBudget, undefined)
})

test('budget-specific BMW X5 planning uses selected year and engine facts', () => {
  const input: ConsumerImportInput = {
    intent: 'budget_specific_vehicle',
    mode: 'totalBudget',
    totalBudget: 30000,
    sourceMarket: 'europe',
    vehicleYear: 2016,
    engineType: 'gasoline',
    engineCapacityCc: 2979,
    vehiclePreference: {
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2016,
      engineCapacityCc: 2979,
      powerHp: 306,
      drivetrain: 'all',
    },
  }
  const normalized = normalizeImportInput(input)
  assert.equal(normalized.vehicleYear, 2016)
  assert.equal(normalized.vehiclePreference?.yearFrom, undefined)
  assert.equal(normalized.engineCapacity, 2979)

  const result = calculateConsumerImportPlan(input)
  const trace = buildImportCalculationTrace('budget_specific_vehicle', input, result)
  assert.ok(result.planningEstimate)
  assert.equal(trace.normalizedVehicleFacts.vehicleYear, 2016)
  assert.equal(trace.normalizedVehicleFacts.engineCapacity, 2979)
  assert.equal(new Set(trace.customsCalculationBasis?.map((item) => item.ageBand)).size, 1)
  assert.equal(trace.customsCalculationBasis?.[0]?.ageBand, 'gt5')
  assert.ok((result.planningEstimate?.estimatedAllInMax ?? Infinity) <= 30000)
})

test('concrete BMW X5 price calculation reaches verified regulatory engine for Europe', () => {
  const input: ConsumerImportInput = {
    intent: 'known_price_specific_vehicle',
    mode: 'vehiclePrice',
    vehiclePrice: 20000,
    sourceMarket: 'europe',
    vehicleYear: 2016,
    engineType: 'gasoline',
    engineCapacityCc: 2979,
    vehiclePreference: {
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2016,
      engineCapacityCc: 2979,
      powerHp: 306,
      drivetrain: 'all',
    },
  }
  const result = calculateConsumerImportPlan(input)
  const trace = buildImportCalculationTrace('known_price_specific_vehicle', input, result)
  console.log('BMW X5 concrete components', {
    estimatedTotal: result.estimatedTotal,
    customsUSD: result.regulatoryBreakdown?.customsDutyUSD,
    recyclingUSD: result.regulatoryBreakdown?.recyclingFeeUSD,
    ageBand: result.regulatoryBreakdown?.ageBand,
  })
  assert.equal(result.confidence, 'verifiedEstimate')
  assert.equal(result.regulatoryBreakdown?.ageBand, 'gt5')
  assert.ok((result.regulatoryBreakdown?.customsDutyUSD ?? 0) > 0)
  assert.ok((result.estimatedTotal ?? 0) > 20000)
  assert.equal(trace.marketFeasibility, 'unknown')
})

test('known-price specific vehicle with unknown market remains partial', () => {
  const result = calculateConsumerImportPlan({
    intent: 'known_price_specific_vehicle',
    mode: 'vehiclePrice',
    vehiclePrice: 20000,
    sourceMarket: 'any',
    vehicleYear: 2016,
    engineType: 'gasoline',
    engineCapacityCc: 2979,
  })
  assert.notEqual(result.confidence, 'verifiedEstimate')
  assert.ok(result.missingInputs.includes('sourceMarket'))
})

test('import lead snapshot captures known vehicle scenario at CTA click', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))

  assert.equal(snapshot.intent, 'budget_specific_vehicle')
  assert.equal(snapshot.mode, 'totalBudget')
  assert.equal(snapshot.title, 'BMW X5 · 2026')
  assert.equal(snapshot.money.totalBudgetUsd, 58500)
  assert.equal(snapshot.money.vehiclePriceUsd, undefined)
  assert.equal(snapshot.vehicle?.make, 'BMW')
  assert.equal(snapshot.vehicle?.model, 'X5')
  assert.equal(snapshot.vehicle?.engineCapacityCc, 2993)
  assert.equal(snapshot.discovery, undefined)
  assert.equal(snapshot.calculation.status, 'planning')
  assert.ok(snapshot.calculation.searchRange)
})

test('import lead snapshot for discovery excludes inactive known vehicle data', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.intent, 'budget_discovery')
  assert.equal(snapshot.title, 'Подбор автомобиля')
  assert.equal(snapshot.vehicle, undefined)
  assert.equal(snapshot.discovery?.bodyType, 'crossover')
  assert.equal(snapshot.discovery?.yearFrom, 2022)
  assert.equal(snapshot.discovery?.engineCapacityCc, 2000)
  assert.equal(serialized.includes('BMW'), false)
  assert.equal(serialized.includes('X5'), false)
})

test('import lead snapshot is immutable relative to later calculator changes', () => {
  const first = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const firstSnapshot = createImportLeadSnapshot(first, calculateConsumerImportPlan(first.input))

  const second = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 40000,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: { ...discoveryCrossoverDraft(), yearFrom: 2024 },
  })
  const secondSnapshot = createImportLeadSnapshot(second, calculateConsumerImportPlan(second.input))

  assert.equal(firstSnapshot.money.totalBudgetUsd, 30000)
  assert.equal(firstSnapshot.discovery?.yearFrom, 2022)
  assert.equal(secondSnapshot.money.totalBudgetUsd, 40000)
  assert.equal(secondSnapshot.discovery?.yearFrom, 2024)
})

test('import lead snapshot isolates known-price money mode and partial calculation', () => {
  const active = deriveActiveImportScenario({
    mode: 'vehiclePrice',
    totalBudgetDraft: 58500,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'any',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))

  assert.equal(snapshot.intent, 'known_price_specific_vehicle')
  assert.equal(snapshot.money.totalBudgetUsd, undefined)
  assert.equal(snapshot.money.vehiclePriceUsd, 27000)
  assert.equal(snapshot.calculation.status, 'specialist_required')
  assert.equal(snapshot.calculation.headlineLabel, 'Известная часть расходов')
  assert.equal(snapshot.calculation.headlineRange, undefined)
  assert.ok(snapshot.calculation.unresolvedItems.length > 0)
})

test('import lead snapshot preserves reported BMW X5 hybrid manual configuration end to end', () => {
  const active = deriveActiveImportScenario({
    mode: 'vehiclePrice',
    totalBudgetDraft: 30000,
    knownPriceDraft: 35000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'any',
    knownVehicleDraft: {
      makeId: 'bmw',
      makeName: 'BMW',
      modelId: 'bmw-x5',
      modelName: 'X5',
      vehicleYear: 2020,
      engineType: 'hybrid',
      engineVolumeLiters: 3,
      drivetrain: '',
      manualVehicleConfiguration: true,
      comment: 'Проверить комплектацию <M Sport>',
    },
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const summary = buildLeadSummary(snapshot)
  const validated = validateLeadRequest({
    contact: { name: 'Николай', phone: '+375 33 123-45-67' },
    snapshot,
  })
  const telegram = formatLeadTelegram({
    leadId: 'lead-import-test',
    receivedAt: '2026-10-09T11:27:00.000Z',
    source: 'import_calculator',
    leadIntent: 'import',
    contact: { name: 'Николай', phone: '+375 33 123-45-67' },
    snapshot,
  })

  assert.equal(snapshot.vehicle?.make, 'BMW')
  assert.equal(snapshot.vehicle?.model, 'X5')
  assert.equal(snapshot.vehicle?.year, 2020)
  assert.equal(snapshot.vehicle?.engineType, 'hybrid')
  assert.equal(snapshot.vehicle?.engineVolumeLiters, 3)
  assert.equal(snapshot.vehicle?.engineCapacityCc, 3000)
  assert.equal(snapshot.vehicle?.drivetrainPreference, 'any')
  assert.equal(snapshot.vehicle?.drivetrain, undefined)
  assert.equal(snapshot.money.vehiclePriceUsd, 35000)
  assert.equal(snapshot.sourceMarket, 'any')
  assert.equal(summary.subtitle, '3,0 л · Гибрид · Привод без предпочтений')
  assert.equal(validated.ok, true)
  assert.equal(validated.ok && validated.value.snapshot.source === 'import_calculator' ? validated.value.snapshot.vehicle?.engineType : undefined, 'hybrid')
  assert.ok(telegram.includes('• <b>Марка и модель:</b> BMW X5'))
  assert.ok(telegram.includes('• <b>Год выпуска:</b> 2020'))
  assert.ok(telegram.includes('• <b>Тип двигателя:</b> гибрид'))
  assert.ok(telegram.includes('• <b>Объём двигателя:</b> 3,0 л'))
  assert.ok(telegram.includes('• <b>Привод:</b> без предпочтений'))
  assert.ok(telegram.includes('• <b>Цена автомобиля:</b> $35 000'))
  assert.ok(telegram.includes('• <b>Рынок поиска:</b> Не выбран'))
  assert.equal(telegram.includes('bmw-x5'), false)
  assert.equal(telegram.includes('&lt;M Sport&gt;'), true)
})

test('import lead snapshot reflects latest visible manual configuration after changes', () => {
  const active = deriveActiveImportScenario({
    mode: 'vehiclePrice',
    totalBudgetDraft: 30000,
    knownPriceDraft: 35000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft: {
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2020,
      engineType: 'gasoline',
      engineVolumeLiters: 2.5,
      drivetrain: 'all',
      manualVehicleConfiguration: true,
    },
    discoveryDraft: {
      engineType: 'hybrid',
      engineVolumeLiters: 3,
      drivetrain: '',
    },
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.vehicle?.engineType, 'gasoline')
  assert.equal(snapshot.vehicle?.engineVolumeLiters, 2.5)
  assert.equal(snapshot.vehicle?.engineCapacityCc, 2500)
  assert.equal(snapshot.vehicle?.drivetrainPreference, 'all')
  assert.equal(snapshot.vehicle?.drivetrain, 'all')
  assert.equal(serialized.includes('"engineType":"hybrid"'), false)
  assert.equal(serialized.includes('"drivetrainPreference":"any"'), false)
})

test('import lead request validation rejects stale structure and spam payloads', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent: 'helpChoose',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const valid = validateImportLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00', telegram: '@alex' },
    snapshot,
    comment: 'Проверить варианты',
  })
  assert.equal(valid.ok, true)

  assert.equal(validateImportLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot,
    website: 'filled by bot',
  }).ok, false)

  assert.equal(validateImportLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: { ...snapshot, vehicle: { make: 'BMW', model: 'X5' } satisfies NonNullable<ImportLeadSnapshot['vehicle']> },
  }).ok, false)

  assert.equal(validateImportLeadRequest({
    contact: { name: 'A', phone: '+375' },
    snapshot,
  }).ok, false)
})

test('customer import summary hides internal unresolved inputs for Acura CL total-budget scenario', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 12000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft: {
      makeId: 'acura',
      makeName: 'Acura',
      modelId: 'acura-cl',
      modelName: 'CL',
      vehicleYear: 2004,
      engineType: 'gasoline',
      engineCapacityCc: 3210,
      powerHp: 260,
      drivetrain: 'front',
      transmission: 'automatic',
    },
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const summary = buildLeadSummary({
    ...snapshot,
    dealStructure: 'undetermined',
    rulesetId: 'internal-ruleset',
    engineVariantId: 'internal-engine',
    generationId: 'internal-generation',
  } as ImportLeadSnapshot & Record<string, unknown>)
  const rendered = JSON.stringify(summary)

  assert.equal(summary.title, 'Acura CL · 2004')
  assert.ok(rendered.includes('Бюджет под ключ'))
  assert.ok(rendered.includes('Рынок'))
  assert.ok(rendered.includes('Целевая цена покупки'))
  assert.equal(rendered.includes('dealStructure'), false)
  assert.equal(rendered.includes('undetermined'), false)
  assert.equal(rendered.includes('personal'), false)
  assert.equal(rendered.includes('business'), false)
  assert.equal(rendered.includes('rulesetId'), false)
  assert.equal(rendered.includes('engineVariantId'), false)
  assert.equal(rendered.includes('generationId'), false)
  assert.equal(rendered.includes('"source"'), false)
  assert.equal(rendered.includes('"intent"'), false)
})

test('customer import summaries are curated for active scenarios', () => {
  const knownBudget = createSummaryForScenario('totalBudget', 'knownModel', 'europe')
  assert.ok(JSON.stringify(knownBudget).includes('Бюджет под ключ'))
  assert.ok(JSON.stringify(knownBudget).includes('Целевая цена покупки'))

  const discoveryBudget = createSummaryForScenario('totalBudget', 'helpChoose', 'europe')
  assert.equal(discoveryBudget.title, 'Подбор автомобиля')
  assert.ok(JSON.stringify(discoveryBudget).includes('Ориентир для поиска'))
  assert.equal(JSON.stringify(discoveryBudget).includes('BMW'), false)

  const knownPrice = createSummaryForScenario('vehiclePrice', 'knownModel', 'europe')
  assert.ok(JSON.stringify(knownPrice).includes('Стоимость автомобиля'))

  const discoveryKnownPrice = createSummaryForScenario('vehiclePrice', 'helpChoose', 'europe')
  assert.equal(discoveryKnownPrice.title, 'Подбор автомобиля')
  assert.equal(JSON.stringify(discoveryKnownPrice).includes('BMW'), false)

  const partial = createSummaryForScenario('vehiclePrice', 'knownModel', 'any')
  assert.ok(JSON.stringify(partial).includes('Известная часть расходов'))

  for (const summary of [knownBudget, discoveryBudget, knownPrice, discoveryKnownPrice, partial]) {
    const rendered = JSON.stringify(summary)
    assert.equal(rendered.includes('dealStructure'), false)
    assert.equal(rendered.includes('undetermined'), false)
    assert.equal(rendered.includes('engineVariantId'), false)
    assert.equal(rendered.includes('generationId'), false)
  }
})

test('customer lead summary is whitelist-based when arbitrary internal fields are added', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const summary = buildLeadSummary({
    ...snapshot,
    internalSecretField: 'SHOULD_NOT_RENDER',
    marketCode: 'EU_INTERNAL',
    calculationStatus: 'internal-status',
    calculation: {
      ...snapshot.calculation,
      unresolvedItems: [...snapshot.calculation.unresolvedItems, 'dealStructure', 'provider', 'customsStatus'],
    },
  } as ImportLeadSnapshot & Record<string, unknown>)
  const rendered = JSON.stringify(summary)

  assert.equal(rendered.includes('SHOULD_NOT_RENDER'), false)
  assert.equal(rendered.includes('marketCode'), false)
  assert.equal(rendered.includes('calculationStatus'), false)
  assert.equal(rendered.includes('dealStructure'), false)
  assert.equal(rendered.includes('provider'), false)
  assert.equal(rendered.includes('customsStatus'), false)
})

test('telegram import message does not dump raw unresolved internal keys', () => {
  const active = deriveActiveImportScenario({
    mode: 'totalBudget',
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent: 'knownModel',
    sourceMarket: 'europe',
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  const snapshot = createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input))
  const message = formatImportLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: {
      ...snapshot,
      calculation: {
        ...snapshot.calculation,
        unresolvedItems: ['dealStructure', 'provider', 'customsStatus', 'engineCapacity'],
      },
    },
  })

  assert.equal(message.includes('dealStructure'), false)
  assert.equal(message.includes('provider'), false)
  assert.equal(message.includes('customsStatus'), false)
  assert.ok(message.includes('объём двигателя'))
})

function knownBmwX5Draft() {
  return {
    makeId: 'bmw',
    makeName: 'BMW',
    modelId: 'bmw-x5',
    modelName: 'X5',
    vehicleYear: 2026,
    engineVariantId: 'bmw-x5-2026-30d',
    engineLabel: '3,0 л · MHEV дизель · 286 л.с. · Полный · Автомат',
    fuelType: 'Mild Hybrid Diesel',
    engineType: 'hybrid' as const,
    engineCapacityCc: 2993,
    powerHp: 286,
    drivetrain: 'all' as const,
    transmission: '8-speed automatic',
    comment: 'Нужна хорошая комплектация',
  }
}

function discoveryCrossoverDraft() {
  return {
    bodyType: 'crossover',
    yearFrom: 2022,
    engineType: 'gasoline' as const,
    engineVolumeLiters: 2,
    drivetrain: 'all' as const,
    comment: 'Важно состояние',
  }
}

function createSummaryForScenario(mode: 'totalBudget' | 'vehiclePrice', vehicleIntent: 'knownModel' | 'helpChoose', sourceMarket: 'europe' | 'russia' | 'any') {
  const active = deriveActiveImportScenario({
    mode,
    totalBudgetDraft: 30000,
    knownPriceDraft: 27000,
    vehicleIntent,
    sourceMarket,
    knownVehicleDraft: knownBmwX5Draft(),
    discoveryDraft: discoveryCrossoverDraft(),
  })
  return buildLeadSummary(createImportLeadSnapshot(active, calculateConsumerImportPlan(active.input)))
}
