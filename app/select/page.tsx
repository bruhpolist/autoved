"use client";

import { useState } from 'react'
import Link from 'next/link'

type Step = 0 | 1 | 2 | 3 | 4 | 5

interface Answers {
  budget: string
  purpose: string[]
  mileage: string
  route: string
  priorities: string[]
  requirements: string[]
}

const recommendations = [
  {
    make: 'Toyota', model: 'RAV4 Hybrid', year: 2021,
    price: '$26 000 – $32 000',
    ownership: '~780 BYN/мес',
    matchLabel: 'Хороший вариант для семьи',
    image: 'https://images.unsplash.com/photo-1748214547306-360d11024747?w=500&h=350&fit=crop&auto=format',
    inStock: true,
    canImport: true,
    why: 'Гибридная система снижает расход в городе. Высокая надёжность, низкие расходы на ТО. Полный привод E-Four отлично подходит для любых условий.',
    tradeoffs: 'Интерьер скромнее немецких конкурентов. Сложнее найти хорошего специалиста по ремонту гибрида.',
  },
  {
    make: 'Volkswagen', model: 'Tiguan 2.0 TSI', year: 2020,
    price: '$22 000 – $28 000',
    ownership: '~640 BYN/мес',
    matchLabel: 'Сбалансированный вариант',
    image: 'https://images.unsplash.com/photo-1656199133291-8bd65cc1369f?w=500&h=350&fit=crop&auto=format',
    inStock: true,
    canImport: true,
    why: 'Один из наиболее сбалансированных кроссоверов в сегменте. Просторный, надёжный, доступный в обслуживании. Очень высокая ликвидность при перепродаже.',
    tradeoffs: 'Проблемы с DSG на некоторых экземплярах. Проверяйте историю ТО.',
  },
  {
    make: 'Skoda', model: 'Kodiaq 2.0 TDI', year: 2020,
    price: '$21 000 – $26 000',
    ownership: '~600 BYN/мес',
    matchLabel: 'Сильный вариант по практичности',
    image: 'https://images.unsplash.com/photo-1691111375360-81227c67d093?w=500&h=350&fit=crop&auto=format',
    inStock: false,
    canImport: true,
    why: 'Семиместный кузов при цене обычного кроссовера. Дизель экономичен на трассе. Большой багажник и складные сиденья.',
    tradeoffs: 'Менее динамичный характер. На рынке меньше экземпляров, чем Tiguan.',
  },
  {
    make: 'Hyundai', model: 'Tucson 2.0', year: 2021,
    price: '$20 000 – $25 000',
    ownership: '~580 BYN/мес',
    matchLabel: 'Более доступный вариант',
    image: 'https://images.unsplash.com/photo-1748214547184-d994bfe53322?w=500&h=350&fit=crop&auto=format',
    inStock: true,
    canImport: true,
    why: 'Новое поколение с современным дизайном. Богатая базовая комплектация. Хорошая гарантия поддержки.',
    tradeoffs: 'Новинка — пока меньше данных о долгосрочной надёжности.',
  },
]

const steps: { title: string; sub: string }[] = [
  { title: 'Бюджет', sub: 'Сколько вы планируете потратить?' },
  { title: 'Использование', sub: 'Для чего нужен автомобиль?' },
  { title: 'Пробег', sub: 'Сколько км планируете в год?' },
  { title: 'Маршруты', sub: 'Где вы ездите чаще всего?' },
  { title: 'Приоритеты', sub: 'Что для вас важнее?' },
  { title: 'Требования', sub: 'Обязательные пожелания' },
]

