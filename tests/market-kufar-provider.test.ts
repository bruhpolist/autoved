import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeComboboxDisabled } from '../components/ui/combobox-state'
import { fetchKufarPage, nextCursor, parseKufarResponse, clearKufarCache } from '../lib/server/market/providers/kufar/client'
import { getKufarProviderConfig } from '../lib/server/market/providers/kufar/config'
import { normalizeKufarAd } from '../lib/server/market/providers/kufar/normalizer'
import { KufarMarketSearchProvider } from '../lib/server/market/providers/kufar/provider'
import { buildKufarSearchRequests, createKufarCacheKey } from '../lib/server/market/providers/kufar/request'
import { mapVehicleMarketQueryToKufar, normalizeName,resolveVehicleMarketQueryToKufar,parseKufarCatalog,clearKufarCatalogCache } from '../lib/server/market/providers/kufar/taxonomy'
import brands from './fixtures/kufar/catalog-brands.json'
import bmwModels from './fixtures/kufar/catalog-bmw.json'
import hyundaiModels from './fixtures/kufar/catalog-hyundai.json'
import x3Capture from './fixtures/kufar/bmw-x3-2021.json'
import type { KufarRawAd } from '../lib/server/market/providers/kufar/types'
import { getEnabledMarketSearchProviders } from '../lib/server/market/providers/registry'
import type { VehicleMarketQuery } from '../lib/domain/market/types'

const bmwX5Query: VehicleMarketQuery = {
  make: 'BMW',
  model: 'X5',
  generation: 'G05',
  year: 2020,
  engine: { fuelType: 'diesel', engineCapacityCc: 3000 },
  drivetrain: 'all',
  transmission: 'automatic',
  mileageKm: 120000,
}

const rav4Query: VehicleMarketQuery = {
  make: 'Toyota',
  model: 'RAV4',
  generation: 'XA50',
  year: 2020,
  engine: { fuelType: 'gasoline', engineCapacityCc: 2500 },
  drivetrain: 'all',
  transmission: 'automatic',
  mileageKm: 100000,
}

test('kufar taxonomy maps BMW X5 and Toyota RAV4 deterministically', () => {
  assert.equal(normalizeName('VW'), 'volkswagen')
  assert.equal(mapVehicleMarketQueryToKufar(bmwX5Query)?.model.value, 'category_2010.mark_bmw.model_x5')
  assert.equal(mapVehicleMarketQueryToKufar(rav4Query)?.model.value, 'category_2010.mark_toyota.model_rav_4')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, make: 'Volkswagen', model: 'Tiguan', generation: undefined })?.model.value, 'category_2010.mark_volkswagen.model_tiguan')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, make: 'Škoda', model: 'Octavia', generation: undefined })?.model.value, 'category_2010.mark_skoda.model_octavia')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, make: 'Audi', model: 'A6', generation: undefined })?.model.value, 'category_2010.mark_audi.model_a6')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, make: 'Nissan', model: 'Qashqai', generation: undefined })?.model.value, 'category_2010.mark_nissan.model_qashqai')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, model: 'X5 M' })?.model.value, 'category_2010.mark_bmw.model_x5_m')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, model: 'X3' })?.model.value, 'category_2010.mark_bmw.model_x3')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, model: 'X3 M' })?.model.value, 'category_2010.mark_bmw.model_x3_m')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, make:'Honda',model: 'CR-V' })?.model.value, 'category_2010.mark_honda.model_cr_v')
  assert.equal(mapVehicleMarketQueryToKufar({ ...bmwX5Query, model: '3 Series' })?.model.value, 'category_2010.mark_bmw.model_3er')
})

