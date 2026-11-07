"use client";

import { useMemo, useState } from 'react'
import Link from 'next/link'
import CustomSelect from '@/components/CustomSelect'
import CarCard from '@/components/vehicles/CarCard'
import VehicleImage from '@/components/vehicles/VehicleImage'
import {
  applyQuickVehicleFilter,
  applyVehicleFilters,
  applyVehicleSearch,
  applyVehicleSort,
  type VehicleFilters,
} from '@/lib/domain/vehicles/filters'
import {
  formatBodyType,
  formatDrivetrain,
  formatFuelType,
  formatMileage,
  formatTransmission,
  formatVehiclePrice,
  formatVehicleTitle,
} from '@/lib/domain/vehicles/formatters'
import { getAvailableVehicles } from '@/lib/domain/vehicles/repository'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import { buildCompareUrl } from '@/lib/domain/comparison/compare'

const EMPTY_FILTERS: VehicleFilters = { make: '', priceMax: null, fuel: '', bodyType: '', yearMin: null }

const QUICK_FILTERS = [
  { label: 'До $20 000', key: 'under20k' },
  { label: '$20–30 000', key: '20-30k' },
  { label: 'Кроссоверы', key: 'crossover' },
  { label: 'Для семьи', key: 'family' },
  { label: 'Полный привод', key: '4wd' },
  { label: 'До 100 000 км', key: 'lowmileage' },
  { label: 'Из Европы', key: 'eu' },
  { label: 'Новые поступления', key: 'recent' },
]

const priceOptions = [
  { value: '', label: 'Цена' },
  { value: '20000', label: 'до $20 000' },
  { value: '25000', label: 'до $25 000' },
  { value: '30000', label: 'до $30 000' },
  { value: '35000', label: 'до $35 000' },
  { value: '40000', label: 'до $40 000' },
]

const yearOptions = [
  { value: '', label: 'Год' },
  { value: '2022', label: 'с 2022' },
  { value: '2021', label: 'с 2021' },
  { value: '2020', label: 'с 2020' },
  { value: '2019', label: 'с 2019' },
]

const fuelOptions = [
  { value: '', label: 'Топливо' },
  { value: 'gasoline', label: 'Бензин' },
  { value: 'diesel', label: 'Дизель' },
  { value: 'hybrid', label: 'Гибрид' },
]

const sortOptions = [
  { value: 'recommended', label: 'Рекомендуемые' },
  { value: 'price_asc', label: 'Сначала дешевле' },
  { value: 'price_desc', label: 'Сначала дороже' },
  { value: 'year_desc', label: 'Новее' },
  { value: 'mileage_asc', label: 'Меньше пробег' },
]

