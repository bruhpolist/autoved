import 'server-only'

import fs from 'node:fs'
import path from 'node:path'
import { buildVehicleMarketQuery } from '@/lib/domain/market/query'
import { buildMarketDebugDiagnostics } from '@/lib/domain/market/diagnostics'
import { observationToListing } from '@/lib/domain/market/identity'
import { InMemoryMarketObservationRepository, type MarketObservationRepository } from '@/lib/domain/market/observation-repository'
import type { SellerVehicleInput } from '@/lib/domain/sell/types'
import type { VehicleGeneration, VehicleMakeDetail, VehicleModel } from '@/lib/domain/vehicles/taxonomy/types'
import { evaluateVehicleMarketForRequest } from './valuation-orchestrator'
import { getEnabledMarketSearchProviders } from './providers/registry'
import type { MarketSearchProvider } from './providers/types'
import { getKufarProviderConfig } from './providers/kufar/config'
import { KufarMarketSearchProvider } from './providers/kufar/provider'
import { clearKufarCache } from './providers/kufar/client'

export interface MarketCalibrationPreset {
  id: string
  label: string
  makeId: string
  modelName: string
  year: number
  mileageKm: number
  preferredEngineIds?: string[]
}

export interface MarketCalibrationEngineOption {
  id: string
  label: string
  fuelType?: string
  displacementCc?: number
  powerHp?: number
  drivetrain?: string
  transmission?: string
  generationId: string
  generationName: string
  yearStart?: number
  yearEnd?: number
}

export interface MarketCalibrationRunResult {
  preset: MarketCalibrationPreset
  target: SellerVehicleInput
  canonicalQuery: NonNullable<ReturnType<typeof buildVehicleMarketQuery>>
  providerEnabled: boolean
  storedObservationCount: number
  liveObservationCount: number
  deduplicatedObservationCount: number
  providerDiagnostics: Awaited<ReturnType<typeof evaluateVehicleMarketForRequest>>['diagnostics']['providers']
  valuation: Awaited<ReturnType<typeof evaluateVehicleMarketForRequest>>['valuation']
  debug: ReturnType<typeof buildMarketDebugDiagnostics>
}

export interface MarketConvergencePoint {
  budget: number
  result: MarketCalibrationRunResult
  finalSampleIds: string[]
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
}

export interface MarketConvergenceResult {
  presetId: string
  engineVariantId?: string
  mileageKm: number
  budgets: number[]
  points: MarketConvergencePoint[]
}

export const marketCalibrationPresets: MarketCalibrationPreset[] = [
  { id: 'bmw-x5-2016', label: 'BMW X5 2016', makeId: 'bmw', modelName: 'X5', year: 2016, mileageKm: 150000, preferredEngineIds: [
    'none',
    'bmw-x5-x5-2014-xdrive30d-8at-awd-258-hp',
    'bmw-x5-x5-2014-xdrive40d-8at-awd-313-hp',
    'bmw-x5-x5-2014-xdrivem50d-8at-awd-381-hp',
    'bmw-x5-x5-2014-xdrive35i-8at-awd-306-hp',
    'bmw-x5-x5-2014-xdrive50i-8at-awd-450-hp',
  ] },
  { id: 'bmw-x5-2020', label: 'BMW X5 2020', makeId: 'bmw', modelName: 'X5', year: 2020, mileageKm: 120000 },
  { id: 'toyota-rav4-2020', label: 'Toyota RAV4 2020', makeId: 'toyota', modelName: 'RAV4', year: 2020, mileageKm: 100000 },
  { id: 'vw-tiguan-2020', label: 'Volkswagen Tiguan 2020', makeId: 'volkswagen', modelName: 'Tiguan', year: 2020, mileageKm: 90000 },
  { id: 'vw-passat-2020', label: 'Volkswagen Passat 2020', makeId: 'volkswagen', modelName: 'Passat', year: 2020, mileageKm: 180000 },
  { id: 'skoda-octavia-2020', label: 'Skoda Octavia 2020', makeId: 'skoda', modelName: 'Octavia', year: 2020, mileageKm: 90000 },
  { id: 'audi-a6-2020', label: 'Audi A6 2020', makeId: 'audi', modelName: 'A6', year: 2020, mileageKm: 130000 },
  { id: 'nissan-qashqai-2020', label: 'Nissan Qashqai 2020', makeId: 'nissan', modelName: 'Qashqai', year: 2020, mileageKm: 80000 },
]

