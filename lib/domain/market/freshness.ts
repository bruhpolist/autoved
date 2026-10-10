import type { MarketFreshness, MarketObservation } from './types'

export interface MarketFreshnessConfig {
  freshMs: number
  agingMs: number
}

export const defaultMarketFreshnessConfig: MarketFreshnessConfig = {
  freshMs: 24 * 60 * 60 * 1000,
  agingMs: 7 * 24 * 60 * 60 * 1000,
}

export function getObservationFreshness(observation: MarketObservation, now = new Date(), config = defaultMarketFreshnessConfig): MarketFreshness {
  const observedAt = Date.parse(observation.lastObservedAt)
  if (!Number.isFinite(observedAt)) return 'stale'
  const age = now.getTime() - observedAt
  if (age <= config.freshMs) return 'fresh'
  if (age <= config.agingMs) return 'aging'
  return 'stale'
}

export function splitObservationsByFreshness(observations: MarketObservation[], now = new Date(), config = defaultMarketFreshnessConfig) {
  const freshOrAging: MarketObservation[] = []
  const stale: MarketObservation[] = []
  observations.forEach((observation) => {
    const freshness = getObservationFreshness(observation, now, config)
    if (freshness === 'stale') stale.push(observation)
    else freshOrAging.push(observation)
  })
  return { freshOrAging, stale }
}

export function summarizeFreshness(observations: MarketObservation[], now = new Date(), config = defaultMarketFreshnessConfig): MarketFreshness {
  if (!observations.length) return 'stale'
  const values = observations.map((observation) => getObservationFreshness(observation, now, config))
  if (values.includes('fresh')) return 'fresh'
  if (values.includes('aging')) return 'aging'
  return 'stale'
}

