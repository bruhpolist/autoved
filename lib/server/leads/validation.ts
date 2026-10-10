import type { ImportLeadSnapshot } from '../../domain/calculators/import-lead'
import type { ConsumerEngineType } from '../../domain/calculators/import'
import type { DrivetrainPreference } from '../../domain/calculators/import-scenario'
import type {
  CompareLeadSnapshot,
  LeadRequest,
  LeadSnapshot,
  SelectionLeadSnapshot,
  SellLeadSnapshot,
  VehicleLeadSnapshot,
} from '../../domain/leads/types'

export type LeadValidationResult =
  | { ok: true; value: LeadRequest }
  | { ok: false; status: number; error: string }

const sources = new Set(['import_calculator', 'vehicle_detail', 'vehicle_selection', 'vehicle_compare', 'sell_vehicle', 'general'])
const leadIntents = new Set(['import', 'buy', 'selection', 'sell', 'consultation'])
const importIntents = new Set(['budget_discovery', 'budget_specific_vehicle', 'known_price_specific_vehicle', 'known_price_discovery'])
const importModes = new Set(['totalBudget', 'vehiclePrice'])
const importMarkets = new Set(['europe', 'russia', 'any'])
const importEngineTypes = new Set(['any', 'gasoline', 'diesel', 'hybrid', 'electric'])
const drivetrainPreferences = new Set(['any', 'front', 'rear', 'all'])
const calculationStatuses = new Set(['planning', 'complete_estimate', 'partial_estimate', 'specialist_required'])
const sellerMechanicalConditions = new Set(['running_no_known_issues', 'minor_issues', 'needs_repair', 'not_running'])
const sellerBodyConditions = new Set(['no_visible_damage', 'minor_defects', 'damaged_or_needs_repair'])
const sellerAccidentHistory = new Set(['no', 'yes', 'unknown'])
const sellerDocumentsStatuses = new Set(['ok', 'has_nuances', 'needs_clarification'])
const sellerIntentTypes = new Set(['sell', 'trade_in'])
const valuationReadinessStatuses = new Set(['ready_for_review', 'needs_information'])
const offerReadinessStatuses = new Set([
  'ready_for_specialist_review',
  'needs_customer_information',
  'specialist_verification_needed',
  'market_evidence_insufficient',
  'commercial_policy_unavailable',
  'eligible_for_automated_preliminary_calculation',
])
const offerAcquisitionPaths = new Set(['direct_buyout', 'trade_in', 'commission_sale', 'undetermined'])
const offerMarketEvidenceStatuses = new Set(['available', 'insufficient', 'missing'])
const offerPolicyStatuses = new Set(['configured', 'unavailable'])
const marketValuationStatuses = new Set(['available', 'insufficient_data'])
const marketConfidenceValues = new Set(['high', 'medium', 'low'])
const marketFreshnessValues = new Set(['fresh', 'aging', 'stale'])

export function validateLeadRequest(value: unknown): LeadValidationResult {
  if (!isRecord(value)) return invalid('Некорректный запрос')
  if (typeof value.website === 'string' && value.website.trim()) return invalid('Некорректный запрос')

  const contact = value.contact
  const snapshot = value.snapshot
  if (!isRecord(contact) || !isRecord(snapshot)) return invalid('Некорректный запрос')

  const name = stringValue(contact.name, 2, 80)
  const phone = stringValue(contact.phone, 5, 40)
  if (!name || !phone) return invalid('Укажите имя и телефон')

  const parsedSnapshot = validateSnapshot(snapshot)
  if (parsedSnapshot.ok === false) return parsedSnapshot

  return {
    ok: true,
    value: {
      contact: {
        name,
        phone,
        telegram: optionalString(contact.telegram, 80),
      },
      snapshot: parsedSnapshot.value,
      comment: optionalString(value.comment, 1000),
      website: optionalString(value.website, 120),
    },
  }
}

