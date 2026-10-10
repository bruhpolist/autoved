import type {
  OfferCostCategory,
  OfferCostInput,
  OfferEconomicsBreakdown,
  OfferEconomicsInput,
  OfferMarketReference,
  OfferMoney,
  OfferPolicy,
  OfferScenarioBreakdown,
  OfferSimulationInput,
  OfferSimulationStatus,
  PreliminaryBuyoutSimulation,
} from './types'
import { addMoney, assertCurrency, multiplyMoneyByBps, roundMoneyDown, subtractMoney } from './money'
import { normalizePolicyStatus } from './policy'

const deterministicCostOrder: OfferCostCategory[] = [
  'vehicle_preparation',
  'repairs',
  'inspection',
  'transport',
  'administrative',
  'holding',
  'other_verified_cost',
]

export function buildOfferEconomicsBreakdown(policy: OfferPolicy | undefined, input: OfferEconomicsInput): OfferEconomicsBreakdown {
  const requiredCosts = policy?.requiredCosts ?? []
  const knownCosts: OfferEconomicsBreakdown['knownCosts'] = {}
  const missingCosts: OfferCostCategory[] = []

  for (const category of requiredCosts) {
    const money = input[category]
    if (money?.verified && money.currency === policy?.currency && money.amount !== undefined) {
      knownCosts[category] = money.amount
    } else {
      missingCosts.push(category)
    }
  }

  return {
    currency: policy?.currency ?? 'USD',
    knownCosts,
    missingCosts,
    calculationPermitted: Boolean(policy?.approvedForAutomaticCalculation && missingCosts.length === 0),
  }
}

export function runPreliminaryBuyoutSimulation(input: OfferSimulationInput, now = new Date()): PreliminaryBuyoutSimulation {
  const policyStatus = normalizePolicyStatus(input.policy)
  const policyId = input.policy.policyId ?? input.policy.policyVersion
  const scenarios = ['conservative', 'base', 'optimistic'].map((scenario) => calculateScenario(input, scenario as OfferScenarioBreakdown['scenario']))
  const warnings = unique([
    ...marketWarnings(input.marketReference),
    ...conditionWarnings(input),
    ...scenarios.flatMap((scenario) => scenario.warnings),
    policyStatus !== 'experimental' ? 'Для Phase 8.0 ожидается experimental policy; approved offer workflow не реализован.' : undefined,
    input.policy.approvedForAutomaticCalculation ? 'Policy has automatic flag, but simulations still do not create approved offers.' : undefined,
    input.acquisitionPath === 'trade_in' ? 'Trade-in требует отдельной коммерческой политики и не рассчитывает доплату к другому автомобилю.' : undefined,
  ])
  const missingInputs = unique(scenarios.flatMap((scenario) => scenario.missingInputs))
  const scenarioStatus = aggregateStatus(scenarios)

  return {
    simulationId: buildSimulationId(input, now),
    mode: 'simulation',
    createdAt: now.toISOString(),
    acquisitionPath: input.acquisitionPath,
    policy: {
      policyId,
      version: input.policy.policyVersion,
      status: policyStatus,
      source: input.policy.source,
      approvedForAutomaticCalculation: input.policy.approvedForAutomaticCalculation,
    },
    marketReference: input.marketReference,
    scenarioStatus,
    scenarios,
    warnings,
    missingInputs,
    approvalBoundary: input.policy.approvalRequirements ?? [
      'approved business policy',
      'verified vehicle information',
      'required cost estimates',
      'authorized approver',
      'explicit approval action',
      'validity period and conditions',
    ],
  }
}

