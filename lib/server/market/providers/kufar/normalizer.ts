import 'server-only'

import { configuredImportExchangeRates } from '@/lib/domain/calculators/import'
import { normalizeMarketPrice } from '@/lib/domain/market/fx'
import { buildObservationIdentity } from '@/lib/domain/market/identity'
import { factQuality } from '@/lib/domain/market/quality'
import type { MarketFactKey, MarketObservation, MarketObservationQuality } from '@/lib/domain/market/types'
import { enrichMarketObservationFromTaxonomy } from '../../enrichment/taxonomy'
import { KUFAR_PROVIDER_ID } from './config'
import type { KufarMappedVehicle, KufarRawAd, KufarRawAdParameter } from './types'

const fuelByValue: Record<string, string> = {
  '1': 'gasoline',
  '2': 'diesel',
  '3': 'gasoline lpg',
  '4': 'gasoline hybrid',
  '5': 'electric',
  '6': 'gasoline methane',
  '7': 'diesel hybrid',
}

const capacityByValue: Record<string, number | undefined> = {
  '6': 1400,
  '8': 1600,
  '10': 1800,
  '12': 2000,
  '170': 2500,
  '190': 3000,
  '200': 3200,
  '220': 4000,
  '230': undefined,
}

const gearboxByValue: Record<string, string> = {
  '1': 'automatic',
  '2': 'manual',
}

const autoGearboxByValue: Record<string, string> = {
  '1': 'automatic',
  '5': 'robot',
  '10': 'cvt',
}

const drivetrainByValue: Record<string, string> = {
  '1': 'front',
  '2': 'rear',
  '3': 'all',
}

export interface KufarNormalizationContext {
  mapping: KufarMappedVehicle
  observedAt: Date
}

export type KufarNormalizationResult =
  | { ok: true; observation: MarketObservation }
  | { ok: false; reason: string }

export function normalizeKufarAd(ad: KufarRawAd, context: KufarNormalizationContext): KufarNormalizationResult {
  const externalId = ad.ad_id === undefined || ad.ad_id === null ? undefined : String(ad.ad_id)
  const year = numberParam(ad.ad_parameters, 'regdate')
  const price = priceFromProviderCents(ad.price_byn)
  const sourceUrl = typeof ad.ad_link === 'string' && ad.ad_link.startsWith('https://') ? ad.ad_link : externalId ? `https://auto.kufar.by/vi/${externalId}` : undefined
  if (!externalId) return { ok: false, reason: 'missing_listing_id' }
  if (!year) return { ok: false, reason: 'missing_year' }
  if (!price) return { ok: false, reason: 'missing_price' }
  if (!sourceUrl) return { ok: false, reason: 'missing_source_url' }
  if (!isFullAskingPrice(ad)) return { ok: false, reason: 'not_full_asking_price' }

  const originalCurrency = 'BYN'
  const normalized = normalizeMarketPrice(price, originalCurrency, configuredImportExchangeRates)
  const fuelType = fuelTypeFromParams(ad.ad_parameters)
  const engineCapacityCc = fuelType === 'electric' ? undefined : capacityFromParams(ad.ad_parameters)
  const transmission = transmissionFromParams(ad.ad_parameters)
  const drivetrain = stringMappedParam(ad.ad_parameters, 'cars_drive', drivetrainByValue)
  const generation = generationFromParams(ad.ad_parameters)
  const observedAt = context.observedAt.toISOString()
  const mileageKm = numberParam(ad.ad_parameters, 'mileage')
  const quality = buildKufarQuality(ad, {
    generation,
    fuelType,
    engineCapacityCc,
    transmission,
    drivetrain,
    mileageKm,
    price,
    sourceUrl,
  })
  const id = buildObservationIdentity({
    providerId: KUFAR_PROVIDER_ID,
    externalId,
    make: context.mapping.make.label,
    model: context.mapping.model.label,
    generation,
    year,
    priceAmount: price,
    priceCurrency: originalCurrency,
    mileageKm,
    sourceUrl,
  })

  const observation: MarketObservation = {
      id,
      source: { providerId: KUFAR_PROVIDER_ID, externalId },
      vehicle: {
        make: context.mapping.make.label,
        model: context.mapping.model.label,
        generation,
        year,
        fuelType,
        engineCapacityCc,
        powerHp: numberParam(ad.ad_parameters, 'cars_engine_power'),
        drivetrain,
        transmission,
      },
      price: {
        originalAmount: price,
        originalCurrency,
        normalizedUsd: normalized.normalizedUsd,
        fxSnapshotDate: normalized.fxSnapshotDate,
      },
      mileageKm,
      sellerType: ad.company_ad ? 'dealer' : 'unknown',
      location: locationFromParams(ad.ad_parameters),
      sourceUrl,
      firstObservedAt: observedAt,
      lastObservedAt: observedAt,
      publishedAt: isoString(ad.list_time),
      quality,
  }

  return {
    ok: true,
    observation: enrichMarketObservationFromTaxonomy(observation),
  }
}