function validateSnapshot(snapshot: Record<string, unknown>): { ok: true; value: LeadSnapshot } | { ok: false; status: number; error: string } {
  const source = stringValue(snapshot.source, 2, 40)
  const leadIntent = stringValue(snapshot.leadIntent, 2, 40)
  if (!source || !sources.has(source) || !leadIntent || !leadIntents.has(leadIntent)) return invalid('Некорректный источник заявки')

  if (source === 'import_calculator') return validateImportSnapshot(snapshot)
  if (source === 'vehicle_detail') return validateVehicleSnapshot(snapshot)
  if (source === 'vehicle_selection') return validateSelectionSnapshot(snapshot)
  if (source === 'vehicle_compare') return validateCompareSnapshot(snapshot)
  if (source === 'sell_vehicle') return validateSellSnapshot(snapshot)
  return validateGeneralSnapshot(snapshot)
}

function validateImportSnapshot(snapshot: Record<string, unknown>): { ok: true; value: ImportLeadSnapshot } | { ok: false; status: number; error: string } {
  if (snapshot.leadIntent !== 'import') return invalid('Некорректное намерение заявки')
  if (!importModes.has(String(snapshot.mode)) || !importIntents.has(String(snapshot.intent)) || !importMarkets.has(String(snapshot.sourceMarket))) {
    return invalid('Некорректный сценарий расчёта')
  }
  const intent = snapshot.intent as ImportLeadSnapshot['intent']
  const mode = snapshot.mode as ImportLeadSnapshot['mode']
  const sourceMarket = snapshot.sourceMarket as ImportLeadSnapshot['sourceMarket']
  const money = isRecord(snapshot.money) ? snapshot.money : undefined
  const calculation = isRecord(snapshot.calculation) ? snapshot.calculation : undefined
  if (!money || !calculation || !calculationStatuses.has(String(calculation.status))) return invalid('Некорректный расчёт')

  const totalBudgetUsd = optionalMoney(money.totalBudgetUsd)
  const vehiclePriceUsd = optionalMoney(money.vehiclePriceUsd)
  if (mode === 'totalBudget' && vehiclePriceUsd !== undefined) return invalid('Некорректное значение цены автомобиля')
  if (mode === 'vehiclePrice' && totalBudgetUsd !== undefined) return invalid('Некорректное значение бюджета')

  const isDiscovery = intent === 'budget_discovery' || intent === 'known_price_discovery'
  if (isDiscovery && snapshot.vehicle) return invalid('Некорректная структура подбора')
  if (!isDiscovery && !snapshot.vehicle) return invalid('Некорректная структура автомобиля')

  const title = stringValue(snapshot.title, 2, 160)
  if (!title) return invalid('Некорректный заголовок расчёта')

  return {
    ok: true,
    value: {
      source: 'import_calculator',
      leadIntent: 'import',
      capturedAt: optionalString(snapshot.capturedAt, 80) || optionalString(snapshot.createdAt, 80) || new Date().toISOString(),
      createdAt: optionalString(snapshot.createdAt, 80) || optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
      mode,
      intent,
      sourceMarket,
      title,
      engineLabel: optionalString(snapshot.engineLabel, 240),
      vehicle: isRecord(snapshot.vehicle) ? {
        make: optionalString(snapshot.vehicle.make, 80),
        model: optionalString(snapshot.vehicle.model, 100),
        year: optionalYear(snapshot.vehicle.year),
        generation: optionalString(snapshot.vehicle.generation, 160),
        engineLabel: optionalString(snapshot.vehicle.engineLabel, 240),
        engineType: optionalEngineType(snapshot.vehicle.engineType),
        engineVolumeLiters: optionalMoney(snapshot.vehicle.engineVolumeLiters),
        fuelType: optionalString(snapshot.vehicle.fuelType, 80),
        engineCapacityCc: optionalMoney(snapshot.vehicle.engineCapacityCc),
        powerHp: optionalMoney(snapshot.vehicle.powerHp),
        drivetrainPreference: optionalDrivetrainPreference(snapshot.vehicle.drivetrainPreference),
        drivetrain: optionalString(snapshot.vehicle.drivetrain, 40),
        transmission: optionalString(snapshot.vehicle.transmission, 160),
      } : undefined,
      discovery: isRecord(snapshot.discovery) ? {
        bodyType: optionalString(snapshot.discovery.bodyType, 80),
        yearFrom: optionalYear(snapshot.discovery.yearFrom),
        engineType: optionalEngineType(snapshot.discovery.engineType),
        engineVolumeLiters: optionalMoney(snapshot.discovery.engineVolumeLiters),
        fuelType: optionalString(snapshot.discovery.fuelType, 80),
        engineCapacityCc: optionalMoney(snapshot.discovery.engineCapacityCc),
        drivetrainPreference: optionalDrivetrainPreference(snapshot.discovery.drivetrainPreference),
        drivetrain: optionalString(snapshot.discovery.drivetrain, 40),
      } : undefined,
      money: { totalBudgetUsd, vehiclePriceUsd },
      calculation: {
        status: calculation.status as ImportLeadSnapshot['calculation']['status'],
        headlineLabel: stringValue(calculation.headlineLabel, 2, 100) || 'Расчёт',
        headlineAmount: optionalMoney(calculation.headlineAmount),
        headlineRange: validateRange(calculation.headlineRange),
        searchRange: validateRange(calculation.searchRange),
        knownCosts: optionalMoney(calculation.knownCosts),
        unresolvedItems: Array.isArray(calculation.unresolvedItems) ? calculation.unresolvedItems.map((item) => optionalString(item, 100)).filter(Boolean) as string[] : [],
      },
      comment: optionalString(snapshot.comment, 1000),
      metadata: isRecord(snapshot.metadata) ? {
        rulesetVersion: optionalString(snapshot.metadata.rulesetVersion, 120),
        fxSnapshotDate: optionalString(snapshot.metadata.fxSnapshotDate, 80),
      } : {},
    },
  }
}

