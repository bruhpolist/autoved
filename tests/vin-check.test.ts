import test from 'node:test';
import assert from 'node:assert/strict';
import {validateVin,vinCheckDigit,extractVinEvidence,matchesMaskedVin} from '../lib/domain/vin';
import {checkVin,parseVinDecode,clearVinLookupCache} from '../lib/server/vin/lookup';
import response from './fixtures/vin/nhtsa-honda.json';
const vin='1HGCM82633A004352';
test('VIN input accepts Europe, USA and China without applying a US checksum as a global rejection rule',()=>{
 for(const input of [vin,'WVWZZZ1JZXW000001','LFPH3ACC2J1A12345'])assert.equal(validateVin(input).ok,true);
 assert.deepEqual(validateVin(' 1hgcm82633a004352 '),{ok:true,vin});
 assert.equal(validateVin('WBAFF41**********').ok,false);assert.equal(validateVin('short').ok,false);assert.equal(validateVin('1HGCM82633A00435O').ok,false);assert.equal(validateVin('1HGCM82633A00435А').ok,false);
 assert.equal(vinCheckDigit(vin).matches,true);assert.equal(vinCheckDigit('WVWZZZ1JZXW000001').matches,false);
});
test('full VIN extraction confirms every visible mask character and does not invent missing digits',()=>{
 assert.equal(matchesMaskedVin('1HGCM82**********',vin),true);assert.equal(matchesMaskedVin('WBAFF41**********',vin),false);
 assert.deepEqual(extractVinEvidence('1HGCM82**********',`VIN: ${vin}. Ещё раз ${vin}`).matching,[vin]);
 assert.equal(extractVinEvidence('WBAFF41**********',`VIN: ${vin}`).status,'conflict');
 assert.equal(extractVinEvidence('1HGCM82**********','VIN скрыт').status,'unavailable');
 assert.equal(extractVinEvidence('1HGCM82**********',`${vin} 1HGCM82633A004353`).status,'ambiguous');
 assert.equal(extractVinEvidence('1HGCM82**********',`Без подписи: ${vin}`).status,'found');
});
test('NHTSA response parser uses observed fields, distinguishes partial data and verifies echoed VIN',()=>{
 const result=parseVinDecode(response,vin);assert.equal(result.status,'decoded');assert.equal(result.vehicle.make,'HONDA');assert.equal(result.vehicle.model,'Accord');assert.equal(result.vehicle.modelYear,'2003');
 assert.throws(()=>parseVinDecode({Results:[{VIN:'WVWZZZ1JZXW000001',Make:'VW'}]},vin),/invalid_response/);
 assert.throws(()=>parseVinDecode({},vin),/invalid_response/);
 assert.equal(parseVinDecode({Results:[{VIN:vin,ErrorCode:'7',Make:'HONDA'}]},vin).status,'partial');
 assert.equal(parseVinDecode({Results:[{VIN:vin,ErrorCode:'7',Make:'N/A'}]},vin).status,'not_found');
});
test('VIN lookup caches identification only and always keeps history explicitly unconnected',async()=>{
 clearVinLookupCache();let calls=0;const fetcher:typeof fetch=async(input,init)=>{calls++;const url=new URL(String(input));assert.equal(url.origin,'https://vpic.nhtsa.dot.gov');assert.equal(new Headers(init?.headers).get('authorization'),null);return Response.json(response);};
 const first=await checkVin(vin,'usa',fetcher),second=await checkVin(vin,'europe',fetcher);
 assert.equal(calls,1);assert.equal(first.decoder.cached,false);assert.equal(second.decoder.cached,true);assert.equal(second.market,'europe');assert.equal(first.history.status,'not_connected');assert.ok(first.history.sections.every(row=>row.status==='not_checked'));
 assert.equal(first.decoder.observedAt,second.decoder.observedAt);clearVinLookupCache();
});
test('source failure never produces a clean history report and does not poison the cache',async()=>{
 clearVinLookupCache();let calls=0;const fetcher:typeof fetch=async()=>++calls===1?new Response('Unavailable',{status:503}):Response.json(response);
 const failed=await checkVin(vin,'china',fetcher);assert.equal(failed.decoder.status,'unavailable');assert.equal(failed.history.status,'not_connected');
 const recovered=await checkVin(vin,'china',fetcher);assert.equal(recovered.decoder.status,'decoded');assert.equal(calls,2);clearVinLookupCache();
});