const stepContext: { heading: string; body: string; note: string; checklist?: never }[] = [
  {
    heading: 'Зачем мы это спрашиваем',
    body: 'Бюджет влияет не только на цену покупки. Мы учитываем стоимость владения, обслуживание и доступность подходящих вариантов в Беларуси и за рубежом.',
    note: 'Ответ можно изменить позже.',
  },
  {
    heading: 'Как это влияет на подбор',
    body: 'Для семьи важны объём салона и пассивная безопасность. Для города — экономичность и манёвренность. Для трассы — комфорт и расход при высокой скорости.',
    note: 'Можно выбрать несколько вариантов.',
  },
  {
    heading: 'Почему это важно',
    body: 'Годовой пробег напрямую влияет на расходы на топливо и ТО. При большом пробеге дизель или гибрид, как правило, выгоднее бензинового двигателя.',
    note: 'Примерная оценка — достаточно порядка цифры.',
  },
  {
    heading: 'Город или трасса',
    body: 'Городские поездки — короткие дистанции и частые остановки, требуют экономичного мотора. Трасса — длинные перегоны, важны подвеска и комфорт.',
    note: 'Около 2 минут до результата.',
  },
  {
    heading: 'Идеального автомобиля не существует',
    body: 'Каждый автомобиль — это компромисс. Зная ваши приоритеты, мы покажем варианты, где то, что важно именно вам, реализовано лучше всего.',
    note: 'Можно выбрать несколько приоритетов.',
  },
  {
    heading: 'Жёсткие требования и предпочтения',
    body: 'Жёсткие требования позволяют сразу отсечь неподходящие варианты. Предпочтения мы учтём, но не будем ограничиваться только ними.',
    note: 'Если нет обязательных требований — выберите «Нет требований».',
  },
]