function validateVehicleSnapshot(snapshot: Record<string, unknown>) {
  if (snapshot.leadIntent !== 'buy' || !isRecord(snapshot.vehicle)) return invalid('Некорректный автомобиль')
  const vehicle = snapshot.vehicle
  const vehicleId = stringValue(vehicle.vehicleId, 1, 120)
  const slug = stringValue(vehicle.slug, 1, 160)
  const title = stringValue(vehicle.title, 2, 160)
  const year = optionalYear(vehicle.year)
  const price = optionalMoney(vehicle.price)
  if (!vehicleId || !slug || !title || !year || price === undefined || vehicle.currency !== 'USD') return invalid('Некорректный автомобиль')
  return okSnapshot<VehicleLeadSnapshot>({
    source: 'vehicle_detail',
    leadIntent: 'buy',
    capturedAt: optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
    vehicle: {
      vehicleId,
      slug,
      title,
      year,
      price,
      currency: 'USD',
      mileage: optionalMoney(vehicle.mileage),
      engine: optionalString(vehicle.engine, 160),
      fuelType: optionalString(vehicle.fuelType, 80),
      drivetrain: optionalString(vehicle.drivetrain, 80),
      transmission: optionalString(vehicle.transmission, 120),
      availability: optionalString(vehicle.availability, 120),
      sourceCountry: optionalString(vehicle.sourceCountry, 80),
    },
  })
}

function validateSelectionSnapshot(snapshot: Record<string, unknown>) {
  if (snapshot.leadIntent !== 'selection' || !isRecord(snapshot.profile) || !Array.isArray(snapshot.recommendations)) return invalid('Некорректный подбор')
  const profile = snapshot.profile
  const budgetMax = optionalMoney(profile.budgetMax)
  if (budgetMax === undefined || profile.currency !== 'USD') return invalid('Некорректный подбор')
  const recommendations = snapshot.recommendations.slice(0, 6).map((item) => {
    if (!isRecord(item)) return undefined
    const vehicleId = stringValue(item.vehicleId, 1, 120)
    const slug = stringValue(item.slug, 1, 160)
    const title = stringValue(item.title, 2, 160)
    const year = optionalYear(item.year)
    const price = optionalMoney(item.price)
    if (!vehicleId || !slug || !title || !year || price === undefined || item.currency !== 'USD') return undefined
    return { vehicleId, slug, title, year, price, currency: 'USD' as const, isNearMatch: item.isNearMatch === true }
  }).filter(Boolean) as SelectionLeadSnapshot['recommendations']
  return okSnapshot<SelectionLeadSnapshot>({
    source: 'vehicle_selection',
    leadIntent: 'selection',
    capturedAt: optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
    profile: {
      budgetMax,
      budgetTarget: optionalMoney(profile.budgetTarget),
      currency: 'USD',
      usage: stringValue(profile.usage, 1, 80) || 'Не указано',
      annualMileage: stringValue(profile.annualMileage, 1, 80) || 'Не указано',
      environment: stringValue(profile.environment, 1, 80) || 'Не указано',
      priorities: stringArray(profile.priorities, 80),
      requirements: stringArray(profile.requirements, 160),
      openToImport: profile.openToImport === true,
    },
    recommendations,
    exactMatchesFound: snapshot.exactMatchesFound === true,
    importFallbackSuggested: snapshot.importFallbackSuggested === true,
  })
}

