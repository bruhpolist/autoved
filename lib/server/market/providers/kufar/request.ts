import 'server-only'

import type { VehicleMarketQuery } from '@/lib/domain/market/types'
import type { KufarMappedVehicle, KufarProviderConfig, KufarSearchPass, KufarSearchRequest } from './types'
import {marketYearRange} from '@/lib/domain/market/filters'

const verifiedBaseParams = {
  lang: 'ru',
  cat: '2010',
  sort: 'lst.d',
  cur: 'BYR',
}

const fuelToKufar: Record<string, string> = {
  gasoline: '1',
  diesel: '2',
  'gasoline lpg': '3',
  'gasoline methane': '6',
  'gasoline hybrid': '4',
  electric: '5',
  'diesel hybrid': '7',
}

const capacityToKufar: Record<number, string> = {
  1600: '8',
  1800: '10',
  2000: '12',
  2500: '170',
  3000: '190',
  3200: '200',
  4000: '220',
}

const transmissionToKufar: Record<string, string> = {
  automatic: '1',
  manual: '2',
}

const drivetrainToKufar: Record<string, string> = {
  front: '1',
  rear: '2',
  all: '3',
  awd: '3',
}

export function buildKufarSearchRequests(
  query: VehicleMarketQuery,
  mapping: KufarMappedVehicle,
  pass: KufarSearchPass,
  config: KufarProviderConfig
): KufarSearchRequest[] {
  const strict=query.matchMode==='strict',range=marketYearRange(query)
  return (strict?[query.year]:yearsForPass(query.year, pass)).map((year) => {
    const params = new URLSearchParams({
      ...verifiedBaseParams,
      size: String(config.pageSize),
      cbnd2: mapping.make.value,
      cmdl2: mapping.model.value,
      rgd: strict?(range.from===range.to?String(range.from):`r:${range.from},${range.to}`):String(year),
    })

    if (pass === 'strong') {
      const fuel = query.engine?.fuelType ? fuelToKufar[query.engine.fuelType] : undefined
      if (fuel) params.set('cre', fuel)
      const capacity = strict&&query.engine?.engineCapacityCc?capacityToKufar[Math.round(query.engine.engineCapacityCc/100)*100]:capacityValue(query.engine?.engineCapacityCc)
      if (capacity && query.engine?.fuelType !== 'electric') params.set('crca', capacity)
      const transmission = query.transmission ? transmissionToKufar[query.transmission] : undefined
      if (transmission) params.set('crg', transmission)
      const drivetrain = query.drivetrain ? drivetrainToKufar[query.drivetrain] : undefined
      if (drivetrain) params.set('crd', drivetrain)
    }

    return {
      endpoint: config.endpoint,
      params,
      pass,
      year,
      cacheKey: createKufarCacheKey(params, pass),
    }
  })
}

export function createKufarCacheKey(params: URLSearchParams, pass: KufarSearchPass) {
  return `kufar:${pass}:${[...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('&')}`
}

export function yearsForPass(targetYear: number, pass: KufarSearchPass) {
  const distance = pass === 'strong' ? 1 : 2
  const years: number[] = []
  for (let year = targetYear - distance; year <= targetYear + distance; year += 1) {
    if (year >= 1990 && year <= 2026) years.push(year)
  }
  return years
}

function capacityValue(engineCapacityCc?: number) {
  if (!engineCapacityCc) return undefined
  const nearest = Object.keys(capacityToKufar)
    .map(Number)
    .find((capacity) => Math.abs(capacity - engineCapacityCc) <= 100)
  return nearest ? capacityToKufar[nearest] : undefined
}
