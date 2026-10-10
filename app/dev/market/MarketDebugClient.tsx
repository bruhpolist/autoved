"use client";

import { useEffect, useMemo, useState } from 'react'

type Preset = {
  id: string
  label: string
  mileageKm: number
  preferredEngineIds?: string[]
  engines: EngineOption[]
}

type EngineOption = {
  id: string
  label: string
  fuelType?: string
  displacementCc?: number
  powerHp?: number
  drivetrain?: string
  transmission?: string
}

type DebugResult = {
  preset: Preset
  canonicalQuery: Record<string, unknown>
  providerEnabled: boolean
  storedObservationCount: number
  liveObservationCount: number
  deduplicatedObservationCount: number
  providerDiagnostics: Array<Record<string, unknown>>
  valuation: Record<string, unknown>
  debug: {
    querySpecificity: string
    retrievalPolicy: Record<string, unknown>
    retrievalEvidence: {
      evidenceSufficient: boolean
      reasons: string[]
      completedPasses: string[]
      passProvenance: Record<string, number>
    }
    counts: {
      candidateCount: number
      acceptedCount: number
      rejectedCount: number
      outlierCount: number
      finalStatisticalSampleSize: number
      customerComparableCount: number
    }
    matchLevels: Record<'A' | 'B' | 'C', number>
    rejectionReasonCounts: Record<string, number>
    attributeCoverage: Record<string, number>
    factCoverage: Array<{
      fact: string
      total: number
      normalized: number
      derived: number
      unknown: number
      known: number
      knownRate: number
      reasons: Record<string, number>
    }>
    taxonomyEnrichment: {
      evaluated: number
      unique: number
      ambiguous: number
      unresolved: number
      notEvaluated: number
    }
    mileageDistribution: Record<string, number>
    capacityDistribution: Record<string, number>
    powerDistribution: Record<string, number>
    fuelDistribution: Record<string, number>
    drivetrainDistribution: Record<string, number>
    transmissionDistribution: Record<string, number>
    yearDistribution: Record<string, number>
    priceDistribution?: { min: number; q1: number; median: number; q3: number; max: number }
    rows: CandidateRow[]
  }
}

type ConvergenceResult = {
  points: Array<{
    budget: number
    result: DebugResult
    overlapWithPrevious?: {
      intersection: number
      onlyPrevious: number
      onlyCurrent: number
      jaccard: number
    }
    movementFromPrevious?: {
      medianUsd?: number
      rangeLowUsd?: number
      rangeHighUsd?: number
      confidenceChanged: boolean
    }
  }>
}

type CandidateRow = {
  id: string
  sourceUrl?: string
  vehicleFacts: {
    year: number
    generation?: string
    fuelType?: string
    engineCapacityCc?: number
    powerHp?: number
    drivetrain?: string
    transmission?: string
    mileageKm?: number
    priceUsd?: number
    priceAmount: number
    priceCurrency: string
    retrievalPass?: string
  }
  classification: {
    accepted: boolean
    matchLevel?: 'A' | 'B' | 'C'
    outlier: boolean
    finalSample: boolean
    score?: number
    rejectionReasons: string[]
    outlierReason?: string
  }
  attributeMatches?: Record<string, unknown>
  factProvenance?: Record<string, { origin: string; source?: string; rawValue?: string; reason?: string }>
  qualityFlags?: string[]
  enrichment?: Record<string, unknown>
}

type Filter = 'all' | 'A' | 'B' | 'C' | 'rejected' | 'outliers' | 'final'

const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
  { value: 'C', label: 'C' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'outliers', label: 'Outliers' },
  { value: 'final', label: 'Final sample' },
]

