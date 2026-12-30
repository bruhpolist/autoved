import {defaultImportFormulas,validateImportFormula,type ImportFormulas} from "../calculators/import-formulas";
import {
  configuredImportExchangeRates,
  defaultImportServiceEconomics,
  type ImportOperations,
} from "../calculators/import";
export interface SiteSettings {
  importFormulas: ImportFormulas;
  phone: string;
  telegramUrl: string;
  location: string;
  importMinimumMargin: number;
  europeDeliveryMin: number;
  europeDeliveryMax: number;
  europeDeliveryEstimate: number;
  russiaDeliveryMin: number;
  russiaDeliveryMax: number;
  russiaDeliveryEstimate: number;
  eurToUsd: number;
  usdToByn: number;
  exchangeRatesEffectiveAt: string;
}
export const defaultSiteSettings: SiteSettings = {
  importFormulas: defaultImportFormulas,
  phone: "+375291234567",
  telegramUrl: "https://t.me/autoved",
  location: "Минск",
  importMinimumMargin: defaultImportServiceEconomics.minimumMargin,
  europeDeliveryMin: 800,
  europeDeliveryMax: 1500,
  europeDeliveryEstimate: 1200,
  russiaDeliveryMin: 500,
  russiaDeliveryMax: 1000,
  russiaDeliveryEstimate: 750,
  eurToUsd: configuredImportExchangeRates.eurToUsd!.rate,
  usdToByn: configuredImportExchangeRates.usdToByn!.rate,
  exchangeRatesEffectiveAt: configuredImportExchangeRates.eurToUsd!.effectiveAt,
};
export function operationsFromSettings(s: SiteSettings): ImportOperations {
  return {
    minimumMargin: s.importMinimumMargin,
    formulas: s.importFormulas,
    formulaFields: Object.fromEntries(["importMinimumMargin","europeDeliveryMin","europeDeliveryMax","europeDeliveryEstimate","russiaDeliveryMin","russiaDeliveryMax","russiaDeliveryEstimate","eurToUsd","usdToByn"].map(key=>[key,s[key as keyof SiteSettings]])),
    europeLogistics: {
      min: s.europeDeliveryMin,
      max: s.europeDeliveryMax,
      estimate: s.europeDeliveryEstimate,
    },
    russiaLogistics: {
      min: s.russiaDeliveryMin,
      max: s.russiaDeliveryMax,
      estimate: s.russiaDeliveryEstimate,
    },
    exchangeRates: {
      eurToUsd: {
        rate: s.eurToUsd,
        source: "manual",
        effectiveAt: s.exchangeRatesEffectiveAt,
      },
      usdToByn: {
        rate: s.usdToByn,
        source: "manual",
        effectiveAt: s.exchangeRatesEffectiveAt,
      },
    },
  };
}
export function validateSiteSettings(s: SiteSettings) {
  if(!s.importFormulas||typeof s.importFormulas!=="object")throw new Error("Укажите формулы для Европы и России");
  for(const source of ["europe","russia"] as const)validateImportFormula(s.importFormulas[source],{eurToUsd:s.eurToUsd,usdToByn:s.usdToByn});
  if (
    typeof s.exchangeRatesEffectiveAt !== "string" ||
    !Number.isFinite(Date.parse(s.exchangeRatesEffectiveAt))
  )
    throw new Error("Проверьте дату курса");
  const numeric = [
    "importMinimumMargin",
    "europeDeliveryMin",
    "europeDeliveryMax",
    "europeDeliveryEstimate",
    "russiaDeliveryMin",
    "russiaDeliveryMax",
    "russiaDeliveryEstimate",
    "eurToUsd",
    "usdToByn",
  ] as const;
  for (const key of numeric)
    if (
      typeof s[key] !== "number" ||
      !Number.isFinite(s[key]) ||
      s[key] <= 0 ||
      s[key] > 100000
    )
      throw new Error("Проверьте положительные суммы и курсы валют");
  for (const market of ["europe", "russia"] as const) {
    const min = s[`${market}DeliveryMin`];
    const max = s[`${market}DeliveryMax`];
    const estimate = s[`${market}DeliveryEstimate`];
    if (min > max || estimate < min || estimate > max)
      throw new Error(
        "Оценка доставки должна находиться между минимумом и максимумом",
      );
  }
}
