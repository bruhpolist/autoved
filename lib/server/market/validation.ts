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
  if (!make || !model || !Number.isInteger(year) || !year || year < MIN_VEHICLE_YEAR || year > MAX_VEHICLE_YEAR) return invalid('Некорректный автомобиль')
  let yearRange:VehicleMarketQuery['yearRange']
  if(value.yearRange!==undefined){
    if(!isRecord(value.yearRange)||typeof value.yearRange.from!=='number'||typeof value.yearRange.to!=='number'||!Number.isInteger(value.yearRange.from)||!Number.isInteger(value.yearRange.to)||value.yearRange.from<MIN_VEHICLE_YEAR||value.yearRange.to>MAX_VEHICLE_YEAR||value.yearRange.from>value.yearRange.to)return invalid('Укажите корректный диапазон годов: «от» не может быть больше «до»')
    yearRange={from:value.yearRange.from,to:value.yearRange.to}
  }

  const engine = isRecord(value.engine) ? value.engine : undefined
  if(value.engine!==undefined&&!engine)return invalid('Некорректные параметры двигателя')
  for(const key of ['engineCapacityCc','powerHp'] as const){if(engine?.[key]!==undefined&&(typeof engine[key]!=='number'||!Number.isFinite(engine[key])||Number(engine[key])<=0))return invalid('Некорректные параметры двигателя')}
  if(engine?.fuelType!==undefined&&!['gasoline','diesel','hybrid','gasoline hybrid','diesel hybrid','electric','gasoline lpg','gasoline methane'].includes(String(engine.fuelType)))return invalid('Неизвестный тип топлива')
  if(value.drivetrain!==undefined&&value.drivetrain!==''&&!['all','front','rear'].includes(String(value.drivetrain)))return invalid('Неизвестный тип привода')
  if(value.transmission!==undefined&&value.transmission!==''&&!['automatic','manual','robot','cvt'].includes(String(value.transmission)))return invalid('Неизвестный тип КПП')
  const mileageKm = optionalNumber(value.mileageKm)
  if (mileageKm !== undefined && mileageKm < 0) return invalid('Некорректный пробег')

  return {
    ok: true,
    value: {
      make,
      model,
      generation: optionalString(value.generation, 160),
      year,
      yearRange,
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
