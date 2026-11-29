import { NextResponse } from 'next/server'
import { evaluateVehicleMarketForRequest } from '@/lib/server/market/valuation-orchestrator'
import { toCustomerSafeMarketValuation, validateVehicleMarketQuery } from '@/lib/server/market/validation'
import { readJsonBody } from '@/lib/server/security/body'
import { checkRateLimit } from '@/lib/server/security/rate-limit'

const MAX_BODY_BYTES = 8_192

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(request, { name: 'market_valuation', windowMs: 60 * 1000, max: 30 })
  if (!rateLimit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const bodyResult = await readJsonBody(request, MAX_BODY_BYTES)
  if (!bodyResult.ok) {
    return NextResponse.json({ ok: false, error: bodyResult.error }, { status: bodyResult.status })
  }

  const body = bodyResult.value
  const validation = validateVehicleMarketQuery(body)
  if (!validation.ok) {
    return NextResponse.json({ ok: false, error: validation.error }, { status: validation.status })
  }

  try {
    const { valuation } = await evaluateVehicleMarketForRequest(validation.value)
    return NextResponse.json({ ok: true, valuation: toCustomerSafeMarketValuation(valuation) })
  } catch (error) {
    console.error('market_valuation_failed', error)
    return NextResponse.json({ ok: false, error: 'Market valuation unavailable' }, { status: 503 })
  }
}
