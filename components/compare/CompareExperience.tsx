"use client";

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import LeadModal from '@/components/leads/LeadModal'
import VehicleImage from '@/components/vehicles/VehicleImage'
import { createCompareLeadSnapshot } from '@/lib/domain/leads/snapshots'
import type { CompareLeadSnapshot } from '@/lib/domain/leads/types'
import {
  buildCompareUrl,
  getOwnershipEstimate,
  getQuickDifferences,
  getVehicleTradeoffs,
} from '@/lib/domain/comparison/compare'
import type { CompareScenario } from '@/lib/domain/comparison/types'
import { assessVehicleFit } from '@/lib/domain/vehicles/fit'
import {
  formatBodyType,
  formatDrivetrain,
  formatFuelType,
  formatMileage,
  formatTransmission,
  formatVehiclePrice,
  formatVehicleTitle,
} from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

const defaultScenario: CompareScenario = {
  annualMileage: '20k',
  environment: 'mixed',
  usage: 'family',
  priority: 'practicality',
}

type VehicleCount = 2 | 3

const getVehicleCount = (vehicles: Vehicle[]): VehicleCount => vehicles.length >= 3 ? 3 : 2

const vehicleColumnsClass = (count: VehicleCount) => (
  count === 2
    ? 'md:grid-cols-2'
    : 'md:grid-cols-3'
)

const comparisonGridClass = (count: VehicleCount) => (
  count === 2
    ? 'grid gap-3 md:grid-cols-[150px_repeat(2,minmax(0,1fr))] lg:grid-cols-[170px_repeat(2,minmax(0,1fr))]'
    : 'grid gap-3 md:grid-cols-[132px_repeat(3,minmax(0,1fr))] lg:grid-cols-[160px_repeat(3,minmax(0,1fr))]'
)

export default function CompareExperience({
  initialVehicles,
  inventory,
}: {
  initialVehicles: Vehicle[]
  inventory: Vehicle[]
}) {
  const router = useRouter()
  const [scenario, setScenario] = useState<CompareScenario>(defaultScenario)
  const [pickerFor, setPickerFor] = useState<string | null>(null)
  const [leadSnapshot, setLeadSnapshot] = useState<CompareLeadSnapshot | undefined>()
  const leadButtonRef = useRef<HTMLButtonElement>(null)
  const vehicles = initialVehicles
  const quickDifferences = useMemo(() => getQuickDifferences(vehicles, scenario), [vehicles, scenario])
  const tradeoffs = useMemo(() => getVehicleTradeoffs(vehicles), [vehicles])

  const navigateWithVehicles = (nextVehicles: Vehicle[]) => router.push(buildCompareUrl(nextVehicles))
  const removeVehicle = (id: string) => navigateWithVehicles(vehicles.filter((vehicle) => vehicle.id !== id))
  const replaceVehicle = (oldId: string, nextVehicle: Vehicle) => {
    const next = vehicles.map((vehicle) => vehicle.id === oldId ? nextVehicle : vehicle)
    navigateWithVehicles(next)
    setPickerFor(null)
  }

  return (
    <>
      <CompareVehicleHeader vehicles={vehicles} onRemove={removeVehicle} onPick={setPickerFor} />
      <CompareQuickDifferences vehicles={vehicles} differences={quickDifferences} />
      <CompareScenario scenario={scenario} onChange={setScenario} />
      <CompareFitAnalysis vehicles={vehicles} scenario={scenario} tradeoffs={tradeoffs} />
      <CompareOwnership vehicles={vehicles} scenario={scenario} />
      <CompareSpecs vehicles={vehicles} />
      <CompareEvidence vehicles={vehicles} />
      <CompareCTA vehicles={vehicles} onLeadClick={() => setLeadSnapshot(createCompareLeadSnapshot(vehicles, scenario))} leadButtonRef={leadButtonRef} />
      {pickerFor && (
        <CompareVehiclePicker
          vehicles={vehicles}
          inventory={inventory}
          onClose={() => setPickerFor(null)}
          onSelect={(vehicle) => replaceVehicle(pickerFor, vehicle)}
        />
      )}
      <LeadModal
        key={leadSnapshot?.capturedAt ?? 'closed'}
        open={Boolean(leadSnapshot)}
        snapshot={leadSnapshot}
        heading="Ваш запрос по сравнению"
        supportingCopy="Поможем разобрать компромиссы и выбрать подходящий вариант."
        onClose={() => {
          setLeadSnapshot(undefined)
          leadButtonRef.current?.focus()
        }}
      />
    </>
  )
}

