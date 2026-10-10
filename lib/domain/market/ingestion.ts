import type { ExchangeRateSnapshot } from '../calculators/import'
import { MAX_VEHICLE_YEAR, MIN_VEHICLE_YEAR } from '../vehicles/taxonomy/repository'
import { normalizeMarketPrice } from './fx'
import { buildObservationIdentity } from './identity'
import type { MarketObservation, MarketSellerType } from './types'

export interface MarketObservationIngestionResult {
  ok: boolean
  observations: MarketObservation[]
  errors: Array<{ index: number; error: string }>
  diagnostics: {
    providerId?: string
    importedAt?: string
    inputCount: number
    acceptedCount: number
    rejectedCount: number
    fxUnavailableCount: number
  }
}

const sellerTypes = new Set(['private', 'dealer', 'unknown'])
export const MAX_MARKET_IMPORT_LISTINGS = 1000

export function parseMarketObservationImport(value: unknown, exchangeRates?: ExchangeRateSnapshot): MarketObservationIngestionResult {
  if (!isRecord(value)) return emptyResult('Некорректный JSON')
  const providerId = stringValue(value.providerId, 2, 80)
  const importedAt = isoString(value.importedAt) ?? new Date().toISOString()
  const listings = Array.isArray(value.listings) ? value.listings : []
  if (!providerId) return emptyResult('Некорректный providerId', listings.length)
  if (listings.length > MAX_MARKET_IMPORT_LISTINGS) {
    return emptyResult(`Слишком много объявлений в одном пакете: максимум ${MAX_MARKET_IMPORT_LISTINGS}`, listings.length)
  }

  const observations: MarketObservation[] = []
  const errors: MarketObservationIngestionResult['errors'] = []
  let fxUnavailableCount = 0

  listings.forEach((item, index) => {
    const parsed = parseListing(item, providerId, importedAt, exchangeRates)
    if ('observation' in parsed) {
      observations.push(parsed.observation)
      if (parsed.fxUnavailable) fxUnavailableCount += 1
    } else {
      errors.push({ index, error: parsed.error })
    }
  })

  return {
    ok: errors.length === 0,
    observations,
    errors,
    diagnostics: {
      providerId,
      importedAt,
      inputCount: listings.length,
      acceptedCount: observations.length,
      rejectedCount: errors.length,
      fxUnavailableCount,
    },
  }
}

function parseListing(value: unknown, providerId: string, importedAt: string, exchangeRates?: ExchangeRateSnapshot): { observation: MarketObservation; fxUnavailable: boolean } | { error: string } {
  if (!isRecord(value)) return { error: 'Запись должна быть объектом' }
  const externalId = optionalString(value.externalId, 160)
  const make = stringValue(value.make, 1, 80)
  const model = stringValue(value.model, 1, 100)
  const year = numberValue(value.year)
  const originalAmount = numberValue(value.price)
  const originalCurrency = stringValue(value.currency, 2, 8)?.toUpperCase()
  const mileageKm = optionalNumber(value.mileageKm)
  if (!make || !model) return { error: 'Пустые make/model' }
  if (!year || year < MIN_VEHICLE_YEAR || year > MAX_VEHICLE_YEAR) return { error: 'Некорректный год' }
  if (!originalAmount || originalAmount <= 0) return { error: 'Некорректная цена' }
  if (!originalCurrency) return { error: 'Некорректная валюта' }
  if (mileageKm !== undefined && mileageKm < 0) return { error: 'Некорректный пробег' }

  const normalized = normalizeMarketPrice(originalAmount, originalCurrency, exchangeRates)
  const firstObservedAt = isoString(value.firstObservedAt) ?? isoString(value.observedAt) ?? importedAt
  const lastObservedAt = isoString(value.lastObservedAt) ?? isoString(value.observedAt) ?? importedAt
  const sourceUrl = optionalUrl(value.sourceUrl)
  const id = buildObservationIdentity({
    providerId,
    externalId,
    make,
    model,
    generation: optionalString(value.generation, 160),
    year,
    priceAmount: originalAmount,
    priceCurrency: originalCurrency,
    mileageKm,
    sourceUrl,
  })

  return {
    observation: {
      id,
      source: { providerId, externalId },
      vehicle: {
        make,
        model,
        generation: optionalString(value.generation, 160),
        year,
        fuelType: optionalString(value.fuelType, 80),
        engineCapacityCc: optionalNumber(value.engineCapacityCc),
        powerHp: optionalNumber(value.powerHp),
        drivetrain: optionalString(value.drivetrain, 80),
        transmission: optionalString(value.transmission, 80),
      },
      price: {
        originalAmount,
        originalCurrency,
        normalizedUsd: normalized.normalizedUsd,
        fxSnapshotDate: normalized.fxSnapshotDate,
      },
      mileageKm,
      sellerType: sellerType(value.sellerType),
      location: optionalString(value.location, 120),
      sourceUrl,
      firstObservedAt,
      lastObservedAt,
      publishedAt: isoString(value.publishedAt),
    },
    fxUnavailable: normalized.normalizedUsd === undefined,
  }
}

function emptyResult(error: string, inputCount = 0): MarketObservationIngestionResult {
  return {
    ok: false,
    observations: [],
    errors: [{ index: -1, error }],
    diagnostics: { inputCount, acceptedCount: 0, rejectedCount: inputCount, fxUnavailableCount: 0 },
  }
}

function sellerType(value: unknown): MarketSellerType | undefined {
  return typeof value === 'string' && sellerTypes.has(value) ? value as MarketSellerType : undefined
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

function isoString(value: unknown) {
  if (typeof value !== 'string') return undefined
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined
}

function optionalUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}
