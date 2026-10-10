import 'server-only'

import { configuredImportExchangeRates } from '@/lib/domain/calculators/import'
import { parseMarketObservationImport } from '@/lib/domain/market/ingestion'
import type { MarketIngestionBatch } from '@/lib/domain/market/observation-repository'
import { getMarketObservationRepository } from './repository'
import type { MarketFeedProvider } from './providers/types'
import { toMarketObservationImport } from './providers/types'

const registeredFeeds = new Map<string, MarketFeedProvider>()

export function registerMarketFeedProvider(feed: MarketFeedProvider) {
  registeredFeeds.set(feed.id, feed)
}

export const registerMarketProvider = registerMarketFeedProvider

export async function syncMarketFeedProvider(providerId: string) {
  const feed = registeredFeeds.get(providerId)
  const startedAt = new Date()
  if (!feed) {
    return {
      ok: false,
      batch: buildBatch({
        providerId,
        startedAt,
        status: 'failed',
      }),
      errors: [{ index: -1, error: 'Provider is not registered' }],
    }
  }

  try {
    const listings = await feed.fetchObservations({ now: startedAt })
    const parsed = parseMarketObservationImport(
      toMarketObservationImport(feed, listings, { now: startedAt }),
      configuredImportExchangeRates
    )
    const result = await getMarketObservationRepository().upsertMany(parsed.observations)
    const batch = buildBatch({
      providerId,
      startedAt,
      receivedCount: parsed.diagnostics.inputCount,
      acceptedCount: parsed.diagnostics.acceptedCount,
      rejectedCount: parsed.diagnostics.rejectedCount,
      insertedCount: result.inserted,
      updatedCount: result.updated,
      status: parsed.errors.length ? 'partial' : 'completed',
    })
    await getMarketObservationRepository().recordIngestionBatch?.(batch)
    return { ok: parsed.errors.length === 0, batch, result, errors: parsed.errors, diagnostics: parsed.diagnostics }
  } catch {
    const batch = buildBatch({
      providerId,
      startedAt,
      status: 'failed',
    })
    await getMarketObservationRepository().recordIngestionBatch?.(batch).catch(() => undefined)
    return { ok: false, batch, errors: [{ index: -1, error: 'Provider sync failed' }] }
  }
}

export const syncMarketProvider = syncMarketFeedProvider

export function buildBatch(input: {
  providerId?: string
  startedAt: Date
  completedAt?: Date
  receivedCount?: number
  acceptedCount?: number
  rejectedCount?: number
  insertedCount?: number
  updatedCount?: number
  status: MarketIngestionBatch['status']
}): MarketIngestionBatch {
  const completedAt = input.completedAt ?? new Date()
  return {
    id: `batch_${input.startedAt.getTime().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
    providerId: input.providerId,
    startedAt: input.startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    receivedCount: input.receivedCount ?? 0,
    acceptedCount: input.acceptedCount ?? 0,
    rejectedCount: input.rejectedCount ?? 0,
    insertedCount: input.insertedCount ?? 0,
    updatedCount: input.updatedCount ?? 0,
    status: input.status,
  }
}
