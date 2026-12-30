import 'server-only';
import {readTextBody} from '@/lib/server/security/body';
import {normalizeVin,validateVin,vinCheckDigit,vinHistorySections,type VinCheckResult,type VinDecodeResult,type VinMarket,type VinVehicleData} from '@/lib/domain/vin';
const API='https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended';
const cache=new Map<string,{expires:number;result:VinDecodeResult}>();
const pending=new Map<string,Promise<VinDecodeResult>>();
export function clearVinLookupCache(){cache.clear();pending.clear();}
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
const fields:Record<keyof VinVehicleData,string>={make:'Make',model:'Model',modelYear:'ModelYear',manufacturer:'Manufacturer',bodyClass:'BodyClass',plantCountry:'PlantCountry',plantCity:'PlantCity',fuel:'FuelTypePrimary',engineCapacityLiters:'DisplacementL',powerHp:'EngineHP',transmission:'TransmissionStyle',drive:'DriveType'};
export function parseVinDecode(payload:unknown,vin:string,observedAt=new Date()):VinDecodeResult {
  if(!record(payload)||!Array.isArray(payload.Results)||payload.Results.length!==1||!record(payload.Results[0]))throw new Error('vin_invalid_response');
  const row=payload.Results[0];
  if(typeof row.VIN!=='string'||normalizeVin(row.VIN)!==vin)throw new Error('vin_invalid_response');
  const vehicle:VinVehicleData={};
  for(const [key,field] of Object.entries(fields)){
    const value=row[field];
    if(typeof value==='string'&&value.trim()&&value.trim().length<=240&&!/^(?:null|n\/a|not applicable|unknown)$/i.test(value.trim()))vehicle[key as keyof VinVehicleData]=value.trim();
  }
  const any=Object.keys(vehicle).length>0;
  const clean=typeof row.ErrorCode==='string'&&row.ErrorCode.split(',').every(code=>code.trim()==='0');
  return {provider:'nhtsa',status:!any?'not_found':clean&&vehicle.make&&vehicle.model&&vehicle.modelYear?'decoded':'partial',observedAt:observedAt.toISOString(),cached:false,vehicle};
}
async function decode(vin:string,fetcher:typeof fetch):Promise<VinDecodeResult>{
  const existing=cache.get(vin);
  if(existing&&existing.expires>Date.now())return {...existing.result,cached:true};
  const inflight=pending.get(vin);if(inflight)return inflight;
  const work=(async():Promise<VinDecodeResult>=>{
    const timeout=Number(process.env.VIN_LOOKUP_TIMEOUT_MS)||7000;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.min(15000,Math.max(1000,timeout)));
    try{
      const response=await fetcher(`${API}/${encodeURIComponent(vin)}?format=json`,{headers:{accept:'application/json','user-agent':'AutoVed VIN lookup/1.0'},signal:controller.signal,redirect:'error'});
      if(!response.ok)throw new Error([401,403,429].includes(response.status)?'vin_access_denied':'vin_network');
      const text=await readTextBody(response,1024*1024);if(!text.ok)throw new Error('vin_invalid_response');
      let payload:unknown;try{payload=JSON.parse(text.value);}catch{throw new Error('vin_invalid_response');}
      const result=parseVinDecode(payload,vin);
      if(cache.size>=200)cache.delete(cache.keys().next().value!);
      cache.set(vin,{expires:Date.now()+86400000,result});return result;
    }catch(error){
      const message=error instanceof Error?error.message:'';
      return {provider:'nhtsa',status:'unavailable',observedAt:new Date().toISOString(),cached:false,vehicle:{},failure:controller.signal.aborted?'timeout':message==='vin_invalid_response'?'invalid_response':message==='vin_access_denied'?'access_denied':'network'};
    }finally{clearTimeout(timer);}
  })();pending.set(vin,work);
  try{return await work;}finally{pending.delete(vin);}
}
export async function checkVin(value:string,market:VinMarket='unknown',fetcher:typeof fetch=fetch):Promise<VinCheckResult>{
  const parsed=validateVin(value);if(!parsed.ok)throw new Error(parsed.error);
  const vin=parsed.vin,decoder=await decode(vin,fetcher);
  return {vin,market,format:'valid',checkDigit:vinCheckDigit(vin),decoder,history:{status:'not_connected',sections:vinHistorySections.map(section=>({...section,status:'not_checked'}))}};
}
