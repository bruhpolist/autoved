import type { ComparableFactStatus, ComparableListingMatch, ComparableSelectionResult, MarketListing, VehicleMarketQuery } from './types'
import {marketYearRange,strictMarketRejectionReasons} from './filters'

export const ENGINE_CAPACITY_TOLERANCE_CC = 250
export const ENGINE_POWER_TOLERANCE_HP = 35

export function selectComparableListings(query: VehicleMarketQuery, listings: MarketListing[]): ComparableSelectionResult {
  const accepted: ComparableListingMatch[] = []
  const rejected: ComparableSelectionResult['rejectedListings'] = []

  listings.forEach((listing) => {
    const result = evaluateComparable(query, listing)
    if ('match' in result) accepted.push(result.match)
    else rejected.push({ listing, reasons: result.reasons })
  })

  const comparableListings = accepted.sort((a, b) => a.score - b.score)
  const levels = new Set(comparableListings.map((match) => match.level))
  const matchQuality = comparableListings.length >= 8 && levels.has('A')
    ? 'strong'
    : comparableListings.length >= 4 && (levels.has('A') || levels.has('B'))
      ? 'usable'
      : comparableListings.length > 0
        ? 'weak'
        : 'none'

  return {
    comparableListings,
    rejectedListings: rejected,
    matchQuality,
    reasons: buildSelectionReasons(comparableListings, rejected.length),
  }
}

export function summarizeComparableSelection(selection: ComparableSelectionResult) {
  const matchLevels = { A: 0, B: 0, C: 0 }
  selection.comparableListings.forEach((match) => {
    matchLevels[match.level] += 1
  })
  return {
    candidateCount: selection.comparableListings.length + selection.rejectedListings.length,
    comparableCount: selection.comparableListings.length,
    rejectedCount: selection.rejectedListings.length,
    matchLevels,
    rejectionReasonCounts: countReasons(selection.rejectedListings.flatMap((entry) => entry.reasons)),
    attributeCoverage: buildComparableAttributeCoverage(selection.comparableListings),
  }
}

export function calculateMileageDistance(queryMileage?: number, listingMileage?: number) {
  if (queryMileage === undefined || listingMileage === undefined) return undefined
  const distanceKm = Math.abs(queryMileage - listingMileage)
  const base = Math.max(queryMileage, 1)
  return {
    distanceKm,
    ratio: distanceKm / base,
  }
}

function countReasons(reasons: string[]) {
  return reasons.reduce<Record<string, number>>((counts, reason) => {
    counts[reason] = (counts[reason] ?? 0) + 1
    return counts
  }, {})
}

function buildComparableAttributeCoverage(matches: ComparableListingMatch[]) {
  const denominator = Math.max(matches.length, 1)
  const count = (predicate: (match: ComparableListingMatch) => boolean) => matches.filter(predicate).length / denominator
  return {
    generation: count((match) => match.diagnostics.sameGeneration !== 'unknown'),
    fuel: count((match) => match.diagnostics.fuelMatch !== 'unknown'),
    engineCapacity: count((match) => match.diagnostics.engineCapacityDistanceCc !== undefined),
    power: count((match) => match.diagnostics.powerDistanceHp !== undefined),
    drivetrain: count((match) => match.diagnostics.drivetrainMatch !== 'unknown'),
    transmission: count((match) => match.diagnostics.transmissionMatch !== 'unknown'),
    mileage: count((match) => match.diagnostics.mileageRelevance !== 'unknown'),
  }
}

