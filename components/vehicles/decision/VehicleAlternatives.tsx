import CarCard from '@/components/vehicles/CarCard'
import { buildCompareUrl } from '@/lib/domain/comparison/compare'
import { getAlternativeReasons } from '@/lib/domain/vehicles/alternativeReasons'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import Link from 'next/link'

export default function VehicleAlternatives({
  vehicle,
  alternatives,
}: {
  vehicle: Vehicle
  alternatives: Vehicle[]
}) {
  if (alternatives.length === 0) return null

  return (
    <section className="bg-sand py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Альтернативы</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">А если посмотреть альтернативы?</h2>
          </div>
          <Link href="/cars" className="text-sm font-semibold text-navy hover:text-navy-dark">Все автомобили →</Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {alternatives.map((alternative) => {
            const reasons = getAlternativeReasons(vehicle, alternative)
            return (
              <div key={alternative.id}>
                <CarCard vehicle={alternative} />
                {reasons.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {reasons.map((reason) => (
                      <span key={reason} className="border border-slate bg-snow px-2.5 py-1 text-[11px] font-semibold text-stone">
                        {reason}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <div className="mt-8">
          <Link href={buildCompareUrl([vehicle, ...alternatives.slice(0, 2)])} className="inline-block border border-slate px-5 py-3 text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-mist">
            Сравнить с альтернативами
          </Link>
        </div>
      </div>
    </section>
  )
}
