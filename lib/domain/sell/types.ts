export type SellerMechanicalCondition =
  | 'running_no_known_issues'
  | 'minor_issues'
  | 'needs_repair'
  | 'not_running'

export type SellerBodyCondition =
  | 'no_visible_damage'
  | 'minor_defects'
  | 'damaged_or_needs_repair'

export type SellerAccidentHistory = 'no' | 'yes' | 'unknown'

export type SellerDocumentsStatus = 'ok' | 'has_nuances' | 'needs_clarification'

export type SellerIntentType = 'sell' | 'trade_in'

export interface SellerVehicleInput {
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
  engineCapacityCc?: number
  powerHp?: number
  drivetrain?: string
  transmission?: string
  manualVehicleConfiguration?: boolean
  mileageKm?: number
  comment?: string
}

export interface SellerConditionInput {
  mileageKm?: number
  mechanicalCondition?: SellerMechanicalCondition
  bodyCondition?: SellerBodyCondition
  seriousAccidentHistory?: SellerAccidentHistory
  documentsStatus?: SellerDocumentsStatus
}

export interface SellerIntentInput {
  type: SellerIntentType
  desiredVehicleText?: string
}

export interface SellerVehicleSelectionState {
  makeId: string
  makeQuery: string
  modelId: string
  modelQuery: string
  year: string
  generationId: string
  engineVariantId: string
  engineQuery: string
  manualVehicleConfiguration: boolean
}