test('kufar request builder uses only verified base and vehicle params', () => {
  const config = { ...getKufarProviderConfig(), pageSize: 10 }
  const mapping = mapVehicleMarketQueryToKufar(bmwX5Query)
  assert.ok(mapping)
  const requests = buildKufarSearchRequests(bmwX5Query, mapping, 'strong', config)
  const params = requests.find((request) => request.year === 2020)?.params

  assert.equal(params?.get('lang'), 'ru')
  assert.equal(params?.get('cat'), '2010')
  assert.equal(params?.get('sort'), 'lst.d')
  assert.equal(params?.get('cur'), 'BYR')
  assert.equal(params?.get('size'), '10')
  assert.equal(params?.get('cbnd2'), 'category_2010.mark_bmw')
  assert.equal(params?.get('cmdl2'), 'category_2010.mark_bmw.model_x5')
  assert.equal(params?.get('rgd'), '2020')
  assert.equal(params?.get('cre'), '2')
  assert.equal(params?.get('crca'), '190')
  assert.equal(params?.get('crg'), '1')
  assert.equal(params?.get('crd'), '3')
  assert.equal(params?.has('cgen2'), false)
})

test('kufar BMW X5 2016 query uses controlled widening after constrained strong pass', () => {
  const config = { ...getKufarProviderConfig(), pageSize: 10 }
  const bmwX5Gasoline2016: VehicleMarketQuery = {
    make: 'BMW',
    model: 'X5',
    year: 2016,
    engine: { fuelType: 'gasoline', engineCapacityCc: 3000, powerHp: 381 },
    drivetrain: 'all',
    transmission: 'automatic',
    mileageKm: 130000,
  }
  const mapping = mapVehicleMarketQueryToKufar(bmwX5Gasoline2016)
  assert.ok(mapping)

  const strong = buildKufarSearchRequests(bmwX5Gasoline2016, mapping, 'strong', config)
  const moderate = buildKufarSearchRequests(bmwX5Gasoline2016, mapping, 'moderate', config)
  const strong2016 = strong.find((request) => request.year === 2016)?.params
  const moderate2016 = moderate.find((request) => request.year === 2016)?.params

  assert.equal(strong2016?.get('cre'), '1')
  assert.equal(strong2016?.get('crca'), '190')
  assert.equal(strong2016?.get('crg'), '1')
  assert.equal(strong2016?.get('crd'), '3')
  assert.equal(moderate2016?.get('cbnd2'), 'category_2010.mark_bmw')
  assert.equal(moderate2016?.get('cmdl2'), 'category_2010.mark_bmw.model_x5')
  assert.equal(moderate2016?.has('cre'), false)
  assert.equal(moderate2016?.has('crca'), false)
  assert.equal(moderate2016?.has('crg'), false)
  assert.equal(moderate2016?.has('crd'), false)
})

test('kufar request builder falls back to exact-year requests for moderate and broad passes', () => {
  const config = getKufarProviderConfig()
  const mapping = mapVehicleMarketQueryToKufar(rav4Query)
  assert.ok(mapping)
  const moderate = buildKufarSearchRequests(rav4Query, mapping, 'moderate', config)
  const broad = buildKufarSearchRequests(rav4Query, mapping, 'broad', config)

  assert.deepEqual(moderate.map((request) => request.year), [2018, 2019, 2020, 2021, 2022])
  assert.deepEqual(broad.map((request) => request.year), [2018, 2019, 2020, 2021, 2022])
  assert.equal(moderate.every((request) => !request.params.has('cgen2')), true)
})

