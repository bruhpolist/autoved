#!/usr/bin/env node
import {
  getMarketCalibrationEngineOptions,
  marketCalibrationPresets,
  runMarketCalibrationTarget,
} from '../lib/server/market/calibration.ts'

if (process.env.MARKET_KUFAR_ENABLED !== 'true') {
  console.error('MARKET_KUFAR_ENABLED=true is required for live market calibration.')
  process.exit(1)
}

const runs = []

for (const preset of marketCalibrationPresets) {
  const engines = getMarketCalibrationEngineOptions(preset)
  const engineIds = preset.id === 'bmw-x5-2016'
    ? preset.preferredEngineIds ?? ['none']
    : [chooseStructuredEngine(engines)?.id ?? 'none']

  for (const engineVariantId of engineIds) {
    const run = await runMarketCalibrationTarget({
      presetId: preset.id,
      engineVariantId,
      mileageKm: preset.mileageKm,
    })
    runs.push(run)
    printRun(run)
  }
}

printMatrix(runs)
printBmwOverlap(runs.filter((run) => run.preset.id === 'bmw-x5-2016'))

function chooseStructuredEngine(engines) {
  return engines.find((engine) => engine.fuelType && engine.displacementCc && engine.drivetrain && engine.transmission) ??
    engines.find((engine) => engine.fuelType && engine.displacementCc) ??
    engines[0]
}

function printRun(run) {
  const provider = run.providerDiagnostics[0] ?? {}
  const valuation = run.valuation
  const engineLabel = run.target.engineLabel ?? 'NO ENGINE'
  console.log(`\n=== ${run.preset.label} / ${engineLabel} ===`)
  console.log(`Target: ${formatTarget(run.canonicalQuery)}`)
  console.log(`Stored/live/deduped: ${run.storedObservationCount}/${run.liveObservationCount}/${run.deduplicatedObservationCount}`)
  console.log(`Provider raw/normalized/rejected: ${provider.rawCount ?? 0}/${provider.normalizedCount ?? 0}/${provider.rejectedCount ?? 0}; requests/pages/cache: ${provider.requestCount ?? 0}/${provider.pageCount ?? 0}/${provider.cacheHitCount ?? 0}`)
  console.log(`Candidates/accepted/rejected/outliers/final/customerCount: ${run.debug.counts.candidateCount}/${run.debug.counts.acceptedCount}/${run.debug.counts.rejectedCount}/${run.debug.counts.outlierCount}/${run.debug.counts.finalStatisticalSampleSize}/${run.debug.counts.customerComparableCount}`)
  console.log(`A/B/C: ${run.debug.matchLevels.A}/${run.debug.matchLevels.B}/${run.debug.matchLevels.C}`)
  console.log(`Rejected reasons: ${formatCounts(run.debug.rejectionReasonCounts)}`)
  console.log(`Coverage: ${formatPercentMap(run.debug.attributeCoverage)}`)
  console.log(`Fuel: ${formatCounts(run.debug.fuelDistribution)}`)
  console.log(`Capacity buckets: ${formatCounts(run.debug.capacityDistribution)}`)
  console.log(`Power buckets: ${formatCounts(run.debug.powerDistribution)}`)
  console.log(`Drive: ${formatCounts(run.debug.drivetrainDistribution)}`)
  console.log(`Transmission: ${formatCounts(run.debug.transmissionDistribution)}`)
  console.log(`Mileage: ${formatCounts(run.debug.mileageDistribution)}`)
  console.log(`Years: ${formatCounts(run.debug.yearDistribution)}`)
  if (run.debug.priceDistribution) {
    const p = run.debug.priceDistribution
    console.log(`Price USD min/Q1/median/Q3/max: ${p.min}/${p.q1}/${p.median}/${p.q3}/${p.max}`)
  }
  if (run.debug.mad) {
    console.log(`MAD median/MAD/robustSigma/outside3σ: ${round(run.debug.mad.medianPrice)}/${round(run.debug.mad.medianAbsoluteDeviation)}/${round(run.debug.mad.robustSigma)}/${run.debug.mad.outsideThreeSigmaCount}`)
  }
  if (valuation.status === 'available') {
    console.log(`Valuation: available $${valuation.range.low}-$${valuation.range.high}; median $${valuation.median}; comparableCount ${valuation.comparableCount}; confidence ${valuation.confidence}; freshness ${valuation.freshness}`)
    console.log(`Confidence reasons: ${valuation.diagnostics.valuation.confidenceReasons.join('; ')}`)
  } else {
    console.log(`Valuation: insufficient_data; reason ${valuation.reason}`)
  }
  console.table(run.debug.rows.slice(0, 12).map(rowForTable))
}

