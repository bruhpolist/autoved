"use client";

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import CustomSelect from '@/components/CustomSelect'
import { stockCars, Car } from '@/lib/cars'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Filters {
  make: string
  priceMax: number | null
  fuel: string
  bodyType: string
  yearMin: number | null
}

const EMPTY_FILTERS: Filters = { make: '', priceMax: null, fuel: '', bodyType: '', yearMin: null }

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

const EU_COUNTRIES = ['Германия', 'Польша', 'Швеция', 'Нидерланды', 'Австрия', 'Франция', 'Бельгия']
const FAMILY_MODELS = ['Toyota RAV4', 'Volkswagen Tiguan', 'Skoda Kodiaq', 'Volvo XC60', 'BMW X3 xDrive20d']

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

// ── Helpers ───────────────────────────────────────────────────────────────────

function applyQuickFilter(cars: Car[], key: string | null): Car[] {
  if (!key) return cars
  if (key === 'under20k') return cars.filter(c => c.price < 20000)
  if (key === '20-30k') return cars.filter(c => c.price >= 20000 && c.price <= 30000)
  if (key === 'crossover') return cars.filter(c => c.bodyType === 'Кроссовер')
  if (key === 'family') return cars.filter(c => FAMILY_MODELS.includes(`${c.make} ${c.model}`))
  if (key === '4wd') return cars.filter(c => c.drivetrain === 'Полный привод')
  if (key === 'lowmileage') return cars.filter(c => c.mileage < 100000)
  if (key === 'eu') return cars.filter(c => EU_COUNTRIES.includes(c.country))
  if (key === 'recent') return cars.filter(c => c.year >= 2021)
  return cars
}

function applyFilters(cars: Car[], f: Filters): Car[] {
  if (f.make) cars = cars.filter(c => c.make === f.make)
  if (f.priceMax) cars = cars.filter(c => c.price <= f.priceMax!)
  if (f.fuel) cars = cars.filter(c => c.fuel === f.fuel)
  if (f.bodyType) cars = cars.filter(c => c.bodyType === f.bodyType)
  if (f.yearMin) cars = cars.filter(c => c.year >= f.yearMin!)
  return cars
}

function applySearch(cars: Car[], q: string): Car[] {
  if (!q.trim()) return cars
  const low = q.toLowerCase()
  return cars.filter(c =>
    c.make.toLowerCase().includes(low) ||
    c.model.toLowerCase().includes(low) ||
    c.engine.toLowerCase().includes(low) ||
    c.country.toLowerCase().includes(low) ||
    (c.bodyType && c.bodyType.toLowerCase().includes(low)) ||
    (c.fuel === 'diesel' && low.includes('диз')) ||
    (c.fuel === 'hybrid' && low.includes('гиб')) ||
    (c.drivetrain === 'Полный привод' && (low.includes('полн') || low.includes('4wd') || low.includes('awd'))) ||
    (c.price < 20000 && (low.includes('до 20') || low.includes('бюджет'))) ||
    (c.price < 30000 && low.includes('до 30'))
  )
}

function applySort(cars: Car[], sort: string): Car[] {
  const arr = [...cars]
  if (sort === 'price_asc') return arr.sort((a, b) => a.price - b.price)
  if (sort === 'price_desc') return arr.sort((a, b) => b.price - a.price)
  if (sort === 'year_desc') return arr.sort((a, b) => b.year - a.year)
  if (sort === 'mileage_asc') return arr.sort((a, b) => a.mileage - b.mileage)
  return arr
}

// ── CarCard ───────────────────────────────────────────────────────────────────

