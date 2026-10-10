import type { FuelType } from '@/lib/domain/vehicles/types'

export function calculateOwnership(
  carValueUSD: number,
  fuelType: FuelType,
  annualKm: number,
  cityPercent: number
) {
  const cityL = fuelType === 'diesel' ? 7.5 : fuelType === 'hybrid' ? 5 : 10
  const hwL = fuelType === 'diesel' ? 5.5 : fuelType === 'hybrid' ? 4.5 : 7.5
  const avgL = (cityL * cityPercent + hwL * (100 - cityPercent)) / 100
  const fuelPrice = fuelType === 'diesel' ? 1.98 : 1.85
  const annualFuel = Math.round((annualKm / 100) * avgL * fuelPrice)

  const maintenanceAnnual = fuelType === 'hybrid' ? 1100 : fuelType === 'diesel' ? 1300 : 900
  const insuranceAnnual = 750
  const repairsAnnual = Math.round(carValueUSD * 0.022 * 3.3)
  const depreciationAnnual = Math.round(carValueUSD * 0.13 * 3.3)

  return {
    fuel: Math.round(annualFuel / 12),
    maintenance: Math.round(maintenanceAnnual / 12),
    insurance: Math.round(insuranceAnnual / 12),
    repairs: Math.round(repairsAnnual / 12),
    depreciation: Math.round(depreciationAnnual / 12),
    total: Math.round((annualFuel + maintenanceAnnual + insuranceAnnual + repairsAnnual + depreciationAnnual) / 12),
  }
}