export function getMarketCalibrationPreset(id: string) {
  return marketCalibrationPresets.find((preset) => preset.id === id)
}

export function getMarketCalibrationEngineOptions(preset: MarketCalibrationPreset) {
  const detail = loadVehicleMakeDetail(preset.makeId)
  const model = findModel(detail, preset.modelName)
  if (!model) return []
  return model.generations
    .filter((generation) => generationMatchesYear(generation, preset.year))
    .flatMap((generation) => generation.engines.map((engine) => ({
      id: engine.id,
      label: engine.label,
      fuelType: engine.fuelType,
      displacementCc: engine.displacementCc,
      powerHp: engine.powerHp,
      drivetrain: engine.drivetrain,
      transmission: engine.transmission,
      generationId: generation.id,
      generationName: generation.name,
      yearStart: generation.yearStart,
      yearEnd: generation.yearEnd,
    } satisfies MarketCalibrationEngineOption)))
}

export async function runMarketCalibrationTarget({
  presetId,
  engineVariantId,
  mileageKm,
  repository = new InMemoryMarketObservationRepository(),
  providers = getEnabledMarketSearchProviders(),
}: {
  presetId: string
  engineVariantId?: string
  mileageKm?: number
  repository?: MarketObservationRepository
  providers?: MarketSearchProvider[]
}): Promise<MarketCalibrationRunResult> {
  const preset = getMarketCalibrationPreset(presetId)
  if (!preset) throw new Error(`Unknown market calibration preset: ${presetId}`)

  const target = buildSellerVehicleTarget(preset, engineVariantId, mileageKm)
  const canonicalQuery = buildVehicleMarketQuery(target, { mileageKm: mileageKm ?? preset.mileageKm })
  if (!canonicalQuery) throw new Error(`Could not build market query for ${presetId}`)

  const storedBefore = await repository.search(canonicalQuery).catch(() => [])
  const { valuation, diagnostics } = await evaluateVehicleMarketForRequest(canonicalQuery, {
    repository,
    providers,
    now: new Date(),
  })
  const storedAfter = await repository.search(canonicalQuery).catch(() => [])
  const listings = storedAfter.map(observationToListing)
  const debug = buildMarketDebugDiagnostics(canonicalQuery, listings, valuation)

  return {
    preset,
    target,
    canonicalQuery,
    providerEnabled: providers.length > 0,
    storedObservationCount: storedBefore.length,
    liveObservationCount: diagnostics.providers.reduce((sum, provider) => sum + provider.normalizedCount, 0),
    deduplicatedObservationCount: storedAfter.length,
    providerDiagnostics: diagnostics.providers,
    valuation,
    debug,
  }
}

export async function runMarketConvergenceMatrix({
  presetId,
  engineVariantId,
  mileageKm,
  budgets = [8, 16, 24, 32, 48],
  clearCacheBetweenRuns = true,
}: {
  presetId: string
  engineVariantId?: string
  mileageKm?: number
  budgets?: number[]
  clearCacheBetweenRuns?: boolean
}): Promise<MarketConvergenceResult> {
  const preset = getMarketCalibrationPreset(presetId)
  if (!preset) throw new Error(`Unknown market calibration preset: ${presetId}`)
  const effectiveMileage = mileageKm ?? preset.mileageKm
  const points: MarketConvergencePoint[] = []
  let previous: MarketConvergencePoint | undefined

  for (const budget of budgets) {
    if (clearCacheBetweenRuns) clearKufarCache()
    const provider = new KufarMarketSearchProvider({
      ...getKufarProviderConfig(),
      candidateTarget: budget,
    })
    const result = await runMarketCalibrationTarget({
      presetId,
      engineVariantId,
      mileageKm: effectiveMileage,
      repository: new InMemoryMarketObservationRepository(),
      providers: [provider],
    })
    const point: MarketConvergencePoint = {
      budget,
      result,
      finalSampleIds: finalSampleIds(result),
      overlapWithPrevious: previous ? overlap(previous.finalSampleIds, finalSampleIds(result)) : undefined,
      movementFromPrevious: previous ? valuationMovement(previous.result, result) : undefined,
    }
    points.push(point)
    previous = point
  }

  return {
    presetId,
    engineVariantId,
    mileageKm: effectiveMileage,
    budgets,
    points,
  }
}

