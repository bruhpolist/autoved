"use client";
import type {useVehicleMarket} from '@/hooks/useVehicleMarket';
import {formatImportMoney} from '@/lib/domain/calculators/import';
import styles from './StaffCalculator.module.css';
import type {VehicleMarketQuery} from '@/lib/domain/market/types';
import {marketYearRange} from '@/lib/domain/market/filters';
export default function StaffMarketPanel({source,market,vehicle,engine,canSearch,selected,query}:{source:'kufar'|'avby';market:ReturnType<typeof useVehicleMarket>;vehicle:string;engine:string;canSearch:boolean;selected:boolean;query?:VehicleMarketQuery}) {
  const label=source==='avby'?'av.by':'Kufar';
  const valuation=market.status==='ready'&&market.valuation.status==='available'?market.valuation:undefined;
  const stats=valuation?.statistics;
  const sample=market.status==='ready'?market.valuation.sample:undefined;
  const fuel=query?.engine?.fuelType;
  const fuelLabel=fuel?({'gasoline':'бензин','diesel':'дизель','gasoline hybrid':'бензиновый гибрид','diesel hybrid':'дизельный гибрид','hybrid':'гибрид','electric':'электро'}[fuel]??fuel):'любое топливо';
  const years=query?marketYearRange(query):undefined;
  const safeUrl=(url:string)=>source==='avby'?/^https:\/\/cars\.av\.by\/[a-z0-9-]+\/[a-z0-9-]+\/\d+(?:[?#].*)?$/.test(url):/^https:\/\/(?:auto\.)?kufar\.by\//.test(url);
  return <section className={`${styles.panel} ${selected?styles.selectedMarket:''}`} aria-label={`Рынок ${label}`}>
    <div className={styles.heading}><div><h2>Рынок {label}</h2>{selected&&<p className={styles.selectedLabel}>Используется в расчёте</p>}</div><button type="button" onClick={market.refresh} disabled={!canSearch||market.status==='loading'}>Обновить рынок</button></div>
    <p className={styles.vehicle}>{vehicle}</p>{engine&&<p className={styles.note}>{engine}</p>}
    {query&&years&&<p className={styles.note}>Годы объявлений: {years.from===years.to?`${years.from} год`:`${years.from}–${years.to} гг.`} · {fuelLabel}{query.generation?` · ${query.generation}`:''}. Учитываются только объявления с выбранными параметрами.</p>}
    {query?.engine?.engineCapacityCc&&<p className={styles.note}>Объём сопоставляется с точностью источника: до 0,1 л. Мощность, если выбрана, должна совпадать.</p>}
    {market.status==='idle'&&<p className={styles.note}>Выберите марку, модель и год. После изменения характеристик поиск обновится автоматически.</p>}
    {market.status==='loading'&&<p role="status">Ищем сопоставимые объявления на {label}…</p>}
    {market.status==='error'&&<p role="alert" className="crm-error">{market.message}</p>}
    {market.status==='ready'&&market.valuation.status==='insufficient_data'&&<p className={styles.note}>{market.valuation.reason}. Рыночные цены не подставлены; можно выбрать другой источник или указать предложение клиенту вручную.</p>}
    {sample&&market.status==='ready'&&market.valuation.status==='insufficient_data'&&<p className={styles.note}>Подходящих аналогов: {sample.comparableCount}. Для оценки нужно не менее {sample.minimumComparables}.</p>}
    {valuation&&stats&&<>
      {valuation.availability&&valuation.availability!=='available'&&<p className={styles.notice}>{valuation.availability==='partial'?`Получена только часть выдачи ${label}.`:`Живой поиск ${label} сейчас недоступен. Показаны доступные сохранённые объявления.`} Проверьте дату наблюдения перед предложением клиенту.</p>}
      <dl className={styles.marketStats}><div><dt>Диапазон цен аналогов</dt><dd>{formatImportMoney(stats.minPrice)}–{formatImportMoney(stats.maxPrice)}</dd></div><div><dt>Медиана</dt><dd>{formatImportMoney(stats.medianPrice)}</dd></div><div><dt>В оценке</dt><dd>{valuation.comparableCount}</dd></div></dl>
      <p className={styles.note}>Цены объявлений {label} в Беларуси после исключения выбросов. Оценка от {new Date(valuation.evaluatedAt).toLocaleString('ru-RU')}. {valuation.freshness==='fresh'?'Свежие данные.':valuation.freshness==='aging'?'Часть данных старше суток.':'Данные устарели.'} Уверенность: {valuation.confidence==='high'?'высокая':valuation.confidence==='medium'?'средняя':'низкая'}.</p>
      <details><summary>Объявления в выборке</summary><ul className={styles.listings}>{valuation.listings?.map(listing=><li key={listing.id}><span>{listing.year} · {formatImportMoney(listing.price)} · наблюдение {new Date(listing.observedAt).toLocaleDateString('ru-RU')}</span>{listing.url&&safeUrl(listing.url)&&<a href={listing.url} target="_blank" rel="noreferrer">Открыть на {label}</a>}</li>)}</ul></details>
    </>}
    {sample&&sample.comparableCount>0&&<p className={styles.note}>В выбранном диапазоне: {sample.comparableCount}. По годам: {sample.years.map(row=>`${row.year} — ${row.count}`).join('; ')}.</p>}
  </section>;
}