test('kufar normalizer maps BYN price vehicle facts identity and source url', () => {
  const mapping = mapVehicleMarketQueryToKufar(bmwX5Query)
  assert.ok(mapping)
  const normalized = normalizeKufarAd(rawAd(), { mapping, observedAt: new Date('2026-10-02T10:00:00.000Z') })

  assert.equal(normalized.ok, true)
  if (!normalized.ok) return
  assert.equal(normalized.observation.source.providerId, 'kufar')
  assert.equal(normalized.observation.source.externalId, '1083446537')
  assert.equal(normalized.observation.vehicle.make, 'BMW')
  assert.equal(normalized.observation.vehicle.model, 'X5')
  assert.equal(normalized.observation.vehicle.generation, 'G05')
  assert.equal(normalized.observation.vehicle.year, 2020)
  assert.equal(normalized.observation.vehicle.fuelType, 'diesel')
  assert.equal(normalized.observation.vehicle.engineCapacityCc, 3000)
  assert.equal(normalized.observation.vehicle.transmission, 'automatic')
  assert.equal(normalized.observation.vehicle.drivetrain, 'all')
  assert.equal(normalized.observation.mileageKm, 140000)
  assert.equal(normalized.observation.price.originalAmount, 182148.21)
  assert.equal(normalized.observation.price.originalCurrency, 'BYN')
  assert.equal(typeof normalized.observation.price.normalizedUsd, 'number')
  assert.equal(normalized.observation.sourceUrl, 'https://auto.kufar.by/vi/1083446537')
})

test('kufar normalizer preserves EV and hybrid distinctions and avoids EV displacement', () => {
  const mapping = mapVehicleMarketQueryToKufar(rav4Query)
  assert.ok(mapping)
  const hybrid = normalizeKufarAd(rawAd({ id: 1, engine: '4', capacity: 170 }), { mapping, observedAt: new Date() })
  const ev = normalizeKufarAd(rawAd({ id: 2, engine: '5', capacity: 190 }), { mapping, observedAt: new Date() })

  assert.equal(hybrid.ok && hybrid.observation.vehicle.fuelType, 'gasoline hybrid')
  assert.equal(hybrid.ok && hybrid.observation.vehicle.engineCapacityCc, 2500)
  assert.equal(ev.ok && ev.observation.vehicle.fuelType, 'electric')
  assert.equal(ev.ok && ev.observation.vehicle.engineCapacityCc, undefined)
})

test('kufar normalizer marks provider and derived fact provenance without target-dependent power inference', () => {
  const mapping = mapVehicleMarketQueryToKufar({
    make: 'BMW',
    model: 'X5',
    year: 2016,
    engine: { fuelType: 'gasoline', engineCapacityCc: 3000, powerHp: 381 },
    drivetrain: 'all',
    transmission: 'automatic',
  })
  assert.ok(mapping)
  const normalized = normalizeKufarAd(rawAd({
    id: 3,
    year: 2016,
    engine: '1',
    capacity: 190,
    drive: '3',
    gearbox: '1',
    autogearbox: '1',
    omitGeneration: true,
  }), { mapping, observedAt: new Date() })

  assert.equal(normalized.ok, true)
  if (!normalized.ok) return
  assert.equal(normalized.observation.vehicle.powerHp, 306)
  assert.equal(normalized.observation.quality?.facts.power?.origin, 'derived_structured')
  assert.equal(normalized.observation.vehicle.generation, undefined)
  assert.equal(normalized.observation.quality?.facts.generation?.origin, 'unknown')
  assert.equal(normalized.observation.quality?.enrichment?.taxonomyEngineResolution, 'unique')
})

test('kufar taxonomy enrichment leaves same-capacity multiple-power engines unknown', () => {
  const mapping = mapVehicleMarketQueryToKufar({
    make: 'BMW',
    model: 'X5',
    year: 2016,
    engine: { fuelType: 'diesel', engineCapacityCc: 3000, powerHp: 381 },
    drivetrain: 'all',
    transmission: 'automatic',
  })
  assert.ok(mapping)
  const normalized = normalizeKufarAd(rawAd({
    id: 4,
    year: 2016,
    engine: '2',
    capacity: 190,
    drive: '3',
    gearbox: '1',
    autogearbox: '1',
    omitGeneration: true,
  }), { mapping, observedAt: new Date() })

  assert.equal(normalized.ok, true)
  if (!normalized.ok) return
  assert.equal(normalized.observation.vehicle.powerHp, undefined)
  assert.equal(normalized.observation.quality?.facts.power?.origin, 'unknown')
  assert.equal(normalized.observation.quality?.enrichment?.taxonomyEngineResolution, 'ambiguous')
})

