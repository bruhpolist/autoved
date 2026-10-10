import type { OfferReadinessResult } from './types'

export function customerOfferReadinessLabel(readiness?: OfferReadinessResult) {
  if (!readiness) return undefined
  if (readiness.customerRequirements.length) return 'Нужно уточнить данные'
  return 'Готово к проверке специалистом'
}

export function specialistOfferReadinessLines(readiness?: OfferReadinessResult) {
  if (!readiness) return []
  return [
    `Готовность предложения: ${formatOfferReadinessStatus(readiness.status)}`,
    `Сценарий: ${formatAcquisitionPath(readiness.acquisitionPath)}`,
    `Рыночные данные: ${formatMarketEvidence(readiness.marketEvidenceStatus)}`,
    `Автоматический расчёт: ${readiness.automaticCalculationPermitted ? 'разрешён' : 'не выполняется'}`,
    readiness.customerRequirements.length ? `Уточнить у клиента: ${readiness.customerRequirements.map((item) => item.label).join(', ')}` : undefined,
    readiness.specialistRequirements.length ? `Проверить специалисту: ${readiness.specialistRequirements.map((item) => item.label).join(', ')}` : undefined,
  ].filter(Boolean) as string[]
}

export function formatOfferReadinessStatus(status: OfferReadinessResult['status']) {
  if (status === 'needs_customer_information') return 'нужны данные клиента'
  if (status === 'specialist_verification_needed') return 'нужна проверка специалиста'
  if (status === 'market_evidence_insufficient') return 'рыночных данных недостаточно'
  if (status === 'commercial_policy_unavailable') return 'коммерческая политика не настроена'
  if (status === 'eligible_for_automated_preliminary_calculation') return 'можно считать автоматически'
  return 'готово к проверке специалистом'
}

export function formatAcquisitionPath(path: OfferReadinessResult['acquisitionPath']) {
  if (path === 'direct_buyout') return 'прямая продажа'
  if (path === 'trade_in') return 'trade-in'
  if (path === 'commission_sale') return 'комиссионная продажа'
  return 'не определён'
}

function formatMarketEvidence(status: OfferReadinessResult['marketEvidenceStatus']) {
  if (status === 'available') return 'есть ориентир рынка'
  if (status === 'insufficient') return 'недостаточно для ориентира'
  return 'не запрашивались'
}
