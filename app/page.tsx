"use client";

import React, { useState } from 'react'
import Link from 'next/link'
import {
  stockCars,
  deliveredCars,
  blogPosts,
  calculateImport,
  calculateOwnership,
  budgetCarsData,
} from '@/lib/cars'

// ── Hero + Search (combined) ──────────────────────────────────────────────────

function HeroSection() {
  const [query, setQuery] = useState('')
  const chips = [
    'Кроссовер для семьи до $30 000',
    'Дизель с полным приводом',
    'Экономичный для города',
    'Что-нибудь практичное',
  ]

  return (
    <section className="bg-sand overflow-hidden relative">
      {/* Image: absolutely positioned, fills the right portion of the section, bleeds to viewport edge */}
      <div className="hidden lg:block absolute top-0 bottom-0 right-0 overflow-hidden" style={{ left: '48%' }}>
        <img
          src="https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1100&h=900&fit=crop&auto=format&q=80"
          alt="Автомобиль"
          className="w-full h-full object-cover object-center"
        />
      </div>

      <div className="max-w-[1320px] mx-auto px-5 md:px-8 relative z-10">
        <div className="lg:max-w-[56%] xl:max-w-[54%]">
          {/* Mobile image */}
          <div className="lg:hidden aspect-[16/10] overflow-hidden bg-mist -mx-5 mb-8 mt-20">
            <img
              src="https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900&h=560&fit=crop&auto=format"
              alt="Автомобиль"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Content */}
          <div className="pb-16 lg:pb-24 pt-8 lg:pt-36 xl:pt-40">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-7">
              Минск, Беларусь · Авто в наличии и под заказ
            </span>
            <h1 className="text-[clamp(2.6rem,4.8vw,4.25rem)] font-extrabold text-ink leading-[1.05] tracking-tight mb-6">
              Автомобиль,<br />
              который подходит<br />
              <span className="text-navy">именно вам.</span>
            </h1>
            <p className="text-[1.0625rem] text-stone leading-relaxed max-w-lg mb-8">
              Авто в наличии, подбор и пригон из Европы и России.
              Помогаем выбрать, рассчитать стоимость и проверить автомобиль
              до покупки.
            </p>

            <div className="flex flex-wrap gap-3 mb-10">
              <Link
                href="/select"
                className="bg-navy text-sand px-6 py-3.5 text-sm font-semibold hover:bg-navy-dark transition-colors duration-150"
              >
                Подобрать автомобиль
              </Link>
              <Link
                href="/cars"
                className="border border-slate text-ink px-6 py-3.5 text-sm font-semibold hover:border-ink hover:bg-mist transition-colors duration-150"
              >
                Смотреть авто в наличии
              </Link>
            </div>

            {/* Three paths — lightweight, editorial */}
            <div className="flex divide-x divide-slate border-y border-slate mb-8 py-1">
              {[
                { path: '/cars', label: 'Купить из наличия', sub: 'Авто уже здесь' },
                { path: '/import', label: 'Привезти под заказ', sub: 'Европа и Россия' },
                { path: '/sell', label: 'Продать свой', sub: 'Оценка онлайн' },
              ].map(({ path, label, sub }) => (
                <Link
                  key={label}
                  href={path}
                  className="group flex-1 py-3 px-4 hover:bg-mist transition-colors duration-150 text-left"
                >
                  <div className="text-[10px] font-medium text-stone/60 mb-0.5 uppercase tracking-wide">{sub}</div>
                  <div className="text-xs font-semibold text-ink group-hover:text-navy transition-colors leading-tight">
                    {label} <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* NLP Search — flows naturally in the content column */}
            <div>
              <p className="text-xs font-semibold text-stone mb-1">Какой автомобиль вы ищете?</p>
              <p className="text-xs text-stone/60 mb-3">Можно написать своими словами — необязательно знать точную модель.</p>
              <div className="relative mb-3">
                <textarea
                  rows={2}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) e.preventDefault() }}
                  placeholder="Кроссовер для семьи до $30 000, желательно полный привод..."
                  className="w-full bg-snow border border-slate text-ink placeholder:text-stone/40 px-4 py-3.5 pr-12 text-sm leading-relaxed focus:border-navy/40 transition-colors duration-150 resize-none"
                />
                <Link
                  href="/select"
                  className="absolute right-3 bottom-3 bg-navy text-sand p-1.5 hover:bg-navy-dark transition-colors"
                  aria-label="Подобрать"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {chips.map(c => (
                  <button
                    key={c}
                    onClick={() => setQuery(c)}
                    className={`text-xs font-medium px-3 py-1.5 border transition-all duration-150 ${
                      query === c
                        ? 'border-navy/40 text-navy bg-navy/5'
                        : 'border-slate text-stone hover:border-ink hover:text-ink'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Stock ─────────────────────────────────────────────────────────────────────

function StockSection() {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <section id="stock" className="bg-snow py-20 md:py-28">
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

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {stockCars.slice(0, 6).map(car => (
            <Link
              key={car.id}
              href={`/cars/${car.id}`}
              className="group block bg-sand hover:bg-mist transition-colors duration-200"
              onMouseEnter={() => setHovered(car.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <div className="aspect-[16/10] overflow-hidden bg-mist">
                <img
                  src={car.image}
                  alt={`${car.make} ${car.model}`}
                  className={`w-full h-full object-cover transition-transform duration-500 ${hovered === car.id ? 'scale-105' : 'scale-100'}`}
                />
              </div>
              <div className="px-4 pt-4 pb-5">
                <div className="flex gap-2 mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-navy/70 bg-navy/8 px-2 py-0.5">
                    {car.trustBadge}
                  </span>
                </div>
                <div className="flex justify-between items-baseline gap-2 mb-1">
                  <h3 className="text-base font-bold text-ink leading-snug">
                    {car.make} {car.model}
                  </h3>
                  <span className="text-lg font-extrabold text-navy whitespace-nowrap flex-shrink-0">
                    ${car.price.toLocaleString('ru-RU')}
                  </span>
                </div>
                <p className="text-sm text-stone mb-3">
                  {car.year} · {car.mileage.toLocaleString('ru-RU')} км · {car.engine}
                  {car.drivetrain ? ` · ${car.drivetrain}` : ''}
                </p>
                <span className="text-xs font-semibold text-navy/70 group-hover:text-navy transition-colors">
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
    },
    {
      make: 'VW Tiguan', year: 2020, price: 26900,
      matchLabel: 'Сбалансированный выбор',
      image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=400&h=280&fit=crop&auto=format',
      why: 'Просторный салон, хорошая пассивная безопасность, умеренное обслуживание. Высокая ликвидность при перепродаже.',
    },
    {
      make: 'Hyundai Tucson', year: 2021, price: 24500,
      matchLabel: 'Более доступный вариант',
      image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=400&h=280&fit=crop&auto=format',
      why: 'Немного выгоднее по цене. Современный дизайн, богатая базовая комплектация.',
    },
  ]

  return (
    <section className="bg-mist py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-12 xl:gap-20 items-start">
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

            <div className="space-y-5 mb-8">
              <div>
                <p className="text-xs font-semibold text-stone uppercase tracking-wide mb-2">Бюджет</p>
                <div className="flex flex-wrap gap-2">
                  {['До $20 000', '$20 000 – $30 000', '$30 000 – $45 000', 'Свыше $45 000'].map(b => (
                    <button
                      key={b}
                      onClick={() => setBudget(b)}
                      className={`text-xs font-semibold px-3 py-2 border transition-colors duration-150 ${
                        budget === b ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone uppercase tracking-wide mb-2">Для чего?</p>
                <div className="flex flex-wrap gap-2">
                  {['Семья', 'Город', 'Работа', 'Загородные поездки'].map(p => (
                    <button
                      key={p}
                      onClick={() => setPurpose(p)}
                      className={`text-xs font-semibold px-3 py-2 border transition-colors duration-150 ${
                        purpose === p ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone uppercase tracking-wide mb-2">Что важнее?</p>
                <div className="flex flex-wrap gap-2">
                  {['Надёжность', 'Комфорт', 'Динамика', 'Экономичность', 'Практичность'].map(p => (
                    <button
                      key={p}
                      onClick={() => setPriority(p)}
                      className={`text-xs font-semibold px-3 py-2 border transition-colors duration-150 ${
                        priority === p ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Link
              href="/select"
              className="inline-block bg-navy text-sand px-6 py-3.5 text-sm font-semibold hover:bg-navy-dark transition-colors"
            >
              Подобрать за 2 минуты
            </Link>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone mb-5">
              Под ваш сценарий — {purpose.toLowerCase()}, {budget}
            </p>
            <div className="space-y-4">
              {results.map((r) => (
                <div key={r.make} className="bg-snow flex gap-4 p-4 group hover:bg-sand transition-colors">
                  <div className="w-28 h-20 flex-shrink-0 overflow-hidden bg-mist">
                    <img src={r.image} alt={r.make} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <div className="font-bold text-ink text-sm">{r.make} · {r.year}</div>
                      <div className="text-sm font-extrabold text-navy flex-shrink-0">${r.price.toLocaleString('ru-RU')}</div>
                    </div>
                    <p className="text-xs text-stone leading-relaxed">{r.why}</p>
                    <div className="mt-2">
                      <span className="text-[10px] font-semibold text-navy/60">
                        {r.matchLabel}
                      </span>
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
    <section className="bg-snow py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-2 gap-12 xl:gap-20 items-start">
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

            <div className="flex border border-slate mb-8 w-fit">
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

            <div className="space-y-5">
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
                <div>
                  <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Год выпуска</label>
                  <select
                    value={year}
                    onChange={e => setYear(Number(e.target.value))}
                    className="w-full border border-slate bg-snow text-ink px-3 py-2.5 text-sm font-medium focus:border-navy transition-colors"
                  >
                    {[2020, 2021, 2022, 2023, 2024].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Объём двигателя</label>
                  <select
                    value={engineCC}
                    onChange={e => setEngineCC(Number(e.target.value))}
                    className="w-full border border-slate bg-snow text-ink px-3 py-2.5 text-sm font-medium focus:border-navy transition-colors"
                  >
                    {[998, 1197, 1390, 1498, 1598, 1984, 2000, 2497, 2967].map(cc => (
                      <option key={cc} value={cc}>{cc < 1000 ? `${cc} cc (1.0)` : `${cc} cc (${(cc / 1000).toFixed(1)})`}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="bg-sand border border-slate p-6 md:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-2">
                Ориентировочно · {source === 'eu' ? 'Европа' : 'Россия'}
              </p>
              <div className="text-4xl font-extrabold text-navy mb-1">${result.total.toLocaleString('ru-RU')}</div>
              <p className="text-sm text-stone mb-7">ориентировочная стоимость под ключ</p>

              <div className="space-y-3 mb-6 border-t border-slate pt-6">
                {rows.map(row => (
                  <div key={row.label} className="flex justify-between items-center">
                    <span className="text-sm text-stone">{row.label}</span>
                    <span className="text-sm font-semibold text-ink">${row.value.toLocaleString('ru-RU')}</span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-stone mb-6 leading-relaxed">
                Расчёт ориентировочный. Таможенные ставки зависят от характеристик конкретного автомобиля.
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
    </section>
  )
}

// ── Budget Section ─────────────────────────────────────────────────────────────

function BudgetSection() {
  const budgets = [15000, 20000, 25000, 30000, 40000]
  const [selected, setSelected] = useState(25000)
  const cars = budgetCarsData[selected] ?? []

  return (
    <section id="budget" className="bg-sand py-20 md:py-28">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8">
        <div className="mb-10">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Пригон под бюджет</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-4">
            Что можно привезти<br />за ваш бюджет?
          </h2>
          <p className="text-stone leading-relaxed max-w-2xl mb-8">
            Укажите итоговую сумму «под ключ» в Беларуси.
            Покажем реалистичные варианты с ориентировочной разбивкой расходов.
          </p>
          <div className="flex flex-wrap gap-2">
            {budgets.map(b => (
              <button
                key={b}
                onClick={() => setSelected(b)}
                className={`px-5 py-2.5 text-sm font-bold border transition-colors duration-150 ${
                  selected === b ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                }`}
              >
                ${b.toLocaleString('ru-RU')}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm font-medium text-stone mb-6">
          Бюджет <span className="text-ink font-bold">${selected.toLocaleString('ru-RU')} под ключ</span> — ориентировочные варианты:
        </p>

        <div className="grid md:grid-cols-3 gap-6">
          {cars.map(car => (
            <div key={`${car.make}-${car.model}`} className="bg-snow">
              <div className="aspect-[16/10] overflow-hidden bg-mist">
                <img src={car.image} alt={`${car.make} ${car.model}`} className="w-full h-full object-cover" />
              </div>
              <div className="p-5">
                <div className="font-bold text-ink mb-0.5">{car.make} {car.model} {car.year}</div>
                <div className="text-xs text-stone mb-4">{car.engine}</div>
                <div className="space-y-2 text-xs border-t border-slate pt-4">
                  <div className="flex justify-between">
                    <span className="text-stone">Покупка за рубежом</span>
                    <span className="font-semibold text-ink">${car.abroadPrice.toLocaleString('ru-RU')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone">Логистика</span>
                    <span className="font-semibold text-ink">${car.logistics.toLocaleString('ru-RU')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone">Налоги и сборы</span>
                    <span className="font-semibold text-ink">${car.taxes.toLocaleString('ru-RU')}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate pt-2">
                    <span className="font-bold text-ink">Итого</span>
                    <span className="font-extrabold text-navy">${car.totalPrice.toLocaleString('ru-RU')}</span>
                  </div>
                </div>
                <Link
                  href="/import"
                  className="mt-4 block text-center text-xs font-semibold text-navy px-4 py-2.5 border border-navy/25 hover:bg-navy hover:text-sand transition-colors"
                >
                  Найти такой автомобиль
                </Link>
              </div>
            </div>
          ))}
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
                <input type="range" min={5000} max={50000} step={1000} value={annualKm}
                  onChange={e => setAnnualKm(Number(e.target.value))} className="w-full accent-navy-light" />
                <div className="flex justify-between text-xs text-sand/30 mt-1">
                  <span>5 000</span><span>50 000 км</span>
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
                <Link href="/select"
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
    { name: 'BMW X3 xDrive20i', year: 2021, price: 35000, image: 'https://images.unsplash.com/photo-1601742039554-d828f6866215?w=400&h=280&fit=crop&auto=format' },
    { name: 'Volvo XC60 D4 AWD', year: 2020, price: 34500, image: 'https://images.unsplash.com/photo-1616788414898-0d7ec43cbe24?w=400&h=280&fit=crop&auto=format' },
    { name: 'VW Tiguan 2.0 TSI', year: 2021, price: 27000, image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=400&h=280&fit=crop&auto=format' },
  ],
  rows: [
    { label: 'Цена', values: ['$35 000', '$34 500', '$27 000'] },
    { label: 'Стоим. владения', values: ['~850 BYN/мес', '~780 BYN/мес', '~640 BYN/мес'] },
    { label: 'Комфорт', values: ['Высокий', 'Очень высокий', 'Хороший'] },
    { label: 'Практичность', values: ['Хорошая', 'Очень хорошая', 'Очень хорошая'] },
    { label: 'Обслуживание', values: ['Дорогое', 'Дорогое', 'Умеренное'] },
    { label: 'Ликвидность', values: ['Высокая', 'Средняя', 'Очень высокая'] },
    { label: 'Подходит для', values: ['Динамика и статус', 'Комфорт и безопасность', 'Практичность и экономия'] },
  ],
}

function CompareSection() {
  return (
    <section className="bg-snow py-20 md:py-28">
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

        <div className="overflow-x-auto -mx-5 md:mx-0">
          <div className="min-w-[640px] px-5 md:px-0">
            <div className="grid grid-cols-[160px_1fr_1fr_1fr] border border-slate">
              <div className="col-start-2 col-span-3 grid grid-cols-3 border-b border-slate">
                {compareData.cars.map(car => (
                  <div key={car.name} className="border-r border-slate last:border-r-0">
                    <div className="aspect-[16/10] overflow-hidden bg-mist">
                      <img src={car.image} alt={car.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4">
                      <div className="text-sm font-bold text-ink leading-tight">{car.name}</div>
                      <div className="text-xs text-stone">{car.year}</div>
                    </div>
                  </div>
                ))}
              </div>

              {compareData.rows.map((row, ri) => (
                <React.Fragment key={ri}>
                  <div className={`p-4 flex items-center border-r border-slate border-b border-b-slate ${ri % 2 === 0 ? 'bg-snow' : 'bg-sand/30'}`}>
                    <span className="text-xs font-semibold text-stone">{row.label}</span>
                  </div>
                  {row.values.map((val, ci) => (
                    <div key={ci} className={`p-4 text-sm border-r border-slate border-b border-b-slate last:border-r-0 flex items-center ${ri % 2 === 0 ? 'bg-snow' : 'bg-sand/30'}`}>
                      <span className={ri === 0 ? 'font-bold text-navy' : ri === 6 ? 'text-xs text-stone' : 'text-ink font-medium'}>
                        {val}
                      </span>
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <Link href="/select"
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

        <div className="overflow-x-auto -mx-5 md:-mx-8 pb-2">
          <div className="flex px-5 md:px-8" style={{ minWidth: 'max-content' }}>
            {steps.map((step, i) => (
              <div key={step.n} className="flex items-start">
                <div className="w-36 lg:w-40">
                  <div className="text-[11px] font-bold text-navy uppercase tracking-widest mb-2">{step.n}</div>
                  <div className="w-full h-px bg-navy/20 mb-4" />
                  <h3 className="text-sm font-bold text-ink mb-2">{step.title}</h3>
                  <p className="text-xs text-stone leading-relaxed pr-4">{step.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="flex-shrink-0 flex items-start pt-0 px-3 mt-2.5">
                    <svg width="24" height="10" viewBox="0 0 24 10" fill="none">
                      <path d="M0 5h18M14 1l4 4-4 4" stroke="#DDD9CF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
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
              <div className="aspect-[16/10] overflow-hidden bg-mist mb-4">
                <img src={car.image} alt={`${car.make} ${car.model}`} className="w-full h-full object-cover" />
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
              <div className="aspect-[16/10] overflow-hidden bg-mist mb-4">
                <img src={post.image} alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
