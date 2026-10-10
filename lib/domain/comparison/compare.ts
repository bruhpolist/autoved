import { calculateOwnership } from '@/lib/domain/calculators/ownership'
import {
  formatBodyType,
  formatDrivetrain,
  formatFuelType,
  formatMileage,
  formatVehiclePrice,
} from '@/lib/domain/vehicles/formatters'
import { getVehicleByIdOrSlug } from '@/lib/domain/vehicles/repository'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import type { CompareScenario, ComparisonDifference, VehicleTradeoff } from './types'

export function parseCompareIds(ids: string | string[] | undefined): string[] {
  const raw = Array.isArray(ids) ? ids.join(',') : ids ?? ''
  const unique: string[] = []
  raw.split(',').map((item) => item.trim()).filter(Boolean).forEach((id) => {
    if (!unique.includes(id)) unique.push(id)
  })
  return unique.slice(0, 3)
}

export function getVehiclesForComparison(ids: string[]): Vehicle[] {
  return ids
    .map((id) => getVehicleByIdOrSlug(id))
    .filter(Boolean) as Vehicle[]
}

export function buildCompareUrl(vehicles: Vehicle[]) {
  return `/compare?ids=${vehicles.map((vehicle) => vehicle.slug).join(',')}`
}

export function getOwnershipEstimate(vehicle: Vehicle, scenario: CompareScenario) {
  const annualKm = scenario.annualMileage === '10k' ? 10000 : scenario.annualMileage === '30k' ? 30000 : 20000
  const cityPct = scenario.environment === 'city' ? 80 : scenario.environment === 'highway' ? 25 : 60
  return calculateOwnership(vehicle.pricing.amount, vehicle.specification.fuelType, annualKm, cityPct)
}

export function getQuickDifferences(vehicles: Vehicle[], scenario: CompareScenario): ComparisonDifference[] {
  const differences: ComparisonDifference[] = []
  const addIfDifferent = (label: string, values: string[], note?: string) => {
    if (new Set(values).size > 1) differences.push({ label, values, note })
  }

  addIfDifferent('Цена покупки', vehicles.map(formatVehiclePrice), getPriceNote(vehicles))
  addIfDifferent('Год', vehicles.map((vehicle) => String(vehicle.identity.year)))
  addIfDifferent('Пробег', vehicles.map((vehicle) => formatMileage(vehicle.specification.mileage)), getMileageNote(vehicles))
  addIfDifferent('Топливо', vehicles.map((vehicle) => formatFuelType(vehicle.specification.fuelType)))
  addIfDifferent('Привод', vehicles.map((vehicle) => formatDrivetrain(vehicle.specification.drivetrain)))
  addIfDifferent('Кузов', vehicles.map((vehicle) => formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel)))
  addIfDifferent('Оценка владения', vehicles.map((vehicle) => `${getOwnershipEstimate(vehicle, scenario).total} BYN/мес.`))
  return differences.slice(0, 6)
}

export function getVehicleTradeoffs(vehicles: Vehicle[]): VehicleTradeoff[] {
  const minPrice = Math.min(...vehicles.map((vehicle) => vehicle.pricing.amount))
  const minMileage = Math.min(...vehicles.map((vehicle) => vehicle.specification.mileage))

  return vehicles.map((vehicle) => {
    const statements: string[] = []
    if (vehicle.pricing.amount === minPrice) statements.push('Ниже цена покупки среди выбранных автомобилей.')
    else statements.push(`На $${(vehicle.pricing.amount - minPrice).toLocaleString('ru-RU')} выше минимальной цены в сравнении.`)

    if (vehicle.specification.mileage === minMileage) statements.push('Меньше пробег среди выбранных автомобилей.')
    else statements.push(`На ${(vehicle.specification.mileage - minMileage).toLocaleString('ru-RU')} км больше минимального пробега в сравнении.`)

    if (vehicle.specification.drivetrain === 'all') statements.push('Есть полный привод.')
    if (vehicle.inspection?.summary) statements.push('Есть опубликованная информация об осмотре.')

    return { vehicleId: vehicle.id, statements }
  })
}

function getPriceNote(vehicles: Vehicle[]) {
  const amounts = vehicles.map((vehicle) => vehicle.pricing.amount)
  const diff = Math.max(...amounts) - Math.min(...amounts)
  return diff > 0 ? `Разница между минимальной и максимальной ценой: $${diff.toLocaleString('ru-RU')}` : undefined
}

function getMileageNote(vehicles: Vehicle[]) {
  const mileages = vehicles.map((vehicle) => vehicle.specification.mileage)
  const diff = Math.max(...mileages) - Math.min(...mileages)
  return diff > 0 ? `Разница по пробегу: ${diff.toLocaleString('ru-RU')} км` : undefined
}
