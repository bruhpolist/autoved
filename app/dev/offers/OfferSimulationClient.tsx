"use client";

import { useEffect, useMemo, useState } from 'react'

type MarketPreset = { id: string; label: string; mileageKm: number }
type OfferPreset = { id: string; label: string; description: string }
type Policy = { policyId: string; policyVersion: string; status: string; source?: string; assumptionNotes?: string[] }
type ScenarioDisplay = {
  scenario: string
  status: string
  resale?: number
  totalCosts?: number
  riskReserve?: number
  targetContribution?: number
  maximumAcquisitionBudget?: number
}
type SimulationPayload = {
  simulation: {
    simulationId: string
    scenarioStatus: string
    warnings: string[]
    missingInputs: string[]
    approvalBoundary: string[]
    policy: { policyId: string; version: string; status: string; source?: string }
    scenarios: Array<{
      scenario: string
      status: string
      warnings: string[]
      missingInputs: string[]
      reasons: string[]
      costBreakdown: Array<{ category: string; money?: { amountMinor: number; currency: string }; verified: boolean; note?: string }>
    }>
  }
  market: {
    valuation: Record<string, unknown>
    debug: { querySpecificity: string }
  }
  display: {
    policyNotes: string[]
    scenarios: ScenarioDisplay[]
  }
}

