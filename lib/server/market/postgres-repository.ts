import 'server-only'

import { Pool, type PoolClient } from 'pg'
import type {
  MarketDataHealth,
  MarketIngestionBatch,
  MarketObservationRepository,
  MarketRepositoryFreshness,
} from '@/lib/domain/market/observation-repository'
import type { MarketObservation, MarketSellerType, VehicleMarketQuery } from '@/lib/domain/market/types'

export class PostgresMarketObservationRepository implements MarketObservationRepository {
  constructor(private readonly pool: Pool) {}

  async upsertMany(observations: MarketObservation[]) {
    if (!observations.length) {
      const total = await this.countAll()
      return { inserted: 0, updated: 0, total }
    }

    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      let inserted = 0
      let updated = 0
      for (const observation of observations) {
        const result = await upsertObservation(client, observation)
        if (result.inserted) inserted += 1
        else updated += 1
        await recordPriceObservation(client, observation)
      }
      await client.query('COMMIT')
      const total = await this.countAll(client)
      return { inserted, updated, total }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async search(query: VehicleMarketQuery) {
    const result = await this.pool.query<Row>(`
      SELECT *
      FROM market_observations
      WHERE lower(make) = lower($1)
        AND lower(model) = lower($2)
        AND year BETWEEN $3 AND $4
      ORDER BY last_observed_at DESC
      LIMIT 500
    `, [query.make, query.model, query.year - 5, query.year + 5])

    return result.rows.map(rowToObservation)
  }

  async getFreshness(query?: VehicleMarketQuery): Promise<MarketRepositoryFreshness> {
    const params: unknown[] = []
    let where = ''
    if (query) {
      params.push(query.make, query.model, query.year - 5, query.year + 5)
      where = 'WHERE lower(make) = lower($1) AND lower(model) = lower($2) AND year BETWEEN $3 AND $4'
    }

    const result = await this.pool.query<{ total: string; latest_observed_at: Date | null }>(`
      SELECT count(*) AS total, max(last_observed_at) AS latest_observed_at
      FROM market_observations
      ${where}
    `, params)
    const row = result.rows[0]
    return {
      total: Number(row?.total ?? 0),
      latestObservedAt: row?.latest_observed_at?.toISOString(),
    }
  }

  async recordIngestionBatch(batch: MarketIngestionBatch) {
    await this.pool.query(`
      INSERT INTO market_ingestion_batches (
        id,
        provider_id,
        started_at,
        completed_at,
        received_count,
        accepted_count,
        rejected_count,
        inserted_count,
        updated_count,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (id) DO UPDATE SET
        provider_id = EXCLUDED.provider_id,
        completed_at = EXCLUDED.completed_at,
        received_count = EXCLUDED.received_count,
        accepted_count = EXCLUDED.accepted_count,
        rejected_count = EXCLUDED.rejected_count,
        inserted_count = EXCLUDED.inserted_count,
        updated_count = EXCLUDED.updated_count,
        status = EXCLUDED.status
    `, [
      batch.id,
      batch.providerId,
      batch.startedAt,
      batch.completedAt,
      batch.receivedCount,
      batch.acceptedCount,
      batch.rejectedCount,
      batch.insertedCount,
      batch.updatedCount,
      batch.status,
    ])
  }

  async getHealth(now = new Date()): Promise<MarketDataHealth> {
    const [summary, providers] = await Promise.all([
      this.pool.query<{
        total: string
        fresh: string
        latest_observed_at: Date | null
        latest_ingestion_at: Date | null
      }>(`
        SELECT
          (SELECT count(*) FROM market_observations) AS total,
          (SELECT count(*) FROM market_observations WHERE last_observed_at >= $1) AS fresh,
          (SELECT max(last_observed_at) FROM market_observations) AS latest_observed_at,
          (SELECT max(completed_at) FROM market_ingestion_batches) AS latest_ingestion_at
      `, [new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()]),
      this.pool.query<{ provider_id: string; count: string }>(`
        SELECT provider_id, count(*) AS count
        FROM market_observations
        GROUP BY provider_id
        ORDER BY provider_id
      `),
    ])

    const row = summary.rows[0]
    const total = Number(row?.total ?? 0)
    return {
      storage: 'available',
      observationsAvailable: total > 0,
      totalObservations: total,
      freshObservations: Number(row?.fresh ?? 0),
      latestObservedAt: row?.latest_observed_at?.toISOString(),
      latestIngestionAt: row?.latest_ingestion_at?.toISOString(),
      providerCounts: providers.rows.map((provider) => ({
        providerId: provider.provider_id,
        count: Number(provider.count),
      })),
    }
  }

  private async countAll(client: Pool | PoolClient = this.pool) {
    const result = await client.query<{ count: string }>('SELECT count(*) FROM market_observations')
    return Number(result.rows[0]?.count ?? 0)
  }
}

export function createMarketPool(connectionString: string) {
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    query_timeout: 8_000,
    statement_timeout: 8_000,
  })
}

