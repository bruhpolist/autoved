import { selectComparableListings } from './comparables'
import { removePriceOutliers } from './statistics'
import type { MarketListing, MarketQuerySpecificity, MarketRetrievalPass, VehicleMarketQuery } from './types'

export type MarketRetrievalStopReason =
  | 'evidence_sufficient'
  | 'provider_exhausted'
  | 'max_pages_reached'
  | 'max_observations_reached'
  | 'request_budget_reached'
  | 'provider_error'
  | 'mapping_unavailable'
  | 'provider_zero_results'
  | 'normalization_zero_results'

export interface MarketRetrievalPolicy {
  querySpecificity: MarketQuerySpecificity
  minimumFinalSample: number
  minimumUsableComparables: number
  requireModerateForBroad: boolean
  maxRequests: number
  maxPages: number
  maxObservations: number
}

export interface MarketRetrievalEvidence {
  querySpecificity: MarketQuerySpecificity
  policy: MarketRetrievalPolicy
  completedPasses: MarketRetrievalPass[]
  candidateCount: number
  acceptedCount: number
  finalSampleSize: number
  usableComparableCount: number
  matchLevels: Record<'A' | 'B' | 'C', number>
  priceDispersion?: number
  yearDistribution: Record<string, number>
  passProvenance: Record<MarketRetrievalPass, number>
  attributeCoverage: Record<'generation' | 'fuel' | 'engineCapacity' | 'power' | 'drivetrain' | 'transmission' | 'mileage', number>
  evidenceSufficient: boolean
  reasons: string[]
}

export function classifyMarketQuerySpecificity(query: VehicleMarketQuery): MarketQuerySpecificity {
  const hasFuel = Boolean(query.engine?.fuelType)
  const hasCapacity = Boolean(query.engine?.engineCapacityCc)
  const hasGeneration = Boolean(query.generation)
  const hasDrivetrain = Boolean(query.drivetrain)
  const hasTransmission = Boolean(query.transmission)
  const configurationFacts = [hasFuel, hasCapacity, hasDrivetrain, hasTransmission].filter(Boolean).length

  if (!hasFuel && !hasCapacity && !hasDrivetrain && !hasTransmission && !hasGeneration) return 'broad'
  if (hasGeneration && hasFuel && hasCapacity && hasDrivetrain && hasTransmission) return 'highly_configured'
  if (hasFuel && hasCapacity && (hasDrivetrain || hasTransmission)) return 'configured'
  if (configurationFacts > 0 || hasGeneration) return 'partially_configured'
  return 'broad'
}

export function buildMarketRetrievalPolicy(query: VehicleMarketQuery, limits: {
  maxRequests?: number
  maxPages: number
  maxObservations: number
}): MarketRetrievalPolicy {
  const querySpecificity = classifyMarketQuerySpecificity(query)
  const broad = querySpecificity === 'broad'
  const partiallyConfigured = querySpecificity === 'partially_configured'

  return {
    querySpecificity,
    minimumFinalSample: broad ? 24 : partiallyConfigured ? 18 : 12,
    minimumUsableComparables: broad ? 18 : partiallyConfigured ? 12 : 8,
    requireModerateForBroad: broad,
    maxRequests: limits.maxRequests ?? 18,
    maxPages: limits.maxPages,
    maxObservations: limits.maxObservations,
  }
}

