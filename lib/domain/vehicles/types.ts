export type FuelType = 'gasoline' | 'diesel' | 'hybrid'
export type BodyType = 'crossover' | 'sedan' | 'wagon' | 'hatchback'
export type TransmissionType = 'automatic' | 'manual' | 'robot' | 'cvt'
export type DrivetrainType = 'front' | 'rear' | 'all'
export type SourceMarket = 'belarus' | 'eu' | 'russia' | 'korea' | 'unknown'
export type AvailabilityStatus = 'available' | 'reserved' | 'sold' | 'incoming'
export type VehicleMediaType = 'image'
export type InspectionStatus = 'verified' | 'pending' | 'none' | 'checked' | 'attention' | 'issue' | 'notChecked'

export interface VehicleMedia {
  id: string
  url: string
  type: VehicleMediaType
  alt: string
  isPrimary?: boolean
  sortOrder: number
}

export interface VehicleHistoryItem {
  id: string
  date?: string
  type: 'service' | 'inspection' | 'ownership' | 'import' | 'note'
  title: string
  description?: string
  evidence?: string
}

export interface Vehicle {
  id: string
  slug: string
  identity: {
    vin?: string
    make: string
    model: string
    generation?: string
    trim?: string
    year: number
  }
  pricing: {
    amount: number
    currency: 'USD'
    previousAmount?: number
  }
  specification: {
    owners?: number
    mileage: number
    engine: string
    engineCC: number
    power?: number
    fuelType: FuelType
    transmission?: TransmissionType
    transmissionLabel?: string
    drivetrain?: DrivetrainType
    bodyType?: BodyType
    bodyTypeLabel?: string
    color?: string
  }
  source: {
    market: SourceMarket
    country?: string
    auction?: string
    acquiredAt?: string
    importedAt?: string
  }
  availability: {
    status: AvailabilityStatus
    location?: string
    updatedAt?: string
  }
  media: VehicleMedia[]
  inspection?: {
    status: InspectionStatus
    inspectedAt?: string
    summary?: string
    categories?: Array<{
      name: string
      status: InspectionStatus
      notes?: string
    }>
  }
  history?: VehicleHistoryItem[]
  content: {
    summary?: string
    highlights?: string[]
    considerations?: string[]
    modelGuide?: string
    trustBadge?: string
  }
}