export default function SelectCarPage() {
  const [step, setStep] = useState<Step>(0)
  const [answers, setAnswers] = useState<Answers>({
    budget: '',
    purpose: [],
    mileage: '',
    route: '',
    priorities: [],
    requirements: [],
  })
  const [done, setDone] = useState(false)

  const toggle = (field: keyof Answers, value: string) => {
    setAnswers(prev => {
      const current = prev[field] as string[]
      return {
        ...prev,
        [field]: current.includes(value) ? current.filter(v => v !== value) : [...current, value],
      }
    })
  }

  const setSingle = (field: keyof Answers, value: string) => {
    setAnswers(prev => ({ ...prev, [field]: value }))
  }

  const canNext = () => {
    if (step === 0) return answers.budget !== ''
    if (step === 1) return answers.purpose.length > 0
    if (step === 2) return answers.mileage !== ''
    if (step === 3) return answers.route !== ''
    if (step === 4) return answers.priorities.length > 0
    return true
  }

  const next = () => {
    if (step < 5) setStep((step + 1) as Step)
    else setDone(true)
  }
  const prev = () => {
    if (step > 0) setStep((step - 1) as Step)
  }

  const ChipSingle = ({ value, field, label }: { value: string; field: keyof Answers; label: string }) => {
    const active = answers[field] === value
    return (
      <button
        onClick={() => setSingle(field, value)}
        className={`px-4 py-3 text-sm font-semibold border transition-all duration-150 ${
          active ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
        }`}
      >
        {label}
      </button>
    )
  }

  const ChipMulti = ({ value, field, label }: { value: string; field: keyof Answers; label: string }) => {
    const active = (answers[field] as string[]).includes(value)
    return (
      <button
        onClick={() => toggle(field, value)}
        className={`px-4 py-3 text-sm font-semibold border transition-all duration-150 ${
          active ? 'bg-navy text-sand border-navy' : 'border-slate text-ink hover:border-ink bg-snow'
        }`}
      >
        {label}
      </button>
    )
  }

  if (done) {
    return (
      <>        <main className="pt-16 bg-sand min-h-screen">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-16 md:py-24">
            <div className="mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Результат подбора</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-3">
              Подобрали {recommendations.length} варианта
            </h1>
            <p className="text-stone mb-8 max-w-xl">
              На основе ваших ответов — наиболее подходящие автомобили с объяснением, почему каждый стоит рассматривать.
            </p>

            {/* User answer summary */}
            <div className="bg-snow border border-slate p-5 mb-12 max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-stone mb-4">Под ваш сценарий</p>
              <div className="flex flex-wrap gap-2">
                {answers.budget && (
                  <span className="text-xs font-semibold bg-navy/8 text-navy px-3 py-1.5">{answers.budget}</span>
                )}
                {(answers.purpose as string[]).map(p => (
                  <span key={p} className="text-xs font-semibold bg-navy/8 text-navy px-3 py-1.5">{p}</span>
                ))}
                {answers.mileage && (
                  <span className="text-xs font-semibold border border-slate text-stone px-3 py-1.5">{answers.mileage}</span>
                )}
                {answers.route && (
                  <span className="text-xs font-semibold border border-slate text-stone px-3 py-1.5">{answers.route}</span>
                )}
                {(answers.priorities as string[]).map(p => (
                  <span key={p} className="text-xs font-semibold border border-slate text-stone px-3 py-1.5">{p}</span>
                ))}
                {(answers.requirements as string[]).filter(r => r !== 'Нет требований').map(r => (
                  <span key={r} className="text-xs font-semibold border border-slate text-stone px-3 py-1.5">{r}</span>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {recommendations.map((rec) => (
                <div key={rec.make + rec.model} className="bg-snow border border-slate grid md:grid-cols-[280px_1fr] overflow-hidden">
                  <div className="bg-mist overflow-hidden">
                    <img src={rec.image} alt={`${rec.make} ${rec.model}`} className="w-full h-full object-cover md:h-64" />
                  </div>
                  <div className="p-6 md:p-8">
                    <div className="flex flex-wrap gap-2 items-center mb-3">
                      <span className="text-xs font-bold bg-navy/8 text-navy px-2.5 py-1">
                        {rec.matchLabel}
                      </span>
                      {rec.inStock && (
                        <span className="text-xs font-semibold border border-slate text-stone px-2.5 py-1">
                          Есть в наличии
                        </span>
                      )}
                      {rec.canImport && (
                        <span className="text-xs font-medium text-stone/60 border border-slate/60 px-2.5 py-1">
                          Под заказ
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-extrabold text-ink mb-1">
                      {rec.make} {rec.model} · {rec.year}
                    </h2>
                    <div className="flex gap-6 text-sm text-stone mb-5">
                      <span className="font-bold text-navy">{rec.price}</span>
                      <span>{rec.ownership}</span>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 mb-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-stone mb-1.5">Почему подходит</p>
                        <p className="text-sm text-stone leading-relaxed">{rec.why}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-stone mb-1.5">На что обратить внимание</p>
                        <p className="text-sm text-stone leading-relaxed">{rec.tradeoffs}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {rec.inStock && (
                        <Link href="/cars" className="bg-navy text-sand px-4 py-2.5 text-xs font-bold hover:bg-navy-dark transition-colors">
                          Смотреть в наличии
                        </Link>
                      )}
                      <Link href="/import" className="border border-slate text-ink px-4 py-2.5 text-xs font-bold hover:border-ink transition-colors">
                        Привезти под заказ
                      </Link>
                      <a
                        href="https://t.me/autoved"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-navy hover:underline self-center"
                      >
                        Обсудить в Telegram
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 bg-mist border border-slate p-6 md:p-8 flex flex-col md:flex-row gap-6 items-start md:items-center">
              <div className="flex-1">
                <h3 className="font-bold text-ink mb-1">Хотите уточнить подбор?</h3>
                <p className="text-sm text-stone">Наш специалист свяжется с вами и задаст дополнительные вопросы для более точного результата.</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <a
                  href="https://t.me/autoved"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-navy text-sand px-5 py-3 text-sm font-bold text-center hover:bg-navy-dark transition-colors"
                >
                  Написать в Telegram
                </a>
                <button
                  onClick={() => { setDone(false); setStep(0); setAnswers({ budget: '', purpose: [], mileage: '', route: '', priorities: [], requirements: [] }) }}
                  className="border border-slate text-ink px-5 py-3 text-sm font-bold hover:bg-mist transition-colors"
                >
                  Начать заново
                </button>
              </div>
            </div>
          </div>
        </main>      </>
    )
  }

  const ctx = stepContext[step]

  return (
    <>      <main className="pt-16 bg-sand min-h-screen">
        {/* Progress */}
        <div className="bg-snow border-b border-slate">
          <div className="max-w-[1320px] mx-auto px-5 md:px-8">
            <div className="flex overflow-x-auto py-4 gap-0">
              {steps.map((s, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2 flex-shrink-0 pr-6 mr-6 border-r border-slate last:border-r-0 last:mr-0 ${i > step ? 'opacity-30' : ''}`}
                >
                  <div className={`w-6 h-6 flex items-center justify-center text-xs font-bold flex-shrink-0 ${i <= step ? 'bg-navy text-sand' : 'border border-slate text-stone'}`}>
                    {i < step ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap ${i === step ? 'text-ink' : 'text-stone'}`}>
                    {s.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Questionnaire — two-column on desktop */}
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-10 lg:py-16">
          <div className="lg:grid lg:grid-cols-[1fr_280px] lg:gap-16 items-start">

            {/* Main content */}
            <div>
              <div className="mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                  Шаг {step + 1} из {steps.length}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-ink tracking-tight mb-2">
                {steps[step].title}
              </h1>
              <p className="text-stone mb-8">{steps[step].sub}</p>

              <div className="flex flex-wrap gap-2.5 mb-10">
                {step === 0 && (
                  <>
                    {['До $15 000', '$15 000 – $20 000', '$20 000 – $30 000', '$30 000 – $40 000', '$40 000 – $55 000', 'Свыше $55 000'].map(b => (
                      <ChipSingle key={b} value={b} field="budget" label={b} />
                    ))}
                  </>
                )}
                {step === 1 && (
                  <>
                    {['Семейный автомобиль', 'Ежедневные поездки по городу', 'Частые поездки за город', 'Деловые поездки', 'Активный отдых', 'Второй автомобиль'].map(p => (
                      <ChipMulti key={p} value={p} field="purpose" label={p} />
                    ))}
                  </>
                )}
                {step === 2 && (
                  <>
                    {['До 10 000 км', '10 000 – 20 000 км', '20 000 – 35 000 км', 'Свыше 35 000 км'].map(m => (
                      <ChipSingle key={m} value={m} field="mileage" label={m} />
                    ))}
                  </>
                )}
                {step === 3 && (
                  <>
                    {['В основном город', 'Смешанный режим', 'В основном трасса', 'Бездорожье и загород'].map(r => (
                      <ChipSingle key={r} value={r} field="route" label={r} />
                    ))}
                  </>
                )}
                {step === 4 && (
                  <>
                    {['Надёжность', 'Экономичность', 'Комфорт', 'Динамика', 'Практичность', 'Безопасность', 'Дизайн', 'Ликвидность'].map(p => (
                      <ChipMulti key={p} value={p} field="priorities" label={p} />
                    ))}
                  </>
                )}
                {step === 5 && (
                  <>
                    {['Полный привод', 'Автоматическая КПП', 'Не старше 3 лет', 'Пробег до 50 000 км', 'Гибрид или дизель', 'Большой багажник', '7 мест', 'Нет требований'].map(r => (
                      <ChipMulti key={r} value={r} field="requirements" label={r} />
                    ))}
                  </>
                )}
              </div>

              <div className="flex gap-3">
                {step > 0 && (
                  <button
                    onClick={prev}
                    className="border border-slate text-ink px-6 py-3 text-sm font-semibold hover:bg-mist transition-colors"
                  >
                    ← Назад
                  </button>
                )}
                <button
                  onClick={next}
                  disabled={!canNext()}
                  className={`px-8 py-3 text-sm font-bold transition-colors ${
                    canNext()
                      ? 'bg-navy text-sand hover:bg-navy-dark'
                      : 'bg-mist text-stone cursor-not-allowed'
                  }`}
                >
                  {step < 5 ? 'Далее →' : 'Показать результаты'}
                </button>
              </div>
            </div>

            {/* Contextual right panel — desktop only */}
            <div className="hidden lg:block border-l border-slate pl-10 pt-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone mb-3">
                {ctx.heading}
              </p>
              <p className="text-sm text-stone leading-relaxed mb-5">
                {ctx.body}
              </p>
              <p className="text-xs text-stone/50 leading-relaxed">{ctx.note}</p>
            </div>
          </div>
        </div>
      </main>    </>
  )
}
