import type { SellerConditionInput, SellerIntentInput, SellerVehicleInput } from '../sell/types'
import type { ValuationReadinessResult } from './types'

interface SellerValuationInput {
  vehicle: SellerVehicleInput
  condition: SellerConditionInput
  sellerIntent: SellerIntentInput
}

export function evaluateSellerValuationReadiness(input: SellerValuationInput): ValuationReadinessResult {
  const knownFactors = [
    input.vehicle.makeName && input.vehicle.modelName && input.vehicle.vehicleYear ? 'Автомобиль определён' : undefined,
    input.vehicle.engineLabel || input.vehicle.manualVehicleConfiguration ? 'Двигатель указан или будет уточнён вручную' : undefined,
    input.condition.mileageKm !== undefined ? 'Пробег указан' : undefined,
    input.condition.mechanicalCondition ? 'Техническое состояние описано' : undefined,
    input.condition.bodyCondition ? 'Состояние кузова описано' : undefined,
    input.condition.seriousAccidentHistory ? 'История серьёзных ДТП указана со слов продавца' : undefined,
    input.condition.documentsStatus ? 'Статус документов указан' : undefined,
    input.sellerIntent.type ? 'Цель обращения выбрана' : undefined,
  ].filter(Boolean) as string[]

  const missingFactors = [
    !input.vehicle.makeName ? 'Марка' : undefined,
    !input.vehicle.modelName ? 'Модель' : undefined,
    !input.vehicle.vehicleYear ? 'Год выпуска' : undefined,
    input.condition.mileageKm === undefined ? 'Пробег' : undefined,
    !input.condition.mechanicalCondition ? 'Техническое состояние' : undefined,
    !input.condition.bodyCondition ? 'Состояние кузова' : undefined,
    !input.sellerIntent.type ? 'Цель обращения' : undefined,
  ].filter(Boolean) as string[]

  const ready = missingFactors.length === 0

  return {
    status: ready ? 'ready_for_review' : 'needs_information',
    knownFactors,
    missingFactors,
    explanation: ready
      ? 'Данных достаточно для предварительной оценки специалистом AutoVed.'
      : 'Нужно уточнить несколько параметров, чтобы специалист мог корректно оценить автомобиль.',
  }
}

