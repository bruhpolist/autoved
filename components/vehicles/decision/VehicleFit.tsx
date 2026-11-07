"use client";

import { useMemo, useState } from 'react'
import { assessVehicleFit, type VehicleFitAnswers } from '@/lib/domain/vehicles/fit'
import type { Vehicle } from '@/lib/domain/vehicles/types'

const options = {
  annualMileage: [
    ['10k', 'До 10 000 км'],
    ['20k', '10–25 000 км'],
    ['30k', '30 000+ км'],
  ],
  environment: [
    ['city', 'Город'],
    ['mixed', 'Смешанно'],
    ['highway', 'Трасса'],
  ],
  usage: [
    ['solo', 'Один'],
    ['couple', 'Пара'],
    ['family', 'Семья'],
    ['travel', 'Частые поездки'],
  ],
  priority: [
    ['comfort', 'Комфорт'],
    ['economy', 'Экономичность'],
    ['practicality', 'Практичность'],
    ['dynamics', 'Динамика'],
  ],
} as const

export default function VehicleFit({ vehicle }: { vehicle: Vehicle }) {
  const [answers, setAnswers] = useState<VehicleFitAnswers>({
    annualMileage: '20k',
    environment: 'mixed',
    usage: 'family',
    priority: 'practicality',
  })
  const result = useMemo(() => assessVehicleFit(vehicle, answers), [vehicle, answers])

  const setAnswer = <K extends keyof VehicleFitAnswers>(key: K, value: VehicleFitAnswers[K]) =>
    setAnswers((current) => ({ ...current, [key]: value }))

  return (
    <section className="bg-snow py-14 md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-8 grid gap-5 lg:grid-cols-[330px_1fr]">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Сценарий</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">Подойдёт ли вам этот автомобиль?</h2>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-stone">
            Небольшая rule-based оценка по параметрам автомобиля. Без процентов и обещаний: только объяснения, что совпадает с вашим сценарием и что стоит обсудить.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-5">
            <Question title="Пробег в год" options={options.annualMileage} value={answers.annualMileage} onChange={(value) => setAnswer('annualMileage', value)} />
            <Question title="Где ездите чаще?" options={options.environment} value={answers.environment} onChange={(value) => setAnswer('environment', value)} />
            <Question title="Как используете автомобиль?" options={options.usage} value={answers.usage} onChange={(value) => setAnswer('usage', value)} />
            <Question title="Что важнее?" options={options.priority} value={answers.priority} onChange={(value) => setAnswer('priority', value)} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-slate bg-sand p-5">
              <h3 className="mb-4 font-extrabold text-ink">Почему может подойти</h3>
              <ul className="space-y-3">
                {result.reasons.map((reason) => (
                  <li key={reason} className="flex gap-3 text-sm leading-relaxed text-stone">
                    <span className="font-bold text-navy">✓</span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border border-slate bg-snow p-5">
              <h3 className="mb-4 font-extrabold text-ink">Что стоит учитывать</h3>
              {result.considerations.length > 0 ? (
                <ul className="space-y-3">
                  {result.considerations.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-stone">
                      <span className="text-navy">—</span>
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-stone">По выбранному сценарию явных предупреждений из доступных данных нет. Финальное решение лучше принимать после осмотра.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Question<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([optionValue, label]) => (
          <button
            key={optionValue}
            onClick={() => onChange(optionValue)}
            className={`border px-3.5 py-2 text-xs font-semibold transition-colors ${value === optionValue ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
