"use client";

import { useState } from 'react'

type Step = 0 | 1 | 2 | 3 | 4

const conditions = [
  { value: 'excellent', label: 'Отличное', desc: 'Нет дефектов, полностью готов к продаже' },
  { value: 'good', label: 'Хорошее', desc: 'Мелкие царапины или потёртости, всё исправно' },
  { value: 'fair', label: 'Среднее', desc: 'Требует косметического ремонта или ТО' },
  { value: 'poor', label: 'Удовлетворительное', desc: 'Есть механические или кузовные проблемы' },
]

const stepHelp: {
  heading: string
  body?: string
  note: string
  checklist?: string[]
}[] = [
  {
    heading: 'Как это работает',
    body: 'Марка, модель и год выпуска помогают найти сопоставимые предложения на рынке и сформировать предварительный ориентир по цене.',
    note: 'Предварительная оценка — без обязательств.',
  },
  {
    heading: 'Что влияет на стоимость',
    body: 'Пробег и тип двигателя — главные факторы оценки. При прочих равных дизель при большом пробеге ценится выше. Автоматическая КПП, как правило, дороже механики.',
    note: 'VIN помогает уточнить реальный пробег.',
  },
  {
    heading: 'Зачем нам это знать',
    body: 'Честная оценка состояния помогает точнее рассчитать предварительную цену. Итоговое предложение формируется после осмотра или детального фотоотчёта.',
    note: 'Завышенная самооценка не ускорит процесс.',
  },
  {
    heading: 'Что полезно сфотографировать',
    checklist: [
      'Перед, зад, оба боку',
      'Салон и приборная панель',
      'Дефекты кузова крупным планом',
      'Показания одометра',
      'Подкапотное пространство',
    ],
    note: 'Этот шаг можно пропустить — фото можно прислать в Telegram позже.',
  },
  {
    heading: 'Что происходит дальше',
    body: 'После отправки заявки специалист свяжется с вами по указанному номеру. Это не коммерческий звонок — только уточнение деталей по вашему автомобилю.',
    note: 'Предварительная оценка не обязывает вас к продаже.',
  },
]

