import {configuredImportTotal,type ImportFormulas,type ImportFormulaValues} from "./import-formulas";
import type { DrivetrainType, FuelType } from '../vehicles/types'

export type ImportCalculationMode = 'totalBudget' | 'vehiclePrice'
export type ImportSourceMarket = 'europe' | 'russia' | 'any'
export type ImportDestinationMarket = 'belarus' | 'russia'
export type ImportDealStructure = 'personal' | 'business' | 'undetermined'
export type ImportCalculationConfidence = 'verifiedEstimate' | 'partialEstimate' | 'requiresClarification'
export type ImportConsumerIntent = 'budget_discovery' | 'budget_specific_vehicle' | 'known_price_specific_vehicle' | 'known_price_discovery'
export type EaeuStatus = 'union_goods' | 'under_customs_control' | 'unknown'
export type ImportPropulsionType = 'ice' | 'hybrid' | 'electric' | 'unknown'
export type RegulatoryComponentStatus = 'calculated' | 'notApplicable' | 'requiresClarification'
export type ConsumerEngineType = 'gasoline' | 'diesel' | 'hybrid' | 'electric' | 'any'

export interface SourceReference {
  title: string
  url: string
  effectiveFrom?: string
}

export interface ImportRuleset {
  id: string
  jurisdiction: 'EAEU' | 'BY'
  sourceMarket: ImportSourceMarket
  destinationMarket: ImportDestinationMarket
  dealStructure: ImportDealStructure
  effectiveFrom: string
  effectiveTo?: string
  version: string
  sourceReferences: SourceReference[]
  requiredInputs: string[]
  regulatoryStatus: 'verified' | 'placeholder'
}

export interface ExchangeRateSnapshot {
  eurToUsd?: {
    rate: number
    effectiveAt: string
    source: 'manual' | 'official'
  }
  usdToByn?: {
    rate: number
    effectiveAt: string
    source: 'manual' | 'official'
  }
}

export interface VehicleMarketEstimate {
  low: number
  high: number
  currency: 'USD'
  source: string
  observedAt: string
}

export interface ImportCalculationTrace {
  commercialFormulas?: ImportFormulas;
  intent: ImportConsumerIntent
  normalizedVehicleFacts: {
    vehicleYear?: number
    fuelType?: FuelType
    propulsionType?: ImportPropulsionType
    engineCapacity?: number
    drivetrain?: DrivetrainType
  }
  scenarioInputs: {
    mode: ImportCalculationMode
    sourceMarket: ImportSourceMarket
    vehiclePrice?: number
    totalBudget?: number
    safeSearchMin?: number
    safeSearchMax?: number
  }
  ruleset: string
  ageCategory?: PersonalVehicleAgeBand | RecyclingAgeBand
  customsCalculationBasis?: Array<{
    acquisitionPrice: number
    engineCapacity?: number
    ageBand: PersonalVehicleAgeBand
    amountUSD?: number
  }>
  exchangeRateSnapshot?: ExchangeRateSnapshot
  costComponents: {
    estimatedTotal?: number
    customsUSD?: number
    recyclingUSD?: number
    logisticsMin?: number
    logisticsMax?: number
  }
  marketFeasibility: 'unknown'
}

export interface RiskReserveConfig {
  minimumAmount: number
  percentage?: number
  maximumAmount?: number
}

export interface ImportServiceEconomicsConfig {
  minimumMargin: number
  marginRate?: number
  riskReserve: RiskReserveConfig
}

export interface ImportLogisticsConfig {
  min: number
  max: number
  estimate: number
}

export interface ImportOperations {
  formulas?: ImportFormulas;
  formulaFields?: Partial<ImportFormulaValues>;
  minimumMargin: number
  europeLogistics: ImportLogisticsConfig
  russiaLogistics: ImportLogisticsConfig
  exchangeRates: ExchangeRateSnapshot
}

export interface ImportCalculationInput {
  operations?: ImportOperations
  mode: ImportCalculationMode
  totalBudget?: number
  vehiclePrice?: number
  vehicleYear?: number
  releaseDate?: string
  engineCapacity?: number
  fuelType?: FuelType
  propulsionType?: ImportPropulsionType
  sourceMarket: ImportSourceMarket
  destinationMarket: ImportDestinationMarket
  dealStructure: ImportDealStructure
  eaeuStatus?: EaeuStatus
  exchangeRates?: ExchangeRateSnapshot
  calculationDate?: string
  vehiclePreference?: {
    makeId?: string
    makeName?: string
    modelId?: string
    modelName?: string
    makeModel?: string
    bodyType?: string
    yearFrom?: number
    vehicleYear?: number
    generationId?: string
    generationName?: string
    engineVariantId?: string
    engineLabel?: string
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
    transmission?: string
    manualVehicleConfiguration?: boolean
    drivetrain?: DrivetrainType
    comment?: string
  }
}

export interface ConsumerImportInput {
  operations?: ImportOperations
  intent?: ImportConsumerIntent
  mode: ImportCalculationMode
  totalBudget?: number
  vehiclePrice?: number
  sourceMarket: ImportSourceMarket
  yearFrom?: number
  vehicleYear?: number
  engineType?: ConsumerEngineType
  engineVolumeLiters?: number
  engineCapacityCc?: number
  vehiclePreference?: ImportCalculationInput['vehiclePreference']
}

export interface ImportCalculationComponent {
  label: string
  amount?: number
  amountCurrency?: 'USD' | 'EUR' | 'BYN'
  min?: number
  max?: number
  status: 'estimated' | 'included' | 'requiresClarification' | 'notVerified' | 'calculated' | 'notApplicable'
  customerVisible: boolean
  reason?: string
}

export interface BusinessRegulatoryComponents {
  importDuty: ImportCalculationComponent
  importVAT: ImportCalculationComponent
  exciseIfApplicable: ImportCalculationComponent
  recyclingFee: ImportCalculationComponent
  otherMandatoryPayments: ImportCalculationComponent
}

export interface ImportCalculationResult {
  mode: ImportCalculationMode
  confidence: ImportCalculationConfidence
  vehicleAcquisition?: number
  searchBudget?: number
  auctionAndTransactionCosts: ImportCalculationComponent
  logistics: ImportCalculationComponent
  customs: ImportCalculationComponent
  recyclingFee: ImportCalculationComponent
  mandatoryFees: ImportCalculationComponent
  service: ImportCalculationComponent
  riskReserve: ImportCalculationComponent
  businessComponents?: BusinessRegulatoryComponents
  estimatedTotal?: number
  totalRange?: { min: number; max: number }
  missingInputs: string[]
  assumptions: string[]
  disclaimers: string[]
  ruleset: ImportRuleset
  appliedRulesets: ImportRuleset[]
  planningEstimate?: ImportPlanningEstimate
  regulatoryBreakdown?: {
    customsDutyEUR?: number
    customsDutyUSD?: number
    recyclingFeeBYN?: number
    recyclingFeeUSD?: number
    ageBand?: PersonalVehicleAgeBand | RecyclingAgeBand
  }
}

