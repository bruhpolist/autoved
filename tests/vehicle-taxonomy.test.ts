import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  findVehicleEngineVariant,
  formatEngineVariant,
  generateVehicleYears,
  getVehicleEngineVariants,
  getVehicleGenerations,
  getVehicleModel,
  getVehicleModels,
  getVehicleTaxonomyStats,
  getVehicleYears,
  mapEngineDrivetrain,
  mapEngineFuelToConsumerType,
  parseLegacyMakeModel,
  searchVehicleEngineVariants,
  searchVehicleMakes,
  searchVehicleModels,
} from '../lib/domain/vehicles/taxonomy/repository'
import { rankVehicleText } from '../lib/domain/vehicles/taxonomy/normalize'
import type { VehicleMakeDetail } from '../lib/domain/vehicles/taxonomy/types'

function loadMake(makeId: string): VehicleMakeDetail {
  return JSON.parse(readFileSync(`public/vehicle-taxonomy/${makeId}.json`, 'utf8')) as VehicleMakeDetail
}

test('vehicle years cover 1990 through 2026 descending', () => {
  const years = generateVehicleYears()
  assert.equal(years.length, 37)
  assert.equal(years[0], 2026)
  assert.equal(years[years.length - 1], 1990)
  assert.ok(years.includes(1990))
  assert.ok(years.includes(2026))
  assert.equal(years.includes(1989), false)
  assert.equal(years.includes(2027), false)
})

test('production taxonomy snapshot reports full hierarchy counts', () => {
  const stats = getVehicleTaxonomyStats()
  console.log('taxonomy counts', stats)
  assert.ok(stats.makes >= 160)
  assert.ok(stats.models >= 2600)
  assert.ok(stats.generations >= 7000)
  assert.ok(stats.engineVariants >= 30000)
})

test('make search uses production index and keeps important makes', () => {
  assert.equal(searchVehicleMakes('bmw')[0].name, 'BMW')
  assert.equal(searchVehicleMakes('toyota')[0].name, 'Toyota')
  assert.equal(searchVehicleMakes('skoda')[0].name, 'Škoda')
  assert.equal(searchVehicleMakes('citroen')[0].name, 'Citroën')
  assert.ok(searchVehicleMakes('mercedes').some((make) => make.name === 'Mercedes-Benz'))
  assert.equal(searchVehicleMakes('land rover')[0].name, 'Land Rover')
})

test('model search is scoped to lazy-loaded make chunks and case-insensitive', () => {
  const bmw = loadMake('bmw')
  const audi = loadMake('audi')
  const bmwResults = searchVehicleModels(bmw, 'x')
  const audiResults = searchVehicleModels(audi, 'x')
  assert.ok(bmwResults.some((model) => model.name === 'X3'))
  assert.equal(audiResults.some((model) => model.name === 'X3'), false)
})

test('prefix matches rank before substring matches', () => {
  assert.ok(rankVehicleText('BMW', 'bm') < rankVehicleText('Subaru', 'bm'))
  assert.ok(rankVehicleText('X3', 'x') < rankVehicleText('CX-5', 'x'))
})

test('model years are bounded by production metadata and 1990-2026 UI range', () => {
  const ford = loadMake('ford')
  const focus = searchVehicleModels(ford, 'Focus', { limit: 1 })[0]
  const years = getVehicleYears(ford, focus.id)
  assert.ok(years[0] <= 2026)
  assert.ok(years[years.length - 1] >= 1990)
  assert.equal(years.includes(1989), false)
})

test('BMW X3 2021 resolves generations and real engine variants', () => {
  const bmw = loadMake('bmw')
  const x3 = searchVehicleModels(bmw, 'X3', { limit: 1 })[0]
  const generations = getVehicleGenerations(bmw, x3.id, 2021)
  const variants = getVehicleEngineVariants(bmw, x3.id, 2021, generations.length === 1 ? generations[0].id : undefined)
  console.log('BMW X3', { generations: getVehicleModel(bmw, x3.id)?.generations.length, variants: getVehicleEngineVariants(bmw, x3.id).length })
  assert.ok(generations.length > 0)
  assert.ok(variants.length > 0)
  const diesel = searchVehicleEngineVariants(variants, '190', { limit: 20 }).find((variant) => variant.fuelType?.toLowerCase().includes('diesel'))
  assert.ok(diesel)
  assert.notEqual(mapEngineFuelToConsumerType(diesel?.fuelType), 'gasoline')
  assert.ok(formatEngineVariant(diesel).includes('л'))
})

test('Ford Focus 2020 and Ford Kuga 2021 expose engine variants from production snapshot', () => {
  const ford = loadMake('ford')
  const focus = searchVehicleModels(ford, 'Focus US', { limit: 1 })[0]
  const kuga = searchVehicleModels(ford, 'Kuga', { limit: 1 })[0]
  const focusVariants = getVehicleEngineVariants(ford, focus.id, 2020)
  const kugaVariants = getVehicleEngineVariants(ford, kuga.id, 2021)
  console.log('Ford variants', { focus: focusVariants.length, kuga: kugaVariants.length })
  assert.ok(focusVariants.length > 0)
  assert.ok(kugaVariants.length > 0)
})

test('Toyota RAV4 2021 keeps hybrid variants identifiable', () => {
  const toyota = loadMake('toyota')
  const rav4 = searchVehicleModels(toyota, 'RAV4', { limit: 1 })[0]
  const variants = getVehicleEngineVariants(toyota, rav4.id, 2021)
  console.log('Toyota RAV4 variants', variants.length)
  const hybrid = variants.find((variant) => mapEngineFuelToConsumerType(variant.fuelType) === 'hybrid')
  assert.ok(hybrid)
  assert.equal(mapEngineFuelToConsumerType(hybrid.fuelType), 'hybrid')
})

test('engine facts derive normalized calculator inputs where present', () => {
  const bmw = loadMake('bmw')
  const x3 = searchVehicleModels(bmw, 'X3', { limit: 1 })[0]
  const engine = getVehicleEngineVariants(bmw, x3.id, 2021).find((variant) => variant.displacementCc && variant.drivetrain)
  assert.ok(engine)
  assert.ok(engine.displacementCc)
  assert.ok(['front', 'rear', 'all', ''].includes(mapEngineDrivetrain(engine.drivetrain)))
  assert.ok(['gasoline', 'diesel', 'hybrid', 'electric', 'any'].includes(mapEngineFuelToConsumerType(engine.fuelType)))
})

test('fallback path remains possible for incomplete engine information', () => {
  const makeIds = ['bmw', 'ford', 'toyota', 'volkswagen', 'renault']
  const incomplete = makeIds
    .flatMap((makeId) => getVehicleModels(loadMake(makeId)))
    .flatMap((model) => model.generations.flatMap((generation) => generation.engines))
    .find((engine) => !engine.displacementCc || !engine.fuelType || !engine.drivetrain)
  assert.ok(incomplete)
  assert.equal(Boolean(findVehicleEngineVariant([incomplete], incomplete.id)), true)
})

test('legacy combined make/model query returns make and model query without fake taxonomy IDs', () => {
  const parsed = parseLegacyMakeModel('BMW X3')
  assert.equal(parsed.make?.name, 'BMW')
  assert.equal(parsed.modelQuery, 'X3')
})
