import { calculateOwnership } from '@/lib/domain/calculators/ownership'
import { assessVehicleFit } from '@/lib/domain/vehicles/fit'
import {
  formatBodyType,
  formatDrivetrain,
  formatFuelType,
  formatMileage,
  formatTransmission,
  formatVehiclePrice,
} from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import {
  getAnnualKm,
  getCityPercent,
} from './questionnaire'
import type {
  SelectionProfile,
  VehicleRecommendation,
  SelectionResult,
} from './types'

interface ConstraintEvaluation {
  matched: string[]
  unmet: string[]
}

export function recommendVehicles(profile: SelectionProfile, inventory: Vehicle[], limit = 4): SelectionResult {
  const evaluated = inventory.map((vehicle) => buildRecommendation(vehicle, profile))
  const exact = evaluated
    .filter((recommendation) => recommendation.unmetRequirements.length === 0)
    .sort(sortRecommendations)
  const nearMatches = evaluated
    .filter((recommendation) => recommendation.unmetRequirements.length > 0)
    .map((recommendation) => ({ ...recommendation, isNearMatch: true }))
    .sort(sortRecommendations)

  return {
    recommendations: exact.slice(0, limit),
    nearMatches: exact.length > 0 ? [] : nearMatches.slice(0, limit),
    rejectedConstraintSummary: summarizeRejectedConstraints(nearMatches),
    inventoryCount: inventory.length,
  }
}

function buildRecommendation(vehicle: Vehicle, profile: SelectionProfile): VehicleRecommendation {
  const constraints = evaluateConstraints(vehicle, profile)
  const ownershipEstimate = calculateOwnership(
    vehicle.pricing.amount,
    vehicle.specification.fuelType,
    getAnnualKm(profile.annualMileage),
    getCityPercent(profile.environment)
  )
  const score = scoreVehicle(vehicle, profile, ownershipEstimate.total, constraints)
  const reasons = buildReasons(vehicle, profile, constraints, ownershipEstimate.total)
  const considerations = buildConsiderations(vehicle, profile, ownershipEstimate.total, constraints)

  return {
    vehicle,
    reasons,
    considerations,
    matchedRequirements: constraints.matched,
    unmetRequirements: constraints.unmet,
    ownershipEstimate,
    internalScore: score,
    isNearMatch: constraints.unmet.length > 0,
  }
}

