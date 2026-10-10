import 'server-only'

import {
  InMemoryMarketObservationRepository,
  type MarketDataHealth,
  type MarketIngestionBatch,
  type MarketObservationRepository,
  type MarketRepositoryFreshness,
} from '@/lib/domain/market/observation-repository'
import type { MarketObservation, VehicleMarketQuery } from '@/lib/domain/market/types'
import { createMarketPool, PostgresMarketObservationRepository } from './postgres-repository'

const globalForMarket = globalThis as typeof globalThis & {
  __autovedMarketObservationRepository?: MarketObservationRepository
}

export function getMarketObservationRepository() {
  if (!globalForMarket.__autovedMarketObservationRepository) {
    globalForMarket.__autovedMarketObservationRepository = createRepository()
  }
  return globalForMarket.__autovedMarketObservationRepository
}

export async function getMarketDataHealth(): Promise<MarketDataHealth> {
  const repository = getMarketObservationRepository()
  if (repository.getHealth) return repository.getHealth()

  const freshness = await repository.getFreshness()
  return {
    storage: 'available',
    observationsAvailable: freshness.total > 0,
    totalObservations: freshness.total,
    freshObservations: 0,
    latestObservedAt: freshness.latestObservedAt,
    providerCounts: [],
  }
}

function createRepository(): MarketObservationRepository {
  const connectionString = process.env.DATABASE_URL
  if (connectionString) return new PostgresMarketObservationRepository(createMarketPool(connectionString))
  if (process.env.NODE_ENV === 'production') return new UnavailableMarketObservationRepository()
  return new InMemoryMarketObservationRepository()
}

export class MarketStorageUnavailableError extends Error {
  constructor() {
    super('Market storage unavailable')
    this.name = 'MarketStorageUnavailableError'
  }
}

class UnavailableMarketObservationRepository implements MarketObservationRepository {
  async upsertMany(_observations: MarketObservation[]): Promise<{ inserted: number; updated: number; total: number }> {
    void _observations
    throw new MarketStorageUnavailableError()
  }

  async search(_query: VehicleMarketQuery) {
    void _query
    return []
  }

  async getFreshness(_query?: VehicleMarketQuery): Promise<MarketRepositoryFreshness> {
    void _query
    return { total: 0 }
  }

  async recordIngestionBatch(_batch: MarketIngestionBatch) {
    void _batch
    throw new MarketStorageUnavailableError()
  }

  async getHealth(): Promise<MarketDataHealth> {
    return {
      storage: 'unavailable',
      observationsAvailable: false,
      totalObservations: 0,
      freshObservations: 0,
      providerCounts: [],
    }
  }
}
