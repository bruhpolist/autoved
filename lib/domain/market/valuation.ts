import { selectComparableListings } from './comparables'
import { buildMarketRetrievalPolicy, evaluateRetrievalEvidence } from './retrieval-policy'
import { searchMarketListings } from './repository'
import { calculateMadDiagnostics, calculateMarketStatistics, removePriceOutliers } from './statistics'
import type { ComparableListingMatch, MarketListing, MarketValuation, VehicleMarketProvider, VehicleMarketQuery } from './types'

const MIN_COMPARABLES_FOR_MARKET_VALUATION = 4

export async function evaluateMarketValuation(
  query: VehicleMarketQuery,
  providers: VehicleMarketProvider[] = []
): Promise<MarketValuation> {
  const search = await searchMarketListings(query, providers)
  if (!providers.length) {
    return createNoProviderMarketValuation(search.diagnostics.fetchedAt)
  }
  if (search.diagnostics.providerFailures.length === providers.length) {
    return {
      status: 'insufficient_data',
      reason: 'Провайдеры рыночных объявлений недоступны',
      evaluatedAt: search.diagnostics.fetchedAt,
      diagnostics: search.diagnostics,
    }
  }

  return evaluateMarketValuationFromListings(query, search.listings, {
    providers: search.diagnostics.providers,
    fetchedAt: search.diagnostics.fetchedAt,
    providerFailures: search.diagnostics.providerFailures,
  })
}

export function createNoProviderMarketValuation(evaluatedAt = new Date().toISOString()): MarketValuation {
  return {
    status: 'insufficient_data',
    reason: 'Нет подключённого провайдера рыночных объявлений',
    evaluatedAt,
    diagnostics: {
      providers: [],
      fetchedAt: evaluatedAt,
      rawCount: 0,
      comparableCount: 0,
      outlierCount: 0,
      providerFailures: [],
    },
  }
}

export function evaluateMarketValuationFromListings(
  query: VehicleMarketQuery,
  listings: MarketListing[],
  metadata: Pick<MarketValuation['diagnostics'], 'providers' | 'fetchedAt' | 'providerFailures'> = {
    providers: [],
    fetchedAt: new Date().toISOString(),
    providerFailures: [],
  }
): MarketValuation {
  const comparableSelection = selectComparableListings(query, listings)
  const comparableListings = comparableSelection.comparableListings.map((match) => match.listing)
  const mixedWithoutNormalization = comparableListings.some((listing) => listing.price.currency !== 'USD' && typeof listing.price.normalizedUsd !== 'number')
  const outliers = removePriceOutliers(comparableListings)
  const stats = calculateMarketStatistics(outliers.included)
  const includedIds = new Set(outliers.included.map((listing) => listing.id))
  const includedMatches = comparableSelection.comparableListings.filter((match) => includedIds.has(match.listing.id))
  const diagnosticsBase = {
    providers: metadata.providers,
    fetchedAt: metadata.fetchedAt,
    rawCount: listings.length,
    comparableCount: outliers.included.length,
    outlierCount: outliers.excluded.length,
    providerFailures: metadata.providerFailures,
  }
  const yearCounts = new Map<number,number>()
  for (const listing of outliers.included) yearCounts.set(listing.year,(yearCounts.get(listing.year)??0)+1)
  const exactYearCount = yearCounts.get(query.year)??0
  const sample = {
    targetYear:query.year,candidateCount:listings.length,comparableCount:outliers.included.length,
    exactYearCount,nearbyYearCount:outliers.included.length-exactYearCount,
    minimumComparables:MIN_COMPARABLES_FOR_MARKET_VALUATION,
    years:[...yearCounts].sort(([a],[b])=>a-b).map(([year,count])=>({year,count})),
  }

  if (mixedWithoutNormalization) {
    return {
      status: 'insufficient_data',
      reason: 'Есть объявления в разных валютах без нормализации в USD',
      sample,
      evaluatedAt: metadata.fetchedAt,
      diagnostics: diagnosticsBase,
    }
  }
  if (!stats || outliers.included.length < MIN_COMPARABLES_FOR_MARKET_VALUATION) {
    return {
      status: 'insufficient_data',
      reason: 'Недостаточно сопоставимых объявлений для рыночного ориентира',
      sample,
      evaluatedAt: metadata.fetchedAt,
      diagnostics: diagnosticsBase,
    }
  }

  const priceDispersion = stats.medianPrice ? (stats.upperQuartile - stats.lowerQuartile) / stats.medianPrice : 1
  const diagnostics = buildValuationDiagnostics(listings, includedMatches, outliers.excluded.length, priceDispersion)
  const retrievalPolicy = buildMarketRetrievalPolicy(query, { maxPages: 2, maxObservations: 80 })
  const retrievalEvidence = evaluateRetrievalEvidence(query, listings, retrievalPolicy, completedPassesFrom(listings))
  return {
    status: 'available',
    sample,
    statistics: stats,
    listings: outliers.included.map(listing=>({id:listing.id,price:listing.price.normalizedUsd!,url:listing.url,year:listing.year,observedAt:listing.observedAt})),
    range: {
      low: Math.round(stats.lowerQuartile),
      high: Math.round(stats.upperQuartile),
      currency: 'USD',
    },
    median: Math.round(stats.medianPrice),
    comparableCount: stats.sampleSize,
    confidence: determineConfidence(diagnostics),
    evaluatedAt: metadata.fetchedAt,
    freshness: 'fresh',
    diagnostics: {
      ...diagnosticsBase,
      freshness: 'fresh',
      matchQuality: comparableSelection.matchQuality,
      rawComparableCount: comparableListings.length,
      priceDispersion,
      querySpecificity: retrievalPolicy.querySpecificity,
      retrievalPolicy: {
        stopReason: retrievalEvidence.evidenceSufficient ? 'evidence_sufficient' : undefined,
        evidenceSufficient: retrievalEvidence.evidenceSufficient,
        completedPasses: retrievalEvidence.completedPasses,
        passProvenance: retrievalEvidence.passProvenance,
      },
      valuation: diagnostics,
    },
  }
}

