import {NextResponse} from "next/server";
import {currentStaff,sameOrigin} from "@/lib/server/crm/auth";
import {readJsonBody} from "@/lib/server/security/body";
import {checkRateLimit} from "@/lib/server/security/rate-limit";
import {validateVehicleMarketQuery} from "@/lib/server/market/validation";
import {evaluateCrmMarket,parseCrmMarketSource} from "@/lib/server/market/crm-market";
export async function POST(request:Request) {
  if(!sameOrigin(request))return NextResponse.json({error:"Недопустимый источник запроса"},{status:403});
  if(!await currentStaff())return NextResponse.json({error:"Требуется вход"},{status:401});
  const source=parseCrmMarketSource(new URL(request.url).searchParams.get("source"));
  if(!source)return NextResponse.json({error:"Неизвестный источник рынка"},{status:400});
  const limit=checkRateLimit(request,{name:`crm_market_${source}`,windowMs:60000,max:30});
  if(!limit.ok)return NextResponse.json({error:"Слишком много запросов"},{status:429});
  const body=await readJsonBody(request,8192);if(!body.ok)return NextResponse.json({error:body.error},{status:body.status});
  const query=validateVehicleMarketQuery(body.value);if(!query.ok)return NextResponse.json({error:query.error},{status:query.status});
  try{const result=await evaluateCrmMarket(query.value,source);
    return NextResponse.json({ok:true,source,availability:result.availability,valuation:result.valuation});}
  catch{return NextResponse.json({error:"Не удалось обновить рынок"},{status:503});}
}