async function upsertObservation(client: PoolClient, observation: MarketObservation) {
  const values = observationValues(observation)
  const result = await client.query<{ inserted: boolean }>(`
    INSERT INTO market_observations (
      id,
      provider_id,
      external_id,
      fingerprint,
      make,
      model,
      generation,
      year,
      fuel_type,
      engine_capacity_cc,
      power_hp,
      drivetrain,
      transmission,
      original_price_amount,
      original_price_currency,
      normalized_usd,
      fx_snapshot_date,
      mileage_km,
      seller_type,
      location,
      source_url,
      published_at,
      first_observed_at,
      last_observed_at
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8,
      $9, $10, $11, $12, $13, $14, $15, $16,
      $17, $18, $19, $20, $21, $22, $23, $24
    )
    ON CONFLICT (id) DO UPDATE SET
      provider_id = EXCLUDED.provider_id,
      external_id = EXCLUDED.external_id,
      fingerprint = EXCLUDED.fingerprint,
      make = EXCLUDED.make,
      model = EXCLUDED.model,
      generation = EXCLUDED.generation,
      year = EXCLUDED.year,
      fuel_type = EXCLUDED.fuel_type,
      engine_capacity_cc = EXCLUDED.engine_capacity_cc,
      power_hp = EXCLUDED.power_hp,
      drivetrain = EXCLUDED.drivetrain,
      transmission = EXCLUDED.transmission,
      original_price_amount = EXCLUDED.original_price_amount,
      original_price_currency = EXCLUDED.original_price_currency,
      normalized_usd = EXCLUDED.normalized_usd,
      fx_snapshot_date = EXCLUDED.fx_snapshot_date,
      mileage_km = EXCLUDED.mileage_km,
      seller_type = EXCLUDED.seller_type,
      location = EXCLUDED.location,
      source_url = EXCLUDED.source_url,
      published_at = EXCLUDED.published_at,
      first_observed_at = LEAST(market_observations.first_observed_at, EXCLUDED.first_observed_at),
      last_observed_at = GREATEST(market_observations.last_observed_at, EXCLUDED.last_observed_at),
      updated_at = now()
    RETURNING (xmax = 0) AS inserted
  `, values)

  return { inserted: Boolean(result.rows[0]?.inserted) }
}

async function recordPriceObservation(client: PoolClient, observation: MarketObservation) {
  await client.query(`
    INSERT INTO market_price_observations (
      market_observation_id,
      original_price_amount,
      original_price_currency,
      normalized_usd,
      fx_snapshot_date,
      observed_at
    )
    SELECT $1, $2, $3, $4, $5, $6
    WHERE NOT EXISTS (
      SELECT 1
      FROM market_price_observations
      WHERE market_observation_id = $1
        AND original_price_amount = $2
        AND original_price_currency = $3
        AND COALESCE(normalized_usd, -1) = COALESCE($4, -1)
    )
  `, [
    observation.id,
    observation.price.originalAmount,
    observation.price.originalCurrency,
    observation.price.normalizedUsd,
    observation.price.fxSnapshotDate,
    observation.lastObservedAt,
  ])
}

function observationValues(observation: MarketObservation) {
  return [
    observation.id,
    observation.source.providerId,
    observation.source.externalId,
    fingerprintFromId(observation.id),
    observation.vehicle.make,
    observation.vehicle.model,
    observation.vehicle.generation,
    observation.vehicle.year,
    observation.vehicle.fuelType,
    observation.vehicle.engineCapacityCc,
    observation.vehicle.powerHp,
    observation.vehicle.drivetrain,
    observation.vehicle.transmission,
    observation.price.originalAmount,
    observation.price.originalCurrency,
    observation.price.normalizedUsd,
    observation.price.fxSnapshotDate,
    observation.mileageKm,
    observation.sellerType,
    observation.location,
    observation.sourceUrl,
    observation.publishedAt,
    observation.firstObservedAt,
    observation.lastObservedAt,
  ]
}

function rowToObservation(row: Row): MarketObservation {
  return {
    id: row.id,
    source: {
      providerId: row.provider_id,
      externalId: row.external_id ?? undefined,
    },
    vehicle: {
      make: row.make,
      model: row.model,
      generation: row.generation ?? undefined,
      year: row.year,
      fuelType: row.fuel_type ?? undefined,
      engineCapacityCc: row.engine_capacity_cc ?? undefined,
      powerHp: row.power_hp ?? undefined,
      drivetrain: row.drivetrain ?? undefined,
      transmission: row.transmission ?? undefined,
    },
    price: {
      originalAmount: Number(row.original_price_amount),
      originalCurrency: row.original_price_currency,
      normalizedUsd: row.normalized_usd === null ? undefined : Number(row.normalized_usd),
      fxSnapshotDate: row.fx_snapshot_date?.toISOString(),
    },
    mileageKm: row.mileage_km ?? undefined,
    sellerType: row.seller_type ?? undefined,
    location: row.location ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    publishedAt: row.published_at?.toISOString(),
    firstObservedAt: row.first_observed_at.toISOString(),
    lastObservedAt: row.last_observed_at.toISOString(),
  }
}

function fingerprintFromId(id: string) {
  const marker = ':fp:'
  const index = id.indexOf(marker)
  return index >= 0 ? id.slice(index + marker.length) : id
}

interface Row {
  id: string
  provider_id: string
  external_id: string | null
  fingerprint: string
  make: string
  model: string
  generation: string | null
  year: number
  fuel_type: string | null
  engine_capacity_cc: number | null
  power_hp: number | null
  drivetrain: string | null
  transmission: string | null
  original_price_amount: string
  original_price_currency: string
  normalized_usd: string | null
  fx_snapshot_date: Date | null
  mileage_km: number | null
  seller_type: MarketSellerType | null
  location: string | null
  source_url: string | null
  published_at: Date | null
  first_observed_at: Date
  last_observed_at: Date
}
