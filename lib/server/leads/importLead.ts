import type { ImportLeadRequest } from '@/lib/domain/calculators/import-lead'
import { normalizeServerLead, submitLead, type LeadDeliveryResult } from './submit'
import { formatLeadTelegram } from './formatters/telegram'

export interface ImportLeadDeliveryResult {
  ok: boolean
  provider: LeadDeliveryResult['provider']
  messageId?: string
  error?: string
}

export async function submitImportLead(request: ImportLeadRequest, requestKey?: string, requestHash?:string): Promise<ImportLeadDeliveryResult> {
  const result = await submitLead(request, requestKey, requestHash)
  return {
    ok: result.ok,
    provider: result.providerResult.provider,
    messageId: result.providerResult.externalId,
    error: result.providerResult.errorCode,
  }
}

export function formatImportLead(request: ImportLeadRequest) {
  return formatLeadTelegram(normalizeServerLead(request))
}
