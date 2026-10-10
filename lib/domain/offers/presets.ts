import type { OfferAcquisitionPath, OfferCostInput, OfferMarketReference, OfferSimulationInput } from './types'
import { createOfferMoney } from './money'
import { buildResaleAssumptionsFromMarket } from './economics'
import { getOfferPolicyById } from './policy'

export type OfferSimulationPresetId =
  | 'clean_vehicle'
  | 'minor_preparation'
  | 'repairs_needed_missing_estimate'
  | 'repairs_needed_with_estimate'
  | 'documentation_uncertainty'
  | 'low_confidence_market'
  | 'missing_market_evidence'
  | 'currency_mismatch'
  | 'costs_exceed_resale'
  | 'trade_in_boundary'

export const offerSimulationPresets: Array<{ id: OfferSimulationPresetId; label: string; description: string }> = [
  { id: 'clean_vehicle', label: 'Clean vehicle', description: 'Synthetic complete direct-buyout scenario.' },
  { id: 'minor_preparation', label: 'Minor preparation', description: 'Adds visible preparation costs without automatic deductions.' },
  { id: 'repairs_needed_missing_estimate', label: 'Repairs missing estimate', description: 'Repair-needed condition with missing repair cost.' },
  { id: 'repairs_needed_with_estimate', label: 'Repairs with estimate', description: 'Repair-needed condition with explicit synthetic estimate.' },
  { id: 'documentation_uncertainty', label: 'Documentation uncertainty', description: 'Blocks simulation pending specialist document review.' },
  { id: 'low_confidence_market', label: 'Low-confidence market', description: 'Calculable only with warnings.' },
  { id: 'missing_market_evidence', label: 'Missing market evidence', description: 'Uses explicit manual synthetic resale assumption.' },
  { id: 'currency_mismatch', label: 'Currency mismatch', description: 'Invalid input safety check.' },
  { id: 'costs_exceed_resale', label: 'Costs exceed resale', description: 'Non-viable economics scenario.' },
  { id: 'trade_in_boundary', label: 'Trade-in boundary', description: 'Shows trade-in requires a separate policy.' },
]

export function buildOfferSimulationPresetInput(params: {
  presetId: OfferSimulationPresetId
  marketReference: OfferMarketReference
  vehicle: OfferSimulationInput['vehicle']
  mileageKm: number
}): OfferSimulationInput {
  const preset = params.presetId
  const acquisitionPath: OfferAcquisitionPath = preset === 'trade_in_boundary' ? 'trade_in' : 'direct_buyout'
  const policy = getOfferPolicyById(acquisitionPath === 'trade_in' ? 'autoved-experimental-trade-in-v1' : 'autoved-experimental-direct-buyout-v1')
  if (!policy) throw new Error('Experimental offer policy not found')
  const marketReference = preset === 'missing_market_evidence'
    ? { status: 'missing' as const }
    : preset === 'low_confidence_market' && params.marketReference.status === 'available'
      ? { ...params.marketReference, confidence: 'low' as const, querySpecificity: 'broad' }
      : params.marketReference
  const resaleAssumptions = marketReference.status === 'available'
    ? buildResaleAssumptionsFromMarket(marketReference, { conservative: 9000, base: 9400, optimistic: 9800 })
    : manualSyntheticResale()
  const repairCost = preset === 'repairs_needed_with_estimate'
    ? money('2200')
    : preset === 'repairs_needed_missing_estimate'
      ? undefined
      : money('0')
  const prepCost = preset === 'minor_preparation' ? money('900') : money('350')
  const costs: OfferCostInput[] = [
    cost('vehicle_preparation', prepCost, true, 'Synthetic preparation estimate.'),
    cost('inspection', money('120'), true, 'Synthetic inspection estimate.'),
    cost('administrative', money('180'), true, 'Synthetic transaction/admin estimate.'),
    cost('holding', money('300'), true, 'Synthetic holding cost estimate.'),
    cost('repairs', repairCost, repairCost !== undefined, 'Synthetic repair estimate; unknown remains missing.'),
  ]

  if (preset === 'currency_mismatch') {
    costs.push({ category: 'transport', money: { amountMinor: 10_000, currency: 'EUR' as 'USD' }, verified: true, note: 'Intentional invalid currency for testing.' })
  }
  if (preset === 'costs_exceed_resale') {
    costs.push(cost('other_verified_cost', money('90000'), true, 'Synthetic excessive cost.'))
  }

  return {
    policy,
    acquisitionPath,
    vehicle: params.vehicle,
    condition: {
      mileageKm: params.mileageKm,
      mechanicalCondition: preset.includes('repairs') ? 'needs_repair' : 'running_no_known_issues',
      bodyCondition: preset === 'minor_preparation' ? 'minor_defects' : 'no_visible_damage',
      seriousAccidentHistory: 'no',
      documentsStatus: preset === 'documentation_uncertainty' ? 'needs_clarification' : 'ok',
    },
    sellerIntent: { type: acquisitionPath === 'trade_in' ? 'trade_in' : 'sell' },
    marketReference,
    resaleAssumptions,
    costs,
    riskReserve: {
      money: money(preset === 'low_confidence_market' ? '1800' : '900'),
      verified: preset !== 'repairs_needed_missing_estimate',
      dimensions: {
        market: preset === 'low_confidence_market' ? 'Low-confidence market scenario.' : 'Synthetic base reserve.',
      },
    },
    targetContribution: money(preset === 'costs_exceed_resale' ? '50000' : '1800'),
  }
}

function manualSyntheticResale() {
  return [
    { scenario: 'conservative' as const, proceeds: money('18000'), source: 'manual_developer_input' as const, note: 'Synthetic manual resale input.' },
    { scenario: 'base' as const, proceeds: money('20000'), source: 'manual_developer_input' as const, note: 'Synthetic manual resale input.' },
    { scenario: 'optimistic' as const, proceeds: money('22000'), source: 'manual_developer_input' as const, note: 'Synthetic manual resale input.' },
  ]
}

function cost(category: OfferCostInput['category'], moneyValue: OfferCostInput['money'], verified: boolean, note: string): OfferCostInput {
  return { category, money: moneyValue, verified, note }
}

function money(amount: string) {
  return createOfferMoney(amount, 'USD')
}
