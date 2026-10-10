import type { MadDiagnostics, MarketListing, MarketStatistics, PriceOutlierResult } from './types'

export function removePriceOutliers(listings: MarketListing[]): PriceOutlierResult {
  const priced = listings.filter((listing) => typeof listing.price.normalizedUsd === 'number')
  if (priced.length < 4) {
    return {
      included: priced,
      excluded: listings.filter((listing) => typeof listing.price.normalizedUsd !== 'number').map((listing) => ({ listing, reason: 'Нет нормализованной цены USD' })),
      method: 'iqr',
    }
  }

  const prices = sortedPrices(priced)
  const q1 = percentile(prices, 0.25)
  const q3 = percentile(prices, 0.75)
  const iqr = q3 - q1
  const low = q1 - 1.5 * iqr
  const high = q3 + 1.5 * iqr
  const included: MarketListing[] = []
  const excluded: PriceOutlierResult['excluded'] = listings
    .filter((listing) => typeof listing.price.normalizedUsd !== 'number')
    .map((listing) => ({ listing, reason: 'Нет нормализованной цены USD' }))

  priced.forEach((listing) => {
    const price = listing.price.normalizedUsd as number
    if (price < low || price > high) excluded.push({ listing, reason: 'Ценовой выброс по IQR' })
    else included.push(listing)
  })

  return { included, excluded, method: 'iqr' }
}

export function calculateMarketStatistics(listings: MarketListing[]): MarketStatistics | undefined {
  const prices = sortedPrices(listings.filter((listing) => typeof listing.price.normalizedUsd === 'number'))
  if (!prices.length) return undefined
  return {
    sampleSize: prices.length,
    minPrice: prices[0],
    maxPrice: prices[prices.length - 1],
    medianPrice: percentile(prices, 0.5),
    lowerQuartile: percentile(prices, 0.25),
    upperQuartile: percentile(prices, 0.75),
    currency: 'USD',
  }
}

export function calculateMadDiagnostics(listings: MarketListing[]): MadDiagnostics | undefined {
  const prices = sortedPrices(listings.filter((listing) => typeof listing.price.normalizedUsd === 'number'))
  if (!prices.length) return undefined
  const medianPrice = percentile(prices, 0.5)
  const deviations = prices.map((price) => Math.abs(price - medianPrice)).sort((a, b) => a - b)
  const medianAbsoluteDeviation = percentile(deviations, 0.5)
  const robustSigma = medianAbsoluteDeviation * 1.4826
  const outsideThreeSigmaCount = robustSigma > 0
    ? prices.filter((price) => Math.abs(price - medianPrice) > robustSigma * 3).length
    : 0
  return {
    medianPrice,
    medianAbsoluteDeviation,
    robustSigma,
    outsideThreeSigmaCount,
  }
}

function sortedPrices(listings: MarketListing[]) {
  return listings
    .map((listing) => listing.price.normalizedUsd)
    .filter((price): price is number => typeof price === 'number' && Number.isFinite(price) && price > 0)
    .sort((a, b) => a - b)
}

function percentile(sorted: number[], p: number) {
  if (!sorted.length) return 0
  if (sorted.length === 1) return sorted[0]
  const index = (sorted.length - 1) * p
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  if (lower === upper) return sorted[lower]
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower)
}