export interface ImportPlanningEstimate {
  status: 'planning'
  customerBudget: number
  safeSearchMin: number
  safeSearchMax: number
  targetSearchBudget: number
  estimatedAllInMin: number
  estimatedAllInMax: number
  costRanges: {
    vehicle: PlanningCostRange
    transaction: PlanningCostRange
    logistics: PlanningCostRange
    customs: PlanningCostRange
    recyclingFee: PlanningCostRange
    service: PlanningCostRange
  }
  assumptions: string[]
  uncertainties: string[]
}

export interface PlanningCostRange {
  min?: number
  max?: number
  label?: string
}

export interface ImportRequest {
  contact: {
    name: string
    phoneOrTelegram: string
    preferredContact: 'phone' | 'telegram'
  }
  budget?: number
  vehiclePreference?: ImportCalculationInput['vehiclePreference']
  sourceMarket: ImportSourceMarket
  destinationMarket: ImportDestinationMarket
  dealStructure?: ImportDealStructure
  selectionContext?: Record<string, string>
  calculationSnapshot: ImportCalculationResult
  comment?: string
  createdAt?: string
}

type PersonalVehicleAgeBand = 'lte3' | 'gt3lte5' | 'gt5'
type RecyclingAgeBand = 'lte3' | 'gt3'

interface PersonalCustomsCalculation {
  status: RegulatoryComponentStatus
  amountEUR?: number
  missingInputs: string[]
  reason?: string
  ageBand?: PersonalVehicleAgeBand
}

interface RecyclingFeeCalculation {
  status: RegulatoryComponentStatus
  amountBYN?: number
  missingInputs: string[]
  reason?: string
  ageBand?: RecyclingAgeBand
}

const regulatoryDate = '2026-09-28'

export const defaultImportServiceEconomics: ImportServiceEconomicsConfig = {
  minimumMargin: 1500,
  riskReserve: {
    minimumAmount: 700,
    percentage: 0.035,
    maximumAmount: 1800,
  },
}

export const configuredImportExchangeRates: ExchangeRateSnapshot = {
  eurToUsd: { rate: 1.1, effectiveAt: regulatoryDate, source: 'manual' },
  usdToByn: { rate: 3.25, effectiveAt: regulatoryDate, source: 'manual' },
}

const eaeuPersonalCarRuleset: ImportRuleset = {
  id: 'EAEU_PERSONAL_8703_TABLE2_107_2026',
  jurisdiction: 'EAEU',
  sourceMarket: 'europe',
  destinationMarket: 'belarus',
  dealStructure: 'personal',
  effectiveFrom: '2026-04-18',
  version: 'Decision-107-current-2026-09-28',
  sourceReferences: [
    {
      title: 'Decision of the Council of the Eurasian Economic Commission No. 107 of 20 Dec 2017, Appendix 2, Table 2',
      url: 'https://eec.eaeunion.org/upload/medialibrary/c30/8uxy42l5mogucd8lnp9q3wtc4igi2vki/Prilozhenie-2_107.pdf',
      effectiveFrom: '2018-03-29',
    },
  ],
  requiredInputs: ['vehiclePrice', 'engineCapacity', 'releaseDate or non-boundary vehicleYear', 'exchangeRates.eurToUsd'],
  regulatoryStatus: 'verified',
}

const byRecyclingRuleset: ImportRuleset = {
  id: 'BY_RECYCLING_FEE_RESOLUTION_195_2026',
  jurisdiction: 'BY',
  sourceMarket: 'any',
  destinationMarket: 'belarus',
  dealStructure: 'undetermined',
  effectiveFrom: '2026-04-29',
  version: 'Resolution-195-current-2026-09-28',
  sourceReferences: [
    {
      title: 'Belarus Council of Ministers Resolution No. 195 of 23 Apr 2026, Appendix 2',
      url: 'https://pravo.by/document/?guid=12551&p0=C22600195',
      effectiveFrom: '2026-04-29',
    },
    {
      title: 'Belarus Ministry of Taxes and Duties: recycling-fee object, rates reference and Resolution No. 195 link',
      url: 'https://nalog.gov.by/entrepreneurs/taxes/taxes_paid_by_entrepreneurs/recycling_collection/',
      effectiveFrom: '2026-04-29',
    },
  ],
  requiredInputs: ['dealStructure', 'releaseDate or non-boundary vehicleYear', 'engineCapacity or propulsionType', 'exchangeRates.usdToByn'],
  regulatoryStatus: 'verified',
}

const placeholderRulesets: Record<ImportDestinationMarket, ImportRuleset> = {
  belarus: {
    id: 'BY_IMPORT_PLACEHOLDER_UNVERIFIED',
    jurisdiction: 'BY',
    sourceMarket: 'any',
    destinationMarket: 'belarus',
    dealStructure: 'undetermined',
    effectiveFrom: regulatoryDate,
    version: 'requires-clarification',
    sourceReferences: [],
    requiredInputs: [],
    regulatoryStatus: 'placeholder',
  },
  russia: {
    id: 'RU_IMPORT_PLACEHOLDER_UNVERIFIED',
    jurisdiction: 'BY',
    sourceMarket: 'any',
    destinationMarket: 'russia',
    dealStructure: 'undetermined',
    effectiveFrom: regulatoryDate,
    version: 'requires-clarification',
    sourceReferences: [],
    requiredInputs: [],
    regulatoryStatus: 'placeholder',
  },
}

const lte3ValueBrackets = [
  { maxEUR: 8500, percent: 0.54, minPerCcEUR: 2.5 },
  { maxEUR: 16700, percent: 0.48, minPerCcEUR: 3.5 },
  { maxEUR: 42300, percent: 0.48, minPerCcEUR: 5.5 },
  { maxEUR: 84500, percent: 0.48, minPerCcEUR: 7.5 },
  { maxEUR: 169000, percent: 0.48, minPerCcEUR: 15 },
  { maxEUR: Infinity, percent: 0.48, minPerCcEUR: 20 },
]

const gt3lte5CcRates = [
  { maxCc: 1000, rateEUR: 1.5 },
  { maxCc: 1500, rateEUR: 1.7 },
  { maxCc: 1800, rateEUR: 2.5 },
  { maxCc: 2300, rateEUR: 2.7 },
  { maxCc: 3000, rateEUR: 3 },
  { maxCc: Infinity, rateEUR: 3.6 },
]

