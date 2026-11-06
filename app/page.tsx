"use client";

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import CustomSelect from '@/components/CustomSelect'
import {
  stockCars,
  deliveredCars,
  blogPosts,
  budgetCarsData,
} from '@/lib/cars'
import { calculateImport } from '@/lib/domain/calculators/import'
import { calculateOwnership } from '@/lib/domain/calculators/ownership'

const yearOptions = [2018, 2019, 2020, 2021, 2022, 2023, 2024].map((year) => ({
  value: String(year),
  label: String(year),
}))

const engineOptions = [998, 1197, 1390, 1498, 1598, 1984, 2000, 2497, 2967].map((cc) => ({
  value: String(cc),
  label: `${cc} cc (${cc < 1000 ? '1.0' : (cc / 1000).toFixed(1)})`,
}))

// ── Hero ──────────────────────────────────────────────────────────────────────

function HeroSection() {
  const [query, setQuery] = useState('')
  const chips = [
    'Кроссовер до $30 000',
    'Для семьи',
    'Полный привод',
    'Экономичный для города',
  ]
  const businessLinks = [
    { href: '/cars', eyebrow: 'Авто уже здесь', label: 'Купить из наличия' },
    { href: '/import', eyebrow: 'Европа и Россия', label: 'Привезти под заказ' },
    { href: '/sell', eyebrow: 'Оценка онлайн', label: 'Продать свой' },
  ]

  return (
    <section className="bg-sand pt-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="pt-9 md:pt-12 lg:pt-14">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
            Минск, Беларусь · Авто в наличии и под заказ
          </span>

          <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,0.63fr)_minmax(340px,0.37fr)] lg:items-end">
            <h1 className="max-w-4xl text-[clamp(2.8rem,6vw,5.45rem)] font-extrabold leading-[0.98] tracking-tight text-ink">
              Автомобиль, который<br className="hidden sm:block" />
              {' '}подходит <span className="text-navy">именно вам.</span>
            </h1>

            <div className="max-w-[520px] lg:pb-2">
              <p className="text-[1.0625rem] leading-relaxed text-stone md:text-lg">
                Авто в наличии, подбор и пригон из Европы и России.
                Помогаем выбрать, рассчитать стоимость и проверить автомобиль
                до покупки.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                <Link
                  href="/select"
                  className="bg-navy px-6 py-3.5 text-center text-sm font-semibold text-sand transition-colors duration-150 hover:bg-navy-dark"
                >
                  Подобрать автомобиль
                </Link>
                <Link
                  href="/cars"
                  className="border border-slate px-6 py-3.5 text-center text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink hover:bg-mist"
                >
                  Смотреть авто в наличии
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-9 md:mt-10 lg:mt-12">
            <div className="mb-4">
              <p className="text-sm font-extrabold text-ink">Какой автомобиль вы ищете?</p>
              <p className="mt-1 text-xs text-stone">
                Можно описать своими словами — необязательно знать точную модель.
              </p>
            </div>

            <div className="relative">
              <textarea
                rows={1}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) e.preventDefault() }}
                placeholder="Кроссовер для семьи до $30 000, желательно полный привод..."
                className="min-h-16 w-full resize-none border border-slate bg-snow px-4 py-5 pr-16 text-base leading-relaxed text-ink transition-colors duration-150 placeholder:text-stone/45 focus:border-navy/40 md:min-h-[72px] md:px-5 md:py-5"
              />
              <Link
                href="/select"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-navy p-3 text-sand transition-colors hover:bg-navy-dark"
                aria-label="Подобрать"
              >
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            </div>

            <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
              {chips.map(c => (
                <button
                  key={c}
                  onClick={() => setQuery(c)}
                  className={`shrink-0 border px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                    query === c
                      ? 'border-navy/40 bg-navy/5 text-navy'
                      : 'border-slate text-stone hover:border-ink hover:text-ink'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 md:mt-10 lg:mt-11">
            <div className="overflow-hidden bg-pitch">
              <div className="relative aspect-[4/3] sm:aspect-[3/2] md:aspect-auto md:h-[420px] lg:h-[430px] xl:h-[440px]">
                <Image
                  src="/images/autoved-hero-car.jpeg"
                  alt="Синий Volvo XC60 у современной городской архитектуры"
                  className="h-full w-full object-cover object-[50%_62%] md:object-[50%_65%] lg:object-[50%_66%]"
                  fill
                  loading="eager"
                  fetchPriority="high"
                  sizes="(max-width: 768px) 100vw, 1320px"
                />
              </div>

              <div className="grid divide-y divide-sand/15 bg-pitch text-sand md:grid-cols-3 md:divide-x md:divide-y-0">
                {businessLinks.map(({ href, eyebrow, label }) => (
                <Link
                    key={label}
                    href={href}
                    className="group block px-5 py-4 text-left transition-colors duration-150 hover:bg-navy-dark md:px-6 md:py-5"
                >
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sand/55">
                      {eyebrow}
                    </div>
                    <div className="flex items-center justify-between gap-4 text-base font-semibold text-sand md:text-lg">
                      <span>{label}</span>
                      <span aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="pb-8 md:pb-10" />
        </div>
      </div>
    </section>
  )
}

// ── Stock ─────────────────────────────────────────────────────────────────────

function StockSection() {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <section id="stock" className="bg-snow py-18 md:py-24">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="flex justify-between items-end mb-12 gap-4">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-3">
              Авто в наличии
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-ink tracking-tight leading-tight">
              Проверенные автомобили<br className="hidden sm:block" /> в Минске
            </h2>
          </div>
          <Link href="/cars" className="hidden md:flex items-center gap-2 text-sm font-semibold text-navy hover:text-navy-dark transition-colors whitespace-nowrap">
            Все автомобили →
          </Link>
        </div>

        <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {stockCars.slice(0, 6).map(car => (
            <Link
              key={car.id}
              href={`/cars/${car.id}`}
              className="group block"
              onMouseEnter={() => setHovered(car.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                <Image
                  src={car.image}
                  alt={`${car.make} ${car.model}`}
                  className={`w-full h-full object-cover transition-transform duration-500 ${hovered === car.id ? 'scale-105' : 'scale-100'}`}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                />
              </div>
              <div className="border-b border-slate px-1 pb-5 pt-4">
                <div className="mb-2 flex gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-navy/70 bg-navy/8 px-2 py-0.5">
                    {car.trustBadge}
                  </span>
                </div>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-ink leading-snug">
                    {car.make} {car.model}
                  </h3>
                  <span className="text-lg font-extrabold text-navy whitespace-nowrap flex-shrink-0">
                    ${car.price.toLocaleString('ru-RU')}
                  </span>
                </div>
                <p className="mb-3 text-sm text-stone">
                  {car.year} · {car.mileage.toLocaleString('ru-RU')} км · {car.engine}
                  {car.drivetrain ? ` · ${car.drivetrain}` : ''}
                </p>
                <span className="text-xs font-semibold text-navy/70 transition-colors group-hover:text-navy">
                  Подробнее →
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 flex md:hidden">
          <Link href="/cars" className="border border-slate text-ink px-6 py-3 text-sm font-semibold hover:border-ink transition-colors">
            Все автомобили →
          </Link>
        </div>
      </div>
    </section>
  )
}

// ── Advisor ───────────────────────────────────────────────────────────────────

function AdvisorSection() {
  const [budget, setBudget] = useState('$20 000 – $30 000')
  const [purpose, setPurpose] = useState('Семья')
  const [priority, setPriority] = useState('Надёжность')

  const results = [
    {
      make: 'Toyota RAV4', year: 2021, price: 28500,
      matchLabel: 'Хороший вариант для семьи',
      image: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=400&h=280&fit=crop&auto=format',
      why: 'Гибрид снижает расход в городе. Высокая надёжность, подтверждённая пробегами. Полный привод E-Four для любых условий.',
      tradeoff: 'Гибрид потребует профильной диагностики.',
    },
    {
      make: 'VW Tiguan', year: 2020, price: 26900,
      matchLabel: 'Сбалансированный выбор',
      image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=400&h=280&fit=crop&auto=format',
      why: 'Просторный салон, хорошая пассивная безопасность, умеренное обслуживание. Высокая ликвидность при перепродаже.',
      tradeoff: 'Важно проверить историю DSG и регламент ТО.',
    },
    {
      make: 'Hyundai Tucson', year: 2021, price: 24500,
      matchLabel: 'Более доступный вариант',
      image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=400&h=280&fit=crop&auto=format',
      why: 'Немного выгоднее по цене. Современный дизайн, богатая базовая комплектация.',
      tradeoff: 'Меньше премиального ощущения, чем у немецких конкурентов.',
    },
  ]

  return (
    <section className="bg-mist py-20 md:py-24">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] xl:gap-20">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">
              Подбор автомобиля
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-5">
              Не знаете,<br />что выбрать?
            </h2>
            <p className="text-stone leading-relaxed mb-8">
              Не нужно разбираться в двигателях и коробках передач.
              Ответьте на несколько вопросов — покажем подходящие варианты
              и объясним, почему каждый из них подходит именно вам.
            </p>

            <div className="mb-8 border-y border-slate py-5">
              {[
                { label: 'Бюджет', value: budget, options: ['До $20 000', '$20 000 – $30 000', '$30 000 – $45 000', 'Свыше $45 000'], set: setBudget },
                { label: 'Сценарий', value: purpose, options: ['Семья', 'Город', 'Работа', 'Загородные поездки'], set: setPurpose },
                { label: 'Приоритет', value: priority, options: ['Надёжность', 'Комфорт', 'Динамика', 'Экономичность', 'Практичность'], set: setPriority },
              ].map((group) => (
                <div key={group.label} className="grid gap-3 py-3 sm:grid-cols-[110px_1fr]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone">{group.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.options.map(option => (
                      <button
                        key={option}
                        onClick={() => group.set(option)}
                        className={`border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                          group.value === option ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Link
              href="/select"
              className="inline-block bg-navy text-sand px-6 py-3.5 text-sm font-semibold hover:bg-navy-dark transition-colors"
            >
              Подобрать за 2 минуты
            </Link>
          </div>

          <div className="self-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone mb-5">
              Под ваш сценарий — {purpose.toLowerCase()}, {budget}
            </p>
            <div className="divide-y divide-slate border-y border-slate bg-snow">
              {results.map((r) => (
                <div key={r.make} className="grid gap-4 p-4 transition-colors hover:bg-sand md:grid-cols-[150px_1fr] md:p-5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-mist md:aspect-auto">
                    <Image src={r.image} alt={r.make} className="h-full w-full object-cover transition-transform duration-500" fill sizes="(max-width: 768px) 100vw, 150px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="font-bold text-ink text-sm">{r.make} · {r.year}</div>
                      <div className="text-sm font-extrabold text-navy flex-shrink-0">${r.price.toLocaleString('ru-RU')}</div>
                    </div>
                    <span className="mb-2 inline-block text-[10px] font-semibold uppercase tracking-wide text-navy/70">
                      {r.matchLabel}
                    </span>
                    <p className="text-xs text-stone leading-relaxed">
                      {r.why}
                    </p>
                    <div className="mt-3 border-t border-slate pt-2 text-xs text-stone">
                      <span className="font-semibold text-ink">Компромисс: </span>{r.tradeoff}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone mt-4">
              Предварительный результат. Полный подбор с объяснением — за 2 минуты.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Import Calculator ─────────────────────────────────────────────────────────

function ImportCalcSection() {
  const [source, setSource] = useState<'eu' | 'russia'>('eu')
  const [carValue, setCarValue] = useState(15000)
  const [year, setYear] = useState(2021)
  const [engineCC, setEngineCC] = useState(1998)

  const result = calculateImport(carValue, year, engineCC, source)
  const rows = [
    { label: 'Стоимость авто', value: result.carValue },
    { label: 'Доставка', value: result.logistics },
    { label: 'Таможенные платежи', value: result.customs },
    { label: 'Акцизный сбор', value: result.excise },
    { label: 'НДС', value: result.vat },
    { label: 'Услуги AutoVed', value: result.service },
  ]

  return (
    <section className="bg-snow py-20 md:py-24">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] xl:gap-20">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">
              Калькулятор пригона
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-4">
              Сколько стоит привезти<br />автомобиль?
            </h2>
            <p className="text-stone leading-relaxed mb-8">
              Ориентировочный расчёт. Финальная стоимость зависит от конкретного
              автомобиля, курса и обязательных платежей на дату покупки.
              Точные цифры предоставляет специалист — бесплатно.
            </p>

            <div className="mb-8 flex w-fit border border-slate">
              {(['eu', 'russia'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setSource(s)}
                  className={`px-5 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                    source === s ? 'bg-navy text-sand' : 'text-ink hover:bg-mist'
                  }`}
                >
                  {s === 'eu' ? 'Из Европы' : 'Из России'}
                </button>
              ))}
            </div>

            <div className="max-w-xl space-y-5">
              <div>
                <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">
                  Стоимость авто, $
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range" min={3000} max={60000} step={500}
                    value={carValue}
                    onChange={e => setCarValue(Number(e.target.value))}
                    className="flex-1 accent-navy"
                  />
                  <span className="w-24 text-right font-bold text-ink text-sm">${carValue.toLocaleString('ru-RU')}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <CustomSelect
                  label="Год выпуска"
                  value={String(year)}
                  onChange={(value) => setYear(Number(value))}
                  options={yearOptions.filter((option) => Number(option.value) >= 2020)}
                />
                <CustomSelect
                  label="Объём двигателя"
                  value={String(engineCC)}
                  onChange={(value) => setEngineCC(Number(value))}
                  options={engineOptions}
                />
              </div>
            </div>
          </div>

          <div className="border border-slate bg-sand p-6 md:p-8">
            <div className="mb-7 border-b border-slate pb-7">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                Ориентировочная стоимость под ключ · {source === 'eu' ? 'Европа' : 'Россия'}
              </p>
              <div className="text-5xl font-extrabold tracking-tight text-navy md:text-6xl">
                ${result.total.toLocaleString('ru-RU')}
              </div>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-stone">
                Это не оферта и не гарантированная цена. Расчёт помогает понять порядок бюджета до выбора конкретного автомобиля.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-[1fr_220px]">
              <div>
                <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">Из чего складывается сумма</p>
                <div className="space-y-3">
                  {rows.map(row => (
                    <div key={row.label} className="flex justify-between items-center">
                      <span className="text-sm text-stone">{row.label}</span>
                      <span className="text-sm font-semibold text-ink">${row.value.toLocaleString('ru-RU')}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-slate pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <p className="text-xs leading-relaxed text-stone">
                  Таможенные ставки и итоговая стоимость зависят от характеристик конкретного автомобиля.
                </p>
                <div className="flex flex-col gap-3">
                  <Link
                    href="/import"
                    className="block bg-navy text-sand px-5 py-3 text-sm font-semibold text-center hover:bg-navy-dark transition-colors"
                  >
                    Получить точный расчёт
                  </Link>
                  <a
                    href="#budget"
                    className="block border border-slate text-ink px-5 py-3 text-sm font-semibold text-center hover:bg-mist transition-colors"
                  >
                    Подобрать варианты в этот бюджет
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Budget Section ─────────────────────────────────────────────────────────────

function BudgetSection() {
  const budgets = [15000, 20000, 25000, 30000, 40000]
  const [selected, setSelected] = useState(25000)
  const cars = budgetCarsData[selected] ?? []
  const [featured, ...secondary] = cars

  return (
    <section id="budget" className="bg-sand py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[360px_1fr] xl:gap-16">
          <div>
            <span className="mb-4 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Пригон под бюджет</span>
            <h2 className="mb-4 text-3xl font-extrabold leading-tight tracking-tight text-ink md:text-4xl">
              Что можно привезти<br />за ваш бюджет?
            </h2>
            <p className="mb-8 text-stone leading-relaxed">
              Укажите итоговую сумму «под ключ» в Беларуси. Покажем реалистичные варианты
              и примерную структуру расходов.
            </p>
            <div className="flex flex-wrap gap-2">
              {budgets.map(b => (
                <button
                  key={b}
                  onClick={() => setSelected(b)}
                  className={`border px-5 py-2.5 text-sm font-bold transition-colors duration-150 ${
                    selected === b ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'
                  }`}
                >
                  ${b.toLocaleString('ru-RU')}
                </button>
              ))}
            </div>
            <p className="mt-5 text-xs leading-relaxed text-stone">
              Цифры демонстрационные и зависят от конкретного автомобиля, курса и платежей на дату покупки.
            </p>
          </div>

          {featured && (
            <div>
              <p className="mb-4 text-sm font-medium text-stone">
                Бюджет <span className="font-bold text-ink">${selected.toLocaleString('ru-RU')} под ключ</span> — ориентировочные варианты:
              </p>
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="bg-snow">
                  <div className="relative aspect-[16/9] overflow-hidden bg-mist">
                    <Image src={featured.image} alt={`${featured.make} ${featured.model}`} className="h-full w-full object-cover" fill sizes="(max-width: 1024px) 100vw, 54vw" />
                  </div>
                  <div className="p-6">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">Наиболее типичный вариант</p>
                    <h3 className="text-xl font-extrabold text-ink">{featured.make} {featured.model} {featured.year}</h3>
                    <p className="mb-5 text-sm text-stone">{featured.engine}</p>
                    <div className="grid grid-cols-2 gap-px bg-slate text-xs">
                      {[
                        ['Покупка', featured.abroadPrice],
                        ['Логистика', featured.logistics],
                        ['Налоги и сборы', featured.taxes],
                        ['Итого', featured.totalPrice],
                      ].map(([label, value]) => (
                        <div key={label} className="bg-snow p-3">
                          <p className="mb-1 text-stone">{label}</p>
                          <p className="font-extrabold text-ink">${Number(value).toLocaleString('ru-RU')}</p>
                        </div>
                      ))}
                    </div>
                    <Link
                      href="/import"
                      className="mt-5 inline-block bg-navy px-5 py-3 text-xs font-semibold text-sand transition-colors hover:bg-navy-dark"
                    >
                      Найти такой автомобиль
                    </Link>
                  </div>
                </div>

                <div className="space-y-4">
                  {secondary.map(car => (
                    <div key={`${car.make}-${car.model}`} className="grid grid-cols-[120px_1fr] border border-slate bg-snow">
                      <div className="relative h-full overflow-hidden bg-mist">
                        <Image src={car.image} alt={`${car.make} ${car.model}`} className="h-full w-full object-cover" fill sizes="120px" />
                      </div>
                      <div className="p-4">
                        <p className="font-bold text-ink">{car.make} {car.model} {car.year}</p>
                        <p className="mb-3 text-xs text-stone">{car.engine}</p>
                        <div className="flex justify-between border-t border-slate pt-3 text-xs">
                          <span className="text-stone">Под ключ</span>
                          <span className="font-extrabold text-navy">${car.totalPrice.toLocaleString('ru-RU')}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  <Link
                    href="/import"
                    className="block border border-slate px-5 py-3 text-center text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-mist"
                  >
                    Найти такой автомобиль
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// ── Ownership Cost ────────────────────────────────────────────────────────────

function OwnershipSection() {
  const [carValue, setCarValue] = useState(25000)
  const [fuel, setFuel] = useState<'gasoline' | 'diesel' | 'hybrid'>('gasoline')
  const [annualKm, setAnnualKm] = useState(15000)
  const [cityPct, setCityPct] = useState(60)

  const r = calculateOwnership(carValue, fuel, annualKm, cityPct)
  const items = [
    { label: 'Топливо', value: r.fuel },
    { label: 'ТО и обслуживание', value: r.maintenance },
    { label: 'Страховка и налоги', value: r.insurance },
    { label: 'Ремонтный резерв', value: r.repairs },
    { label: 'Амортизация', value: r.depreciation },
  ]
  const maxVal = Math.max(...items.map(i => i.value))

  return (
    <section className="bg-pitch py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-2 gap-12 xl:gap-20 items-start">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/40 mb-4">
              Стоимость владения
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-sand tracking-tight leading-tight mb-4">
              Сколько автомобиль будет<br />стоить на самом деле?
            </h2>
            <p className="text-sand/60 leading-relaxed mb-8">
              Цена покупки — только начало. Топливо, обслуживание, страховка
              и амортизация складываются в реальную картину расходов.
            </p>

            <div className="space-y-6">
              <div>
                <label className="block text-xs font-semibold text-sand/50 uppercase tracking-wide mb-2">
                  Стоимость автомобиля, $
                </label>
                <div className="flex items-center gap-4">
                  <input type="range" min={5000} max={80000} step={1000} value={carValue}
                    onChange={e => setCarValue(Number(e.target.value))} className="flex-1 accent-navy-light" />
                  <span className="w-24 text-right font-bold text-sand text-sm">${carValue.toLocaleString('ru-RU')}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand/50 uppercase tracking-wide mb-2">Тип топлива</label>
                <div className="flex gap-2">
                  {(['gasoline', 'diesel', 'hybrid'] as const).map(f => (
                    <button key={f} onClick={() => setFuel(f)}
                      className={`px-4 py-2 text-xs font-semibold border transition-colors ${
                        fuel === f ? 'bg-navy text-sand border-navy' : 'border-sand/20 text-sand/60 hover:border-sand/40 hover:text-sand'
                      }`}
                    >
                      {{ gasoline: 'Бензин', diesel: 'Дизель', hybrid: 'Гибрид' }[f]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand/50 uppercase tracking-wide mb-2">
                  Пробег в год: {annualKm.toLocaleString('ru-RU')} км
                </label>
                <input type="range" min={5000} max={150000} step={5000} value={annualKm}
                  onChange={e => setAnnualKm(Number(e.target.value))} className="w-full accent-navy-light" />
                <div className="flex justify-between text-xs text-sand/30 mt-1">
                  <span>5 000</span><span>150 000 км</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-sand/50 uppercase tracking-wide mb-2">
                  Доля городских поездок: {cityPct}%
                </label>
                <input type="range" min={0} max={100} step={10} value={cityPct}
                  onChange={e => setCityPct(Number(e.target.value))} className="w-full accent-navy-light" />
                <div className="flex justify-between text-xs text-sand/30 mt-1">
                  <span>Трасса</span><span>Город</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="bg-pitch-soft border border-sand/10 p-6 md:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-sand/40 mb-2">Итого в месяц</p>
              <div className="text-5xl font-extrabold text-sand mb-1">
                {r.total} <span className="text-2xl text-sand/50">BYN</span>
              </div>
              <p className="text-xs text-sand/30 mb-8">Ориентировочная стоимость владения</p>

              <div className="space-y-4">
                {items.map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-sand/70">{item.label}</span>
                      <span className="text-sand font-semibold">{item.value} BYN</span>
                    </div>
                    <div className="h-1 bg-sand/10 overflow-hidden">
                      <div
                        className="h-full bg-navy-light transition-all duration-500"
                        style={{ width: `${maxVal > 0 ? (item.value / maxVal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 border-t border-sand/10 pt-6">
                <Link href="#compare-cars"
                  className="block text-center bg-navy text-sand px-5 py-3 text-sm font-semibold hover:bg-navy-dark transition-colors"
                >
                  Сравнить стоимость владения разных авто
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Compare ───────────────────────────────────────────────────────────────────

const compareData = {
  cars: [
    { name: 'BMW X3 xDrive20i', year: 2021, image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=400&h=280&fit=crop&auto=format', summary: 'Динамика и статус' },
    { name: 'Volvo XC60 D4 AWD', year: 2020, image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=400&h=280&fit=crop&auto=format', summary: 'Комфорт и безопасность' },
    { name: 'VW Tiguan 2.0 TSI', year: 2021, image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=400&h=280&fit=crop&auto=format', summary: 'Практичность и экономия' },
  ],
  rows: [
    { label: 'Цена', values: ['$35 000', '$34 500', '$27 000'], best: 2 },
    { label: 'Стоимость владения', values: ['~850 BYN/мес', '~780 BYN/мес', '~640 BYN/мес'], best: 2 },
    { label: 'Комфорт', values: ['Высокий', 'Очень высокий', 'Хороший'], best: 1 },
    { label: 'Практичность', values: ['Хорошая', 'Очень хорошая', 'Очень хорошая'], best: 2 },
    { label: 'Обслуживание', values: ['Дорогое', 'Дорогое', 'Умеренное'], best: 2 },
    { label: 'Ликвидность', values: ['Высокая', 'Средняя', 'Очень высокая'], best: 2 },
  ],
}

function CompareSection() {
  return (
    <section id="compare-cars" className="bg-snow py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-10">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Сравнение</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-4">
            BMW X3 против Volvo XC60<br />против VW Tiguan
          </h2>
          <p className="text-stone leading-relaxed max-w-2xl">
            Нейтральное сравнение по тому, что важно при реальной покупке.
            Без объявления победителя — всё зависит от ваших приоритетов.
          </p>
        </div>

        <div className="space-y-4 md:hidden">
          {compareData.cars.map((car, index) => (
            <div key={car.name} className="border border-slate bg-snow">
              <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                <Image src={car.image} alt={car.name} className="h-full w-full object-cover" fill sizes="100vw" />
              </div>
              <div className="p-5">
                <h3 className="font-extrabold text-ink">{car.name}</h3>
                <p className="mb-4 text-xs text-stone">{car.year} · {car.summary}</p>
                <div className="divide-y divide-slate border-y border-slate">
                  {compareData.rows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                      <span className="text-xs font-semibold text-stone">{row.label}</span>
                      <span className={`text-right text-sm ${row.best === index ? 'font-extrabold text-navy' : 'font-semibold text-ink'}`}>
                        {row.values[index]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block">
          <div>
            <div className="border border-slate bg-snow">
              <div className="grid grid-cols-[180px_repeat(3,minmax(0,1fr))] border-b border-slate bg-sand/45">
                <div className="flex items-end border-r border-slate p-5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone">
                    Параметр
                  </span>
                </div>
                {compareData.cars.map(car => (
                  <div key={car.name} className="border-r border-slate last:border-r-0">
                    <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                      <Image src={car.image} alt={car.name} className="w-full h-full object-cover" fill sizes="(max-width: 1280px) 33vw, 380px" />
                    </div>
                    <div className="p-5">
                      <div className="text-base font-extrabold text-ink leading-tight">{car.name}</div>
                      <div className="mt-1 text-xs text-stone">{car.year} · {car.summary}</div>
                    </div>
                  </div>
                ))}
              </div>

              {compareData.rows.map((row, ri) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-[180px_repeat(3,minmax(0,1fr))] border-b border-slate last:border-b-0 ${
                    ri % 2 === 0 ? 'bg-snow' : 'bg-sand/25'
                  }`}
                >
                  <div className="flex items-center border-r border-slate px-5 py-4">
                    <span className="text-sm font-bold text-stone">{row.label}</span>
                  </div>
                  {row.values.map((val, ci) => (
                    <div key={ci} className="flex min-h-16 items-center border-r border-slate px-5 py-4 last:border-r-0">
                      <span
                        className={`text-sm ${
                          row.best === ci
                            ? 'bg-navy/8 px-2.5 py-1 font-extrabold text-navy'
                            : ri === 0
                              ? 'font-extrabold text-ink'
                              : 'font-semibold text-ink'
                        }`}
                      >
                        {val}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <Link href="/cars"
            className="inline-block border border-slate text-ink px-6 py-3 text-sm font-semibold hover:border-ink hover:bg-mist transition-colors"
          >
            Сравнить интересующие вас автомобили →
          </Link>
        </div>
      </div>
    </section>
  )
}

// ── Sell ─────────────────────────────────────────────────────────────────────

function SellSection() {
  return (
    <section className="bg-navy py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/50 mb-4">
              Продажа
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-sand tracking-tight leading-tight mb-4">
              Хотите продать<br />свой автомобиль?
            </h2>
            <p className="text-sand/70 leading-relaxed mb-8 max-w-lg">
              Получите предварительную оценку онлайн. Рассматриваем прямой выкуп
              и помощь в продаже. Без лишних шагов.
            </p>
            <ul className="space-y-3 mb-10">
              {[
                'Предварительная оценка без обязательств',
                'Ориентируемся на актуальные рыночные данные',
                'Рассматриваем разные варианты сотрудничества',
                'Документы помогаем оформить',
              ].map(p => (
                <li key={p} className="flex items-start gap-3 text-sm text-sand/80">
                  <span className="mt-0.5 text-sand/40 flex-shrink-0">—</span>
                  {p}
                </li>
              ))}
            </ul>
            <Link href="/sell"
              className="inline-block bg-sand text-navy px-6 py-3.5 text-sm font-bold hover:bg-mist transition-colors"
            >
              Оценить автомобиль
            </Link>
          </div>

          <div className="bg-navy-dark border border-sand/10 p-6 md:p-8">
            <p className="text-xs font-semibold text-sand/40 uppercase tracking-wide mb-6">Предварительная оценка</p>
            <div className="space-y-4">
              {[
                { label: 'Марка и модель', placeholder: 'Toyota RAV4', type: 'text' },
                { label: 'Год выпуска', placeholder: '2020', type: 'number' },
                { label: 'Пробег (км)', placeholder: '87 000', type: 'text' },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-semibold text-sand/50 uppercase tracking-wide mb-1.5">{f.label}</label>
                  <input type={f.type} placeholder={f.placeholder}
                    className="w-full bg-pitch/60 border border-sand/20 text-sand placeholder:text-sand/25 px-4 py-3 text-sm font-medium focus:border-sand/40 transition-colors"
                  />
                </div>
              ))}
              <Link href="/sell"
                className="block w-full text-center bg-sand text-navy px-5 py-3.5 text-sm font-bold hover:bg-mist transition-colors mt-2"
              >
                Продолжить →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── How It Works — horizontal timeline ───────────────────────────────────────

const steps = [
  { n: '01', title: 'Заявка', desc: 'Рассказываете, что нужно. Называете бюджет.' },
  { n: '02', title: 'Поиск', desc: 'Ищем по аукционам, дилерам и частным продавцам.' },
  { n: '03', title: 'Проверка', desc: 'Проверяем историю, состояние, запрашиваем отчёты.' },
  { n: '04', title: 'Согласование', desc: 'Показываем варианты. Вы принимаете решение.' },
  { n: '05', title: 'Покупка', desc: 'После вашего подтверждения — оформляем сделку.' },
  { n: '06', title: 'Доставка', desc: 'Организуем логистику. Отслеживаем вместе с вами.' },
  { n: '07', title: 'Оформление', desc: 'Таможня, документы, регистрация — берём на себя.' },
  { n: '08', title: 'Передача', desc: 'Передаём автомобиль с полным пакетом документов.' },
]

function HowItWorksSection() {
  return (
    <section className="bg-mist py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-12">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Процесс</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight">
            Пригон автомобиля<br />шаг за шагом
          </h2>
        </div>

        <div className="grid border-y border-slate md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div
              key={step.n}
              className={`border-b border-slate py-5 md:px-5 lg:border-r lg:last:border-r-0 ${
                index >= 4 ? 'lg:border-b-0' : ''
              } ${index % 4 === 3 ? 'lg:border-r-0' : ''}`}
            >
              <div className="mb-3 flex items-center gap-4">
                <span className="w-8 shrink-0 text-[11px] font-bold uppercase tracking-widest text-navy">
                  {step.n}
                </span>
                <span className="h-px flex-1 bg-navy/20" />
              </div>
              <h3 className="mb-2 text-sm font-extrabold text-ink">{step.title}</h3>
              <p className="max-w-[260px] text-xs leading-relaxed text-stone">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link href="/import"
            className="inline-block bg-navy text-sand px-6 py-3.5 text-sm font-semibold hover:bg-navy-dark transition-colors"
          >
            Узнать больше о пригоне
          </Link>
        </div>
      </div>
    </section>
  )
}

// ── Trust — editorial layout, no card boxes ───────────────────────────────────

const trustItems = [
  {
    title: 'Проверяем историю',
    desc: 'Запрашиваем отчёт по VIN, проверяем аукционные данные и сервисные записи до покупки.',
  },
  {
    title: 'Показываем структуру расходов заранее',
    desc: 'Все расходы на таможню, доставку и наши услуги — до подписания любых документов.',
  },
  {
    title: 'Документируем каждый платёж',
    desc: 'Стоимость фиксируется в договоре. Финальная сумма зависит от курса и условий конкретной сделки.',
  },
  {
    title: 'Предоставляем документы',
    desc: 'Полный пакет для постановки на учёт в Беларуси. Помогаем разобраться на каждом шаге.',
  },
  {
    title: 'Сопровождаем на каждом этапе',
    desc: 'Клиент знает, где находится автомобиль. Уведомляем при каждом ключевом изменении.',
  },
  {
    title: 'Только реальные автомобили',
    desc: 'Никаких выдуманных объявлений. Только то, что проверено лично или через доверенных партнёров.',
  },
]

function TrustSection() {
  return (
    <section id="about" className="bg-sand py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-[340px_1fr] gap-14 xl:gap-24">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Прозрачность</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-5">
              Как мы<br />работаем
            </h2>
            <p className="text-stone leading-relaxed">
              Нам важно, чтобы каждый шаг был понятен до того, как вы примете решение.
              Без скрытых условий и маркетинговых обещаний.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-x-12">
            {trustItems.map((item, i) => (
              <div
                key={item.title}
                className={`flex gap-5 py-7 ${
                  i % 2 === 0
                    ? (i < trustItems.length - 2 ? 'border-b border-slate md:border-b-0' : '')
                    : (i < trustItems.length - 1 ? 'border-b border-slate' : '')
                } ${i < trustItems.length - (trustItems.length % 2 === 0 ? 2 : 1) ? 'md:border-b md:border-slate' : ''}`}
              >
                <span className="text-xs font-bold text-navy/25 tabular-nums mt-0.5 w-5 flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-bold text-ink mb-2 leading-snug">{item.title}</h3>
                  <p className="text-sm text-stone leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Delivered ─────────────────────────────────────────────────────────────────

function DeliveredSection() {
  return (
    <section className="bg-snow py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 mb-10">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Уже у клиентов</span>
        <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight">
          Недавно доставленные
        </h2>
      </div>
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid md:grid-cols-3 gap-6">
          {deliveredCars.map(car => (
            <div key={car.id}>
              <div className="relative aspect-[16/10] overflow-hidden bg-mist mb-4">
                <Image src={car.image} alt={`${car.make} ${car.model}`} className="w-full h-full object-cover" fill sizes="(max-width: 768px) 100vw, 33vw" />
              </div>
              <div>
                <div className="flex justify-between items-baseline mb-1">
                  <h3 className="font-bold text-ink">{car.make} {car.model} {car.year}</h3>
                  <span className="text-sm font-extrabold text-navy">${car.price.toLocaleString('ru-RU')}</span>
                </div>
                <div className="flex gap-3 text-xs text-stone mb-3">
                  <span>{car.country}</span>
                  <span>·</span>
                  <span>{car.deliveryDays} дней</span>
                </div>
                <p className="text-xs text-stone leading-relaxed border-t border-slate pt-3">{car.story}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Blog ──────────────────────────────────────────────────────────────────────

function BlogSection() {
  return (
    <section className="bg-sand py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-12">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Полезное</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight">
            Разбираем по делу
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {blogPosts.map(post => (
            <article key={post.id} className="group cursor-pointer">
              <div className="relative aspect-[16/10] overflow-hidden bg-mist mb-4">
                <Image src={post.image} alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" fill sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw" />
              </div>
              <div className="flex gap-3 items-center mb-3">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-navy/70">
                  {post.category}
                </span>
                <span className="text-xs text-stone">{post.readTime}</span>
              </div>
              <h3 className="text-sm font-bold text-ink leading-snug mb-2 group-hover:text-navy transition-colors">
                {post.title}
              </h3>
              <p className="text-xs text-stone leading-relaxed">{post.excerpt}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Final CTA ─────────────────────────────────────────────────────────────────

function FinalCTASection() {
  return (
    <section className="bg-pitch py-20 md:py-32">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="max-w-2xl">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/40 mb-6">
            Начните здесь
          </span>
          <h2 className="text-4xl md:text-5xl xl:text-6xl font-extrabold text-sand tracking-tight leading-[1.05] mb-6">
            Не знаете,<br />с чего начать?
          </h2>
          <p className="text-lg text-sand/60 leading-relaxed mb-10 max-w-xl">
            Расскажите, какой автомобиль вы ищете — поможем разобраться
            в вариантах, рассчитать стоимость и сделать взвешенный выбор.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/select"
              className="bg-navy text-sand px-7 py-4 text-sm font-bold hover:bg-navy-light transition-colors"
            >
              Подобрать автомобиль
            </Link>
            <a href="https://t.me/autoved" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 border border-sand/20 text-sand px-7 py-4 text-sm font-bold hover:border-sand/50 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
              </svg>
              Написать в Telegram
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>      <main>
        <HeroSection />
        <StockSection />
        <AdvisorSection />
        <ImportCalcSection />
        <BudgetSection />
        <OwnershipSection />
        <CompareSection />
        <SellSection />
        <HowItWorksSection />
        <TrustSection />
        <DeliveredSection />
        <BlogSection />
        <FinalCTASection />
      </main>    </>
  )
}
