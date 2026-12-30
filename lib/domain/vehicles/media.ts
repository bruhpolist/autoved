import type { Vehicle, VehicleMedia } from './types'

export const MAX_VEHICLE_PHOTOS = 15

export function getPrimaryVehicleImage(vehicle: Vehicle): VehicleMedia | undefined {
  return [...vehicle.media].sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1
    if (!a.isPrimary && b.isPrimary) return 1
    return a.sortOrder - b.sortOrder
  })[0]
}

export function getVehicleGallery(vehicle: Vehicle): VehicleMedia[] {
  return [...vehicle.media].sort((a, b) => a.sortOrder - b.sortOrder)
}
