"use client";
import {useRef,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import CustomSelect from "@/components/CustomSelect";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {operationsFromSettings,type SiteSettings} from "@/lib/domain/crm/settings";
import {defaultImportFormula,evaluateImportFormula,formulaValues,importFormulaFields,validateImportFormula,type ImportFormulaField,type ImportFormulas} from "@/lib/domain/calculators/import-formulas";
import {formatImportMoney} from "@/lib/domain/calculators/import";
import styles from "./ImportFormulaEditor.module.css";
export default function ImportFormulaEditor({settings,version}:{settings:SiteSettings;version:number}) {
  const [formulas,setFormulas]=useState<ImportFormulas>({...settings.importFormulas});
  const [baseline,setBaseline]=useState(JSON.stringify(settings.importFormulas));
  const [source,setSource]=useState<"europe"|"russia">("europe");
  const [field,setField]=useState<ImportFormulaField>("purchasePrice");
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");const [message,setMessage]=useState("");
  const [refreshing,startTransition]=useTransition();
  const textarea=useRef<HTMLTextAreaElement>(null);const router=useRouter();
  useUnsavedChanges(JSON.stringify(formulas)!==baseline);
  const sample=formulaValues({...operationsFromSettings(settings).formulaFields,purchasePrice:20000,transactionCosts:1100,logistics:source==="europe"?settings.europeDeliveryEstimate:settings.russiaDeliveryEstimate,customs:source==="europe"?6600:0,recyclingFee:400,riskReserve:700,serviceFee:settings.importMinimumMargin,otherCosts:0});
  let validation="",preview:number|undefined;
  try {for(const s of ["europe","russia"] as const)validateImportFormula(formulas[s],sample);preview=evaluateImportFormula(formulas[source],sample);}catch(e){validation=e instanceof Error?e.message:"Проверьте формулу";}
  function insert(text:string) {
    const start=textarea.current?.selectionStart??formulas[source].length,end=textarea.current?.selectionEnd??start;
    const inserted=` ${text} `;
    setFormulas({...formulas,[source]:formulas[source].slice(0,start)+inserted+formulas[source].slice(end)});
    requestAnimationFrame(()=>{textarea.current?.focus();textarea.current?.setSelectionRange(start+inserted.length,start+inserted.length);});
  }
  return <div className={styles.root}>
    <p className={styles.intro}>Формула задаёт итоговую стоимость под ключ. Она используется в CRM, калькуляторе пригона и расчёте на главной. Все денежные поля — в USD.</p>
    <div className={styles.top}><CustomSelect label="Направление" value={source} onChange={value=>setSource(value as typeof source)} options={[{value:"europe",label:"Пригон из Европы"},{value:"russia",label:"Пригон из России"}]}/>
      <button type="button" onClick={()=>setFormulas({...formulas,[source]:defaultImportFormula})}>Вернуть исходную формулу</button></div>
    <div className={styles.builder}>
      <div className={styles.catalog}><CustomSelect label="Поле расчёта" value={field} onChange={value=>setField(value as ImportFormulaField)} options={Object.entries(importFormulaFields).map(([value,label])=>({value,label}))}/>
        <button type="button" onClick={()=>insert(field)}>Вставить поле</button></div>
      <div className={styles.operators} aria-label="Математические операции">{["+","-","*","/","(",")"].map(operator=><button type="button" key={operator} aria-label={`Вставить ${operator}`} onClick={()=>insert(operator)}>{operator}</button>)}</div>
      <label className={styles.expression}>Формула: {source==="europe"?"Европа":"Россия"}<textarea ref={textarea} aria-label="Формула расчёта" value={formulas[source]} onChange={event=>{setFormulas({...formulas,[source]:event.target.value});setMessage("");}} spellCheck={false} maxLength={1000} rows={4}/></label>
      <p className={styles.readable}>{formulas[source].replace(/[A-Za-z_]\w*/g,name=>importFormulaFields[name as ImportFormulaField]??name)}</p>
      <p className={styles.hint}>Скобки задают порядок действий. Денежные поля складывайте; для процентов используйте множитель, например <code>* 1.05</code>. Тарифы таможни и утильсбора рассчитываются отдельно и подставляются в формулу.</p>
    </div>
    <div className={styles.preview}><span>Пример: автомобиль {formatImportMoney(sample.purchasePrice)}, доставка {formatImportMoney(sample.logistics)}, остальные расходы — примерные.</span><strong>{preview!==undefined?formatImportMoney(preview):"Проверьте формулу"}</strong></div>
    {(validation||error)&&<p className="crm-error" role="alert">{error||validation}</p>}
    {message&&<p className="crm-success" role="status">{message}</p>}
    <div className={styles.footer}><p>Изменения вступят в силу после сохранения. Перед предложением клиенту проверьте состав расходов и применимость обязательных платежей.</p>
      <button type="button" className="crm-primary" disabled={saving||refreshing||!!validation} onClick={async()=>{
        setSaving(true);setError("");setMessage("");try {
          const response=await fetch("/api/crm/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...settings,version,importFormulas:formulas})});
          const body=await response.json();if(!response.ok)throw new Error(body.error??"Не удалось сохранить формулы");
          setBaseline(JSON.stringify(formulas));setMessage("Формулы сохранены");startTransition(()=>router.refresh());
        }catch(e){setError(e instanceof Error?e.message:"Не удалось сохранить формулы");}finally{setSaving(false);}
      }}>{saving||refreshing?"Сохраняем…":"Сохранить формулы"}</button></div>
  </div>;
}
