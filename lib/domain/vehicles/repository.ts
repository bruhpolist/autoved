// Compatibility facade. Persistent inventory is server-only; no runtime demo fallback.
import 'server-only'
import {publicVehicles,publicVehicle} from '@/lib/server/crm/vehicles'
import {getSimilarVehicles as rank} from './similarity'
import type {Vehicle} from './types'
export const getVehicles=publicVehicles
export const getVehicleByIdOrSlug=publicVehicle
export const getVehicleById=publicVehicle
export const getVehicleBySlug=publicVehicle
export async function getAvailableVehicles(){return (await publicVehicles()).filter(v=>v.availability.status==='available')}
export async function getSimilarVehicles(vehicle:Vehicle,limit=3){return rank(vehicle,await getAvailableVehicles(),limit)}
