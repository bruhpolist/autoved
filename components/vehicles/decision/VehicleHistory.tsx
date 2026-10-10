import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleHistory({ vehicle }: { vehicle: Vehicle }) {
  const hasHistory = Boolean(vehicle.history?.length)
  const sourceFacts = [
    vehicle.source.country && { label: 'Страна', value: vehicle.source.country },
    vehicle.source.auction && { label: 'Площадка', value: vehicle.source.auction },
    vehicle.source.importedAt && { label: 'Импорт', value: vehicle.source.importedAt },
  ].filter(Boolean) as { label: string; value: string }[]

  if (!hasHistory && sourceFacts.length === 0) return null

  return (
    <section className="bg-sand py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-8 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Происхождение</span>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink">История автомобиля</h2>
        </div>

        {hasHistory ? (
          <div className="grid gap-px border border-slate bg-slate md:grid-cols-3">
            {vehicle.history!.map((item) => (
              <div key={item.id} className="bg-snow p-5">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">{item.date ?? 'Данные AutoVed'}</p>
                <h3 className="mb-2 text-base font-extrabold text-ink">{item.title}</h3>
                {item.description && <p className="text-sm leading-relaxed text-stone">{item.description}</p>}
                {item.evidence && <p className="mt-3 text-xs font-semibold text-navy">{item.evidence}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-slate bg-snow p-6">
            <p className="mb-4 text-sm leading-relaxed text-stone">Подробная история для этого автомобиля пока не опубликована. Ниже показаны только известные данные происхождения.</p>
            <div className="grid gap-4 md:grid-cols-3">
              {sourceFacts.map((fact) => (
                <div key={fact.label}>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">{fact.label}</p>
                  <p className="text-sm font-semibold text-ink">{fact.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
