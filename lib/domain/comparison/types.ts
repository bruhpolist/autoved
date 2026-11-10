import type { VehicleFitAnswers } from '@/lib/domain/vehicles/fit'

export type CompareScenario = VehicleFitAnswers

export interface ComparisonDifference {
  label: string
  values: string[]
  note?: string
}

export interface VehicleTradeoff {
  vehicleId: string
  statements: string[]
}
