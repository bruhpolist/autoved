import 'server-only'

import type { VehicleMarketQuery } from '@/lib/domain/market/types'
import type { KufarMappedVehicle } from './types'

const makeAliases: Record<string, string> = {
  vw: 'volkswagen',
  volkswagen: 'volkswagen',
  'mercedes benz': 'mercedes-benz',
  mercedes: 'mercedes-benz',
}

const mappings = [
  {
    make: ['bmw'],
    model: ['x5'],
    kufar: {
      make: { label: 'BMW', value: 'category_2010.mark_bmw' },
      model: { label: 'X5', value: 'category_2010.mark_bmw.model_x5' },
      generation: { label: 'IV (G05)', value: 'category_2010.mark_bmw.model_x5.generation_x5_iv_g0521307931' },
    },
  },
  {
    make: ['toyota'],
    model: ['rav4', 'rav 4'],
    kufar: {
      make: { label: 'Toyota', value: 'category_2010.mark_toyota' },
      model: { label: 'RAV4', value: 'category_2010.mark_toyota.model_rav_4' },
      generation: { label: 'V (XA50)', value: 'category_2010.mark_toyota.model_rav_4.generation_rav4_v_xa5011118932' },
    },
  },
  {
    make: ['toyota'],
    model: ['camry'],
    kufar: {
      make: { label: 'Toyota', value: 'category_2010.mark_toyota' },
      model: { label: 'Camry', value: 'category_2010.mark_toyota.model_camry' },
    },
  },
  {
    make: ['volkswagen'],
    model: ['tiguan'],
    kufar: {
      make: { label: 'Volkswagen', value: 'category_2010.mark_volkswagen' },
      model: { label: 'Tiguan', value: 'category_2010.mark_volkswagen.model_tiguan' },
    },
  },
  {
    make: ['volkswagen'],
    model: ['passat'],
    kufar: {
      make: { label: 'Volkswagen', value: 'category_2010.mark_volkswagen' },
      model: { label: 'Passat', value: 'category_2010.mark_volkswagen.model_passat' },
    },
  },
  {
    make: ['skoda'],
    model: ['octavia'],
    kufar: {
      make: { label: 'Skoda', value: 'category_2010.mark_skoda' },
      model: { label: 'Octavia', value: 'category_2010.mark_skoda.model_octavia' },
    },
  },
  {
    make: ['audi'],
    model: ['a6'],
    kufar: {
      make: { label: 'Audi', value: 'category_2010.mark_audi' },
      model: { label: 'A6', value: 'category_2010.mark_audi.model_a6' },
    },
  },
  {
    make: ['nissan'],
    model: ['qashqai'],
    kufar: {
      make: { label: 'Nissan', value: 'category_2010.mark_nissan' },
      model: { label: 'Qashqai', value: 'category_2010.mark_nissan.model_qashqai' },
    },
  },
] satisfies Array<{
  make: string[]
  model: string[]
  kufar: KufarMappedVehicle
}>

export function mapVehicleMarketQueryToKufar(query: VehicleMarketQuery): KufarMappedVehicle | undefined {
  const make = normalizeName(query.make)
  const model = normalizeName(query.model)
  const match = mappings.find((candidate) => candidate.make.includes(make) && candidate.model.includes(model))
  if (!match) return undefined

  return {
    make: match.kufar.make,
    model: match.kufar.model,
    generation: match.kufar.generation && generationMatches(query.generation, match.kufar.generation.label) ? match.kufar.generation : undefined,
  }
}

export function normalizeName(value?: string) {
  const normalized = (value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
  return makeAliases[normalized] ?? normalized
}

function generationMatches(queryGeneration: string | undefined, kufarGeneration: string) {
  if (!queryGeneration) return false
  const queryCodes = generationCodes(queryGeneration)
  const kufarCodes = generationCodes(kufarGeneration)
  return queryCodes.some((code) => kufarCodes.includes(code))
}

function generationCodes(value: string) {
  const normalized = normalizeName(value).toUpperCase()
  const codes = normalized.match(/\b[A-ZА-Я]{0,3}\d{1,3}[A-ZА-Я]{0,2}\b/g) ?? []
  return [...new Set(codes)]
}
