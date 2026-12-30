import {NextResponse} from 'next/server';
import {currentStaff,sameOrigin} from '@/lib/server/crm/auth';
import {readJsonBody} from '@/lib/server/security/body';
import {checkRateLimit} from '@/lib/server/security/rate-limit';
import {validateVin,vinMarkets,type VinMarket} from '@/lib/domain/vin';
import {checkVin} from '@/lib/server/vin/lookup';
export async function POST(request:Request){
  const headers={'Cache-Control':'private, no-store'};
  if(!sameOrigin(request))return NextResponse.json({error:'Недопустимый источник запроса'},{status:403,headers});
  if(!await currentStaff())return NextResponse.json({error:'Требуется вход'},{status:401,headers});
  const limit=checkRateLimit(request,{name:'crm_vin',windowMs:60000,max:20});
  if(!limit.ok)return NextResponse.json({error:'Слишком много проверок. Подождите минуту.'},{status:429,headers});
  const body=await readJsonBody(request,2048);if(!body.ok)return NextResponse.json({error:body.error},{status:body.status,headers});
  if(!body.value||typeof body.value!=='object'||Array.isArray(body.value))return NextResponse.json({error:'Некорректный запрос'},{status:400,headers});
  const data=body.value as Record<string,unknown>,parsed=validateVin(data.vin);
  if(!parsed.ok)return NextResponse.json({error:parsed.error},{status:400,headers});
  const market=data.market??'unknown';
  if(!vinMarkets.includes(market as VinMarket))return NextResponse.json({error:'Выберите рынок эксплуатации'},{status:400,headers});
  const result=await checkVin(parsed.vin,market as VinMarket);
  return NextResponse.json({ok:true,result},{headers});
}
