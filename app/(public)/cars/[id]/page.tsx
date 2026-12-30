import VehicleDetailView from '@/components/vehicles/VehicleDetailView'
import {formatFuelType,formatMileage,formatVehiclePrice,formatVehicleTitle} from '@/lib/domain/vehicles/formatters'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {publicVehicle, publicVehicles} from '@/lib/server/crm/vehicles'
import {getSimilarVehicles} from '@/lib/domain/vehicles/similarity'
export async function generateMetadata({ params }: PageProps<'/cars/[id]'>): Promise<Metadata> {
  const { id } = await params
  const vehicle = await publicVehicle(id)
  if (!vehicle) return {}

  return {
    alternates: {canonical: `/cars/${vehicle.slug}`},
    title: `${formatVehicleTitle(vehicle)} ${vehicle.identity.year} — AutoVed`,
    description: `${formatVehicleTitle(vehicle)} ${vehicle.identity.year}: ${formatMileage(vehicle.specification.mileage)}, ${formatFuelType(vehicle.specification.fuelType)}, ${formatVehiclePrice(vehicle)}.`,
  }
}

export default async function CarDetailPage({ params }: PageProps<'/cars/[id]'>) {
  const { id } = await params
  const vehicle = await publicVehicle(id)
  if (!vehicle) notFound()

  const alternatives = getSimilarVehicles(vehicle, (await publicVehicles()).filter(v=>v.availability.status==='available'), 3)

  return <VehicleDetailView vehicle={vehicle} alternatives={alternatives}/>
}