const gt5CcRates = [
  { maxCc: 1000, rateEUR: 3 },
  { maxCc: 1500, rateEUR: 3.2 },
  { maxCc: 1800, rateEUR: 3.5 },
  { maxCc: 2300, rateEUR: 4.8 },
  { maxCc: 3000, rateEUR: 5 },
  { maxCc: Infinity, rateEUR: 5.7 },
]

const recyclingBusinessIceRates = [
  { maxCc: 1000, lte3: 6811.16, gt3: 17386.97 },
  { maxCc: 2000, lte3: 25226.22, gt3: 44374.56 },
  { maxCc: 3000, lte3: 70885.91, gt3: 107322.94 },
  { maxCc: 3500, lte3: 81393.68, gt3: 124611.62 },
  { maxCc: Infinity, lte3: 103649, gt3: 136253.33 },
]

export function calculateImportPlan(input: ImportCalculationInput): ImportCalculationResult {
  const normalizedInput = normalizeInput(input)
  const logistics = getLogisticsEstimate(normalizedInput.sourceMarket, normalizedInput.operations)
  const planningEstimate = normalizedInput.mode === 'totalBudget' ? calculatePlanningEstimate(normalizedInput, logistics) : undefined
  const vehicleBase = normalizedInput.mode === 'vehiclePrice'
    ? normalizedInput.vehiclePrice
    : planningEstimate?.targetSearchBudget ?? solveSafeAcquisitionBudget(normalizedInput, logistics.estimate)
  const transactionCosts = vehicleBase ? estimateTransactionCosts(vehicleBase, normalizedInput.sourceMarket) : undefined
  const serviceMargin = vehicleBase ? estimateServiceMargin(vehicleBase, economicsFor(normalizedInput)) : undefined
  const riskReserve = vehicleBase ? estimateRiskReserve(vehicleBase, economicsFor(normalizedInput).riskReserve) : undefined
  const customs = vehicleBase ? calculateCustoms({ ...normalizedInput, vehiclePrice: vehicleBase }) : calculateCustoms(normalizedInput)
  const recycling = vehicleBase ? calculateRecyclingFee({ ...normalizedInput, vehiclePrice: vehicleBase }) : calculateRecyclingFee(normalizedInput)
  const customsUSD = convertEURToUSD(customs.amountEUR, normalizedInput.exchangeRates)
  const recyclingUSD = convertBYNToUSD(recycling.amountBYN, normalizedInput.exchangeRates)
  const missingInputs = unique([
    ...customs.missingInputs,
    ...recycling.missingInputs,
    ...(customs.amountEUR && customsUSD === undefined ? ['exchangeRates.eurToUsd'] : []),
    ...(recycling.amountBYN && recyclingUSD === undefined ? ['exchangeRates.usdToByn'] : []),
  ])
  const regulatoryComplete = customs.status !== 'requiresClarification' &&
    recycling.status !== 'requiresClarification' &&
    missingInputs.length === 0
  const estimatedTotal = vehicleBase && transactionCosts && serviceMargin && riskReserve
    ? Math.round(allInCost(vehicleBase,normalizedInput.sourceMarket,logistics.estimate,customsUSD??0,recyclingUSD??0,normalizedInput.operations))
    : normalizedInput.totalBudget
  const confidence: ImportCalculationConfidence = regulatoryComplete
    ? 'verifiedEstimate'
    : vehicleBase
      ? 'partialEstimate'
      : 'requiresClarification'

  return {
    mode: normalizedInput.mode,
    confidence,
    vehicleAcquisition: normalizedInput.mode === 'vehiclePrice' ? vehicleBase : undefined,
    searchBudget: normalizedInput.mode === 'totalBudget' ? planningEstimate?.targetSearchBudget ?? (regulatoryComplete ? vehicleBase : undefined) : undefined,
    auctionAndTransactionCosts: {
      label: 'Расходы площадки / сделки',
      amount: transactionCosts,
      amountCurrency: 'USD',
      status: transactionCosts ? 'estimated' : 'requiresClarification',
      customerVisible: true,
    },
    logistics: {
      label: 'Логистика',
      min: logistics.min,
      max: logistics.max,
      amount: logistics.estimate,
      amountCurrency: 'USD',
      status: 'estimated',
      customerVisible: true,
    },
    customs: {
      label: 'Таможенные платежи',
      amount: customsUSD,
      amountCurrency: 'USD',
      status: customs.status === 'calculated' ? 'calculated' : customs.status === 'notApplicable' ? 'notApplicable' : 'requiresClarification',
      customerVisible: true,
      reason: customs.reason,
    },
    recyclingFee: {
      label: 'Утилизационный сбор',
      amount: recyclingUSD,
      amountCurrency: 'USD',
      status: recycling.status === 'calculated' ? 'calculated' : recycling.status === 'notApplicable' ? 'notApplicable' : 'requiresClarification',
      customerVisible: true,
      reason: recycling.reason,
    },
    mandatoryFees: {
      label: 'Обязательные платежи',
      amount: addDefined(customsUSD, recyclingUSD),
      amountCurrency: 'USD',
      status: regulatoryComplete ? 'calculated' : 'requiresClarification',
      customerVisible: false,
    },
    service: {
      label: 'Организация сделки и сопровождение',
      amount: serviceMargin,
      amountCurrency: 'USD',
      status: serviceMargin ? 'included' : 'requiresClarification',
      customerVisible: true,
    },
    riskReserve: {
      label: 'Внутренний резерв на изменение расходов',
      amount: riskReserve,
      amountCurrency: 'USD',
      status: riskReserve ? 'estimated' : 'requiresClarification',
      customerVisible: false,
    },
    businessComponents: normalizedInput.dealStructure === 'business' ? buildBusinessComponents(recycling) : undefined,
    estimatedTotal,
    totalRange: vehicleBase ? {
      min: Math.round(allInCost(vehicleBase, normalizedInput.sourceMarket, logistics.min, customsUSD ?? 0, recyclingUSD ?? 0, normalizedInput.operations)),
      max: Math.round(allInCost(vehicleBase, normalizedInput.sourceMarket, logistics.max, customsUSD ?? 0, recyclingUSD ?? 0, normalizedInput.operations)),
    } : undefined,
    missingInputs,
    assumptions: buildAssumptions(normalizedInput, logistics, regulatoryComplete),
    disclaimers: [
      regulatoryComplete
        ? 'Расчёт сделан с небольшим запасом на изменение сопутствующих расходов.'
        : 'Чтобы рассчитать реальный бюджет для поиска, нужно уточнить недостающие параметры.',
      'Финальный расчёт согласуется до покупки автомобиля.',
      'После согласования параметров специалист объяснит условия поиска, размер предоплаты и порядок её возврата до начала работы.',
    ],
    ruleset: selectPrimaryRuleset(normalizedInput),
    appliedRulesets: selectAppliedRulesets(normalizedInput, customs, recycling),
    planningEstimate,
    regulatoryBreakdown: {
      customsDutyEUR: customs.amountEUR,
      customsDutyUSD: customsUSD,
      recyclingFeeBYN: recycling.amountBYN,
      recyclingFeeUSD: recyclingUSD,
      ageBand: customs.ageBand ?? recycling.ageBand,
    },
  }
}