function validateCompareSnapshot(snapshot: Record<string, unknown>) {
  if (snapshot.leadIntent !== 'consultation' || !Array.isArray(snapshot.vehicles) || !isRecord(snapshot.scenario)) return invalid('Некорректное сравнение')
  const vehicles = snapshot.vehicles.slice(0, 3).map((item) => {
    if (!isRecord(item)) return undefined
    const vehicleId = stringValue(item.vehicleId, 1, 120)
    const slug = stringValue(item.slug, 1, 160)
    const title = stringValue(item.title, 2, 160)
    const year = optionalYear(item.year)
    const price = optionalMoney(item.price)
    if (!vehicleId || !slug || !title || !year || price === undefined || item.currency !== 'USD') return undefined
    return { vehicleId, slug, title, year, price, currency: 'USD' as const }
  }).filter(Boolean) as CompareLeadSnapshot['vehicles']
  if (vehicles.length < 2) return invalid('Для сравнения нужно минимум два автомобиля')
  const scenario = snapshot.scenario
  return okSnapshot<CompareLeadSnapshot>({
    source: 'vehicle_compare',
    leadIntent: 'consultation',
    capturedAt: optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
    scenario: {
      annualMileage: stringValue(scenario.annualMileage, 1, 80) || 'Не указано',
      environment: stringValue(scenario.environment, 1, 80) || 'Не указано',
      usage: stringValue(scenario.usage, 1, 80) || 'Не указано',
      priority: stringValue(scenario.priority, 1, 80) || 'Не указано',
    },
    vehicles,
  })
}