export default function SellCarPage() {
  const [step, setStep] = useState<Step>(0)
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({
    make: '', model: '', year: '', mileage: '',
    engine: '', transmission: 'Автомат',
    condition: '', vin: '', phone: '', name: '',
  })

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }))

  const canNext = () => {
    if (step === 0) return form.make !== '' && form.model !== '' && form.year !== ''
    if (step === 1) return form.mileage !== '' && form.engine !== ''
    if (step === 2) return form.condition !== ''
    if (step === 3) return true
    if (step === 4) return form.phone !== ''
    return true
  }

  const next = () => { if (step < 4) setStep((step + 1) as Step) }
  const prev = () => { if (step > 0) setStep((step - 1) as Step) }

  const stepLabels = ['Автомобиль', 'Пробег и двигатель', 'Состояние', 'Фотографии', 'Контакты']
  const progress = (step / 4) * 100

  if (submitted) {
    return (
      <>        <main className="pt-16 bg-sand min-h-screen">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="py-20 md:py-28 grid lg:grid-cols-[1fr_380px] gap-16 items-start">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-6">
                  Заявка принята
                </span>
                <h1 className="text-4xl md:text-5xl font-extrabold text-ink tracking-tight leading-tight mb-5">
                  {form.name ? `${form.name}, ` : ''}заявка<br />
                  на {form.make} {form.model}<br />
                  <span className="text-navy">получена.</span>
                </h1>
                <p className="text-stone leading-relaxed mb-8 max-w-lg text-[1.0625rem]">
                  Свяжемся с вами по номеру {form.phone} —
                  изучим информацию и расскажем о возможных вариантах.
                  Оценка предварительная, без обязательств с вашей стороны.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 mb-12">
                  <a
                    href="https://t.me/autoved"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-navy text-sand px-6 py-3.5 text-sm font-bold hover:bg-navy-dark transition-colors flex items-center justify-center gap-2"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                    </svg>
                    Написать в Telegram
                  </a>
                  <a
                    href="tel:+375291234567"
                    className="border border-slate text-ink px-6 py-3.5 text-sm font-bold hover:bg-mist transition-colors text-center"
                  >
                    +375 29 123-45-67
                  </a>
                </div>
                <p className="text-xs text-stone leading-relaxed max-w-sm border-t border-slate pt-5">
                  Пока ждёте — можно прислать дополнительные фото в Telegram. Это поможет сделать более точную предварительную оценку.
                </p>
              </div>

              <div className="border border-slate">
                <div className="px-6 py-5 border-b border-slate">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-stone">Ваша заявка</p>
                </div>
                {[
                  { label: 'Автомобиль', value: `${form.make} ${form.model} ${form.year}` },
                  { label: 'Пробег', value: `${Number(form.mileage).toLocaleString('ru')} км` },
                  { label: 'Двигатель', value: form.engine || '—' },
                  { label: 'КПП', value: form.transmission },
                  { label: 'Состояние', value: conditions.find(c => c.value === form.condition)?.label ?? '—' },
                  { label: 'Контакт', value: form.phone },
                ].map(row => (
                  <div key={row.label} className="flex justify-between items-center px-6 py-4 border-b border-slate last:border-0">
                    <span className="text-xs font-semibold text-stone">{row.label}</span>
                    <span className="text-sm font-semibold text-ink text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>      </>
    )
  }

  const help = stepHelp[step]

  return (
    <>      <main className="pt-16 bg-sand min-h-screen">
        {/* Progress bar */}
        <div className="bg-snow border-b border-slate">
          <div className="h-0.5 bg-navy transition-all duration-500" style={{ width: `${progress}%` }} />
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="flex overflow-x-auto py-4 gap-0">
              {stepLabels.map((label, i) => (
                <div key={i} className={`flex items-center gap-2 flex-shrink-0 pr-6 mr-6 border-r border-slate last:border-r-0 last:mr-0 ${i > step ? 'opacity-30' : ''}`}>
                  <div className={`w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0 ${i < step ? 'bg-navy text-sand' : i === step ? 'bg-navy text-sand' : 'border border-slate text-stone'}`}>
                    {i < step ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap ${i === step ? 'text-ink' : 'text-stone'}`}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form — two-column desktop */}
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-10 lg:py-16">
          <div className="lg:grid lg:grid-cols-[1fr_280px] lg:gap-16 items-start">

            {/* Form content */}
            <div>
              {step === 0 && (
                <>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone mb-4">Продажа автомобиля</span>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">Ваш автомобиль</h1>
                  <p className="text-stone mb-8">Расскажите, что продаёте</p>
                  <div className="space-y-5 max-w-lg">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Марка</label>
                        <input
                          type="text"
                          value={form.make}
                          onChange={e => update('make', e.target.value)}
                          placeholder="Toyota"
                          className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Модель</label>
                        <input
                          type="text"
                          value={form.model}
                          onChange={e => update('model', e.target.value)}
                          placeholder="RAV4"
                          className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Год выпуска</label>
                      <select
                        value={form.year}
                        onChange={e => update('year', e.target.value)}
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium"
                      >
                        <option value="">Выберите год</option>
                        {Array.from({ length: 20 }, (_, i) => 2024 - i).map(y => (
                          <option key={y} value={String(y)}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {step === 1 && (
                <>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">Пробег и двигатель</h1>
                  <p className="text-stone mb-8">Характеристики вашего {form.make} {form.model}</p>
                  <div className="space-y-5 max-w-lg">
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Пробег, км</label>
                      <input
                        type="text"
                        value={form.mileage}
                        onChange={e => update('mileage', e.target.value.replace(/\D/g, ''))}
                        placeholder="87 000"
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Двигатель</label>
                      <input
                        type="text"
                        value={form.engine}
                        onChange={e => update('engine', e.target.value)}
                        placeholder="2.0 TSI 150 л.с."
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Коробка передач</label>
                      <div className="flex gap-2 flex-wrap">
                        {['Автомат', 'Механика', 'Робот', 'Вариатор'].map(t => (
                          <button
                            key={t}
                            onClick={() => update('transmission', t)}
                            className={`px-4 py-2.5 text-sm font-semibold border transition-colors ${
                              form.transmission === t ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">VIN (необязательно)</label>
                      <input
                        type="text"
                        value={form.vin}
                        onChange={e => update('vin', e.target.value.toUpperCase())}
                        placeholder="WBA3A51030F123456"
                        maxLength={17}
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium font-mono placeholder:text-stone/50 placeholder:font-sans"
                      />
                      <p className="text-xs text-stone mt-1.5">Помогает точнее оценить автомобиль</p>
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">Состояние</h1>
                  <p className="text-stone mb-8">Оцените общее состояние {form.make} {form.model}</p>
                  <div className="space-y-3 max-w-lg">
                    {conditions.map(c => (
                      <button
                        key={c.value}
                        onClick={() => update('condition', c.value)}
                        className={`w-full text-left p-4 border-2 transition-colors ${
                          form.condition === c.value ? 'border-navy bg-navy/5' : 'border-slate hover:border-ink bg-snow'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 border-2 flex-shrink-0 flex items-center justify-center ${form.condition === c.value ? 'border-navy' : 'border-slate'}`}>
                            {form.condition === c.value && <div className="w-2 h-2 bg-navy" />}
                          </div>
                          <div>
                            <div className="font-semibold text-ink text-sm">{c.label}</div>
                            <div className="text-xs text-stone">{c.desc}</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">Фотографии</h1>
                  <p className="text-stone mb-8">Фото помогают сделать точную предварительную оценку</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8 max-w-lg">
                    {['Перед', 'Зад', 'Левый бок', 'Правый бок', 'Салон', 'Приборная панель'].map(angle => (
                      <div
                        key={angle}
                        className="aspect-[4/3] border-2 border-dashed border-slate bg-mist flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-navy hover:bg-navy/5 transition-colors"
                      >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-stone">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <circle cx="12" cy="12" r="3" />
                          <path d="M9 5l1.5-2h3L15 5" />
                        </svg>
                        <span className="text-xs font-medium text-stone">{angle}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-snow border border-slate p-4 text-sm text-stone max-w-lg">
                    Если неудобно загружать сейчас — отправьте фото в Telegram после отправки заявки. Этот шаг необязателен.
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">Контакты</h1>
                  <p className="text-stone mb-8">Как с вами связаться?</p>
                  <div className="space-y-5 max-w-lg">
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Ваше имя</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={e => update('name', e.target.value)}
                        placeholder="Иван"
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone uppercase tracking-wide mb-2">Телефон <span className="text-navy">*</span></label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={e => update('phone', e.target.value)}
                        placeholder="+375 29 ..."
                        className="w-full border border-slate bg-snow text-ink px-4 py-3 text-sm font-medium placeholder:text-stone/50"
                      />
                    </div>
                    <p className="text-xs text-stone">
                      Ваши данные используются только для связи по этой заявке.
                    </p>
                  </div>
                </>
              )}

              {/* Navigation */}
              <div className="flex gap-3 mt-10">
                {step > 0 && (
                  <button
                    onClick={prev}
                    className="border border-slate text-ink px-6 py-3 text-sm font-semibold hover:bg-mist transition-colors"
                  >
                    ← Назад
                  </button>
                )}
                <button
                  onClick={() => {
                    if (step === 4 && canNext()) {
                      setSubmitted(true)
                    } else if (step === 3) {
                      next()
                    } else if (canNext()) {
                      next()
                    }
                  }}
                  disabled={!canNext() && step !== 3}
                  className={`px-8 py-3 text-sm font-bold transition-colors ${
                    canNext() || step === 3
                      ? 'bg-navy text-sand hover:bg-navy-dark'
                      : 'bg-mist text-stone cursor-not-allowed'
                  }`}
                >
                  {step === 3 ? 'Пропустить →' : step === 4 ? 'Отправить заявку' : 'Далее →'}
                </button>
              </div>
            </div>

            {/* Contextual right panel — desktop only */}
            <div className="hidden lg:block border-l border-slate pl-10 pt-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone mb-3">
                {help.heading}
              </p>
              {help.body && (
                <p className="text-sm text-stone leading-relaxed mb-5">{help.body}</p>
              )}
              {help.checklist && (
                <ul className="space-y-2.5 mb-5">
                  {help.checklist.map(item => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-stone">
                      <span className="text-navy/40 mt-0.5 flex-shrink-0">—</span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-stone/50 leading-relaxed">{help.note}</p>
            </div>
          </div>
        </div>
      </main>    </>
  )
}
