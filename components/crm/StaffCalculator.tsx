"use client";
import {useState} from "react";
import Link from "next/link";
import VehicleTaxonomyFields,{engineSpecification,type CarIdentity} from "./VehicleTaxonomyFields";
import NumberInput from "@/components/ui/NumberInput";
import CustomSelect from "@/components/CustomSelect";
import {useVehicleMarket} from "@/hooks/useVehicleMarket";
import {importMarketQuery} from "@/lib/domain/market/api";
import {calculateStaffImportQuote,type StaffQuoteInput} from "@/lib/domain/crm/calculator";
import {formatImportMoney} from "@/lib/domain/calculators/import";
import {importFormulaFields,type ImportFormulaField} from "@/lib/domain/calculators/import-formulas";
import {formatEngineVariant,mapEngineFuelToConsumerType} from "@/lib/domain/vehicles/taxonomy/repository";
import type {SiteSettings} from "@/lib/domain/crm/settings";
import styles from "./StaffCalculator.module.css";
import StaffMarketPanel from "./StaffMarketPanel";
import VehicleSearchSelect from './VehicleSearchSelect';
import {generateVehicleYears} from '@/lib/domain/vehicles/taxonomy/repository';
const emptyFacts={engineCC:0,power:0,fuel:"gasoline" as StaffQuoteInput["fuel"],drivetrain:"",transmission:"",engine:""};
export default function StaffCalculator({settings}:{settings:SiteSettings}) {
  const [identity,setIdentity]=useState<CarIdentity>({make:"",model:"",year:0});
  const [facts,setFacts]=useState(emptyFacts);const [manualFacts,setManualFacts]=useState(false);
  const [fuelSelected,setFuelSelected]=useState(false);
  const [marketYears,setMarketYears]=useState<{from:string;to:string}|null>(null);
  const yearFrom=marketYears?.from??(identity.year?String(identity.year):'');
  const yearTo=marketYears?.to??(identity.year?String(identity.year):'');
  const validYears=Boolean(yearFrom&&yearTo&&Number(yearFrom)<=Number(yearTo));
  const yearOptions=generateVehicleYears().map(year=>({value:String(year),label:String(year)}));
  const [source,setSource]=useState<"europe"|"russia">("europe");
  const [level,setLevel]=useState("median");
  const [releaseDate,setReleaseDate]=useState("");
  const [eaeuStatus,setEaeuStatus]=useState<StaffQuoteInput["eaeuStatus"]>("unknown");
  const [dealStructure,setDealStructure]=useState<StaffQuoteInput["dealStructure"]>("personal");
  const [profit,setProfit]=useState(String(settings.importMinimumMargin));
  const [other,setOther]=useState("");const [purchase,setPurchase]=useState("");
  const [customs,setCustoms]=useState("");const [recycling,setRecycling]=useState("");
  const baseQuery=importMarketQuery({mode:"vehiclePrice",sourceMarket:source,vehicleYear:identity.year,
    engineType:fuelSelected?facts.fuel:"any",engineCapacityCc:facts.engineCC||undefined,
    vehiclePreference:{makeName:identity.make,modelName:identity.model,generationName:identity.generation,powerHp:facts.power||undefined,drivetrain:facts.drivetrain==="all"?"all":facts.drivetrain==="front"?"front":facts.drivetrain==="rear"?"rear":undefined,transmission:facts.transmission}});
  const query=baseQuery&&validYears?{...baseQuery,generation:identity.generation||undefined,yearRange:{from:Number(yearFrom),to:Number(yearTo)},matchMode:'strict' as const}:undefined;
  const [marketSource,setMarketSource]=useState<"kufar"|"avby">("kufar");
  const key=JSON.stringify([marketSource,query??null]);
  const kufarMarket=useVehicleMarket(query,"/api/crm/calculator/market");
  const avbyMarket=useVehicleMarket(query,"/api/crm/calculator/market?source=avby");
  const market=marketSource==="avby"?avbyMarket:kufarMarket;
  const marketLabel=marketSource==="avby"?"av.by":"Kufar";
  const valuation=market.status==="ready"&&market.valuation.status==="available"?market.valuation:undefined;
  const stats=valuation?.statistics;
  const marketOffer=stats?(level==="low"?stats.minPrice:level==="high"?stats.maxPrice:stats.medianPrice):undefined;
  const [offerOverride,setOfferOverride]=useState<{key:string;value:string}|null>(null);
  const overridden=offerOverride?.key===key;
  const offer=overridden?Number(offerOverride.value):marketOffer??0;
  let quote:ReturnType<typeof calculateStaffImportQuote>|undefined,quoteError="";
  try {quote=calculateStaffImportQuote({source,year:identity.year,engineCC:facts.engineCC,fuel:facts.fuel,releaseDate,eaeuStatus,dealStructure,
    clientOffer:offer,targetProfit:Number(profit),otherCosts:Number(other),purchasePrice:purchase?Number(purchase):undefined,
    customsOverride:customs!==""?Number(customs):undefined,recyclingOverride:recycling!==""?Number(recycling):undefined,calculationDate:new Date().toISOString()},settings);}catch(e){quoteError=e instanceof Error?e.message:"Не удалось рассчитать формулу";}
  if(quote?.status==='ready'&&!fuelSelected)quote={status:'incomplete',missing:['Выберите топливо или двигатель для расчёта платежей']};
  const numeric=(label:string,value:string,setValue:(value:string)=>void,placeholder:string)=><label className={styles.field}>{label}<NumberInput value={value} onValueChange={setValue} placeholder={placeholder}/></label>;
  return <>
    <div className="crm-heading"><div><h1>Калькулятор</h1><p>Оценка для звонка: рынок, расходы, предельная закупка и плановая маржа.</p></div><Link href="/crm/settings">Формулы и параметры</Link></div>
    <div className={styles.layout}>
      <div className={styles.inputs}>
        <section className={styles.panel}><h2>Автомобиль</h2>
          <VehicleTaxonomyFields allowElectric value={identity} onChange={value=>{setIdentity(value);setMarketYears(null);setFacts(emptyFacts);setFuelSelected(false);setManualFacts(false);setReleaseDate("");setPurchase("");setCustoms("");setRecycling("");setOfferOverride(null);}}
            onEngine={engine=>{const spec=engineSpecification(engine);const fuel=mapEngineFuelToConsumerType(engine.fuelType);setFacts({engineCC:engine.displacementCc??0,power:engine.powerHp??0,fuel:fuel==="any"?"gasoline":fuel,drivetrain:spec.drivetrain??"",transmission:spec.transmission??"",engine:formatEngineVariant(engine)});setFuelSelected(fuel!=="any");setManualFacts(false);}}/>
          <fieldset className={styles.yearRange}><legend>Годы объявлений на Kufar и av.by</legend><div className={styles.fields}>
            <VehicleSearchSelect label="Год от" value={yearFrom} options={yearOptions} disabled={!identity.year} onChange={from=>setMarketYears({from,to:yearTo})}/>
            <VehicleSearchSelect label="Год до" value={yearTo} options={yearOptions} disabled={!identity.year} onChange={to=>setMarketYears({from:yearFrom,to})}/>
          </div><p className={styles.note}>Одинаковые значения — поиск только за этот год. Год автомобиля выше используется для расчёта платежей.</p>
          {yearFrom&&yearTo&&!validYears&&<p role="alert" className="crm-error">Год «от» не может быть больше года «до».</p>}</fieldset>
          <div className={styles.fields}>
            <CustomSelect label="Топливо" value={fuelSelected?facts.fuel:''} options={[{value:'',label:'Любое топливо'},{value:"gasoline",label:"Бензин"},{value:"diesel",label:"Дизель"},{value:"hybrid",label:"Гибрид"},{value:"electric",label:"Электро"}]} onChange={fuel=>{setFuelSelected(Boolean(fuel));setFacts({...facts,fuel:(fuel||'gasoline') as typeof facts.fuel});setManualFacts(true);}}/>
            {numeric("Объём, см³",facts.engineCC?String(facts.engineCC):"",value=>{setFacts({...facts,engineCC:Number(value)});setManualFacts(true);},"Например: 2 000")}
            {numeric("Мощность, л.с.",facts.power?String(facts.power):"",value=>{setFacts({...facts,power:Number(value)});setManualFacts(true);},"Например: 190")}
            <CustomSelect label="Привод" value={facts.drivetrain} options={[{value:"",label:"Не указан"},{value:"all",label:"Полный"},{value:"front",label:"Передний"},{value:"rear",label:"Задний"}]} onChange={drivetrain=>{setFacts({...facts,drivetrain});setManualFacts(true);}}/>
            <CustomSelect label="КПП" value={facts.transmission} options={[{value:"",label:"Не указана"},{value:"automatic",label:"Автомат"},{value:"manual",label:"Механика"},{value:"robot",label:"Робот"},{value:"cvt",label:"Вариатор"}]} onChange={transmission=>{setFacts({...facts,transmission});setManualFacts(true);}}/>
          </div>
          {manualFacts&&<p className={styles.note}>Характеристики уточнены вручную. Рыночный поиск использует значения этих полей.</p>}
        </section>
        <section className={styles.panel}><h2>Направление и оформление</h2><div className={styles.fields}>
          <CustomSelect label="Формула пригона" value={source} options={[{value:"europe",label:"Европа"},{value:"russia",label:"Россия"}]} onChange={value=>{setSource(value as typeof source);setCustoms("");setRecycling("");}}/>
          <CustomSelect label="Оформление" value={dealStructure} options={[{value:"personal",label:"На физлицо"},{value:"business",label:"На организацию"}]} onChange={value=>setDealStructure(value as typeof dealStructure)}/>
          <label className={styles.field}>Дата выпуска<input type="date" value={releaseDate} onChange={event=>setReleaseDate(event.target.value)}/></label>
          {source==="russia"&&<CustomSelect label="Статус ЕАЭС" value={eaeuStatus} options={[{value:"unknown",label:"Не подтверждён"},{value:"union_goods",label:"Товар ЕАЭС подтверждён"},{value:"under_customs_control",label:"Под таможенным контролем"}]} onChange={value=>setEaeuStatus(value as typeof eaeuStatus)}/>}
        </div><p className={styles.note}>Без точной даты выпуска используется более дорогой допустимый диапазон по году. Для России отсутствие подтверждения ЕАЭС требует уточнения таможенных платежей.</p></section>
        <section className={styles.panel}><h2>Условия предложения</h2><div className={styles.fields}>
          <CustomSelect label="Рынок для расчёта" value={marketSource} options={[{value:"kufar",label:"Kufar"},{value:"avby",label:"av.by"}]} onChange={value=>{setMarketSource(value as typeof marketSource);setOfferOverride(null);}}/>
          <CustomSelect label="Уровень рынка" value={level} options={[{value:"low",label:"Дешевле · низ рынка"},{value:"median",label:"Медиана · середина рынка"},{value:"high",label:"Дороже · верх рынка"}]} onChange={value=>{setLevel(value);setOfferOverride(null);}}/>
          <label className={styles.field}>Предложение клиенту, USD<NumberInput value={overridden?offerOverride.value:marketOffer??""} onValueChange={value=>setOfferOverride({key,value})} placeholder="По выбранному уровню рынка"/></label>
          {numeric("Целевая прибыль, USD",profit,setProfit,"Например: 1 500")}
          {numeric("Прочие расходы, USD",other,setOther,"Если есть")}
          {numeric("Цена продавца, USD",purchase,setPurchase,"Необязательно")}
        </div>{overridden&&<button type="button" onClick={()=>setOfferOverride(null)}>Подставить цену по рынку</button>}
          <details><summary>Уточнить обязательные платежи вручную</summary><div className={styles.fields}>
            {numeric("Таможенные платежи, USD",customs,setCustoms,"Автоматический расчёт")}
            {numeric("Утилизационный сбор, USD",recycling,setRecycling,"Автоматический расчёт")}
          </div><p className={styles.note}>Указанные суммы заменят автоматическую оценку в этом расчёте. Нулевую сумму вводите только при подтверждённом отсутствии платежа.</p></details>
        </section>
      </div>
      <div className={styles.results}>
        <StaffMarketPanel source="kufar" market={kufarMarket} query={query} canSearch={!!query} selected={marketSource==="kufar"} vehicle={identity.make&&identity.model?`${identity.make} ${identity.model} · ${identity.year||"год не выбран"}`:"Выберите автомобиль"} engine={facts.engine}/>
        <StaffMarketPanel source="avby" market={avbyMarket} query={query} canSearch={!!query} selected={marketSource==="avby"} vehicle={identity.make&&identity.model?`${identity.make} ${identity.model} · ${identity.year||"год не выбран"}`:"Выберите автомобиль"} engine={facts.engine}/>
        <section className={styles.panel} aria-label="Расчёт предложения"><h2>Расчёт предложения</h2>
          {quoteError&&<p className="crm-error" role="alert">{quoteError}. Проверьте формулу в настройках.</p>}
          {quote&&quote.status!=="ready"&&<p className={styles.note}>{quote.missing.join(". ")}</p>}
          {quote?.status==="ready"&&<>
            <div className={styles.purchase}><span>Предельная закупочная цена</span><strong>{quote.maxPurchase?formatImportMoney(quote.maxPurchase):"Нет допустимого бюджета"}</strong><p>Чтобы предложение укладывалось в рынок и сохраняло целевую прибыль.</p></div>
            <dl className={styles.totals}><div><dt>Предложение клиенту</dt><dd>{formatImportMoney(quote.clientOffer)}</dd></div><div><dt>Расходы с автомобилем</dt><dd>{formatImportMoney(quote.cost)}</dd></div><div><dt>Плановая маржа до налогов</dt><dd>{formatImportMoney(quote.profit)} · {quote.marginPercent.toFixed(1)}%</dd></div><div><dt>Итог по формуле</dt><dd>{formatImportMoney(quote.formulaTotal)}</dd></div></dl>
            {!quote.meetsTarget&&<p className="crm-error" role="alert">Цена продавца не оставляет целевую прибыль или превышает выбранное предложение клиенту.</p>}
            {quote.indicative&&<p className={styles.notice}>Платежи оценены по году выпуска с запасом. Точную дату и категорию автомобиля нужно подтвердить до предложения клиенту.</p>}
            {!valuation&&<p className={styles.notice}>Расчёт по введённой цене клиента. Подтверждения по рынку {marketLabel} сейчас нет.</p>}
            <table className={styles.breakdown}><caption>На что уйдут деньги при закупке за {formatImportMoney(quote.purchasePrice)}</caption><tbody>{quote.breakdown.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{formatImportMoney(row.amount)}</td></tr>)}</tbody></table>
            <details><summary>Формула и допущения</summary><p className={styles.note}>{quote.formula.replace(/[A-Za-z_]\w*/g,name=>importFormulaFields[name as ImportFormulaField]??name)}</p><p className={styles.note}>Предельная закупка округлена вниз до {formatImportMoney(100)}. Резерв включён в расходы; маржа не учитывает налоги и расходы, не внесённые в расчёт. Правила платежей: {quote.ruleset}.</p></details>
          </>}
        </section>
      </div>
    </div>
  </>;
}
