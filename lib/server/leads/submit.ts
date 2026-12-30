import type { LeadRequest, ServerLead } from '../../domain/leads/types'
import { buildTelegramLeadMessage, TelegramMessageTooLongError } from './formatters/telegram'

export interface LeadDeliveryResult {
  success: boolean
  provider: 'telegram' | 'development'
  externalId?: string
  errorCode?: string
}

export interface SubmitLeadResult {
  ok: boolean
  leadId: string
  providerResult: LeadDeliveryResult
}

export async function submitLead(request: LeadRequest, requestKey?: string, requestHash?:string): Promise<SubmitLeadResult> {
  const lead = normalizeServerLead(request)
  if (process.env.DATABASE_URL) {
    try {
      const { deliverAndPersist } = await import('./persistence')
      return await deliverAndPersist(request, requestKey ?? lead.leadId, lead, deliverTelegram, requestHash)
    } catch {
      console.error('lead_persistence_failed', {leadId:lead.leadId})
      return {ok:false,leadId:lead.leadId,providerResult:{success:false,provider:'telegram',errorCode:'storage_unavailable'}}
    }
  }
  const providerResult = await deliverTelegram(lead)

  console.info('lead_submission', {
    leadId: lead.leadId,
    source: lead.source,
    intent: lead.leadIntent,
    provider: providerResult.provider,
    success: providerResult.success,
    errorCode: providerResult.errorCode,
  })

  return {
    ok: providerResult.success && providerResult.provider === 'development',
    leadId: lead.leadId,
    providerResult,
  }
}

export function normalizeServerLead(request: LeadRequest): ServerLead {
  return {
    ...request,
    leadId: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    source: request.snapshot.source,
    leadIntent: request.snapshot.leadIntent,
  }
}

async function deliverTelegram(lead: ServerLead): Promise<LeadDeliveryResult> {
  const e2eDeliveryEnabled = process.env.E2E_LEAD_DELIVERY === 'success'
  if (e2eDeliveryEnabled && process.env.NODE_ENV !== 'production') {
    return {
      success: true,
      provider: 'development',
      externalId: `e2e-${lead.leadId}`,
    }
  }
  if (e2eDeliveryEnabled && process.env.NODE_ENV === 'production') {
    console.error('lead_delivery_e2e_bypass_forbidden_in_production')
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim()

  if (!token || !chatId) {
    return {
      success: false,
      provider: 'telegram',
      errorCode: 'provider_not_configured',
    }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), telegramTimeoutMs())

  try {
    const message = buildTelegramLeadMessage(lead)
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        chat_id: chatId,
        text: message.text,
        parse_mode: message.parseMode,
        disable_web_page_preview: true,
      }),
    })
    const payload = await response.json().catch(() => undefined) as { ok?: boolean; result?: { message_id?: number } } | undefined
    if (!payload) {
      return { success: false, provider: 'telegram', errorCode: 'invalid_provider_response' }
    }
    if (!response.ok || !payload?.ok) {
      return { success: false, provider: 'telegram', errorCode: telegramErrorCode(response.status) }
    }
    return { success: true, provider: 'telegram', externalId: payload.result?.message_id ? String(payload.result.message_id) : undefined }
  } catch (error) {
    if (error instanceof TelegramMessageTooLongError) {
      return { success: false, provider: 'telegram', errorCode: 'message_too_long' }
    }
    if (error instanceof Error && error.name === 'AbortError') {
      return { success: false, provider: 'telegram', errorCode: 'provider_timeout' }
    }
    return { success: false, provider: 'telegram', errorCode: 'provider_request_failed' }
  } finally {
    clearTimeout(timeout)
  }
}

function telegramErrorCode(status: number) {
  if (status === 429) return 'provider_rate_limited'
  if (status >= 500) return 'provider_unavailable'
  return 'provider_rejected'
}

function telegramTimeoutMs() {
  const raw = process.env.TELEGRAM_REQUEST_TIMEOUT_MS?.trim()
  if (!raw) return 15_000
  const configured = Number(raw)
  if (!Number.isFinite(configured)) return 15_000
  return Math.min(Math.max(configured, 5_000), 30_000)
}
