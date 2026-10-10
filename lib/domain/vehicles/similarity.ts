import type { Vehicle } from './types'

function priceDistanceScore(a: Vehicle, b: Vehicle) {
  const diff = Math.abs(a.pricing.amount - b.pricing.amount)
  if (diff <= 3000) return 4
  if (diff <= 7000) return 2
  return 0
}

export function getVehicleSimilarityScore(base: Vehicle, candidate: Vehicle) {
  let score = 0
  if (base.specification.bodyType && base.specification.bodyType === candidate.specification.bodyType) score += 5
  if (base.specification.fuelType === candidate.specification.fuelType) score += 2
  if (base.specification.drivetrain && base.specification.drivetrain === candidate.specification.drivetrain) score += 2
  if (Math.abs(base.identity.year - candidate.identity.year) <= 1) score += 2
  score += priceDistanceScore(base, candidate)
  if (base.identity.make === candidate.identity.make) score += 1
  return score
}

export function getSimilarVehicles(base: Vehicle, inventory: Vehicle[], limit = 3) {
  return inventory
    .filter((vehicle) => vehicle.id !== base.id)
    .map((vehicle) => ({ vehicle, score: getVehicleSimilarityScore(base, vehicle) }))
    .sort((a, b) => b.score - a.score || a.vehicle.pricing.amount - b.vehicle.pricing.amount)
    .slice(0, limit)
    .map(({ vehicle }) => vehicle)
}
