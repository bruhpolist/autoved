import type { OfferAcquisitionPath, OfferMarketContext, OfferReadinessResult, OfferRequestContext, OfferRequirement } from './types'
import { isOfferPolicyConfigured } from './policy'

export function evaluateOfferReadiness(context: OfferRequestContext): OfferReadinessResult {
  const customerRequirements = customerRequirementsFor(context)
  const specialistRequirements = specialistRequirementsFor(context)
  const marketEvidenceStatus = marketStatus(context.marketValuation)
  const policyConfigured = isOfferPolicyConfigured(context.policy)
  const acquisitionPath = acquisitionPathFor(context.sellerIntent.type)
  const vehicleIdentificationComplete = Boolean(context.vehicle.makeName && context.vehicle.modelName && context.vehicle.vehicleYear)
  const conditionInformationComplete = Boolean(context.condition.mileageKm !== undefined && context.condition.mechanicalCondition && context.condition.bodyCondition)
  const automaticCalculationPermitted = false
  const reasons = [
    ...customerRequirements.map((requirement) => requirement.reason),
    ...specialistRequirements.map((requirement) => requirement.reason),
    marketEvidenceStatus !== 'available' ? 'Рыночных данных недостаточно для автоматического денежного предложения.' : undefined,
    !policyConfigured ? 'Коммерческая политика AutoVed для автоматического предложения не настроена.' : undefined,
  ].filter(Boolean) as string[]

  return {
    status: statusFor({
      customerRequirements,
      specialistRequirements,
      marketEvidenceStatus,
      policyConfigured,
      automaticCalculationPermitted,
    }),
    acquisitionPath,
    vehicleIdentificationComplete,
    conditionInformationComplete,
    marketEvidenceStatus,
    commercialPolicyStatus: policyConfigured ? 'configured' : 'unavailable',
    automaticCalculationPermitted,
    customerRequirements,
    specialistRequirements,
    reasons,
    customerNextStep: customerRequirements.length
      ? 'Уточните недостающие данные, и специалист AutoVed сможет подготовить оценку.'
      : 'Оценим автомобиль и подготовим индивидуальное предложение после проверки состояния и документов.',
  }
}

function customerRequirementsFor(context: OfferRequestContext): OfferRequirement[] {
  const requirements: OfferRequirement[] = []
  if (!context.vehicle.makeName) requirements.push(customer('vehicle_make', 'Марка', 'Не указана марка автомобиля.'))
  if (!context.vehicle.modelName) requirements.push(customer('vehicle_model', 'Модель', 'Не указана модель автомобиля.'))
  if (!context.vehicle.vehicleYear) requirements.push(customer('vehicle_year', 'Год выпуска', 'Не указан год выпуска.'))
  if (context.condition.mileageKm === undefined) requirements.push(customer('mileage', 'Пробег', 'Не указан пробег.'))
  if (!context.condition.mechanicalCondition) requirements.push(customer('mechanical_condition', 'Техническое состояние', 'Не описано техническое состояние.'))
  if (!context.condition.bodyCondition) requirements.push(customer('body_condition', 'Состояние кузова', 'Не описано состояние кузова.'))
  if (!context.sellerIntent.type) requirements.push(customer('seller_intent', 'Цель обращения', 'Не выбрана цель обращения.'))
  return requirements
}

function specialistRequirementsFor(context: OfferRequestContext): OfferRequirement[] {
  const requirements: OfferRequirement[] = [
    specialist('inspection', 'Осмотр автомобиля', 'Нужна проверка фактического состояния автомобиля.'),
    specialist('history_verification', 'Проверка истории', 'Нужна проверка истории, комплектации и документов.'),
    specialist('commercial_policy', 'Коммерческое решение', 'Нужно подтвердить условия возможного выкупа или trade-in.'),
  ]
  if (!context.vehicle.engineVariantId && !context.vehicle.manualVehicleConfiguration) {
    requirements.push(specialist('engine_identification', 'Идентификация двигателя', 'Двигатель не выбран, комплектацию нужно уточнить.'))
  }
  if (context.condition.mechanicalCondition === 'needs_repair' || context.condition.mechanicalCondition === 'not_running') {
    requirements.push(specialist('repair_estimate', 'Оценка ремонта', 'Заявленное техническое состояние требует оценки ремонта.'))
  }
  if (context.condition.bodyCondition === 'damaged_or_needs_repair') {
    requirements.push(specialist('body_repair_estimate', 'Оценка кузова', 'Повреждения кузова требуют осмотра.'))
  }
  if (context.condition.seriousAccidentHistory === 'yes' || context.condition.seriousAccidentHistory === 'unknown') {
    requirements.push(specialist('accident_history', 'Проверка ДТП', 'Историю серьёзных ДТП нужно проверить.'))
  }
  if (context.condition.documentsStatus === 'has_nuances' || context.condition.documentsStatus === 'needs_clarification') {
    requirements.push(specialist('document_review', 'Проверка документов', 'Статус документов требует проверки специалистом.'))
  }
  return requirements
}

function statusFor(input: {
  customerRequirements: OfferRequirement[]
  specialistRequirements: OfferRequirement[]
  marketEvidenceStatus: OfferReadinessResult['marketEvidenceStatus']
  policyConfigured: boolean
  automaticCalculationPermitted: boolean
}): OfferReadinessResult['status'] {
  if (input.customerRequirements.length) return 'needs_customer_information'
  if (!input.policyConfigured) return 'commercial_policy_unavailable'
  if (input.marketEvidenceStatus !== 'available') return 'market_evidence_insufficient'
  if (input.specialistRequirements.length) return 'specialist_verification_needed'
  if (input.automaticCalculationPermitted) return 'eligible_for_automated_preliminary_calculation'
  return 'ready_for_specialist_review'
}

function marketStatus(valuation?: OfferMarketContext): OfferReadinessResult['marketEvidenceStatus'] {
  if (!valuation) return 'missing'
  return valuation.status === 'available' ? 'available' : 'insufficient'
}

function acquisitionPathFor(type?: string): OfferAcquisitionPath {
  if (type === 'sell') return 'direct_buyout'
  if (type === 'trade_in') return 'trade_in'
  return 'undetermined'
}

function customer(code: string, label: string, reason: string): OfferRequirement {
  return { code, label, reason, owner: 'customer' }
}

function specialist(code: string, label: string, reason: string): OfferRequirement {
  return { code, label, reason, owner: 'specialist' }
}
