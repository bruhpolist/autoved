import assert from 'node:assert/strict'
import test from 'node:test'
import { createVehicleLeadSnapshot } from '../lib/domain/leads/snapshots'
import { readJsonBody } from '../lib/server/security/body'
import { checkRateLimit, resetRateLimitsForTests } from '../lib/server/security/rate-limit'
import { timingSafeTokenEqual } from '../lib/server/security/tokens'
import { beginIdempotentRequest, completeIdempotentRequest, normalizeIdempotencyKey, payloadHash, resetIdempotencyForTests } from '../lib/server/security/idempotency'
import { MAX_MARKET_IMPORT_LISTINGS, parseMarketObservationImport } from '../lib/domain/market/ingestion'
import { configuredImportExchangeRates } from '../lib/domain/calculators/import'
import { POST as postLead } from '../app/api/leads/route'
import { GET as getDevMarket } from '../app/api/dev/market/route'

test('readJsonBody enforces declared and streamed payload limits', async () => {
  const declared = await readJsonBody(new Request('http://local', {
    method: 'POST',
    headers: { 'content-length': '12' },
    body: '{"ok":true}',
  }), 8)
  assert.equal(declared.ok, false)
  if (!declared.ok) assert.equal(declared.status, 413)

  const streamed = await readJsonBody(new Request('http://local', {
    method: 'POST',
    body: JSON.stringify({ text: 'x'.repeat(100) }),
  }), 20)
  assert.equal(streamed.ok, false)
  if (!streamed.ok) assert.equal(streamed.status, 413)
})

test('rate limiter ignores spoofed x-forwarded-for unless proxy headers are trusted', () => {
  const originalTrustProxy = process.env.TRUST_PROXY_HEADERS
  resetRateLimitsForTests()
  delete process.env.TRUST_PROXY_HEADERS

  const policy = { name: 'test-rate', windowMs: 60_000, max: 1 }
  const first = checkRateLimit(new Request('http://local', { headers: { 'x-forwarded-for': '1.1.1.1' } }), policy)
  const second = checkRateLimit(new Request('http://local', { headers: { 'x-forwarded-for': '2.2.2.2' } }), policy)

  assert.equal(first.ok, true)
  assert.equal(second.ok, false)

  resetRateLimitsForTests()
  process.env.TRUST_PROXY_HEADERS = 'true'
  const trustedFirst = checkRateLimit(new Request('http://local', { headers: { 'x-forwarded-for': '1.1.1.1' } }), policy)
  const trustedSecond = checkRateLimit(new Request('http://local', { headers: { 'x-forwarded-for': '2.2.2.2' } }), policy)
  assert.equal(trustedFirst.ok, true)
  assert.equal(trustedSecond.ok, true)

  resetRateLimitsForTests()
  if (originalTrustProxy === undefined) delete process.env.TRUST_PROXY_HEADERS
  else process.env.TRUST_PROXY_HEADERS = originalTrustProxy
})

test('server token comparison and idempotency helpers reject unsafe reuse', () => {
  assert.equal(timingSafeTokenEqual('secret', 'secret'), true)
  assert.equal(timingSafeTokenEqual('secret', 'wrong'), false)
  assert.equal(normalizeIdempotencyKey('bad key'), null)

  resetIdempotencyForTests()
  const firstPayload = { a: 1 }
  const firstHash = payloadHash(firstPayload)
  assert.equal(beginIdempotentRequest('same-key', firstHash).status, 'started')
  completeIdempotentRequest('same-key', firstHash, { status: 200, body: { ok: true } })
  assert.equal(beginIdempotentRequest('same-key', firstHash).status, 'replay')
  assert.equal(beginIdempotentRequest('same-key', payloadHash({ a: 2 })).status, 'conflict')
})

test('lead API rejects oversized payload before validation', async () => {
  resetRateLimitsForTests()
  resetIdempotencyForTests()
  const response = await postLead(new Request('http://local/api/leads', {
    method: 'POST',
    headers: { 'content-length': '70000' },
    body: JSON.stringify({ text: 'x'.repeat(10) }),
  }))

  assert.equal(response.status, 413)
})

test('lead API replays successful idempotent responses without redelivery', async () => {
  resetRateLimitsForTests()
  resetIdempotencyForTests()
  const originalE2e = process.env.E2E_LEAD_DELIVERY
  process.env.E2E_LEAD_DELIVERY = 'success'
  const body = JSON.stringify({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot({
      id: 'bmw-x3',
      slug: 'bmw-x3',
      identity: { make: 'BMW', model: 'X3', year: 2021 },
      pricing: { amount: 32000, currency: 'USD' },
      specification: {
        mileage: 84000,
        engine: '2.0 дизель',
        engineCC: 1995,
        fuelType: 'diesel',
        transmission: 'automatic',
        drivetrain: 'all',
        bodyType: 'crossover',
      },
      source: { market: 'eu' },
      availability: { status: 'available' },
      media: [],
      content: {},
    }),
  })

  const first = await postLead(new Request('http://local/api/leads', {
    method: 'POST',
    headers: { 'idempotency-key': 'lead-key-123' },
    body,
  }))
  const second = await postLead(new Request('http://local/api/leads', {
    method: 'POST',
    headers: { 'idempotency-key': 'lead-key-123' },
    body,
  }))

  assert.equal(first.status, 200)
  assert.equal(second.status, 200)
  assert.deepEqual(await second.json(), await first.json())

  if (originalE2e === undefined) delete process.env.E2E_LEAD_DELIVERY
  else process.env.E2E_LEAD_DELIVERY = originalE2e
})

test('market ingestion rejects oversized batches deterministically', () => {
  const listings = Array.from({ length: MAX_MARKET_IMPORT_LISTINGS + 1 }, (_, index) => ({
    externalId: `listing-${index}`,
    make: 'BMW',
    model: 'X3',
    year: 2021,
    price: 25000,
    currency: 'USD',
  }))
  const result = parseMarketObservationImport({ providerId: 'partner', listings }, configuredImportExchangeRates)

  assert.equal(result.ok, false)
  assert.equal(result.observations.length, 0)
  assert.equal(result.diagnostics.inputCount, MAX_MARKET_IMPORT_LISTINGS + 1)
})

test('dev market API is inaccessible in production mode', async () => {
  const originalNodeEnv = process.env.NODE_ENV
  Reflect.set(process.env, 'NODE_ENV', 'production')
  const response = await getDevMarket()

  assert.equal(response.status, 404)

  if (originalNodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV')
  else Reflect.set(process.env, 'NODE_ENV', originalNodeEnv)
})