function calculatePlanningEstimate(input: ImportCalculationInput, logistics: ImportLogisticsConfig): ImportPlanningEstimate | undefined {
  if (!input.totalBudget || input.totalBudget <= 0) return undefined

  const engineCcRange = getPlanningEngineRange(input)
  const ageBands = getPlanningAgeBands(input.vehicleYear ?? input.vehiclePreference?.yearFrom, Boolean(input.vehicleYear))
  const scenarioCost = (price: number) => calculatePlanningCostAtPrice(price, input, logistics, ageBands, engineCcRange)
  const initialCost = scenarioCost(1000)
  if (!isFinitePlanningCost(initialCost.max)) return undefined

  let low = 0
  let high = Math.max(1000, input.totalBudget)
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2
    const cost = scenarioCost(mid)
    if (!isFinitePlanningCost(cost.max)) return undefined
    if (cost.max <= input.totalBudget) low = mid
    else high = mid
  }

  const safeSearchMax = roundDownToStep(low, 500)
  if (!Number.isFinite(safeSearchMax) || safeSearchMax <= 0 || safeSearchMax >= input.totalBudget) return undefined
  const spread = Math.max(1500, safeSearchMax * 0.12)
  const safeSearchMin = Math.max(500, roundDownToStep(safeSearchMax - spread, 500))
  if (safeSearchMin <= 0 || safeSearchMin >= safeSearchMax) return undefined

  const minPriceCost = scenarioCost(safeSearchMin)
  const maxPriceCost = scenarioCost(safeSearchMax)
  const estimatedAllInMin = Math.round(minPriceCost.min)
  const estimatedAllInMax = Math.round(maxPriceCost.max)
  if (estimatedAllInMax > input.totalBudget) return undefined

  return {
    status: 'planning',
    customerBudget: input.totalBudget,
    safeSearchMin,
    safeSearchMax,
    targetSearchBudget: safeSearchMax,
    estimatedAllInMin,
    estimatedAllInMax,
    costRanges: {
      vehicle: { min: safeSearchMin, max: safeSearchMax },
      transaction: {
        min: estimateTransactionCosts(safeSearchMin, getPlanningSourceMarket(input.sourceMarket)),
        max: estimateTransactionCosts(safeSearchMax, getPlanningSourceMarket(input.sourceMarket)),
      },
      logistics: { min: logistics.min, max: logistics.max },
      customs: mergePlanningRanges(minPriceCost.customs, maxPriceCost.customs),
      recyclingFee: mergePlanningRanges(minPriceCost.recyclingFee, maxPriceCost.recyclingFee),
      service: { label: 'включено' },
    },
    assumptions: [
      'Это ориентир для поиска, а не финальная калькуляция конкретного автомобиля.',
      'В ориентире оставлен небольшой запас на изменение сопутствующих расходов.',
      'После выбора машины пересчитаем обязательные платежи по её фактическим параметрам.',
    ],
    uncertainties: buildPlanningUncertainties(input, engineCcRange, ageBands),
  }
}

function calculatePlanningCostAtPrice(
  price: number,
  input: ImportCalculationInput,
  logistics: ImportLogisticsConfig,
  ageBands: PersonalVehicleAgeBand[],
  engineCcRange: { min: number; max: number } | undefined
) {
  const customs = calculatePlanningCustomsRange(price, input, ageBands, engineCcRange)
  const recyclingFee = calculatePlanningRecyclingRange(input, ageBands)
  const customsMin = customs.min ?? 0
  const customsMax = customs.max ?? customsMin
  const recyclingMin = recyclingFee.min ?? 0
  const recyclingMax = recyclingFee.max ?? recyclingMin

  return {
    min: allInCost(price,input.sourceMarket,logistics.min,customsMin,recyclingMin,input.operations),
    max: allInCost(price,input.sourceMarket,logistics.max,customsMax,recyclingMax,input.operations),
    customs,
    recyclingFee,
  }
}

function calculatePlanningCustomsRange(
  price: number,
  input: ImportCalculationInput,
  ageBands: PersonalVehicleAgeBand[],
  engineCcRange: { min: number; max: number } | undefined
): PlanningCostRange {
  const propulsion = getPropulsion(input)
  if (propulsion === 'electric' || propulsion === 'hybrid') return { label: 'зависит от автомобиля' }
  if (!engineCcRange) return { label: 'зависит от объёма двигателя' }
  const values: number[] = []
  for (const ageBand of ageBands) {
    for (const engineCc of [engineCcRange.min, engineCcRange.max]) {
      const amountEUR = calculatePersonalCustomsDutyEUR(price, engineCc, ageBand, input.exchangeRates)
      const amountUSD = convertEURToUSD(amountEUR, input.exchangeRates)
      if (typeof amountUSD === 'number') values.push(amountUSD)
    }
  }
  if (!values.length) return { label: 'зависит от автомобиля' }
  return { min: Math.min(...values), max: Math.max(...values) }
}

function buildPlanningCustomsTrace(input: ImportCalculationInput, planning: ImportPlanningEstimate) {
  const engineCcRange = getPlanningEngineRange(input)
  const ageBands = getPlanningAgeBands(input.vehicleYear ?? input.vehiclePreference?.yearFrom, Boolean(input.vehicleYear))
  if (!engineCcRange) return undefined
  const traces: ImportCalculationTrace['customsCalculationBasis'] = []
  for (const acquisitionPrice of [planning.safeSearchMin, planning.safeSearchMax]) {
    for (const ageBand of ageBands) {
      for (const engineCapacity of [...new Set([engineCcRange.min, engineCcRange.max])]) {
        const amountEUR = calculatePersonalCustomsDutyEUR(acquisitionPrice, engineCapacity, ageBand, input.exchangeRates)
        traces.push({
          acquisitionPrice,
          engineCapacity,
          ageBand,
          amountUSD: convertEURToUSD(amountEUR, input.exchangeRates),
        })
      }
    }
  }
  return traces
}

function buildConcreteCustomsTrace(input: ImportCalculationInput, acquisitionPrice: number) {
  const age = resolvePersonalAgeBand(input)
  if (age.status !== 'resolved' || !input.engineCapacity) return undefined
  const amountEUR = calculatePersonalCustomsDutyEUR(acquisitionPrice, input.engineCapacity, age.ageBand, input.exchangeRates)
  return [{
    acquisitionPrice,
    engineCapacity: input.engineCapacity,
    ageBand: age.ageBand,
    amountUSD: convertEURToUSD(amountEUR, input.exchangeRates),
  }]
}

