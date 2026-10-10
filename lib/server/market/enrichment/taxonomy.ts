import 'server-only'

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { factQuality } from '@/lib/domain/market/quality'
import type { MarketObservation } from '@/lib/domain/market/types'
import { getVehicleMakes, generationMatchesYear, mapEngineDrivetrain } from '@/lib/domain/vehicles/taxonomy/repository'
import { normalizeVehicleSearchText } from '@/lib/domain/vehicles/taxonomy/normalize'
import type { VehicleEngineVariant, VehicleGeneration, VehicleMakeDetail, VehicleModel } from '@/lib/domain/vehicles/taxonomy/types'

const makeDetailCache = new Map<string, VehicleMakeDetail | undefined>()

export function enrichMarketObservationFromTaxonomy(observation: MarketObservation): MarketObservation {
  const makeDetail = loadMakeDetailByName(observation.vehicle.make)
  const model = findModel(makeDetail, observation.vehicle.model)
  const yearGenerations = model?.generations.filter((generation) => generationMatchesYear(generation, observation.vehicle.year)) ?? []
  const quality = cloneQuality(observation)

  if (!observation.vehicle.generation) {
    if (yearGenerations.length === 1) {
      const generationCode = generationCodeFromTaxonomy(yearGenerations[0])
      if (generationCode) {
        observation = {
          ...observation,
          vehicle: { ...observation.vehicle, generation: generationCode },
        }
        quality.facts.generation = factQuality('derived_structured', {
          source: 'vehicle_taxonomy.year_unique_generation',
          reason: 'taxonomy_generation_unique_for_listing_year',
        })
      } else {
        quality.facts.generation = factQuality('unknown', {
          reason: 'taxonomy_generation_unique_but_no_canonical_code',
        })
      }
      quality.enrichment = {
        ...quality.enrichment,
        taxonomyGenerationResolution: 'unique',
        taxonomyGenerationCandidateCount: 1,
      }
    } else {
      quality.facts.generation = factQuality('unknown', {
        reason: yearGenerations.length > 1 ? `taxonomy_generation_ambiguous:${yearGenerations.length}` : 'taxonomy_generation_unresolved',
      })
      quality.enrichment = {
        ...quality.enrichment,
        taxonomyGenerationResolution: yearGenerations.length > 1 ? 'ambiguous' : 'unresolved',
        taxonomyGenerationCandidateCount: yearGenerations.length,
      }
    }
  } else {
    quality.enrichment = {
      ...quality.enrichment,
      taxonomyGenerationResolution: 'not_evaluated',
      taxonomyGenerationCandidateCount: 0,
    }
  }

  const engineCandidates = compatibleEngineCandidates(observation, yearGenerations)
  const canEvaluateEngine = Boolean(observation.vehicle.fuelType && observation.vehicle.engineCapacityCc)
  if (!canEvaluateEngine) {
    quality.enrichment = {
      ...quality.enrichment,
      taxonomyEngineResolution: 'not_evaluated',
      taxonomyEngineCandidateCount: 0,
    }
  } else if (engineCandidates.length === 1) {
    const engine = engineCandidates[0]
    const nextVehicle = { ...observation.vehicle }
    if (nextVehicle.powerHp === undefined && engine.powerHp !== undefined) {
      nextVehicle.powerHp = engine.powerHp
      quality.facts.power = factQuality('derived_structured', {
        source: 'vehicle_taxonomy.unique_engine_candidate',
        reason: 'taxonomy_engine_unique_for_listing_facts',
      })
    }
    if (!nextVehicle.drivetrain) {
      const drivetrain = mapEngineDrivetrain(engine.drivetrain)
      if (drivetrain) {
        nextVehicle.drivetrain = drivetrain
        quality.facts.drivetrain = factQuality('derived_structured', {
          source: 'vehicle_taxonomy.unique_engine_candidate',
          reason: 'taxonomy_engine_unique_for_listing_facts',
        })
      }
    }
    if (!nextVehicle.transmission) {
      const transmission = canonicalTransmission(engine.transmission)
      if (transmission) {
        nextVehicle.transmission = transmission
        quality.facts.transmission = factQuality('derived_structured', {
          source: 'vehicle_taxonomy.unique_engine_candidate',
          reason: 'taxonomy_engine_unique_for_listing_facts',
        })
      }
    }
    observation = { ...observation, vehicle: nextVehicle }
    quality.enrichment = {
      ...quality.enrichment,
      taxonomyEngineResolution: 'unique',
      taxonomyEngineCandidateCount: 1,
    }
  } else {
    const reason = engineCandidates.length > 1 ? `taxonomy_engine_ambiguous:${engineCandidates.length}` : 'taxonomy_engine_unresolved'
    if (observation.vehicle.powerHp === undefined) quality.facts.power = factQuality('unknown', { reason })
    quality.enrichment = {
      ...quality.enrichment,
      taxonomyEngineResolution: engineCandidates.length > 1 ? 'ambiguous' : 'unresolved',
      taxonomyEngineCandidateCount: engineCandidates.length,
    }
  }

  return { ...observation, quality }
}