export default function OfferSimulationClient() {
  const [marketPresets, setMarketPresets] = useState<MarketPreset[]>([])
  const [offerPresets, setOfferPresets] = useState<OfferPreset[]>([])
  const [policies, setPolicies] = useState<Policy[]>([])
  const [providerEnabled, setProviderEnabled] = useState(false)
  const [marketPresetId, setMarketPresetId] = useState('bmw-x5-2020')
  const [offerPresetId, setOfferPresetId] = useState('clean_vehicle')
  const [mileageKm, setMileageKm] = useState('120000')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [runs, setRuns] = useState<SimulationPayload[]>([])

  useEffect(() => {
    fetch('/api/dev/offers')
      .then((response) => response.json())
      .then((payload) => {
        if (!payload.ok) throw new Error('Dev offer API unavailable')
        setMarketPresets(payload.marketPresets)
        setOfferPresets(payload.offerPresets)
        setPolicies(payload.policies)
        setProviderEnabled(Boolean(payload.providerEnabled))
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Failed to load offer workspace'))
  }, [])

  const selectedMarketPreset = useMemo(() => marketPresets.find((preset) => preset.id === marketPresetId), [marketPresetId, marketPresets])
  const selectedOfferPreset = useMemo(() => offerPresets.find((preset) => preset.id === offerPresetId), [offerPresetId, offerPresets])

  function runSimulation() {
    setLoading(true)
    setError('')
    fetch('/api/dev/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marketPresetId, offerPresetId, mileageKm: Number(mileageKm) || undefined }),
    })
      .then((response) => response.json())
      .then((payload) => {
        if (!payload.ok) throw new Error(payload.error ?? 'Simulation failed')
        setRuns((current) => [payload, ...current].slice(0, 2))
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Simulation failed'))
      .finally(() => setLoading(false))
  }

  return (
    <main className="min-h-screen bg-[#f3f0ea] px-6 py-8 text-[#181716]">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-8 flex flex-col gap-4 border-b border-[#d8d2c7] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#77716a]">Development only</p>
            <h1 className="mt-3 text-4xl font-black">Preliminary buyout simulation</h1>
            <p className="mt-3 max-w-3xl text-sm text-[#77716a]">
              Synthetic experimental workspace. It calculates internal scenarios only and never creates an approved AutoVed offer.
            </p>
          </div>
          <div className={`border px-4 py-3 text-sm font-bold ${providerEnabled ? 'border-green-700 text-green-800' : 'border-red-700 text-red-800'}`}>
            Kufar provider: {providerEnabled ? 'enabled' : 'disabled'}
          </div>
        </div>

        <section className="mb-6 grid gap-4 border border-[#d8d2c7] bg-white p-5 md:grid-cols-[1.1fr_1.2fr_0.7fr_auto] md:items-end">
          <label>
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Vehicle</span>
            <select className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={marketPresetId} onChange={(event) => {
              const next = marketPresets.find((preset) => preset.id === event.target.value)
              setMarketPresetId(event.target.value)
              setMileageKm(String(next?.mileageKm ?? 100000))
            }}>
              {marketPresets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Simulation preset</span>
            <select className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={offerPresetId} onChange={(event) => setOfferPresetId(event.target.value)}>
              {offerPresets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Mileage</span>
            <input className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={mileageKm} onChange={(event) => setMileageKm(event.target.value)} />
          </label>
          <button className="h-12 bg-[#183a60] px-6 font-bold text-white disabled:opacity-50" onClick={runSimulation} disabled={loading || !providerEnabled}>
            {loading ? 'Считаем...' : 'Рассчитать сценарий'}
          </button>
        </section>

        <section className="mb-6 grid gap-4 md:grid-cols-3">
          <InfoCard title="Selected vehicle" value={selectedMarketPreset?.label ?? 'n/a'} detail={`${mileageKm || 'n/a'} км`} />
          <InfoCard title="Selected scenario" value={selectedOfferPreset?.label ?? 'n/a'} detail={selectedOfferPreset?.description ?? ''} />
          <InfoCard title="Policies" value={`${policies.length} experimental`} detail="No approved customer offer policy is enabled." />
        </section>

        {error && <div className="mb-6 border border-red-700 bg-red-50 p-4 font-bold text-red-800">{error}</div>}
        {runs.length > 0 && (
          <section className="mb-6 grid gap-5 lg:grid-cols-2">
            {runs.map((run, index) => <SimulationResult key={`${run.simulation.simulationId}-${index}`} run={run} index={index} />)}
          </section>
        )}
      </div>
    </main>
  )
}

function SimulationResult({ run, index }: { run: SimulationPayload; index: number }) {
  const valuation = run.market.valuation
  const marketStatus = String(valuation.status ?? 'unknown')
  return (
    <article className="border border-[#d8d2c7] bg-white p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Simulation {index + 1}</p>
          <h2 className="mt-2 text-2xl font-black">{formatStatus(run.simulation.scenarioStatus)}</h2>
        </div>
        <div className="border border-[#d8d2c7] px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#77716a]">
          {run.simulation.policy.status}
        </div>
      </div>

      <div className="mb-5 grid gap-px overflow-hidden border border-[#d8d2c7] bg-[#d8d2c7] md:grid-cols-4">
        <Metric label="Market" value={marketStatus} />
        <Metric label="Specificity" value={run.market.debug.querySpecificity} />
        <Metric label="Policy" value={run.simulation.policy.version} />
        <Metric label="Offer" value="not approved" />
      </div>

      <div className="mb-5 grid gap-3">
        {run.display.scenarios.map((scenario) => (
          <div key={scenario.scenario} className="grid gap-3 border border-[#e5ded2] p-4 md:grid-cols-5">
            <Metric label={scenario.scenario} value={formatStatus(scenario.status)} />
            <Metric label="Resale" value={formatUsd(scenario.resale)} />
            <Metric label="Costs" value={formatUsd(scenario.totalCosts)} />
            <Metric label="Risk + target" value={`${formatUsd((scenario.riskReserve ?? 0) + (scenario.targetContribution ?? 0))}`} />
            <Metric label="Max budget" value={formatUsd(scenario.maximumAcquisitionBudget)} strong />
          </div>
        ))}
      </div>

      <Details title="Warnings" items={run.simulation.warnings} empty="No warnings" />
      <Details title="Missing inputs" items={run.simulation.missingInputs} empty="No missing inputs" />
      <Details title="Approval boundary" items={run.simulation.approvalBoundary} empty="No approval boundary" />
      <Details title="Policy notes" items={run.display.policyNotes} empty="No policy notes" />
    </article>
  )
}

function InfoCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <div className="border border-[#d8d2c7] bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">{title}</p>
      <div className="mt-2 text-xl font-black">{value}</div>
      <p className="mt-2 text-sm text-[#77716a]">{detail}</p>
    </div>
  )
}

function Metric({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="bg-white p-3">
      <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#77716a]">{label}</div>
      <div className={`mt-1 break-words ${strong ? 'text-xl font-black text-[#183a60]' : 'text-sm font-bold'}`}>{value}</div>
    </div>
  )
}

function Details({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="mt-4 border-t border-[#e5ded2] pt-4">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#77716a]">{title}</p>
      <ul className="mt-2 space-y-1 text-sm text-[#4f4942]">
        {(items.length ? items : [empty]).map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

function formatUsd(value?: number) {
  return value === undefined ? 'n/a' : `$${value.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}`
}

function formatStatus(status: string) {
  return status.replaceAll('_', ' ')
}
