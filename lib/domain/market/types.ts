export type MarketCurrency = 'USD' | 'BYN' | 'EUR' | 'RUB'
export type MarketSellerType = 'private' | 'dealer' | 'unknown'
export type ComparableMatchLevel = 'A' | 'B' | 'C'
export type MarketValuationConfidence = 'high' | 'medium' | 'low'
export type MarketFreshness = 'fresh' | 'aging' | 'stale'
export type ComparableFactStatus = 'match' | 'mismatch' | 'unknown'
export type MarketRetrievalPass = 'strong' | 'moderate' | 'broad'
export type MarketQuerySpecificity = 'broad' | 'partially_configured' | 'configured' | 'highly_configured'
export type MarketFactKey =
  | 'make'
  | 'model'
  | 'year'
  | 'generation'
  | 'fuel'
  | 'engineCapacity'
  | 'power'
  | 'drivetrain'
  | 'transmission'
  | 'mileage'
  | 'price'
  | 'currency'
  | 'location'
  | 'publishedAt'
export type MarketFactOrigin = 'normalized' | 'derived_structured' | 'unknown'

export interface MarketFactQuality {
  origin: MarketFactOrigin
  source?: string
  rawValue?: string
  reason?: string
}

export interface MarketObservationQuality {
  facts: Partial<Record<MarketFactKey, MarketFactQuality>>
  flags?: string[]
  enrichment?: {
    taxonomyEngineResolution?: 'unique' | 'ambiguous' | 'unresolved' | 'not_evaluated'
    taxonomyEngineCandidateCount?: number
    taxonomyGenerationResolution?: 'unique' | 'ambiguous' | 'unresolved' | 'not_evaluated'
    taxonomyGenerationCandidateCount?: number
  }
}

export interface MarketListing {
  id: string
  provider: string
  make: string
  model: string
  generation?: string
  year: number
  price: {
    amount: number
    currency: MarketCurrency | string
    normalizedUsd?: number
  }
  mileageKm?: number
  fuelType?: string
  engineCapacityCc?: number
  powerHp?: number
  drivetrain?: string
  transmission?: string
  location?: string
  sellerType?: MarketSellerType
  url?: string
  publishedAt?: string
  observedAt: string
  firstObservedAt?: string
  lastObservedAt?: string
  retrievalPass?: MarketRetrievalPass
  quality?: MarketObservationQuality
}

export interface MarketObservation {
  id: string
  source: {
    providerId: string
    externalId?: string
  }
  vehicle: {
    make: string
    model: string
    generation?: string
    year: number
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
    drivetrain?: string
    transmission?: string
  }
  price: {
    originalAmount: number
    originalCurrency: MarketCurrency | string
    normalizedUsd?: number
    fxSnapshotDate?: string
  }
  mileageKm?: number
  sellerType?: MarketSellerType
  location?: string
  sourceUrl?: string
  firstObservedAt: string
  lastObservedAt: string
  publishedAt?: string
  retrieval?: {
    pass: MarketRetrievalPass
  }
  quality?: MarketObservationQuality
}

export interface MarketObservationImport {
  providerId: string
  importedAt: string
  listings: Array<Record<string, unknown>>
}

export interface VehicleMarketQuery {
  make: string
  model: string
  generation?: string
  year: number
  yearRange?: {from:number;to:number}
  matchMode?: 'strict'
  engine?: {
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
  }
  drivetrain?: string
  transmission?: string
  mileageKm?: number
}

export interface ComparableListingMatch {
  listing: MarketListing
  level: ComparableMatchLevel
  score: number
  reasons: string[]
  diagnostics: {
    sameModel: boolean
    sameGeneration: ComparableFactStatus
    yearDistance: number
    fuelMatch: ComparableFactStatus
    engineCapacityDistanceCc?: number
    powerDistanceHp?: number
    drivetrainMatch: ComparableFactStatus
    transmissionMatch: ComparableFactStatus
    mileageDistanceKm?: number
    mileageRatio?: number
    mileageRelevance: 'very_close' | 'close' | 'acceptable' | 'far' | 'unknown'
    engineMatched: ComparableFactStatus
  }
}

export interface RejectedComparableListing {
  listing: MarketListing
  reasons: string[]
}

export interface ComparableSelectionResult {
  comparableListings: ComparableListingMatch[]
  rejectedListings: RejectedComparableListing[]
  matchQuality: 'strong' | 'usable' | 'weak' | 'none'
  reasons: string[]
}

export interface PriceOutlierResult {
  included: MarketListing[]
  excluded: Array<{ listing: MarketListing; reason: string }>
  method: 'iqr'
}

export interface MadDiagnostics {
  medianPrice: number
  medianAbsoluteDeviation: number
  robustSigma: number
  outsideThreeSigmaCount: number
}

export interface MarketStatistics {
  sampleSize: number
  minPrice: number
  maxPrice: number
  medianPrice: number
  lowerQuartile: number
  upperQuartile: number
  currency: 'USD'
}

export interface VehicleMarketProvider {
  id: string
  search(query: VehicleMarketQuery): Promise<MarketListing[]>
}

export interface MarketSearchDiagnostics {
  providers: string[]
  fetchedAt: string
  rawCount: number
  comparableCount: number
  outlierCount: number
  providerFailures: Array<{ provider: string; reason: string }>
  persistenceFailures?: Array<{ provider: string; reason: string }>
  freshness?: MarketFreshness
  querySpecificity?: MarketQuerySpecificity
  retrievalPolicy?: {
    stopReason?: string
    evidenceSufficient?: boolean
    completedPasses?: MarketRetrievalPass[]
    passProvenance?: Record<MarketRetrievalPass, number>
  }
}

export interface ValuationDiagnostics {
  candidateCount: number
  comparableCount: number
  matchLevels: Record<ComparableMatchLevel, number>
  attributeCoverage: {
    generation: number
    fuel: number
    engineCapacity: number
    power: number
    drivetrain: number
    transmission: number
    mileage: number
  }
  priceDispersion: number
  mileageDistribution: {
    veryClose: number
    close: number
    acceptable: number
    far: number
    unknown: number
  }
  outlierCount: number
  mad?: MadDiagnostics
  confidenceReasons: string[]
}

export interface MarketSampleSummary {
  targetYear: number
  candidateCount: number
  comparableCount: number
  exactYearCount: number
  nearbyYearCount: number
  minimumComparables: number
  years: Array<{year:number;count:number}>
}

export type MarketValuation =
  | {
      status: 'available'
      sample?: MarketSampleSummary
      statistics?: MarketStatistics
      listings?: Array<{id:string;price:number;url?:string;year:number;observedAt:string}>
      range: {
        low: number
        high: number
        currency: 'USD'
      }
      median: number
      comparableCount: number
      confidence: MarketValuationConfidence
      evaluatedAt: string
      freshness: MarketFreshness
      diagnostics: MarketSearchDiagnostics & {
        matchQuality: ComparableSelectionResult['matchQuality']
        rawComparableCount: number
        priceDispersion: number
        valuation: ValuationDiagnostics
      }
    }
  | {
      status: 'insufficient_data'
      sample?: MarketSampleSummary
      reason: string
      evaluatedAt: string
      diagnostics: MarketSearchDiagnostics
    }