function evaluateComparable(query: VehicleMarketQuery, listing: MarketListing): { match: ComparableListingMatch } | { reasons: string[] } {
  if(query.matchMode==='strict'){
    const reasons=strictMarketRejectionReasons(query,listing)
    if(reasons.length)return {reasons}
  }
  if(query.yearRange){const range=marketYearRange(query);if(listing.year<range.from||listing.year>range.to)return {reasons:['Год вне выбранного диапазона']}}
  const reasons: string[] = []
  if (!sameText(query.make, listing.make)) reasons.push('Другая марка')
  if (!sameText(query.model, listing.model)) reasons.push('Другая модель')
  if (reasons.length) return { reasons }

  const listingGenerationKnown = Boolean(listing.generation)
  const generationMatched = Boolean(query.generation && listing.generation && (query.matchMode==='strict'||sameText(query.generation, listing.generation)))
  if (query.generation && listingGenerationKnown && !generationMatched) {
    return { reasons: ['Другое поколение'] }
  }
  const generationCompatible = generationMatched || !query.generation || !listingGenerationKnown

  const yearDistance = Math.abs(query.year - listing.year)
  if (!query.yearRange&&yearDistance > 5) return { reasons: ['Слишком далёкий год выпуска'] }

  const fuelMatch = query.matchMode==='strict'&&query.engine?.fuelType?'match':factTextMatch(query.engine?.fuelType, listing.fuelType, fuelGroup)
  if (fuelMatch === 'mismatch') return { reasons: ['Другой тип силовой установки'] }

  const engineMatched = query.matchMode==='strict'?(query.engine?.engineCapacityCc||query.engine?.powerHp||query.engine?.fuelType?'match':'unknown'):engineMatchStatus(query, listing)
  const drivetrainMatched = factTextMatch(query.drivetrain, listing.drivetrain)
  const transmissionMatched = factTextMatch(query.transmission, listing.transmission)
  const knownConfigurationMatches = [fuelMatch, engineMatched, drivetrainMatched, transmissionMatched].filter((status) => status === 'match').length
  const knownConfigurationUnknowns = [fuelMatch, engineMatched, drivetrainMatched, transmissionMatched].filter((status) => status === 'unknown').length
  const mileage = calculateMileageDistance(query.mileageKm, listing.mileageKm)
  const mileageRelevance = classifyMileageRelevance(mileage?.ratio)
  const mileagePenalty = mileageRelevance === 'very_close' ? 0
    : mileageRelevance === 'close' ? 0.35
      : mileageRelevance === 'acceptable' ? 0.9
        : mileageRelevance === 'far' ? 1.8
          : 1
  const enginePenalty = statusPenalty(engineMatched, 1.5, 0.8)
  const drivetrainPenalty = statusPenalty(drivetrainMatched, 0.75, 0.35)
  const transmissionPenalty = statusPenalty(transmissionMatched, 0.5, 0.25)
  const generationPenalty = generationMatched ? 0 : query.generation ? 0.5 : 1
  const evidencePenalty = knownConfigurationUnknowns * 0.15
  const score = yearDistance + mileagePenalty + enginePenalty + drivetrainPenalty + transmissionPenalty + generationPenalty + evidencePenalty

  const strongConfiguration = engineMatched === 'match' && drivetrainMatched === 'match' && isCompatibleStatus(transmissionMatched) && fuelMatch !== 'unknown'
  const usableConfiguration = isCompatibleStatus(engineMatched) && isCompatibleStatus(fuelMatch)
  const reasonableMileage = mileageRelevance === 'very_close' || mileageRelevance === 'close' || mileageRelevance === 'acceptable' || mileageRelevance === 'unknown'

  if (generationMatched && (query.yearRange||yearDistance <= 1) && strongConfiguration && reasonableMileage && knownConfigurationMatches >= 3) {
    return { match: buildMatch(query, listing, 'A', score, ['Поколение, год и конфигурация совпадают'], yearDistance, mileage, mileageRelevance, generationMatched, fuelMatch, engineMatched, drivetrainMatched, transmissionMatched) }
  }
  if (generationCompatible && (query.yearRange||yearDistance <= 2) && usableConfiguration) {
    return { match: buildMatch(query, listing, 'B', score, ['Похожий год и совместимая конфигурация'], yearDistance, mileage, mileageRelevance, generationMatched, fuelMatch, engineMatched, drivetrainMatched, transmissionMatched) }
  }
  if (generationCompatible && (query.yearRange||yearDistance <= 3) && isCompatibleStatus(fuelMatch) && isCompatibleStatus(engineMatched)) {
    return { match: buildMatch(query, listing, 'C', score, ['Та же модель и близкий год'], yearDistance, mileage, mileageRelevance, generationMatched, fuelMatch, engineMatched, drivetrainMatched, transmissionMatched) }
  }

  return { reasons: ['Недостаточно похожая конфигурация'] }
}

