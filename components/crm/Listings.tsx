"use client";
import Link from "next/link";
import { useState } from "react";
import CustomSelect from "@/components/CustomSelect";
import VehicleSearchSelect from "./VehicleSearchSelect";
import styles from "./Listings.module.css";
import { filterListings, listingFilterOptions, listingFilterKeys } from "@/lib/domain/crm/listings";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  availabilityLabels,
  vehicleReadiness,
  type VehicleRecord,
} from "@/lib/domain/crm/vehicles";
import {
  formatVehiclePrice,
  formatVehicleTitle,
} from "@/lib/domain/vehicles/formatters";
export default function Listings({ records }: { records: VehicleRecord[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = Object.fromEntries(listingFilterKeys.map(key => [key, params.get(key) ?? ""]));
  const sort = params.get("sort") ?? "updated";
  const activeCount = Object.values(filters).filter(Boolean).length;
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    const chain = ["make", "model", "year", "generation", "engine"];
    const index = chain.indexOf(key);
    if (index >= 0) chain.slice(index + 1).forEach(key => next.delete(key));
    if (key !== "page") next.delete("page");
    router.replace(`${path}?${next}`, { scroll: false });
  };
  const filtered = filterListings(records, { ...filters, q, status, sort });
  const max = Math.max(1, Math.ceil(filtered.length / 15));
  const current = Math.min(page, max);
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Объявления</h1>
          <p>{filtered.length} автомобилей</p>
        </div>
        <Link className="crm-primary" href="/crm/listings/new">
          Добавить автомобиль
        </Link>
      </div>
      <section className={styles.panel} aria-label="Поиск и фильтры объявлений">
      <div className={styles.toolbar}>
        <label className={styles.search}>
          Поиск
          <input
            type="search"
            value={q}
            placeholder="Марка, модель, VIN или ID"
            onChange={(e) => update("q", e.target.value)}
          />
        </label>
        <CustomSelect variant="crm" label="Состояние" value={status} onChange={value => update("status", value)}
          options={Object.entries({all:"Все объявления",published:"Видны на сайте",draft:"Черновики",hidden:"Скрыты с сайта",...availabilityLabels}).map(([value,label]) => ({value,label}))} />
        <CustomSelect variant="crm" label="Сортировка" value={sort} onChange={value => update("sort",value)} options={[
          {value:"updated",label:"Недавно изменённые"},{value:"price-asc",label:"Сначала дешевле"},{value:"price-desc",label:"Сначала дороже"},{value:"year-desc",label:"Сначала новее"},
        ]} />
      </div>
      <div className={styles.bar}>
        <button type="button" aria-expanded={filtersOpen} aria-controls="listing-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
          {filtersOpen ? "Скрыть фильтры" : "Показать фильтры"}{activeCount > 0 && ` (${activeCount})`}
        </button>
        {activeCount > 0 && <button type="button" onClick={() => {
          const next = new URLSearchParams(params); listingFilterKeys.forEach(key => next.delete(key)); next.delete("page");
          router.replace(`${path}?${next}`,{scroll:false});
        }}>Сбросить фильтры</button>}
        <span aria-live="polite">Найдено: {filtered.length}</span>
      </div>
      <div id="listing-filters" hidden={!filtersOpen} className={styles.expanded}>
        {[{title:"Автомобиль",keys:listingFilterKeys.slice(0,5)},{title:"Характеристики",keys:listingFilterKeys.slice(5)}].map(group=><div className={styles.group} key={group.title}>
          <h2>{group.title}</h2>
          <div className={styles.fields}>{group.keys.map(key=>{
            const labels = {make:"Марка",model:"Модель",year:"Год",generation:"Поколение",engine:"Двигатель",fuel:"Топливо",transmission:"КПП",body:"Кузов"};
            const dependencies: Record<string,string> = {model:"make",year:"model",generation:"year",engine:"year"};
            const disabled = Boolean(dependencies[key] && !filters[dependencies[key]]);
            const options = listingFilterOptions(records,filters,key);
            return <div key={key} className={key==="engine"?styles.engine:undefined}>
              {group.title==="Автомобиль" ? <VehicleSearchSelect label={labels[key]} value={filters[key]} disabled={disabled}
                placeholder={disabled?"Сначала выберите предыдущее поле":"Все варианты"}
                options={options} onChange={value=>update(key,value)}/>
                : <CustomSelect variant="crm" label={labels[key]} value={filters[key]} options={[{value:"",label:"Все варианты"},...options]} onChange={value=>update(key,value)}/>}
            </div>;
          })}</div>
        </div>)}
      </div>
      </section>
      <div
        className="crm-table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Автомобили. Таблицу можно прокручивать по горизонтали"
      >
        <table className="crm-table">
          <thead>
            <tr>
              <th>Автомобиль</th>
              <th className="crm-number">Цена</th>
              <th>На сайте</th>
              <th>Наличие</th>
              <th>Готовность</th>
              <th>
                <span className="sr-only">Действия</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice((current - 1) * 15, current * 15).map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    className="crm-car-identity"
                    href={`/crm/listings/${r.id}`}
                  >
                    {r.draft.media[0] && (
                      <Image
                        unoptimized
                        src={
                          r.draft.media.find((m) => m.isPrimary)?.url ??
                          r.draft.media[0].url
                        }
                        alt=""
                        width={72}
                        height={48}
                      />
                    )}
                    <span>
                      <strong>{formatVehicleTitle(r.draft)}</strong>
                      <small>
                        {r.id.startsWith("demo-crm-") ? "ДЕМО · " : ""}{r.draft.identity.year || "Год уточняется"} · {r.slug}
                      </small>
                    </span>
                  </Link>
                </td>
                <td className="crm-number">{formatVehiclePrice(r.draft)}</td>
                <td>
                  <span className={`crm-status ${r.visible ? "positive" : ""}`}>
                    {r.visible
                      ? "Опубликован"
                      : r.published
                        ? "Скрыт"
                        : "Черновик"}
                  </span>
                </td>
                <td><span className="crm-status" data-status={r.draft.availability.status}>{availabilityLabels[r.draft.availability.status]}</span></td>
                <td>
                  {vehicleReadiness(r.draft).filter(
                    (i) => i.severity === "error",
                  ).length || "Готово"}
                </td>
                <td>
                  <Link href={`/crm/listings/${r.id}`}>Редактировать</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <div className="crm-empty">
            <h2>Объявлений не найдено</h2>
            <p>Измените поиск или добавьте автомобиль.</p>
          </div>
        )}
      </div>
      {max > 1 && (
        <div className="crm-pagination">
          <button
            disabled={current <= 1}
            onClick={() => update("page", String(current - 1))}
          >
            Назад
          </button>
          <span>
            {current} из {max}
          </span>
          <button
            disabled={current >= max}
            onClick={() => update("page", String(current + 1))}
          >
            Далее
          </button>
        </div>
      )}
    </>
  );
}
