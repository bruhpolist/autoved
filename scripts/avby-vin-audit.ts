import {readFile,writeFile} from 'node:fs/promises';
import {extractVinEvidence} from '../lib/domain/vin';
type RecordValue=Record<string,unknown>;
function record(value:unknown):value is RecordValue{return !!value&&typeof value==='object'&&!Array.isArray(value);}
async function main(){
 const args=process.argv.slice(2),outputIndex=args.indexOf('--out');
 const output=outputIndex>=0?args.splice(outputIndex,2)[1]:undefined;
 if(!args.length)throw new Error('Укажите один или несколько HAR. Для CSV добавьте --out /path/report.csv');
 const adverts=new Map<number,{ad:RecordValue;at:string}>();
 for(const path of args){
  const har=JSON.parse(await readFile(path,'utf8'));
  for(const entry of har.log?.entries??[]){
   const request=entry.request;
   if(!request||request.method==='OPTIONS')continue;
   let url:URL;try{url=new URL(request.url);}catch{continue;}
   if(url.origin!=='https://web-api.av.by'||!url.pathname.startsWith('/offer-types/cars/filters/main/'))continue;
   const content=entry.response?.content;if(typeof content?.text!=='string')continue;
   let payload:unknown;try{payload=JSON.parse(content.encoding==='base64'?Buffer.from(content.text,'base64').toString('utf8'):content.text);}catch{continue;}
   if(!record(payload)||!Array.isArray(payload.adverts))continue;
   for(const ad of payload.adverts){
    if(!record(ad)||!Number.isSafeInteger(ad.id))continue;
    const at=typeof entry.startedDateTime==='string'?entry.startedDateTime:'';
    if(!adverts.has(Number(ad.id))||adverts.get(Number(ad.id))!.at<=at)adverts.set(Number(ad.id),{ad,at});
   }
  }
 }
 const rows=[...adverts].map(([id,{ad}])=>{
  const metadata=record(ad.metadata)?ad.metadata:{},vinInfo=record(metadata.vinInfo)?metadata.vinInfo:{};
  const mask=typeof vinInfo.vin==='string'?vinInfo.vin:'';
  const evidence=extractVinEvidence(mask,typeof ad.description==='string'?ad.description:'');
  return {advert_id:id,url:typeof ad.publicUrl==='string'?ad.publicUrl:'',masked_vin:mask,full_candidates:evidence.candidates.length,matching_candidates:evidence.matching.length,status:evidence.status,description_available:typeof ad.description==='string'&&Boolean(ad.description)};
 });
 const masked=rows.filter(row=>row.masked_vin.includes('*'));
 const summary={total:rows.length,masked:masked.length,matching_full:masked.filter(row=>row.status==='found').length,ambiguous:masked.filter(row=>row.status==='ambiguous').length,conflicting_full:masked.filter(row=>row.status==='conflict').length,masked_without_full:masked.filter(row=>row.status!=='found').length,description_missing:rows.filter(row=>!row.description_available).length};
 if(output&&rows.length){const fields=Object.keys(rows[0]);const csv=(v:unknown)=>`"${String(v).replaceAll('"','""')}"`;await writeFile(output,[fields.join(','),...rows.map(row=>fields.map(field=>csv(row[field as keyof typeof row])).join(','))].join('\n')+'\n');}
 console.log(JSON.stringify({summary,scope:'Captured search responses only; live detail cards were not inspected by this script',...(output?{output}:{})},null,2));
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Ошибка аудита');process.exitCode=1;});
