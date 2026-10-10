#!/usr/bin/env node
import { InMemoryMarketObservationRepository } from '../lib/domain/market/observation-repository.ts'
import { observationToListing } from '../lib/domain/market/identity.ts'
import { buildMarketDebugDiagnostics } from '../lib/domain/market/diagnostics.ts'
import { evaluateVehicleMarketForRequest } from '../lib/server/market/valuation-orchestrator.ts'
import { KufarMarketSearchProvider } from '../lib/server/market/providers/kufar/provider.ts'

const provider = new KufarMarketSearchProvider()
const cases = [
  {
    name: 'BMW X5 2020 / broad no engine',
    query: {
      make: 'BMW',
      model: 'X5',
      year: 2020,
      mileageKm: 120000,
    },
  },
  {
    name: 'Toyota RAV4 2020 / broad no engine',
    query: {
      make: 'Toyota',
      model: 'RAV4',
      year: 2020,
      mileageKm: 100000,
    },
  },
  {
    name: 'BMW X5 2016 / broad no engine',
    query: {
      make: 'BMW',
      model: 'X5',
      year: 2016,
      mileageKm: 150000,
    },
  },
  {
    name: 'BMW X5 2016 / configured diesel',
    query: {
      make: 'BMW',
      model: 'X5',
      year: 2016,
      engine: { fuelType: 'diesel', engineCapacityCc: 2993, powerHp: 258 },
      drivetrain: 'all',
      transmission: 'automatic',
      mileageKm: 150000,
    },
  },
  {
    name: 'BMW X5 2016 / configured gasoline',
    query: {
      make: 'BMW',
      model: 'X5',
      year: 2016,
      engine: { fuelType: 'gasoline', engineCapacityCc: 2979, powerHp: 306 },
      drivetrain: 'all',
      transmission: 'automatic',
      mileageKm: 160000,
    },
  },
  {
    name: 'VW Tiguan 2020 / broad no engine',
    query: {
      make: 'Volkswagen',
      model: 'Tiguan',
      year: 2020,
      mileageKm: 100000,
    },
  },
  {
    name: 'BMW X5 2020 / configured legacy smoke',
    query: {
      make: 'BMW',
      model: 'X5',
      generation: 'G05',
      year: 2020,
      engine: { fuelType: 'diesel', engineCapacityCc: 3000 },
      drivetrain: 'all',
      transmission: 'automatic',
      mileageKm: 120000,
    },
  },
  {
    name: 'Toyota RAV4 2020 / configured legacy smoke',
    query: {
      make: 'Toyota',
      model: 'RAV4',
      generation: 'XA50',
      year: 2020,
      engine: { fuelType: 'gasoline', engineCapacityCc: 2500 },
      drivetrain: 'all',
      transmission: 'automatic',
      mileageKm: 100000,
    },
  },
]

