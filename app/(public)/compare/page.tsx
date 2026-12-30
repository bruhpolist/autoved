import Link from 'next/link'
import type { Metadata } from 'next'
import CompareExperience from '@/components/compare/CompareExperience'
import {
  getVehiclesForComparison,
  parseCompareIds,
} from '@/lib/domain/comparison/compare'
import {publicVehicles} from '@/lib/server/crm/vehicles'

export const metadata: Metadata = {
  title: 'Сравнение автомобилей — AutoVed',
  description: 'Сравните цену, расходы, сценарий использования и компромиссы выбранных автомобилей.',
}

export default async function ComparePage({ searchParams }: PageProps<'/compare'>) {
  const params = await searchParams
  const ids = parseCompareIds(params.ids)
  const published = await publicVehicles()
  const vehicles = getVehiclesForComparison(ids, published)
  const inventory = published.filter(v=>v.availability.status==='available')

  return (
    <main className="bg-sand pt-16">
      <section className="pt-8 pb-6 md:pt-10">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Сравнение
          </span>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
            <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl">
              Сравните не только характеристики
            </h1>
            <p className="text-sm leading-relaxed text-stone md:text-base">
              Посмотрим на цену, расходы, ваш сценарий использования и компромиссы каждого автомобиля.
            </p>
          </div>
        </div>
      </section>

      {vehicles.length >= 2 ? (
        <CompareExperience initialVehicles={vehicles.slice(0, 3)} inventory={inventory} />
      ) : (
        <section className="py-16">
          <div className="mx-auto max-w-[760px] px-5 text-center md:px-8">
            <div className="border border-slate bg-snow p-8 md:p-10">
              <h2 className="mb-3 text-2xl font-extrabold text-ink">Добавьте минимум два автомобиля для сравнения</h2>
              <p className="mb-6 text-sm leading-relaxed text-stone">
                Выберите 2–3 автомобиля в каталоге. Ссылка на сравнение будет сохранять выбранные варианты.
              </p>
              <Link href="/cars" className="inline-block bg-navy px-5 py-3 text-sm font-bold text-sand">
                Перейти к автомобилям
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
