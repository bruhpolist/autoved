import { formatBodyType, formatDrivetrain, formatMileage } from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleDecisionSummary({ vehicle }: { vehicle: Vehicle }) {
  const items = [
    vehicle.source.country && { label: 'Источник', value: vehicle.source.country },
    { label: 'Пробег', value: formatMileage(vehicle.specification.mileage) },
    vehicle.inspection?.summary && { label: 'Осмотр', value: vehicle.inspection.summary },
    vehicle.availability.location && { label: 'Где смотреть', value: vehicle.availability.location },
    vehicle.specification.drivetrain && { label: 'Привод', value: formatDrivetrain(vehicle.specification.drivetrain) },
    vehicle.specification.bodyType && { label: 'Кузов', value: formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel) },
  ].filter(Boolean) as { label: string; value: string }[]

  if (items.length === 0 && !vehicle.content.considerations?.length) return null

  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="grid gap-8 lg:grid-cols-[330px_1fr]">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Решение</span>
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-ink">Главное об этом автомобиле</h2>
          </div>
          <div>
            <div className="grid border-y border-slate md:grid-cols-2">
              {items.map((item) => (
                <div key={item.label} className="border-b border-slate py-4 md:px-5 md:[&:nth-last-child(-n+2)]:border-b-0">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">{item.label}</p>
                  <p className="text-sm font-semibold text-ink">{item.value}</p>
                </div>
              ))}
            </div>
            {vehicle.content.considerations?.length ? (
              <div className="mt-6 border border-slate bg-sand p-5">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">Что стоит учитывать</p>
                <ul className="space-y-2">
                  {vehicle.content.considerations.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-stone">
                      <span className="text-navy">—</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
