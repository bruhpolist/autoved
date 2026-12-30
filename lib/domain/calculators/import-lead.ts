import type { ActiveImportScenario } from './import-scenario'
import type { ConsumerEngineType, ImportCalculationResult, ImportConsumerIntent, ImportSourceMarket } from './import'
import type { DrivetrainPreference } from './import-scenario'

export interface ImportLeadSnapshot {
  source: 'import_calculator'
  leadIntent: 'import'
  capturedAt: string
  createdAt: string
  mode: 'totalBudget' | 'vehiclePrice'
  intent: ImportConsumerIntent
  sourceMarket: ImportSourceMarket
  title: string
  engineLabel?: string
  vehicle?: {
    make?: string
    model?: string
    year?: number
    generation?: string
    engineLabel?: string
    engineType?: ConsumerEngineType
    engineVolumeLiters?: number
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
    drivetrainPreference?: DrivetrainPreference
    drivetrain?: string
    transmission?: string
  }
  discovery?: {
    bodyType?: string
    yearFrom?: number
    engineType?: ConsumerEngineType
    engineVolumeLiters?: number
    fuelType?: string
    engineCapacityCc?: number
    drivetrainPreference?: DrivetrainPreference
    drivetrain?: string
  }
  money: {
    totalBudgetUsd?: number
    vehiclePriceUsd?: number
  }
  calculation: {
    status: 'planning' | 'complete_estimate' | 'partial_estimate' | 'specialist_required'
    headlineLabel: string
    headlineAmount?: number
    headlineRange?: { min: number; max: number }
    searchRange?: { min: number; max: number }
    knownCosts?: number
    unresolvedItems: string[]
  }
  comment?: string
  metadata: {
    rulesetVersion?: string
    fxSnapshotDate?: string
  }
}

export interface ImportLeadRequest {
  contact: {
    name: string
    phone: string
    telegram?: string
  }
  snapshot: ImportLeadSnapshot
  comment?: string
  website?: string
}

export function createImportLeadSnapshot(activeScenario: ActiveImportScenario, result: ImportCalculationResult): ImportLeadSnapshot {
  const input = activeScenario.input
  const preference = input.vehiclePreference
  const isKnownVehicle = activeScenario.intent === 'budget_specific_vehicle' || activeScenario.intent === 'known_price_specific_vehicle'
  const planning = result.planningEstimate
  const complete = input.mode === 'vehiclePrice' && result.confidence === 'verifiedEstimate' && result.missingInputs.length === 0
  const concreteRange = getConcreteTotalRange(result)
  const knownCosts = getKnownCostPart(result)
  const leadConfig = activeScenario.leadConfiguration
  const leadEngineCapacityCc = leadConfig.engineCapacityCc ?? litersToCc(leadConfig.engineVolumeLiters)

  return {
    source: 'import_calculator',
    leadIntent: 'import',
    capturedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    mode: input.mode,
    intent: activeScenario.intent,
    sourceMarket: input.sourceMarket,
    title: isKnownVehicle ? activeScenario.vehicleIdentity ?? 'Выбранный автомобиль' : 'Подбор автомобиля',
    engineLabel: isKnownVehicle ? activeScenario.engineLabel : undefined,
    vehicle: isKnownVehicle ? {
      make: preference?.makeName,
      model: preference?.modelName,
      year: preference?.vehicleYear,
      generation: preference?.generationName,
      engineLabel: preference?.engineLabel,
      engineType: leadConfig.engineType,
      engineVolumeLiters: leadConfig.engineVolumeLiters,
      fuelType: preference?.fuelType ?? leadConfig.engineType,
      engineCapacityCc: preference?.engineCapacityCc ?? leadEngineCapacityCc,
      powerHp: preference?.powerHp,
      drivetrainPreference: leadConfig.drivetrainPreference,
      drivetrain: preference?.drivetrain,
      transmission: preference?.transmission,
    } : undefined,
    discovery: !isKnownVehicle ? {
      bodyType: preference?.bodyType,
      yearFrom: preference?.yearFrom,
      engineType: leadConfig.engineType,
      engineVolumeLiters: leadConfig.engineVolumeLiters,
      fuelType: input.engineType,
      engineCapacityCc: input.engineCapacityCc ?? (input.engineVolumeLiters ? Math.round(input.engineVolumeLiters * 1000) : undefined),
      drivetrainPreference: leadConfig.drivetrainPreference,
      drivetrain: preference?.drivetrain,
    } : undefined,
    money: {
      totalBudgetUsd: input.mode === 'totalBudget' ? input.totalBudget : undefined,
      vehiclePriceUsd: input.mode === 'vehiclePrice' ? input.vehiclePrice : undefined,
    },
    calculation: planning ? {
      status: 'planning',
      headlineLabel: activeScenario.intent === 'budget_specific_vehicle' ? 'Целевая цена покупки' : 'Ориентир для поиска',
      headlineRange: { min: planning.safeSearchMin, max: planning.safeSearchMax },
      searchRange: { min: planning.safeSearchMin, max: planning.safeSearchMax },
      unresolvedItems: result.missingInputs.map(formatMissingInput),
    } : complete ? {
      status: 'complete_estimate',
      headlineLabel: 'Ориентировочно под ключ',
      headlineRange: concreteRange,
      unresolvedItems: [],
    } : {
      status: result.missingInputs.length ? 'specialist_required' : 'partial_estimate',
      headlineLabel: 'Известная часть расходов',
      headlineAmount: knownCosts,
      knownCosts,
      unresolvedItems: result.missingInputs.length ? result.missingInputs.map(formatMissingInput) : ['Часть расходов уточняется'],
    },
    comment: preference?.comment,
    metadata: {
      rulesetVersion: result.ruleset.version,
      fxSnapshotDate: result.appliedRulesets[0]?.effectiveFrom,
    },
  }
}

function litersToCc(value?: number) {
  return value === undefined ? undefined : Math.round(value * 1000)
}

function getConcreteTotalRange(result: ImportCalculationResult) {
  if (result.totalRange) return result.totalRange
  const base = result.estimatedTotal ?? 0
  const estimate = result.logistics.amount ?? 0
  return {
    min: Math.max(0, base - estimate + (result.logistics.min ?? estimate)),
    max: Math.max(0, base - estimate + (result.logistics.max ?? estimate)),
  }
}

function getKnownCostPart(result: ImportCalculationResult) {
  if (result.vehicleAcquisition && result.estimatedTotal) return result.estimatedTotal
  const values = [
    result.vehicleAcquisition,
    result.auctionAndTransactionCosts.amount,
    result.logistics.amount,
    result.service.amount,
    result.customs.status === 'calculated' ? result.customs.amount : undefined,
    result.recyclingFee.status === 'calculated' ? result.recyclingFee.amount : undefined,
  ]
  return values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
}

function formatMissingInput(input: string) {
  if (input === 'sourceMarket') return 'Рынок поиска'
  if (input === 'eaeuStatus') return 'Таможенный статус автомобиля'
  if (input === 'releaseDate') return 'Возрастная категория по документам'
  if (input === 'engineCapacity') return 'Объём двигателя'
  if (input === 'tnvedClassification') return 'Классификация автомобиля'
  return input
}
