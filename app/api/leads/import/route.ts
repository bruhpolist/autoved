import { NextResponse } from 'next/server'
import { submitImportLead } from '@/lib/server/leads/importLead'
import { validateImportLeadRequest } from '@/lib/server/leads/validateImportLead'
import { readJsonBody } from '@/lib/server/security/body'
import { checkRateLimit } from '@/lib/server/security/rate-limit'
import {payloadHash,normalizeIdempotencyKey} from '@/lib/server/security/idempotency'

const MAX_BODY_BYTES = 64_000
const IMPORT_LEAD_RATE_LIMIT_MAX = process.env.NODE_ENV === 'development' ? 60 : 6

export async function POST(request: Request) {
  if (!isLocalE2ELeadDelivery()) {
    const rateLimit = checkRateLimit(request, { name: 'import_lead_submission', windowMs: 10 * 60 * 1000, max: IMPORT_LEAD_RATE_LIMIT_MAX })
    if (!rateLimit.ok) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
      )
    }
  }

  const bodyResult = await readJsonBody(request, MAX_BODY_BYTES)
  if (!bodyResult.ok) {
    return NextResponse.json({ ok: false, error: bodyResult.error }, { status: bodyResult.status })
  }

  const body = bodyResult.value
  const validation = validateImportLeadRequest(body)
  if (!validation.ok) {
    return NextResponse.json({ ok: false, error: validation.error }, { status: validation.status })
  }

  const key=normalizeIdempotencyKey(request.headers.get('idempotency-key'))
  if(key===null) return NextResponse.json({ok:false,error:'Invalid idempotency key'},{status:400})
  const result = await submitImportLead(validation.value,key,payloadHash(body))
  if(result.error==='idempotency_conflict')return NextResponse.json({ok:false,error:'Idempotency key conflict'},{status:409})
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: 'Lead delivery failed' }, { status: 503 })
  }

  return NextResponse.json({ ok: true, provider: result.provider, messageId: result.messageId })
}

function isLocalE2ELeadDelivery() {
  return process.env.E2E_LEAD_DELIVERY === 'success' && process.env.NODE_ENV !== 'production'
}
