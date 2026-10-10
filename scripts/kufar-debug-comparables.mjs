#!/usr/bin/env node
import { InMemoryMarketObservationRepository } from '../lib/domain/market/observation-repository.ts'
import { observationToListing } from '../lib/domain/market/identity.ts'
import { buildVehicleMarketQuery } from '../lib/domain/market/query.ts'
import { selectComparableListings, summarizeComparableSelection } from '../lib/domain/market/comparables.ts'
import { evaluateVehicleMarketForRequest } from '../lib/server/market/valuation-orchestrator.ts'
import { KufarMarketSearchProvider } from '../lib/server/market/providers/kufar/provider.ts'

const provider = new KufarMarketSearchProvider()

const cases = [
  {
    name: 'REAL /sell BMW X5 2016 taxonomy boundary',
    query: buildVehicleMarketQuery({
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2016,
      generationName: 'X5 (2014) · 2014–2018',
      fuelType: 'Gasoline',
      engineCapacityCc: 2979,
      powerHp: 306,
      drivetrain: 'All Wheel Drive',
      transmission: 'Eight-speed automatic with Steptronic',
    }, { mileageKm: 160000 }),
  },
  {
    name: 'Previous normalized smoke-like BMW X5 2016',
    query: {
      make: 'BMW',
      model: 'X5',
      year: 2016,
      engine: { fuelType: 'gasoline', engineCapacityCc: 3000, powerHp: 381 },
      drivetrain: 'all',
      transmission: 'automatic',
      mileageKm: 130000,
    },
  },
]

for (const testCase of cases) {
  if (!testCase.query) {
    console.log(`\n=== ${testCase.name} ===`)
    console.log('Query could not be built')
    continue
  }

  const repository = new InMemoryMarketObservationRepository()
  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(testCase.query, {
    repository,
    providers: [provider],
    now: new Date(),
  })
  const observations = await repository.search(testCase.query)
  const listings = observations.map(observationToListing)
  const selection = selectComparableListings(testCase.query, listings)
  const selectionSummary = summarizeComparableSelection(selection)

  console.log(`\n=== ${testCase.name} ===`)
  console.log('Canonical query:', JSON.stringify(testCase.query, null, 2))
  console.log('Provider diagnostics:', JSON.stringify(diagnostics.providers[0] ?? {}, null, 2))
  console.log('Selection summary:', JSON.stringify(selectionSummary, null, 2))
  if (valuation.status === 'available') {
    console.log(`Valuation: available ${valuation.range.low}-${valuation.range.high} ${valuation.range.currency}; median ${valuation.median}; confidence ${valuation.confidence}`)
  } else {
    console.log(`Valuation: insufficient_data; reason ${valuation.reason}`)
  }
  console.log('Sample rows:')
  listings.slice(0, 12).forEach((listing) => {
    const rejected = selection.rejectedListings.find((entry) => entry.listing.id === listing.id)
    const accepted = selection.comparableListings.find((entry) => entry.listing.id === listing.id)
    console.log(JSON.stringify({
      id: listing.id,
      year: listing.year,
      generation: listing.generation ?? null,
      fuelType: listing.fuelType ?? null,
      engineCapacityCc: listing.engineCapacityCc ?? null,
      powerHp: listing.powerHp ?? null,
      drivetrain: listing.drivetrain ?? null,
      transmission: listing.transmission ?? null,
      mileageKm: listing.mileageKm ?? null,
      price: listing.price.normalizedUsd ?? listing.price.amount,
      currency: listing.price.normalizedUsd ? 'USD' : listing.price.currency,
      matchLevel: accepted?.level ?? null,
      rejectionReasons: rejected?.reasons ?? [],
    }))
  })
}
