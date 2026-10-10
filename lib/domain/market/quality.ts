import type { MarketFactKey, MarketFactOrigin, MarketListing, MarketObservationQuality } from './types'

export const marketQualityFactKeys: MarketFactKey[] = [
  'make',
  'model',
  'year',
  'generation',
  'fuel',
  'engineCapacity',
  'power',
  'drivetrain',
  'transmission',
  'mileage',
  'price',
  'currency',
  'location',
  'publishedAt',
]

export interface MarketFactCoverageRow {
  fact: MarketFactKey
  total: number
  normalized: number
  derived: number
  unknown: number
  known: number
  knownRate: number
  reasons: Record<string, number>
}

export interface MarketEnrichmentSummary {
  evaluated: number
  unique: number
  ambiguous: number
  unresolved: number
  notEvaluated: number
}

export function factQuality(origin: MarketFactOrigin, options: Omit<NonNullable<MarketObservationQuality['facts'][MarketFactKey]>, 'origin'> = {}) {
  return { origin, ...options }
}

export function summarizeFactCoverage(listings: MarketListing[], facts: MarketFactKey[] = marketQualityFactKeys): MarketFactCoverageRow[] {
  return facts.map((fact) => {
    const origins = listings.map((listing) => listing.quality?.facts?.[fact]?.origin ?? inferredOrigin(listing, fact))
    const normalized = origins.filter((origin) => origin === 'normalized').length
    const derived = origins.filter((origin) => origin === 'derived_structured').length
    const unknown = origins.filter((origin) => origin === 'unknown').length
    return {
      fact,
      total: listings.length,
      normalized,
      derived,
      unknown,
      known: normalized + derived,
      knownRate: listings.length ? (normalized + derived) / listings.length : 0,
      reasons: countReasons(listings.map((listing) => listing.quality?.facts?.[fact]?.reason).filter((reason): reason is string => Boolean(reason))),
    }
  })
}

export function summarizeTaxonomyEnrichment(listings: MarketListing[]): MarketEnrichmentSummary {
  return listings.reduce<MarketEnrichmentSummary>((summary, listing) => {
    const resolution = listing.quality?.enrichment?.taxonomyEngineResolution ?? 'not_evaluated'
    summary.evaluated += resolution === 'not_evaluated' ? 0 : 1
    if (resolution === 'unique') summary.unique += 1
    else if (resolution === 'ambiguous') summary.ambiguous += 1
    else if (resolution === 'unresolved') summary.unresolved += 1
    else summary.notEvaluated += 1
    return summary
  }, { evaluated: 0, unique: 0, ambiguous: 0, unresolved: 0, notEvaluated: 0 })
}

function inferredOrigin(listing: MarketListing, fact: MarketFactKey): MarketFactOrigin {
  if (factValueKnown(listing, fact)) return 'normalized'
  return 'unknown'
}

function factValueKnown(listing: MarketListing, fact: MarketFactKey) {
  if (fact === 'make') return Boolean(listing.make)
  if (fact === 'model') return Boolean(listing.model)
  if (fact === 'year') return Boolean(listing.year)
  if (fact === 'generation') return Boolean(listing.generation)
  if (fact === 'fuel') return Boolean(listing.fuelType)
  if (fact === 'engineCapacity') return listing.engineCapacityCc !== undefined
  if (fact === 'power') return listing.powerHp !== undefined
  if (fact === 'drivetrain') return Boolean(listing.drivetrain)
  if (fact === 'transmission') return Boolean(listing.transmission)
  if (fact === 'mileage') return listing.mileageKm !== undefined
  if (fact === 'price') return Boolean(listing.price.amount)
  if (fact === 'currency') return Boolean(listing.price.currency)
  if (fact === 'location') return Boolean(listing.location)
  if (fact === 'publishedAt') return Boolean(listing.publishedAt)
  return false
}

function countReasons(reasons: string[]) {
  return reasons.reduce<Record<string, number>>((counts, reason) => {
    counts[reason] = (counts[reason] ?? 0) + 1
    return counts
  }, {})
}