function calculatePlanningRecyclingRange(input: ImportCalculationInput, ageBands: PersonalVehicleAgeBand[]): PlanningCostRange {
  const values = ageBands
    .map((ageBand) => convertBYNToUSD(ageBand === 'lte3' ? 624.92 : 1282.02, input.exchangeRates))
    .filter((value): value is number => typeof value === 'number')
  if (!values.length) return { label: 'зависит от автомобиля' }
  return { min: Math.min(...values), max: Math.max(...values) }
}

export function normalizeImportInput(input: ConsumerImportInput): ImportCalculationInput {
  const fuelAndPropulsion = mapConsumerEngineType(input.engineType)
  const useSpecificVehicleYear = input.mode === 'vehiclePrice' || input.intent === 'budget_specific_vehicle'
  return {
    mode: input.mode,
    totalBudget: input.mode === 'totalBudget' ? input.totalBudget : undefined,
    vehiclePrice: input.mode === 'vehiclePrice' ? input.vehiclePrice : undefined,
    vehicleYear: useSpecificVehicleYear ? input.vehicleYear : undefined,
    engineCapacity: input.engineType === 'electric' ? undefined : input.engineCapacityCc ?? litersToCubicCentimeters(input.engineVolumeLiters),
    fuelType: fuelAndPropulsion.fuelType,
    propulsionType: fuelAndPropulsion.propulsionType,
    sourceMarket: input.sourceMarket,
    destinationMarket: 'belarus',
    dealStructure: input.mode === 'vehiclePrice' ? 'personal' : 'undetermined',
    eaeuStatus: 'unknown',
    operations: input.operations,
    exchangeRates: input.operations?.exchangeRates ?? configuredImportExchangeRates,
    vehiclePreference: {
      ...input.vehiclePreference,
      yearFrom: input.mode === 'totalBudget' && !useSpecificVehicleYear ? input.yearFrom : input.vehiclePreference?.yearFrom,
    },
  }
}

export function calculateConsumerImportPlan(input: ConsumerImportInput) {
  return calculateImportPlan(normalizeImportInput(input))
}

export function deriveImportConsumerIntent(mode: ImportCalculationMode, vehicleIntent: 'knownModel' | 'helpChoose'): ImportConsumerIntent {
  if (mode === 'totalBudget' && vehicleIntent === 'helpChoose') return 'budget_discovery'
  if (mode === 'totalBudget' && vehicleIntent === 'knownModel') return 'budget_specific_vehicle'
  if (mode === 'vehiclePrice' && vehicleIntent === 'knownModel') return 'known_price_specific_vehicle'
  return 'known_price_discovery'
}

export function buildImportCalculationTrace(
  intent: ImportConsumerIntent,
  input: ConsumerImportInput,
  result: ImportCalculationResult
): ImportCalculationTrace {
  const normalized = normalizeImportInput({ ...input, intent })
  const planning = result.planningEstimate
  const customsBasis = planning
    ? buildPlanningCustomsTrace(normalized, planning)
    : normalized.vehiclePrice
      ? buildConcreteCustomsTrace(normalized, normalized.vehiclePrice)
      : undefined

  return {
    intent,
    ...(input.operations?.formulas?{commercialFormulas:{...input.operations.formulas}}:{}),
    normalizedVehicleFacts: {
      vehicleYear: normalized.vehicleYear,
      fuelType: normalized.fuelType,
      propulsionType: normalized.propulsionType,
      engineCapacity: normalized.engineCapacity,
      drivetrain: normalized.vehiclePreference?.drivetrain,
    },
    scenarioInputs: {
      mode: normalized.mode,
      sourceMarket: normalized.sourceMarket,
      vehiclePrice: normalized.vehiclePrice,
      totalBudget: normalized.totalBudget,
      safeSearchMin: planning?.safeSearchMin,
      safeSearchMax: planning?.safeSearchMax,
    },
    ruleset: result.ruleset.id,
    ageCategory: result.regulatoryBreakdown?.ageBand,
    customsCalculationBasis: customsBasis,
    exchangeRateSnapshot: normalized.exchangeRates,
    costComponents: {
      estimatedTotal: result.estimatedTotal,
      customsUSD: result.regulatoryBreakdown?.customsDutyUSD,
      recyclingUSD: result.regulatoryBreakdown?.recyclingFeeUSD,
      logisticsMin: result.logistics.min,
      logisticsMax: result.logistics.max,
    },
    marketFeasibility: 'unknown',
  }
}

export function litersToCubicCentimeters(value?: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  return Math.round(value * 1000)
}

function calculateCustoms(input: ImportCalculationInput): PersonalCustomsCalculation {
  if (input.destinationMarket !== 'belarus') {
    return { status: 'requiresClarification', missingInputs: ['destinationMarket'], reason: 'Для этого направления ruleset не реализован.' }
  }

  if (input.sourceMarket === 'russia') {
    if (input.eaeuStatus === 'union_goods') return { status: 'notApplicable', missingInputs: [], reason: 'Товар подтверждён как товар ЕАЭС.' }
    return { status: 'requiresClarification', missingInputs: ['eaeuStatus'], reason: 'Нужно подтвердить статус товара ЕАЭС.' }
  }

  if (input.sourceMarket !== 'europe') {
    return { status: 'requiresClarification', missingInputs: ['sourceMarket'], reason: 'Для точного customs расчёта нужен конкретный источник.' }
  }

  if (input.dealStructure === 'business') {
    return { status: 'requiresClarification', missingInputs: ['tnvedClassification'], reason: 'Коммерческий импорт требует точной классификации ТН ВЭД и налоговой базы.' }
  }

  if (input.dealStructure !== 'personal') {
    return { status: 'requiresClarification', missingInputs: ['dealStructure'], reason: 'Нужно определить структуру сделки.' }
  }

  const propulsion = getPropulsion(input)
  if (propulsion === 'electric') {
    return { status: 'requiresClarification', missingInputs: ['evTariffReliefEligibility'], reason: 'Для электромобилей действуют специальные правила и возможные льготы.' }
  }
  if (propulsion === 'hybrid') {
    return { status: 'requiresClarification', missingInputs: ['tnvedClassification'], reason: 'Гибрид требует точной классификации и подтверждения применимой категории.' }
  }

  const missing: string[] = []
  if (!input.vehiclePrice) missing.push('vehiclePrice')
  if (!input.engineCapacity) missing.push('engineCapacity')
  const age = resolvePersonalAgeBand(input)
  if (age.status === 'requiresClarification') {
    missing.push('releaseDate')
    return { status: 'requiresClarification', missingInputs: unique(missing), reason: age.reason }
  }
  if (missing.length) return { status: 'requiresClarification', missingInputs: unique(missing) }

  const engineCc = input.engineCapacity as number
  const vehicleValueEUR = convertUSDToEUR(input.vehiclePrice as number, input.exchangeRates)
  if (vehicleValueEUR === undefined) {
    return { status: 'requiresClarification', missingInputs: ['exchangeRates.eurToUsd'], reason: 'Нужен ручной или официальный курс EUR/USD.' }
  }

  if (age.ageBand === 'lte3') {
    return {
      status: 'calculated',
      amountEUR: calculatePersonalCustomsDutyEUR(input.vehiclePrice as number, engineCc, age.ageBand, input.exchangeRates),
      missingInputs: [],
      ageBand: age.ageBand,
    }
  }

  return {
    status: 'calculated',
    amountEUR: calculatePersonalCustomsDutyEUR(input.vehiclePrice as number, engineCc, age.ageBand, input.exchangeRates),
    missingInputs: [],
    ageBand: age.ageBand,
  }
}

