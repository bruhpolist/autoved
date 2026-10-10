import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { parseMarketObservationImport } from '../lib/domain/market/ingestion'

test('market store migration defines durable observation identity and query indexes', async () => {
  const sql = await readFile('db/migrations/001_market_store.sql', 'utf8')

  assert.match(sql, /CREATE TABLE IF NOT EXISTS market_observations/)
  assert.match(sql, /CREATE TABLE IF NOT EXISTS market_ingestion_batches/)
  assert.match(sql, /CREATE TABLE IF NOT EXISTS market_price_observations/)
  assert.match(sql, /provider_id, external_id/)
  assert.match(sql, /provider_id, fingerprint/)
  assert.match(sql, /lower\(make\), lower\(model\), year/)
  assert.match(sql, /last_observed_at/)
})

test('authorized provider adapter boundary exists without leaking raw DTOs into domain', async () => {
  const [typesSource, adapterSource] = await Promise.all([
    readFile('lib/server/market/providers/types.ts', 'utf8'),
    readFile('lib/server/market/providers/json-feed.ts', 'utf8'),
  ])

  assert.match(typesSource, /interface AuthorizedMarketFeed/)
  assert.match(typesSource, /fetchObservations/)
  assert.match(adapterSource, /class JsonMarketFeedAdapter/)
  assert.match(adapterSource, /readFile/)

  const parsed = parseMarketObservationImport({
    providerId: 'partner-json',
    importedAt: '2026-10-01T12:00:00.000Z',
    listings: [
      {
        externalId: 'json-1',
        make: 'BMW',
        model: 'X3',
        year: 2021,
        price: 26000,
        currency: 'USD',
        observedAt: '2026-10-01T00:00:00.000Z',
      },
    ],
  })

  assert.equal(parsed.ok, true)
  assert.equal(parsed.observations[0].id, 'partner-json:json-1')
})