function CompareTable({ vehicles, onRemove }: { vehicles: Vehicle[]; onRemove: (id: string) => void }) {
  if (vehicles.length < 2) return null

  const cheapestPrice = Math.min(...vehicles.map((vehicle) => vehicle.pricing.amount))
  const newestYear = Math.max(...vehicles.map((vehicle) => vehicle.identity.year))
  const lowestMileage = Math.min(...vehicles.map((vehicle) => vehicle.specification.mileage))
  const rows = [
    { label: 'Цена', getValue: formatVehiclePrice, isBest: (vehicle: Vehicle) => vehicle.pricing.amount === cheapestPrice },
    { label: 'Год', getValue: (vehicle: Vehicle) => String(vehicle.identity.year), isBest: (vehicle: Vehicle) => vehicle.identity.year === newestYear },
    { label: 'Пробег', getValue: (vehicle: Vehicle) => formatMileage(vehicle.specification.mileage), isBest: (vehicle: Vehicle) => vehicle.specification.mileage === lowestMileage },
    { label: 'Двигатель', getValue: (vehicle: Vehicle) => vehicle.specification.engine },
    { label: 'Топливо', getValue: (vehicle: Vehicle) => formatFuelType(vehicle.specification.fuelType) },
    { label: 'Привод', getValue: (vehicle: Vehicle) => formatDrivetrain(vehicle.specification.drivetrain) },
    { label: 'КПП', getValue: (vehicle: Vehicle) => formatTransmission(vehicle.specification.transmission, vehicle.specification.transmissionLabel) },
    { label: 'Происхождение', getValue: (vehicle: Vehicle) => vehicle.source.country ?? 'Уточняется' },
    { label: 'Проверка', getValue: (vehicle: Vehicle) => vehicle.content.trustBadge ?? vehicle.inspection?.summary ?? 'Уточняется' },
  ]

  return (
    <section id="compare" className="border-t border-slate bg-snow py-12">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Сравнение</span>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">Сравнение выбранных автомобилей</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-stone md:text-right">
            Выделены лучшие значения по цене, году и пробегу среди выбранных вариантов.
          </p>
        </div>
        <div className="-mx-5 overflow-x-auto md:mx-0">
          <div className="min-w-[720px] px-5 md:px-0">
            <div className="border border-slate bg-snow">
              <div className="grid border-b border-slate bg-sand/50" style={{ gridTemplateColumns: `180px repeat(${vehicles.length}, minmax(180px, 1fr))` }}>
                <div className="flex items-end border-r border-slate p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone">Параметр</span>
                </div>
                {vehicles.map((vehicle) => (
                  <div key={vehicle.id} className="border-r border-slate last:border-r-0">
                    <VehicleImage vehicle={vehicle} />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-extrabold leading-tight text-ink">{formatVehicleTitle(vehicle)}</p>
                          <p className="mt-1 text-xs text-stone">{vehicle.identity.year} · {formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel)}</p>
                        </div>
                        <button type="button" onClick={() => onRemove(vehicle.id)} className="text-lg leading-none text-stone hover:text-ink" aria-label={`Убрать ${formatVehicleTitle(vehicle)} из сравнения`}>
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {rows.map((row, index) => (
                <div key={row.label} className={`grid border-b border-slate last:border-b-0 ${index % 2 === 0 ? 'bg-snow' : 'bg-sand/25'}`} style={{ gridTemplateColumns: `180px repeat(${vehicles.length}, minmax(180px, 1fr))` }}>
                  <div className="flex items-center border-r border-slate px-5 py-4">
                    <span className="text-sm font-bold text-stone">{row.label}</span>
                  </div>
                  {vehicles.map((vehicle) => {
                    const best = row.isBest?.(vehicle)
                    return (
                      <div key={vehicle.id} className="flex min-h-16 items-center border-r border-slate px-5 py-4 last:border-r-0">
                        <span className={`text-sm ${best ? 'bg-navy/8 px-2.5 py-1 font-extrabold text-navy' : 'font-semibold text-ink'}`}>{row.getValue(vehicle)}</span>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function CarsPage() {
  const vehicles = useMemo(() => getAvailableVehicles(), [])
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<VehicleFilters>(EMPTY_FILTERS)
  const [quickFilter, setQuickFilter] = useState<string | null>(null)
  const [sort, setSort] = useState('recommended')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  const updateFilter = <K extends keyof VehicleFilters>(key: K, value: VehicleFilters[K]) => setFilters((prev) => ({ ...prev, [key]: value }))
  const clearFilter = (key: keyof VehicleFilters) => setFilters((prev) => ({ ...prev, [key]: key === 'priceMax' || key === 'yearMin' ? null : '' }))
  const clearAll = () => {
    setFilters(EMPTY_FILTERS)
    setQuickFilter(null)
    setSearch('')
  }

  const filtered = useMemo(() => {
    let result = [...vehicles]
    result = applyQuickVehicleFilter(result, quickFilter)
    result = applyVehicleFilters(result, filters)
    result = applyVehicleSearch(result, search)
    result = applyVehicleSort(result, sort)
    return result
  }, [vehicles, search, filters, quickFilter, sort])

  const toggleCompare = (id: string) => setCompareIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 3 ? [...prev, id] : prev)
  const makes = useMemo(() => [...new Set(vehicles.map((vehicle) => vehicle.identity.make))].sort(), [vehicles])
  const bodyTypes = useMemo(() => [...new Set(vehicles.map((vehicle) => formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel)))].sort(), [vehicles])
  const selectedCompareVehicles = useMemo(() => compareIds.map((id) => vehicles.find((vehicle) => vehicle.id === id)).filter(Boolean) as Vehicle[], [compareIds, vehicles])
  const activeFilters = [
    filters.make && { label: filters.make, key: 'make' as keyof VehicleFilters },
    filters.priceMax && { label: `до $${filters.priceMax.toLocaleString('ru-RU')}`, key: 'priceMax' as keyof VehicleFilters },
    filters.fuel && { label: formatFuelType(filters.fuel), key: 'fuel' as keyof VehicleFilters },
    filters.bodyType && { label: filters.bodyType, key: 'bodyType' as keyof VehicleFilters },
    filters.yearMin && { label: `с ${filters.yearMin}`, key: 'yearMin' as keyof VehicleFilters },
  ].filter(Boolean) as { label: string; key: keyof VehicleFilters }[]

  const makeOptions = [{ value: '', label: 'Марка' }, ...makes.map((make) => ({ value: make, label: make }))]
  const bodyTypeOptions = [{ value: '', label: 'Тип кузова' }, ...bodyTypes.map((bodyType) => ({ value: bodyType, label: bodyType }))]

  return (
    <>
      <main className="bg-sand pt-16">
        <section className="pb-6 pt-10">
          <div className="mx-auto max-w-[1320px] px-5 md:px-8">
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Авто в наличии</span>
            <div className="mb-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink md:text-4xl">Автомобили, которые<br className="hidden sm:block" /> можно посмотреть сегодня.</h1>
              <p className="text-sm leading-relaxed text-stone md:max-w-xs md:text-right">Проверенные автомобили в Беларуси.<br />Сравнивайте варианты, расходы и особенности владения.</p>
            </div>
            <p className="text-xs text-stone/60">{vehicles.length} автомобилей · демо-данные</p>
          </div>
        </section>

        <section className="pb-4">
          <div className="mx-auto max-w-[1320px] px-5 md:px-8">
            <div className="relative mb-2">
              <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone/40">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              </div>
              <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Кроссовер до $30 000 для семьи, желательно полный привод..." className="w-full border border-slate bg-snow py-4 pl-11 pr-24 text-sm text-ink outline-none transition-colors placeholder:text-stone/40 focus:border-navy/40" />
              <button onClick={() => {}} className="absolute right-3 top-1/2 -translate-y-1/2 bg-navy px-4 py-2 text-xs font-bold text-sand transition-colors hover:bg-navy-dark">Найти</button>
            </div>
            <p className="text-xs text-stone/60">Можно указать модель или описать автомобиль своими словами.</p>
          </div>
        </section>

        <section className="pb-2">
          <div className="mx-auto max-w-[1320px] px-5 md:px-8">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {QUICK_FILTERS.map((chip) => (
                <button key={chip.key} onClick={() => setQuickFilter(quickFilter === chip.key ? null : chip.key)} className={`shrink-0 border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${quickFilter === chip.key ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'}`}>{chip.label}</button>
              ))}
            </div>
          </div>
        </section>

        <div className="sticky top-16 z-30 border-y border-slate bg-snow">
          <div className="mx-auto max-w-[1320px] px-5 md:px-8">
            <div className="flex items-center gap-2 overflow-x-auto py-3">
              <div className="hidden shrink-0 items-center gap-2 md:flex">
                <CustomSelect value={filters.make ?? ''} onChange={(value) => updateFilter('make', value)} options={makeOptions} variant="compact" className="w-36" buttonClassName={filters.make ? 'border-navy text-navy' : ''} />
                <CustomSelect value={filters.priceMax ? String(filters.priceMax) : ''} onChange={(value) => updateFilter('priceMax', value ? Number(value) : null)} options={priceOptions} variant="compact" className="w-36" buttonClassName={filters.priceMax ? 'border-navy text-navy' : ''} />
                <CustomSelect value={filters.yearMin ? String(filters.yearMin) : ''} onChange={(value) => updateFilter('yearMin', value ? Number(value) : null)} options={yearOptions} variant="compact" className="w-32" buttonClassName={filters.yearMin ? 'border-navy text-navy' : ''} />
                <CustomSelect value={filters.bodyType ?? ''} onChange={(value) => updateFilter('bodyType', value)} options={bodyTypeOptions} variant="compact" className="w-40" buttonClassName={filters.bodyType ? 'border-navy text-navy' : ''} />
                <CustomSelect value={filters.fuel ?? ''} onChange={(value) => updateFilter('fuel', value as VehicleFilters['fuel'])} options={fuelOptions} variant="compact" className="w-36" buttonClassName={filters.fuel ? 'border-navy text-navy' : ''} />
              </div>
              <button onClick={() => setShowMobileFilters(true)} className={`flex shrink-0 items-center gap-1.5 border bg-snow px-3 py-2 text-xs font-semibold transition-colors md:hidden ${activeFilters.length > 0 ? 'border-navy text-navy' : 'border-slate text-ink'}`}>Фильтры{activeFilters.length > 0 && ` (${activeFilters.length})`}</button>
              {(activeFilters.length > 0 || quickFilter) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeFilters.map((filter) => <button key={filter.key} onClick={() => clearFilter(filter.key)} className="bg-navy/8 px-2.5 py-1.5 text-[11px] font-semibold text-navy transition-colors hover:bg-navy/15">{filter.label} <span className="opacity-60">×</span></button>)}
                  {quickFilter && <button onClick={() => setQuickFilter(null)} className="bg-navy/8 px-2.5 py-1.5 text-[11px] font-semibold text-navy transition-colors hover:bg-navy/15">{QUICK_FILTERS.find((q) => q.key === quickFilter)?.label} <span className="opacity-60">×</span></button>}
                  <button onClick={clearAll} className="text-[11px] font-semibold text-stone transition-colors hover:text-ink">Сбросить</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {showMobileFilters && (
          <div className="fixed inset-0 z-[80] bg-pitch/30 md:hidden">
            <div className="absolute bottom-0 left-0 right-0 bg-snow p-5">
              <div className="mb-5 flex items-center justify-between"><p className="font-bold text-ink">Фильтры</p><button onClick={() => setShowMobileFilters(false)} className="text-2xl leading-none text-stone">×</button></div>
              <div className="space-y-3">
                <CustomSelect value={filters.make ?? ''} onChange={(value) => updateFilter('make', value)} options={makeOptions} />
                <CustomSelect value={filters.priceMax ? String(filters.priceMax) : ''} onChange={(value) => updateFilter('priceMax', value ? Number(value) : null)} options={priceOptions} />
                <CustomSelect value={filters.yearMin ? String(filters.yearMin) : ''} onChange={(value) => updateFilter('yearMin', value ? Number(value) : null)} options={yearOptions} />
                <CustomSelect value={filters.bodyType ?? ''} onChange={(value) => updateFilter('bodyType', value)} options={bodyTypeOptions} />
                <CustomSelect value={filters.fuel ?? ''} onChange={(value) => updateFilter('fuel', value as VehicleFilters['fuel'])} options={fuelOptions} />
              </div>
              <button onClick={() => setShowMobileFilters(false)} className="mt-5 w-full bg-navy px-5 py-3 text-sm font-bold text-sand">Показать автомобили</button>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-sm text-stone">{filtered.length > 0 ? <>Найдено <span className="font-bold text-ink">{filtered.length}</span> автомобилей</> : <span className="text-stone">Ничего не найдено по текущим фильтрам</span>}</p>
            {filtered.length > 0 && <CustomSelect value={sort} onChange={setSort} options={sortOptions} variant="compact" className="w-48" />}
          </div>
          {filtered.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((vehicle, index) => <CarCard key={vehicle.id} vehicle={vehicle} compareIds={compareIds} onToggleCompare={toggleCompare} eager={index < 2} />)}
            </div>
          ) : (
            <div className="border border-slate bg-snow p-10 text-center"><p className="mb-3 font-bold text-ink">По таким условиям ничего не найдено</p><button onClick={clearAll} className="text-sm font-semibold text-navy hover:underline">Сбросить фильтры</button></div>
          )}
        </div>

        <CompareTable vehicles={selectedCompareVehicles} onRemove={(id) => setCompareIds((current) => current.filter((item) => item !== id))} />

        {compareIds.length >= 2 && (
          <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-32px)] max-w-3xl -translate-x-1/2 border border-slate bg-snow p-3 shadow-[0_18px_45px_rgba(17,17,16,0.14)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-2">{compareIds.map((id) => { const vehicle = vehicles.find((item) => item.id === id); return vehicle ? <span key={id} className="bg-navy/8 px-2.5 py-1.5 text-xs font-semibold text-navy">{formatVehicleTitle(vehicle)}</span> : null })}</div>
              <div className="flex gap-2">
                <Link href={buildCompareUrl(selectedCompareVehicles)} className="bg-navy px-4 py-2 text-xs font-bold text-sand">Сравнить автомобили</Link>
                <button onClick={() => setCompareIds([])} className="border border-slate px-4 py-2 text-xs font-bold text-ink">Очистить</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
