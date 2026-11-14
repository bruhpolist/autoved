import {
  deriveImportConsumerIntent,
  type ConsumerEngineType,
  type ConsumerImportInput,
  type ImportCalculationMode,
  type ImportConsumerIntent,
  type ImportSourceMarket,
} from './import'
import type { DrivetrainType } from '../vehicles/types'

export type VehicleIntentDraft = 'knownModel' | 'helpChoose'
export type DrivetrainPreference = DrivetrainType | 'any'

export interface KnownVehicleDraft {
  makeId?: string
  makeName?: string
  modelId?: string
  modelName?: string
  vehicleYear?: number
  generationId?: string
  generationName?: string
  engineVariantId?: string
  engineLabel?: string
  fuelType?: string
  engineType?: ConsumerEngineType
  engineCapacityCc?: number
  engineVolumeLiters?: number
  powerHp?: number
  transmission?: string
  drivetrain?: DrivetrainPreference | ''
  manualVehicleConfiguration?: boolean
  comment?: string
}

export interface DiscoveryDraft {
  bodyType?: string
  yearFrom?: number
  engineType?: ConsumerEngineType
  engineVolumeLiters?: number
  drivetrain?: DrivetrainPreference | ''
  comment?: string
}

export interface ImportFormScenarioState {
  mode: ImportCalculationMode
  totalBudgetDraft?: number
  knownPriceDraft?: number
  vehicleIntent: VehicleIntentDraft
  sourceMarket: ImportSourceMarket
  knownVehicleDraft: KnownVehicleDraft
  discoveryDraft: DiscoveryDraft
}

export interface ActiveImportScenario {
  intent: ImportConsumerIntent
  input: ConsumerImportInput
  vehicleIdentity?: string
  engineLabel?: string
  leadConfiguration: {
    engineType?: ConsumerEngineType
    engineVolumeLiters?: number
    engineCapacityCc?: number
    drivetrainPreference?: DrivetrainPreference
  }
  calculationKey: string
}

export function deriveActiveImportScenario(state: ImportFormScenarioState): ActiveImportScenario {
  const intent = deriveImportConsumerIntent(state.mode, state.vehicleIntent)
  const input: ConsumerImportInput = {
    intent,
    mode: state.mode,
    totalBudget: state.mode === 'totalBudget' ? state.totalBudgetDraft : undefined,
    vehiclePrice: state.mode === 'vehiclePrice' ? state.knownPriceDraft : undefined,
    sourceMarket: state.sourceMarket,
  }

  if (state.vehicleIntent === 'knownModel') {
    const draft = state.knownVehicleDraft
    const drivetrainPreference = normalizeDrivetrainPreference(draft.drivetrain)
    input.vehicleYear = draft.vehicleYear
    input.engineType = draft.engineType
    input.engineVolumeLiters = draft.engineCapacityCc ? undefined : draft.engineVolumeLiters
    input.engineCapacityCc = draft.engineCapacityCc
    input.vehiclePreference = {
      makeId: draft.makeId,
      makeName: draft.makeName,
      modelId: draft.modelId,
      modelName: draft.modelName,
      makeModel: [draft.makeName, draft.modelName].filter(Boolean).join(' ') || undefined,
      vehicleYear: draft.vehicleYear,
      generationId: draft.generationId,
      generationName: draft.generationName,
      engineVariantId: draft.engineVariantId,
      engineLabel: draft.engineLabel,
      fuelType: draft.fuelType,
      engineCapacityCc: draft.engineCapacityCc,
      powerHp: draft.powerHp,
      transmission: draft.transmission,
      manualVehicleConfiguration: draft.manualVehicleConfiguration,
      drivetrain: drivetrainForCalculation(drivetrainPreference),
      comment: draft.comment || undefined,
    }
  } else {
    const draft = state.discoveryDraft
    const drivetrainPreference = normalizeDrivetrainPreference(draft.drivetrain)
    input.yearFrom = state.mode === 'totalBudget' ? draft.yearFrom : undefined
    input.engineType = draft.engineType
    input.engineVolumeLiters = draft.engineVolumeLiters
    input.vehiclePreference = {
      bodyType: draft.bodyType || undefined,
      yearFrom: state.mode === 'totalBudget' ? draft.yearFrom : undefined,
      drivetrain: drivetrainForCalculation(drivetrainPreference),
      comment: draft.comment || undefined,
    }
  }

  const vehicleIdentity = state.vehicleIntent === 'knownModel'
    ? formatScenarioVehicleIdentity(state.knownVehicleDraft)
    : undefined

  return {
    intent,
    input,
    vehicleIdentity,
    engineLabel: state.vehicleIntent === 'knownModel' ? state.knownVehicleDraft.engineLabel : undefined,
    leadConfiguration: state.vehicleIntent === 'knownModel'
      ? {
        engineType: state.knownVehicleDraft.engineType,
        engineVolumeLiters: state.knownVehicleDraft.engineCapacityCc ? undefined : state.knownVehicleDraft.engineVolumeLiters,
        engineCapacityCc: state.knownVehicleDraft.engineCapacityCc,
        drivetrainPreference: normalizeDrivetrainPreference(state.knownVehicleDraft.drivetrain),
      }
      : {
        engineType: state.discoveryDraft.engineType,
        engineVolumeLiters: state.discoveryDraft.engineVolumeLiters,
        drivetrainPreference: normalizeDrivetrainPreference(state.discoveryDraft.drivetrain),
      },
    calculationKey: buildActiveCalculationKey(intent, input, vehicleIdentity),
  }
}

export function assertActiveScenarioInvariants(scenario: ActiveImportScenario) {
  if (scenario.intent === 'budget_discovery' || scenario.intent === 'known_price_discovery') {
    const preference = scenario.input.vehiclePreference
    if (preference?.makeId || preference?.makeName || preference?.modelId || preference?.modelName || preference?.vehicleYear || preference?.engineVariantId) {
      throw new Error('Discovery scenario must not include known-vehicle identity')
    }
    if (scenario.vehicleIdentity) throw new Error('Discovery scenario must not expose known-vehicle identity')
  }
  if (scenario.input.mode === 'totalBudget' && scenario.input.vehiclePrice !== undefined) {
    throw new Error('Total-budget scenario must not include vehiclePrice')
  }
  if (scenario.input.mode === 'vehiclePrice' && scenario.input.totalBudget !== undefined) {
    throw new Error('Known-price scenario must not include totalBudget')
  }
}

function buildActiveCalculationKey(intent: ImportConsumerIntent, input: ConsumerImportInput, vehicleIdentity?: string) {
  return JSON.stringify({
    intent,
    mode: input.mode,
    totalBudget: input.totalBudget,
    vehiclePrice: input.vehiclePrice,
    sourceMarket: input.sourceMarket,
    vehicleIdentity,
    vehicleYear: input.vehicleYear,
    engineType: input.engineType,
    engineCapacityCc: input.engineCapacityCc,
    engineVolumeLiters: input.engineVolumeLiters,
    preference: input.vehiclePreference,
  })
}

function formatScenarioVehicleIdentity(draft: KnownVehicleDraft) {
  const name = [draft.makeName, draft.modelName].filter(Boolean).join(' ')
  return [name || undefined, draft.vehicleYear].filter(Boolean).join(' · ') || undefined
}

function normalizeDrivetrainPreference(value?: DrivetrainPreference | ''): DrivetrainPreference | undefined {
  if (value === '') return 'any'
  return value
}

function drivetrainForCalculation(value?: DrivetrainPreference): DrivetrainType | undefined {
  return value === 'any' ? undefined : value
}
