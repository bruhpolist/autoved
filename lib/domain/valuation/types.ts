import type { MarketFreshness, MarketQuerySpecificity, MarketValuationConfidence } from '../market/types'
import type { OfferReadinessResult } from '../offers/types'

export type ValuationReadinessStatus = 'ready_for_review' | 'needs_information'

export interface ValuationReadinessResult {
  status: ValuationReadinessStatus
  knownFactors: string[]
  missingFactors: string[]
  explanation: string
  market?: LeadMarketValuation
  offerReadiness?: OfferReadinessResult
}

export type LeadMarketValuation =
  | {
      status: 'available'
      range: {
        low: number
        high: number
        currency: 'USD'
      }
      median: number
      comparableCount: number
      confidence: MarketValuationConfidence
      querySpecificity?: MarketQuerySpecificity
      evaluatedAt: string
      freshness: MarketFreshness
      diagnostics?: {
        providers?: string[]
        rawCount?: number
        comparableCount?: number
        outlierCount?: number
      }
    }
  | {
      status: 'insufficient_data'
      reason: string
      evaluatedAt: string
      diagnostics?: {
        freshness?: MarketFreshness
      }
    }