function validateSellSnapshot(snapshot: Record<string, unknown>) {
  if (snapshot.leadIntent !== 'sell' || !isRecord(snapshot.vehicle) || !isRecord(snapshot.condition) || !isRecord(snapshot.sellerIntent)) return invalid('Некорректный автомобиль продавца')
  const vehicle = snapshot.vehicle
  const condition = snapshot.condition
  const sellerIntent = snapshot.sellerIntent
  const valuation = isRecord(snapshot.valuation) ? snapshot.valuation : undefined
  const makeName = optionalString(vehicle.makeName, 80)
  const modelName = optionalString(vehicle.modelName, 100)
  const vehicleYear = optionalYear(vehicle.vehicleYear)
  const mileageKm = optionalMoney(condition.mileageKm)
  const mechanicalCondition = enumValue(condition.mechanicalCondition, sellerMechanicalConditions)
  const bodyCondition = enumValue(condition.bodyCondition, sellerBodyConditions)
  const intentType = enumValue(sellerIntent.type, sellerIntentTypes)
  if (!makeName || !modelName || !vehicleYear || mileageKm === undefined || !mechanicalCondition || !bodyCondition || !intentType) return invalid('Некорректный автомобиль продавца')
  return okSnapshot<SellLeadSnapshot>({
    source: 'sell_vehicle',
    leadIntent: 'sell',
    capturedAt: optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
    vehicle: {
      makeId: optionalString(vehicle.makeId, 120),
      makeName,
      modelId: optionalString(vehicle.modelId, 160),
      modelName,
      vehicleYear,
      generationId: optionalString(vehicle.generationId, 160),
      generationName: optionalString(vehicle.generationName, 180),
      engineVariantId: optionalString(vehicle.engineVariantId, 180),
      engineLabel: optionalString(vehicle.engineLabel, 240),
      fuelType: optionalString(vehicle.fuelType, 80),
      engineCapacityCc: optionalMoney(vehicle.engineCapacityCc),
      powerHp: optionalMoney(vehicle.powerHp),
      drivetrain: optionalString(vehicle.drivetrain, 80),
      transmission: optionalString(vehicle.transmission, 80),
      manualVehicleConfiguration: vehicle.manualVehicleConfiguration === true || undefined,
      comment: optionalString(vehicle.comment, 1000),
    },
    condition: {
      mileageKm,
      mechanicalCondition: mechanicalCondition as SellLeadSnapshot['condition']['mechanicalCondition'],
      bodyCondition: bodyCondition as SellLeadSnapshot['condition']['bodyCondition'],
      seriousAccidentHistory: enumValue(condition.seriousAccidentHistory, sellerAccidentHistory) as SellLeadSnapshot['condition']['seriousAccidentHistory'],
      documentsStatus: enumValue(condition.documentsStatus, sellerDocumentsStatuses) as SellLeadSnapshot['condition']['documentsStatus'],
    },
    sellerIntent: {
      type: intentType as SellLeadSnapshot['sellerIntent']['type'],
      desiredVehicleText: optionalString(sellerIntent.desiredVehicleText, 240),
    },
    valuation: {
      status: enumValue(valuation?.status, valuationReadinessStatuses) as SellLeadSnapshot['valuation']['status'] || 'needs_information',
      knownFactors: stringArray(valuation?.knownFactors, 160),
      missingFactors: stringArray(valuation?.missingFactors, 160),
      explanation: optionalString(valuation?.explanation, 300) || 'Данные будут проверены специалистом AutoVed.',
      market: validateMarketValuation(valuation?.market),
      offerReadiness: validateOfferReadiness(valuation?.offerReadiness),
    },
  })
}

function validateOfferReadiness(value: unknown): SellLeadSnapshot['valuation']['offerReadiness'] {
  if (!isRecord(value)) return undefined
  const status = enumValue(value.status, offerReadinessStatuses)
  const acquisitionPath = enumValue(value.acquisitionPath, offerAcquisitionPaths)
  const marketEvidenceStatus = enumValue(value.marketEvidenceStatus, offerMarketEvidenceStatuses)
  const commercialPolicyStatus = enumValue(value.commercialPolicyStatus, offerPolicyStatuses)
  if (!status || !acquisitionPath || !marketEvidenceStatus || !commercialPolicyStatus) return undefined
  return {
    status: status as NonNullable<SellLeadSnapshot['valuation']['offerReadiness']>['status'],
    acquisitionPath: acquisitionPath as NonNullable<SellLeadSnapshot['valuation']['offerReadiness']>['acquisitionPath'],
    vehicleIdentificationComplete: value.vehicleIdentificationComplete === true,
    conditionInformationComplete: value.conditionInformationComplete === true,
    marketEvidenceStatus: marketEvidenceStatus as NonNullable<SellLeadSnapshot['valuation']['offerReadiness']>['marketEvidenceStatus'],
    commercialPolicyStatus: commercialPolicyStatus as NonNullable<SellLeadSnapshot['valuation']['offerReadiness']>['commercialPolicyStatus'],
    automaticCalculationPermitted: value.automaticCalculationPermitted === true,
    customerRequirements: validateOfferRequirements(value.customerRequirements, 'customer'),
    specialistRequirements: validateOfferRequirements(value.specialistRequirements, 'specialist'),
    reasons: stringArray(value.reasons, 180),
    customerNextStep: optionalString(value.customerNextStep, 240) || 'Оценим автомобиль после проверки.',
  }
}

function validateOfferRequirements(value: unknown, owner: 'customer' | 'specialist') {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (!isRecord(item)) return undefined
    const code = optionalString(item.code, 80)
    const label = optionalString(item.label, 120)
    const reason = optionalString(item.reason, 180)
    if (!code || !label || !reason) return undefined
    return { code, label, owner, reason }
  }).filter(Boolean) as NonNullable<SellLeadSnapshot['valuation']['offerReadiness']>['customerRequirements']
}

