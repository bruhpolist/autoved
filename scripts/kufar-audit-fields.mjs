#!/usr/bin/env node
import {
  getMarketCalibrationEngineOptions,
  marketCalibrationPresets,
  runMarketCalibrationTarget,
} from '../lib/server/market/calibration.ts'

if (process.env.MARKET_KUFAR_ENABLED !== 'true') {
  console.error('MARKET_KUFAR_ENABLED=true is required for live Kufar field audit.')
  process.exit(1)
}

const runs = []

for (const preset of marketCalibrationPresets) {
  const engines = getMarketCalibrationEngineOptions(preset)
  const engineIds = preset.id === 'bmw-x5-2016'
    ? ['none', 'bmw-x5-x5-2014-xdrivem50d-8at-awd-381-hp', 'bmw-x5-x5-2014-xdrive35i-8at-awd-306-hp']
    : [chooseStructuredEngine(engines)?.id ?? 'none']

  for (const engineVariantId of engineIds) {
    const run = await runMarketCalibrationTarget({
      presetId: preset.id,
      engineVariantId,
      mileageKm: preset.mileageKm,
    })
    runs.push(run)
    printRunAudit(run)
  }
}

printAggregateAudit(runs)

function chooseStructuredEngine(engines) {
  return engines.find((engine) => engine.fuelType && engine.displacementCc && engine.drivetrain && engine.transmission) ??
    engines.find((engine) => engine.fuelType && engine.displacementCc) ??
    engines[0]
}

function printRunAudit(run) {
  const provider = run.providerDiagnostics[0] ?? {}
  const audit = provider.fieldAudit ?? {}
  const valuation = run.valuation
  console.log(`\n=== FIELD AUDIT ${run.preset.label} / ${run.target.engineLabel ?? 'NO ENGINE'} ===`)
  console.log(`raw/normalized/final: ${provider.rawCount ?? 0}/${provider.normalizedCount ?? 0}/${run.debug.counts.finalStatisticalSampleSize}`)
  console.log(`specificity/stop/passes: ${run.debug.querySpecificity}/${provider.stopReason ?? 'unknown'}/${(provider.searchPasses ?? []).join(',') || 'n/a'}`)
  console.log(`valuation: ${valuation.status === 'available' ? `$${valuation.range.low}-${valuation.range.high}; median $${valuation.median}; ${valuation.confidence}` : valuation.reason}`)
  console.table((audit.fields ?? []).map((field) => ({
    fact: field.fact,
    providerField: field.providerField,
    providerKnown: `${field.providerKnown}/${audit.rawObservationCount ?? 0}`,
    normalized: field.normalized,
    derived: field.derived,
    unknown: field.unknown,
    example: field.example ?? '-',
  })))
  console.log('taxonomy enrichment:', formatEnrichment(audit.taxonomyEnrichment))
}

function printAggregateAudit(runs) {
  const aggregate = new Map()
  let raw = 0
  let normalized = 0
  const enrichment = { evaluated: 0, unique: 0, ambiguous: 0, unresolved: 0, notEvaluated: 0 }

  for (const run of runs) {
    const audit = run.providerDiagnostics[0]?.fieldAudit
    if (!audit) continue
    raw += audit.rawObservationCount
    normalized += audit.normalizedObservationCount
    for (const [key, value] of Object.entries(audit.taxonomyEnrichment ?? {})) {
      enrichment[key] = (enrichment[key] ?? 0) + Number(value)
    }
    for (const field of audit.fields) {
      const row = aggregate.get(field.fact) ?? {
        fact: field.fact,
        providerField: field.providerField,
        providerKnown: 0,
        normalized: 0,
        derived: 0,
        unknown: 0,
      }
      row.providerKnown += field.providerKnown
      row.normalized += field.normalized
      row.derived += field.derived
      row.unknown += field.unknown
      aggregate.set(field.fact, row)
    }
  }

  console.log('\n=== AGGREGATE KUFAR FIELD AUDIT ===')
  console.log(`Kufar raw observations: ${raw}`)
  console.log(`Kufar normalized observations: ${normalized}`)
  console.table([...aggregate.values()].map((row) => ({
    fact: row.fact,
    providerKnown: `${row.providerKnown}/${raw} (${percent(row.providerKnown, raw)})`,
    normalized: `${row.normalized}/${normalized} (${percent(row.normalized, normalized)})`,
    derived: `${row.derived}/${normalized} (${percent(row.derived, normalized)})`,
    unknown: `${row.unknown}/${normalized} (${percent(row.unknown, normalized)})`,
  })))
  console.log('taxonomy enrichment:', formatEnrichment(enrichment))
}

function formatEnrichment(enrichment = {}) {
  const total = Number(enrichment.unique ?? 0) + Number(enrichment.ambiguous ?? 0) + Number(enrichment.unresolved ?? 0) + Number(enrichment.notEvaluated ?? 0)
  return `unique ${enrichment.unique ?? 0} (${percent(enrichment.unique ?? 0, total)}), ambiguous ${enrichment.ambiguous ?? 0} (${percent(enrichment.ambiguous ?? 0, total)}), unresolved ${enrichment.unresolved ?? 0} (${percent(enrichment.unresolved ?? 0, total)}), not evaluated ${enrichment.notEvaluated ?? 0} (${percent(enrichment.notEvaluated ?? 0, total)})`
}

function percent(value, total) {
  return total ? `${Math.round((Number(value) / Number(total)) * 100)}%` : '0%'
}
