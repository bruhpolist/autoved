import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateMarketValuationFromListings} from '../lib/domain/market/valuation';
import {parseMarketResponse} from '../lib/domain/market/api';
import {evaluateCrmMarket} from '../lib/server/market/crm-market';
import {InMemoryMarketObservationRepository} from '../lib/domain/market/observation-repository';
import type {MarketListing,MarketObservation} from '../lib/domain/market/types';
const now=new Date('2026-11-10T12:00:00Z');
const listing=(id:number,year:number):MarketListing=>({id:String(id),provider:'kufar',make:'Audi',model:'A4',year,price:{amount:30000,currency:'USD',normalizedUsd:30000},observedAt:now.toISOString()});
test('one matching Tonale advert is reported without manufacturing a market valuation',()=>{
 const row={...listing(1,2023),make:'Alfa Romeo',model:'Tonale',fuelType:'gasoline hybrid'};
 const valuation=evaluateMarketValuationFromListings({make:'Alfa Romeo',model:'Tonale',year:2023},[row]);
 assert.equal(valuation.status,'insufficient_data');assert.equal(valuation.sample?.comparableCount,1);assert.equal(valuation.sample?.minimumComparables,4);assert.deepEqual(valuation.sample?.years,[{year:2023,count:1}]);
 const parsed=parseMarketResponse({ok:true,valuation});assert.equal(parsed.sample?.exactYearCount,1);
});
test('market sample counts distinguish target-year adverts from nearby-year comparables',()=>{
 const years=[...Array(14).fill(2019),...Array(7).fill(2020),...Array(6).fill(2021),...Array(5).fill(2022),...Array(4).fill(2023)];
 const valuation=evaluateMarketValuationFromListings({make:'Audi',model:'A4',year:2021},years.map((year,index)=>listing(index,year)));
 assert.equal(valuation.status,'available');assert.equal(valuation.sample?.comparableCount,36);assert.equal(valuation.sample?.exactYearCount,6);assert.equal(valuation.sample?.nearbyYearCount,30);
 assert.equal(valuation.sample!.years.reduce((sum,row)=>sum+row.count,0),36);
 const parsed=parseMarketResponse({ok:true,valuation});assert.deepEqual(parsed.sample,valuation.sample);
 assert.throws(()=>parseMarketResponse({ok:true,valuation:{...valuation,sample:{...valuation.sample,exactYearCount:36}}}),/выборка/);
});
test('CRM applies explicit year boundaries to saved and live observations after previous searches',async()=>{
 const repository=new InMemoryMarketObservationRepository();
 const rows:MarketObservation[]=Array.from({length:7},(_,yearIndex)=>Array.from({length:4},(_,index)=>({id:`${yearIndex}-${index}`,source:{providerId:'kufar',externalId:`${yearIndex}-${index}`},vehicle:{make:'Audi',model:'A4',year:2018+yearIndex},price:{originalAmount:30000,originalCurrency:'USD',normalizedUsd:30000},firstObservedAt:now.toISOString(),lastObservedAt:now.toISOString()}))).flat();
 await repository.upsertMany(rows);
 const provider={id:'kufar',search:async()=>({observations:rows,diagnostics:{providerId:'kufar',requestCount:1,rawCount:rows.length,normalizedCount:rows.length,rejectedCount:0,durationMs:1,status:'success' as const}})};
 const result=await evaluateCrmMarket({make:'Audi',model:'A4',year:2021,yearRange:{from:2021,to:2023}},'kufar',{repository,providers:[provider],now});
 assert.equal(result.valuation.status,'available');assert.equal(result.valuation.sample?.comparableCount,12);assert.deepEqual(result.valuation.sample?.years.map(row=>row.year),[2021,2022,2023]);
 const exact=await evaluateCrmMarket({make:'Audi',model:'A4',year:2021},'kufar',{repository,providers:[provider],now});
 assert.equal(exact.valuation.sample?.comparableCount,4);assert.deepEqual(exact.valuation.sample?.years,[{year:2021,count:4}]);
 assert.equal((await repository.search({make:'Audi',model:'A4',year:2021})).length,28);
});
