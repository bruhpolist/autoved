import type { MarketFreshness, MarketValuationConfidence } from '../market/types'
import type { SellerConditionInput, SellerIntentInput, SellerVehicleInput } from '../sell/types'

export type OfferAcquisitionPath = 'direct_buyout' | 'trade_in' | 'commission_sale' | 'undetermined'
export type OfferPolicyStatus = 'experimental' | 'approved' | 'deprecated'
export type OfferSimulationStatus =
  | 'calculable'
  | 'calculable_with_warnings'
  | 'manual_resale_required'
  | 'blocked_specialist_verification'
  | 'non_viable'
  | 'invalid'
export type OfferSimulationScenarioKey = 'conservative' | 'base' | 'optimistic'
export type OfferResaleAssumptionSource = 'market_reference_factor' | 'manual_developer_input' | 'synthetic_preset'

export type OfferReadinessStatus =
  | 'ready_for_specialist_review'
  | 'needs_customer_information'
  | 'specialist_verification_needed'
  | 'market_evidence_insufficient'
  | 'commercial_policy_unavailable'
  | 'eligible_for_automated_preliminary_calculation'

export type OfferRequirementOwner = 'customer' | 'specialist'

export interface OfferRequirement {
  code: string
  label: string
  owner: OfferRequirementOwner
  reason: string
}

export interface OfferPolicy {
  policyId?: string
  policyVersion: string
  status?: OfferPolicyStatus
  currency: 'USD'
  effectiveFrom?: string
  source?: string
  assumptionNotes?: string[]
  approvedForAutomaticCalculation: boolean
  transactionScenario?: OfferAcquisitionPath
  requiredCosts: OfferCostCategory[]
  optionalCosts?: OfferCostCategory[]
  requiredCostCategories?: OfferCostCategory[]
  rounding?: {
    minorUnit: number
    acquisitionBudgetIncrementMinor: number
  }
  approvalRequirements?: string[]
}

export type OfferCostCategory =
  | 'expected_resale_proceeds'
  | 'vehicle_acquisition_amount'
  | 'vehicle_preparation'
  | 'repairs'
  | 'inspection'
  | 'transport'
  | 'administrative'
  | 'holding'
  | 'risk_reserve'
  | 'target_contribution'
  | 'other_verified_cost'

export interface OfferMoneyInput {
  amount?: number
  currency: 'USD'
  verified: boolean
}

export type OfferEconomicsInput = Partial<Record<OfferCostCategory, OfferMoneyInput>>

export interface OfferEconomicsBreakdown {
  currency: 'USD'
  knownCosts: Partial<Record<OfferCostCategory, number>>
  missingCosts: OfferCostCategory[]
  calculationPermitted: boolean
}

export interface OfferMoney {
  amountMinor: number
  currency: 'USD'
}

export interface OfferMoneyRange {
  low: OfferMoney
  high: OfferMoney
}

export interface OfferMarketReference {
  status: 'available' | 'insufficient_data' | 'missing'
  median?: OfferMoney
  range?: OfferMoneyRange
  confidence?: MarketValuationConfidence
  freshness?: MarketFreshness
  comparableCount?: number
  querySpecificity?: string
}

export interface OfferCostInput {
  category: OfferCostCategory
  money?: OfferMoney
  verified: boolean
  note?: string
}

export interface OfferRiskReserveInput {
  money?: OfferMoney
  verified: boolean
  dimensions: Partial<Record<'market' | 'mechanical' | 'body' | 'documents' | 'liquidity', string>>
}

export interface OfferResaleAssumption {
  scenario: OfferSimulationScenarioKey
  proceeds?: OfferMoney
  source: OfferResaleAssumptionSource
  marketReferenceFactorBps?: number
  note: string
}

export interface OfferSimulationInput {
  policy: OfferPolicy
  acquisitionPath: OfferAcquisitionPath
  vehicle: SellerVehicleInput
  condition: SellerConditionInput
  sellerIntent: SellerIntentInput
  marketReference: OfferMarketReference
  resaleAssumptions: OfferResaleAssumption[]
  costs: OfferCostInput[]
  riskReserve: OfferRiskReserveInput
  targetContribution?: OfferMoney
}

export interface OfferScenarioBreakdown {
  scenario: OfferSimulationScenarioKey
  status: OfferSimulationStatus
  resaleAssumption?: OfferResaleAssumption
  totalCosts?: OfferMoney
  riskReserve?: OfferMoney
  targetContribution?: OfferMoney
  maximumAcquisitionBudget?: OfferMoney
  costBreakdown: OfferCostInput[]
  missingInputs: string[]
  warnings: string[]
  reasons: string[]
}

export interface PreliminaryBuyoutSimulation {
  simulationId: string
  mode: 'simulation'
  createdAt: string
  acquisitionPath: OfferAcquisitionPath
  policy: {
    policyId: string
    version: string
    status: OfferPolicyStatus
    source?: string
    approvedForAutomaticCalculation: boolean
  }
  marketReference: OfferMarketReference
  scenarioStatus: OfferSimulationStatus
  scenarios: OfferScenarioBreakdown[]
  warnings: string[]
  missingInputs: string[]
  approvalBoundary: string[]
}

export interface AutoVedOffer {
  offerId: string
  state: OfferState
  acquisitionPath: OfferAcquisitionPath
  vehicleTitle: string
  createdAt: string
  policyVersion: string
  amount?: {
    value: number
    currency: 'USD'
  }
  expiresAt?: string
}

export type OfferState =
  | 'request_received'
  | 'awaiting_customer_information'
  | 'awaiting_specialist_review'
  | 'inspection_required'
  | 'economics_pending'
  | 'offer_prepared'
  | 'offer_approved'
  | 'offer_presented'
  | 'accepted'
  | 'declined'
  | 'expired'

export interface OfferRequestContext {
  vehicle: SellerVehicleInput
  condition: SellerConditionInput
  sellerIntent: SellerIntentInput
  marketValuation?: OfferMarketContext
  policy?: OfferPolicy
}

export type OfferMarketContext =
  | {
      status: 'available'
      comparableCount: number
      confidence: MarketValuationConfidence
      freshness: MarketFreshness
    }
  | {
      status: 'insufficient_data'
      reason: string
      freshness?: MarketFreshness
    }

export interface OfferReadinessResult {
  status: OfferReadinessStatus
  acquisitionPath: OfferAcquisitionPath
  vehicleIdentificationComplete: boolean
  conditionInformationComplete: boolean
  marketEvidenceStatus: 'available' | 'insufficient' | 'missing'
  commercialPolicyStatus: 'configured' | 'unavailable'
  automaticCalculationPermitted: boolean
  customerRequirements: OfferRequirement[]
  specialistRequirements: OfferRequirement[]
  reasons: string[]
  customerNextStep: string
}