function calculatePersonalCustomsDutyEUR(
  vehiclePriceUSD: number,
  engineCc: number,
  ageBand: PersonalVehicleAgeBand,
  exchangeRates?: ExchangeRateSnapshot
) {
  if (ageBand === 'lte3') {
    const vehicleValueEUR = convertUSDToEUR(vehiclePriceUSD, exchangeRates)
    if (vehicleValueEUR === undefined) return undefined
    const bracket = lte3ValueBrackets.find((item) => vehicleValueEUR <= item.maxEUR) ?? lte3ValueBrackets[lte3ValueBrackets.length - 1]
    const percentDuty = vehicleValueEUR * bracket.percent
    const minDuty = engineCc * bracket.minPerCcEUR
    return roundMoney(Math.max(percentDuty, minDuty))
  }
  const table = ageBand === 'gt3lte5' ? gt3lte5CcRates : gt5CcRates
  const rate = table.find((item) => engineCc <= item.maxCc)?.rateEUR
  return roundMoney(engineCc * (rate as number))
}

function calculateRecyclingFee(input: ImportCalculationInput): RecyclingFeeCalculation {
  if (input.destinationMarket !== 'belarus') {
    return { status: 'requiresClarification', missingInputs: ['destinationMarket'], reason: 'Утилизационный сбор реализован только для Беларуси.' }
  }

  const age = resolveRecyclingAgeBand(input)
  if (age.status === 'requiresClarification') {
    return { status: 'requiresClarification', missingInputs: ['releaseDate'], reason: age.reason }
  }

  if (input.dealStructure === 'personal') {
    return {
      status: 'calculated',
      amountBYN: age.ageBand === 'lte3' ? 624.92 : 1282.02,
      missingInputs: [],
      ageBand: age.ageBand,
    }
  }

  if (input.dealStructure === 'business') {
    const propulsion = getPropulsion(input)
    if (propulsion === 'electric') {
      return {
        status: 'calculated',
        amountBYN: age.ageBand === 'lte3' ? 1229.28 : 2950.38,
        missingInputs: [],
        ageBand: age.ageBand,
      }
    }
    if (!input.engineCapacity) return { status: 'requiresClarification', missingInputs: ['engineCapacity'], reason: 'Для бизнес-ставки нужен объём двигателя.' }
    const rate = recyclingBusinessIceRates.find((item) => (input.engineCapacity as number) <= item.maxCc)
    return {
      status: 'calculated',
      amountBYN: age.ageBand === 'lte3' ? rate?.lte3 : rate?.gt3,
      missingInputs: [],
      ageBand: age.ageBand,
    }
  }

  return { status: 'requiresClarification', missingInputs: ['dealStructure'], reason: 'Нужно определить применимость личной или коммерческой ставки утильсбора.' }
}

function solveSafeAcquisitionBudget(input: ImportCalculationInput, logisticsEstimate: number) {
  if (!input.totalBudget) return undefined
  const canCalculateRegulatory = (price: number) => {
    const pricedInput = { ...input, vehiclePrice: price }
    const customs = calculateCustoms(pricedInput)
    const recycling = calculateRecyclingFee(pricedInput)
    const customsUSD = convertEURToUSD(customs.amountEUR, input.exchangeRates)
    const recyclingUSD = convertBYNToUSD(recycling.amountBYN, input.exchangeRates)
    if (customs.status === 'requiresClarification' || recycling.status === 'requiresClarification') return undefined
    if (customs.amountEUR && customsUSD === undefined) return undefined
    if (recycling.amountBYN && recyclingUSD === undefined) return undefined
    return allInCost(price, input.sourceMarket, logisticsEstimate, customsUSD ?? 0, recyclingUSD ?? 0, input.operations)
  }

  if (canCalculateRegulatory(1000) === undefined) return undefined

  let low = 0
  let high = Math.max(1000, input.totalBudget)
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2
    const cost = canCalculateRegulatory(mid)
    if (cost === undefined) return undefined
    if (cost <= input.totalBudget) low = mid
    else high = mid
  }
  return Math.max(0, Math.floor(low / 100) * 100)
}

function allInCost(vehiclePrice: number, sourceMarket: ImportSourceMarket, logistics: number, customsUSD: number, recyclingUSD: number, operations?: ImportOperations) {
  return configuredImportTotal({purchasePrice:vehiclePrice,transactionCosts:estimateTransactionCosts(vehiclePrice,sourceMarket),logistics,
    serviceFee:estimateServiceMargin(vehiclePrice,economicsFor({operations})),riskReserve:estimateRiskReserve(vehiclePrice,economicsFor({operations}).riskReserve),
    customs:customsUSD,recyclingFee:recyclingUSD},sourceMarket,operations?.formulas,operations?.formulaFields)
}

function resolvePersonalAgeBand(input: ImportCalculationInput): { status: 'resolved'; ageBand: PersonalVehicleAgeBand } | { status: 'requiresClarification'; reason: string } {
  const months = resolveAgeMonths(input)
  if (months === undefined) return { status: 'requiresClarification', reason: 'Возрастную категорию автомобиля уточним при проверке конкретного варианта.' }
  if (months <= 36) return { status: 'resolved', ageBand: 'lte3' }
  if (months <= 60) return { status: 'resolved', ageBand: 'gt3lte5' }
  return { status: 'resolved', ageBand: 'gt5' }
}

