import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultImportFormula,evaluateImportFormula,formulaValues,validateImportFormula} from '../lib/domain/calculators/import-formulas';
import {calculateStaffImportQuote,type StaffQuoteInput} from '../lib/domain/crm/calculator';
import {defaultSiteSettings,operationsFromSettings,validateSiteSettings} from '../lib/domain/crm/settings';
import {calculateConsumerImportPlan} from '../lib/domain/calculators/import';
import {importMarketQuery,parseMarketResponse} from '../lib/domain/market/api';
const input:StaffQuoteInput={source:'europe',year:2022,engineCC:2000,fuel:'gasoline',eaeuStatus:'unknown',dealStructure:'personal',clientOffer:30000,targetProfit:1500,otherCosts:400,calculationDate:'2026-11-10'};
test('safe formulas handle parentheses, decimal commas and exchange rates',()=>{
 const expression='purchasePrice + (logistics * 1,2) + customs * eurToUsd';
 validateImportFormula(expression);
 assert.equal(evaluateImportFormula(expression,formulaValues({purchasePrice:20000,logistics:1000,customs:5000,eurToUsd:1.1})),26700);
 for(const value of ['process.exit()','constructor + purchasePrice','purchasePrice / 0','100 - purchasePrice','purchasePrice * logistics','purchasePrice / logistics','purchasePrice - 100'])assert.throws(()=>validateImportFormula(value));
});
test('staff quote preserves target profit, rounds acquisition down and accounts for every expense',()=>{
 const quote=calculateStaffImportQuote(input,defaultSiteSettings);assert.equal(quote.status,'ready');if(quote.status!=='ready')return;
 assert.equal(quote.maxPurchase!%100,0);assert.ok(quote.profit>=1500);assert.equal(quote.cost,quote.breakdown.reduce((sum,row)=>sum+row.amount,0));assert.ok(quote.formulaTotal<=30000);assert.equal(quote.clientOffer-quote.cost,quote.profit);
 const tooHigh=calculateStaffImportQuote({...input,purchasePrice:quote.maxPurchase!+1000},defaultSiteSettings);assert.equal(tooHigh.status,'ready');if(tooHigh.status==='ready')assert.equal(tooHigh.meetsTarget,false);
 const dearer=calculateStaffImportQuote(input,{...defaultSiteSettings,importFormulas:{...defaultSiteSettings.importFormulas,europe:defaultImportFormula+' + 2000'}});assert.equal(dearer.status,'ready');if(dearer.status==='ready')assert.ok(dearer.maxPurchase!<quote.maxPurchase!);
});
test('Russia never silently assumes absent customs payments; explicit override supports zero',()=>{
 assert.equal(calculateStaffImportQuote({...input,source:'russia'},defaultSiteSettings).status,'incomplete');
 assert.equal(calculateStaffImportQuote({...input,source:'russia',customsOverride:0,recyclingOverride:400},defaultSiteSettings).status,'ready');
 assert.equal(calculateStaffImportQuote({...input,source:'russia',eaeuStatus:'union_goods'},defaultSiteSettings).status,'ready');
 assert.equal(calculateStaffImportQuote({...input,clientOffer:10},defaultSiteSettings).status,'unaffordable');
});
test('configured formulas affect public totals, logistics ranges and reverse budget',()=>{
 const car={mode:'vehiclePrice' as const,vehiclePrice:20000,vehicleYear:2022,sourceMarket:'europe' as const,engineType:'gasoline' as const,engineCapacityCc:2000};
 const settings={...defaultSiteSettings,importFormulas:{...defaultSiteSettings.importFormulas,europe:defaultImportFormula+' + logistics'}};validateSiteSettings(settings);
 const baseline=calculateConsumerImportPlan({...car,operations:operationsFromSettings(defaultSiteSettings)});
 const changed=calculateConsumerImportPlan({...car,operations:operationsFromSettings(settings)});
 assert.equal(changed.estimatedTotal!-baseline.estimatedTotal!,1200);
 assert.equal(changed.totalRange!.max-changed.totalRange!.min,2*(changed.logistics.max!-changed.logistics.min!));
 const budget={...car,mode:'totalBudget' as const,totalBudget:30000,vehiclePrice:undefined};
 assert.ok(calculateConsumerImportPlan({...budget,operations:operationsFromSettings(settings)}).planningEstimate!.targetSearchBudget<calculateConsumerImportPlan({...budget,operations:operationsFromSettings(defaultSiteSettings)}).planningEstimate!.targetSearchBudget);
});
test('same model market keys include changed year, engine, power and transmission',()=>{
 const car={mode:'vehiclePrice' as const,sourceMarket:'europe' as const,vehicleYear:2022,engineType:'gasoline' as const,engineCapacityCc:3000,vehiclePreference:{makeName:'BMW',modelName:'X5',powerHp:340,transmission:'automatic'}};
 const key=JSON.stringify(importMarketQuery(car));
 for(const change of [{vehicleYear:2021},{engineCapacityCc:2000},{vehiclePreference:{...car.vehiclePreference,powerHp:245}},{vehiclePreference:{...car.vehiclePreference,transmission:'manual'}}])assert.notEqual(JSON.stringify(importMarketQuery({...car,...change})),key);
 assert.equal(importMarketQuery({...car,vehicleYear:undefined}),undefined);
 assert.throws(()=>parseMarketResponse({ok:true,valuation:{status:'available',range:{low:30000,high:10000}}}));
});
test('staff quote rejects future and inconsistent release dates and invalid vehicle facts',()=>{
 for(const change of [{releaseDate:'2027-01-01'},{releaseDate:'2021-05-01'},{year:1800},{engineCC:NaN},{engineCC:-1}])assert.equal(calculateStaffImportQuote({...input,...change},defaultSiteSettings).status,'incomplete');
});
