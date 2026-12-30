import type { VehicleRecord } from "./vehicles";
import { formatFuelType, formatTransmission } from "../vehicles/formatters";
export const listingFilterKeys = ["make", "model", "year", "generation", "engine", "fuel", "transmission", "body"] as const;
type FilterKey = typeof listingFilterKeys[number];
type Filters = Record<string, string>;
function value(record: VehicleRecord, key: FilterKey): string {
  const { identity, specification } = record.draft;
  return String(({make:identity.make,model:identity.model,year:identity.year || "",generation:identity.generation,engine:specification.engine,
    fuel:specification.fuelType,transmission:specification.transmission,body:specification.bodyType})[key] ?? "");
}
function matches(record: VehicleRecord, filters: Filters, keys: readonly FilterKey[]) {
  return keys.every(key => !filters[key] || value(record,key) === filters[key]);
}
export function listingFilterOptions(records: VehicleRecord[], filters: Filters, key: FilterKey) {
  const chain: FilterKey[] = ["make","model","year","generation","engine"];
  const index = chain.indexOf(key);
  const relevant = index >= 0 ? chain.slice(0,index) : chain;
  const values = [...new Set(records.filter(record => matches(record,filters,relevant)).map(record => value(record,key)).filter(Boolean))];
  return values.sort((a,b) => key === "year" ? Number(b)-Number(a) : a.localeCompare(b,"ru",{numeric:true})).map(v => ({value:v,label:
    key === "fuel" ? formatFuelType(v as Parameters<typeof formatFuelType>[0]) : key === "transmission" ? formatTransmission(v as Parameters<typeof formatTransmission>[0])
      : key === "body" ? ({crossover:"Кроссовер",sedan:"Седан",wagon:"Универсал",hatchback:"Хэтчбек"}[v] ?? v) : v,
  }));
}
export function filterListings(records: VehicleRecord[], filters: Filters) {
  const q = (filters.q ?? "").toLocaleLowerCase().trim();
  return records.filter(record => {
    const status = filters.status ?? "all";
    return `${record.draft.identity.make} ${record.draft.identity.model} ${record.id} ${record.draft.identity.vin ?? ""}`.toLocaleLowerCase().includes(q)
      && (status === "all" || (status === "published" ? record.visible : status === "draft" ? !record.published : status === "hidden" ? !!record.published && !record.visible : record.draft.availability.status === status))
      && matches(record,filters,listingFilterKeys);
  }).sort((a,b) => filters.sort === "price-asc" ? a.draft.pricing.amount-b.draft.pricing.amount : filters.sort === "price-desc" ? b.draft.pricing.amount-a.draft.pricing.amount
    : filters.sort === "year-desc" ? b.draft.identity.year-a.draft.identity.year : b.updatedAt.localeCompare(a.updatedAt));
}
