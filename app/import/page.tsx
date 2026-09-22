"use client";

import { useState } from 'react'
import Link from 'next/link'
import { calculateImport, deliveredCars } from '@/lib/cars'

const faqs = [
  {
    q: 'Сколько времени занимает пригон из Европы?',
    a: 'Как правило, от 3 до 6 недель с момента подписания договора: 1–2 недели на поиск и согласование, 1–2 недели на покупку и логистику, 1 неделя на таможню и оформление.',
  },
  {
    q: 'Как происходит оплата и есть ли риски?',
    a: 'Вы переводите средства на счёт — мы покупаем автомобиль. Договор фиксирует итоговую стоимость. Если автомобиль не соответствует описанию, мы обязаны вернуть деньги.',
  },
  {
    q: 'Проверяется ли автомобиль перед покупкой?',
    a: 'Да. Мы запрашиваем отчёт по VIN, проверяем аукционную историю и при необходимости организуем осмотр на месте у сертифицированного эксперта.',
  },
  {
    q: 'Можно ли привезти конкретную модель, которую я нашёл?',
    a: 'Да. Если вы нашли объявление на немецком, польском или другом европейском сайте — пришлите ссылку, мы проверим и организуем сделку.',
  },
  {
    q: 'Как рассчитываются таможенные платежи?',
    a: 'Таможенные платежи в Беларуси зависят от года выпуска, объёма двигателя и стоимости автомобиля. Наш калькулятор даёт ориентировочную оценку. Точный расчёт предоставляет специалист.',
  },
]

const reasons = [
  {
    title: 'Широкий выбор',
    desc: 'На европейских аукционах — тысячи лотов ежедневно. Можно искать конкретный цвет, комплектацию, год и пробег, а не ограничиваться тем, что есть в Беларуси.',
  },
  {
    title: 'Проверяемая история',
    desc: 'Большинство европейских автомобилей имеют подробную сервисную историю. Данные о пробеге можно сверить по базам ADAC и аналогичных организаций.',
  },
  {
    title: 'Прозрачная структура расходов',
    desc: 'До покупки показываем ориентировочную разбивку: стоимость авто, доставка, таможня и услуги. Финальные цифры уточняются по конкретному автомобилю.',
  },
  {
    title: 'Сравниваем варианты',
    desc: 'Рассматриваем Европу, Россию и местный рынок. Финальное решение — ваше: мы объясняем плюсы и минусы каждого источника для конкретного запроса.',
  },
]

