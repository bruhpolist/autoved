import { observationToListing } from '@/lib/domain/market/identity'
import { summarizeFactCoverage, summarizeTaxonomyEnrichment } from '@/lib/domain/market/quality'
import type { MarketObservation } from '@/lib/domain/market/types'
import type { MarketProviderDiagnostics } from '../types'
import type { KufarRawAd, KufarRawAdParameter } from './types'

type AuditFact = {
  fact: string
  providerField: string
  destination: string
  meaning: string
  isProviderKnown: (ad: KufarRawAd) => boolean
  example: (ad: KufarRawAd) => string | undefined
}

const auditFacts: AuditFact[] = [
  fact('make', 'search params cbnd2 / mapping', 'MarketObservation.vehicle.make', 'brand constrained by provider search context', () => true, () => undefined),
  fact('model', 'search params cmdl2 / mapping', 'MarketObservation.vehicle.model', 'model constrained by provider search context', () => true, () => undefined),
  fact('year', 'ad_parameters.regdate', 'MarketObservation.vehicle.year', 'registration/model year', (ad) => hasParam(ad, 'regdate'), (ad) => paramValue(ad, 'regdate')),
  fact('generation', 'ad_parameters.cars_gen_v2', 'MarketObservation.vehicle.generation', 'provider generation label/code when present', (ad) => hasParam(ad, 'cars_gen_v2'), (ad) => paramValue(ad, 'cars_gen_v2')),
  fact('fuel', 'ad_parameters.cars_engine', 'MarketObservation.vehicle.fuelType', 'fuel / propulsion enum', (ad) => hasParam(ad, 'cars_engine'), (ad) => paramValue(ad, 'cars_engine')),
  fact('engineCapacity', 'ad_parameters.cars_capacity', 'MarketObservation.vehicle.engineCapacityCc', 'engine displacement enum/label', (ad) => hasParam(ad, 'cars_capacity'), (ad) => paramValue(ad, 'cars_capacity')),
  fact('power', 'ad_parameters.cars_engine_power', 'MarketObservation.vehicle.powerHp', 'engine power if provider returns it', (ad) => hasParam(ad, 'cars_engine_power'), (ad) => paramValue(ad, 'cars_engine_power')),
  fact('drivetrain', 'ad_parameters.cars_drive', 'MarketObservation.vehicle.drivetrain', 'drive layout enum', (ad) => hasParam(ad, 'cars_drive'), (ad) => paramValue(ad, 'cars_drive')),
  fact('transmission', 'ad_parameters.cars_gearbox / cars_autogearbox', 'MarketObservation.vehicle.transmission', 'gearbox family and automatic subtype', (ad) => hasParam(ad, 'cars_gearbox') || hasParam(ad, 'cars_autogearbox'), (ad) => paramValue(ad, 'cars_autogearbox') ?? paramValue(ad, 'cars_gearbox')),
  fact('mileage', 'ad_parameters.mileage', 'MarketObservation.mileageKm', 'odometer in kilometers', (ad) => hasParam(ad, 'mileage'), (ad) => paramValue(ad, 'mileage')),
  fact('price', 'price_byn', 'MarketObservation.price.originalAmount', 'asking price in BYN cents', (ad) => ad.price_byn !== undefined, (ad) => String(ad.price_byn ?? '')),
  fact('currency', 'price_byn', 'MarketObservation.price.originalCurrency', 'provider price currency currently BYN', (ad) => ad.price_byn !== undefined, () => 'BYN'),
  fact('location', 'ad_parameters.area / region', 'MarketObservation.location', 'public listing location', (ad) => hasParam(ad, 'area') || hasParam(ad, 'region'), (ad) => [paramValue(ad, 'area'), paramValue(ad, 'region')].filter(Boolean).join(', ') || undefined),
  fact('publishedAt', 'list_time', 'MarketObservation.publishedAt', 'listing publication/update timestamp', (ad) => typeof ad.list_time === 'string', (ad) => ad.list_time),
]

export class KufarFieldAuditCollector {
  private readonly rawAds: KufarRawAd[] = []

  observeRaw(ad: KufarRawAd) {
    this.rawAds.push(ad)
  }

  build(observations: MarketObservation[]): NonNullable<MarketProviderDiagnostics['fieldAudit']> {
    const listings = observations.map(observationToListing)
    const coverage = summarizeFactCoverage(listings)
    const coverageByFact = new Map(coverage.map((row) => [row.fact, row]))
    return {
      rawObservationCount: this.rawAds.length,
      normalizedObservationCount: observations.length,
      fields: auditFacts.map((item) => {
        const row = coverageByFact.get(item.fact as never)
        return {
          fact: item.fact,
          providerField: item.providerField,
          example: this.rawAds.map(item.example).find(Boolean),
          providerKnown: this.rawAds.filter(item.isProviderKnown).length,
          normalized: row?.normalized ?? 0,
          derived: row?.derived ?? 0,
          unknown: row?.unknown ?? 0,
          destination: item.destination,
          meaning: item.meaning,
        }
      }),
      taxonomyEnrichment: summarizeTaxonomyEnrichment(listings),
    }
  }
}

function fact(
  fact: string,
  providerField: string,
  destination: string,
  meaning: string,
  isProviderKnown: AuditFact['isProviderKnown'],
  example: AuditFact['example']
): AuditFact {
  return { fact, providerField, destination, meaning, isProviderKnown, example }
}

function hasParam(ad: KufarRawAd, name: string) {
  return Boolean(findParam(ad.ad_parameters, name))
}

function paramValue(ad: KufarRawAd, name: string) {
  const parameter = findParam(ad.ad_parameters, name)
  const value = parameter?.vl ?? parameter?.v
  return value === undefined || value === null ? undefined : String(value)
}

function findParam(parameters: KufarRawAdParameter[] | undefined, name: string) {
  return parameters?.find((parameter) => parameter.p === name)
}
