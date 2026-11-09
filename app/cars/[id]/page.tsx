import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import VehicleAlternatives from '@/components/vehicles/decision/VehicleAlternatives'
import VehicleContactCTA from '@/components/vehicles/decision/VehicleContactCTA'
import VehicleDecisionSummary from '@/components/vehicles/decision/VehicleDecisionSummary'
import VehicleFit from '@/components/vehicles/decision/VehicleFit'
import VehicleHero from '@/components/vehicles/decision/VehicleHero'
import VehicleHistory from '@/components/vehicles/decision/VehicleHistory'
import VehicleInspection from '@/components/vehicles/decision/VehicleInspection'
import VehicleOwnershipCost from '@/components/vehicles/decision/VehicleOwnershipCost'
import VehicleSpecsSection from '@/components/vehicles/decision/VehicleSpecsSection'
import VehicleLeadButton from '@/components/leads/VehicleLeadButton'
import {
  formatFuelType,
  formatMileage,
  formatVehiclePrice,
  formatVehicleTitle,
} from '@/lib/domain/vehicles/formatters'
import {
  getAvailableVehicles,
  getSimilarVehicles,
  getVehicleByIdOrSlug,
} from '@/lib/domain/vehicles/repository'

export function generateStaticParams() {
  return getAvailableVehicles().flatMap((vehicle) => [
    { id: vehicle.id },
    { id: vehicle.slug },
  ])
}

export async function generateMetadata({ params }: PageProps<'/cars/[id]'>): Promise<Metadata> {
  const { id } = await params
  const vehicle = getVehicleByIdOrSlug(id)
  if (!vehicle) return {}

  return {
    title: `${formatVehicleTitle(vehicle)} ${vehicle.identity.year} — AutoVed`,
    description: `${formatVehicleTitle(vehicle)} ${vehicle.identity.year}: ${formatMileage(vehicle.specification.mileage)}, ${formatFuelType(vehicle.specification.fuelType)}, ${formatVehiclePrice(vehicle)}.`,
  }
}

export default async function CarDetailPage({ params }: PageProps<'/cars/[id]'>) {
  const { id } = await params
  const vehicle = getVehicleByIdOrSlug(id)
  if (!vehicle) notFound()

  const alternatives = getSimilarVehicles(vehicle, 3)

  return (
    <>
      <main className="bg-sand pt-16">
        <div className="mx-auto max-w-[1320px] px-5 py-4 md:px-8">
          <div className="flex items-center gap-2 text-xs text-stone">
            <Link href="/cars" className="transition-colors hover:text-navy">Авто в наличии</Link>
            <span>/</span>
            <span className="text-ink">{formatVehicleTitle(vehicle)} {vehicle.identity.year}</span>
          </div>
        </div>

        <VehicleHero vehicle={vehicle} />
        <VehicleDecisionSummary vehicle={vehicle} />
        <VehicleHistory vehicle={vehicle} />
        <VehicleInspection vehicle={vehicle} />
        <VehicleSpecsSection vehicle={vehicle} />
        <VehicleOwnershipCost vehicle={vehicle} />
        <VehicleFit vehicle={vehicle} />
        <VehicleAlternatives vehicle={vehicle} alternatives={alternatives} />
        <VehicleContactCTA vehicle={vehicle} />

        <div className="h-20 md:hidden" />
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate bg-snow px-4 py-3 md:hidden" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-stone">Цена</p>
              <p className="text-base font-extrabold text-navy">{formatVehiclePrice(vehicle)}</p>
            </div>
            <VehicleLeadButton vehicle={vehicle} className="bg-navy px-4 py-2.5 text-sm font-bold text-sand">
              Записаться
            </VehicleLeadButton>
          </div>
        </div>
      </main>
    </>
  )
}
