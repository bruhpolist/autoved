"use client";

import { useState } from 'react'
import Link from 'next/link';
import { useParams } from 'next/navigation'
import { stockCars, calculateOwnership } from '@/lib/cars'

export default function CarDetailPage() {
  const { id } = useParams<{ id: string }>()
  const car = stockCars.find(c => c.id === id) ?? stockCars[0]
  const similar = stockCars.filter(c => c.id !== car.id).slice(0, 3)

  const baseImgUrl = car.image.split('?')[0]
  const images = [
    `${baseImgUrl}?w=1200&h=750&fit=crop&auto=format`,
    `${baseImgUrl}?w=400&h=280&fit=crop&crop=left&auto=format`,
    `${baseImgUrl}?w=400&h=280&fit=crop&crop=right&auto=format`,
    `${baseImgUrl}?w=400&h=280&fit=crop&crop=top&auto=format`,
  ]
  const [activeImg, setActiveImg] = useState(0)
  const [fitQ, setFitQ] = useState<string | null>(null)
  const fitOptions = ['Семья', 'Город', 'Частые поездки за город', 'Работа']

  const own = calculateOwnership(car.price, car.fuel, 15000, 60)
  const ownItems = [
    { label: 'Топливо', value: own.fuel },
    { label: 'ТО', value: own.maintenance },
    { label: 'Страховка', value: own.insurance },
    { label: 'Ремонт', value: own.repairs },
    { label: 'Амортизация', value: own.depreciation },
  ]
  const maxOwn = Math.max(...ownItems.map(i => i.value))

  const fuelLabel = { gasoline: 'Бензин', diesel: 'Дизель', hybrid: 'Гибрид' }[car.fuel]

  return (
    <>      <main className="pt-16 bg-sand">
        {/* Breadcrumb */}
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-4">
          <div className="flex items-center gap-2 text-xs text-stone">
            <Link href="/cars" className="hover:text-navy transition-colors">Авто в наличии</Link>
            <span>/</span>
            <span className="text-ink">{car.make} {car.model} {car.year}</span>
          </div>
        </div>

        {/* Gallery + Info */}
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 pb-16">
          <div className="grid lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] gap-10 xl:gap-16">
            {/* Gallery */}
            <div>
              <div className="aspect-[16/10] overflow-hidden bg-mist mb-3">
                <img
                  src={images[activeImg]}
                  alt={`${car.make} ${car.model}`}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`aspect-[16/10] overflow-hidden bg-mist border-2 transition-colors ${
                      activeImg === i ? 'border-navy' : 'border-transparent hover:border-slate'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
              <p className="text-xs text-stone mt-3">Фотографии — {images.length} из {images.length}. Полный фотоотчёт — по запросу.</p>
            </div>

            {/* Info */}
            <div>
              <div className="mb-2">
                <span className="inline-block text-xs font-semibold bg-navy/8 text-navy px-2.5 py-1 mb-3">
                  {car.trustBadge}
                </span>
              </div>
              <h1 className="text-3xl font-extrabold text-ink tracking-tight mb-1">
                {car.make} {car.model}
              </h1>
              <p className="text-stone mb-4">{car.year} · {car.mileage.toLocaleString('ru-RU')} км · {car.country}</p>
              <div className="text-4xl font-extrabold text-navy mb-6">
                ${car.price.toLocaleString('ru-RU')}
              </div>

              <div className="divide-y divide-slate border-t border-slate mb-6">
                {[
                  { label: 'Двигатель', value: car.engine },
                  { label: 'Топливо', value: fuelLabel },
                  { label: 'КПП', value: car.transmission ?? 'Автомат' },
                  { label: 'Привод', value: car.drivetrain ?? 'Передний' },
                  { label: 'Цвет', value: car.color ?? '—' },
                  { label: 'Владельцев', value: String(car.owners ?? 1) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center py-3">
                    <span className="text-xs font-semibold text-stone uppercase tracking-wide">{label}</span>
                    <span className="text-sm font-semibold text-ink">{value}</span>
                  </div>
                ))}
              </div>

              {car.inspection && (
                <div className="flex items-start gap-2.5 border border-slate bg-snow p-3.5 mb-6">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 mt-0.5 text-navy">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <span className="text-sm text-stone">{car.inspection}</span>
                </div>
              )}

              {car.highlights && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {car.highlights.map(h => (
                    <span key={h} className="text-xs font-medium bg-snow border border-slate text-ink px-2.5 py-1">
                      {h}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3">
                <a
                  href="https://t.me/autoved"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-navy text-sand px-5 py-3.5 text-sm font-bold hover:bg-navy-dark transition-colors"
                >
                  Записаться на просмотр
                </a>
                <a
                  href="tel:+375291234567"
                  className="block text-center border border-slate text-ink px-5 py-3.5 text-sm font-bold hover:border-ink hover:bg-mist transition-colors"
                >
                  Позвонить: +375 29 123-45-67
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="bg-snow py-16">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="grid lg:grid-cols-[2fr_1fr] gap-12">
              <div>
                <h2 className="text-2xl font-extrabold text-ink mb-4">Об этом автомобиле</h2>
                <p className="text-stone leading-relaxed mb-6">{car.description}</p>
                <div className="border-t border-slate pt-6">
                  <h3 className="text-sm font-bold text-ink mb-4 uppercase tracking-wide">Что важно знать об этой модели</h3>
                  <ul className="space-y-3">
                    {[
                      `${car.make} ${car.model} ${car.year} — одна из наиболее ликвидных моделей на рынке.`,
                      'Рекомендуем проверить состояние тормозов и подвески при осмотре.',
                      'Стоимость ТО умеренная, запчасти доступны в Беларуси.',
                      `При ${car.mileage.toLocaleString('ru-RU')} км пробега — в пределах нормы для этого возраста.`,
                    ].map(p => (
                      <li key={p} className="flex gap-3 text-sm text-stone">
                        <span className="text-navy mt-0.5 flex-shrink-0">—</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Fit assessment */}
              <div className="bg-mist p-6">
                <h3 className="font-bold text-ink mb-4">Подходит ли вам этот автомобиль?</h3>
                <p className="text-sm text-stone mb-4">Выберите, как вы планируете использовать автомобиль:</p>
                <div className="flex flex-wrap gap-2 mb-5">
                  {fitOptions.map(o => (
                    <button
                      key={o}
                      onClick={() => setFitQ(o)}
                      className={`text-xs font-semibold px-3 py-2 border transition-colors ${
                        fitQ === o ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                      }`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
                {fitQ && (
                  <div className="bg-snow border border-slate p-4 text-sm text-stone leading-relaxed">
                    {fitQ === 'Семья' && `${car.make} ${car.model} — хороший выбор для семьи. Просторный салон, надёжная безопасность, умеренная стоимость содержания.`}
                    {fitQ === 'Город' && `Для города ${car.make} ${car.model} — комфортный вариант. Манёвренный, с хорошей обзорностью и экономичным двигателем.`}
                    {fitQ === 'Частые поездки за город' && `${car.make} ${car.model} хорошо подходит для трассы: комфортная подвеска, экономичный расход на шоссе${car.drivetrain ? ', полный привод' : ''}.`}
                    {fitQ === 'Работа' && `Надёжный и представительный вариант для деловых поездок. ${car.make} ${car.model} отличается хорошей ликвидностью.`}
                  </div>
                )}
                {!fitQ && (
                  <p className="text-xs text-stone">Выберите сценарий использования, чтобы получить оценку.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Ownership cost */}
        <div className="bg-sand py-16">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <h2 className="text-2xl font-extrabold text-ink mb-2">Стоимость владения</h2>
            <p className="text-stone mb-8 text-sm">Ориентировочные расходы при 15 000 км в год, 60% городских поездок</p>
            <div className="grid md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                {ownItems.map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-stone">{item.label}</span>
                      <span className="font-semibold text-ink">{item.value} BYN/мес</span>
                    </div>
                    <div className="h-1.5 bg-mist overflow-hidden">
                      <div
                        className="h-full bg-navy transition-all duration-500"
                        style={{ width: `${maxOwn > 0 ? (item.value / maxOwn) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-snow border border-slate p-6">
                <p className="text-xs text-stone uppercase tracking-wide mb-2">Итого в месяц</p>
                <p className="text-4xl font-extrabold text-navy mb-1">{own.total} BYN</p>
                <p className="text-xs text-stone">ориентировочная стоимость владения</p>
              </div>
            </div>
          </div>
        </div>

        {/* Similar cars */}
        <div className="bg-snow py-16">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <h2 className="text-2xl font-extrabold text-ink mb-8">Похожие автомобили</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {similar.map(s => (
                <Link
                  key={s.id}
                  href={`/cars/${s.id}`}
                  className="group block bg-sand border border-slate hover:border-navy/30 transition-colors"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-mist">
                    <img src={s.image} alt={`${s.make} ${s.model}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-ink text-sm">{s.make} {s.model}</p>
                        <p className="text-xs text-stone">{s.year} · {s.mileage.toLocaleString('ru-RU')} км</p>
                      </div>
                      <span className="font-extrabold text-navy text-sm">${s.price.toLocaleString('ru-RU')}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>    </>
  )
}
