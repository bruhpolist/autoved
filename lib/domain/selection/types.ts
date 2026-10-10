import type {
  BodyType,
  DrivetrainType,
  FuelType,
  TransmissionType,
  Vehicle,
} from '@/lib/domain/vehicles/types'

export type SelectionAnnualMileage = 'under10k' | '10to25k' | 'over30k'
export type SelectionEnvironment = 'city' | 'mixed' | 'highway'
export type SelectionUsage = 'solo' | 'couple' | 'family' | 'frequentTrips'
export type SelectionPriority = 'comfort' | 'economy' | 'practicality' | 'dynamics'

export interface SelectionBudget {
  max: number
  target?: number
  currency: 'USD'
}

export interface SelectionRequirements {
  bodyTypes?: BodyType[]
  fuelTypes?: FuelType[]
  drivetrain?: DrivetrainType
  transmission?: TransmissionType
  minimumYear?: number
  maximumMileage?: number
}

export interface SelectionPreferences {
  stockOnly: boolean
  openToImport: boolean
}

export interface SelectionProfile {
  budget: SelectionBudget
  annualMileage: SelectionAnnualMileage
  environment: SelectionEnvironment
  usage: SelectionUsage
  priorities: SelectionPriority[]
  requirements: SelectionRequirements
  preferences: SelectionPreferences
}

export interface VehicleRecommendation {
  vehicle: Vehicle
  reasons: string[]
  considerations: string[]
  matchedRequirements: string[]
  unmetRequirements: string[]
  ownershipEstimate?: {
    total: number
    fuel: number
    maintenance: number
    insurance: number
    repairs: number
    depreciation: number
  }
  internalScore: number
  isNearMatch: boolean
}

export interface SelectionResult {
  recommendations: VehicleRecommendation[]
  nearMatches: VehicleRecommendation[]
  rejectedConstraintSummary: string[]
  inventoryCount: number
}
