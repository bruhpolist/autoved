import { observationToListing } from './identity'
import type { MarketListing, MarketObservation, VehicleMarketQuery } from './types'

export interface MarketRepositoryFreshness {
  total: number
  latestObservedAt?: string
}

export interface MarketIngestionBatch {
  id: string
  providerId?: string
  startedAt: string
  completedAt: string
  receivedCount: number
  acceptedCount: number
  rejectedCount: number
  insertedCount: number
  updatedCount: number
  status: 'completed' | 'partial' | 'rejected' | 'failed' | 'dry_run'
}

export interface MarketDataHealth {
  storage: 'available' | 'unavailable'
  observationsAvailable: boolean
  totalObservations: number
  freshObservations: number
  latestObservedAt?: string
  latestIngestionAt?: string
  providerCounts: Array<{ providerId: string; count: number }>
}

export interface MarketObservationRepository {
  upsertMany(observations: MarketObservation[]): Promise<{ inserted: number; updated: number; total: number }>
  search(query: VehicleMarketQuery): Promise<MarketObservation[]>
  getFreshness(query?: VehicleMarketQuery): Promise<MarketRepositoryFreshness>
  recordIngestionBatch?(batch: MarketIngestionBatch): Promise<void>
  getHealth?(now?: Date): Promise<MarketDataHealth>
}

export class InMemoryMarketObservationRepository implements MarketObservationRepository {
  private observations = new Map<string, MarketObservation>()
  private batches: MarketIngestionBatch[] = []
  private priceHistory = new Map<string, Array<{ amount: number; currency: string; normalizedUsd?: number; observedAt: string }>>()

  async upsertMany(observations: MarketObservation[]) {
    let inserted = 0
    let updated = 0
    observations.forEach((observation) => {
      const existing = this.observations.get(observation.id)
      if (existing) {
        updated += 1
        this.recordPricePoint(observation, existing)
        this.observations.set(observation.id, {
          ...existing,
          ...observation,
          firstObservedAt: existing.firstObservedAt,
          lastObservedAt: maxIso(existing.lastObservedAt, observation.lastObservedAt),
        })
      } else {
        inserted += 1
        this.recordPricePoint(observation)
        this.observations.set(observation.id, observation)
      }
    })
    return { inserted, updated, total: this.observations.size }
  }

  async search(query: VehicleMarketQuery) {
    return [...this.observations.values()].filter((observation) => {
      const listing: MarketListing = observationToListing(observation)
      return sameText(listing.make, query.make) && sameText(listing.model, query.model)
    })
  }

  async getFreshness(query?: VehicleMarketQuery) {
    const observations = query ? await this.search(query) : [...this.observations.values()]
    const latestObservedAt = observations
      .map((observation) => observation.lastObservedAt)
      .sort()
      .at(-1)
    return { total: observations.length, latestObservedAt }
  }

  async recordIngestionBatch(batch: MarketIngestionBatch) {
    this.batches.push(batch)
  }

  async getHealth(now = new Date()): Promise<MarketDataHealth> {
    const observations = [...this.observations.values()]
    const latestObservedAt = observations.map((observation) => observation.lastObservedAt).sort().at(-1)
    const latestIngestionAt = this.batches.map((batch) => batch.completedAt).sort().at(-1)
    const providerCounts = [...observations.reduce((counts, observation) => {
      const providerId = observation.source.providerId
      counts.set(providerId, (counts.get(providerId) ?? 0) + 1)
      return counts
    }, new Map<string, number>())].map(([providerId, count]) => ({ providerId, count }))

    return {
      storage: 'available',
      observationsAvailable: observations.length > 0,
      totalObservations: observations.length,
      freshObservations: observations.filter((observation) => now.getTime() - Date.parse(observation.lastObservedAt) <= 24 * 60 * 60 * 1000).length,
      latestObservedAt,
      latestIngestionAt,
      providerCounts,
    }
  }

  clear() {
    this.observations.clear()
    this.batches = []
    this.priceHistory.clear()
  }

  getPriceHistoryForTest(observationId: string) {
    return [...(this.priceHistory.get(observationId) ?? [])]
  }

  private recordPricePoint(observation: MarketObservation, existing?: MarketObservation) {
    const changed = !existing ||
      existing.price.originalAmount !== observation.price.originalAmount ||
      existing.price.originalCurrency !== observation.price.originalCurrency ||
      existing.price.normalizedUsd !== observation.price.normalizedUsd
    if (!changed) return

    const points = this.priceHistory.get(observation.id) ?? []
    const point = {
      amount: observation.price.originalAmount,
      currency: observation.price.originalCurrency,
      normalizedUsd: observation.price.normalizedUsd,
      observedAt: observation.lastObservedAt,
    }
    const exists = points.some((candidate) =>
      candidate.amount === point.amount &&
      candidate.currency === point.currency &&
      candidate.normalizedUsd === point.normalizedUsd &&
      candidate.observedAt === point.observedAt
    )
    if (!exists) points.push(point)
    this.priceHistory.set(observation.id, points)
  }
}

function sameText(a?: string, b?: string) {
  return normalize(a) === normalize(b)
}

function normalize(value?: string) {
  return (value ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim()
}

function maxIso(a: string, b: string) {
  return Date.parse(a) >= Date.parse(b) ? a : b
}