function validateMarketValuation(value: unknown): SellLeadSnapshot['valuation']['market'] {
  if (!isRecord(value)) return undefined
  const status = enumValue(value.status, marketValuationStatuses)
  const diagnostics = isRecord(value.diagnostics) ? value.diagnostics : undefined
  const baseDiagnostics = {
    providers: stringArray(diagnostics?.providers, 80),
    rawCount: optionalMoney(diagnostics?.rawCount) ?? 0,
    comparableCount: optionalMoney(diagnostics?.comparableCount) ?? 0,
    outlierCount: optionalMoney(diagnostics?.outlierCount) ?? 0,
  }
  if (status === 'available') {
    const range = isRecord(value.range) ? value.range : undefined
    const low = optionalMoney(range?.low)
    const high = optionalMoney(range?.high)
    const median = optionalMoney(value.median)
    const comparableCount = optionalMoney(value.comparableCount)
    const confidence = enumValue(value.confidence, marketConfidenceValues)
    if (low === undefined || high === undefined || median === undefined || comparableCount === undefined || !confidence) return undefined
    return {
      status: 'available',
      range: { low, high, currency: 'USD' },
      median,
      comparableCount,
      confidence: confidence as 'high' | 'medium' | 'low',
      evaluatedAt: optionalString(value.evaluatedAt, 80) || new Date().toISOString(),
      freshness: enumValue(value.freshness, marketFreshnessValues) as 'fresh' | 'aging' | 'stale' || 'fresh',
      diagnostics: baseDiagnostics,
    }
  }
  if (status === 'insufficient_data') {
    return {
      status: 'insufficient_data',
      reason: optionalString(value.reason, 240) || 'Недостаточно данных для рыночного ориентира',
      evaluatedAt: optionalString(value.evaluatedAt, 80) || new Date().toISOString(),
      diagnostics: {
        freshness: enumValue(diagnostics?.freshness, marketFreshnessValues) as 'fresh' | 'aging' | 'stale' | undefined,
      },
    }
  }
  return undefined
}

function validateGeneralSnapshot(snapshot: Record<string, unknown>) {
  if (snapshot.leadIntent !== 'consultation') return invalid('Некорректная заявка')
  return okSnapshot({
    source: 'general' as const,
    leadIntent: 'consultation' as const,
    capturedAt: optionalString(snapshot.capturedAt, 80) || new Date().toISOString(),
    topic: stringValue(snapshot.topic, 2, 160) || 'Общая консультация',
  })
}

function okSnapshot<T extends LeadSnapshot>(value: T) {
  return { ok: true as const, value }
}

function validateRange(value: unknown) {
  if (!isRecord(value)) return undefined
  const min = optionalMoney(value.min)
  const max = optionalMoney(value.max)
  return min !== undefined && max !== undefined ? { min, max } : undefined
}

function stringArray(value: unknown, max: number) {
  return Array.isArray(value) ? value.map((item) => optionalString(item, max)).filter(Boolean) as string[] : []
}

function invalid(error: string) {
  return { ok: false as const, status: 400, error }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringValue(value: unknown, min: number, max: number) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length >= min && trimmed.length <= max ? trimmed : undefined
}

function optionalString(value: unknown, max: number) {
  if (value === undefined || value === null || value === '') return undefined
  return typeof value === 'string' && value.trim().length <= max ? value.trim() : undefined
}

function enumValue(value: unknown, allowed: Set<string>) {
  return typeof value === 'string' && allowed.has(value) ? value : undefined
}

function optionalEngineType(value: unknown): ConsumerEngineType | undefined {
  return enumValue(value, importEngineTypes) as ConsumerEngineType | undefined
}

function optionalDrivetrainPreference(value: unknown): DrivetrainPreference | undefined {
  return enumValue(value, drivetrainPreferences) as DrivetrainPreference | undefined
}

function optionalMoney(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : undefined
}

function optionalYear(value: unknown) {
  const year = optionalMoney(value)
  return year && year >= 1990 && year <= 2026 ? year : undefined
}
