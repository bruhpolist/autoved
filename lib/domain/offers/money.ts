import type { OfferMoney } from './types'

const MAX_MINOR_UNITS = 9_000_000_000_000

export function createOfferMoney(amount: number | string, currency: 'USD' = 'USD'): OfferMoney {
  return { amountMinor: parseMoneyMinor(amount), currency }
}

export function parseMoneyMinor(value: number | string): number {
  const text = typeof value === 'number' ? value.toString() : value.trim()
  if (!/^-?\d+(\.\d{1,2})?$/.test(text)) throw new Error('Invalid monetary amount')
  const negative = text.startsWith('-')
  if (negative) throw new Error('Negative monetary amount is not allowed')
  const [majorRaw, minorRaw = ''] = text.split('.')
  const major = Number(majorRaw)
  const minor = Number((minorRaw + '00').slice(0, 2))
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor)) throw new Error('Invalid monetary amount')
  const amountMinor = major * 100 + minor
  if (!Number.isSafeInteger(amountMinor) || amountMinor > MAX_MINOR_UNITS) throw new Error('Monetary amount is out of supported range')
  return amountMinor
}

export function addMoney(values: OfferMoney[], currency: 'USD'): OfferMoney {
  return values.reduce((total, value) => {
    assertCurrency(value, currency)
    const next = total.amountMinor + value.amountMinor
    if (!Number.isSafeInteger(next) || next > MAX_MINOR_UNITS) throw new Error('Monetary total is out of supported range')
    return { amountMinor: next, currency }
  }, { amountMinor: 0, currency })
}

export function subtractMoney(left: OfferMoney, right: OfferMoney): OfferMoney {
  assertCurrency(right, left.currency)
  const amountMinor = left.amountMinor - right.amountMinor
  if (!Number.isSafeInteger(amountMinor)) throw new Error('Monetary result is invalid')
  return { amountMinor, currency: left.currency }
}

export function multiplyMoneyByBps(value: OfferMoney, bps: number): OfferMoney {
  if (!Number.isSafeInteger(bps) || bps < 0 || bps > 20_000) throw new Error('Invalid basis-points factor')
  return {
    amountMinor: Math.round((value.amountMinor * bps) / 10_000),
    currency: value.currency,
  }
}

export function roundMoneyDown(value: OfferMoney, incrementMinor: number): OfferMoney {
  if (!Number.isSafeInteger(incrementMinor) || incrementMinor <= 0) throw new Error('Invalid rounding increment')
  return {
    amountMinor: Math.floor(value.amountMinor / incrementMinor) * incrementMinor,
    currency: value.currency,
  }
}

export function moneyToMajor(value: OfferMoney): number {
  return value.amountMinor / 100
}

export function formatOfferMoney(value?: OfferMoney) {
  if (!value) return 'n/a'
  return `$${moneyToMajor(value).toLocaleString('ru-RU', { maximumFractionDigits: 0 })}`
}

export function assertCurrency(value: OfferMoney, currency: 'USD') {
  if (value.currency !== currency) throw new Error('Currency mismatch')
}
