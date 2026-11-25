import { selectComparableListings } from './comparables'
import { calculateMadDiagnostics, calculateMarketStatistics, removePriceOutliers } from './statistics'
import type { ComparableListingMatch, MarketFactKey, MarketListing, MarketObservationQuality, MarketRetrievalPass, MarketValuation, VehicleMarketQuery } from './types'
import { buildMarketRetrievalPolicy, classifyMarketQuerySpecificity, evaluateRetrievalEvidence } from './retrieval-policy'
import { summarizeFactCoverage, summarizeTaxonomyEnrichment, type MarketEnrichmentSummary, type MarketFactCoverageRow } from './quality'

export interface MarketDebugDiagnostics {
  query: VehicleMarketQuery
  counts: {
    candidateCount: number
    acceptedCount: number
    rejectedCount: number
    outlierCount: number
    finalStatisticalSampleSize: number
    customerComparableCount: number
  }
  querySpecificity: ReturnType<typeof classifyMarketQuerySpecificity>
  retrievalPolicy: ReturnType<typeof buildMarketRetrievalPolicy>
  retrievalEvidence: ReturnType<typeof evaluateRetrievalEvidence>
  matchLevels: Record<'A' | 'B' | 'C', number>
  rejectionReasonCounts: Record<string, number>
  attributeCoverage: Record<'generation' | 'fuel' | 'engineCapacity' | 'power' | 'drivetrain' | 'transmission' | 'mileage', number>
  factCoverage: MarketFactCoverageRow[]
  taxonomyEnrichment: MarketEnrichmentSummary
  mileageDistribution: Record<'very_close' | 'close' | 'acceptable' | 'far' | 'unknown', number>
  capacityDistribution: Record<string, number>
  powerDistribution: Record<string, number>
  drivetrainDistribution: Record<string, number>
  transmissionDistribution: Record<string, number>
  fuelDistribution: Record<string, number>
  generationDistribution: Record<string, number>
  yearDistribution: Record<string, number>
  priceDistribution?: {
    min: number
    q1: number
    median: number
    q3: number
    max: number
  }
  mad?: ReturnType<typeof calculateMadDiagnostics>
  rows: MarketComparableCandidateDiagnostic[]
}

export interface MarketComparableCandidateDiagnostic {
  id: string
  sourceUrl?: string
  vehicleFacts: {
    year: number
    generation?: string
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
    drivetrain?: string
    transmission?: string
    mileageKm?: number
    priceUsd?: number
    priceAmount: number
    priceCurrency: string
    retrievalPass?: MarketRetrievalPass
  }
  classification: {
    accepted: boolean
    matchLevel?: 'A' | 'B' | 'C'
    outlier: boolean
    finalSample: boolean
    score?: number
    rejectionReasons: string[]
    outlierReason?: string
  }
  attributeMatches?: ComparableListingMatch['diagnostics']
  factProvenance?: Partial<Record<MarketFactKey, NonNullable<MarketObservationQuality['facts'][MarketFactKey]>>>
  qualityFlags?: string[]
  enrichment?: MarketObservationQuality['enrichment']
}

