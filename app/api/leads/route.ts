import { NextResponse } from 'next/server'
import { validateLeadRequest } from '@/lib/server/leads/validation'
import { submitLead } from '@/lib/server/leads/submit'
import { readJsonBody } from '@/lib/server/security/body'
import { checkRateLimit } from '@/lib/server/security/rate-limit'
import {
  beginIdempotentRequest,
  clearIdempotentRequest,
  completeIdempotentRequest,
  normalizeIdempotencyKey,
  payloadHash,
} from '@/lib/server/security/idempotency'

const MAX_BODY_BYTES = 64_000
const LEAD_RATE_LIMIT_MAX = process.env.NODE_ENV === 'development' ? 60 : 6

export async function POST(request: Request) {
  if (!isLocalE2ELeadDelivery()) {
    const rateLimit = checkRateLimit(request, { name: 'lead_submission', windowMs: 10 * 60 * 1000, max: LEAD_RATE_LIMIT_MAX })
    if (!rateLimit.ok) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
      )
    }
  }

  const idempotencyKey = normalizeIdempotencyKey(request.headers.get('idempotency-key'))
  if (idempotencyKey === null) {
    return NextResponse.json({ ok: false, error: 'Invalid idempotency key' }, { status: 400 })
  }

  const bodyResult = await readJsonBody(request, MAX_BODY_BYTES)
  if (!bodyResult.ok) {
    return NextResponse.json({ ok: false, error: bodyResult.error }, { status: bodyResult.status })
  }

  const body = bodyResult.value
  const hash = payloadHash(body)
  const idempotent = beginIdempotentRequest(idempotencyKey, hash)
  if (idempotent.status === 'conflict') {
    return NextResponse.json({ ok: false, error: 'Idempotency key conflict' }, { status: 409 })
  }
  if (idempotent.status === 'processing') {
    return NextResponse.json({ ok: false, error: 'Request already processing' }, { status: 409 })
  }
  if (idempotent.status === 'replay') {
    return NextResponse.json(idempotent.response.body, { status: idempotent.response.status })
  }

  const validation = validateLeadRequest(body)
  if (!validation.ok) {
    clearIdempotentRequest(idempotencyKey)
    return NextResponse.json({ ok: false, error: validation.error }, { status: validation.status })
  }

  const result = await submitLead(validation.value, idempotencyKey, hash)
  if (!result.ok) {
    clearIdempotentRequest(idempotencyKey)
    if (result.providerResult.errorCode === 'idempotency_conflict') return NextResponse.json({ok:false,error:'Idempotency key conflict'},{status:409})
    return NextResponse.json({ ok: false, leadId: result.leadId, error: 'Lead delivery failed' }, { status: 503 })
  }

  const response = { ok: true, leadId: result.leadId }
  completeIdempotentRequest(idempotencyKey, hash, { status: 200, body: response })
  return NextResponse.json(response)
}

function isLocalE2ELeadDelivery() {
  return process.env.E2E_LEAD_DELIVERY === 'success' && process.env.NODE_ENV !== 'production'
}