test('kufar response parser extracts cursor pagination and rejects malformed responses', () => {
  const parsed = parseKufarResponse({
    ads: [rawAd()],
    pagination: { pages: [{ label: 'next', num: 2, token: 'abc' }] },
    total: 1,
  })

  assert.equal(parsed.ads?.length, 1)
  assert.equal(nextCursor(parsed), 'abc')
  assert.throws(() => parseKufarResponse(null), /kufar_malformed_response/)
})

test('kufar cache key is deterministic and client cache prevents duplicate traffic', async () => {
  clearKufarCache()
  const config = { ...getKufarProviderConfig(), cacheTtlMs: 60_000 }
  const mapping = mapVehicleMarketQueryToKufar(bmwX5Query)
  assert.ok(mapping)
  const request = buildKufarSearchRequests(bmwX5Query, mapping, 'strong', config)[0]
  const reversed = new URLSearchParams([...request.params.entries()].reverse())
  assert.equal(createKufarCacheKey(request.params, request.pass), createKufarCacheKey(reversed, request.pass))

  const originalFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    return new Response(JSON.stringify({ ads: [rawAd()], pagination: { pages: [] }, total: 1 }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const first = await fetchKufarPage(request, config)
    const second = await fetchKufarPage(request, config)
    assert.equal(first.response.ads?.length, 1)
    assert.equal(second.requestCount, 0)
    assert.equal(calls, 1)
  } finally {
    globalThis.fetch = originalFetch
    clearKufarCache()
  }
})

test('kufar provider is disabled unless explicit env flag is true', () => {
  const original = process.env.MARKET_KUFAR_ENABLED
  delete process.env.MARKET_KUFAR_ENABLED
  assert.equal(getEnabledMarketSearchProviders().some((provider) => provider.id === 'kufar'), false)
  process.env.MARKET_KUFAR_ENABLED = 'false'
  assert.equal(getEnabledMarketSearchProviders().some((provider) => provider.id === 'kufar'), false)
  process.env.MARKET_KUFAR_ENABLED = 'true'
  assert.equal(getEnabledMarketSearchProviders().some((provider) => provider.id === 'kufar'), true)
  process.env.MARKET_KUFAR_ENABLED = original
})

test('kufar provider preserves mapping unavailable diagnostic reason', async () => {
  const original = process.env.MARKET_KUFAR_ENABLED
  const originalFetch = globalThis.fetch
  clearKufarCatalogCache()
  globalThis.fetch = async () => Response.json(brands)
  process.env.MARKET_KUFAR_ENABLED = 'true'
  try {
    const provider = getEnabledMarketSearchProviders().find((candidate) => candidate.id === 'kufar')
    assert.ok(provider)
    const result = await provider.search({ make: 'Unknown', model: 'Neverland', year: 2020 })

    assert.equal(result.observations.length, 0)
    assert.equal(result.diagnostics.attempted, true)
    assert.equal(result.diagnostics.requestCount, 1)
    assert.equal(result.diagnostics.mappingStatus, 'unavailable')
    assert.equal(result.diagnostics.reason, 'mapping_unavailable')
  } finally {
    process.env.MARKET_KUFAR_ENABLED = original
    globalThis.fetch = originalFetch
    clearKufarCatalogCache()
  }
})

test('kufar provider reports evidence-sufficient stop after a completed strong pass', async () => {
  clearKufarCache()
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    const year = url.searchParams.get('rgd') ?? '0'
    return new Response(JSON.stringify({
      ads: Array.from({ length: 5 }, (_, index) => rawAd({ id: Number(`${year}${index}`) })),
      pagination: { pages: [] },
      total: 5,
    }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }

  try {
    const provider = new KufarMarketSearchProvider({ ...getKufarProviderConfig(), candidateTarget: 1, maxPages: 1, pageSize: 10 })
    const result = await provider.search(bmwX5Query)

    assert.equal(result.diagnostics.stopReason, 'evidence_sufficient')
    assert.equal(result.diagnostics.retrievalLimitReached, false)
    assert.deepEqual(result.diagnostics.searchPasses, ['strong'])
    assert.equal(result.diagnostics.retrievalEvidence?.evidenceSufficient, true)
    assert.equal(result.diagnostics.normalizedCount, 15)
    assert.equal(result.diagnostics.deduplicatedCount, 15)
  } finally {
    globalThis.fetch = originalFetch
    clearKufarCache()
  }
})

test('kufar provider reports provider exhausted before target', async () => {
  clearKufarCache()
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ ads: [rawAd({ id: 9001 })], pagination: { pages: [] }, total: 1 }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

  try {
    const provider = new KufarMarketSearchProvider({ ...getKufarProviderConfig(), candidateTarget: 80, maxPages: 1, pageSize: 10 })
    const result = await provider.search(bmwX5Query)

    assert.equal(result.diagnostics.stopReason, 'provider_exhausted')
    assert.equal(result.diagnostics.retrievalLimitReached, false)
    assert.deepEqual(result.diagnostics.searchPasses, ['strong', 'moderate', 'broad'])
    assert.ok((result.diagnostics.duplicateRawCount ?? 0) > 0)
  } finally {
    globalThis.fetch = originalFetch
    clearKufarCache()
  }
})

test('kufar provider reports max pages and keeps cache semantically equivalent', async () => {
  clearKufarCache()
  const originalFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async (input) => {
    calls += 1
    const url = new URL(String(input))
    const year = url.searchParams.get('rgd') ?? '0'
    const cursor = url.searchParams.get('cursor') ?? '1'
    return new Response(JSON.stringify({
      ads: [rawAd({ id: Number(`${year}${cursor}`) })],
      pagination: { pages: [{ label: 'next', num: 2, token: cursor === '1' ? '2' : '3' }] },
      total: 3,
    }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }

  try {
    const config = { ...getKufarProviderConfig(), candidateTarget: 80, maxPages: 1, pageSize: 10, cacheTtlMs: 60_000 }
    const first = await new KufarMarketSearchProvider(config).search(bmwX5Query)
    const second = await new KufarMarketSearchProvider(config).search(bmwX5Query)

    assert.equal(first.diagnostics.passDiagnostics?.[0]?.stopReason, 'max_pages_reached')
    assert.equal(first.observations.length, second.observations.length)
    assert.deepEqual(first.observations.map((observation) => observation.id), second.observations.map((observation) => observation.id))
    assert.ok((second.diagnostics.cacheHitCount ?? 0) > 0)
    assert.equal(calls, first.diagnostics.pageCount)
  } finally {
    globalThis.fetch = originalFetch
    clearKufarCache()
  }
})

test('search combobox disabled prop normalizes null to deterministic false', () => {
  assert.equal(normalizeComboboxDisabled(null), false)
  assert.equal(normalizeComboboxDisabled(undefined), false)
  assert.equal(normalizeComboboxDisabled(false), false)
  assert.equal(normalizeComboboxDisabled(true), true)
})

function rawAd(overrides: {
  id?: number
  year?: number
  engine?: string
  capacity?: number
  drive?: string
  gearbox?: string
  autogearbox?: string
  omitGeneration?: boolean
} = {}): KufarRawAd {
  const parameters = [
    { p: 'category', v: 2010, vl: 'Легковые авто' },
    { p: 'regdate', v: String(overrides.year ?? 2020), vl: String(overrides.year ?? 2020) },
    { p: 'mileage', v: 140000, vl: '140000 км' },
    { p: 'cars_engine', v: overrides.engine ?? '2', vl: overrides.engine === '1' ? 'Бензин' : 'Дизель' },
    { p: 'cars_capacity', v: overrides.capacity ?? 190, vl: overrides.capacity === 170 ? '2.5 л' : '3.0 л' },
    { p: 'cars_gearbox', v: overrides.gearbox ?? '1', vl: 'Автоматическая' },
    { p: 'cars_autogearbox', v: overrides.autogearbox ?? '1', vl: 'Автомат' },
    { p: 'cars_drive', v: overrides.drive ?? '3', vl: 'Полный' },
    { p: 'remuneration_type', v: '1', vl: 'Цена' },
    { p: 'region', v: 2, vl: 'Гомельская область' },
    { p: 'area', v: '5', vl: 'Гомель' },
  ]
  if (!overrides.omitGeneration) parameters.splice(3, 0, { p: 'cars_gen_v2', v: 'g05', vl: 'IV (G05/G18)' })
  return {
    ad_id: overrides.id ?? 1083446537,
    ad_link: `https://auto.kufar.by/vi/${overrides.id ?? 1083446537}`,
    subject: 'BMW X5 IV (G05/G18) M50d 3.0 AT (400 л.с.)',
    list_time: '2026-09-01T13:44:54Z',
    price_byn: '18214821',
    company_ad: true,
    ad_parameters: parameters,
  }
}

test('kufar dynamically resolves models outside the snapshot, caches catalog and never guesses unknown IDs',async()=>{
 clearKufarCatalogCache();let calls=0;
 // This make is intentionally absent from the model snapshot: exercise the real catalog contract.
 const target={make:'Hyundai',model:'Tucson',year:2021};
 const fetcher:typeof fetch=async input=>{calls++;const url=new URL(String(input));assert.equal(url.origin,'https://api.kufar.by');assert.equal(url.searchParams.get('tag'),'category_2010.mark_hyundai');return Response.json(hyundaiModels);};
 const first=await resolveVehicleMarketQueryToKufar(target,getKufarProviderConfig(),fetcher);
 assert.equal(first.mapping?.model.value,'category_2010.mark_hyundai.model_tucson');assert.equal(first.requestCount,1);
 const camelCase=await resolveVehicleMarketQueryToKufar({...target,model:'Grand Santa Fe'},getKufarProviderConfig(),fetcher);assert.equal(camelCase.mapping?.model.value,'category_2010.mark_hyundai.model_grandSantaFe');
 const second=await resolveVehicleMarketQueryToKufar(target,getKufarProviderConfig(),fetcher);assert.equal(calls,1);assert.equal(second.cacheHitCount,1);
 const unknown=await resolveVehicleMarketQueryToKufar({...target,model:'Tucson imaginary'},getKufarProviderConfig(),fetcher);assert.equal(unknown.mapping,undefined);assert.equal(calls,1);
 assert.throws(()=>parseKufarCatalog({},'category_2010'),/malformed_catalog/);
 assert.throws(()=>parseKufarCatalog(bmwModels,'category_2010.mark_hyundai'),/malformed_catalog/);
 clearKufarCatalogCache();
});
test('kufar BMW X3 captured live response reaches valuation through the provider',async()=>{
 clearKufarCache();const originalFetch=globalThis.fetch;const requests:URL[]=[];
 globalThis.fetch=async input=>{const url=new URL(String(input));requests.push(url);assert.equal(url.searchParams.get('cmdl2'),'category_2010.mark_bmw.model_x3');return Response.json(x3Capture);};
 try{
  const result=await new KufarMarketSearchProvider({...getKufarProviderConfig(),maxPages:1}).search({make:'BMW',model:'X3',year:2021});
  assert.ok(requests.length>0);assert.equal(result.observations.length,24);assert.ok(result.observations.every(row=>row.vehicle.model==='X3'&&row.vehicle.year===2021));assert.equal(result.diagnostics.mappingStatus,'mapped');
 }finally{globalThis.fetch=originalFetch;clearKufarCache();}
});
