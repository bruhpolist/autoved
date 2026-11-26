#!/usr/bin/env node
import {
  getMarketCalibrationEngineOptions,
  getMarketCalibrationPreset,
  runMarketConvergenceMatrix,
} from '../lib/server/market/calibration.ts'

if (process.env.MARKET_KUFAR_ENABLED !== 'true') {
  console.error('MARKET_KUFAR_ENABLED=true is required for live market convergence diagnostics.')
  process.exit(1)
}

const budgets = (process.env.KUFAR_CONVERGENCE_BUDGETS ?? '8,16,24,32,48')
  .split(',')
  .map((value) => Number(value.trim()))
  .filter((value) => Number.isFinite(value) && value > 0)

const scenarios = buildScenarios()
const matrices = []

for (const scenario of scenarios) {
  const matrix = await runMarketConvergenceMatrix({
    presetId: scenario.presetId,
    engineVariantId: scenario.engineVariantId,
    budgets,
  })
  matrices.push(matrix)
  printMatrix(matrix)
}

printSummary(matrices)

function buildScenarios() {
  const bmw2016 = getMarketCalibrationPreset('bmw-x5-2016')
  const bmw2020 = getMarketCalibrationPreset('bmw-x5-2020')
  const rav4 = getMarketCalibrationPreset('toyota-rav4-2020')
  const extra = ['audi-a6-2020', 'vw-tiguan-2020', 'skoda-octavia-2020']
  if (!bmw2016 || !bmw2020 || !rav4) throw new Error('Required presets are missing')

  return [
    { presetId: 'bmw-x5-2016', engineVariantId: 'none' },
    { presetId: 'bmw-x5-2016', engineVariantId: 'bmw-x5-x5-2014-xdrivem50d-8at-awd-381-hp' },
    { presetId: 'bmw-x5-2016', engineVariantId: 'bmw-x5-x5-2014-xdrive35i-8at-awd-306-hp' },
    { presetId: 'bmw-x5-2020', engineVariantId: chooseStructuredEngine(getMarketCalibrationEngineOptions(bmw2020))?.id ?? 'none' },
    { presetId: 'toyota-rav4-2020', engineVariantId: chooseStructuredEngine(getMarketCalibrationEngineOptions(rav4))?.id ?? 'none' },
    ...extra.map((presetId) => {
      const preset = getMarketCalibrationPreset(presetId)
      if (!preset) return { presetId, engineVariantId: 'none' }
      return { presetId, engineVariantId: chooseStructuredEngine(getMarketCalibrationEngineOptions(preset))?.id ?? 'none' }
    }),
  ]
}

function chooseStructuredEngine(engines) {
  return engines.find((engine) => engine.fuelType && engine.displacementCc && engine.drivetrain && engine.transmission) ??
    engines.find((engine) => engine.fuelType && engine.displacementCc) ??
    engines[0]
}

function printMatrix(matrix) {
  const label = matrix.points[0]?.result.preset.label ?? matrix.presetId
  const engine = matrix.points[0]?.result.target.engineLabel ?? 'NO ENGINE'
  console.log(`\n=== CONVERGENCE ${label} / ${engine} ===`)
  console.table(matrix.points.map((point) => {
    const run = point.result
    const provider = run.providerDiagnostics[0] ?? {}
    const valuation = run.valuation
    return {
      budget: point.budget,
      requests: provider.requestCount ?? 0,
      pages: provider.pageCount ?? 0,
      raw: provider.rawCount ?? 0,
      normalized: provider.normalizedCount ?? 0,
      deduped: provider.deduplicatedCount ?? run.deduplicatedObservationCount,
      A: run.debug.matchLevels.A,
      B: run.debug.matchLevels.B,
      C: run.debug.matchLevels.C,
      rejected: run.debug.counts.rejectedCount,
      outliers: run.debug.counts.outlierCount,
      final: run.debug.counts.finalStatisticalSampleSize,
      median: valuation.status === 'available' ? valuation.median : 'n/a',
      range: valuation.status === 'available' ? `${valuation.range.low}-${valuation.range.high}` : 'insufficient',
      confidence: valuation.status === 'available' ? valuation.confidence : 'n/a',
      stop: provider.stopReason ?? provider.reason ?? 'unknown',
      overlapPrev: point.overlapWithPrevious ? `${point.overlapWithPrevious.intersection}/${point.overlapWithPrevious.onlyPrevious}/${point.overlapWithPrevious.onlyCurrent}/${point.overlapWithPrevious.jaccard}` : '-',
      medianMove: point.movementFromPrevious?.medianUsd ?? '-',
    }
  }))
  const last = matrix.points.at(-1)
  if (last) {
    console.log('Final coverage:', formatPercentMap(last.result.debug.attributeCoverage))
    console.log('Final years:', formatCounts(last.result.debug.yearDistribution))
    console.log('Final fuel:', formatCounts(last.result.debug.fuelDistribution))
    console.log('Final power:', formatCounts(last.result.debug.powerDistribution))
  }
}

function printSummary(matrices) {
  console.log('\n=== CONVERGENCE SUMMARY ===')
  console.table(matrices.map((matrix) => {
    const first = matrix.points[0]
    const last = matrix.points.at(-1)
    const firstValuation = first?.result.valuation
    const lastValuation = last?.result.valuation
    return {
      target: `${last?.result.preset.label ?? matrix.presetId} / ${last?.result.target.engineLabel ?? 'NO ENGINE'}`,
      firstBudget: first?.budget,
      lastBudget: last?.budget,
      firstFinal: first?.result.debug.counts.finalStatisticalSampleSize ?? 0,
      lastFinal: last?.result.debug.counts.finalStatisticalSampleSize ?? 0,
      firstMedian: firstValuation?.status === 'available' ? firstValuation.median : 'n/a',
      lastMedian: lastValuation?.status === 'available' ? lastValuation.median : 'n/a',
      lastRange: lastValuation?.status === 'available' ? `${lastValuation.range.low}-${lastValuation.range.high}` : 'insufficient',
      lastConfidence: lastValuation?.status === 'available' ? lastValuation.confidence : 'n/a',
      lastStop: last?.result.providerDiagnostics[0]?.stopReason ?? 'unknown',
    }
  }))
}

function formatCounts(counts) {
  return Object.entries(counts ?? {}).map(([key, value]) => `${key}: ${value}`).join(', ') || 'n/a'
}

function formatPercentMap(map) {
  return Object.entries(map ?? {}).map(([key, value]) => `${key}: ${Math.round(value * 100)}%`).join(', ') || 'n/a'
}
