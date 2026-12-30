import 'server-only';
import type {VehicleMarketQuery} from '@/lib/domain/market/types';
import type {MarketObservationRepository} from '@/lib/domain/market/observation-repository';
import {getMarketObservationRepository} from './repository';
import {evaluateVehicleMarketForRequest} from './valuation-orchestrator';
import {KufarMarketSearchProvider} from './providers/kufar/provider';
import {AvbyMarketSearchProvider} from './providers/avby/provider';
import type {MarketSearchProvider} from './providers/types';
import {observationToListing} from '@/lib/domain/market/identity';
import {marketYearRange,strictMarketRejectionReasons} from '@/lib/domain/market/filters';
export type CrmMarketSource='kufar'|'avby';
export function parseCrmMarketSource(value:string|null):CrmMarketSource|undefined {return value===null||value==='kufar'?'kufar':value==='avby'?'avby':undefined;}
export async function evaluateCrmMarket(query:VehicleMarketQuery,source:CrmMarketSource,options:{repository?:MarketObservationRepository;providers?:MarketSearchProvider[];now?:Date}={}) {
  query={...query,yearRange:marketYearRange(query),matchMode:'strict'};
  const stored=options.repository??getMarketObservationRepository();
  const enabled=source==='avby'?process.env.MARKET_AVBY_ENABLED!=='false':process.env.MARKET_KUFAR_ENABLED==='true';
  const inScope=(row:import('@/lib/domain/market/types').MarketObservation)=>row.source.providerId===source&&strictMarketRejectionReasons(query,observationToListing(row)).length===0;
  const providers=(options.providers??(enabled?[source==='avby'?new AvbyMarketSearchProvider():new KufarMarketSearchProvider()]:[])).filter(provider=>provider.id===source).map(provider=>({id:provider.id,search:async(query:VehicleMarketQuery)=>{
    const result=await provider.search(query);const observations=result.observations.filter(inScope);
    return {...result,observations,diagnostics:{...result.diagnostics,normalizedCount:observations.length,rejectedCount:result.diagnostics.rejectedCount+result.observations.length-observations.length}};
  }}));
  const filtered:MarketObservationRepository={
    search:async query=>(await stored.search(query)).filter(inScope),
    upsertMany:observations=>stored.upsertMany(observations.filter(observation=>observation.source.providerId===source)),
    getFreshness:async query=>{if(!query)return {total:0};const rows=(await stored.search(query)).filter(inScope);return {total:rows.length,latestObservedAt:rows.map(row=>row.lastObservedAt).sort().at(-1)};},
  };
  const result=await evaluateVehicleMarketForRequest(query,{repository:filtered,providers,now:options.now});
  const diagnostics=result.diagnostics.providers.find(provider=>provider.providerId===source);
  const reason=diagnostics?.reason;
  const availability=reason==='provider_access_denied'?'access_denied':reason==='provider_rate_limited'?'rate_limited':reason==='provider_timeout'?'timeout':diagnostics?.status==='failed'?'failed':diagnostics?.status==='partial'?'partial':providers.length?'available':'disabled';
  if(result.valuation.status==='insufficient_data'&&availability!=='available'){
    const label=source==='avby'?'av.by':'Kufar';
    result.valuation.reason=reason==='mapping_unavailable'?`Не удалось сопоставить ${query.make} ${query.model} со справочником ${label}. Проверьте название марки и модели`:availability==='access_denied'?`${label} ограничивает автоматический доступ. Требуется разрешённый доступ к данным источника`:availability==='rate_limited'?`${label} временно ограничил частоту запросов. Повторите поиск позже`:availability==='disabled'?`Поиск ${label} отключён в конфигурации сервера`:`Не удалось получить объявления ${label}. Повторите поиск позже`;
  }
  return {...result,source,availability};
}
