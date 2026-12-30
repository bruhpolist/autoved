import VehicleGallery from '@/components/vehicles/VehicleGallery'
import VehicleLeadButton from '@/components/leads/VehicleLeadButton'
import {
  formatDrivetrain,
  formatFuelType,
  formatMileage,
  formatTransmission,
  formatVehiclePrice,
  formatVehicleTitle,
  formatVehicleYear,
} from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleHero({ vehicle }: { vehicle: Vehicle }) {
  const source = vehicle.source.country ? `Привезён из ${vehicle.source.country}` : undefined
  const available = vehicle.availability.status === 'available'
  const trustFacts = [
    vehicle.content.trustBadge,
    vehicle.inspection?.summary ? 'Есть данные осмотра' : undefined,
    vehicle.source.country ? source : undefined,
    available && vehicle.availability.location ? `В наличии · ${vehicle.availability.location}` : undefined,
  ].filter(Boolean).slice(0, 4) as string[]

  return (
    <section className="bg-sand pb-12 pt-4 md:pb-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.64fr)_minmax(360px,0.36fr)] lg:items-start xl:gap-12">
          <VehicleGallery vehicle={vehicle} />

          <aside className="lg:sticky lg:top-24">
            <span className="mb-4 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
              {{available:'Автомобиль в наличии',reserved:'Зарезервирован',sold:'Автомобиль продан',incoming:'Автомобиль в пути'}[vehicle.availability.status]}
            </span>
            <h1 className="mb-3 text-3xl font-extrabold leading-tight tracking-tight text-ink md:text-4xl">
              {formatVehicleTitle(vehicle)}
            </h1>
            <p className="mb-5 text-sm leading-relaxed text-stone md:text-base">
              {formatVehicleYear(vehicle.identity.year)} · {formatMileage(vehicle.specification.mileage)} · {formatFuelType(vehicle.specification.fuelType)} · {formatTransmission(vehicle.specification.transmission, vehicle.specification.transmissionLabel)} · {formatDrivetrain(vehicle.specification.drivetrain)}
            </p>
            <div className="mb-5 text-4xl font-extrabold tracking-tight text-navy md:text-5xl">
              {formatVehiclePrice(vehicle)}
            </div>

            {(source || available) && (
              <div className="mb-6 divide-y divide-slate border-y border-slate">
                {source && (
                  <div className="flex justify-between gap-4 py-3 text-sm">
                    <span className="text-stone">Происхождение</span>
                    <span className="font-semibold text-ink">{source}</span>
                  </div>
                )}
                {available && vehicle.availability.location && (
                  <div className="flex justify-between gap-4 py-3 text-sm">
                    <span className="text-stone">Статус</span>
                    <span className="font-semibold text-ink">В наличии · {vehicle.availability.location}</span>
                  </div>
                )}
              </div>
            )}

            <div className="mb-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <VehicleLeadButton vehicle={vehicle} className="bg-navy px-5 py-3.5 text-center text-sm font-bold text-sand transition-colors hover:bg-navy-dark">
                {available?'Записаться на просмотр':'Уточнить похожие варианты'}
              </VehicleLeadButton>
              <VehicleLeadButton vehicle={vehicle} className="border border-slate px-5 py-3.5 text-center text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-mist">
                Задать вопрос
              </VehicleLeadButton>
            </div>

            {trustFacts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {trustFacts.map((fact) => (
                  <span key={fact} className="border border-slate bg-snow px-3 py-1.5 text-xs font-semibold text-stone">
                    {fact}
                  </span>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}
