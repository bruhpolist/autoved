import {indicativeImportRegulatoryCosts,type ImportCalculationInput,type EaeuStatus,type ImportDealStructure} from "../calculators/import";
import {evaluateImportFormula,formulaValues} from "../calculators/import-formulas";
import {operationsFromSettings,type SiteSettings} from "./settings";
export interface StaffQuoteInput {
  source:"europe"|"russia";year:number;engineCC:number;fuel:"gasoline"|"diesel"|"hybrid"|"electric";
  releaseDate?:string;eaeuStatus:EaeuStatus;dealStructure:ImportDealStructure;
  clientOffer:number;targetProfit:number;otherCosts:number;purchasePrice?:number;
  customsOverride?:number;recyclingOverride?:number;calculationDate?:string;
}
export function calculateStaffImportQuote(input:StaffQuoteInput,settings:SiteSettings) {
  const asOf = new Date(input.calculationDate ?? new Date().toISOString());
  if (!Number.isInteger(input.year) || input.year < 1950 || input.year > asOf.getUTCFullYear() || !Number.isFinite(input.engineCC) || input.engineCC < 0 || input.engineCC > 20000)
    return {status:"incomplete" as const,missing:["Проверьте год выпуска и объём двигателя"]};
  if (input.releaseDate && (!Number.isFinite(Date.parse(input.releaseDate)) || new Date(input.releaseDate) > asOf || new Date(input.releaseDate).getUTCFullYear() !== input.year))
    return {status:"incomplete" as const,missing:["Дата выпуска должна соответствовать выбранному году и не быть в будущем"]};
  const operations=operationsFromSettings(settings);
  const formula=settings.importFormulas[input.source];
  const atPrice=(purchasePrice:number)=>{
    const regulatoryInput:ImportCalculationInput={mode:"vehiclePrice",vehiclePrice:purchasePrice,vehicleYear:input.year,releaseDate:input.releaseDate||undefined,
      engineCapacity:input.engineCC||undefined,fuelType:input.fuel==="electric"?undefined:input.fuel,propulsionType:input.fuel==="electric"?"electric":input.fuel==="hybrid"?"hybrid":"ice",
      sourceMarket:input.source,destinationMarket:"belarus",dealStructure:input.dealStructure,eaeuStatus:input.eaeuStatus,
      exchangeRates:operations.exchangeRates,calculationDate:input.calculationDate,operations:{...operations,formulas:undefined}};
    const regulatory=indicativeImportRegulatoryCosts(regulatoryInput);
    const base=regulatory.result;
    const customs=input.customsOverride??regulatory.customs;
    const recyclingFee=input.recyclingOverride??regulatory.recyclingFee;
    const missing=[...(customs===undefined?[input.source==="russia"?"Подтвердите статус ЕАЭС или укажите таможенные платежи":"Уточните таможенные платежи для этой категории автомобиля"]:[]),...(recyclingFee===undefined?["Уточните утилизационный сбор"]:[])];
    const amounts={purchasePrice,transactionCosts:base.auctionAndTransactionCosts.amount??0,logistics:base.logistics.amount??0,customs:customs??0,recyclingFee:recyclingFee??0,riskReserve:base.riskReserve.amount??0,serviceFee:input.targetProfit,otherCosts:input.otherCosts};
    const cost=purchasePrice+amounts.transactionCosts+amounts.logistics+(customs??0)+(recyclingFee??0)+amounts.riskReserve+input.otherCosts;
    const total=missing.length?undefined:evaluateImportFormula(formula,formulaValues({...operations.formulaFields,...amounts}));
    return {amounts,cost,total,missing,indicative:regulatory.indicative&&input.customsOverride===undefined,base};
  };
  if(!input.year||input.engineCC<=0&&input.fuel!=="electric"||input.clientOffer<=0)return {status:"incomplete" as const,missing:["Выберите год и двигатель, дождитесь рынка или укажите цену предложения клиенту"]};
  if([input.clientOffer,input.targetProfit,input.otherCosts,input.purchasePrice??0,input.customsOverride??0,input.recyclingOverride??0].some(n=>!Number.isFinite(n)||n<0||n>1e9))return {status:"incomplete" as const,missing:["Проверьте суммы расходов и прибыли"]};
  const initial=atPrice(1);
  if(initial.missing.length)return {status:"incomplete" as const,missing:initial.missing};
  const fits=(price:number)=>{const value=atPrice(price);return value.total!==undefined&&Math.max(value.total,value.cost+input.targetProfit)<=input.clientOffer;};
  let maxPurchase:number|undefined;
  if(fits(1)){
    let low=1,high=input.clientOffer;
    for(let i=0;i<40;i++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid;}
    const rounded=Math.floor(low/100)*100;if(rounded>0)maxPurchase=rounded;
  }
  const purchase=input.purchasePrice&&input.purchasePrice>0?input.purchasePrice:maxPurchase;
  if(!purchase)return {status:"unaffordable" as const,missing:["Выбранная цена предложения не покрывает расходы и целевую прибыль"]};
  const computed=atPrice(purchase);
  return {status:"ready" as const,clientOffer:input.clientOffer,targetProfit:input.targetProfit,maxPurchase,purchasePrice:purchase,
    cost:computed.cost,formulaTotal:computed.total!,profit:input.clientOffer-computed.cost,marginPercent:(input.clientOffer-computed.cost)/input.clientOffer*100,
    meetsTarget:input.clientOffer-computed.cost>=input.targetProfit&&computed.total!<=input.clientOffer,indicative:computed.indicative,
    breakdown:[{label:"Автомобиль",amount:purchase},{label:"Площадка и сделка",amount:computed.amounts.transactionCosts},{label:"Доставка",amount:computed.amounts.logistics},
      {label:"Таможенные платежи",amount:computed.amounts.customs},{label:"Утилизационный сбор",amount:computed.amounts.recyclingFee},
      {label:"Резерв на изменение расходов",amount:computed.amounts.riskReserve},{label:"Прочие расходы",amount:input.otherCosts}],formula,
    ruleset:computed.base.ruleset.id};
}
