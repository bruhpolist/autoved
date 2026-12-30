import type {MarketRetrievalPass,VehicleMarketQuery} from '@/lib/domain/market/types';
import {normalizeMarketDrivetrain,normalizeMarketFuelType,normalizeMarketTransmission} from '@/lib/domain/market/query';
import type {AvbyMapping,AvbyProperty,AvbySearchBody} from './types';
import {marketYearRange} from '@/lib/domain/market/filters';
// IDs confirmed by the supplied /init response (2026-11-10), not inferred from display order.
const fuelIds:Record<string,number[]>={gasoline:[1],'gasoline lpg':[2],'gasoline methane':[3],diesel:[5],'gasoline hybrid':[4],'diesel hybrid':[6],hybrid:[4,6],electric:[7]};
const transmissionIds:Record<string,number[]>={automatic:[1],manual:[2],robot:[3],cvt:[4]};
const driveIds:Record<string,number[]>={front:[1],rear:[2],all:[3,4]};
export function buildAvbySearchRequest(query:VehicleMarketQuery,mapping:AvbyMapping,pass:MarketRetrievalPass,page=1):AvbySearchBody {
  const brand=[{name:'exclude',value:false},{name:'brand',value:mapping.brand.id},{name:'model',value:mapping.model.id}];
  // Multiple generations sharing a boundary year stay unfiltered remotely and are checked locally.
  if(pass!=='broad'&&mapping.generationIds.length===1)brand.push({name:'generation',value:mapping.generationIds[0]});
  const radius=pass==='strong'?1:2;
  const range=query.matchMode==='strict'?marketYearRange(query):{from:query.year-radius,to:query.year+radius};
  const properties:AvbyProperty[]=[{name:'brands',property:6,value:[brand]},{name:'year',value:{min:range.from,max:range.to}},{name:'price_currency',value:2}];
  const add=(name:string,value:unknown)=>{if(value!==undefined)properties.push({name,value});};
  const fuel=query.engine?.fuelType&&fuelIds[query.engine.fuelType]?query.engine.fuelType:normalizeMarketFuelType(query.engine?.fuelType);
  if(pass!=='broad'&&fuel)add('engine_type',fuelIds[fuel]);
  if(pass==='strong'){
    const capacity=query.engine?.engineCapacityCc,power=query.engine?.powerHp;
    // The provider exposes liters to one decimal: include the neighboring rounded bucket.
    if(capacity&&fuel!=='electric'){const rounded=Math.round(capacity/100)*100;add('engine_capacity',query.matchMode==='strict'?{min:rounded,max:rounded}:{min:Math.max(100,rounded-100),max:rounded+100});}
    if(power)add('engine_power_hp',query.matchMode==='strict'?{min:power,max:power}:{min:Math.max(1,Math.floor(power*0.9)),max:Math.ceil(power*1.1)});
    const transmission=normalizeMarketTransmission(query.transmission),drive=normalizeMarketDrivetrain(query.drivetrain);
    if(transmission)add('transmission_type',transmissionIds[transmission]);
    if(drive)add('drive_type',driveIds[drive]);
  }
  return {page,properties,sorting:1};
}
