import 'server-only'

import type { VehicleMarketQuery } from '@/lib/domain/market/types'
import { readTextBody } from '@/lib/server/security/body'
import type { KufarMappedVehicle, KufarProviderConfig } from './types'
import snapshot from './catalog-snapshot.json'

interface KufarCatalogOption { label: string; value: string }
const CATALOG_ENDPOINT = 'https://api.kufar.by/catalog/v1/nodes'
const catalogs = new Map<string, { expiresAt: number; options: KufarCatalogOption[] }>()
const inflight = new Map<string, Promise<KufarCatalogOption[]>>()
const makeAliases: Record<string, string> = {
  vw: 'volkswagen', 'mercedes benz': 'mercedes', 'mercedes-benz': 'mercedes',
  'лада': 'lada', 'ваз': 'lada', 'lada ваз': 'lada', 'lada (ваз)': 'lada',
}
export function normalizeName(value?: string) {
  const normalized = (value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim().replace(/\s+/g, ' ')
  return makeAliases[normalized] ?? normalized
}
function modelName(value: string) {
  return normalizeName(value).replace(/^(\d+)\s*(?:series|серии|серия)$/,'$1 series')
    .replace(/класс$/,'class').replace(/\s+/g,'')
}
export function findKufarCatalogOption(options: KufarCatalogOption[], value: string, model = false) {
  const normalize = model ? modelName : normalizeName
  const matches = options.filter(option => normalize(option.label) === normalize(value))
  return matches.length === 1 ? matches[0] : undefined
}
function mapped(query: VehicleMarketQuery, make: KufarCatalogOption, models: KufarCatalogOption[]): KufarMappedVehicle | undefined {
  const model = findKufarCatalogOption(models, query.model, true)
  if (!model) return undefined
  // Provider IDs establish identity; use the application's spelling for aliases in comparisons.
  return {make: {label: query.make, value: make.value}, model: {label: query.model, value: model.value}}
}
/** Synchronous, source-captured snapshot for offline tools. Live searches resolve additional models below. */
export function mapVehicleMarketQueryToKufar(query: VehicleMarketQuery): KufarMappedVehicle | undefined {
  const make = findKufarCatalogOption(snapshot.brands, query.make)
  if (!make) return undefined
  return mapped(query, make, (snapshot.modelsByMake as Record<string, KufarCatalogOption[]>)[make.value] ?? [])
}
export function clearKufarCatalogCache() { catalogs.clear(); inflight.clear() }

export function parseKufarCatalog(payload: unknown, parent: string): KufarCatalogOption[] {
  if (!Array.isArray(payload)) throw new Error('kufar_malformed_catalog')
  const prefix = parent === 'category_2010' ? `${parent}.mark_` : `${parent}.model_`
  const options: KufarCatalogOption[] = []
  for (const row of payload) {
    if (!row || typeof row !== 'object' || typeof row.value !== 'string' ||
      !row.value.startsWith(prefix) || !/^category_2010\.mark_[a-zA-Z0-9_-]+(?:\.model_[a-zA-Z0-9_-]+)?$/.test(row.value) ||
      !row.labels || typeof row.labels.ru !== 'string' || !row.labels.ru.trim()) throw new Error('kufar_malformed_catalog')
    if (parent === 'category_2010' && row.value.includes('.model_')) throw new Error('kufar_malformed_catalog')
    options.push({value:row.value,label:row.labels.ru})
  }
  return options
}
export async function resolveVehicleMarketQueryToKufar(query: VehicleMarketQuery, config: Pick<KufarProviderConfig,'requestTimeoutMs'>, fetcher: typeof fetch = fetch) {
  let requestCount = 0, cacheHitCount = 0
  const known = mapVehicleMarketQueryToKufar(query)
  if (known) return {mapping:known,requestCount,cacheHitCount}
  async function load(parent: string): Promise<KufarCatalogOption[]> {
    const cached = catalogs.get(parent)
    if (cached && cached.expiresAt > Date.now()) { cacheHitCount++; return cached.options }
    const pending = inflight.get(parent)
    if (pending) { cacheHitCount++; return pending }
    const work = (async () => {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), config.requestTimeoutMs)
      try {
        requestCount++
        const params = new URLSearchParams({tag:parent,view:'taxonomy','with-content':'true'})
        const response = await fetcher(`${CATALOG_ENDPOINT}?${params}`, {signal:controller.signal,redirect:'error',headers:{accept:'application/json','user-agent':'AutoVed market valuation/1.0'}})
        if (!response.ok) throw new Error(`kufar_http_${response.status}`)
        const body = await readTextBody(response,1024*1024)
        if (!body.ok) throw new Error('kufar_malformed_catalog')
        let payload: unknown
        try {payload=JSON.parse(body.value)} catch {throw new Error('kufar_malformed_catalog')}
        const options = parseKufarCatalog(payload,parent)
        if (catalogs.size >= 100) catalogs.delete(catalogs.keys().next().value!)
        catalogs.set(parent,{options,expiresAt:Date.now()+3600000})
        return options
      } catch(error) {
        if (controller.signal.aborted) throw new Error('kufar_timeout')
        throw error
      } finally {clearTimeout(timer)}
    })()
    inflight.set(parent,work)
    try {return await work} finally {inflight.delete(parent)}
  }
  let make = findKufarCatalogOption(snapshot.brands,query.make)
  if (!make) make = findKufarCatalogOption(await load('category_2010'),query.make)
  const mapping = make ? mapped(query,make,await load(make.value)) : undefined
  return {mapping,requestCount,cacheHitCount}
}