function resolveRecyclingAgeBand(input: ImportCalculationInput): { status: 'resolved'; ageBand: RecyclingAgeBand } | { status: 'requiresClarification'; reason: string } {
  const months = resolveAgeMonths(input)
  if (months === undefined) return { status: 'requiresClarification', reason: 'Возрастную категорию автомобиля уточним по документам перед покупкой.' }
  return { status: 'resolved', ageBand: months <= 36 ? 'lte3' : 'gt3' }
}

function resolveAgeMonths(input: ImportCalculationInput) {
  const calculationDate = new Date(input.calculationDate ?? regulatoryDate)
  if (input.releaseDate) {
    const release = new Date(input.releaseDate)
    if (Number.isNaN(release.getTime())) return undefined
    return monthDiff(release, calculationDate)
  }
  if (!input.vehicleYear) return undefined
  const yearDelta = calculationDate.getUTCFullYear() - input.vehicleYear
  if ([3, 4, 5].includes(yearDelta)) return undefined
  const release = new Date(Date.UTC(input.vehicleYear, 0, 1))
  return monthDiff(release, calculationDate)
}

function monthDiff(from: Date, to: Date) {
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12
  months += to.getUTCMonth() - from.getUTCMonth()
  if (to.getUTCDate() < from.getUTCDate()) months -= 1
  return months
}

function buildBusinessComponents(recycling: RecyclingFeeCalculation): BusinessRegulatoryComponents {
  return {
    importDuty: { label: 'Ввозная пошлина', status: 'requiresClarification', customerVisible: false, reason: 'Требуется точная классификация ТН ВЭД.' },
    importVAT: { label: 'Импортный НДС', status: 'requiresClarification', customerVisible: false, reason: 'Нужна правовая база и база налогообложения.' },
    exciseIfApplicable: { label: 'Акциз при применимости', status: 'requiresClarification', customerVisible: false, reason: 'Применимость требует классификации.' },
    recyclingFee: {
      label: 'Утилизационный сбор',
      amount: recycling.amountBYN,
      amountCurrency: 'BYN',
      status: recycling.status === 'calculated' ? 'calculated' : 'requiresClarification',
      customerVisible: false,
      reason: recycling.reason,
    },
    otherMandatoryPayments: { label: 'Прочие обязательные платежи', status: 'requiresClarification', customerVisible: false },
  }
}

function normalizeInput(input: ImportCalculationInput): ImportCalculationInput {
  return {
    ...input,
    eaeuStatus: input.eaeuStatus ?? 'unknown',
    propulsionType: input.propulsionType ?? getPropulsionFromFuel(input.fuelType),
    calculationDate: input.calculationDate ?? regulatoryDate,
  }
}

function getPropulsion(input: ImportCalculationInput): ImportPropulsionType {
  return input.propulsionType ?? getPropulsionFromFuel(input.fuelType)
}

function getPropulsionFromFuel(fuelType?: FuelType): ImportPropulsionType {
  if (fuelType === 'hybrid') return 'hybrid'
  if (fuelType === 'gasoline' || fuelType === 'diesel') return 'ice'
  return 'unknown'
}

function mapConsumerEngineType(engineType?: ConsumerEngineType): { fuelType?: FuelType; propulsionType: ImportPropulsionType } {
  if (engineType === 'gasoline' || engineType === 'diesel' || engineType === 'hybrid') {
    return { fuelType: engineType, propulsionType: engineType === 'hybrid' ? 'hybrid' : 'ice' }
  }
  if (engineType === 'electric') return { propulsionType: 'electric' }
  return { propulsionType: 'unknown' }
}

function selectPrimaryRuleset(input: ImportCalculationInput) {
  if (input.sourceMarket === 'europe' && input.destinationMarket === 'belarus' && input.dealStructure === 'personal') {
    return eaeuPersonalCarRuleset
  }
  if (input.destinationMarket === 'belarus') return byRecyclingRuleset
  return placeholderRulesets[input.destinationMarket]
}

function getPlanningAgeBands(yearFrom?: number, exactYear = false, asOf = regulatoryDate): PersonalVehicleAgeBand[] {
  if (!yearFrom) return ['lte3', 'gt3lte5', 'gt5']
  const calculationDate = new Date(asOf)
  const currentYear = calculationDate.getUTCFullYear()
  const bands = new Set<PersonalVehicleAgeBand>()
  const endYear = exactYear ? yearFrom : currentYear
  for (let year = Math.max(1900, yearFrom); year <= endYear; year += 1) {
    const newestPossible = monthDiff(new Date(Date.UTC(year, 11, 31)), calculationDate)
    const oldestPossible = monthDiff(new Date(Date.UTC(year, 0, 1)), calculationDate)
    if (newestPossible <= 36) bands.add('lte3')
    if (newestPossible <= 60 && oldestPossible > 36) bands.add('gt3lte5')
    if (oldestPossible > 60) bands.add('gt5')
  }
  return [...bands]
}

function getPlanningEngineRange(input: ImportCalculationInput) {
  const propulsion = getPropulsion(input)
  if (propulsion === 'electric') return undefined
  if (input.engineCapacity) return { min: input.engineCapacity, max: input.engineCapacity }
  if (propulsion === 'ice') return { min: 1400, max: 2500 }
  return undefined
}

function getPlanningSourceMarket(sourceMarket: ImportSourceMarket): ImportSourceMarket {
  if (sourceMarket === 'russia') return 'russia'
  return 'europe'
}

function buildPlanningUncertainties(
  input: ImportCalculationInput,
  engineCcRange: { min: number; max: number } | undefined,
  ageBands: PersonalVehicleAgeBand[]
) {
  const items = [
    'Схему оформления проверим для конкретного автомобиля.',
    'Финальная категория возраста зависит от документов выбранной машины.',
  ]
  if (!engineCcRange && getPropulsion(input) !== 'electric') {
    items.push('Укажите объём двигателя, чтобы точнее оценить бюджет для поиска.')
  }
  if (input.sourceMarket === 'any') {
    items.push('Финальный рынок поиска выберем после сравнения доступных вариантов.')
  }
  if (ageBands.length > 1) {
    items.push('В диапазоне учтены разные возможные возрастные категории автомобиля.')
  }
  return items
}

function mergePlanningRanges(a: PlanningCostRange, b: PlanningCostRange): PlanningCostRange {
  const values = [a.min, a.max, b.min, b.max].filter((value): value is number => typeof value === 'number')
  if (!values.length) return { label: a.label ?? b.label }
  return { min: Math.min(...values), max: Math.max(...values) }
}

function isFinitePlanningCost(value: number) {
  return Number.isFinite(value) && value > 0
}

function roundDownToStep(value: number, step: number) {
  return Math.floor(value / step) * step
}