function determineConfidence(diagnostics: ReturnType<typeof buildValuationDiagnostics>) {
  const strongComparableCount = diagnostics.matchLevels.A
  const usableComparableCount = diagnostics.matchLevels.A + diagnostics.matchLevels.B
  const completeness = averageCoverage(diagnostics.attributeCoverage)
  if (strongComparableCount >= 8 && diagnostics.priceDispersion <= 0.2 && completeness >= 0.75) return 'high'
  if (usableComparableCount >= 4 && diagnostics.priceDispersion <= 0.35 && completeness >= 0.45) return 'medium'
  return 'low'
}

function buildValuationDiagnostics(
  candidates: MarketListing[],
  matches: ComparableListingMatch[],
  outlierCount: number,
  priceDispersion: number
) {
  const matchLevels = { A: 0, B: 0, C: 0 }
  matches.forEach((match) => {
    matchLevels[match.level] += 1
  })
  const attributeCoverage = buildAttributeCoverage(matches)
  const mileageDistribution = matches.reduce((distribution, match) => {
    if (match.diagnostics.mileageRelevance === 'very_close') distribution.veryClose += 1
    if (match.diagnostics.mileageRelevance === 'close') distribution.close += 1
    if (match.diagnostics.mileageRelevance === 'acceptable') distribution.acceptable += 1
    if (match.diagnostics.mileageRelevance === 'far') distribution.far += 1
    if (match.diagnostics.mileageRelevance === 'unknown') distribution.unknown += 1
    return distribution
  }, { veryClose: 0, close: 0, acceptable: 0, far: 0, unknown: 0 })
  const diagnostics = {
    candidateCount: candidates.length,
    comparableCount: matches.length,
    matchLevels,
    attributeCoverage,
    priceDispersion,
    mileageDistribution,
    outlierCount,
    mad: calculateMadDiagnostics(matches.map((match) => match.listing)),
    confidenceReasons: [] as string[],
  }
  diagnostics.confidenceReasons = buildConfidenceReasons(diagnostics)
  return diagnostics
}

function buildAttributeCoverage(matches: ComparableListingMatch[]) {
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

function buildConfidenceReasons(diagnostics: Omit<ReturnType<typeof buildValuationDiagnostics>, 'confidenceReasons'>) {
  const reasons: string[] = []
  const strongComparableCount = diagnostics.matchLevels.A
  const usableComparableCount = diagnostics.matchLevels.A + diagnostics.matchLevels.B
  const completeness = averageCoverage(diagnostics.attributeCoverage)
  if (strongComparableCount < 4) reasons.push(`только ${strongComparableCount} сильных сопоставимых объявлений`)
  if (usableComparableCount < 4) reasons.push(`только ${usableComparableCount} A/B сопоставимых объявлений`)
  if (diagnostics.priceDispersion > 0.35) reasons.push('высокий разброс цен')
  if (completeness < 0.45) reasons.push('низкая полнота структурированных характеристик')
  if (diagnostics.mileageDistribution.far > diagnostics.comparableCount / 2) reasons.push('много объявлений с далёким пробегом')
  return reasons.length ? reasons : ['достаточно близкие объявления с приемлемым разбросом цен']
}

function averageCoverage(coverage: ReturnType<typeof buildAttributeCoverage>) {
  const values = Object.values(coverage)
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function completedPassesFrom(listings: MarketListing[]) {
  const passOrder = ['strong', 'moderate', 'broad'] as const
  const present = new Set(listings.map((listing) => listing.retrievalPass).filter(Boolean))
  return passOrder.filter((pass) => present.has(pass))
}
