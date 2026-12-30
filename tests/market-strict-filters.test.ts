import test from 'node:test';
import assert from 'node:assert/strict';
import {marketYearRange,strictMarketRejectionReasons} from '../lib/domain/market/filters';
import {observationToListing} from '../lib/domain/market/identity';
import {selectComparableListings} from '../lib/domain/market/comparables';
import {normalizeAvbyAd} from '../lib/server/market/providers/avby/parser';
import {buildAvbySearchRequest} from '../lib/server/market/providers/avby/request';
import {AvbyMarketSearchProvider,clearAvbyCache} from '../lib/server/market/providers/avby/provider';
import {buildKufarSearchRequests} from '../lib/server/market/providers/kufar/request';
import {KufarMarketSearchProvider} from '../lib/server/market/providers/kufar/provider';
import {getKufarProviderConfig} from '../lib/server/market/providers/kufar/config';
import {mapVehicleMarketQueryToKufar} from '../lib/server/market/providers/kufar/taxonomy';
import {clearKufarCache} from '../lib/server/market/providers/kufar/client';
import {validateVehicleMarketQuery} from '../lib/server/market/validation';
import type {VehicleMarketQuery} from '../lib/domain/market/types';
import avCaptures from './fixtures/avby/apply-captured.json';
import updates from './fixtures/avby/update-captured.json';
import audiCapture from './fixtures/kufar/audi-a4-2021-2023.json';
const now=new Date('2026-11-10T12:00:00Z');
const raw=avCaptures[2].response.adverts.find(ad=>ad.id===143326913)!;
const row=observationToListing(normalizeAvbyAd(raw,now)!);
const query:VehicleMarketQuery={make:'BMW',model:'X5',year:2021,yearRange:{from:2021,to:2021},matchMode:'strict'};
const mapping={brand:{id:8,label:'BMW'},model:{id:5867,label:'X5'},generations:[],generationIds:[]};
test('strict exact year and explicit ranges reject surrounding years and accept every year inside a wide range',()=>{
 for(const year of [2019,2020,2021,2022,2023])assert.equal(strictMarketRejectionReasons(query,{...row,year}).length===0,year===2021);
 const rangeQuery={...query,yearRange:{from:2021,to:2026}};
 const selection=selectComparableListings(rangeQuery,[2020,2021,2022,2023,2024,2025,2026,2027].map(year=>({...row,id:String(year),year})));
 assert.deepEqual(selection.comparableListings.map(match=>match.listing.year),[2021,2022,2023,2024,2025,2026]);
 assert.equal(selection.comparableListings.at(-1)?.diagnostics.yearDistance,5);
});
test('strict fields require actual matching facts and reject missing, inferred or merely similar values',()=>{
 const exact={...query,generation:'G05',engine:{fuelType:'diesel',engineCapacityCc:2993,powerHp:265},drivetrain:'all',transmission:'automatic'};
 assert.deepEqual(strictMarketRejectionReasons(exact,row),[]);
 for(const patch of [{powerHp:260},{powerHp:undefined},{drivetrain:'rear'},{drivetrain:undefined},{transmission:'robot'},{transmission:undefined},{fuelType:'diesel hybrid'},{fuelType:undefined},{engineCapacityCc:2000}])assert.ok(strictMarketRejectionReasons(exact,{...row,...patch}).length>0,JSON.stringify(patch));
 assert.ok(strictMarketRejectionReasons(exact,{...row,quality:{...row.quality!,facts:{...row.quality?.facts,power:{origin:'derived_structured'}}}}).length>0);
 assert.ok(strictMarketRejectionReasons({...query,generation:'G05 · Рестайлинг'},row).length>0);
 const hybridQuery={...query,engine:{fuelType:'hybrid'}};
 assert.equal(selectComparableListings(hybridQuery,[{...row,fuelType:'gasoline hybrid'}]).comparableListings.length,1);
 assert.equal(selectComparableListings({...query,engine:{fuelType:'gasoline'}},[{...row,fuelType:'gasoline hybrid'}]).comparableListings.length,0);
});
test('year bounds and selected fields are validated rather than silently discarded',()=>{
 for(const yearRange of [{from:2023,to:2021},{from:2021.5,to:2023},{from:1980,to:2023},{from:2021,to:2030},{from:'2021',to:2023}])assert.equal(validateVehicleMarketQuery({...query,yearRange}).ok,false);
 for(const patch of [{engine:{powerHp:-1}},{engine:{fuelType:'unknown'}},{transmission:'unknown'},{drivetrain:'unknown'},{year:2021.5}])assert.equal(validateVehicleMarketQuery({...query,...patch}).ok,false);
 assert.equal(validateVehicleMarketQuery(query).ok,true);assert.deepEqual(marketYearRange({...query,yearRange:undefined}),{from:2021,to:2021});
});
test('Kufar and av.by requests encode exactly the selected range and retain configuration',()=>{
 const configured={...query,yearRange:{from:2021,to:2023},engine:{fuelType:'diesel',engineCapacityCc:2993,powerHp:265},drivetrain:'all',transmission:'automatic'};
 const mapped=mapVehicleMarketQueryToKufar(configured)!;
 const kufar=buildKufarSearchRequests(configured,mapped,'strong',getKufarProviderConfig());
 assert.equal(kufar.length,1);assert.equal(kufar[0].params.get('rgd'),'r:2021,2023');assert.equal(kufar[0].params.get('cre'),'2');assert.equal(kufar[0].params.get('crca'),'190');
 assert.equal(buildKufarSearchRequests(query,mapped,'strong',getKufarProviderConfig())[0].params.get('rgd'),'2021');
 const av=Object.fromEntries(buildAvbySearchRequest(configured,mapping,'strong').properties.map(p=>[p.name,p.value]));
 assert.deepEqual(av.year,{min:2021,max:2023});assert.deepEqual(av.engine_capacity,{min:3000,max:3000});assert.deepEqual(av.engine_power_hp,{min:265,max:265});assert.deepEqual(av.drive_type,[3,4]);assert.deepEqual(av.transmission_type,[1]);
});
test('Kufar strict provider returns exact-year or range results without widening or relaxing missing power',async()=>{
 clearKufarCache();const original=globalThis.fetch;const params:URLSearchParams[]=[];
 globalThis.fetch=async input=>{params.push(new URL(String(input)).searchParams);return Response.json(audiCapture);};
 try{
  const base:VehicleMarketQuery={make:'Audi',model:'A4',year:2021,matchMode:'strict',yearRange:{from:2021,to:2021}};
  const exact=await new KufarMarketSearchProvider().search(base);assert.equal(exact.observations.length,6);assert.ok(exact.observations.every(ad=>ad.vehicle.year===2021));assert.deepEqual(exact.diagnostics.searchPasses,['strong']);
  const range=await new KufarMarketSearchProvider().search({...base,yearRange:{from:2021,to:2023}});assert.equal(range.observations.length,15);assert.equal(params.at(-1)?.get('rgd'),'r:2021,2023');
  const configured=await new KufarMarketSearchProvider().search({...base,engine:{powerHp:9999}});assert.equal(configured.observations.length,0);assert.deepEqual(configured.diagnostics.searchPasses,['strong']);
 }finally{globalThis.fetch=original;clearKufarCache();}
});
test('av.by strict provider checks source facts independently of the remote filters',async()=>{
 clearAvbyCache();const requested:Record<string,unknown>[]=[];
 const fetcher:typeof fetch=async(input,init)=>{
  if(String(input).includes('/init'))return Response.json({blocks:[{properties:updates[2].response.properties}]});
  const body=JSON.parse(String(init?.body));requested.push(body);
  return Response.json({...avCaptures[2].response,page:body.page,pageCount:1});
 };
 const provider=new AvbyMarketSearchProvider({requestTimeoutMs:1000,maxPages:2,maxRequests:9,maxObservations:100,cacheTtlMs:60000},fetcher);
 const result=await provider.search(query);assert.ok(result.observations.length>0);assert.ok(result.observations.every(ad=>ad.vehicle.year===2021));assert.deepEqual(result.diagnostics.searchPasses,['strong']);assert.equal(requested.length,1);
 const noPower=await provider.search({...query,engine:{powerHp:9999}});assert.equal(noPower.observations.length,0);assert.deepEqual(noPower.diagnostics.searchPasses,['strong']);
 clearAvbyCache();
});
