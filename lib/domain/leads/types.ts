import type { ImportLeadSnapshot } from '../calculators/import-lead'
import type { SellerAccidentHistory, SellerBodyCondition, SellerDocumentsStatus, SellerIntentType, SellerMechanicalCondition } from '../sell/types'
import type { ValuationReadinessResult } from '../valuation/types'

export type LeadSource =
  | 'import_calculator'
  | 'vehicle_detail'
  | 'vehicle_selection'
  | 'vehicle_compare'
  | 'sell_vehicle'
  | 'general'

export type LeadIntent = 'import' | 'buy' | 'selection' | 'sell' | 'consultation'

export interface LeadContact {
  name: string
  phone: string
  telegram?: string
}

export interface LeadSnapshotBase {
  source: LeadSource
  leadIntent: LeadIntent
  capturedAt: string
}

export interface VehicleLeadSnapshot extends LeadSnapshotBase {
  source: 'vehicle_detail'
  leadIntent: 'buy'
  vehicle: {
    vehicleId: string
    slug: string
    title: string
    year: number
    price: number
    currency: 'USD'
    mileage?: number
    engine?: string
    fuelType?: string
    drivetrain?: string
    transmission?: string
    availability?: string
    sourceCountry?: string
  }
}

export interface SelectionLeadSnapshot extends LeadSnapshotBase {
  source: 'vehicle_selection'
  leadIntent: 'selection'
  profile: {
    budgetMax: number
    budgetTarget?: number
    currency: 'USD'
    usage: string
    annualMileage: string
    environment: string
    priorities: string[]
    requirements: string[]
    openToImport: boolean
  }
  recommendations: Array<{
    vehicleId: string
    slug: string
    title: string
    year: number
    price: number
    currency: 'USD'
    isNearMatch: boolean
  }>
  exactMatchesFound: boolean
  importFallbackSuggested: boolean
}

export interface CompareLeadSnapshot extends LeadSnapshotBase {
  source: 'vehicle_compare'
  leadIntent: 'consultation'
  scenario: {
    annualMileage: string
    environment: string
    usage: string
    priority: string
  }
  vehicles: Array<{
    vehicleId: string
    slug: string
    title: string
    year: number
    price: number
    currency: 'USD'
  }>
}

export interface SellLeadSnapshot extends LeadSnapshotBase {
  source: 'sell_vehicle'
  leadIntent: 'sell'
  vehicle: {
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
    comment?: string
  }
  condition: {
    mileageKm?: number
    mechanicalCondition?: SellerMechanicalCondition
    bodyCondition?: SellerBodyCondition
    seriousAccidentHistory?: SellerAccidentHistory
    documentsStatus?: SellerDocumentsStatus
  }
  sellerIntent: {
    type: SellerIntentType
    desiredVehicleText?: string
  }
  valuation: ValuationReadinessResult
}

export interface GeneralLeadSnapshot extends LeadSnapshotBase {
  source: 'general'
  leadIntent: 'consultation'
  topic: string
}

export type LeadSnapshot =
  | ImportLeadSnapshot
  | VehicleLeadSnapshot
  | SelectionLeadSnapshot
  | CompareLeadSnapshot
  | SellLeadSnapshot
  | GeneralLeadSnapshot

export interface LeadRequest {
  contact: LeadContact
  snapshot: LeadSnapshot
  comment?: string
  website?: string
}

export interface ServerLead extends LeadRequest {
  leadId: string
  receivedAt: string
  source: LeadSource
  leadIntent: LeadIntent
}