export function buildSellerVehicleTarget(preset: MarketCalibrationPreset, engineVariantId?: string, mileageKm?: number): SellerVehicleInput {
  const detail = loadVehicleMakeDetail(preset.makeId)
  const model = findModel(detail, preset.modelName)
  const generation = model?.generations.find((candidate) => generationMatchesYear(candidate, preset.year))
  const engine = engineVariantId && engineVariantId !== 'none'
    ? generation?.engines.find((candidate) => candidate.id === engineVariantId)
    : undefined

  return {
    makeId: detail.make.id,
    makeName: detail.make.name,
    modelId: model?.id,
    modelName: model?.name ?? preset.modelName,
    vehicleYear: preset.year,
    generationId: generation?.id,
    generationName: generation ? formatGenerationLabel(generation) : undefined,
    engineVariantId: engine?.id,
    engineLabel: engine?.label,
    fuelType: engine?.fuelType,
    engineCapacityCc: engine?.displacementCc,
    powerHp: engine?.powerHp,
    drivetrain: engine?.drivetrain,
    transmission: engine?.transmission,
    mileageKm: mileageKm ?? preset.mileageKm,
  }
}

function loadVehicleMakeDetail(makeId: string): VehicleMakeDetail {
  const filePath = path.join(process.cwd(), 'public', 'vehicle-taxonomy', `${makeId}.json`)
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as VehicleMakeDetail
}

function findModel(detail: VehicleMakeDetail, modelName: string): VehicleModel | undefined {
  const normalized = normalize(modelName)
  return detail.make.models.find((model) => normalize(model.name) === normalized)
}

function generationMatchesYear(generation: VehicleGeneration, year: number) {
  return (!generation.yearStart || generation.yearStart <= year) && (!generation.yearEnd || year <= generation.yearEnd)
}

function formatGenerationLabel(generation: VehicleGeneration) {
  const years = [generation.yearStart, generation.yearEnd].every(Boolean)
    ? `${generation.yearStart}–${generation.yearEnd}`
    : generation.yearStart
      ? `${generation.yearStart}–н.в.`
      : undefined
  return [generation.name, years].filter(Boolean).join(' · ')
}

function normalize(value?: string) {
  return (value ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim()
}

function finalSampleIds(result: MarketCalibrationRunResult) {
  return result.debug.rows
    .filter((row) => row.classification.finalSample)
    .map((row) => row.id)
    .sort((a, b) => a.localeCompare(b))
}

function overlap(previousIds: string[], currentIds: string[]) {
  const previous = new Set(previousIds)
  const current = new Set(currentIds)
  const intersection = [...current].filter((id) => previous.has(id)).length
  const union = new Set([...previous, ...current]).size
  return {
    intersection,
    onlyPrevious: previous.size - intersection,
    onlyCurrent: current.size - intersection,
    jaccard: union ? Math.round((intersection / union) * 1000) / 1000 : 0,
  }
}

function valuationMovement(previous: MarketCalibrationRunResult, current: MarketCalibrationRunResult) {
  const previousAvailable = previous.valuation.status === 'available' ? previous.valuation : undefined
  const currentAvailable = current.valuation.status === 'available' ? current.valuation : undefined
  return {
    medianUsd: previousAvailable && currentAvailable ? currentAvailable.median - previousAvailable.median : undefined,
    rangeLowUsd: previousAvailable && currentAvailable ? currentAvailable.range.low - previousAvailable.range.low : undefined,
    rangeHighUsd: previousAvailable && currentAvailable ? currentAvailable.range.high - previousAvailable.range.high : undefined,
    confidenceChanged: previousAvailable?.confidence !== currentAvailable?.confidence,
  }
}