function selectAppliedRulesets(
  input: ImportCalculationInput,
  customs: PersonalCustomsCalculation,
  recycling: RecyclingFeeCalculation
) {
  const rulesets: ImportRuleset[] = []
  const primary = selectPrimaryRuleset(input)
  if (primary.regulatoryStatus === 'verified' && (customs.status === 'calculated' || customs.status === 'notApplicable')) {
    rulesets.push(primary)
  }
  if (input.destinationMarket === 'belarus' && (recycling.status === 'calculated' || recycling.status === 'notApplicable')) {
    rulesets.push(byRecyclingRuleset)
  }
  if (rulesets.length === 0) rulesets.push(primary)
  return uniqueRulesets(rulesets)
}

function uniqueRulesets(rulesets: ImportRuleset[]) {
  return rulesets.filter((ruleset, index, list) => list.findIndex((item) => item.id === ruleset.id) === index)
}

export function formatImportMoney(value?: number) {
  return typeof value === 'number' ? `$${Math.round(value).toLocaleString('ru-RU')}` : 'требует уточнения'
}

function estimateTransactionCosts(vehiclePrice: number, sourceMarket: ImportSourceMarket) {
  const base = sourceMarket === 'russia' ? 450 : 800
  return Math.round((base + vehiclePrice * 0.025) / 50) * 50
}

function estimateServiceMargin(vehiclePrice: number, config: ImportServiceEconomicsConfig) {
  if (config.marginRate) return Math.max(config.minimumMargin, Math.round(vehiclePrice * config.marginRate))
  return config.minimumMargin
}

function estimateRiskReserve(vehiclePrice: number, config: RiskReserveConfig) {
  const percentageAmount = config.percentage ? vehiclePrice * config.percentage : 0
  const raw = Math.max(config.minimumAmount, percentageAmount)
  return Math.round(Math.min(config.maximumAmount ?? raw, raw))
}

function economicsFor(input: {operations?: ImportOperations}) {return {...defaultImportServiceEconomics, minimumMargin:input.operations?.minimumMargin ?? defaultImportServiceEconomics.minimumMargin}}

function getLogisticsEstimate(sourceMarket: ImportSourceMarket, operations?: ImportOperations): ImportLogisticsConfig {
  if(operations){if(sourceMarket==='europe')return operations.europeLogistics;if(sourceMarket==='russia')return operations.russiaLogistics;return {min:Math.min(operations.europeLogistics.min,operations.russiaLogistics.min),max:Math.max(operations.europeLogistics.max,operations.russiaLogistics.max),estimate:Math.round((operations.europeLogistics.estimate+operations.russiaLogistics.estimate)/200)*100}}
  if (sourceMarket === 'russia') return { min: 500, max: 1000, estimate: 750 }
  if (sourceMarket === 'europe') return { min: 800, max: 1500, estimate: 1200 }
  return { min: 500, max: 1500, estimate: 1000 }
}

function buildAssumptions(input: ImportCalculationInput, logistics: ImportLogisticsConfig, verified: boolean) {
  const source = input.sourceMarket === 'europe' ? 'Европа' : input.sourceMarket === 'russia' ? 'Россия' : 'рынок не выбран заранее'
  const assumptions = [
    `Источник поиска: ${source}.`,
    `Логистика показана диапазоном ${formatImportMoney(logistics.min)}–${formatImportMoney(logistics.max)}.`,
    verified ? 'Обязательные платежи рассчитаны по действующим правилам.' : 'Часть обязательных платежей уточним по конкретному автомобилю.',
  ]
  if (input.vehicleYear) assumptions.push(`Год автомобиля: ${input.vehicleYear}.`)
  if (input.engineCapacity) assumptions.push(`Объём двигателя: ${input.engineCapacity} см³.`)
  return assumptions
}

function convertUSDToEUR(amountUSD: number, exchangeRates?: ExchangeRateSnapshot) {
  const rate = exchangeRates?.eurToUsd?.rate
  return rate ? amountUSD / rate : undefined
}

function convertEURToUSD(amountEUR?: number, exchangeRates?: ExchangeRateSnapshot) {
  const rate = exchangeRates?.eurToUsd?.rate
  return typeof amountEUR === 'number' && rate ? amountEUR * rate : undefined
}

function convertBYNToUSD(amountBYN?: number, exchangeRates?: ExchangeRateSnapshot) {
  const rate = exchangeRates?.usdToByn?.rate
  return typeof amountBYN === 'number' && rate ? amountBYN / rate : undefined
}

function addDefined(...values: Array<number | undefined>) {
  const present = values.filter((value): value is number => typeof value === 'number')
  if (present.length === 0) return undefined
  return present.reduce((sum, value) => sum + value, 0)
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}

function unique(items: string[]) {
  return [...new Set(items.filter(Boolean))]
}

// Backwards-compatible wrapper for legacy widgets outside Phase 5B.
export function calculateImport(
  carValueUSD: number,
  year: number,
  engineCC: number,
  source: 'eu' | 'russia',
  operations?: ImportOperations
) {
  const result = calculateImportPlan({
    mode: 'vehiclePrice',
    operations,
    exchangeRates:operations?.exchangeRates,
    vehiclePrice: carValueUSD,
    vehicleYear: year,
    engineCapacity: engineCC,
    sourceMarket: source === 'eu' ? 'europe' : 'russia',
    destinationMarket: 'belarus',
    dealStructure: 'undetermined',
  })
  return {
    carValue: carValueUSD,
    logistics: result.logistics.amount ?? 0,
    customs: 0,
    excise: 0,
    vat: 0,
    service: result.service.amount ?? 0,
    total: result.estimatedTotal ?? carValueUSD,
  }
}

/** Conservative year-based fallback for staff quotes; unresolved regimes remain undefined. */
export function indicativeImportRegulatoryCosts(input:ImportCalculationInput) {
  const normalized=normalizeInput(input);
  const result=calculateImportPlan(normalized);
  let customs=result.customs.status === "notApplicable" ? 0 : result.customs.amount;
  let recyclingFee=result.recyclingFee.status === "notApplicable" ? 0 : result.recyclingFee.amount;
  let indicative=false;
  if(input.vehicleYear&&input.dealStructure==="personal") {
    const bands=getPlanningAgeBands(input.vehicleYear,true,input.calculationDate);
    if(customs===undefined&&input.sourceMarket==="europe"&&(input.fuelType==="gasoline"||input.fuelType==="diesel")&&input.engineCapacity) {
      customs=calculatePlanningCustomsRange(input.vehiclePrice??1,normalized,bands,{min:input.engineCapacity,max:input.engineCapacity}).max;
      indicative=customs!==undefined;
    }
    if(recyclingFee===undefined){recyclingFee=calculatePlanningRecyclingRange(normalized,bands).max;indicative=indicative||recyclingFee!==undefined;}
  }
  return {customs,recyclingFee,indicative,result};
}