function CompareVehicleHeader({ vehicles, onRemove, onPick }: { vehicles: Vehicle[]; onRemove: (id: string) => void; onPick: (id: string) => void }) {
  const vehicleCount = getVehicleCount(vehicles)
  return (
    <section className="bg-sand pb-12 md:pb-14">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className={`grid gap-px ${vehicleColumnsClass(vehicleCount)} border border-slate bg-slate`}>
          {vehicles.map((vehicle) => (
            <div key={vehicle.id} className="bg-snow">
              <VehicleImage vehicle={vehicle} className="aspect-[16/10] overflow-hidden bg-mist" imageClassName="h-full w-full object-cover" />
              <div className="p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-ink">{formatVehicleTitle(vehicle)}</h2>
                    <p className="mt-1 text-xs text-stone">
                      {vehicle.identity.year} · {formatMileage(vehicle.specification.mileage)} · {vehicle.specification.engine}
                    </p>
                  </div>
                  <p className="shrink-0 text-lg font-extrabold text-navy">{formatVehiclePrice(vehicle)}</p>
                </div>
                <div className="mb-4 grid grid-cols-2 gap-3 text-xs">
                  <Fact label="Топливо" value={formatFuelType(vehicle.specification.fuelType)} />
                  <Fact label="Привод" value={formatDrivetrain(vehicle.specification.drivetrain)} />
                  <Fact label="Статус" value={vehicle.availability.location ? `В наличии · ${vehicle.availability.location}` : 'Уточняется'} />
                  <Fact label="Источник" value={vehicle.source.country ?? 'Уточняется'} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/cars/${vehicle.slug}`} className="border border-slate px-3 py-2 text-xs font-bold text-ink transition-colors hover:border-ink">Подробнее</Link>
                  <button onClick={() => onPick(vehicle.id)} className="border border-slate px-3 py-2 text-xs font-bold text-ink transition-colors hover:border-ink">Заменить</button>
                  {vehicles.length > 2 && <button onClick={() => onRemove(vehicle.id)} className="px-3 py-2 text-xs font-bold text-stone hover:text-ink">Убрать</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CompareQuickDifferences({ vehicles, differences }: { vehicles: Vehicle[]; differences: ReturnType<typeof getQuickDifferences> }) {
  const vehicleCount = getVehicleCount(vehicles)
  if (differences.length === 0) return null
  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Различия</span>
          <h2 className="text-3xl font-extrabold text-ink">Главные различия</h2>
        </div>
        <div className="border-y border-slate">
          {differences.map((difference) => (
            <div key={difference.label} className={`${comparisonGridClass(vehicleCount)} border-b border-slate py-4 last:border-b-0 md:items-start`}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-stone">{difference.label}</p>
                {difference.note && <p className="mt-2 hidden text-xs leading-relaxed text-stone md:block">{difference.note}</p>}
              </div>
              <div className={`grid gap-3 md:contents ${vehicleCount === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {vehicles.map((vehicle, index) => (
                  <div key={vehicle.id}>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-stone md:hidden">{formatVehicleTitle(vehicle)}</p>
                    <p className="text-sm font-extrabold text-ink">{difference.values[index]}</p>
                  </div>
                ))}
              </div>
              {difference.note && <p className="text-xs leading-relaxed text-stone md:hidden">{difference.note}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CompareScenario({ scenario, onChange }: { scenario: CompareScenario; onChange: (scenario: CompareScenario) => void }) {
  const set = <K extends keyof CompareScenario>(key: K, value: CompareScenario[K]) => onChange({ ...scenario, [key]: value })
  return (
    <section className="bg-sand py-12 md:py-14">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Сценарий</span>
          <h2 className="text-3xl font-extrabold text-ink">Как вы будете использовать автомобиль?</h2>
        </div>
        <div className="w-full border border-slate bg-snow p-5 md:p-6">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Choice title="Пробег в год" value={scenario.annualMileage} options={[['10k', '10 000'], ['20k', '10–25 000'], ['30k', '30 000+']]} onChange={(value) => set('annualMileage', value as CompareScenario['annualMileage'])} />
            <Choice title="Среда" value={scenario.environment} options={[['city', 'Город'], ['mixed', 'Смешанно'], ['highway', 'Трасса']]} onChange={(value) => set('environment', value as CompareScenario['environment'])} />
            <Choice title="Использование" value={scenario.usage} options={[['solo', 'Один'], ['couple', 'Пара'], ['family', 'Семья'], ['travel', 'Частые поездки']]} onChange={(value) => set('usage', value as CompareScenario['usage'])} />
            <Choice title="Приоритет" value={scenario.priority} options={[['comfort', 'Комфорт'], ['economy', 'Экономичность'], ['practicality', 'Практичность'], ['dynamics', 'Динамика']]} onChange={(value) => set('priority', value as CompareScenario['priority'])} />
          </div>
        </div>
      </div>
    </section>
  )
}

function CompareFitAnalysis({ vehicles, scenario, tradeoffs }: { vehicles: Vehicle[]; scenario: CompareScenario; tradeoffs: ReturnType<typeof getVehicleTradeoffs> }) {
  const vehicleCount = getVehicleCount(vehicles)
  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Компромиссы</span>
          <h2 className="text-3xl font-extrabold text-ink">Под ваш сценарий</h2>
        </div>
        <div className={`grid gap-5 ${vehicleColumnsClass(vehicleCount)}`}>
          {vehicles.map((vehicle) => {
            const fit = assessVehicleFit(vehicle, scenario)
            const vehicleTradeoffs = tradeoffs.find((item) => item.vehicleId === vehicle.id)?.statements ?? []
            return (
              <div key={vehicle.id} className="border border-slate bg-sand p-5 md:p-6">
                <h3 className="mb-4 font-extrabold text-ink">{formatVehicleTitle(vehicle)}</h3>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-stone">Что подходит</p>
                <ul className="mb-5 space-y-2">
                  {fit.reasons.map((reason) => <li key={reason} className="flex gap-2 text-sm leading-relaxed text-stone"><span className="text-navy">✓</span>{reason}</li>)}
                </ul>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-stone">Что учитывать</p>
                <ul className="mb-5 space-y-2">
                  {(fit.considerations.length ? fit.considerations : ['Явных предупреждений из доступных данных нет.']).map((item) => <li key={item} className="flex gap-2 text-sm leading-relaxed text-stone"><span className="text-navy">—</span>{item}</li>)}
                </ul>
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-stone">Фактические отличия</p>
                <ul className="space-y-2">
                  {vehicleTradeoffs.map((item) => <li key={item} className="text-sm leading-relaxed text-stone">{item}</li>)}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function CompareOwnership({ vehicles, scenario }: { vehicles: Vehicle[]; scenario: CompareScenario }) {
  const vehicleCount = getVehicleCount(vehicles)
  const estimates = vehicles.map((vehicle) => ({ vehicle, estimate: getOwnershipEstimate(vehicle, scenario) }))
  const totals = estimates.map((item) => item.estimate.total)
  const diff = Math.max(...totals) - Math.min(...totals)
  return (
    <section className="bg-pitch py-16 text-sand md:py-20">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-8 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/45">Владение</span>
          <h2 className="text-3xl font-extrabold">Стоимость владения</h2>
          <p className="mt-3 text-sm leading-relaxed text-sand/60">Оценка по текущей формуле AutoVed и выбранному сценарию. Это порядок расходов, не точный прогноз.</p>
        </div>
        <div className={`grid gap-5 ${vehicleColumnsClass(vehicleCount)}`}>
          {estimates.map(({ vehicle, estimate }) => (
            <div key={vehicle.id} className="border border-sand/15 p-5">
              <h3 className="mb-2 font-extrabold">{formatVehicleTitle(vehicle)}</h3>
              <p className="mb-5 text-4xl font-extrabold">{estimate.total} BYN</p>
              {[
                ['Топливо', estimate.fuel],
                ['Обслуживание', estimate.maintenance],
                ['Страхование / обязательные', estimate.insurance],
                ['Резерв на ремонт', estimate.repairs],
                ['Потеря стоимости', estimate.depreciation],
              ].map(([label, value]) => (
                <div key={label} className="mb-2 flex justify-between gap-4 text-sm">
                  <span className="text-sand/55">{label}</span>
                  <span className="font-semibold">{value} BYN</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        {diff > 0 && <p className="mt-6 text-sm text-sand/60">Разница: ≈ {diff} BYN / мес.</p>}
      </div>
    </section>
  )
}

function CompareSpecs({ vehicles }: { vehicles: Vehicle[] }) {
  const vehicleCount = getVehicleCount(vehicles)
  const groups = [
    { title: 'Основное', rows: [['Год', (v: Vehicle) => String(v.identity.year)], ['Цена', formatVehiclePrice], ['Пробег', (v: Vehicle) => formatMileage(v.specification.mileage)], ['Кузов', (v: Vehicle) => formatBodyType(v.specification.bodyType, v.specification.bodyTypeLabel)]] },
    { title: 'Двигатель', rows: [['Двигатель', (v: Vehicle) => v.specification.engine], ['Топливо', (v: Vehicle) => formatFuelType(v.specification.fuelType)]] },
    { title: 'Трансмиссия', rows: [['КПП', (v: Vehicle) => formatTransmission(v.specification.transmission, v.specification.transmissionLabel)], ['Привод', (v: Vehicle) => formatDrivetrain(v.specification.drivetrain)]] },
    { title: 'Эксплуатация', rows: [['Цвет', (v: Vehicle) => v.specification.color ?? '—'], ['Страна', (v: Vehicle) => v.source.country ?? '—'], ['Локация', (v: Vehicle) => v.availability.location ?? '—']] },
  ] as const
  return (
    <section className="bg-sand py-14 md:py-16">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Данные</span>
          <h2 className="text-3xl font-extrabold text-ink">Характеристики</h2>
        </div>
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-ink">{group.title}</h3>
              <div className="divide-y divide-slate border-y border-slate">
                {group.rows.map(([label, getter]) => (
                  <div key={label} className={`${comparisonGridClass(vehicleCount)} py-3 md:items-center`}>
                    <div className="text-xs font-bold uppercase tracking-wide text-stone">{label}</div>
                    <div className={`grid gap-3 md:contents ${vehicleCount === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {vehicles.map((vehicle) => <div key={vehicle.id} className="text-sm font-semibold text-ink">{getter(vehicle)}</div>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CompareEvidence({ vehicles }: { vehicles: Vehicle[] }) {
  const vehicleCount = getVehicleCount(vehicles)
  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Доказательность</span>
          <h2 className="text-3xl font-extrabold text-ink">Что известно о состоянии</h2>
          <p className="mt-3 text-sm leading-relaxed text-stone">Это сравнение полноты данных, а не качества автомобиля.</p>
        </div>
        <div className={`grid gap-px ${vehicleColumnsClass(vehicleCount)} border border-slate bg-slate`}>
          {vehicles.map((vehicle) => (
            <div key={vehicle.id} className="bg-sand p-5">
              <h3 className="mb-4 font-extrabold text-ink">{formatVehicleTitle(vehicle)}</h3>
              <Fact label="Осмотр" value={vehicle.inspection?.summary ?? 'Отчёт не опубликован'} />
              <Fact label="Категории осмотра" value={vehicle.inspection?.categories?.length ? `${vehicle.inspection.categories.length}` : '—'} />
              <Fact label="История" value={vehicle.history?.length ? `${vehicle.history.length} события` : 'История не опубликована'} />
              <Fact label="Источник" value={vehicle.source.country ?? '—'} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CompareCTA({
  vehicles,
  onLeadClick,
  leadButtonRef,
}: {
  vehicles: Vehicle[]
  onLeadClick: () => void
  leadButtonRef: React.RefObject<HTMLButtonElement | null>
}) {
  return (
    <section className="bg-sand py-12 md:py-14">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="grid gap-8 border-t border-slate pt-10 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Следующий шаг</span>
            <h2 className="mb-3 text-3xl font-extrabold text-ink">Не определились?</h2>
            <p className="max-w-2xl text-sm leading-relaxed text-stone">Можно открыть карточку любого автомобиля или пройти подбор, если компромиссы ещё не очевидны.</p>
          </div>
          <div className="flex flex-col gap-3">
            {vehicles.map((vehicle) => <Link key={vehicle.id} href={`/cars/${vehicle.slug}`} className="border border-slate px-5 py-3 text-center text-sm font-bold text-ink hover:border-ink">{formatVehicleTitle(vehicle)} →</Link>)}
            <button ref={leadButtonRef} type="button" onClick={onLeadClick} className="border border-slate px-5 py-3 text-center text-sm font-bold text-ink hover:border-ink">
              Помочь выбрать между этими авто
            </button>
            <Link href="/select" className="bg-navy px-5 py-3 text-center text-sm font-bold text-sand">Подобрать автомобиль</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function CompareVehiclePicker({ vehicles, inventory, onClose, onSelect }: { vehicles: Vehicle[]; inventory: Vehicle[]; onClose: () => void; onSelect: (vehicle: Vehicle) => void }) {
  const selected = new Set(vehicles.map((vehicle) => vehicle.id))
  return (
    <div className="fixed inset-0 z-[90] bg-pitch/35">
      <div className="absolute bottom-0 left-0 right-0 max-h-[82vh] overflow-y-auto bg-snow p-5 md:left-1/2 md:top-1/2 md:bottom-auto md:max-h-[78vh] md:w-[720px] md:-translate-x-1/2 md:-translate-y-1/2">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-extrabold text-ink">Заменить автомобиль</h3>
          <button onClick={onClose} className="text-2xl text-stone">×</button>
        </div>
        <div className="grid gap-3">
          {inventory.filter((vehicle) => !selected.has(vehicle.id)).map((vehicle) => (
            <button key={vehicle.id} onClick={() => onSelect(vehicle)} className="grid grid-cols-[110px_1fr] gap-4 border border-slate bg-sand text-left transition-colors hover:border-ink">
              <VehicleImage vehicle={vehicle} className="relative aspect-[16/10] overflow-hidden bg-mist" />
              <div className="p-3">
                <p className="font-extrabold text-ink">{formatVehicleTitle(vehicle)}</p>
                <p className="text-xs text-stone">{vehicle.identity.year} · {formatMileage(vehicle.specification.mileage)} · {vehicle.specification.engine}</p>
                <p className="mt-2 text-sm font-extrabold text-navy">{formatVehiclePrice(vehicle)}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Choice({ title, value, options, onChange }: { title: string; value: string; options: string[][]; onChange: (value: string) => void }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([optionValue, label]) => <button key={optionValue} onClick={() => onChange(optionValue)} className={`border px-3 py-2 text-xs font-semibold ${value === optionValue ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'}`}>{label}</button>)}
      </div>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-3">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-stone">{label}</p>
      <p className="text-sm font-semibold text-ink">{value}</p>
    </div>
  )
}