function evaluateConstraints(vehicle: Vehicle, profile: SelectionProfile): ConstraintEvaluation {
  const matched: string[] = []
  const unmet: string[] = []
  const spec = vehicle.specification

  if (vehicle.pricing.amount <= profile.budget.max) {
    matched.push(`Укладывается в бюджет ${formatVehiclePrice(vehicle)} при лимите $${profile.budget.max.toLocaleString('ru-RU')}.`)
  } else {
    unmet.push(`Бюджет до $${profile.budget.max.toLocaleString('ru-RU')} — цена ${formatVehiclePrice(vehicle)}.`)
  }

  if (profile.requirements.drivetrain) {
    if (spec.drivetrain === profile.requirements.drivetrain) {
      matched.push(`${formatDrivetrain(spec.drivetrain)} соответствует обязательному требованию.`)
    } else {
      unmet.push(`Требуется ${formatDrivetrain(profile.requirements.drivetrain).toLowerCase()} — у автомобиля ${formatDrivetrain(spec.drivetrain).toLowerCase()}.`)
    }
  }

  if (profile.requirements.transmission) {
    if (spec.transmission === profile.requirements.transmission) {
      matched.push(`${formatTransmission(spec.transmission, spec.transmissionLabel)} соответствует обязательному требованию по КПП.`)
    } else {
      unmet.push(`Требуется ${formatTransmission(profile.requirements.transmission).toLowerCase()} — указано ${formatTransmission(spec.transmission, spec.transmissionLabel).toLowerCase()}.`)
    }
  }

  if (profile.requirements.bodyTypes?.length) {
    if (spec.bodyType && profile.requirements.bodyTypes.includes(spec.bodyType)) {
      matched.push(`${formatBodyType(spec.bodyType, spec.bodyTypeLabel)} соответствует обязательному кузову.`)
    } else {
      unmet.push(`Кузов не соответствует обязательному требованию: ${formatBodyType(spec.bodyType, spec.bodyTypeLabel)}.`)
    }
  }

  if (profile.requirements.fuelTypes?.length) {
    if (profile.requirements.fuelTypes.includes(spec.fuelType)) {
      matched.push(`${formatFuelType(spec.fuelType)} соответствует обязательному типу топлива.`)
    } else {
      unmet.push(`Топливо не соответствует обязательному требованию: ${formatFuelType(spec.fuelType)}.`)
    }
  }

  if (profile.requirements.minimumYear) {
    if (vehicle.identity.year >= profile.requirements.minimumYear) {
      matched.push(`Год ${vehicle.identity.year} соответствует требованию от ${profile.requirements.minimumYear}.`)
    } else {
      unmet.push(`Требуется год от ${profile.requirements.minimumYear} — автомобиль ${vehicle.identity.year} года.`)
    }
  }

  if (profile.requirements.maximumMileage) {
    if (spec.mileage <= profile.requirements.maximumMileage) {
      matched.push(`Пробег ${formatMileage(spec.mileage)} ниже указанного максимума.`)
    } else {
      unmet.push(`Требуется пробег до ${formatMileage(profile.requirements.maximumMileage)} — у автомобиля ${formatMileage(spec.mileage)}.`)
    }
  }

  return { matched, unmet }
}

function scoreVehicle(vehicle: Vehicle, profile: SelectionProfile, monthlyOwnership: number, constraints: ConstraintEvaluation) {
  let score = 0
  const spec = vehicle.specification
  const budgetHeadroom = profile.budget.max - vehicle.pricing.amount

  if (budgetHeadroom >= 0) {
    score += 26
    if (profile.budget.target) {
      const distance = Math.abs(vehicle.pricing.amount - profile.budget.target)
      score += Math.max(0, 14 - distance / 1200)
    }
    if (budgetHeadroom >= 1500) score += 4
  } else {
    score -= Math.min(30, Math.abs(budgetHeadroom) / 700)
  }

  if ((profile.usage === 'family' || profile.usage === 'frequentTrips') && (spec.bodyType === 'crossover' || spec.bodyType === 'wagon')) score += 14
  if (profile.usage === 'solo' && (spec.bodyType === 'hatchback' || spec.bodyType === 'sedan')) score += 8
  if (profile.environment === 'city' && spec.fuelType === 'hybrid') score += 12
  if (profile.environment === 'city' && spec.bodyType === 'hatchback') score += 6
  if (profile.environment === 'highway' && (spec.fuelType === 'diesel' || spec.bodyType === 'sedan')) score += 9
  if (profile.environment === 'mixed' && spec.drivetrain === 'all') score += 8

  if (profile.priorities.includes('economy')) {
    if (spec.fuelType === 'diesel' || spec.fuelType === 'hybrid') score += 12
    score += Math.max(0, 10 - monthlyOwnership / 130)
  }
  if (profile.priorities.includes('practicality') && (spec.bodyType === 'crossover' || spec.bodyType === 'wagon')) score += 12
  if (profile.priorities.includes('comfort') && (spec.bodyType === 'crossover' || spec.bodyType === 'sedan')) score += 8
  if (profile.priorities.includes('dynamics') && (spec.power ?? 0) >= 180) score += 8

  score += Math.max(0, vehicle.identity.year - 2018) * 1.5
  score += Math.max(0, 110000 - spec.mileage) / 17000
  score += constraints.matched.length * 4
  score -= constraints.unmet.length * 14

  return Math.round(score * 10) / 10
}

