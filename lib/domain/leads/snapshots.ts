import type { CompareScenario } from '../comparison/types'
import type { SelectionProfile, SelectionResult } from '../selection/types'
import {
  bodyTypeOptions,
  drivetrainOptions,
  environmentOptions,
  fuelTypeOptions,
  mileageOptions,
  priorityOptions,
  transmissionOptions,
  usageOptions,
} from '../selection/questionnaire'
import {
  formatDrivetrain,
  formatFuelType,
  formatTransmission,
  formatVehicleTitle,
} from '../vehicles/formatters'
import type { Vehicle } from '../vehicles/types'
import { buildVehicleMarketQuery } from '../market/query'
import { createNoProviderMarketValuation } from '../market/valuation'
import { evaluateOfferReadiness } from '../offers/readiness'
import { evaluateSellerValuationReadiness } from '../valuation/evaluate'
import type { SellerConditionInput, SellerIntentInput, SellerVehicleInput } from '../sell/types'
import type { LeadMarketValuation } from '../valuation/types'
import type { CompareLeadSnapshot, SelectionLeadSnapshot, SellLeadSnapshot, VehicleLeadSnapshot } from './types'

export function createVehicleLeadSnapshot(vehicle: Vehicle): VehicleLeadSnapshot {
  return {
    source: 'vehicle_detail',
    leadIntent: 'buy',
    capturedAt: new Date().toISOString(),
    vehicle: {
      vehicleId: vehicle.id,
      slug: vehicle.slug,
      title: formatVehicleTitle(vehicle),
      year: vehicle.identity.year,
      price: vehicle.pricing.amount,
      currency: vehicle.pricing.currency,
      mileage: vehicle.specification.mileage,
      engine: vehicle.specification.engine,
      fuelType: formatFuelType(vehicle.specification.fuelType),
      drivetrain: formatDrivetrain(vehicle.specification.drivetrain),
      transmission: formatTransmission(vehicle.specification.transmission, vehicle.specification.transmissionLabel),
      availability: vehicle.availability.location ? `В наличии · ${vehicle.availability.location}` : vehicle.availability.status,
      sourceCountry: vehicle.source.country,
    },
  }
}

export function createSelectionLeadSnapshot(profile: SelectionProfile, result: SelectionResult): SelectionLeadSnapshot {
  const shown = result.recommendations.length ? result.recommendations : result.nearMatches
  return {
    source: 'vehicle_selection',
    leadIntent: 'selection',
    capturedAt: new Date().toISOString(),
    profile: {
      budgetMax: profile.budget.max,
      budgetTarget: profile.budget.target,
      currency: profile.budget.currency,
      usage: label(usageOptions, profile.usage),
      annualMileage: label(mileageOptions, profile.annualMileage),
      environment: label(environmentOptions, profile.environment),
      priorities: profile.priorities.map((priority) => label(priorityOptions, priority)),
      requirements: buildSelectionRequirements(profile),
      openToImport: profile.preferences.openToImport,
    },
    recommendations: shown.map(({ vehicle, isNearMatch }) => ({
      vehicleId: vehicle.id,
      slug: vehicle.slug,
      title: formatVehicleTitle(vehicle),
      year: vehicle.identity.year,
      price: vehicle.pricing.amount,
      currency: vehicle.pricing.currency,
      isNearMatch,
    })),
    exactMatchesFound: result.recommendations.length > 0,
    importFallbackSuggested: result.recommendations.length === 0 || profile.preferences.openToImport,
  }
}

export function createCompareLeadSnapshot(vehicles: Vehicle[], scenario: CompareScenario): CompareLeadSnapshot {
  return {
    source: 'vehicle_compare',
    leadIntent: 'consultation',
    capturedAt: new Date().toISOString(),
    scenario: {
      annualMileage: scenario.annualMileage === '10k' ? '10 000 км' : scenario.annualMileage === '30k' ? '30 000+ км' : '10–25 000 км',
      environment: scenario.environment === 'city' ? 'Город' : scenario.environment === 'highway' ? 'Трасса' : 'Смешанно',
      usage: scenario.usage === 'solo' ? 'Один' : scenario.usage === 'couple' ? 'Пара' : scenario.usage === 'travel' ? 'Частые поездки' : 'Семья',
      priority: scenario.priority === 'comfort' ? 'Комфорт' : scenario.priority === 'economy' ? 'Экономичность' : scenario.priority === 'dynamics' ? 'Динамика' : 'Практичность',
    },
    vehicles: vehicles.slice(0, 3).map((vehicle) => ({
      vehicleId: vehicle.id,
      slug: vehicle.slug,
      title: formatVehicleTitle(vehicle),
      year: vehicle.identity.year,
      price: vehicle.pricing.amount,
      currency: vehicle.pricing.currency,
    })),
  }
}

