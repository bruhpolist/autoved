import type { SellerConditionInput, SellerVehicleInput } from '../sell/types'
import type { VehicleMarketQuery } from './types'

export function buildVehicleMarketQuery(vehicle: SellerVehicleInput, condition?: SellerConditionInput): VehicleMarketQuery | undefined {
  if (!vehicle.makeName || !vehicle.modelName || !vehicle.vehicleYear) return undefined

  return {
    make: normalizeMarketName(vehicle.makeName),
    model: normalizeMarketName(vehicle.modelName),
    generation: normalizeMarketGeneration(vehicle.generationName, vehicle.modelName),
    year: vehicle.vehicleYear,
    engine: {
      fuelType: normalizeMarketFuelType(vehicle.fuelType),
      engineCapacityCc: vehicle.engineCapacityCc,
      powerHp: vehicle.powerHp,
    },
    drivetrain: normalizeMarketDrivetrain(vehicle.drivetrain),
    transmission: normalizeMarketTransmission(vehicle.transmission),
    mileageKm: condition?.mileageKm ?? vehicle.mileageKm,
  }
}

export function normalizeMarketFuelType(value?: string) {
  const normalized = normalizeText(value)
  if (!normalized) return undefined
  if (normalized.includes('electric')) return 'electric'
  if (normalized.includes('hybrid') && normalized.includes('diesel')) return 'diesel hybrid'
  if (normalized.includes('hybrid') && (normalized.includes('gasoline') || normalized.includes('petrol') || normalized.includes('бенз'))) return 'gasoline hybrid'
  if (normalized.includes('hybrid')) return 'hybrid'
  if (normalized.includes('diesel') || normalized.includes('диз')) return 'diesel'
  if (normalized.includes('gasoline') || normalized.includes('petrol') || normalized.includes('бенз')) return 'gasoline'
  return undefined
}

export function normalizeMarketDrivetrain(value?: string) {
  const normalized = normalizeText(value)
  if (!normalized) return undefined
  if (normalized.includes('all wheel') || normalized.includes('awd') || normalized.includes('4wd') || normalized === 'all' || normalized.includes('полный')) return 'all'
  if (normalized.includes('front wheel') || normalized.includes('fwd') || normalized === 'front' || normalized.includes('перед')) return 'front'
  if (normalized.includes('rear wheel') || normalized.includes('rwd') || normalized === 'rear' || normalized.includes('зад')) return 'rear'
  return undefined
}

export function normalizeMarketTransmission(value?: string) {
  const normalized = normalizeText(value)
  if (!normalized) return undefined
  if (normalized.includes('cvt') || normalized.includes('вариатор')) return 'cvt'
  if (normalized.includes('robot') || normalized.includes('dct') || normalized.includes('робот')) return 'robot'
  if (normalized.includes('automatic') || normalized.includes('steptronic') || normalized.includes('tiptronic') || normalized === 'auto' || normalized === 'at' || normalized.includes('автомат')) return 'automatic'
  if (normalized.includes('manual') || normalized.includes('механ')) return 'manual'
  return undefined
}

export function normalizeMarketGeneration(value?: string, modelName?: string) {
  const codes = extractGenerationCodes(value)
  const normalizedModel = normalizeText(modelName).replace(/\s+/g, '')
  const code = codes.find((candidate) => normalizeText(candidate).replace(/\s+/g, '') !== normalizedModel)
  return code
}

export function extractGenerationCodes(value?: string) {
  const normalized = normalizeText(value).toUpperCase()
  const rawCodes = normalized.match(/\b[A-ZА-Я]{1,3}\d{1,3}[A-ZА-Я]{0,2}\b/g) ?? []
  return [...new Set(rawCodes.filter((code) => code.length >= 3))]
}

export function normalizeMarketName(value: string) {
  return value
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
}

function normalizeText(value?: string) {
  return (value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim()
}