export default function ImportPage() {
  const [source, setSource] = useState<'eu' | 'russia'>('eu')
  const [carValue, setCarValue] = useState(15000)
  const [year, setYear] = useState(2021)
  const [engineCC, setEngineCC] = useState(1998)
  const [openFaq, setOpenFaq] = useState<number | null>(null)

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
    <>      <main className="pt-16 bg-sand">
        {/* Hero */}
        <section className="bg-pitch overflow-hidden">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="grid lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_520px] gap-10 xl:gap-0 min-h-[520px] items-center py-20 lg:py-0">
              <div className="lg:py-28">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/40 mb-5">
                  Пригон автомобиля
                </span>
                <h1 className="text-4xl md:text-5xl xl:text-6xl font-extrabold text-sand tracking-tight leading-[1.05] mb-6">
                  Привезём автомобиль<br />
                  из Европы или России<br />
                  <span className="text-navy-light">под ключ.</span>
                </h1>
                <p className="text-[1.0625rem] text-sand/60 leading-relaxed mb-8 max-w-xl">
                  Находим, проверяем, покупаем, доставляем и оформляем.
                  До покупки показываем ориентировочную структуру расходов —
                  финальная стоимость уточняется по конкретному автомобилю.
                </p>
                <div className="flex flex-wrap gap-4">
                  <a
                    href="#calc"
                    className="bg-navy text-sand px-6 py-3.5 text-sm font-bold hover:bg-navy-light transition-colors"
                  >
                    Рассчитать стоимость
                  </a>
                  <a
                    href="https://t.me/autoved"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-sand/20 text-sand px-6 py-3.5 text-sm font-bold hover:border-sand/50 transition-colors"
                  >
                    Написать в Telegram
                  </a>
                </div>
              </div>

              <div className="relative lg:self-stretch hidden lg:block">
                <div className="absolute top-0 bottom-0 left-6 right-[-32px] xl:right-[-64px] overflow-hidden">
                  <img
                    src="https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=800&h=700&fit=crop&auto=format"
                    alt="Автомобиль на транспортировке"
                    className="w-full h-full object-cover opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-pitch via-pitch/20 to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why import */}
        <section className="bg-snow py-20 md:py-24">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="grid lg:grid-cols-[340px_1fr] gap-14 xl:gap-24">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Почему пригон</span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight mb-5">
                  Зачем везти<br />из-за рубежа?
                </h2>
                <p className="text-stone leading-relaxed text-sm">
                  Пригон имеет смысл в определённых случаях. Рассказываем честно — что это даёт и что нужно учесть.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-x-10">
                {reasons.map((r, i) => (
                  <div key={r.title} className="flex gap-5 py-7 border-b border-slate last:border-b-0 md:[&:nth-last-child(-n+2)]:border-b-0">
                    <span className="text-xs font-bold text-navy/25 tabular-nums mt-0.5 w-5 flex-shrink-0">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="font-bold text-ink mb-2 leading-snug text-sm">{r.title}</h3>
                      <p className="text-xs text-stone leading-relaxed">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Calculator */}
        <section id="calc" className="bg-sand py-20 md:py-24">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="mb-10">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Калькулятор</span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight leading-tight">
                Сколько стоит привезти?
              </h2>
            </div>
            <div className="grid lg:grid-cols-2 gap-12">
              <div>
                <div className="flex border border-slate mb-8 w-fit">
                  {(['eu', 'russia'] as const).map(s => (
                    <button
                      key={s}
                      onClick={() => setSource(s)}
                      className={`px-5 py-2.5 text-sm font-semibold transition-colors ${source === s ? 'bg-navy text-sand' : 'text-ink hover:bg-mist'}`}
                    >
                      {s === 'eu' ? 'Из Европы' : 'Из России'}
                    </button>
                  ))}
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">
                      Стоимость авто, $
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range" min={3000} max={80000} step={500}
                        value={carValue}
                        onChange={e => setCarValue(Number(e.target.value))}
                        className="flex-1 accent-navy"
                      />
                      <span className="w-24 text-right font-bold text-ink">${carValue.toLocaleString('ru-RU')}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Год выпуска</label>
                      <select
                        value={year}
                        onChange={e => setYear(Number(e.target.value))}
                        className="w-full border border-slate bg-sand text-ink px-3 py-2.5 text-sm font-medium focus:border-navy"
                      >
                        {[2018, 2019, 2020, 2021, 2022, 2023, 2024].map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Объём двигателя</label>
                      <select
                        value={engineCC}
                        onChange={e => setEngineCC(Number(e.target.value))}
                        className="w-full border border-slate bg-sand text-ink px-3 py-2.5 text-sm font-medium focus:border-navy"
                      >
                        {[998, 1197, 1390, 1498, 1598, 1984, 2000, 2497, 2967].map(cc => (
                          <option key={cc} value={cc}>{cc} cc ({(cc / 1000).toFixed(1)}л)</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {source === 'eu' && (
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Страна покупки</label>
                      <select className="w-full border border-slate bg-sand text-ink px-3 py-2.5 text-sm font-medium">
                        {['Германия', 'Польша', 'Нидерланды', 'Бельгия', 'Франция', 'Австрия'].map(c => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-snow border border-slate p-6 md:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-stone mb-6">
                  Ориентировочный расчёт · {source === 'eu' ? 'Европа' : 'Россия'}
                </p>
                <div className="space-y-3 mb-6">
                  {rows.map(row => (
                    <div key={row.label} className="flex justify-between">
                      <span className="text-sm text-stone">{row.label}</span>
                      <span className="text-sm font-semibold text-ink">${row.value.toLocaleString('ru-RU')}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate pt-4 flex justify-between items-center mb-6">
                  <span className="font-bold text-ink">Итого под ключ</span>
                  <span className="text-2xl font-extrabold text-navy">${result.total.toLocaleString('ru-RU')}</span>
                </div>
                <p className="text-xs text-stone mb-6 leading-relaxed">
                  Расчёт ориентировочный. Точные цифры зависят от конкретного автомобиля и таможенных условий на дату покупки.
                </p>
                <a
                  href="https://t.me/autoved"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-navy text-sand px-5 py-3.5 text-sm font-bold hover:bg-navy-dark transition-colors"
                >
                  Получить точный расчёт
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Process steps — horizontal timeline */}
        <section className="bg-mist py-20 md:py-24">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="mb-12">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Процесс</span>
              <h2 className="text-3xl font-extrabold text-ink tracking-tight">Как всё устроено</h2>
            </div>

            <div className="overflow-x-auto -mx-5 md:-mx-8 pb-2">
              <div className="flex px-5 md:px-8" style={{ minWidth: 'max-content' }}>
                {[
                  { n: '01', t: 'Заявка', d: 'Рассказываете, что нужно. Называете бюджет «под ключ».' },
                  { n: '02', t: 'Поиск', d: 'Ищем по аукционам, дилерам и частным продавцам.' },
                  { n: '03', t: 'Проверка', d: 'VIN, история, осмотр у эксперта при необходимости.' },
                  { n: '04', t: 'Согласование', d: 'Показываем варианты. Вы принимаете решение.' },
                  { n: '05', t: 'Покупка', d: 'После подтверждения — оформляем и оплачиваем.' },
                  { n: '06', t: 'Доставка', d: 'Организуем логистику. Отслеживаем вместе с вами.' },
                  { n: '07', t: 'Оформление', d: 'Таможня и все документы — на нашей стороне.' },
                  { n: '08', t: 'Передача', d: 'Передаём автомобиль с полным пакетом документов.' },
                ].map((step, i, arr) => (
                  <div key={step.n} className="flex items-start">
                    <div className="w-36 lg:w-40">
                      <div className="text-[11px] font-bold text-navy uppercase tracking-widest mb-2">{step.n}</div>
                      <div className="w-full h-px bg-navy/20 mb-4" />
                      <h3 className="text-sm font-bold text-ink mb-2">{step.t}</h3>
                      <p className="text-xs text-stone leading-relaxed pr-4">{step.d}</p>
                    </div>
                    {i < arr.length - 1 && (
                      <div className="flex-shrink-0 flex items-start px-3 mt-2.5">
                        <svg width="24" height="10" viewBox="0 0 24 10" fill="none">
                          <path d="M0 5h18M14 1l4 4-4 4" stroke="#DDD9CF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Delivered examples */}
        <section className="bg-sand py-20 md:py-24">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="mb-10">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Примеры</span>
              <h2 className="text-3xl font-extrabold text-ink tracking-tight">Недавно доставленные</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {deliveredCars.map(car => (
                <div key={car.id} className="bg-snow border border-slate">
                  <div className="aspect-[16/10] overflow-hidden bg-mist">
                    <img src={car.image} alt={`${car.make} ${car.model}`} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5">
                    <div className="flex justify-between mb-1">
                      <h3 className="font-bold text-ink text-sm">{car.make} {car.model} {car.year}</h3>
                      <span className="font-extrabold text-navy text-sm">${car.price.toLocaleString('ru-RU')}</span>
                    </div>
                    <p className="text-xs text-stone mb-3">{car.country} · {car.deliveryDays} дней</p>
                    <p className="text-xs text-stone leading-relaxed">{car.story}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-snow py-20 md:py-24">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="max-w-2xl">
              <div className="mb-10">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">FAQ</span>
                <h2 className="text-3xl font-extrabold text-ink tracking-tight">Частые вопросы</h2>
              </div>
              <div className="divide-y divide-slate border-y border-slate">
                {faqs.map((faq, i) => (
                  <div key={i}>
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full text-left py-5 flex justify-between items-center gap-4"
                    >
                      <span className="font-semibold text-ink text-sm">{faq.q}</span>
                      <span className={`text-navy flex-shrink-0 text-lg transition-transform duration-200 ${openFaq === i ? 'rotate-45' : ''}`}>+</span>
                    </button>
                    {openFaq === i && (
                      <div className="pb-5 text-sm text-stone leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-navy py-16 md:py-20">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-extrabold text-sand mb-4">Готовы привезти автомобиль?</h2>
            <p className="text-sand/60 mb-8 max-w-lg mx-auto">
              Напишите нам — обсудим ваш запрос, назовём точную стоимость и начнём поиск.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <a
                href="https://t.me/autoved"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-sand text-navy px-6 py-3.5 text-sm font-bold hover:bg-mist transition-colors"
              >
                Написать в Telegram
              </a>
              <Link
                href="/select"
                className="border border-sand/20 text-sand px-6 py-3.5 text-sm font-bold hover:border-sand/50 transition-colors"
              >
                Подобрать автомобиль
              </Link>
            </div>
          </div>
        </section>
      </main>    </>
  )
}
