import 'server-only';
import type {MarketObservation,MarketRetrievalPass,VehicleMarketQuery} from '@/lib/domain/market/types';
import {observationToListing} from '@/lib/domain/market/identity';
import {strictMarketRejectionReasons} from '@/lib/domain/market/filters';
import {buildMarketRetrievalPolicy,evaluateRetrievalEvidence} from '@/lib/domain/market/retrieval-policy';
import type {MarketProviderDiagnosticReason,MarketRetrievalStopReason,MarketSearchProvider,MarketSearchProviderResult} from '../types';
import {AVBY_API,AvbyClient,AvbyProviderError} from './client';
import {resolveAvbyVehicle} from './taxonomy';
import {buildAvbySearchRequest} from './request';
import {normalizeAvbyAd,parseAvbyResponse} from './parser';
export {AvbyProviderError,clearAvbyCache} from './client';
export interface AvbyConfig {requestTimeoutMs:number;maxPages:number;maxObservations:number;cacheTtlMs:number;maxRequests:number}
export function getAvbyConfig():AvbyConfig {
  const num=(key:string,fallback:number,min:number,max:number)=>{const n=Number(process.env[key]);return Number.isFinite(n)&&n>0?Math.floor(Math.min(max,Math.max(min,n))):fallback;};
  return {requestTimeoutMs:num('AVBY_REQUEST_TIMEOUT_MS',6000,1000,15000),maxPages:num('AVBY_MAX_PAGES',2,1,5),maxObservations:num('AVBY_MAX_OBSERVATIONS',100,4,150),cacheTtlMs:num('AVBY_CACHE_TTL_MS',60000,5000,600000),maxRequests:num('AVBY_MAX_REQUESTS',9,3,18)};
}
export class AvbyMarketSearchProvider implements MarketSearchProvider {
  readonly id='avby';
  constructor(private config:AvbyConfig=getAvbyConfig(),private fetcher:typeof fetch=fetch){}
  async search(query:VehicleMarketQuery):Promise<MarketSearchProviderResult>{
    const started=Date.now(),client=new AvbyClient(this.config,this.fetcher);
    const observations=new Map<string,MarketObservation>(),seen=new Set<string>();
    let pageCount=0,rawCount=0,rejectedCount=0,duplicateRawCount=0;
    let failure:AvbyProviderError|undefined,limited=false;
    let stopReason:MarketRetrievalStopReason='provider_exhausted';
    const passes:MarketRetrievalPass[]=[],passDiagnostics:NonNullable<MarketSearchProviderResult['diagnostics']['passDiagnostics']>=[];
    const policy=buildMarketRetrievalPolicy(query,this.config);
    const mapping=await resolveAvbyVehicle(query,client);
    outer:for(const pass of query.matchMode==='strict'?['strong'] as const:['strong','moderate','broad'] as const){
      passes.push(pass);
      const diagnostic:typeof passDiagnostics[number]={pass,year:query.year,mapped:true,constrained:pass==='strong',requestCount:0,pageCount:0,rawCount:0,normalizedCount:0,rejectedCount:0,duplicateRawCount:0,cacheHitCount:0};
      passDiagnostics.push(diagnostic);
      for(let page=1;page<=this.config.maxPages;page++){
        const previousRequests=client.requestCount,previousHits=client.cacheHitCount;
        try{
          const result=await client.request('apply',buildAvbySearchRequest(query,mapping,pass,page));
          diagnostic.status=result.status;
          const parsed=parseAvbyResponse(result.payload,result.observedAt);
          if(parsed.page!==page)throw new AvbyProviderError('parse_error');
          pageCount++;diagnostic.pageCount++;rawCount+=parsed.adverts.length;diagnostic.rawCount+=parsed.adverts.length;
          for(const ad of parsed.adverts){
            const id=String(ad.id);
            if(seen.has(id)){duplicateRawCount++;diagnostic.duplicateRawCount!++;continue;}seen.add(id);
            const normalized=normalizeAvbyAd(ad,result.observedAt,{query,mapping});
            if(!normalized){rejectedCount++;diagnostic.rejectedCount++;continue;}
            if(query.matchMode==='strict'&&strictMarketRejectionReasons(query,observationToListing(normalized)).length){rejectedCount++;diagnostic.rejectedCount++;continue;}
            observations.set(normalized.id,{...normalized,retrieval:{pass}});diagnostic.normalizedCount++;
            if(observations.size>=this.config.maxObservations){stopReason='max_observations_reached';limited=true;break;}
          }
          diagnostic.hasNextPage=parsed.page<parsed.pageCount;
          if(observations.size>=this.config.maxObservations)break outer;
          if(!diagnostic.hasNextPage)break;
          if(page===this.config.maxPages){diagnostic.stopReason='max_pages_reached';limited=true;}
        }catch(error){
          failure=error instanceof AvbyProviderError?error:new AvbyProviderError('http_error');
          if(!observations.size&&failure.code!=='request_budget')throw failure;
          stopReason=failure.code==='request_budget'?'request_budget_reached':failure.code==='timeout'?'timeout':'request_error';
          limited=true;break outer;
        }finally{diagnostic.requestCount+=client.requestCount-previousRequests;diagnostic.cacheHitCount!+=client.cacheHitCount-previousHits;}
      }
      const evidence=evaluateRetrievalEvidence(query,[...observations.values()].map(observationToListing),policy,passes);
      if(evidence.evidenceSufficient){stopReason='evidence_sufficient';break;}
    }
    if(stopReason==='provider_exhausted')stopReason=limited?'max_pages_reached':rawCount===0?'provider_zero_results':observations.size===0?'normalization_zero_results':'provider_exhausted';
    const reason:MarketProviderDiagnosticReason|undefined=failure?failureReason(failure):rawCount===0?'provider_zero_results':observations.size===0?'normalization_zero_results':undefined;
    return {observations:[...observations.values()],diagnostics:{providerId:this.id,endpoint:AVBY_API,attempted:true,mappingStatus:'mapped',requestCount:client.requestCount,cacheHitCount:client.cacheHitCount,pageCount,httpStatuses:client.httpStatuses,rawCount,normalizedCount:observations.size,rejectedCount,duplicateRawCount,deduplicatedCount:observations.size,durationMs:Date.now()-started,status:failure||rejectedCount?'partial':'success',reason,stopReason,retrievalLimitReached:limited,config:this.config,searchPasses:passes,passDiagnostics,retrievalPolicy:policy,retrievalEvidence:evaluateRetrievalEvidence(query,[...observations.values()].map(observationToListing),policy,passes)}};
  }
}
function failureReason(error:AvbyProviderError):MarketProviderDiagnosticReason|undefined {
  return error.code==='access_denied'?'provider_access_denied':error.code==='rate_limited'?'provider_rate_limited':error.code==='timeout'?'provider_timeout':error.code==='parse_error'?'provider_parse_error':error.code==='mapping_unavailable'?'mapping_unavailable':error.code==='request_budget'?undefined:'provider_http_error';
}
