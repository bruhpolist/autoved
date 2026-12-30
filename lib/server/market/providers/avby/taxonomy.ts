import 'server-only';
import snapshot from './catalog-snapshot.json';
import {AvbyClient,AvbyProviderError} from './client';
import {record,type AvbyOption,type AvbyMapping} from './types';
import type {VehicleMarketQuery} from '@/lib/domain/market/types';
import {extractGenerationCodes} from '@/lib/domain/market/query';
import {marketYearRange} from '@/lib/domain/market/filters';
export function normalizeAvbyName(value:string){return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');}
const aliases:Record<string,string>={vw:'volkswagen',mercedes:'mercedesbenz',lada:'ladaваз',ваз:'ladaваз'};
function name(value:string){const normalized=normalizeAvbyName(value).replace(/^(\d+)(series|серия)$/,'$1series').replace(/класс$/,'class');return aliases[normalized]??normalized;}
export function findAvbyOption(options:AvbyOption[],label:string) {
  const matches=options.filter(option=>!option.disabled&&name(option.label)===name(label));
  return matches.length===1?matches[0]:undefined;
}
// Traverse filter containers, never advert metadata, photos or descriptions.
export function avbyFilterOptions(payload:unknown,field:string):AvbyOption[] {
  const found=new Map<number,AvbyOption>();
  function walk(node:unknown,depth=0){if(depth>16)return;if(Array.isArray(node)){node.forEach(value=>walk(value,depth+1));return;}if(!record(node))return;
    if(node.name===field&&Array.isArray(node.options))for(const raw of node.options){if(!record(raw)||!Number.isInteger(raw.id)||typeof raw.label!=='string')continue;const metadata=record(raw.metadata)?raw.metadata:{};found.set(Number(raw.id),{id:Number(raw.id),label:raw.label,name:typeof raw.name==='string'?raw.name:undefined,disabled:raw.disabled===true,metadata:{yearFrom:typeof metadata.yearFrom==='number'?metadata.yearFrom:undefined,yearTo:typeof metadata.yearTo==='number'?metadata.yearTo:undefined}});}
    for(const key of ['blocks','rows','propertyGroups','properties','nested','value'])if(key in node)walk(node[key],depth+1);
  }walk(payload);return [...found.values()];
}
export async function resolveAvbyVehicle(query:VehicleMarketQuery,client:AvbyClient):Promise<AvbyMapping> {
  let brands:AvbyOption[]=snapshot.brands;
  let brand=findAvbyOption(brands,query.make);
  if(!brand){const init=await client.request('init');brands=avbyFilterOptions(init.payload,'brand');brand=findAvbyOption(brands,query.make);}
  if(!brand)throw new AvbyProviderError('mapping_unavailable');
  // /init with the selected brand returns its current models; no guessed numeric model IDs.
  const brandParams=new URLSearchParams({'brands[0][brand]':String(brand.id),'price_currency':'2'});
  const catalog=await client.request('init',undefined,brandParams);
  const model=findAvbyOption(avbyFilterOptions(catalog.payload,'model'),query.model);
  if(!model)throw new AvbyProviderError('mapping_unavailable');
  let generations=avbyFilterOptions(catalog.payload,'generation');
  if(query.generation){const params=new URLSearchParams(brandParams);params.set('brands[0][model]',String(model.id));const detail=await client.request('init',undefined,params);generations=avbyFilterOptions(detail.payload,'generation');}
  const codes=extractGenerationCodes(query.generation);
  const range=marketYearRange(query);
  const compatible=generations.filter(option=>!option.disabled&&(!option.metadata?.yearFrom||range.to>=option.metadata.yearFrom)&&(!option.metadata?.yearTo||range.from<=option.metadata.yearTo));
  const exact=query.generation?findAvbyOption(compatible,query.generation):undefined;
  const codeMatches=compatible.filter(option=>extractGenerationCodes(option.label).some(code=>codes.includes(code))).map(option=>option.id);
  const codeOnly=codes.some(code=>normalizeAvbyName(code)===normalizeAvbyName(query.generation??''));
  const generationIds=codeOnly?codeMatches:exact?[exact.id]:codes.length?codeMatches:[];
  return {brand,model,generations,generationIds};
}
