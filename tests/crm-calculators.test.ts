import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateConsumerImportPlan,buildImportCalculationTrace,calculateImport} from '../lib/domain/calculators/import'
import {defaultSiteSettings,operationsFromSettings,validateSiteSettings} from '../lib/domain/crm/settings'
test('CRM defaults preserve existing import calculation and edited service/logistics affect the same calculator',()=>{
 const input={mode:'vehiclePrice' as const,vehiclePrice:20000,vehicleYear:2020,sourceMarket:'europe' as const,engineType:'gasoline' as const,engineCapacityCc:2000}
 const baseline=calculateConsumerImportPlan(input)
 const configured=calculateConsumerImportPlan({...input,operations:operationsFromSettings(defaultSiteSettings)})
 assert.deepEqual(configured,baseline)
 const settings={...defaultSiteSettings,importMinimumMargin:2500,europeDeliveryEstimate:1400,eurToUsd:1.2,exchangeRatesEffectiveAt:'2026-11-04'}
 const operations=operationsFromSettings(settings);const result=calculateConsumerImportPlan({...input,operations})
 assert.equal(result.service.amount,2500);assert.equal(result.logistics.amount,1400)
 const trace=buildImportCalculationTrace('known_price_specific_vehicle',{...input,operations},result)
 assert.equal(trace.exchangeRateSnapshot?.eurToUsd?.rate,1.2)
 assert.equal(trace.exchangeRateSnapshot?.eurToUsd?.effectiveAt,'2026-11-04')
 assert.equal(calculateImport(20000,2020,2000,'eu',operations).service,2500)
})
test('CRM operations affect budget discovery rather than only the visible service line',()=>{
 const input={mode:'totalBudget' as const,totalBudget:30000,sourceMarket:'europe' as const,yearFrom:2020,engineType:'gasoline' as const,engineCapacityCc:2000}
 const baseline=calculateConsumerImportPlan({...input,operations:operationsFromSettings(defaultSiteSettings)})
 const expensive=calculateConsumerImportPlan({...input,operations:operationsFromSettings({...defaultSiteSettings,importMinimumMargin:5000})})
 assert.ok(expensive.planningEstimate!.targetSearchBudget<baseline.planningEstimate!.targetSearchBudget)
})
test('CRM rejects invalid operation ranges and non-finite exchange rates',()=>{
 assert.throws(()=>validateSiteSettings({...defaultSiteSettings,eurToUsd:NaN}))
 assert.throws(()=>validateSiteSettings({...defaultSiteSettings,europeDeliveryMin:3000}))
 assert.throws(()=>validateSiteSettings({...defaultSiteSettings,russiaDeliveryEstimate:10000}))
})