function buildReasons(vehicle: Vehicle, profile: SelectionProfile, constraints: ConstraintEvaluation, monthlyOwnership: number) {
  const reasons: string[] = []
  const spec = vehicle.specification
  const budgetHeadroom = profile.budget.max - vehicle.pricing.amount
  const fit = assessVehicleFit(vehicle, {
    annualMileage: profile.annualMileage === 'under10k' ? '10k' : profile.annualMileage === 'over30k' ? '30k' : '20k',
    environment: profile.environment,
    usage: profile.usage === 'frequentTrips' ? 'travel' : profile.usage,
    priority: profile.priorities[0] ?? 'practicality',
  })

  if (budgetHeadroom >= 0) {
    reasons.push(`Укладывается в бюджет с запасом около $${budgetHeadroom.toLocaleString('ru-RU')}.`)
  }
  if ((profile.usage === 'family' || profile.usage === 'frequentTrips') && (spec.bodyType === 'crossover' || spec.bodyType === 'wagon')) {
    reasons.push(`${formatBodyType(spec.bodyType, spec.bodyTypeLabel)} подходит под выбранный сценарий использования.`)
  }
  if (profile.environment === 'mixed' && spec.drivetrain === 'all') {
    reasons.push('Полный привод уместен для смешанных поездок и выездов за город.')
  }
  if (profile.environment === 'city' && spec.fuelType === 'hybrid') {
    reasons.push('Гибридный двигатель хорошо сочетается с городским режимом.')
  }
  if (profile.environment === 'highway' && spec.fuelType === 'diesel') {
    reasons.push('Дизельный двигатель уместен при регулярной трассе и большом пробеге.')
  }
  if (profile.priorities.includes('economy')) {
    reasons.push(`Расчётная стоимость владения: около ${monthlyOwnership} BYN/мес.`)
  }
  constraints.matched.slice(0, 2).forEach((item) => reasons.push(item))
  fit.reasons.slice(0, 2).forEach((item) => reasons.push(item))

  return unique(reasons).slice(0, 5)
}

function buildConsiderations(vehicle: Vehicle, profile: SelectionProfile, monthlyOwnership: number, constraints: ConstraintEvaluation) {
  const considerations: string[] = []
  const spec = vehicle.specification
  const budgetHeadroom = profile.budget.max - vehicle.pricing.amount

  constraints.unmet.forEach((item) => considerations.push(`Не соответствует требованию: ${item}`))

  if (budgetHeadroom >= 0 && budgetHeadroom < 1500) {
    considerations.push('Цена близка к верхней границе бюджета.')
  }
  if (profile.environment === 'city' && spec.fuelType === 'diesel') {
    considerations.push('Для коротких городских поездок дизель стоит оценить особенно внимательно.')
  }
  if (profile.usage === 'family' && spec.bodyType === 'sedan') {
    considerations.push('Для семейного сценария отдельно проверьте удобство багажника и второго ряда.')
  }
  if (profile.priorities.includes('economy') && monthlyOwnership > 900) {
    considerations.push('Расчётная стоимость владения выше части более простых вариантов.')
  }
  vehicle.content.considerations?.forEach((item) => considerations.push(item))

  return unique(considerations).slice(0, 5)
}

function summarizeRejectedConstraints(nearMatches: VehicleRecommendation[]) {
  const counts = new Map<string, number>()
  nearMatches.forEach((recommendation) => {
    recommendation.unmetRequirements.forEach((item) => {
      const key = item.split('—')[0].trim()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
  })

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label]) => label)
}

function sortRecommendations(a: VehicleRecommendation, b: VehicleRecommendation) {
  if (b.internalScore !== a.internalScore) return b.internalScore - a.internalScore
  if (a.vehicle.pricing.amount !== b.vehicle.pricing.amount) return a.vehicle.pricing.amount - b.vehicle.pricing.amount
  return a.vehicle.slug.localeCompare(b.vehicle.slug)
}

function unique(items: string[]) {
  return [...new Set(items.filter(Boolean))]
}