function printMatrix(runs) {
  console.log('\n=== CALIBRATION MATRIX SUMMARY ===')
  console.table(runs.map((run) => {
    const valuation = run.valuation
    return {
      target: `${run.preset.label} / ${run.target.engineLabel ?? 'NO ENGINE'}`,
      raw: run.providerDiagnostics[0]?.rawCount ?? 0,
      normalized: run.providerDiagnostics[0]?.normalizedCount ?? 0,
      candidates: run.debug.counts.candidateCount,
      accepted: run.debug.counts.acceptedCount,
      final: run.debug.counts.finalStatisticalSampleSize,
      customerCount: run.debug.counts.customerComparableCount,
      A: run.debug.matchLevels.A,
      B: run.debug.matchLevels.B,
      C: run.debug.matchLevels.C,
      rejected: run.debug.counts.rejectedCount,
      range: valuation.status === 'available' ? `$${valuation.range.low}-${valuation.range.high}` : 'insufficient',
      median: valuation.status === 'available' ? `$${valuation.median}` : 'n/a',
      confidence: valuation.status === 'available' ? valuation.confidence : 'n/a',
    }
  }))
}

function printBmwOverlap(runs) {
  console.log('\n=== BMW X5 2016 FINAL-SAMPLE OVERLAP ===')
  for (let leftIndex = 0; leftIndex < runs.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < runs.length; rightIndex += 1) {
      const left = runs[leftIndex]
      const right = runs[rightIndex]
      const leftIds = finalSampleIds(left)
      const rightIds = finalSampleIds(right)
      const intersection = [...leftIds].filter((id) => rightIds.has(id))
      const union = new Set([...leftIds, ...rightIds])
      console.log(`${left.target.engineLabel ?? 'NO ENGINE'} <> ${right.target.engineLabel ?? 'NO ENGINE'}: intersection ${intersection.length}; onlyA ${leftIds.size - intersection.length}; onlyB ${rightIds.size - intersection.length}; jaccard ${union.size ? round(intersection.length / union.size) : 0}`)
    }
  }
}

function finalSampleIds(run) {
  return new Set(run.debug.rows.filter((row) => row.classification.finalSample).map((row) => row.id))
}

function rowForTable(row) {
  return {
    year: row.vehicleFacts.year,
    gen: row.vehicleFacts.generation ?? 'unknown',
    fuel: row.vehicleFacts.fuelType ?? 'unknown',
    cc: row.vehicleFacts.engineCapacityCc ?? 'unknown',
    hp: row.vehicleFacts.powerHp ?? 'unknown',
    drive: row.vehicleFacts.drivetrain ?? 'unknown',
    trans: row.vehicleFacts.transmission ?? 'unknown',
    km: row.vehicleFacts.mileageKm ?? 'unknown',
    price: round(row.vehicleFacts.priceUsd ?? row.vehicleFacts.priceAmount),
    level: row.classification.matchLevel ?? '-',
    state: row.classification.finalSample ? 'final' : row.classification.outlier ? 'outlier' : row.classification.accepted ? 'accepted' : 'rejected',
    reason: row.classification.rejectionReasons.join('; ') || row.classification.outlierReason || '',
  }
}

function formatTarget(query) {
  const engine = query.engine
    ? [query.engine.fuelType, query.engine.engineCapacityCc ? `${query.engine.engineCapacityCc}cc` : undefined, query.engine.powerHp ? `${query.engine.powerHp}hp` : undefined].filter(Boolean).join(' ')
    : 'no engine'
  return `${query.make} ${query.model} ${query.generation ?? ''} ${query.year}; ${engine}; ${query.drivetrain ?? 'drive unknown'}; ${query.transmission ?? 'trans unknown'}; ${query.mileageKm ?? '?'} km`
}

function formatCounts(counts) {
  return Object.entries(counts ?? {}).map(([key, value]) => `${key}: ${value}`).join(', ') || 'n/a'
}

function formatPercentMap(map) {
  return Object.entries(map ?? {}).map(([key, value]) => `${key}: ${Math.round(value * 100)}%`).join(', ') || 'n/a'
}

function round(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 100) / 100 : 'n/a'
}