export default function MarketDebugClient() {
  const [presets, setPresets] = useState<Preset[]>([])
  const [providerEnabled, setProviderEnabled] = useState(false)
  const [presetId, setPresetId] = useState('bmw-x5-2016')
  const [engineVariantId, setEngineVariantId] = useState('none')
  const [mileageKm, setMileageKm] = useState('150000')
  const [filter, setFilter] = useState<Filter>('all')
  const [result, setResult] = useState<DebugResult | undefined>()
  const [convergence, setConvergence] = useState<ConvergenceResult | undefined>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [convergenceLoading, setConvergenceLoading] = useState(false)

  useEffect(() => {
    fetch('/api/dev/market')
      .then((response) => response.json())
      .then((payload) => {
        if (!payload.ok) throw new Error('Dev market API unavailable')
        setPresets(payload.presets)
        setProviderEnabled(Boolean(payload.providerEnabled))
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Failed to load presets'))
  }, [])

  const selectedPreset = presets.find((preset) => preset.id === presetId)
  const engineOptions = selectedPreset?.preferredEngineIds?.length
    ? [
      { id: 'none', label: 'NO ENGINE' },
      ...selectedPreset.preferredEngineIds
        .filter((id) => id !== 'none')
        .map((id) => selectedPreset.engines.find((engine) => engine.id === id))
        .filter((engine): engine is EngineOption => Boolean(engine)),
    ]
    : [{ id: 'none', label: 'NO ENGINE' }, ...(selectedPreset?.engines ?? [])]

  const rows = useMemo(() => {
    const source = result?.debug.rows ?? []
    if (filter === 'all') return source
    if (filter === 'rejected') return source.filter((row) => !row.classification.accepted)
    if (filter === 'outliers') return source.filter((row) => row.classification.outlier)
    if (filter === 'final') return source.filter((row) => row.classification.finalSample)
    return source.filter((row) => row.classification.matchLevel === filter)
  }, [filter, result])

  function run() {
    setLoading(true)
    setError('')
    setResult(undefined)
    setConvergence(undefined)
    fetch('/api/dev/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        presetId,
        engineVariantId,
        mileageKm: Number(mileageKm) || undefined,
      }),
    })
      .then((response) => response.json())
      .then((payload) => {
        if (!payload.ok) throw new Error(payload.error ?? 'Market run failed')
        setResult(payload.result)
        setFilter('all')
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Market run failed'))
      .finally(() => setLoading(false))
  }

  function runConvergence() {
    setConvergenceLoading(true)
    setError('')
    setConvergence(undefined)
    fetch('/api/dev/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'convergence',
        presetId,
        engineVariantId,
        mileageKm: Number(mileageKm) || undefined,
        budgets: [8, 16, 24, 32, 48],
      }),
    })
      .then((response) => response.json())
      .then((payload) => {
        if (!payload.ok) throw new Error(payload.error ?? 'Convergence run failed')
        setConvergence(payload.result)
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Convergence run failed'))
      .finally(() => setConvergenceLoading(false))
  }

  return (
    <main className="min-h-screen bg-[#f3f0ea] px-6 py-8 text-[#181716]">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-8 flex flex-col gap-4 border-b border-[#d8d2c7] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#77716a]">Development only</p>
            <h1 className="mt-3 text-4xl font-black">Market valuation debugger</h1>
          </div>
          <div className={`border px-4 py-3 text-sm font-bold ${providerEnabled ? 'border-green-700 text-green-800' : 'border-red-700 text-red-800'}`}>
            Kufar provider: {providerEnabled ? 'enabled' : 'disabled'}
          </div>
        </div>

        <section className="mb-6 grid gap-4 border border-[#d8d2c7] bg-white p-5 md:grid-cols-[1.4fr_2fr_0.8fr_auto_auto] md:items-end">
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Preset</span>
            <select className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={presetId} onChange={(event) => {
              const next = presets.find((preset) => preset.id === event.target.value)
              setPresetId(event.target.value)
              setMileageKm(String(next?.mileageKm ?? 100000))
              setEngineVariantId('none')
            }}>
              {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Engine</span>
            <select className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={engineVariantId} onChange={(event) => setEngineVariantId(event.target.value)}>
              {engineOptions.map((engine) => <option key={engine.id} value={engine.id}>{engine.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.22em] text-[#77716a]">Mileage</span>
            <input className="h-12 w-full border border-[#d8d2c7] bg-white px-3 font-bold" value={mileageKm} onChange={(event) => setMileageKm(event.target.value)} />
          </label>
          <button className="h-12 bg-[#183a60] px-6 font-bold text-white disabled:opacity-50" onClick={run} disabled={loading || !providerEnabled}>
            {loading ? 'Проверяем...' : 'Проверить рынок'}
          </button>
          <button className="h-12 border border-[#183a60] px-6 font-bold text-[#183a60] disabled:opacity-50" onClick={runConvergence} disabled={convergenceLoading || !providerEnabled}>
            {convergenceLoading ? 'Считаем...' : 'Convergence'}
          </button>
        </section>

        {error && <div className="mb-6 border border-red-700 bg-red-50 p-4 font-bold text-red-800">{error}</div>}

        {result && (
          <>
            <Summary result={result} />
            <AttributeCoverage result={result} />
            <FieldAudit result={result} />
            <PriceStrip result={result} />
            <section className="mb-4 flex flex-wrap gap-2">
              {filters.map((item) => (
                <button key={item.value} className={`border px-4 py-2 text-sm font-bold ${filter === item.value ? 'border-[#183a60] bg-[#183a60] text-white' : 'border-[#d8d2c7] bg-white'}`} onClick={() => setFilter(item.value)}>
                  {item.label}
                </button>
              ))}
            </section>
            <CandidateTable rows={rows} />
          </>
        )}
        {convergence && <ConvergenceTable convergence={convergence} />}
      </div>
    </main>
  )
}

function Summary({ result }: { result: DebugResult }) {
  const valuation = result.valuation
  const range = isAvailableValuation(valuation) ? `$${valuation.range.low.toLocaleString('ru-RU')}–$${valuation.range.high.toLocaleString('ru-RU')}` : 'insufficient'
  const provider = result.providerDiagnostics[0] ?? {}
  const config = isRecord(provider.config) ? provider.config : undefined
  const items = [
    ['target', Number(config?.candidateTarget ?? 0)],
    ['specificity', result.debug.querySpecificity],
    ['evidence', result.debug.retrievalEvidence.evidenceSufficient ? 'sufficient' : 'needs widening'],
    ['passes', result.debug.retrievalEvidence.completedPasses.join(', ') || 'n/a'],
    ['provenance', formatCounts(result.debug.retrievalEvidence.passProvenance)],
    ['stop reason', String(provider.stopReason ?? provider.reason ?? 'unknown')],
    ['limit reached', String(Boolean(provider.retrievalLimitReached))],
    ['stored', result.storedObservationCount],
    ['live', result.liveObservationCount],
    ['deduped', result.deduplicatedObservationCount],
    ['raw', Number(provider.rawCount ?? 0)],
    ['normalized', Number(provider.normalizedCount ?? 0)],
    ['candidates', result.debug.counts.candidateCount],
    ['A/B/C', `${result.debug.matchLevels.A}/${result.debug.matchLevels.B}/${result.debug.matchLevels.C}`],
    ['rejected', result.debug.counts.rejectedCount],
    ['outliers', result.debug.counts.outlierCount],
    ['final sample', result.debug.counts.finalStatisticalSampleSize],
    ['customer count', result.debug.counts.customerComparableCount],
    ['range', range],
    ['median', isAvailableValuation(valuation) ? `$${valuation.median.toLocaleString('ru-RU')}` : 'n/a'],
    ['confidence', isAvailableValuation(valuation) ? valuation.confidence : 'n/a'],
    ['requests/pages', `${Number(provider.requestCount ?? 0)}/${Number(provider.pageCount ?? 0)}`],
    ['cache hits', Number(provider.cacheHitCount ?? 0)],
  ]
  return (
    <section className="mb-6 grid gap-px overflow-hidden border border-[#d8d2c7] bg-[#d8d2c7] md:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="bg-white p-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#77716a]">{label}</div>
          <div className="mt-2 text-xl font-black">{String(value)}</div>
        </div>
      ))}
    </section>
  )
}

function AttributeCoverage({ result }: { result: DebugResult }) {
  const finalRows = result.debug.rows.filter((row) => row.classification.finalSample)
  const attributes: Array<[string, (row: CandidateRow) => boolean]> = [
    ['generation', (row) => Boolean(row.vehicleFacts.generation)],
    ['fuel', (row) => Boolean(row.vehicleFacts.fuelType)],
    ['capacity', (row) => row.vehicleFacts.engineCapacityCc !== undefined],
    ['power', (row) => row.vehicleFacts.powerHp !== undefined],
    ['drivetrain', (row) => Boolean(row.vehicleFacts.drivetrain)],
    ['transmission', (row) => Boolean(row.vehicleFacts.transmission)],
    ['mileage', (row) => row.vehicleFacts.mileageKm !== undefined],
  ]
  return (
    <section className="mb-6 grid gap-px overflow-hidden border border-[#d8d2c7] bg-[#d8d2c7] md:grid-cols-7">
      {attributes.map(([label, predicate]) => {
        const known = finalRows.filter(predicate).length
        return (
          <div key={label} className="bg-white p-4">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#77716a]">{label}</div>
            <div className="mt-2 text-xl font-black">{known} / {finalRows.length}</div>
          </div>
        )
      })}
    </section>
  )
}

function FieldAudit({ result }: { result: DebugResult }) {
  const provider = result.providerDiagnostics[0] ?? {}
  const fieldAudit = isRecord(provider.fieldAudit) ? provider.fieldAudit : undefined
  const providerRows = Array.isArray(fieldAudit?.fields) ? fieldAudit.fields.filter(isRecord) : []
  const coverageByFact = new Map(result.debug.factCoverage.map((row) => [row.fact, row]))
  const enrichment = result.debug.taxonomyEnrichment
  return (
    <section className="mb-6 border border-[#d8d2c7] bg-white p-5">
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-black">Sanitized field audit</h2>
          <p className="mt-1 text-sm font-semibold text-[#77716a]">
            Raw {Number(fieldAudit?.rawObservationCount ?? 0)} · normalized {Number(fieldAudit?.normalizedObservationCount ?? 0)}
          </p>
        </div>
        <div className="border border-[#d8d2c7] px-3 py-2 text-sm font-bold">
          taxonomy: unique {enrichment.unique} · ambiguous {enrichment.ambiguous} · unresolved {enrichment.unresolved} · not evaluated {enrichment.notEvaluated}
        </div>
      </div>
      <div className="overflow-auto">
        <table className="min-w-[1100px] w-full border-collapse text-left text-sm">
          <thead className="bg-[#f3f0ea] text-xs uppercase tracking-[0.16em] text-[#77716a]">
            <tr>
              {['fact', 'provider field', 'provider known', 'normalized', 'derived', 'unknown', 'example', 'destination'].map((heading) => (
                <th key={heading} className="border-b border-[#d8d2c7] px-3 py-3">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {providerRows.map((row) => {
              const factName = String(row.fact ?? '')
              const coverage = coverageByFact.get(factName)
              return (
                <tr key={factName} className="border-b border-[#eee9df]">
                  <td className="px-3 py-3 font-black">{factName}</td>
                  <td className="px-3 py-3">{String(row.providerField ?? '-')}</td>
                  <td className="px-3 py-3">{Number(row.providerKnown ?? 0)}</td>
                  <td className="px-3 py-3">{coverage?.normalized ?? Number(row.normalized ?? 0)}</td>
                  <td className="px-3 py-3">{coverage?.derived ?? Number(row.derived ?? 0)}</td>
                  <td className="px-3 py-3">{coverage?.unknown ?? Number(row.unknown ?? 0)}</td>
                  <td className="max-w-[240px] truncate px-3 py-3">{String(row.example ?? '-')}</td>
                  <td className="px-3 py-3">{String(row.destination ?? '-')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function ConvergenceTable({ convergence }: { convergence: ConvergenceResult }) {
  return (
    <section className="mb-6 border border-[#d8d2c7] bg-white p-5">
      <h2 className="mb-4 text-2xl font-black">Retrieval budget convergence</h2>
      <div className="overflow-auto">
        <table className="min-w-[1100px] w-full border-collapse text-left text-sm">
          <thead className="bg-[#f3f0ea] text-xs uppercase tracking-[0.16em] text-[#77716a]">
            <tr>
              {['budget', 'requests', 'raw', 'normalized', 'A/B/C', 'rejected', 'outliers', 'final', 'median', 'range', 'confidence', 'stop', 'overlap prev', 'median move'].map((heading) => (
                <th key={heading} className="border-b border-[#d8d2c7] px-3 py-3">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {convergence.points.map((point) => {
              const run = point.result
              const provider = run.providerDiagnostics[0] ?? {}
              const valuation = run.valuation
              const available = isAvailableValuation(valuation)
              return (
                <tr key={point.budget} className="border-b border-[#eee9df]">
                  <td className="px-3 py-3 font-black">{point.budget}</td>
                  <td className="px-3 py-3">{Number(provider.requestCount ?? 0)}</td>
                  <td className="px-3 py-3">{Number(provider.rawCount ?? 0)}</td>
                  <td className="px-3 py-3">{Number(provider.normalizedCount ?? 0)}</td>
                  <td className="px-3 py-3">{run.debug.matchLevels.A}/{run.debug.matchLevels.B}/{run.debug.matchLevels.C}</td>
                  <td className="px-3 py-3">{run.debug.counts.rejectedCount}</td>
                  <td className="px-3 py-3">{run.debug.counts.outlierCount}</td>
                  <td className="px-3 py-3">{run.debug.counts.finalStatisticalSampleSize}</td>
                  <td className="px-3 py-3">{available ? `$${valuation.median.toLocaleString('ru-RU')}` : 'n/a'}</td>
                  <td className="px-3 py-3">{available ? `$${valuation.range.low.toLocaleString('ru-RU')}–$${valuation.range.high.toLocaleString('ru-RU')}` : 'insufficient'}</td>
                  <td className="px-3 py-3">{available ? valuation.confidence : 'n/a'}</td>
                  <td className="px-3 py-3">{String(provider.stopReason ?? provider.reason ?? 'unknown')}</td>
                  <td className="px-3 py-3">{point.overlapWithPrevious ? `${point.overlapWithPrevious.intersection}/${point.overlapWithPrevious.onlyPrevious}/${point.overlapWithPrevious.onlyCurrent}/${point.overlapWithPrevious.jaccard}` : '-'}</td>
                  <td className="px-3 py-3">{point.movementFromPrevious?.medianUsd ?? '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function PriceStrip({ result }: { result: DebugResult }) {
  const prices = result.debug.rows
    .map((row) => row.vehicleFacts.priceUsd)
    .filter((price): price is number => typeof price === 'number')
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  if (!prices.length || !Number.isFinite(min) || !Number.isFinite(max) || min === max) return null
  return (
    <section className="mb-6 border border-[#d8d2c7] bg-white p-5">
      <div className="mb-3 flex justify-between text-sm font-bold text-[#77716a]">
        <span>${Math.round(min).toLocaleString('ru-RU')}</span>
        <span>${Math.round(max).toLocaleString('ru-RU')}</span>
      </div>
      <div className="relative h-16 border-y border-[#d8d2c7]">
        {result.debug.rows.map((row) => {
          const price = row.vehicleFacts.priceUsd
          if (!price) return null
          const left = ((price - min) / (max - min)) * 100
          return (
            <span
              key={row.id}
              className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 border ${row.classification.finalSample ? 'border-[#183a60] bg-[#183a60]' : row.classification.outlier ? 'border-red-700 bg-red-200' : 'border-[#77716a] bg-[#d8d2c7]'}`}
              style={{ left: `${left}%` }}
              title={`${row.vehicleFacts.year} $${Math.round(price)}`}
            />
          )
        })}
      </div>
    </section>
  )
}

function CandidateTable({ rows }: { rows: CandidateRow[] }) {
  return (
    <div className="overflow-auto border border-[#d8d2c7] bg-white">
      <table className="min-w-[1200px] w-full border-collapse text-left text-sm">
        <thead className="bg-[#f3f0ea] text-xs uppercase tracking-[0.16em] text-[#77716a]">
          <tr>
            {['year', 'pass', 'gen', 'fuel', 'cc', 'hp', 'drive', 'trans', 'km', 'price', 'quality', 'level', 'state', 'reason', 'link'].map((heading) => (
              <th key={heading} className="border-b border-[#d8d2c7] px-3 py-3">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-[#eee9df]">
              <td className="px-3 py-3 font-bold">{row.vehicleFacts.year}</td>
              <td className="px-3 py-3">{row.vehicleFacts.retrievalPass ?? 'stored'}</td>
              <td className="px-3 py-3">{row.vehicleFacts.generation ?? 'unknown'}</td>
              <td className="px-3 py-3">{fact(row.vehicleFacts.fuelType, row.attributeMatches?.fuelMatch)}</td>
              <td className="px-3 py-3">{row.vehicleFacts.engineCapacityCc ?? 'unknown'}</td>
              <td className="px-3 py-3">{row.vehicleFacts.powerHp ?? 'unknown'}</td>
              <td className="px-3 py-3">{fact(row.vehicleFacts.drivetrain, row.attributeMatches?.drivetrainMatch)}</td>
              <td className="px-3 py-3">{fact(row.vehicleFacts.transmission, row.attributeMatches?.transmissionMatch)}</td>
              <td className="px-3 py-3">{row.vehicleFacts.mileageKm?.toLocaleString('ru-RU') ?? 'unknown'}</td>
              <td className="px-3 py-3">${Math.round(row.vehicleFacts.priceUsd ?? row.vehicleFacts.priceAmount).toLocaleString('ru-RU')}</td>
              <td className="max-w-[240px] px-3 py-3 text-xs">{qualitySummary(row)}</td>
              <td className="px-3 py-3 font-black">{row.classification.matchLevel ?? '-'}</td>
              <td className="px-3 py-3">{row.classification.finalSample ? 'final' : row.classification.outlier ? 'outlier' : row.classification.accepted ? 'accepted' : 'rejected'}</td>
              <td className="max-w-[260px] px-3 py-3">{row.classification.rejectionReasons.join(', ') || row.classification.outlierReason || '-'}</td>
              <td className="px-3 py-3">{row.sourceUrl ? <a className="font-bold text-[#183a60] underline" href={row.sourceUrl} target="_blank" rel="noreferrer">open</a> : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function formatCounts(counts?: Record<string, number>) {
  return Object.entries(counts ?? {}).map(([key, value]) => `${key}:${value}`).join(' ') || 'n/a'
}

function fact(value?: string, status?: unknown) {
  const suffix = typeof status === 'string' ? ` (${status})` : ''
  return `${value ?? 'unknown'}${suffix}`
}

function qualitySummary(row: CandidateRow) {
  const facts = row.factProvenance ?? {}
  const parts = ['generation', 'fuel', 'engineCapacity', 'power', 'drivetrain', 'transmission']
    .map((key) => {
      const fact = facts[key]
      if (!fact) return `${key}:unknown`
      if (fact.origin === 'unknown') return `${key}:unknown${fact.reason ? `:${fact.reason}` : ''}`
      return `${key}:${fact.origin}`
    })
  const flags = row.qualityFlags?.length ? ` flags:${row.qualityFlags.join('|')}` : ''
  return `${parts.join(' ')}${flags}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function isAvailableValuation(value: Record<string, unknown>): value is { range: { low: number; high: number }; median: number; confidence: string } {
  return value.status === 'available' && typeof value.range === 'object' && value.range !== null
}
