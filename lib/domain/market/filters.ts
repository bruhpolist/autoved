import {extractGenerationCodes,normalizeMarketDrivetrain,normalizeMarketFuelType,normalizeMarketTransmission} from './query'
import type {MarketFactKey,MarketListing,VehicleMarketQuery} from './types'

export function marketYearRange(query:VehicleMarketQuery) {
  return query.yearRange??{from:query.year,to:query.year}
}
function name(value?:string){return (value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'')}
function reported(listing:MarketListing,key:MarketFactKey){const origin=listing.quality?.facts[key]?.origin;return origin!=='unknown'&&origin!=='derived_structured'}
function generationMatches(query:string,listing:MarketListing){
  if(!listing.generation||!reported(listing,'generation'))return false
  const expected=extractGenerationCodes(query),actual=extractGenerationCodes(listing.generation)
  const raw=listing.quality?.facts.generation?.rawValue??listing.generation
  const restyle=(value:string)=>/рестайл|restyl|facelift/i.test(value)
  if(restyle(query)&&!restyle(raw))return false
  if(expected.length){
    if(!expected.some(code=>actual.includes(code)))return false
    const codeOnly=expected.some(code=>name(code)===name(query))
    if(!codeOnly&&restyle(query)!==restyle(raw))return false
    return true
  }
  return name(query)===name(raw)
}
function fuel(value?:string){
  if(!value)return undefined
  if(/lpg|пропан|бутан/i.test(value))return 'gasoline lpg'
  if(/methane|метан/i.test(value))return 'gasoline methane'
  return normalizeMarketFuelType(value)
}
/** Hard constraints for CRM. Missing or taxonomy-derived selected fields cannot prove a match. */
export function strictMarketRejectionReasons(query:VehicleMarketQuery,listing:MarketListing):string[]{
  const reasons:string[]=[],range=marketYearRange(query)
  if(name(query.make)!==name(listing.make))reasons.push('Другая марка')
  if(name(query.model)!==name(listing.model))reasons.push('Другая модель')
  if(!Number.isInteger(listing.year)||listing.year<range.from||listing.year>range.to)reasons.push('Год вне выбранного диапазона')
  if(query.generation&&!generationMatches(query.generation,listing))reasons.push('Поколение не подтверждено')
  const expectedFuel=fuel(query.engine?.fuelType),actualFuel=fuel(listing.fuelType)
  if(query.engine?.fuelType&&(!reported(listing,'fuel')||!expectedFuel||!actualFuel||(expectedFuel==='hybrid'?!actualFuel.includes('hybrid'):expectedFuel!==actualFuel)))reasons.push('Тип топлива не совпадает или не указан')
  if(query.engine?.engineCapacityCc!==undefined){
    const capacity=listing.engineCapacityCc
    const rounded=listing.quality?.flags?.includes('provider_rounded_engine_capacity')||listing.quality?.facts.engineCapacity?.source==='kufar.ad_parameters.cars_capacity'
    const matches=capacity!==undefined&&(rounded?Math.round(capacity/100)===Math.round(query.engine.engineCapacityCc/100):capacity===query.engine.engineCapacityCc)
    if(!reported(listing,'engineCapacity')||!matches)reasons.push('Объём двигателя не совпадает или не указан')
  }
  if(query.engine?.powerHp!==undefined&&(!reported(listing,'power')||listing.powerHp!==query.engine.powerHp))reasons.push('Мощность не совпадает или не указана')
  if(query.drivetrain&&(!reported(listing,'drivetrain')||!listing.drivetrain||normalizeMarketDrivetrain(listing.drivetrain)!==normalizeMarketDrivetrain(query.drivetrain)))reasons.push('Привод не совпадает или не указан')
  if(query.transmission&&(!reported(listing,'transmission')||!listing.transmission||normalizeMarketTransmission(listing.transmission)!==normalizeMarketTransmission(query.transmission)))reasons.push('КПП не совпадает или не указана')
  if(query.mileageKm!==undefined&&(!reported(listing,'mileage')||listing.mileageKm!==query.mileageKm))reasons.push('Пробег не совпадает или не указан')
  return reasons
}
