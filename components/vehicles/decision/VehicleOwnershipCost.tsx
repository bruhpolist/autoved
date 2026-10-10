"use client";

import { useState } from 'react'
import { calculateOwnership } from '@/lib/domain/calculators/ownership'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleOwnershipCost({ vehicle }: { vehicle: Vehicle }) {
  const [annualKm, setAnnualKm] = useState(15000)
  const [cityPct, setCityPct] = useState(60)
  const result = calculateOwnership(vehicle.pricing.amount, vehicle.specification.fuelType, annualKm, cityPct)
  const rows = [
    { label: 'Топливо', value: result.fuel },
    { label: 'Обслуживание', value: result.maintenance },
    { label: 'Страхование / обязательные расходы', value: result.insurance },
    { label: 'Резерв на ремонт', value: result.repairs },
  ]
  const monthlyCashCost = rows.reduce((sum, row) => sum + row.value, 0)
  const max = Math.max(...rows.map((row) => row.value))

  return (
    <section className="bg-pitch py-14 text-sand md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="mb-9 grid gap-5 lg:grid-cols-[330px_1fr]">
          <div>
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/45">Владение</span>
            <h2 className="text-3xl font-extrabold tracking-tight">Сколько стоит владеть</h2>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-sand/60">
            Это ориентировочный расчёт регулярных расходов по текущей формуле AutoVed. Он помогает понять порядок затрат, но не является прогнозом точных будущих платежей.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="border border-sand/15 p-6">
            <p className="mb-2 text-xs uppercase tracking-[0.16em] text-sand/45">Оценка в месяц</p>
            <p className="mb-8 text-5xl font-extrabold">{monthlyCashCost} BYN</p>
            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-sand/45">Пробег в год: {annualKm.toLocaleString('ru-RU')} км</span>
                <input type="range" min={5000} max={50000} step={5000} value={annualKm} onChange={(event) => setAnnualKm(Number(event.target.value))} className="w-full accent-navy" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-sand/45">Городские поездки: {cityPct}%</span>
                <input type="range" min={0} max={100} step={10} value={cityPct} onChange={(event) => setCityPct(Number(event.target.value))} className="w-full accent-navy" />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            {rows.map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex justify-between gap-4 text-sm">
                  <span className="text-sand/60">{row.label}</span>
                  <span className="font-semibold">{row.value} BYN/мес</span>
                </div>
                <div className="h-1.5 bg-sand/12">
                  <div className="h-full bg-navy-light" style={{ width: `${max > 0 ? (row.value / max) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
