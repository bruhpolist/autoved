import { formatBodyType, formatDrivetrain } from './formatters'
import type { FuelType, Vehicle } from './types'

export interface VehicleFilters {
  make?: string
  priceMax?: number | null
  fuel?: FuelType | ''
  bodyType?: string
  yearMin?: number | null
}

const EU_COUNTRIES = ['Германия', 'Польша', 'Швеция', 'Нидерланды', 'Австрия', 'Франция', 'Бельгия']
const FAMILY_MODELS = ['Toyota RAV4', 'Volkswagen Tiguan', 'Skoda Kodiaq 2.0 TDI', 'Volvo XC60', 'BMW X3 xDrive20d']

export function applyQuickVehicleFilter(vehicles: Vehicle[], key: string | null): Vehicle[] {
  if (!key) return vehicles
  if (key === 'under20k') return vehicles.filter((vehicle) => vehicle.pricing.amount < 20000)
  if (key === '20-30k') return vehicles.filter((vehicle) => vehicle.pricing.amount >= 20000 && vehicle.pricing.amount <= 30000)
  if (key === 'crossover') return vehicles.filter((vehicle) => vehicle.specification.bodyType === 'crossover')
  if (key === 'family') return vehicles.filter((vehicle) => FAMILY_MODELS.includes(`${vehicle.identity.make} ${vehicle.identity.model}`))
  if (key === '4wd') return vehicles.filter((vehicle) => vehicle.specification.drivetrain === 'all')
  if (key === 'lowmileage') return vehicles.filter((vehicle) => vehicle.specification.mileage < 100000)
  if (key === 'eu') return vehicles.filter((vehicle) => vehicle.source.country ? EU_COUNTRIES.includes(vehicle.source.country) : false)
  if (key === 'recent') return vehicles.filter((vehicle) => vehicle.identity.year >= 2021)
  return vehicles
}

export function applyVehicleFilters(vehicles: Vehicle[], filters: VehicleFilters): Vehicle[] {
  let result = vehicles
  if (filters.make) result = result.filter((vehicle) => vehicle.identity.make === filters.make)
  if (filters.priceMax) result = result.filter((vehicle) => vehicle.pricing.amount <= filters.priceMax!)
  if (filters.fuel) result = result.filter((vehicle) => vehicle.specification.fuelType === filters.fuel)
  if (filters.bodyType) result = result.filter((vehicle) => formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel) === filters.bodyType)
  if (filters.yearMin) result = result.filter((vehicle) => vehicle.identity.year >= filters.yearMin!)
  return result
}

export function applyVehicleSearch(vehicles: Vehicle[], query: string): Vehicle[] {
  if (!query.trim()) return vehicles
  const low = query.toLowerCase()
  return vehicles.filter((vehicle) => {
    const haystack = [
      vehicle.identity.make,
      vehicle.identity.model,
      vehicle.specification.engine,
      vehicle.source.country,
      formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel),
      formatDrivetrain(vehicle.specification.drivetrain),
    ].filter(Boolean).join(' ').toLowerCase()

    return haystack.includes(low) ||
      (vehicle.specification.fuelType === 'diesel' && low.includes('диз')) ||
      (vehicle.specification.fuelType === 'hybrid' && low.includes('гиб')) ||
      (vehicle.specification.drivetrain === 'all' && (low.includes('полн') || low.includes('4wd') || low.includes('awd'))) ||
      (vehicle.pricing.amount < 20000 && (low.includes('до 20') || low.includes('бюджет'))) ||
      (vehicle.pricing.amount < 30000 && low.includes('до 30'))
  })
}

export function applyVehicleSort(vehicles: Vehicle[], sort: string): Vehicle[] {
  const result = [...vehicles]
  if (sort === 'price_asc') return result.sort((a, b) => a.pricing.amount - b.pricing.amount)
  if (sort === 'price_desc') return result.sort((a, b) => b.pricing.amount - a.pricing.amount)
  if (sort === 'year_desc') return result.sort((a, b) => b.identity.year - a.identity.year)
  if (sort === 'mileage_asc') return result.sort((a, b) => a.specification.mileage - b.specification.mileage)
  return result
}