function calculateScenario(input: OfferSimulationInput, scenario: OfferScenarioBreakdown['scenario']): OfferScenarioBreakdown {
  const missingInputs: string[] = []
  const warnings: string[] = []
  const reasons: string[] = []
  const currency = input.policy.currency
  const resaleAssumption = input.resaleAssumptions.find((item) => item.scenario === scenario)
  const conditionBlockers = conditionBlockersFor(input)

  if (!resaleAssumption?.proceeds) {
    missingInputs.push(`${scenario}: expected resale proceeds`)
  }
  if (input.marketReference.status !== 'available' && resaleAssumption?.source !== 'manual_developer_input' && resaleAssumption?.source !== 'synthetic_preset') {
    missingInputs.push(`${scenario}: manual resale proceeds`)
  }
  const requiredCosts = input.policy.requiredCostCategories ?? input.policy.requiredCosts
  for (const category of requiredCosts) {
    const cost = input.costs.find((item) => item.category === category)
    if (!cost?.verified || !cost.money) missingInputs.push(`${scenario}: ${category}`)
  }
  if (input.condition.mechanicalCondition === 'needs_repair') {
    const repairCost = input.costs.find((item) => item.category === 'repairs')
    if (!repairCost?.verified || !repairCost.money) missingInputs.push(`${scenario}: repairs`)
  }
  if (input.condition.bodyCondition === 'damaged_or_needs_repair') {
    const repairCost = input.costs.find((item) => item.category === 'repairs')
    if (!repairCost?.verified || !repairCost.money) missingInputs.push(`${scenario}: repairs`)
  }
  if (!input.targetContribution) missingInputs.push(`${scenario}: target contribution`)
  if (!input.riskReserve.verified || !input.riskReserve.money) missingInputs.push(`${scenario}: risk reserve`)

  try {
    const allMoney = [
      resaleAssumption?.proceeds,
      input.targetContribution,
      input.riskReserve.money,
      ...input.costs.map((cost) => cost.money),
    ].filter(Boolean) as OfferMoney[]
    allMoney.forEach((money) => assertCurrency(money, currency))
  } catch (error) {
    reasons.push(error instanceof Error ? error.message : 'Currency validation failed')
    return scenarioResult('invalid', input, scenario, resaleAssumption, missingInputs, warnings, reasons)
  }

  if (conditionBlockers.length) {
    reasons.push(...conditionBlockers)
    return scenarioResult('blocked_specialist_verification', input, scenario, resaleAssumption, missingInputs, warnings, reasons)
  }
  if (input.acquisitionPath === 'trade_in') {
    reasons.push('Trade-in scenario is represented, but requires a separate approved policy before economics can be used commercially.')
    return scenarioResult('blocked_specialist_verification', input, scenario, resaleAssumption, missingInputs, warnings, reasons)
  }
  if (missingInputs.length) {
    return scenarioResult(input.marketReference.status === 'available' ? 'invalid' : 'manual_resale_required', input, scenario, resaleAssumption, missingInputs, warnings, reasons)
  }

  const costs = sortedCosts(input.costs).filter((cost) => cost.verified && cost.money)
  const totalCosts = addMoney(costs.map((cost) => cost.money as OfferMoney), currency)
  const riskReserve = input.riskReserve.money as OfferMoney
  const targetContribution = input.targetContribution as OfferMoney
  const proceeds = resaleAssumption?.proceeds as OfferMoney
  const totalDeductions = addMoney([totalCosts, riskReserve, targetContribution], currency)
  const rawBudget = subtractMoney(proceeds, totalDeductions)
  const maximumAcquisitionBudget = roundMoneyDown(rawBudget, input.policy.rounding?.acquisitionBudgetIncrementMinor ?? 50_000)

  if (rawBudget.amountMinor < 0) {
    reasons.push('Total costs, risk reserve and contribution exceed expected resale proceeds.')
    return scenarioResult('non_viable', input, scenario, resaleAssumption, missingInputs, warnings, reasons, totalCosts, riskReserve, targetContribution, maximumAcquisitionBudget)
  }
  if (rawBudget.amountMinor === 0) {
    reasons.push('Expected resale proceeds exactly equal deductions; no acquisition budget remains.')
    return scenarioResult('non_viable', input, scenario, resaleAssumption, missingInputs, warnings, reasons, totalCosts, riskReserve, targetContribution, maximumAcquisitionBudget)
  }

  warnings.push(...marketWarnings(input.marketReference))
  const status: OfferSimulationStatus = warnings.length ? 'calculable_with_warnings' : 'calculable'
  return scenarioResult(status, input, scenario, resaleAssumption, missingInputs, warnings, reasons, totalCosts, riskReserve, targetContribution, maximumAcquisitionBudget)
}

