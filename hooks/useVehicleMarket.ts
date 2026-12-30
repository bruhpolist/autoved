"use client";
import {useEffect,useState} from "react";
import {parseMarketResponse,type MarketApiValuation} from "@/lib/domain/market/api";
import type {VehicleMarketQuery} from "@/lib/domain/market/types";
type Result={status:"loading"|"idle"}|{status:"ready";valuation:MarketApiValuation}|{status:"error";message:string};
export function useVehicleMarket(query:VehicleMarketQuery|undefined,endpoint="/api/market/valuation") {
  const body=query?JSON.stringify(query):"";
  const [revision,setRevision]=useState(0);
  const key=`${endpoint}:${body}:${revision}`;
  const [stored,setStored]=useState<{key:string;result:Result}>({key:"",result:{status:"idle"}});
  useEffect(()=>{
    if(!body)return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      setStored({key,result:{status:"loading"}});
      fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body,signal:controller.signal})
        .then(async response=>{if(!response.ok)throw new Error(response.status===429?"Слишком много запросов. Подождите минуту и повторите поиск.":"Не удалось обновить рынок. Повторите поиск.");return response.json();})
        .then(payload=>{if(!controller.signal.aborted)setStored({key,result:{status:"ready",valuation:parseMarketResponse(payload)}});})
        .catch(error=>{if(!controller.signal.aborted)setStored({key,result:{status:"error",message:error instanceof Error?error.message:"Не удалось обновить рынок"}});});
    },450);
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[body,endpoint,key]);
  const result:Result=!body?{status:"idle"}:stored.key===key?stored.result:{status:"loading"};
  return {...result,refresh:()=>setRevision(value=>value+1)};
}
