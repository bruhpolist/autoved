import { demoVehicles } from '@/lib/data/vehicles'
import { getSimilarVehicles as rankSimilarVehicles } from './similarity'
import type { Vehicle } from './types'

export function getVehicles(): Vehicle[] {
  return demoVehicles
}

export function getAvailableVehicles(): Vehicle[] {
  return demoVehicles.filter((vehicle) => vehicle.availability.status === 'available')
}

export function getVehicleById(id: string): Vehicle | undefined {
  return demoVehicles.find((vehicle) => vehicle.id === id)
}

export function getVehicleBySlug(slug: string): Vehicle | undefined {
  return demoVehicles.find((vehicle) => vehicle.slug === slug)
}

export function getVehicleByIdOrSlug(idOrSlug: string): Vehicle | undefined {
  return getVehicleBySlug(idOrSlug) ?? getVehicleById(idOrSlug)
}

export function getSimilarVehicles(vehicle: Vehicle, limit = 3): Vehicle[] {
  return rankSimilarVehicles(vehicle, getAvailableVehicles(), limit)
}