export function buildResaleAssumptionsFromMarket(reference: OfferMarketReference, factors: Record<'conservative' | 'base' | 'optimistic', number>) {
  return (['conservative', 'base', 'optimistic'] as const).map((scenario) => ({
    scenario,
    proceeds: reference.status === 'available' && reference.median ? multiplyMoneyByBps(reference.median, factors[scenario]) : undefined,
    source: 'market_reference_factor' as const,
    marketReferenceFactorBps: factors[scenario],
    note: `Synthetic resale realization factor: ${factors[scenario] / 100}% of market median.`,
  }))
}

function scenarioResult(
  status: OfferSimulationStatus,
  input: OfferSimulationInput,
  scenario: OfferScenarioBreakdown['scenario'],
  resaleAssumption: OfferScenarioBreakdown['resaleAssumption'],
  missingInputs: string[],
  warnings: string[],
  reasons: string[],
  totalCosts?: OfferMoney,
  riskReserve?: OfferMoney,
  targetContribution?: OfferMoney,
  maximumAcquisitionBudget?: OfferMoney,
): OfferScenarioBreakdown {
  return {
    scenario,
    status,
    resaleAssumption,
    totalCosts,
    riskReserve,
    targetContribution,
    maximumAcquisitionBudget,
    costBreakdown: sortedCosts(input.costs),
    missingInputs,
    warnings: unique(warnings),
    reasons: unique(reasons),
  }
}

function sortedCosts(costs: OfferCostInput[]) {
  return [...costs].sort((left, right) => deterministicCostOrder.indexOf(left.category) - deterministicCostOrder.indexOf(right.category))
}

function marketWarnings(reference: OfferMarketReference) {
  return [
    reference.status === 'missing' ? 'Market valuation is missing; use only explicit manual resale assumptions.' : undefined,
    reference.status === 'insufficient_data' ? 'Market valuation is insufficient; use only explicit manual resale assumptions.' : undefined,
    reference.confidence === 'low' ? 'Market confidence is low; simulation is scenario testing, not an offer.' : undefined,
    reference.freshness === 'stale' ? 'Market reference is stale.' : undefined,
    reference.querySpecificity === 'broad' ? 'Market query is broad and may mix configurations.' : undefined,
  ].filter(Boolean) as string[]
}

function conditionWarnings(input: OfferSimulationInput) {
  return [
    input.condition.mechanicalCondition === 'minor_issues' ? 'Minor issues require explicit preparation estimate; no automatic deduction was applied.' : undefined,
    input.condition.bodyCondition === 'minor_defects' ? 'Minor body defects require explicit preparation estimate; no automatic deduction was applied.' : undefined,
  ].filter(Boolean) as string[]
}

function conditionBlockersFor(input: OfferSimulationInput) {
  return [
    input.condition.mechanicalCondition === 'not_running' ? 'Not-running vehicle requires specialist verification before simulation can be used.' : undefined,
    input.condition.seriousAccidentHistory === 'yes' ? 'Serious accident history requires specialist verification.' : undefined,
    input.condition.documentsStatus === 'has_nuances' || input.condition.documentsStatus === 'needs_clarification' ? 'Document status requires specialist verification.' : undefined,
  ].filter(Boolean) as string[]
}

function aggregateStatus(scenarios: OfferScenarioBreakdown[]): OfferSimulationStatus {
  if (scenarios.some((scenario) => scenario.status === 'invalid')) return 'invalid'
  if (scenarios.some((scenario) => scenario.status === 'blocked_specialist_verification')) return 'blocked_specialist_verification'
  if (scenarios.every((scenario) => scenario.status === 'manual_resale_required')) return 'manual_resale_required'
  if (scenarios.every((scenario) => scenario.status === 'non_viable')) return 'non_viable'
  if (scenarios.some((scenario) => scenario.status === 'calculable_with_warnings')) return 'calculable_with_warnings'
  return scenarios.some((scenario) => scenario.status === 'calculable') ? 'calculable' : 'invalid'
}

function buildSimulationId(input: OfferSimulationInput, now: Date) {
  return `sim_${input.policy.policyVersion}_${input.acquisitionPath}_${now.getTime()}`
}

function unique<T>(values: Array<T | undefined>) {
  return Array.from(new Set(values.filter(Boolean) as T[]))
}