export function createSellLeadSnapshot(input: {
  vehicle: SellerVehicleInput
  condition: SellerConditionInput
  sellerIntent: SellerIntentInput
  marketValuation?: LeadMarketValuation
}): SellLeadSnapshot {
  const vehicle = compactSellerVehicle(input.vehicle)
  const condition = compactSellerCondition(input.condition)
  const sellerIntent = compactSellerIntent(input.sellerIntent)
  const marketQuery = buildVehicleMarketQuery(vehicle, condition)
  const market = input.marketValuation ?? (marketQuery ? createNoProviderMarketValuation() : undefined)
  const valuation = {
    ...evaluateSellerValuationReadiness({ vehicle, condition, sellerIntent }),
    market,
    offerReadiness: evaluateOfferReadiness({
      vehicle,
      condition,
      sellerIntent,
      marketValuation: market,
    }),
  }

  return {
    source: 'sell_vehicle',
    leadIntent: 'sell',
    capturedAt: new Date().toISOString(),
    vehicle,
    condition,
    sellerIntent,
    valuation,
  }
}

function buildSelectionRequirements(profile: SelectionProfile) {
  return [
    ...(profile.requirements.bodyTypes?.map((value) => `Кузов: ${label(bodyTypeOptions, value)}`) ?? []),
    ...(profile.requirements.fuelTypes?.map((value) => `Топливо: ${label(fuelTypeOptions, value)}`) ?? []),
    profile.requirements.drivetrain ? `Привод: ${label(drivetrainOptions, profile.requirements.drivetrain)}` : undefined,
    profile.requirements.transmission ? `КПП: ${label(transmissionOptions, profile.requirements.transmission)}` : undefined,
    profile.requirements.minimumYear ? `Год от ${profile.requirements.minimumYear}` : undefined,
    profile.requirements.maximumMileage ? `Пробег до ${profile.requirements.maximumMileage.toLocaleString('ru-RU')} км` : undefined,
  ].filter(Boolean) as string[]
}

function label<T extends string | number>(options: Array<{ value: T; label: string }>, value: T) {
  return options.find((option) => option.value === value)?.label ?? String(value)
}

function clean(value?: string) {
  const trimmed = value?.trim()
  return trimmed || undefined
}

function compactSellerVehicle(vehicle: SellerVehicleInput): SellLeadSnapshot['vehicle'] {
  return {
    makeId: clean(vehicle.makeId),
    makeName: clean(vehicle.makeName),
    modelId: clean(vehicle.modelId),
    modelName: clean(vehicle.modelName),
    vehicleYear: vehicle.vehicleYear,
    generationId: clean(vehicle.generationId),
    generationName: clean(vehicle.generationName),
    engineVariantId: clean(vehicle.engineVariantId),
    engineLabel: clean(vehicle.engineLabel),
    fuelType: clean(vehicle.fuelType),
    engineCapacityCc: vehicle.engineCapacityCc,
    powerHp: vehicle.powerHp,
    drivetrain: clean(vehicle.drivetrain),
    transmission: clean(vehicle.transmission),
    manualVehicleConfiguration: vehicle.manualVehicleConfiguration || undefined,
    comment: clean(vehicle.comment),
  }
}

function compactSellerCondition(condition: SellerConditionInput): SellLeadSnapshot['condition'] {
  return {
    mileageKm: condition.mileageKm,
    mechanicalCondition: condition.mechanicalCondition,
    bodyCondition: condition.bodyCondition,
    seriousAccidentHistory: condition.seriousAccidentHistory,
    documentsStatus: condition.documentsStatus,
  }
}

function compactSellerIntent(sellerIntent: SellerIntentInput): SellLeadSnapshot['sellerIntent'] {
  return {
    type: sellerIntent.type,
    desiredVehicleText: clean(sellerIntent.desiredVehicleText),
  }
}
