export type VinMarket = 'unknown' | 'europe' | 'usa' | 'china';
export const vinMarkets:VinMarket[]=['unknown','europe','usa','china'];
export function normalizeVin(value:string){return value.trim().toUpperCase().replace(/\s+/g,'');}
export function validateVin(value:unknown):{ok:true;vin:string}|{ok:false;error:string}{
  if(typeof value!=='string')return {ok:false,error:'Введите VIN из 17 латинских букв и цифр.'};
  const vin=normalizeVin(value);
  if(vin.includes('*'))return {ok:false,error:'Нужен полный VIN. Номер со скрытыми символами проверить нельзя.'};
  if(vin.length!==17)return {ok:false,error:'VIN должен содержать 17 символов.'};
  if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))return {ok:false,error:'Используйте латинские буквы и цифры. Буквы I, O и Q в VIN не применяются.'};
  return {ok:true,vin};
}
export function vinCheckDigit(vin:string){
  const values:Record<string,number>={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
  const weights=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  const sum=[...vin].reduce((total,char,index)=>total+(values[char]??Number(char))*weights[index],0),remainder=sum%11;
  const expected=remainder===10?'X':String(remainder);
  return {actual:vin[8],expected,matches:vin[8]===expected};
}
export function matchesMaskedVin(mask:string,vin:string){
  const normalized=normalizeVin(mask),candidate=validateVin(vin);
  return candidate.ok&&normalized.length===17&&/^[A-HJ-NPR-Z0-9*]{17}$/.test(normalized)&&[...normalized].every((char,index)=>char==='*'||char===candidate.vin[index]);
}
export function extractVinEvidence(mask:string,description:string){
  const candidates=[...new Set((description.toUpperCase().match(/(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/g)??[]).filter(vin=>/\d/.test(vin)))];
  const matching=candidates.filter(vin=>matchesMaskedVin(mask,vin));
  return {candidates,matching,status:matching.length===1?'found' as const:matching.length>1?'ambiguous' as const:candidates.length?'conflict' as const:'unavailable' as const};
}
export interface VinVehicleData {
  make?:string;model?:string;modelYear?:string;manufacturer?:string;bodyClass?:string;
  plantCountry?:string;plantCity?:string;fuel?:string;engineCapacityLiters?:string;powerHp?:string;transmission?:string;drive?:string;
}
export interface VinDecodeResult {
  provider:'nhtsa';status:'decoded'|'partial'|'not_found'|'unavailable';
  observedAt:string;cached:boolean;vehicle:VinVehicleData;failure?:'timeout'|'network'|'invalid_response'|'access_denied';
}
export const vinHistorySections=[
  {id:'accidents',label:'ДТП и повреждения'},
  {id:'mileage',label:'История пробега'},
  {id:'theft',label:'Розыск и угон'},
  {id:'encumbrances',label:'Залоги и ограничения'},
  {id:'service',label:'Сервисные записи'},
  {id:'auctions',label:'Аукционы и фотографии'},
] as const;
export const freeVinSources=[
  {market:'usa',label:'США · NICB VINCheck',url:'https://www.nicb.org/vincheck',description:'Угон, страховое списание и затопление по данным участвующих страховщиков. До пяти запросов за сутки на IP.'},
  {market:'usa',label:'США · отзывные кампании NHTSA',url:'https://www.nhtsa.gov/recalls',description:'Проверка открытых отзывных кампаний по VIN. Это не проверка ДТП или пробега.'},
  {market:'europe',label:'Польша · Historia Pojazdu',url:'https://historiapojazdu.gov.pl/',description:'История из государственного реестра. Кроме VIN нужны регистрационный номер и дата первой регистрации.'},
  {market:'europe',label:'Франция · HistoVec',url:'https://histovec.interieur.gouv.fr/',description:'Бесплатный отчёт запрашивает владелец и передаёт покупателю. Попросите продавца поделиться ссылкой.'},
  {market:'china',label:'Китай · отзывные кампании SAMR',url:'https://www.samrdprc.org.cn/qczh/index.html',description:'Проверка по VIN для кампаний с 2014 года. На сайте нужно пройти проверку человека.'},
] as const;
export interface VinCheckResult {
  vin:string;market:VinMarket;format:'valid';checkDigit:ReturnType<typeof vinCheckDigit>;
  decoder:VinDecodeResult;
  history:{status:'not_connected';sections:Array<{id:string;label:string;status:'not_checked'}>};
}
