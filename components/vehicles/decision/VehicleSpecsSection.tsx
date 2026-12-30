import { formatVehicleYear } from "@/lib/domain/vehicles/formatters"
import VehicleSpecs from '@/components/vehicles/VehicleSpecs'
import { formatBodyType, formatMileage } from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleSpecsSection({ vehicle }: { vehicle: Vehicle }) {
  const extraRows = [
    { label: 'Год', value: formatVehicleYear(vehicle.identity.year) },
    { label: 'Пробег', value: formatMileage(vehicle.specification.mileage) },
    vehicle.specification.bodyType && { label: 'Кузов', value: formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel) },
    vehicle.source.country && { label: 'Страна происхождения', value: vehicle.source.country },
    vehicle.availability.location && { label: 'Локация', value: vehicle.availability.location },
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <section className="bg-sand py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="grid gap-8 lg:grid-cols-[330px_1fr]">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Данные</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">Характеристики</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-2">
            <VehicleSpecs vehicle={vehicle} />
            <div className="divide-y divide-slate border-t border-slate">
              {extraRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone">{row.label}</span>
                  <span className="text-right text-sm font-semibold text-ink">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
