import { MAX_VEHICLE_YEAR, MIN_VEHICLE_YEAR } from '../../domain/vehicles/taxonomy/repository'
import type { MarketValuation, VehicleMarketQuery } from '../../domain/market/types'

export type MarketQueryValidationResult =
  | { ok: true; value: VehicleMarketQuery }
  | { ok: false; status: number; error: string }

export function validateVehicleMarketQuery(value: unknown): MarketQueryValidationResult {
  if (!isRecord(value)) return invalid('Некорректный запрос')
  const make = stringValue(value.make, 1, 80)
  const model = stringValue(value.model, 1, 100)
  const year = numberValue(value.year)
  if (!make || !model || !year || year < MIN_VEHICLE_YEAR || year > MAX_VEHICLE_YEAR) return invalid('Некорректный автомобиль')

  const engine = isRecord(value.engine) ? value.engine : undefined
  const mileageKm = optionalNumber(value.mileageKm)
  if (mileageKm !== undefined && mileageKm < 0) return invalid('Некорректный пробег')

  return {
    ok: true,
    value: {
      make,
      model,
      generation: optionalString(value.generation, 160),
      year,
      engine: engine ? {
        fuelType: optionalString(engine.fuelType, 80),
        engineCapacityCc: optionalPositiveNumber(engine.engineCapacityCc),
        powerHp: optionalPositiveNumber(engine.powerHp),
      } : undefined,
      drivetrain: optionalString(value.drivetrain, 80),
      transmission: optionalString(value.transmission, 80),
      mileageKm,
    },
  }
}

export function toCustomerSafeMarketValuation(value: MarketValuation) {
  if (value.status === 'available') {
    return {
      status: 'available' as const,
      range: value.range,
      median: value.median,
      comparableCount: value.comparableCount,
      confidence: value.confidence,
      querySpecificity: value.diagnostics.querySpecificity,
      evaluatedAt: value.evaluatedAt,
      freshness: value.freshness,
    }
  }
  return {
    status: 'insufficient_data' as const,
    evaluatedAt: value.evaluatedAt,
  }
}

function invalid(error: string): MarketQueryValidationResult {
  return { ok: false, status: 400, error }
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

function numberValue(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function optionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined
  return numberValue(value)
}

function optionalPositiveNumber(value: unknown) {
  const number = optionalNumber(value)
  return number !== undefined && number > 0 ? number : undefined
}
