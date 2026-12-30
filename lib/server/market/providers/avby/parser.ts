import 'server-only';
import {buildObservationIdentity} from '@/lib/domain/market/identity';
import {normalizeMarketDrivetrain,normalizeMarketFuelType,normalizeMarketGeneration,normalizeMarketTransmission} from '@/lib/domain/market/query';
import {factQuality} from '@/lib/domain/market/quality';
import type {MarketObservation,VehicleMarketQuery} from '@/lib/domain/market/types';
import {AvbyProviderError} from './client';
import {record,type AvbyPage,type AvbyRecord,type AvbyMapping} from './types';
import {findAvbyOption} from './taxonomy';

export function parseAvbyResponse(payload:unknown,observedAt:Date):AvbyPage {
  if(!record(payload)||!Array.isArray(payload.adverts)||!payload.adverts.every(record)||
    !Number.isSafeInteger(payload.count)||Number(payload.count)<0||!Number.isSafeInteger(payload.page)||Number(payload.page)<1||
    !Number.isSafeInteger(payload.pageCount)||Number(payload.pageCount)<0||
    (Number(payload.count)>0&&(Number(payload.pageCount)<Number(payload.page)||payload.adverts.length===0))||
    (Number(payload.count)===0&&payload.adverts.length>0))throw new AvbyProviderError('parse_error');
  return {adverts:payload.adverts,count:Number(payload.count),page:Number(payload.page),pageCount:Number(payload.pageCount),observedAt};
}
function numeric(value:unknown,min:number,max:number){const n=typeof value==='number'?value:typeof value==='string'&&/^\d+(?:[.,]\d+)?$/.test(value.trim())?Number(value.replace(',','.')):NaN;return Number.isFinite(n)&&n>=min&&n<=max?n:undefined;}
export function normalizeAvbyAd(ad:AvbyRecord,observedAt:Date,context?:{query:VehicleMarketQuery;mapping:AvbyMapping}):MarketObservation|undefined {
  if(!Number.isSafeInteger(ad.id)||Number(ad.id)<=0||ad.advertType!=='cars'||ad.isRent!==false||ad.status!=='active')return;
  const metadata=record(ad.metadata)?ad.metadata:{};
  const condition=record(metadata.condition)?metadata.condition:{};
  if(condition.id===3||condition.id===4||metadata.onOrder===true)return;
  const fields=new Map<string,unknown>();
  if(Array.isArray(ad.properties))for(const field of ad.properties)if(record(field)&&typeof field.name==='string')fields.set(field.name,field.value);
  const str=(key:string)=>typeof fields.get(key)==='string'?String(fields.get(key)).trim():undefined;
  if(/аварийн|на запчасти/i.test(str('condition')??''))return;
  let make=str('brand'),model=str('model');
  const year=numeric(ad.year??fields.get('year'),1900,new Date().getFullYear()+1);
  const price=record(ad.price)&&record(ad.price.usd)?ad.price.usd:undefined;
  const usd=price&&price.currency==='usd'?numeric(price.amountFiat??price.amount,1,1e9):undefined;
  if(!make||!model||!year||!Number.isInteger(year)||usd===undefined)return;
  let sourceUrl:URL;try{sourceUrl=new URL(String(ad.publicUrl));}catch{return;}
  if(sourceUrl.origin!=='https://cars.av.by'||sourceUrl.username||sourceUrl.password||!/^\/[a-z0-9-]+\/[a-z0-9-]+\/\d+$/.test(sourceUrl.pathname)||sourceUrl.pathname.split('/').at(-1)!==String(ad.id))return;
  sourceUrl.search='';sourceUrl.hash='';
  // Canonical query spelling is safe only when source IDs independently establish the same model.
  if(context&&metadata.brandId===context.mapping.brand.id&&metadata.modelId===context.mapping.model.id&&findAvbyOption([context.mapping.brand],make)&&findAvbyOption([context.mapping.model],model)){make=context.query.make;model=context.query.model;}
  const rawFuel=str('engine_type');
  const fuelType=/электро/i.test(rawFuel??'')?'electric':/гибрид/i.test(rawFuel??'')?(/дизель/i.test(rawFuel??'')?'diesel hybrid':'gasoline hybrid'):/пропан|бутан/i.test(rawFuel??'')?'gasoline lpg':/метан/i.test(rawFuel??'')?'gasoline methane':normalizeMarketFuelType(rawFuel);
  const rawCapacity=str('engine_capacity');
  const liters=numeric(rawCapacity,0.1,20);
  const engineCapacityCc=fuelType==='electric'||liters===undefined?undefined:Math.round(liters*1000);
  const powerHp=numeric(fields.get('engine_power'),1,9999),mileageKm=numeric(fields.get('mileage_km'),0,1e7);
  const drivetrain=/полн/i.test(str('drive_type')??'')?'all':normalizeMarketDrivetrain(str('drive_type'));
  const transmission=normalizeMarketTransmission(str('transmission_type'));
  const generation=normalizeMarketGeneration(str('generation'),model);
  const publishedAt=typeof ad.publishedAt==='string'&&Number.isFinite(Date.parse(ad.publishedAt))?new Date(ad.publishedAt).toISOString():undefined;
  const at=observedAt.toISOString(),externalId=String(ad.id);
  const facts=Object.fromEntries(Object.entries({make,model,year,generation,fuel:fuelType,engineCapacity:engineCapacityCc,power:powerHp,drivetrain,transmission,mileage:mileageKm,price:usd,currency:'USD',publishedAt}).map(([key,value])=>[key,value===undefined?factQuality('unknown',{reason:'not_present_in_api_response'}):factQuality('normalized',{source:key==='price'?'avby.price.usd':'avby.properties',rawValue:String(value),...(key==='engineCapacity'?{reason:'provider_rounded_liters'}:{})})]));
  if(generation)facts.generation=factQuality('normalized',{source:'avby.properties.generation',rawValue:str('generation')});
  return {
    id:buildObservationIdentity({providerId:'avby',externalId,make,model,year,generation,priceAmount:usd,priceCurrency:'USD',mileageKm,sourceUrl:sourceUrl.href}),
    source:{providerId:'avby',externalId},vehicle:{make,model,year,generation,fuelType,engineCapacityCc,powerHp,drivetrain,transmission},
    price:{originalAmount:usd,originalCurrency:'USD',normalizedUsd:usd,fxSnapshotDate:at},mileageKm,sourceUrl:sourceUrl.href,publishedAt,firstObservedAt:at,lastObservedAt:at,
    quality:{facts,flags:['provider_usd_price',...(engineCapacityCc===undefined?[]:['provider_rounded_engine_capacity'])]},
  };
}
export function parseAvbyPage(payload:unknown,query:VehicleMarketQuery,observedAt:Date){
  void query;
  const page=parseAvbyResponse(payload,observedAt);
  const observations=page.adverts.map(ad=>normalizeAvbyAd(ad,observedAt)).filter((ad):ad is MarketObservation=>!!ad);
  return {...page,observations,rawCount:page.adverts.length,rejectedCount:page.adverts.length-observations.length};
}
