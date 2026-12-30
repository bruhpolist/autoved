import VehicleLink from './VehicleLink'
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
  formatVehiclePrice,
  formatVehicleTitle,
  formatVehicleYear,
} from '@/lib/domain/vehicles/formatters'

import type {Vehicle} from '@/lib/domain/vehicles/types'
export default function VehicleDetailView({vehicle,alternatives=[]}:{vehicle:Vehicle;alternatives?:Vehicle[]}) {
  return (
    <>
      <main className="vehicle-detail bg-sand pt-16">
        <div className="mx-auto max-w-[1320px] px-5 py-4 md:px-8">
          <div className="flex items-center gap-2 text-xs text-stone">
            <VehicleLink href="/cars" className="transition-colors hover:text-navy">Авто в наличии</VehicleLink>
            <span>/</span>
            <span className="text-ink">{formatVehicleTitle(vehicle)} {formatVehicleYear(vehicle.identity.year)}</span>
          </div>
        </div>

        <VehicleHero vehicle={vehicle} />
        <VehicleDecisionSummary vehicle={vehicle} />
        <VehicleHistory vehicle={vehicle} />
        <VehicleInspection vehicle={vehicle} />
        <VehicleSpecsSection vehicle={vehicle} />
        {vehicle.identity.year >= 1900 && vehicle.pricing.amount > 0 && vehicle.specification.engineCC > 0 ? <><VehicleOwnershipCost vehicle={vehicle} /><VehicleFit vehicle={vehicle} /></> : <section className="mx-auto max-w-[1320px] px-5 py-8 md:px-8"><p className="text-sm text-stone">Заполните год, двигатель и цену, чтобы увидеть расчёт владения и рекомендации.</p></section>}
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
              {vehicle.availability.status==='available'?'Записаться':'Уточнить'}
            </VehicleLeadButton>
          </div>
        </div>
      </main>
    </>
  )
}