export function buildMarketDebugDiagnostics(
  query: VehicleMarketQuery,
  listings: MarketListing[],
  valuation?: MarketValuation
): MarketDebugDiagnostics {
  const selection = selectComparableListings(query, listings)
  const acceptedListings = selection.comparableListings.map((match) => match.listing)
  const outliers = removePriceOutliers(acceptedListings)
  const finalIds = new Set(outliers.included.map((listing) => listing.id))
  const outlierById = new Map(outliers.excluded.map((entry) => [entry.listing.id, entry.reason]))
  const matchById = new Map(selection.comparableListings.map((match) => [match.listing.id, match]))
  const rejectedById = new Map(selection.rejectedListings.map((entry) => [entry.listing.id, entry.reasons]))
  const stats = calculateMarketStatistics(outliers.included)
  const completedPasses = completedPassesFrom(listings)
  const retrievalPolicy = buildMarketRetrievalPolicy(query, { maxPages: 2, maxObservations: 80 })
  const retrievalEvidence = evaluateRetrievalEvidence(query, listings, retrievalPolicy, completedPasses)

  return {
    query,
    counts: {
      candidateCount: listings.length,
      acceptedCount: selection.comparableListings.length,
      rejectedCount: selection.rejectedListings.length,
      outlierCount: outliers.excluded.length,
      finalStatisticalSampleSize: outliers.included.length,
      customerComparableCount: valuation?.status === 'available' ? valuation.comparableCount : outliers.included.length,
    },
    querySpecificity: retrievalPolicy.querySpecificity,
    retrievalPolicy,
    retrievalEvidence,
    matchLevels: countMatchLevels(selection.comparableListings),
    rejectionReasonCounts: countBy(selection.rejectedListings.flatMap((entry) => entry.reasons)),
    attributeCoverage: attributeCoverage(selection.comparableListings),
    factCoverage: summarizeFactCoverage(outliers.included),
    taxonomyEnrichment: summarizeTaxonomyEnrichment(outliers.included),
    mileageDistribution: mileageDistribution(selection.comparableListings),
    capacityDistribution: capacityDistribution(outliers.included),
    powerDistribution: powerDistribution(query, outliers.included),
    drivetrainDistribution: factDistribution(outliers.included.map((listing) => listing.drivetrain)),
    transmissionDistribution: factDistribution(outliers.included.map((listing) => listing.transmission)),
    fuelDistribution: factDistribution(outliers.included.map((listing) => listing.fuelType)),
    generationDistribution: factDistribution(outliers.included.map((listing) => listing.generation)),
    yearDistribution: countBy(outliers.included.map((listing) => String(listing.year))),
    priceDistribution: stats ? {
      min: Math.round(stats.minPrice),
      q1: Math.round(stats.lowerQuartile),
      median: Math.round(stats.medianPrice),
      q3: Math.round(stats.upperQuartile),
      max: Math.round(stats.maxPrice),
    } : undefined,
    mad: calculateMadDiagnostics(outliers.included),
    rows: listings.map((listing) => {
      const match = matchById.get(listing.id)
      const outlierReason = outlierById.get(listing.id)
      return {
        id: listing.id,
        sourceUrl: listing.url,
        vehicleFacts: {
          year: listing.year,
          generation: listing.generation,
          fuelType: listing.fuelType,
          engineCapacityCc: listing.engineCapacityCc,
          powerHp: listing.powerHp,
          drivetrain: listing.drivetrain,
          transmission: listing.transmission,
          mileageKm: listing.mileageKm,
          priceUsd: listing.price.normalizedUsd,
          priceAmount: listing.price.amount,
          priceCurrency: listing.price.currency,
          retrievalPass: listing.retrievalPass,
        },
        classification: {
          accepted: Boolean(match),
          matchLevel: match?.level,
          outlier: Boolean(outlierReason),
          finalSample: finalIds.has(listing.id),
          score: match?.score,
          rejectionReasons: rejectedById.get(listing.id) ?? [],
          outlierReason,
        },
        attributeMatches: match?.diagnostics,
        factProvenance: listing.quality?.facts,
        qualityFlags: listing.quality?.flags,
        enrichment: listing.quality?.enrichment,
      }
    }),
  }
}

function completedPassesFrom(listings: MarketListing[]) {
  const passOrder: MarketRetrievalPass[] = ['strong', 'moderate', 'broad']
  const present = new Set(listings.map((listing) => listing.retrievalPass).filter(Boolean))
  return passOrder.filter((pass) => present.has(pass))
}

function countMatchLevels(matches: ComparableListingMatch[]) {
  return matches.reduce((levels, match) => {
    levels[match.level] += 1
    return levels
  }, { A: 0, B: 0, C: 0 })
}

function attributeCoverage(matches: ComparableListingMatch[]) {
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

function mileageDistribution(matches: ComparableListingMatch[]) {
  return matches.reduce((counts, match) => {
    counts[match.diagnostics.mileageRelevance] += 1
    return counts
  }, { very_close: 0, close: 0, acceptable: 0, far: 0, unknown: 0 })
}

function capacityDistribution(listings: MarketListing[]) {
  return countBy(listings.map((listing) => {
    const capacity = listing.engineCapacityCc
    if (!capacity) return 'unknown'
    if (Math.abs(capacity - 3000) <= 250) return 'near_3_0l'
    if (Math.abs(capacity - 2500) <= 250) return 'near_2_5l'
    if (Math.abs(capacity - 2000) <= 250) return 'near_2_0l'
    return 'other'
  }))
}

function powerDistribution(query: VehicleMarketQuery, listings: MarketListing[]) {
  const target = query.engine?.powerHp
  return countBy(listings.map((listing) => {
    if (!target || !listing.powerHp) return 'unknown'
    const distance = Math.abs(target - listing.powerHp)
    if (distance <= 35) return 'near'
    if (distance <= 90) return 'moderately_different'
    return 'strongly_different'
  }))
}

function factDistribution(values: Array<string | undefined>) {
  return countBy(values.map((value) => value ?? 'unknown'))
}

function countBy(values: string[]) {
  return values.reduce<Record<string, number>>((counts, value) => {
    counts[value] = (counts[value] ?? 0) + 1
    return counts
  }, {})
}