function CarCard({
  car,
  compareIds,
  onToggleCompare,
}: {
  car: Car
  compareIds: string[]
  onToggleCompare: (id: string) => void
}) {
  const [hovered, setHovered] = useState(false)
  const inCompare = compareIds.includes(car.id)
  const compareDisabled = compareIds.length >= 3 && !inCompare

  return (
    <div
      className={`relative bg-sand group transition-shadow ${inCompare ? 'outline outline-2 outline-navy/25 outline-offset-0' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link href={`/cars/${car.id}`} className="block">
        <div className="aspect-[16/10] overflow-hidden bg-mist">
          <img
            src={car.image}
            alt={`${car.make} ${car.model}`}
            className={`w-full h-full object-cover transition-transform duration-500 ${hovered ? 'scale-105' : 'scale-100'}`}
          />
        </div>
        <div className="px-4 pt-4 pb-3">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-navy/70 bg-navy/8 px-2 py-0.5">
              {car.trustBadge}
            </span>
            {car.drivetrain === 'Полный привод' && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-stone/60 bg-stone/8 px-2 py-0.5">
                AWD
              </span>
            )}
          </div>
          <div className="flex justify-between items-baseline gap-2 mb-1">
            <h3 className="text-[15px] font-bold text-ink leading-snug">
              {car.make} {car.model}
            </h3>
            <span className="text-base font-extrabold text-navy whitespace-nowrap flex-shrink-0">
              ${car.price.toLocaleString('ru-RU')}
            </span>
          </div>
          <p className="text-xs text-stone">
            {car.year} · {car.mileage.toLocaleString('ru-RU')} км · {car.engine}
          </p>
        </div>
      </Link>
      <div className="px-4 pb-4 flex items-center justify-between gap-2">
        <Link
          href={`/cars/${car.id}`}
          className="text-xs font-semibold text-navy/60 hover:text-navy transition-colors"
        >
          Подробнее →
        </Link>
        <button
          onClick={() => onToggleCompare(car.id)}
          disabled={compareDisabled}
          className={`text-[11px] font-semibold px-3 py-1.5 border transition-colors whitespace-nowrap ${
            inCompare
              ? 'bg-navy text-sand border-navy'
              : compareDisabled
              ? 'border-slate text-stone/30 cursor-not-allowed'
              : 'border-slate text-stone hover:border-stone hover:text-ink'
          }`}
        >
          {inCompare ? '✓ Выбрано' : 'Сравнить'}
        </button>
      </div>
    </div>
  )
}

function fuelLabel(fuel: Car['fuel']) {
  return ({ gasoline: 'Бензин', diesel: 'Дизель', hybrid: 'Гибрид' } as Record<Car['fuel'], string>)[fuel]
}

function CompareTable({
  cars,
  onRemove,
}: {
  cars: Car[]
  onRemove: (id: string) => void
}) {
  if (cars.length < 2) {
    return null
  }

  const cheapestPrice = Math.min(...cars.map((car) => car.price))
  const newestYear = Math.max(...cars.map((car) => car.year))
  const lowestMileage = Math.min(...cars.map((car) => car.mileage))

  const rows = [
    {
      label: 'Цена',
      getValue: (car: Car) => `$${car.price.toLocaleString('ru-RU')}`,
      isBest: (car: Car) => car.price === cheapestPrice,
    },
    {
      label: 'Год',
      getValue: (car: Car) => String(car.year),
      isBest: (car: Car) => car.year === newestYear,
    },
    {
      label: 'Пробег',
      getValue: (car: Car) => `${car.mileage.toLocaleString('ru-RU')} км`,
      isBest: (car: Car) => car.mileage === lowestMileage,
    },
    {
      label: 'Двигатель',
      getValue: (car: Car) => car.engine,
    },
    {
      label: 'Топливо',
      getValue: (car: Car) => fuelLabel(car.fuel),
    },
    {
      label: 'Привод',
      getValue: (car: Car) => car.drivetrain ?? 'Передний',
    },
    {
      label: 'КПП',
      getValue: (car: Car) => car.transmission ?? 'Автомат',
    },
    {
      label: 'Происхождение',
      getValue: (car: Car) => car.country,
    },
    {
      label: 'Проверка',
      getValue: (car: Car) => car.trustBadge,
    },
  ]

  return (
    <section id="compare" className="border-t border-slate bg-snow py-12">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
              Сравнение
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
              Сравнение выбранных автомобилей
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-stone md:text-right">
            Выделены лучшие значения по цене, году и пробегу среди выбранных вариантов.
          </p>
        </div>

        <div className="-mx-5 overflow-x-auto md:mx-0">
          <div className="min-w-[720px] px-5 md:px-0">
            <div
              className="border border-slate bg-snow"
              style={{ gridTemplateColumns: `180px repeat(${cars.length}, minmax(180px, 1fr))` }}
            >
              <div
                className="grid border-b border-slate bg-sand/50"
                style={{ gridTemplateColumns: `180px repeat(${cars.length}, minmax(180px, 1fr))` }}
              >
                <div className="flex items-end border-r border-slate p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone">
                    Параметр
                  </span>
                </div>
                {cars.map((car) => (
                  <div key={car.id} className="border-r border-slate last:border-r-0">
                    <div className="aspect-[16/10] overflow-hidden bg-mist">
                      <img src={car.image} alt={`${car.make} ${car.model}`} className="h-full w-full object-cover" />
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-extrabold leading-tight text-ink">
                            {car.make} {car.model}
                          </p>
                          <p className="mt-1 text-xs text-stone">
                            {car.year} · {car.bodyType ?? 'Автомобиль'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(car.id)}
                          className="text-lg leading-none text-stone hover:text-ink"
                          aria-label={`Убрать ${car.make} ${car.model} из сравнения`}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {rows.map((row, index) => (
                <div
                  key={row.label}
                  className={`grid border-b border-slate last:border-b-0 ${index % 2 === 0 ? 'bg-snow' : 'bg-sand/25'}`}
                  style={{ gridTemplateColumns: `180px repeat(${cars.length}, minmax(180px, 1fr))` }}
                >
                  <div className="flex items-center border-r border-slate px-5 py-4">
                    <span className="text-sm font-bold text-stone">{row.label}</span>
                  </div>
                  {cars.map((car) => {
                    const best = row.isBest?.(car)
                    return (
                      <div key={car.id} className="flex min-h-16 items-center border-r border-slate px-5 py-4 last:border-r-0">
                        <span className={`text-sm ${best ? 'bg-navy/8 px-2.5 py-1 font-extrabold text-navy' : 'font-semibold text-ink'}`}>
                          {row.getValue(car)}
                        </span>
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

// ── Main page ─────────────────────────────────────────────────────────────────

export default function CarsPage() {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [quickFilter, setQuickFilter] = useState<string | null>(null)
  const [sort, setSort] = useState('recommended')
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters(prev => ({ ...prev, [key]: value }))

  const clearFilter = (key: keyof Filters) =>
    setFilters(prev => ({
      ...prev,
      [key]: key === 'priceMax' || key === 'yearMin' ? null : '',
    }))

  const clearAll = () => {
    setFilters(EMPTY_FILTERS)
    setQuickFilter(null)
    setSearch('')
  }

  const filtered = useMemo(() => {
    let cars = [...stockCars]
    cars = applyQuickFilter(cars, quickFilter)
    cars = applyFilters(cars, filters)
    cars = applySearch(cars, search)
    cars = applySort(cars, sort)
    return cars
  }, [search, filters, quickFilter, sort])

  const toggleCompare = (id: string) => {
    setCompareIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : prev.length < 3
        ? [...prev, id]
        : prev
    )
  }

  const makes = useMemo(() => [...new Set(stockCars.map(c => c.make))].sort(), [])
  const bodyTypes = useMemo(
    () => [...new Set(stockCars.map(c => c.bodyType).filter(Boolean) as string[])].sort(),
    []
  )
  const selectedCompareCars = useMemo(
    () => compareIds.map(id => stockCars.find(car => car.id === id)).filter(Boolean) as Car[],
    [compareIds]
  )
  const makeOptions = useMemo(
    () => [{ value: '', label: 'Марка' }, ...makes.map((make) => ({ value: make, label: make }))],
    [makes]
  )
  const bodyTypeOptions = useMemo(
    () => [{ value: '', label: 'Тип кузова' }, ...bodyTypes.map((bodyType) => ({ value: bodyType, label: bodyType }))],
    [bodyTypes]
  )

  const activeFilters = [
    filters.make && { label: filters.make, key: 'make' as keyof Filters },
    filters.priceMax && { label: `до $${filters.priceMax.toLocaleString('ru-RU')}`, key: 'priceMax' as keyof Filters },
    filters.fuel && {
      label: ({ gasoline: 'Бензин', diesel: 'Дизель', hybrid: 'Гибрид' } as Record<string, string>)[filters.fuel] ?? filters.fuel,
      key: 'fuel' as keyof Filters,
    },
    filters.bodyType && { label: filters.bodyType, key: 'bodyType' as keyof Filters },
    filters.yearMin && { label: `с ${filters.yearMin}`, key: 'yearMin' as keyof Filters },
  ].filter(Boolean) as { label: string; key: keyof Filters }[]

  return (
    <>      <main className="pt-16 bg-sand">

        {/* Page intro */}
        <section className="pt-10 pb-6">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-3">
              Авто в наличии
            </span>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
              <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight">
                Автомобили, которые<br className="hidden sm:block" /> можно посмотреть сегодня.
              </h1>
              <p className="text-stone text-sm leading-relaxed md:text-right md:max-w-xs">
                Проверенные автомобили в Беларуси.<br />
                Сравнивайте варианты, расходы и особенности владения.
              </p>
            </div>
            <p className="text-xs text-stone/60">
              {stockCars.length} автомобил{stockCars.length === 1 ? 'ь' : 'ей'} · демо-данные
            </p>
          </div>
        </section>

        {/* Smart search */}
        <section className="pb-4">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="relative mb-2">
              <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone/40">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                </svg>
              </div>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Кроссовер до $30 000 для семьи, желательно полный привод..."
                className="w-full bg-snow border border-slate pl-11 pr-24 py-4 text-sm text-ink placeholder:text-stone/40 focus:border-navy/40 transition-colors outline-none"
              />
              <button
                onClick={() => {}}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-navy text-sand px-4 py-2 text-xs font-bold hover:bg-navy-dark transition-colors"
              >
                Найти
              </button>
            </div>
            <p className="text-xs text-stone/60">Можно указать модель или описать автомобиль своими словами.</p>
          </div>
        </section>

        {/* Quick filter chips */}
        <section className="pb-2">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {QUICK_FILTERS.map(chip => (
                <button
                  key={chip.key}
                  onClick={() => setQuickFilter(quickFilter === chip.key ? null : chip.key)}
                  className={`flex-shrink-0 text-xs font-semibold px-3.5 py-2 border transition-colors duration-150 ${
                    quickFilter === chip.key
                      ? 'bg-navy text-sand border-navy'
                      : 'bg-snow border-slate text-ink hover:border-ink'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Filter toolbar */}
        <div className="bg-snow border-y border-slate sticky top-16 z-30">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="flex items-center gap-2 py-3 overflow-x-auto">

              {/* Desktop filters */}
              <div className="hidden md:flex items-center gap-2 flex-shrink-0">
                <CustomSelect
                  value={filters.make}
                  onChange={(value) => updateFilter('make', value)}
                  options={makeOptions}
                  variant="compact"
                  className="w-36"
                  buttonClassName={filters.make ? 'border-navy text-navy' : ''}
                />

                <CustomSelect
                  value={filters.priceMax ? String(filters.priceMax) : ''}
                  onChange={(value) => updateFilter('priceMax', value ? Number(value) : null)}
                  options={priceOptions}
                  variant="compact"
                  className="w-36"
                  buttonClassName={filters.priceMax ? 'border-navy text-navy' : ''}
                />

                <CustomSelect
                  value={filters.yearMin ? String(filters.yearMin) : ''}
                  onChange={(value) => updateFilter('yearMin', value ? Number(value) : null)}
                  options={yearOptions}
                  variant="compact"
                  className="w-32"
                  buttonClassName={filters.yearMin ? 'border-navy text-navy' : ''}
                />

                <CustomSelect
                  value={filters.bodyType}
                  onChange={(value) => updateFilter('bodyType', value)}
                  options={bodyTypeOptions}
                  variant="compact"
                  className="w-40"
                  buttonClassName={filters.bodyType ? 'border-navy text-navy' : ''}
                />

                <CustomSelect
                  value={filters.fuel}
                  onChange={(value) => updateFilter('fuel', value)}
                  options={fuelOptions}
                  variant="compact"
                  className="w-36"
                  buttonClassName={filters.fuel ? 'border-navy text-navy' : ''}
                />
              </div>

              {/* Mobile filter trigger */}
              <button
                onClick={() => setShowMobileFilters(true)}
                className={`md:hidden flex items-center gap-1.5 text-xs font-semibold border px-3 py-2 bg-snow flex-shrink-0 transition-colors ${activeFilters.length > 0 ? 'border-navy text-navy' : 'border-slate text-ink'}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" />
                </svg>
                Фильтры{activeFilters.length > 0 && ` (${activeFilters.length})`}
              </button>

              {/* Active filter chips */}
              {(activeFilters.length > 0 || quickFilter) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeFilters.map(f => (
                    <button
                      key={f.key}
                      onClick={() => clearFilter(f.key)}
                      className="flex items-center gap-1 text-[11px] font-semibold bg-navy/8 text-navy px-2.5 py-1.5 hover:bg-navy/15 transition-colors"
                    >
                      {f.label} <span className="opacity-60">×</span>
                    </button>
                  ))}
                  {quickFilter && (
                    <button
                      onClick={() => setQuickFilter(null)}
                      className="flex items-center gap-1 text-[11px] font-semibold bg-navy/8 text-navy px-2.5 py-1.5 hover:bg-navy/15 transition-colors"
                    >
                      {QUICK_FILTERS.find(q => q.key === quickFilter)?.label} <span className="opacity-60">×</span>
                    </button>
                  )}
                  <button
                    onClick={clearAll}
                    className="text-[11px] font-semibold text-stone hover:text-ink transition-colors"
                  >
                    Сбросить
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-8">
          {/* Result header */}
          <div className="flex items-center justify-between mb-6 gap-4">
            <p className="text-sm text-stone">
              {filtered.length > 0 ? (
                <>
                  Найдено{' '}
                  <span className="font-bold text-ink">{filtered.length}</span>{' '}
                  автомобил{filtered.length === 1 ? 'ь' : filtered.length < 5 ? 'я' : 'ей'}
                </>
              ) : (
                <span className="text-stone">Ничего не найдено по текущим фильтрам</span>
              )}
            </p>
            {filtered.length > 0 && (
              <CustomSelect
                value={sort}
                onChange={setSort}
                options={sortOptions}
                variant="compact"
                className="w-48"
              />
            )}
          </div>

          {filtered.length > 0 ? (
            <>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filtered.map((car, idx) => (
                  <React.Fragment key={car.id}>
                    {/* Editorial decision-support block after 6 cards */}
                    {idx === 6 && (
                      <div className="md:col-span-2 xl:col-span-3 bg-mist px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                        <div>
                          <h3 className="font-extrabold text-ink text-lg mb-1.5">
                            Не уверены, какой автомобиль вам подходит?
                          </h3>
                          <p className="text-sm text-stone max-w-lg">
                            Ответьте на несколько вопросов — покажем модели под ваш бюджет,
                            пробег и сценарий использования.
                          </p>
                        </div>
                        <Link
                          href="/select"
                          className="flex-shrink-0 bg-navy text-sand px-6 py-3 text-sm font-bold hover:bg-navy-dark transition-colors"
                        >
                          Подобрать автомобиль →
                        </Link>
                      </div>
                    )}
                    <CarCard car={car} compareIds={compareIds} onToggleCompare={toggleCompare} />
                  </React.Fragment>
                ))}
              </div>

              {/* Import fallback */}
              <div className="mt-14 pt-10 border-t border-slate">
                <div className="grid md:grid-cols-[1fr_auto] gap-6 items-start">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone mb-2">Не нашли нужный автомобиль?</p>
                    <h3 className="text-xl font-extrabold text-ink mb-2">Не ограничивайтесь текущим наличием.</h3>
                    <p className="text-sm text-stone leading-relaxed max-w-xl">
                      Можем найти и привезти подходящий вариант из Европы или России.
                      Покажем ориентировочную структуру расходов до покупки.
                    </p>
                  </div>
                  <Link
                    href="/import"
                    className="flex-shrink-0 self-center bg-navy text-sand px-6 py-3 text-sm font-bold hover:bg-navy-dark transition-colors"
                  >
                    Варианты пригона →
                  </Link>
                </div>
              </div>
            </>
          ) : (
            /* No results */
            <div className="py-20 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone mb-4">
                В наличии такого автомобиля сейчас нет
              </p>
              <h3 className="text-2xl font-extrabold text-ink mb-3">
                Можем найти под заказ.
              </h3>
              <p className="text-stone mb-8 max-w-sm mx-auto leading-relaxed">
                Ищем в Европе и России. Покажем ориентировочную структуру расходов
                до принятия решения.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/import" className="bg-navy text-sand px-6 py-3 text-sm font-bold hover:bg-navy-dark transition-colors">
                  Найти под заказ
                </Link>
                <button
                  onClick={clearAll}
                  className="border border-slate text-ink px-6 py-3 text-sm font-semibold hover:bg-mist transition-colors"
                >
                  Изменить фильтры
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Trust evidence strip */}
        <section className="bg-mist py-12 border-t border-slate">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="grid md:grid-cols-[240px_1fr] gap-8 items-start">
              <div>
                <h3 className="font-bold text-ink mb-1.5">Что мы показываем по автомобилю</h3>
                <p className="text-xs text-stone leading-relaxed">
                  Наша задача — дать достаточно информации до того, как вы приедете смотреть автомобиль.
                </p>
              </div>
              <div className="flex flex-wrap gap-x-8 gap-y-3">
                {['История', 'Происхождение', 'Результаты проверки', 'Известные замечания', 'Расчёт владения'].map(item => (
                  <div key={item} className="flex items-center gap-2.5">
                    <div className="w-1 h-1 bg-navy rounded-full flex-shrink-0" />
                    <span className="text-sm font-medium text-ink">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <CompareTable
          cars={selectedCompareCars}
          onRemove={(id) => setCompareIds((current) => current.filter((item) => item !== id))}
        />
      </main>
      {/* Sticky comparison tray */}
      {compareIds.length >= 2 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-pitch border-t border-sand/10">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <span className="text-[10px] font-bold text-sand/40 uppercase tracking-widest whitespace-nowrap hidden sm:block">
                Выбрано для сравнения
              </span>
              <div className="flex gap-2 flex-wrap">
                {compareIds.map(id => {
                  const car = stockCars.find(c => c.id === id)
                  return car ? (
                    <span key={id} className="text-xs font-semibold text-sand bg-sand/10 px-2.5 py-1 whitespace-nowrap">
                      {car.make} {car.model}
                    </span>
                  ) : null
                })}
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <a
                href="#compare"
                className="bg-navy text-sand px-5 py-2.5 text-xs font-bold hover:bg-navy-light transition-colors whitespace-nowrap"
              >
                Сравнить автомобили
              </a>
              <button
                onClick={() => setCompareIds([])}
                className="text-xs font-semibold text-sand/50 hover:text-sand transition-colors whitespace-nowrap"
              >
                × очистить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile filter drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 bg-sand overflow-y-auto md:hidden">
          <div className="max-w-lg mx-auto px-5 py-6">
            <div className="flex justify-between items-center mb-8">
              <h2 className="font-extrabold text-ink text-xl">Фильтры</h2>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="text-stone hover:text-ink transition-colors p-1"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="4" y1="4" x2="20" y2="20" /><line x1="20" y1="4" x2="4" y2="20" />
                </svg>
              </button>
            </div>

            <div className="space-y-7">
              <div>
                <CustomSelect
                  label="Марка"
                  value={filters.make}
                  onChange={(value) => updateFilter('make', value)}
                  options={[{ value: '', label: 'Все марки' }, ...makes.map((make) => ({ value: make, label: make }))]}
                />
              </div>

              <div>
                <CustomSelect
                  label="Максимальная цена"
                  value={filters.priceMax ? String(filters.priceMax) : ''}
                  onChange={(value) => updateFilter('priceMax', value ? Number(value) : null)}
                  options={[{ value: '', label: 'Без ограничения' }, ...priceOptions.slice(1)]}
                />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-stone mb-3">Тип кузова</p>
                <div className="flex flex-wrap gap-2">
                  {['', ...bodyTypes].map(bt => (
                    <button
                      key={bt || 'all'}
                      onClick={() => updateFilter('bodyType', bt)}
                      className={`text-sm font-semibold px-4 py-2.5 border transition-colors ${
                        filters.bodyType === bt
                          ? 'bg-navy text-sand border-navy'
                          : 'border-slate text-ink bg-snow hover:border-ink'
                      }`}
                    >
                      {bt || 'Все'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-stone mb-3">Топливо</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { v: '', l: 'Все' },
                    { v: 'gasoline', l: 'Бензин' },
                    { v: 'diesel', l: 'Дизель' },
                    { v: 'hybrid', l: 'Гибрид' },
                  ].map(f => (
                    <button
                      key={f.v || 'all'}
                      onClick={() => updateFilter('fuel', f.v)}
                      className={`text-sm font-semibold px-4 py-2.5 border transition-colors ${
                        filters.fuel === f.v
                          ? 'bg-navy text-sand border-navy'
                          : 'border-slate text-ink bg-snow hover:border-ink'
                      }`}
                    >
                      {f.l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-stone mb-3">Год выпуска (от)</p>
                <div className="flex flex-wrap gap-2">
                  {[null, 2022, 2021, 2020, 2019].map(y => (
                    <button
                      key={y ?? 'all'}
                      onClick={() => updateFilter('yearMin', y)}
                      className={`text-sm font-semibold px-4 py-2.5 border transition-colors ${
                        filters.yearMin === y
                          ? 'bg-navy text-sand border-navy'
                          : 'border-slate text-ink bg-snow hover:border-ink'
                      }`}
                    >
                      {y ? `с ${y}` : 'Любой'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-10 flex gap-3">
              <button
                onClick={() => { clearAll(); setShowMobileFilters(false) }}
                className="flex-1 border border-slate text-ink py-3.5 text-sm font-semibold hover:bg-mist transition-colors"
              >
                Сбросить
              </button>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="flex-1 bg-navy text-sand py-3.5 text-sm font-bold hover:bg-navy-dark transition-colors"
              >
                Показать результаты
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
