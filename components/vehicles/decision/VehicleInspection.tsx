import type { InspectionStatus, Vehicle } from '@/lib/domain/vehicles/types'

const statusLabel: Record<InspectionStatus, string> = {
  verified: 'Проверено',
  checked: 'Проверено',
  attention: 'Требует внимания',
  issue: 'Есть замечание',
  pending: 'Ожидает проверки',
  notChecked: 'Не проверено',
  none: 'Нет данных',
}

export default function VehicleInspection({ vehicle }: { vehicle: Vehicle }) {
  const categories = vehicle.inspection?.categories ?? []

  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-8 grid gap-5 lg:grid-cols-[330px_1fr]">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Осмотр</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">Что мы проверили</h2>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-stone">
            {vehicle.inspection?.summary ?? 'Подробный отчёт осмотра для этого автомобиля пока не опубликован.'}
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="grid gap-px border border-slate bg-slate md:grid-cols-2">
            {categories.map((category) => (
              <div key={category.name} className="bg-sand p-5">
                <div className="mb-3 flex items-center justify-between gap-4">
                  <h3 className="text-base font-extrabold text-ink">{category.name}</h3>
                  <span className={`text-xs font-bold ${category.status === 'attention' || category.status === 'issue' ? 'text-navy' : 'text-stone'}`}>
                    {statusLabel[category.status]}
                  </span>
                </div>
                {category.notes && <p className="text-sm leading-relaxed text-stone">{category.notes}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-slate bg-sand p-6 text-sm leading-relaxed text-stone">
            Подробный отчёт осмотра для этого автомобиля пока не опубликован. Мы не показываем зелёную сетку проверок без подтверждённых данных.
          </div>
        )}
      </div>
    </section>
  )
}
