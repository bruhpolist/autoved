import type { MarketStatistics,MarketSampleSummary, VehicleMarketQuery } from "./types";
import type { LeadMarketValuation } from "../valuation/types";
import { normalizeMarketDrivetrain,normalizeMarketFuelType,normalizeMarketGeneration,normalizeMarketTransmission } from "./query";
import type { ConsumerImportInput } from "../calculators/import";
export type MarketApiValuation = LeadMarketValuation & {source?:"kufar"|"avby";availability?:string;sample?:MarketSampleSummary;statistics?:MarketStatistics;listings?:{id:string;price:number;url?:string;year:number;observedAt:string}[]};
export function importMarketQuery(input:ConsumerImportInput):VehicleMarketQuery|undefined {
  const v=input.vehiclePreference;
  if(!v?.makeName||!v.modelName||!input.vehicleYear)return;
  return {make:v.makeName,model:v.modelName,year:input.vehicleYear,generation:normalizeMarketGeneration(v.generationName,v.modelName),
    engine:{fuelType:normalizeMarketFuelType(v.fuelType??(input.engineType==="any"?undefined:input.engineType)),engineCapacityCc:input.engineCapacityCc??(input.engineVolumeLiters?Math.round(input.engineVolumeLiters*1000):undefined),powerHp:v.powerHp},
    drivetrain:normalizeMarketDrivetrain(v.drivetrain),transmission:normalizeMarketTransmission(v.transmission)};
}
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==="object"&&!Array.isArray(value);}
export function parseMarketResponse(payload:unknown):MarketApiValuation {
  if(!record(payload)||payload.ok!==true||!record(payload.valuation))throw new Error("Не удалось прочитать ответ рынка");
  const v=payload.valuation;
  const metadata={source:payload.source==="kufar"||payload.source==="avby"?payload.source:undefined,availability:typeof payload.availability==="string"?payload.availability:undefined,sample:parseMarketSample(v.sample)} as Pick<MarketApiValuation,"source"|"availability"|"sample">;
  if(v.status==="insufficient_data")return {...metadata,status:"insufficient_data",reason:typeof v.reason==="string"?v.reason:"Недостаточно сопоставимых объявлений",evaluatedAt:typeof v.evaluatedAt==="string"?v.evaluatedAt:new Date().toISOString()};
  if(v.status!=="available"||!record(v.range)||![v.range.low,v.range.high,v.median,v.comparableCount].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>0)||Number(v.range.low)>Number(v.range.high))throw new Error("Не удалось прочитать цены рынка");
  if(!["high","medium","low"].includes(String(v.confidence))||!["fresh","aging","stale"].includes(String(v.freshness))||v.range.currency!=="USD"||typeof v.evaluatedAt!=="string"||!Number.isFinite(Date.parse(v.evaluatedAt))||!Number.isInteger(v.comparableCount))throw new Error("Некорректные параметры рыночной оценки");
  if(v.statistics!==undefined){
    const stats=v.statistics;
    if(!record(stats)||stats.currency!=="USD"||![stats.minPrice,stats.maxPrice,stats.medianPrice,stats.lowerQuartile,stats.upperQuartile,stats.sampleSize].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>0)||Number(stats.minPrice)>Number(stats.medianPrice)||Number(stats.medianPrice)>Number(stats.maxPrice))throw new Error("Некорректная статистика рынка");
  }
  return {...v,...metadata} as unknown as MarketApiValuation;
}
function parseMarketSample(value:unknown):MarketSampleSummary|undefined {
  if(value===undefined)return;
  if(!record(value)||![value.targetYear,value.candidateCount,value.comparableCount,value.exactYearCount,value.nearbyYearCount,value.minimumComparables].every(n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0)||!Array.isArray(value.years))throw new Error('Некорректная выборка рынка');
  const years=value.years;
  if(!years.every(row=>record(row)&&Number.isSafeInteger(row.year)&&Number.isSafeInteger(row.count)&&Number(row.count)>0)||new Set(years.map(row=>row.year)).size!==years.length||years.reduce((sum,row)=>sum+row.count,0)!==value.comparableCount||Number(value.exactYearCount)+Number(value.nearbyYearCount)!==value.comparableCount||Number(value.minimumComparables)<1||Number(value.comparableCount)>Number(value.candidateCount)||(years.find(row=>row.year===value.targetYear)?.count??0)!==value.exactYearCount)throw new Error('Некорректная выборка рынка');
  return value as unknown as MarketSampleSummary;
}
