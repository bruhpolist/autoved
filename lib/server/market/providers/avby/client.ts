import 'server-only';
import {readTextBody} from '@/lib/server/security/body';
import {record} from './types';
export const AVBY_API='https://web-api.av.by/offer-types/cars/filters/main';
export class AvbyProviderError extends Error {
  constructor(public code:'access_denied'|'rate_limited'|'timeout'|'http_error'|'parse_error'|'mapping_unavailable'|'request_budget',public status?:number){super(`avby_${code}`);}
}
const cache=new Map<string,{expires:number;payload:unknown;observedAt:Date;status:number}>();
const inflight=new Map<string,Promise<{payload:unknown;observedAt:Date;status:number}>>();
let cooldown:{until:number;error:AvbyProviderError}|undefined;
export function clearAvbyCache(){cache.clear();inflight.clear();cooldown=undefined;}
export class AvbyClient {
  requestCount=0;cacheHitCount=0;httpStatuses:number[]=[];
  constructor(private config:{requestTimeoutMs:number;cacheTtlMs:number;maxRequests:number},private fetcher:typeof fetch=fetch){}
  async request(path:'init'|'update'|'apply',body?:unknown,params?:URLSearchParams) {
    const url=`${AVBY_API}/${path}${params?.size?`?${params}`:''}`;
    const key=`${url}:${body===undefined?'':JSON.stringify(body)}`;
    const cached=cache.get(key);
    if(cached&&cached.expires>Date.now()){this.cacheHitCount++;return cached;}
    const pending=inflight.get(key);if(pending){this.cacheHitCount++;return pending;}
    if(cooldown&&cooldown.until>Date.now())throw cooldown.error;
    if(this.requestCount>=this.config.maxRequests)throw new AvbyProviderError('request_budget');
    const work=this.fetchJson(url,body,path);inflight.set(key,work);
    try{const result=await work;if(cache.size>=100)cache.delete(cache.keys().next().value!);cache.set(key,{...result,expires:Date.now()+(path==='apply'?this.config.cacheTtlMs:3600000)});return result;}
    finally{inflight.delete(key);}
  }
  private async fetchJson(url:string,body:unknown,path:string) {
    this.requestCount++;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),this.config.requestTimeoutMs);
    try {
      const response=await this.fetcher(url,{method:body===undefined?'GET':'POST',headers:{accept:'application/json','content-type':'application/json','x-device-type':'web.desktop','user-agent':'AutoVed market valuation/1.0'},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal,redirect:'error'});
      this.httpStatuses.push(response.status);
      if([401,403,423,468].includes(response.status)){const error=new AvbyProviderError('access_denied',response.status);cooldown={until:Date.now()+60000,error};throw error;}
      if(response.status===429){const error=new AvbyProviderError('rate_limited',429);cooldown={until:Date.now()+Math.min(300000,Math.max(60000,Number(response.headers.get('retry-after')??60)*1000||60000)),error};throw error;}
      if(!response.ok)throw new AvbyProviderError('http_error',response.status);
      const raw=await readTextBody(response,5*1024*1024);if(!raw.ok)throw new AvbyProviderError('parse_error');
      if(/Confirm You Are Human|\.safeline\/|waf\.chaitin|<title>[^<]*(?:captcha|forbidden)/i.test(raw.value)){const error=new AvbyProviderError('access_denied',403);cooldown={until:Date.now()+60000,error};throw error;}
      let payload:unknown;try{payload=JSON.parse(raw.value);}catch{throw new AvbyProviderError('parse_error');}
      // A successful HTTP response containing a different contract must never poison the cache.
      if(!payload||typeof payload!=='object')throw new AvbyProviderError('parse_error');
      const data=payload as Record<string,unknown>;
      if(path==='apply'){
        if(!Array.isArray(data.adverts)||!data.adverts.every(record)||!Number.isSafeInteger(data.count)||Number(data.count)<0||!Number.isSafeInteger(data.page)||Number(data.page)<1||!Number.isSafeInteger(data.pageCount)||Number(data.pageCount)<0||
          (Number(data.count)>0&&(Number(data.pageCount)<Number(data.page)||data.adverts.length===0))||(Number(data.count)===0&&data.adverts.length>0))throw new AvbyProviderError('parse_error');
        if(body&&typeof body==='object'&&'page' in body&&data.page!==body.page)throw new AvbyProviderError('parse_error');
      }else if(!Array.isArray(data[path==='init'?'blocks':'properties']))throw new AvbyProviderError('parse_error');
      return {payload,observedAt:new Date(),status:response.status};
    }catch(error){if(controller.signal.aborted)throw new AvbyProviderError('timeout');throw error;}
    finally{clearTimeout(timer);}
  }
}
