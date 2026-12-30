import {loadEnvConfig} from '@next/env';
import {readFile} from 'node:fs/promises';
import {AvbyMarketSearchProvider,AvbyProviderError} from '../lib/server/market/providers/avby/provider';
import {parseAvbyPage} from '../lib/server/market/providers/avby/parser';
import {InMemoryMarketObservationRepository} from '../lib/domain/market/observation-repository';
import {evaluateVehicleMarket} from '../lib/domain/market/service';
loadEnvConfig(process.cwd());
async function main(){
 const [make='BMW',model='X5',year='2021',savedJson]=process.argv.slice(2);
 if(!/^\d{4}$/.test(year))throw new Error('Год должен состоять из четырёх цифр');
 const query={make,model,year:Number(year)};
 // Offline mode accepts a raw /apply response or sanitized capture fixtures. No database writes.
 const captured=savedJson?JSON.parse(await readFile(savedJson,'utf8')):undefined;
 const payloads=Array.isArray(captured)?captured.map(row=>row.response):captured?[captured]:undefined;
 const parsed=payloads?.map(payload=>parseAvbyPage(payload,query,new Date()));
 const result=parsed?{observations:[...new Map(parsed.flatMap(page=>page.observations).map(row=>[row.id,row])).values()],diagnostics:{mode:'saved_json',pages:parsed.length,rawCount:parsed.reduce((sum,page)=>sum+page.rawCount,0),rejectedCount:parsed.reduce((sum,page)=>sum+page.rejectedCount,0)}}:await new AvbyMarketSearchProvider().search(query);
 const repository=new InMemoryMarketObservationRepository();await repository.upsertMany(result.observations);
 const valuation=await evaluateVehicleMarket(query,repository);
 console.log(JSON.stringify({source:'avby',query,diagnostics:result.diagnostics,observations:result.observations.length,valuation},null,2));
}
main().catch(error=>{console.error(error instanceof AvbyProviderError?`av.by: ${error.code}${error.status?` (HTTP ${error.status})`:''}. Данные не получены.`:error instanceof Error?error.message:'Не удалось проверить av.by');process.exitCode=1;});