export function evaluateRetrievalEvidence(
  query: VehicleMarketQuery,
  listings: MarketListing[],
  policy = buildMarketRetrievalPolicy(query, { maxPages: 2, maxObservations: 80 }),
  completedPasses: MarketRetrievalPass[] = []
): MarketRetrievalEvidence {
  const selection = selectComparableListings(query, listings)
  const outliers = removePriceOutliers(selection.comparableListings.map((match) => match.listing))
  const finalIds = new Set(outliers.included.map((listing) => listing.id))
  const finalMatches = selection.comparableListings.filter((match) => finalIds.has(match.listing.id))
  const matchLevels = finalMatches.reduce((levels, match) => {
    levels[match.level] += 1
    return levels
  }, { A: 0, B: 0, C: 0 })
  const usableComparableCount = matchLevels.A + matchLevels.B
  const priceDispersion = priceDispersionFor(outliers.included)
  const finalSampleSize = outliers.included.length
  const completed = new Set(completedPasses)
  const broadStrongEnough = policy.querySpecificity === 'broad' &&
    completed.has('strong') &&
    finalSampleSize >= 32 &&
    usableComparableCount >= 24 &&
    representedYearCount(outliers.included) >= 3
  const broadModerateRequirementMet = !policy.requireModerateForBroad || broadStrongEnough || completed.has('moderate') || completed.has('broad')
  const sampleRequirementMet = finalSampleSize >= policy.minimumFinalSample && usableComparableCount >= policy.minimumUsableComparables
  const configuredStrongEnough = policy.querySpecificity !== 'broad' &&
    finalSampleSize >= policy.minimumFinalSample &&
    usableComparableCount >= policy.minimumUsableComparables &&
    priceDispersion !== undefined &&
    priceDispersion <= 0.4
  const configuredWidenedEnough = policy.querySpecificity !== 'broad' &&
    completed.has('moderate') &&
    finalSampleSize >= 7 &&
    usableComparableCount >= 6 &&
    priceDispersion !== undefined &&
    priceDispersion <= 0.35
  const broadEnough = policy.querySpecificity === 'broad' &&
    broadModerateRequirementMet &&
    sampleRequirementMet &&
    representedYearCount(outliers.included) >= 3
  const evidenceSufficient = policy.querySpecificity === 'broad' ? broadEnough : configuredStrongEnough || configuredWidenedEnough

  return {
    querySpecificity: policy.querySpecificity,
    policy,
    completedPasses,
    candidateCount: listings.length,
    acceptedCount: selection.comparableListings.length,
    finalSampleSize,
    usableComparableCount,
    matchLevels,
    priceDispersion,
    yearDistribution: countBy(outliers.included.map((listing) => String(listing.year))),
    passProvenance: countPasses(outliers.included),
    attributeCoverage: attributeCoverage(finalMatches),
    evidenceSufficient,
    reasons: buildReasons({
      policy,
      broadModerateRequirementMet,
      sampleRequirementMet,
      finalSampleSize,
      usableComparableCount,
      yearCount: representedYearCount(outliers.included),
      priceDispersion,
    }),
  }
}

function buildReasons(input: {
  policy: MarketRetrievalPolicy
  broadModerateRequirementMet: boolean
  sampleRequirementMet: boolean
  finalSampleSize: number
  usableComparableCount: number
  yearCount: number
  priceDispersion?: number
}) {
  const reasons: string[] = []
  if (input.policy.requireModerateForBroad && !input.broadModerateRequirementMet) reasons.push('broad_query_needs_moderate_widening')
  if (input.finalSampleSize < input.policy.minimumFinalSample) reasons.push('final_sample_below_policy_minimum')
  if (input.usableComparableCount < input.policy.minimumUsableComparables) reasons.push('usable_comparables_below_policy_minimum')
  if (input.policy.querySpecificity === 'broad' && input.yearCount < 3) reasons.push('broad_year_representation_sparse')
  if (input.policy.querySpecificity !== 'broad' && input.priceDispersion !== undefined && input.priceDispersion > 0.4) reasons.push('configured_price_dispersion_high')
  return reasons.length ? reasons : ['evidence_sufficient']
}

function priceDispersionFor(listings: MarketListing[]) {
  const prices = listings
    .map((listing) => listing.price.normalizedUsd)
    .filter((price): price is number => typeof price === 'number')
    .sort((a, b) => a - b)
  if (prices.length < 4) return undefined
  const median = quantile(prices, 0.5)
  if (!median) return undefined
  return (quantile(prices, 0.75) - quantile(prices, 0.25)) / median
}

function quantile(sorted: number[], q: number) {
  const position = (sorted.length - 1) * q
  const base = Math.floor(position)
  const rest = position - base
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base]
}

function representedYearCount(listings: MarketListing[]) {
  return new Set(listings.map((listing) => listing.year)).size
}

function countPasses(listings: MarketListing[]) {
  return listings.reduce<Record<MarketRetrievalPass, number>>((counts, listing) => {
    const pass = listing.retrievalPass ?? 'broad'
    counts[pass] += 1
    return counts
  }, { strong: 0, moderate: 0, broad: 0 })
}

function attributeCoverage(matches: ReturnType<typeof selectComparableListings>['comparableListings']) {
  const denominator = Math.max(matches.length, 1)
  const count = (predicate: (match: (typeof matches)[number]) => boolean) => matches.filter(predicate).length / denominator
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

function countBy(values: string[]) {
  return values.reduce<Record<string, number>>((counts, value) => {
    counts[value] = (counts[value] ?? 0) + 1
    return counts
  }, {})
}