function compatibleEngineCandidates(observation: MarketObservation, generations: VehicleGeneration[]) {
  if (!observation.vehicle.fuelType || observation.vehicle.engineCapacityCc === undefined) return []
  const candidates = generations.flatMap((generation) => generation.engines)
  return candidates.filter((engine) => engineCompatibleWithObservation(engine, observation))
}

function engineCompatibleWithObservation(engine: VehicleEngineVariant, observation: MarketObservation) {
  const fuel = canonicalFuel(engine.fuelType)
  if (!fuel || fuel !== canonicalFuel(observation.vehicle.fuelType)) return false
  if (engine.displacementCc === undefined || observation.vehicle.engineCapacityCc === undefined) return false
  if (Math.abs(engine.displacementCc - observation.vehicle.engineCapacityCc) > 125) return false

  const observedDrivetrain = observation.vehicle.drivetrain
  const engineDrivetrain = mapEngineDrivetrain(engine.drivetrain)
  if (observedDrivetrain && engineDrivetrain && observedDrivetrain !== engineDrivetrain) return false

  const observedTransmission = observation.vehicle.transmission
  const engineTransmission = canonicalTransmission(engine.transmission)
  if (observedTransmission && engineTransmission && observedTransmission !== engineTransmission) return false

  return true
}

function loadMakeDetailByName(makeName: string) {
  const normalized = normalizeVehicleSearchText(makeName)
  const make = getVehicleMakes().find((candidate) => normalizeVehicleSearchText(candidate.name) === normalized)
  if (!make) return undefined
  if (makeDetailCache.has(make.id)) return makeDetailCache.get(make.id)
  const path = join(process.cwd(), 'public', 'vehicle-taxonomy', `${make.id}.json`)
  if (!existsSync(path)) {
    makeDetailCache.set(make.id, undefined)
    return undefined
  }
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as VehicleMakeDetail
  makeDetailCache.set(make.id, parsed)
  return parsed
}

function findModel(makeDetail: VehicleMakeDetail | undefined, modelName: string): VehicleModel | undefined {
  const normalized = normalizeVehicleSearchText(modelName)
  return makeDetail?.make.models.find((model) => normalizeVehicleSearchText(model.name) === normalized)
}

function generationCodeFromTaxonomy(generation: VehicleGeneration) {
  const match = generation.name.match(/\(([^)]+)\)/)?.[1]
  if (match && !/^\d{4}$/.test(match.trim())) return match.trim()
  return undefined
}

function canonicalFuel(value?: string) {
  const normalized = normalizeVehicleSearchText(value ?? '')
  if (!normalized) return undefined
  if (normalized.includes('electric')) return 'electric'
  if (normalized.includes('hybrid') && normalized.includes('diesel')) return 'diesel hybrid'
  if (normalized.includes('hybrid') && normalized.includes('gasoline')) return 'gasoline hybrid'
  if (normalized.includes('diesel')) return 'diesel'
  if (normalized.includes('gasoline') || normalized.includes('petrol')) return 'gasoline'
  return normalized
}

function canonicalTransmission(value?: string) {
  const normalized = normalizeVehicleSearchText(value ?? '')
  if (!normalized) return undefined
  if (normalized.includes('cvt')) return 'cvt'
  if (normalized.includes('robot') || normalized.includes('dct')) return 'robot'
  if (normalized.includes('manual')) return 'manual'
  if (normalized.includes('automatic') || normalized.includes('steptronic') || normalized.includes('at')) return 'automatic'
  return undefined
}

function cloneQuality(observation: MarketObservation) {
  return {
    facts: { ...(observation.quality?.facts ?? {}) },
    flags: [...(observation.quality?.flags ?? [])],
    enrichment: { ...(observation.quality?.enrichment ?? {}) },
  }
}
