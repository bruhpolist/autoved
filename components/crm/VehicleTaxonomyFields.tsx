"use client";
import { useEffect, useId, useState } from "react";
import VehicleSearchSelect from "./VehicleSearchSelect";
import styles from "./VehicleTaxonomyFields.module.css";
import { getVehicleMakes, getVehicleModels, getVehicleYears, getVehicleGenerations, getVehicleEngineVariants, formatGenerationLabel, formatEngineVariant, mapEngineFuelToConsumerType, mapEngineDrivetrain } from "@/lib/domain/vehicles/taxonomy/repository";
import type { VehicleMakeDetail, VehicleEngineVariant } from "@/lib/domain/vehicles/taxonomy/types";
import type { Vehicle } from "@/lib/domain/vehicles/types";
export interface CarIdentity {
  make: string;
  model: string;
  year: number;
  generation?: string;
}
const makes = getVehicleMakes();
export default function VehicleTaxonomyFields({ value, onChange, onEngine, names = false, allowElectric = false }: {
  value: CarIdentity;
  onChange: (value: CarIdentity) => void;
  onEngine?: (engine: VehicleEngineVariant) => void;
  names?: boolean;
  allowElectric?: boolean;
}) {
  const id = useId();
  const fieldId = (key: string) => names ? `${id}-${key}` : `identity.${key}`;
  const [detail, setDetail] = useState<VehicleMakeDetail>();
  const [failedMake, setFailedMake] = useState("");
  const [manualOverride, setManual] = useState<boolean>();
  const [attempt, setAttempt] = useState(0);
  const [engineId, setEngineId] = useState("");
  const makeId = makes.find(m => m.name.toLowerCase() === value.make.toLowerCase())?.id;
  useEffect(() => {
    if (!makeId) return;
    const controller = new AbortController();
    fetch(`/vehicle-taxonomy/${makeId}.json`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then((data: VehicleMakeDetail) => {
        if (data.make.id !== makeId || !Array.isArray(data.make.models)) throw new Error();
        setDetail(data); setFailedMake("");
      })
      .catch(error => { if (error.name !== "AbortError") setFailedMake(makeId); });
    return () => controller.abort();
  }, [makeId, attempt]);
  const currentDetail = detail?.make.id === makeId ? detail : undefined;
  const models = getVehicleModels(currentDetail);
  const model = models.find(m => m.name === value.model);
  const manual = manualOverride ?? Boolean(value.make && (!makeId || (currentDetail && value.model && !model)));
  const years = getVehicleYears(currentDetail, model?.id);
  const generations = getVehicleGenerations(currentDetail, model?.id, value.year);
  const generation = generations.find(g => g.id === value.generation || g.name === value.generation || formatGenerationLabel(g) === value.generation);
  const engines = getVehicleEngineVariants(currentDetail, model?.id, value.year, generation?.id);
  const choose = (change: Partial<CarIdentity>) => { setEngineId(""); onChange({ ...value, ...change }); };
  function select(label: string, key: keyof CarIdentity, options: {value: string; label: string}[], disabled = false, change?: (value: string) => void) {
    const current = String(value[key] || "");
    const allOptions = current && !options.some(option => option.value === current)
      ? [{ value: current, label: `${current} · сохранённое значение` }, ...options] : options;
    return <VehicleSearchSelect id={fieldId(key)} label={label} value={current} options={allOptions}
      disabled={disabled} placeholder={disabled ? "Сначала выберите предыдущее поле" : `Начните вводить ${{make:"марку",model:"модель",year:"год",generation:"поколение"}[key]}`}
      onChange={v => change ? change(v) : choose({[key]: key === "year" ? Number(v) : v})} />;
  }
  return <div className={`crm-taxonomy ${styles.root}`}>
    {names && <><input type="hidden" name="make" value={value.make}/><input type="hidden" name="model" value={value.model}/><input type="hidden" name="year" value={value.year}/></>}
    <div className={styles.header}><p>Выберите автомобиль из справочника{onEngine ? " — характеристики заполнятся автоматически" : ""}.</p>
      <button type="button" aria-pressed={manual} onClick={() => setManual(!manual)}>{manual ? "Выбрать из справочника" : "Нет в справочнике?"}</button></div>
    {manual ? <><p className="crm-note">Ручной ввод для редких автомобилей и комплектаций. Значения сохраняются при переключении.</p>
      <div className={styles.fields}>{(["make","model","year",...(onEngine ? ["generation"] : [])] as (keyof CarIdentity)[]).map(key =>
        <div className="crm-field" key={key}><label htmlFor={fieldId(key)}>{{make:"Марка",model:"Модель",year:"Год",generation:"Поколение"}[key]}</label>
          <input id={fieldId(key)} type={key === "year" ? "number" : "text"} value={value[key] || ""} onChange={e => choose({[key]: key === "year" ? Number(e.target.value) : e.target.value})}/></div>)}</div></>
      : <div className={styles.fields}>
        {select("Марка","make",makes.map(m => ({value:m.name,label:m.name})),false,make => { setFailedMake(""); choose({make,model:"",year:0,generation:""}); })}
        {select("Модель","model",models.map(m => ({value:m.name,label:m.name})),!currentDetail,model => choose({model,year:0,generation:""}))}
        {select("Год","year",years.map(y => ({value:String(y),label:String(y)})),!model,year => choose({year:Number(year),generation:""}))}
        {onEngine && select("Поколение","generation",generations.map(g => ({value:formatGenerationLabel(g),label:formatGenerationLabel(g)})),!model || !value.year,
          generationId => choose({generation:generationId}))}
        {onEngine && <div className={styles.wide}>
          <VehicleSearchSelect id={`${id}-engine`} label="Двигатель из справочника" value={engineId}
            disabled={!value.year || !model || (generations.length > 1 && !generation)} placeholder="Выберите модификацию"
            options={engines.map(engine => ({value:engine.id,label:formatEngineVariant(engine)+(mapEngineFuelToConsumerType(engine.fuelType) === "electric" && !allowElectric ? " · пока не поддерживается каталогом" : ""),disabled:mapEngineFuelToConsumerType(engine.fuelType) === "electric" && !allowElectric}))}
            onChange={engineId => { const engine = engines.find(engine => engine.id === engineId); setEngineId(engineId); if (engine) {
              if (!value.generation && generations.length === 1) onChange({...value,generation:formatGenerationLabel(generations[0])});
              onEngine(engine);
            } }} />
          <small>Объём, мощность, топливо, привод и КПП заполнятся автоматически. Проверьте их по документам автомобиля.</small>
        </div>}
      </div>}
    {makeId && !currentDetail && failedMake !== makeId && <p role="status" className="crm-note">Загружаем модели…</p>}
    {failedMake && failedMake === makeId && <p role="alert" className="crm-error">Не удалось загрузить справочник. Повторите загрузку или заполните вручную. <button type="button" onClick={() => {setFailedMake("");setAttempt(a => a + 1);}}>Повторить</button></p>}
  </div>;
}
export function engineSpecification(engine: VehicleEngineVariant): Partial<Vehicle["specification"]> {
    const fuel = mapEngineFuelToConsumerType(engine.fuelType);
    const drive = mapEngineDrivetrain(engine.drivetrain);
    const transmission = engine.transmission?.toLowerCase() ?? "";
    return {
        engine: formatEngineVariant(engine),
        ...(engine.displacementCc ? { engineCC: engine.displacementCc } : {}),
        ...(engine.powerHp ? { power: engine.powerHp } : {}),
        ...(fuel !== "any" && fuel !== "electric" ? { fuelType: fuel } : {}),
        ...(drive === "all" || drive === "front" || drive === "rear" ? { drivetrain: drive } : {}),
        ...(transmission.includes("manual") ? { transmission: "manual" as const } : transmission.includes("cvt") ? { transmission: "cvt" as const } : /dct|dsg|robot/.test(transmission) ? { transmission: "robot" as const } : /automatic|steptronic/.test(transmission) ? { transmission: "automatic" as const } : {}),
    };
}
