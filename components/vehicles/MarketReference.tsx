"use client";
import type {VehicleMarketQuery} from "@/lib/domain/market/types";
import {useVehicleMarket} from "@/hooks/useVehicleMarket";
import {formatImportMoney} from "@/lib/domain/calculators/import";
import styles from "./MarketReference.module.css";
export default function MarketReference({query}:{query:VehicleMarketQuery|undefined}) {
  const market=useVehicleMarket(query);
  if(!query)return null;
  return <section className={styles.root} aria-label="Рыночный ориентир Kufar">
    <div className={styles.heading}><h3>Рынок Беларуси · Kufar</h3><button type="button" onClick={market.refresh} disabled={market.status==="loading"}>Обновить рынок</button></div>
    {market.status==="loading"&&<p role="status">Ищем объявления для выбранных параметров…</p>}
    {market.status==="error"&&<p role="alert">{market.message}</p>}
    {market.status==="ready"&&(market.valuation.status==="available"?<>
      <p className={styles.price}>{formatImportMoney(market.valuation.range.low)}–{formatImportMoney(market.valuation.range.high)}</p>
      <p>Медиана: <strong>{formatImportMoney(market.valuation.median)}</strong> · Аналогов: {market.valuation.comparableCount}</p>
      <p>Основной диапазон цен объявлений в Беларуси. Это ориентир местного рынка; закупочную цену за рубежом и расходы считаем отдельно.</p>
      <p>Обновлено: {new Date(market.valuation.evaluatedAt).toLocaleString("ru-RU")} · {market.valuation.freshness==="fresh"?"свежие данные":market.valuation.freshness==="aging"?"данные требуют обновления":"устаревшие данные"} · {market.valuation.confidence==="low"?"низкая уверенность":market.valuation.confidence==="medium"?"средняя уверенность":"высокая уверенность"}</p>
    </>:<p>{market.valuation.reason}. Измените параметры или повторите поиск; целевая цена покупки ниже рассчитана из вашего бюджета.</p>)}
  </section>;
}