function buildMatch(
  query: VehicleMarketQuery,
  listing: MarketListing,
  level: ComparableListingMatch['level'],
  score: number,
  reasons: string[],
  yearDistance: number,
  mileage: ReturnType<typeof calculateMileageDistance>,
  mileageRelevance: ComparableListingMatch['diagnostics']['mileageRelevance'],
  generationMatched: boolean,
  fuelMatch: ComparableFactStatus,
  engineMatched: ComparableFactStatus,
  drivetrainMatched: ComparableFactStatus,
  transmissionMatched: ComparableFactStatus
): ComparableListingMatch {
  return {
    listing,
    level,
    score,
    reasons,
    diagnostics: {
      sameModel: sameText(query.model, listing.model),
      sameGeneration: query.generation ? generationMatched ? 'match' : listing.generation ? 'mismatch' : 'unknown' : 'unknown',
      yearDistance,
      fuelMatch,
      engineCapacityDistanceCc: distance(query.engine?.engineCapacityCc, listing.engineCapacityCc),
      powerDistanceHp: distance(query.engine?.powerHp, listing.powerHp),
      drivetrainMatch: drivetrainMatched,
      transmissionMatch: transmissionMatched,
      mileageDistanceKm: mileage?.distanceKm,
      mileageRatio: mileage?.ratio,
      mileageRelevance,
      engineMatched,
    },
  }
}

function buildSelectionReasons(matches: ComparableListingMatch[], rejectedCount: number) {
  if (!matches.length) return rejectedCount ? ['Подходящих сопоставимых объявлений не найдено'] : ['Провайдеры не вернули объявления']
  const levels = [...new Set(matches.map((match) => match.level))]
  return [`Найдено сопоставимых объявлений: ${matches.length}`, `Уровни совпадения: ${levels.join(', ')}`]
}

function sameText(a?: string, b?: string) {
  return normalize(a) === normalize(b)
}

function factTextMatch(queryValue?: string, listingValue?: string, mapper: (value?: string) => string | undefined = normalize): ComparableFactStatus {
  const query = mapper(queryValue)
  const listing = mapper(listingValue)
  if (!query || !listing) return 'unknown'
  return query === listing ? 'match' : 'mismatch'
}

function isFuelCompatible(queryFuel?: string, listingFuel?: string) {
  const query = fuelGroup(queryFuel)
  const listing = fuelGroup(listingFuel)
  if (!query || !listing) return true
  return query === listing
}

function engineMatchStatus(query: VehicleMarketQuery, listing: MarketListing): ComparableFactStatus {
  if (!isFuelCompatible(query.engine?.fuelType, listing.fuelType)) return 'mismatch'
  const capacityKnown = query.engine?.engineCapacityCc !== undefined && listing.engineCapacityCc !== undefined
  const powerKnown = query.engine?.powerHp !== undefined && listing.powerHp !== undefined
  const capacitySimilar = !capacityKnown || Math.abs((query.engine?.engineCapacityCc ?? 0) - (listing.engineCapacityCc ?? 0)) <= ENGINE_CAPACITY_TOLERANCE_CC
  const powerSimilar = !powerKnown || Math.abs((query.engine?.powerHp ?? 0) - (listing.powerHp ?? 0)) <= ENGINE_POWER_TOLERANCE_HP
  if (!capacitySimilar || !powerSimilar) return 'mismatch'
  return capacityKnown || powerKnown ? 'match' : 'unknown'
}

function fuelGroup(value?: string) {
  const normalized = normalize(value)
  if (!normalized) return undefined
  if (normalized.includes('electric')) return 'electric'
  if (normalized.includes('hybrid') && normalized.includes('diesel')) return 'diesel hybrid'
  if (normalized.includes('hybrid') && (normalized.includes('gasoline') || normalized.includes('petrol') || normalized.includes('бенз'))) return 'gasoline hybrid'
  if (normalized.includes('hybrid')) return 'hybrid'
  if (normalized.includes('diesel')) return 'diesel'
  if (normalized.includes('gasoline') || normalized.includes('petrol') || normalized.includes('бенз')) return 'gasoline'
  return normalized
}

function classifyMileageRelevance(ratio?: number): ComparableListingMatch['diagnostics']['mileageRelevance'] {
  if (ratio === undefined) return 'unknown'
  if (ratio <= 0.1) return 'very_close'
  if (ratio <= 0.25) return 'close'
  if (ratio <= 0.6) return 'acceptable'
  return 'far'
}

function statusPenalty(status: ComparableFactStatus, mismatch: number, unknown: number) {
  if (status === 'match') return 0
  if (status === 'mismatch') return mismatch
  return unknown
}

function isCompatibleStatus(status: ComparableFactStatus) {
  return status !== 'mismatch'
}

function distance(queryValue?: number, listingValue?: number) {
  if (queryValue === undefined || listingValue === undefined) return undefined
  return Math.abs(queryValue - listingValue)
}

function normalize(value?: string) {
  return (value ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim()
}