function isFullAskingPrice(ad: KufarRawAd) {
  const remunerationType = param(ad.ad_parameters, 'remuneration_type')?.v
  if (remunerationType !== undefined && String(remunerationType) !== '1') return false
  const subject = (ad.subject ?? '').toLowerCase()
  if (subject.includes('договор') || subject.includes('запчаст') || subject.includes('разбор')) return false
  return true
}

function param(parameters: KufarRawAdParameter[] | undefined, name: string) {
  return parameters?.find((parameter) => parameter.p === name)
}

function numberParam(parameters: KufarRawAdParameter[] | undefined, name: string) {
  const value = param(parameters, name)?.v
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : undefined
}

function stringMappedParam(parameters: KufarRawAdParameter[] | undefined, name: string, dictionary: Record<string, string>) {
  const value = param(parameters, name)?.v
  if (value === undefined || value === null) return undefined
  return dictionary[String(value)]
}

function fuelTypeFromParams(parameters: KufarRawAdParameter[] | undefined) {
  return stringMappedParam(parameters, 'cars_engine', fuelByValue)
}

function capacityFromParams(parameters: KufarRawAdParameter[] | undefined) {
  const parameter = param(parameters, 'cars_capacity')
  const value = parameter?.v
  if (value === undefined || value === null) return undefined
  return capacityByValue[String(value)] ?? capacityFromLabel(parameter?.vl)
}

function transmissionFromParams(parameters: KufarRawAdParameter[] | undefined) {
  return stringMappedParam(parameters, 'cars_autogearbox', autoGearboxByValue) ??
    stringMappedParam(parameters, 'cars_gearbox', gearboxByValue)
}

function generationFromParams(parameters: KufarRawAdParameter[] | undefined) {
  const value = param(parameters, 'cars_gen_v2')?.vl
  return generationCode(value)
}

function generationCode(value?: string) {
  if (typeof value !== 'string' || !value.trim()) return undefined
  const inParentheses = value.match(/\(([A-ZА-Я0-9/]+)\)/i)?.[1]
  if (inParentheses) return inParentheses.split('/')[0]?.trim()
  const known = value.match(/\b[A-ZА-Я]{0,3}\d{1,3}[A-ZА-Я]{0,2}\b/i)?.[0]
  return known?.toUpperCase()
}

function locationFromParams(parameters: KufarRawAdParameter[] | undefined) {
  const region = param(parameters, 'region')?.vl
  const area = param(parameters, 'area')?.vl
  return [area, region].filter(Boolean).join(', ') || undefined
}

function priceFromProviderCents(value: string | number | undefined) {
  const number = Number(value)
  if (!Number.isFinite(number) || number <= 0) return undefined
  return Math.round(number) / 100
}

function isoString(value: unknown) {
  if (typeof value !== 'string') return undefined
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined
}

function capacityFromLabel(value?: string) {
  if (!value) return undefined
  const liters = value.match(/(\d+(?:[,.]\d+)?)\s*(?:л|l)\b/i)?.[1]
  if (liters) return Math.round(Number(liters.replace(',', '.')) * 1000)
  const cc = value.match(/\b(\d{3,5})\s*(?:cc|см|куб)/i)?.[1]
  if (cc) {
    const number = Number(cc)
    return Number.isFinite(number) && number > 0 ? number : undefined
  }
  return undefined
}

