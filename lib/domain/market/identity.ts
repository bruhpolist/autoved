import type { MarketObservation } from './types'

export function buildObservationIdentity(input: {
  providerId: string
  externalId?: string
  make?: string
  model?: string
  generation?: string
  year?: number
  priceAmount?: number
  priceCurrency?: string
  mileageKm?: number
  sourceUrl?: string
}) {
  const providerId = normalize(input.providerId)
  const externalId = normalize(input.externalId)
  if (providerId && externalId) return `${providerId}:${externalId}`

  const fingerprint = [
    providerId,
    normalize(input.make),
    normalize(input.model),
    normalize(input.generation),
    input.year ?? '',
    input.priceAmount ?? '',
    normalize(input.priceCurrency),
    input.mileageKm ?? '',
    normalize(input.sourceUrl),
  ].join('|')

  return `${providerId || 'unknown'}:fp:${hashString(fingerprint)}`
}

export function observationToListing(observation: MarketObservation) {
  return {
    id: observation.id,
    provider: observation.source.providerId,
    make: observation.vehicle.make,
    model: observation.vehicle.model,
    generation: observation.vehicle.generation,
    year: observation.vehicle.year,
    price: {
      amount: observation.price.originalAmount,
      currency: observation.price.originalCurrency,
      normalizedUsd: observation.price.normalizedUsd,
    },
    mileageKm: observation.mileageKm,
    fuelType: observation.vehicle.fuelType,
    engineCapacityCc: observation.vehicle.engineCapacityCc,
    powerHp: observation.vehicle.powerHp,
    drivetrain: observation.vehicle.drivetrain,
    transmission: observation.vehicle.transmission,
    location: observation.location,
    sellerType: observation.sellerType,
    url: observation.sourceUrl,
    publishedAt: observation.publishedAt,
    observedAt: observation.lastObservedAt,
    firstObservedAt: observation.firstObservedAt,
    lastObservedAt: observation.lastObservedAt,
    retrievalPass: observation.retrieval?.pass,
    quality: observation.quality,
  }
}

function normalize(value?: string) {
  return (value ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9:/._-]+/g, ' ').trim()
}

function hashString(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}
