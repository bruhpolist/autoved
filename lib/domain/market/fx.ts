import type { ExchangeRateSnapshot } from '../calculators/import'
import type { MarketCurrency } from './types'

export interface MarketPriceNormalizationResult {
  normalizedUsd?: number
  fxSnapshotDate?: string
  reason?: string
}

export interface ExchangeRateProvider {
  getSnapshot(): ExchangeRateSnapshot | undefined
}

export function normalizeMarketPrice(amount: number, currency: string, exchangeRates?: ExchangeRateSnapshot): MarketPriceNormalizationResult {
  if (!Number.isFinite(amount) || amount <= 0) return { reason: 'Некорректная цена' }
  const normalizedCurrency = currency.toUpperCase() as MarketCurrency
  if (normalizedCurrency === 'USD') return { normalizedUsd: amount }
  if (normalizedCurrency === 'EUR') {
    const rate = exchangeRates?.eurToUsd
    if (!rate?.rate) return { reason: 'Нет курса EUR/USD' }
    return { normalizedUsd: amount * rate.rate, fxSnapshotDate: rate.effectiveAt }
  }
  if (normalizedCurrency === 'BYN') {
    const rate = exchangeRates?.usdToByn
    if (!rate?.rate) return { reason: 'Нет курса USD/BYN' }
    return { normalizedUsd: amount / rate.rate, fxSnapshotDate: rate.effectiveAt }
  }
  return { reason: `Нет курса для ${currency}` }
}

