import type { OfferPolicy, OfferPolicyStatus } from './types'

export const experimentalOfferPolicies: OfferPolicy[] = [
  {
    policyId: 'autoved-experimental-direct-buyout-v1',
    policyVersion: '8.0.0-experimental-direct-buyout',
    status: 'experimental',
    currency: 'USD',
    effectiveFrom: '2026-10-08',
    source: 'Synthetic example - not an approved AutoVed policy',
    approvedForAutomaticCalculation: false,
    transactionScenario: 'direct_buyout',
    requiredCosts: ['vehicle_preparation', 'inspection', 'administrative', 'holding'],
    optionalCosts: ['repairs', 'transport', 'other_verified_cost'],
    requiredCostCategories: ['vehicle_preparation', 'inspection', 'administrative', 'holding'],
    rounding: {
      minorUnit: 100,
      acquisitionBudgetIncrementMinor: 50_000,
    },
    assumptionNotes: [
      'Synthetic example - not an approved AutoVed policy.',
      'All costs, risk reserves, resale assumptions and contribution targets are developer-entered inputs.',
      'The policy is valid only for simulation and cannot create an approved customer offer.',
    ],
    approvalRequirements: [
      'approved business policy',
      'verified vehicle identity and condition',
      'verified preparation, repair and transaction costs',
      'authorized approver',
      'explicit approval action',
      'offer validity period and customer-facing conditions',
    ],
  },
  {
    policyId: 'autoved-experimental-trade-in-v1',
    policyVersion: '8.0.0-experimental-trade-in',
    status: 'experimental',
    currency: 'USD',
    effectiveFrom: '2026-10-08',
    source: 'Synthetic example - trade-in boundary only',
    approvedForAutomaticCalculation: false,
    transactionScenario: 'trade_in',
    requiredCosts: ['inspection', 'administrative'],
    optionalCosts: ['vehicle_preparation', 'repairs', 'transport', 'holding', 'other_verified_cost'],
    requiredCostCategories: ['inspection', 'administrative'],
    rounding: {
      minorUnit: 100,
      acquisitionBudgetIncrementMinor: 50_000,
    },
    assumptionNotes: [
      'Synthetic example - not an approved AutoVed trade-in policy.',
      'Trade-in needs a separate commercial rule set and replacement-vehicle economics.',
    ],
    approvalRequirements: [
      'approved trade-in policy',
      'verified replacement vehicle economics',
      'authorized approver',
      'explicit approval action',
    ],
  },
]

export function getDefaultOfferPolicy(): OfferPolicy | undefined {
  return undefined
}

export function isOfferPolicyConfigured(policy?: OfferPolicy) {
  return Boolean(policy?.approvedForAutomaticCalculation)
}

export function getExperimentalOfferPolicies() {
  return experimentalOfferPolicies
}

export function getOfferPolicyById(policyId: string) {
  return experimentalOfferPolicies.find((policy) => policy.policyId === policyId)
}

export function isPolicyAllowedForSimulation(policy?: OfferPolicy) {
  return Boolean(policy && policy.status === 'experimental' && !policy.approvedForAutomaticCalculation)
}

export function isPolicyAllowedForApprovedOffer(policy?: OfferPolicy) {
  return Boolean(policy && policy.status === 'approved' && policy.approvedForAutomaticCalculation)
}

export function normalizePolicyStatus(policy?: OfferPolicy): OfferPolicyStatus {
  return policy?.status ?? (policy?.approvedForAutomaticCalculation ? 'approved' : 'experimental')
}
