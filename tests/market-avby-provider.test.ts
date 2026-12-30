import test from 'node:test';
import assert from 'node:assert/strict';
import captures from './fixtures/avby/apply-captured.json';
import updates from './fixtures/avby/update-captured.json';
import snapshot from '../lib/server/market/providers/avby/catalog-snapshot.json';
import {normalizeAvbyAd,parseAvbyResponse} from '../lib/server/market/providers/avby/parser';
import {AvbyMarketSearchProvider,clearAvbyCache} from '../lib/server/market/providers/avby/provider';
import {AvbyClient} from '../lib/server/market/providers/avby/client';
import {avbyFilterOptions,findAvbyOption,resolveAvbyVehicle} from '../lib/server/market/providers/avby/taxonomy';
import {buildAvbySearchRequest} from '../lib/server/market/providers/avby/request';
import type {AvbyMapping,AvbySearchBody} from '../lib/server/market/providers/avby/types';
import {evaluateCrmMarket,parseCrmMarketSource} from '../lib/server/market/crm-market';
import {InMemoryMarketObservationRepository} from '../lib/domain/market/observation-repository';
const query={make:'BMW',model:'X5',generation:'G05',year:2021,engine:{fuelType:'diesel',engineCapacityCc:2993,powerHp:265},drivetrain:'all',transmission:'automatic'};
const now=new Date('2026-11-10T12:00:00Z');
const config={requestTimeoutMs:1000,maxPages:2,maxRequests:9,maxObservations:100,cacheTtlMs:60000};
const diesel=captures[2].response.adverts.find(ad=>ad.id===143326913)!;
const catalog={blocks:[{rows:[{propertyGroups:[{properties:updates[2].response.properties}]}]}]};
const mapping:AvbyMapping={brand:{id:8,label:'BMW'},model:{id:5867,label:'X5'},generations:snapshot.generationsByModel['5867'],generationIds:[4476]};
const json=(payload:unknown)=>Response.json(payload);
const properties=(body:AvbySearchBody)=>Object.fromEntries(body.properties.map(p=>[p.name,p.value]));
function replay(onApply:(body:AvbySearchBody)=>Response|Promise<Response>):typeof fetch {
 return async(input,init)=>new URL(String(input)).pathname.endsWith('/init')?json(catalog):onApply(JSON.parse(String(init?.body)));
}
test('av.by real HAR captures normalize provider USD and independent structured vehicle facts',()=>{
 const row=normalizeAvbyAd(diesel,now)!;
 assert.ok(row);assert.equal(row.price.normalizedUsd,57646.12);assert.equal(row.price.originalCurrency,'USD');
 assert.equal(row.vehicle.year,2021);assert.equal(row.vehicle.engineCapacityCc,3000);assert.equal(row.vehicle.powerHp,265);assert.equal(row.vehicle.drivetrain,'all');assert.equal(row.vehicle.transmission,'automatic');assert.equal(row.mileageKm,77000);assert.equal(row.vehicle.generation,'G05');assert.equal(row.source.providerId,'avby');assert.equal(row.sourceUrl,'https://cars.av.by/bmw/x5/143326913');assert.equal(row.quality?.facts.engineCapacity?.reason,'provider_rounded_liters');
 for(const capture of captures){const page=parseAvbyResponse(capture.response,now);assert.equal(page.page,1);assert.equal(page.adverts.length,25);assert.ok(page.adverts.some(ad=>normalizeAvbyAd(ad,now)));}
});
test('av.by refuses malformed contracts, rental, damaged, on-order and unsafe adverts',()=>{
 for(const payload of [{},{adverts:[]},'<html>Confirm You Are Human</html>',{...captures[2].response,page:0},{...captures[2].response,count:0}])assert.throws(()=>parseAvbyResponse(payload,now),/parse_error/);
 assert.equal(parseAvbyResponse({adverts:[],count:0,pageCount:0,page:1},now).adverts.length,0);
 for(const mutation of [{isRent:true},{status:'removed'},{price:{usd:{amount:0}}},{publicUrl:'https://evil.example/bmw/x5/143326913'},{publicUrl:'https://cars.av.by/bmw/x5/1'},{metadata:{...diesel.metadata,condition:{id:3}}},{metadata:{...diesel.metadata,onOrder:true}}])assert.equal(normalizeAvbyAd({...diesel,...mutation},now),undefined);
});
test('av.by missing facts stay unknown; electric, diesel hybrid and gasoline hybrid remain distinct',()=>{
 const modify=(fuel:string)=>({...diesel,properties:diesel.properties.filter(p=>!['engine_power','engine_capacity','engine_type'].includes(p.name)).concat([{name:'engine_type',value:fuel,id:16,fallbackType:'string'}])});
 const electric=normalizeAvbyAd(modify('электро'),now)!;
 assert.equal(electric.vehicle.fuelType,'electric');assert.equal(electric.vehicle.powerHp,undefined);assert.equal(electric.vehicle.engineCapacityCc,undefined);assert.equal(electric.quality?.facts.power?.origin,'unknown');
 assert.equal(normalizeAvbyAd(modify('дизель (гибрид)'),now)!.vehicle.fuelType,'diesel hybrid');
 assert.equal(normalizeAvbyAd(modify('бензин (гибрид)'),now)!.vehicle.fuelType,'gasoline hybrid');
 const unrelated=normalizeAvbyAd({...diesel,metadata:{...diesel.metadata,brandId:1181,modelId:1},properties:diesel.properties.map(p=>p.name==='brand'?{...p,value:'Toyota'}:p)},now,{query,mapping})!;
 assert.equal(unrelated.vehicle.make,'Toyota');
});
test('av.by request uses confirmed diesel, drive and individual gearbox codes without price bias',()=>{
 const strong=properties(buildAvbySearchRequest(query,mapping,'strong'));
 assert.deepEqual(strong.engine_type,[5]);assert.deepEqual(strong.drive_type,[3,4]);assert.deepEqual(strong.transmission_type,[1]);assert.deepEqual(strong.year,{min:2020,max:2022});assert.deepEqual(strong.engine_capacity,{min:2900,max:3100});assert.equal(strong.price_usd,undefined);
 for(const [transmission,id] of [['manual',2],['robot',3],['cvt',4]] as const)assert.deepEqual(properties(buildAvbySearchRequest({...query,transmission},mapping,'strong')).transmission_type,[id]);
 const moderate=properties(buildAvbySearchRequest(query,mapping,'moderate'));assert.deepEqual(moderate.year,{min:2019,max:2023});assert.deepEqual(moderate.engine_type,[5]);assert.equal(moderate.engine_capacity,undefined);assert.equal(moderate.engine_power_hp,undefined);
 const broad=properties(buildAvbySearchRequest(query,mapping,'broad'));assert.equal(broad.engine_type,undefined);assert.ok(!JSON.stringify(broad.brands).includes('generation'));
 const boundary=properties(buildAvbySearchRequest(query,{...mapping,generationIds:[4476,12934]},'strong'));assert.ok(!JSON.stringify(boundary.brands).includes('generation'));
});
test('av.by catalogs use captured nested options and resolve generation by year',async()=>{
 assert.equal(avbyFilterOptions(updates.at(-1)!.response,'model').length,38);
 assert.equal(findAvbyOption([{id:1,label:'3 серия'}],'3 Series')?.id,1);
 assert.equal(findAvbyOption([{id:1,label:'X5'},{id:2,label:'X5M'}],'X5')?.id,1);
 clearAvbyCache();const client=new AvbyClient(config,replay(()=>json(captures[2].response)));
 assert.deepEqual((await resolveAvbyVehicle(query,client)).generationIds,[4476]);
 assert.deepEqual((await resolveAvbyVehicle({...query,year:2024},client)).generationIds,[12934]);
 assert.deepEqual((await resolveAvbyVehicle({...query,year:2023},client)).generationIds,[12934,4476]);
 await assert.rejects(()=>resolveAvbyVehicle({...query,model:'does-not-exist'},client),/mapping_unavailable/);clearAvbyCache();
});
test('av.by supports models of other brands from runtime catalogs, without substituting BMW',async()=>{
 clearAvbyCache();const catalogForToyota={blocks:[{properties:[{name:'model',options:[{id:90001,label:'Test model'}]}]}]};
 const client=new AvbyClient(config,async()=>json(catalogForToyota));
 const result=await resolveAvbyVehicle({make:'Toyota',model:'Test model',year:2021},client);
 assert.equal(result.brand.id,1181);assert.equal(result.model.id,90001);clearAvbyCache();
});
test('av.by pagination is bounded, duplicates are removed and cached timestamps are preserved',async()=>{
 clearAvbyCache();const bodies:AvbySearchBody[]=[];
 const fetcher=replay(body=>{bodies.push(body);return json({...captures[2].response,page:body.page});});
 const provider=new AvbyMarketSearchProvider(config,fetcher),first=await provider.search(query);
 assert.ok(bodies.some(body=>body.page===2));assert.ok(bodies.length<=6);assert.ok(first.diagnostics.duplicateRawCount!>0);assert.equal(new Set(first.observations.map(row=>row.id)).size,first.observations.length);
 const count=bodies.length,second=await provider.search(query);
 assert.equal(bodies.length,count);assert.equal(second.diagnostics.requestCount,0);assert.ok(second.diagnostics.cacheHitCount!>0);assert.equal(second.observations[0].lastObservedAt,first.observations[0].lastObservedAt);
 await provider.search({...query,engine:{...query.engine,powerHp:340}});assert.ok(bodies.length>count);clearAvbyCache();
});
test('av.by total request budget includes catalog resolution and preserves partial data',async()=>{
 clearAvbyCache();const result=await new AvbyMarketSearchProvider({...config,maxRequests:3},replay(body=>json({...captures[2].response,page:body.page}))).search(query);
 assert.equal(result.diagnostics.requestCount,3);assert.equal(result.diagnostics.stopReason,'request_budget_reached');assert.ok(result.observations.length>0);assert.equal(result.diagnostics.status,'partial');clearAvbyCache();
});
test('av.by widens after reaching a page limit instead of ending the next pass prematurely',async()=>{
 clearAvbyCache();let count=0;
 const result=await new AvbyMarketSearchProvider({...config,maxPages:1},replay(body=>{count++;return json({...captures[2].response,adverts:[diesel],page:body.page});})).search(query);
 assert.equal(count,3);assert.deepEqual(result.diagnostics.searchPasses,['strong','moderate','broad']);assert.equal(result.observations.length,1);assert.equal(result.diagnostics.stopReason,'max_pages_reached');clearAvbyCache();
});
test('av.by keeps earlier pages on failure and never retries denial, throttling or human challenge',async()=>{
 clearAvbyCache();let count=0;
 const partial=await new AvbyMarketSearchProvider(config,replay(()=>++count===1?json(captures[2].response):new Response('Unavailable',{status:503}))).search(query);
 assert.ok(partial.observations.length>0);assert.equal(partial.diagnostics.reason,'provider_http_error');assert.equal(partial.diagnostics.status,'partial');assert.equal(count,2);
 for(const [status,body,reason] of [[403,'Forbidden','access_denied'],[423,'Locked','access_denied'],[468,'Denied','access_denied'],[429,'Wait','rate_limited'],[200,'<html>Confirm You Are Human</html>','access_denied']] as const){
  clearAvbyCache();count=0;const provider=new AvbyMarketSearchProvider(config,async()=>{count++;return new Response(body,{status});});
  await assert.rejects(()=>provider.search(query),new RegExp(reason));await assert.rejects(()=>provider.search({...query,year:2022}),new RegExp(reason));assert.equal(count,1);
 }clearAvbyCache();
});
test('av.by invalid JSON is not cached, timeout is explicit and requests carry no user session',async()=>{
 clearAvbyCache();let count=0;const client=new AvbyClient(config,async(_url,init)=>{count++;const headers=new Headers(init?.headers);assert.equal(headers.get('cookie'),null);assert.equal(headers.get('authorization'),null);assert.equal(headers.get('x-device-type'),'web.desktop');return json(count===1?{unexpected:true}:catalog);});
 await assert.rejects(()=>client.request('init'),/parse_error/);await client.request('init');assert.equal(count,2);
 clearAvbyCache();const timeout=new AvbyClient({...config,requestTimeoutMs:5},async(_url,init)=>new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new Error('aborted')))));
 await assert.rejects(()=>timeout.request('init'),/timeout/);clearAvbyCache();
});
test('CRM av.by market remains isolated from Kufar and reports access denial explicitly',async()=>{
 const repository=new InMemoryMarketObservationRepository();
 const avRows=Array.from({length:6},(_,i)=>{const row=normalizeAvbyAd({...diesel,id:100+i,publicUrl:`https://cars.av.by/bmw/x5/${100+i}`,price:{usd:{currency:'usd',amount:55000+i*500}}},now)!;return row;});
 await repository.upsertMany(avRows.map(row=>({...row,id:'kufar-'+row.id,source:{...row.source,providerId:'kufar'}})));
 let calls=0;const provider={id:'avby',search:async()=>{calls++;return {observations:avRows,diagnostics:{providerId:'avby',requestCount:1,rawCount:6,normalizedCount:6,rejectedCount:0,durationMs:1,status:'success' as const}};}};
 const available=await evaluateCrmMarket(query,'avby',{repository,providers:[provider,{...provider,id:'kufar'}],now});assert.equal(calls,1);assert.equal(available.valuation.status,'available');if(available.valuation.status==='available'){assert.equal(available.valuation.statistics!.sampleSize,6);assert.ok(available.valuation.listings!.every(row=>row.url!.startsWith('https://cars.av.by/')));}
 const empty=new InMemoryMarketObservationRepository();await empty.upsertMany(avRows.map(row=>({...row,id:'k-'+row.id,source:{...row.source,providerId:'kufar'}})));
 const denied=await evaluateCrmMarket(query,'avby',{repository:empty,providers:[{id:'avby',search:async()=>{throw new Error('avby_access_denied');}}],now});assert.equal(denied.availability,'access_denied');assert.equal(denied.valuation.status,'insufficient_data');if(denied.valuation.status==='insufficient_data')assert.match(denied.valuation.reason,/ограничивает автоматический доступ/);
 assert.equal(parseCrmMarketSource(null),'kufar');assert.equal(parseCrmMarketSource('avby'),'avby');assert.equal(parseCrmMarketSource('https://evil.example'),undefined);
});
