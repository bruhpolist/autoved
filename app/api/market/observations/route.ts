import { NextResponse } from 'next/server'
import { configuredImportExchangeRates } from '@/lib/domain/calculators/import'
import { parseMarketObservationImport } from '@/lib/domain/market/ingestion'
import { getMarketObservationRepository, MarketStorageUnavailableError } from '@/lib/server/market/repository'
import { buildBatch } from '@/lib/server/market/sync'
import { readJsonBody } from '@/lib/server/security/body'
import { checkRateLimit } from '@/lib/server/security/rate-limit'
import { bearerToken, timingSafeTokenEqual } from '@/lib/server/security/tokens'

const MAX_BODY_BYTES = 2_000_000

export async function POST(request: Request) {
  const startedAt = new Date()
  const rateLimit = checkRateLimit(request, { name: 'market_ingestion', windowMs: 60 * 1000, max: 20 })
  if (!rateLimit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  if (!timingSafeTokenEqual(process.env.MARKET_INGESTION_TOKEN, bearerToken(request))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  const bodyResult = await readJsonBody(request, MAX_BODY_BYTES)
  if (!bodyResult.ok) {
    return NextResponse.json({ ok: false, error: bodyResult.error }, { status: bodyResult.status })
  }

  const body = bodyResult.value
  const parsed = parseMarketObservationImport(body, configuredImportExchangeRates)
  const dryRun = new URL(request.url).searchParams.get('dryRun') === '1'

  if (dryRun) {
    return NextResponse.json({
      ok: parsed.errors.length === 0,
      dryRun: true,
      result: {
        inserted: 0,
        updated: 0,
        total: 0,
      },
      batch: buildBatch({
        providerId: parsed.diagnostics.providerId,
        startedAt,
        receivedCount: parsed.diagnostics.inputCount,
        acceptedCount: parsed.diagnostics.acceptedCount,
        rejectedCount: parsed.diagnostics.rejectedCount,
        status: 'dry_run',
      }),
      diagnostics: parsed.diagnostics,
      errors: parsed.errors,
    }, { status: parsed.errors.length ? 207 : 200 })
  }

  if (!parsed.observations.length && parsed.errors.length) {
    return NextResponse.json({
      ok: false,
      batch: buildBatch({
        providerId: parsed.diagnostics.providerId,
        startedAt,
        receivedCount: parsed.diagnostics.inputCount,
        rejectedCount: parsed.diagnostics.rejectedCount,
        status: 'rejected',
      }),
      errors: parsed.errors,
      diagnostics: parsed.diagnostics,
    }, { status: 400 })
  }

  try {
    const repository = getMarketObservationRepository()
    const result = await repository.upsertMany(parsed.observations)
    const batch = buildBatch({
      providerId: parsed.diagnostics.providerId,
      startedAt,
      receivedCount: parsed.diagnostics.inputCount,
      acceptedCount: parsed.diagnostics.acceptedCount,
      rejectedCount: parsed.diagnostics.rejectedCount,
      insertedCount: result.inserted,
      updatedCount: result.updated,
      status: parsed.errors.length ? 'partial' : 'completed',
    })
    await repository.recordIngestionBatch?.(batch)
    return NextResponse.json({
      ok: parsed.errors.length === 0,
      dryRun: false,
      result,
      batch,
      diagnostics: parsed.diagnostics,
      errors: parsed.errors,
    }, { status: parsed.errors.length ? 207 : 200 })
  } catch (error) {
    if (error instanceof MarketStorageUnavailableError) {
      return NextResponse.json({ ok: false, error: 'Market storage unavailable' }, { status: 503 })
    }
    console.error('market_observation_ingestion_failed', error)
    return NextResponse.json({ ok: false, error: 'Market ingestion failed' }, { status: 500 })
  }
}