for (const testCase of cases) {
  const repository = new InMemoryMarketObservationRepository()
  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(testCase.query, {
    repository,
    providers: [provider],
    now: new Date(),
  })
  const observations = await repository.search(testCase.query)
  const debug = buildMarketDebugDiagnostics(testCase.query, observations.map(observationToListing), valuation)
  const providerDiagnostics = diagnostics.providers[0]
  const prices = observations.map((observation) => observation.price.originalAmount).filter(Number.isFinite)
  const years = countBy(observations.map((observation) => String(observation.vehicle.year)))
  const fuels = countBy(observations.map((observation) => observation.vehicle.fuelType ?? 'unknown'))
  const currencies = countBy(observations.map((observation) => observation.price.originalCurrency))

  console.log(`\n=== ${testCase.name} ===`)
  console.log(`Technical integration: ${providerDiagnostics?.status === 'success' ? 'ok' : providerDiagnostics?.status ?? 'unknown'}`)
  console.log(`Endpoint: ${providerDiagnostics?.endpoint ?? 'n/a'}`)
  console.log(`Provider enabled: ${process.env.MARKET_KUFAR_ENABLED === 'true'}`)
  console.log(`Provider stop reason: ${providerDiagnostics?.stopReason ?? providerDiagnostics?.reason ?? 'n/a'}`)
  console.log(`Passes: ${(providerDiagnostics?.searchPasses ?? []).join(', ')}`)
  console.log(`Query specificity: ${debug.querySpecificity}`)
  console.log(`Requests: ${providerDiagnostics?.requestCount ?? 0}`)
  console.log(`Pages: ${providerDiagnostics?.pageCount ?? 0}`)
  console.log(`Raw ads: ${providerDiagnostics?.rawCount ?? 0}`)
  console.log(`Normalized: ${providerDiagnostics?.normalizedCount ?? 0}`)
  console.log(`Deduplicated: ${observations.length}`)
  console.log(`Provider rejected: ${providerDiagnostics?.rejectedCount ?? 0}`)
  console.log(`Candidates: ${debug.counts.candidateCount}`)
  console.log(`Accepted: ${debug.counts.acceptedCount}`)
  console.log(`Rejected by comparability: ${debug.counts.rejectedCount}`)
  console.log(`Rejection reasons: ${formatObjectCounts(debug.rejectionReasonCounts)}`)
  console.log(`A/B/C: A ${debug.matchLevels.A}, B ${debug.matchLevels.B}, C ${debug.matchLevels.C}`)
  console.log(`Outliers: ${debug.counts.outlierCount}`)
  console.log(`Final sample: ${debug.counts.finalStatisticalSampleSize}`)
  console.log(`Fact coverage: ${formatCoverage(debug.factCoverage)}`)
  console.log(`Taxonomy enrichment: unique ${debug.taxonomyEnrichment.unique}, ambiguous ${debug.taxonomyEnrichment.ambiguous}, unresolved ${debug.taxonomyEnrichment.unresolved}, not evaluated ${debug.taxonomyEnrichment.notEvaluated}`)
  console.log(`Years: ${formatCounts(years)}`)
  console.log(`Fuel: ${formatCounts(fuels)}`)
  console.log(`Currency: ${formatCounts(currencies)}`)
  console.log(`Price BYN range: ${prices.length ? `${Math.min(...prices).toFixed(0)}–${Math.max(...prices).toFixed(0)}` : 'n/a'}`)
  if (valuation.status === 'available') {
    console.log('Valuation outcome: available')
    console.log(`Valuation: ${valuation.range.low}-${valuation.range.high} ${valuation.range.currency}`)
    console.log(`Median: ${valuation.median} ${valuation.range.currency}`)
    console.log(`Comparable count: ${valuation.comparableCount}`)
    console.log(`Confidence: ${valuation.confidence}`)
    console.log(`Freshness: ${valuation.freshness}`)
    console.log(`Outliers: ${valuation.diagnostics.outlierCount}`)
  } else {
    console.log(`Valuation outcome: insufficient_data`)
    console.log(`Reason: ${valuation.reason}`)
  }
  console.log('Sample:')
  observations.slice(0, 5).forEach((observation) => {
    console.log(`- ${observation.vehicle.make} ${observation.vehicle.model} ${observation.vehicle.generation ?? ''} ${observation.vehicle.year}; ${observation.vehicle.engineCapacityCc ?? '?'} cc; ${observation.vehicle.fuelType ?? 'unknown'}; ${observation.vehicle.transmission ?? 'unknown'}; ${observation.vehicle.drivetrain ?? 'unknown'}; ${observation.mileageKm ?? '?'} km; ${observation.price.originalAmount.toFixed(0)} ${observation.price.originalCurrency}`)
  })
}

function formatObjectCounts(counts) {
  return Object.entries(counts).map(([key, count]) => `${key}: ${count}`).join(', ') || 'n/a'
}

function formatCoverage(rows) {
  const facts = new Set(['generation', 'fuel', 'engineCapacity', 'power', 'drivetrain', 'transmission', 'mileage'])
  return rows
    .filter((row) => facts.has(row.fact))
    .map((row) => `${row.fact} ${Math.round(row.knownRate * 100)}%`)
    .join(', ')
}

function countBy(values) {
  return values.reduce((counts, value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1)
    return counts
  }, new Map())
}

function formatCounts(counts) {
  return [...counts.entries()].map(([key, count]) => `${key}: ${count}`).join(', ') || 'n/a'
}