function buildKufarQuality(ad: KufarRawAd, facts: {
  generation?: string
  fuelType?: string
  engineCapacityCc?: number
  transmission?: string
  drivetrain?: string
  mileageKm?: number
  price: number
  sourceUrl: string
}): MarketObservationQuality {
  const quality: MarketObservationQuality = {
    facts: {
      make: factQuality('normalized', { source: 'kufar.search_context' }),
      model: factQuality('normalized', { source: 'kufar.search_context' }),
      year: factFromParam(ad.ad_parameters, 'regdate', facts.generation !== undefined || numberParam(ad.ad_parameters, 'regdate') !== undefined),
      generation: facts.generation ? factFromParam(ad.ad_parameters, 'cars_gen_v2', true) : unknownFact(ad.ad_parameters, 'cars_gen_v2', 'missing_generation'),
      fuel: facts.fuelType ? factFromParam(ad.ad_parameters, 'cars_engine', true) : unknownFact(ad.ad_parameters, 'cars_engine', 'missing_or_unrecognized_fuel'),
      engineCapacity: facts.engineCapacityCc !== undefined
        ? factFromParam(ad.ad_parameters, 'cars_capacity', true)
        : facts.fuelType === 'electric'
          ? factQuality('unknown', { source: 'kufar.ad_parameters.cars_capacity', reason: 'electric_vehicle_no_displacement' })
          : unknownFact(ad.ad_parameters, 'cars_capacity', 'missing_or_unrecognized_capacity'),
      power: numberParam(ad.ad_parameters, 'cars_engine_power') !== undefined
        ? factFromParam(ad.ad_parameters, 'cars_engine_power', true)
        : unknownFact(ad.ad_parameters, 'cars_engine_power', 'missing_power'),
      drivetrain: facts.drivetrain ? factFromParam(ad.ad_parameters, 'cars_drive', true) : unknownFact(ad.ad_parameters, 'cars_drive', 'missing_or_unrecognized_drivetrain'),
      transmission: facts.transmission
        ? factQuality('normalized', {
          source: param(ad.ad_parameters, 'cars_autogearbox') ? 'kufar.ad_parameters.cars_autogearbox' : 'kufar.ad_parameters.cars_gearbox',
          rawValue: rawValue(param(ad.ad_parameters, 'cars_autogearbox') ?? param(ad.ad_parameters, 'cars_gearbox')),
        })
        : factQuality('unknown', { reason: hasAnyParam(ad.ad_parameters, ['cars_autogearbox', 'cars_gearbox']) ? 'unrecognized_transmission' : 'missing_transmission' }),
      mileage: facts.mileageKm !== undefined ? factFromParam(ad.ad_parameters, 'mileage', true) : unknownFact(ad.ad_parameters, 'mileage', 'missing_or_invalid_mileage'),
      price: factQuality('normalized', { source: 'kufar.price_byn', rawValue: String(ad.price_byn ?? '') }),
      currency: factQuality('normalized', { source: 'kufar.price_byn', rawValue: 'BYN' }),
      location: factsFromLocation(ad.ad_parameters),
      publishedAt: isoString(ad.list_time)
        ? factQuality('normalized', { source: 'kufar.list_time', rawValue: ad.list_time })
        : factQuality('unknown', { source: 'kufar.list_time', reason: ad.list_time ? 'invalid_publication_time' : 'missing_publication_time' }),
    },
    flags: [],
    enrichment: {
      taxonomyEngineResolution: 'not_evaluated',
      taxonomyEngineCandidateCount: 0,
      taxonomyGenerationResolution: 'not_evaluated',
      taxonomyGenerationCandidateCount: 0,
    },
  }
  addFlagForUnknown(quality, 'power', 'missing_power')
  addFlagForUnknown(quality, 'generation', 'missing_generation')
  addFlagForUnknown(quality, 'engineCapacity', 'missing_capacity')
  addFlagForUnknown(quality, 'drivetrain', 'missing_drivetrain')
  addFlagForUnknown(quality, 'transmission', 'missing_transmission')
  addFlagForUnknown(quality, 'fuel', 'unrecognized_fuel')
  return quality
}

function factFromParam(parameters: KufarRawAdParameter[] | undefined, name: string, known: boolean) {
  const parameter = param(parameters, name)
  return known
    ? factQuality('normalized', { source: `kufar.ad_parameters.${name}`, rawValue: rawValue(parameter) })
    : unknownFact(parameters, name, `missing_${name}`)
}

function unknownFact(parameters: KufarRawAdParameter[] | undefined, name: string, fallbackReason: string) {
  const parameter = param(parameters, name)
  return factQuality('unknown', {
    source: `kufar.ad_parameters.${name}`,
    rawValue: rawValue(parameter),
    reason: parameter ? fallbackReason.replace('missing_or_', 'unrecognized_') : fallbackReason,
  })
}

function factsFromLocation(parameters: KufarRawAdParameter[] | undefined) {
  return locationFromParams(parameters)
    ? factQuality('normalized', { source: 'kufar.ad_parameters.area_region' })
    : factQuality('unknown', { source: 'kufar.ad_parameters.area_region', reason: 'missing_location' })
}

function hasAnyParam(parameters: KufarRawAdParameter[] | undefined, names: string[]) {
  return names.some((name) => param(parameters, name))
}

function rawValue(parameter: KufarRawAdParameter | undefined) {
  if (!parameter) return undefined
  return String(parameter.vl ?? parameter.v ?? '')
}

function addFlagForUnknown(quality: MarketObservationQuality, fact: MarketFactKey, flag: string) {
  if (quality.facts[fact]?.origin === 'unknown') quality.flags?.push(flag)
}
