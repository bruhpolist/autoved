import type { Vehicle } from './types'

export interface VehicleFitAnswers {
  annualMileage: '10k' | '20k' | '30k'
  environment: 'city' | 'mixed' | 'highway'
  usage: 'solo' | 'couple' | 'family' | 'travel'
  priority: 'comfort' | 'economy' | 'practicality' | 'dynamics'
}

export interface VehicleFitResult {
  reasons: string[]
  considerations: string[]
}

export function assessVehicleFit(vehicle: Vehicle, answers: VehicleFitAnswers): VehicleFitResult {
  const reasons: string[] = []
  const considerations: string[] = []
  const spec = vehicle.specification

  if (answers.usage === 'family' || answers.usage === 'travel') {
    if (spec.bodyType === 'crossover' || spec.bodyType === 'wagon') {
      reasons.push('Кузов подходит для семейных задач и поездок с багажом.')
    } else {
      considerations.push('Для семьи стоит отдельно оценить пространство салона и багажника.')
    }
  }

  if (answers.environment === 'highway' || answers.annualMileage === '30k') {
    if (spec.fuelType === 'diesel' || spec.fuelType === 'hybrid') {
      reasons.push('Тип двигателя хорошо сочетается с регулярными дальними поездками.')
    }
    if (spec.bodyType === 'crossover' || spec.bodyType === 'sedan') {
      reasons.push('Формат автомобиля подходит для трассы и смешанной эксплуатации.')
    }
  }

  if (answers.environment === 'city') {
    if (spec.fuelType === 'hybrid') {
      reasons.push('Гибридный двигатель может быть удобен для городского сценария.')
    }
    if (spec.fuelType === 'diesel') {
      considerations.push('Для коротких городских поездок дизель стоит оценить особенно внимательно.')
    }
    if (spec.bodyType === 'crossover') {
      considerations.push('Кроссовер в городе потребует больше места для парковки, чем компактный хэтчбек.')
    }
  }

  if (answers.priority === 'economy') {
    if (spec.fuelType === 'diesel' || spec.fuelType === 'hybrid') {
      reasons.push('Тип двигателя может быть уместен, если важны расходы на топливо.')
    } else {
      considerations.push('Бензиновый двигатель стоит сравнить с дизельными или гибридными альтернативами по расходам.')
    }
  }

  if (answers.priority === 'practicality' && (spec.bodyType === 'crossover' || spec.bodyType === 'wagon')) {
    reasons.push('Кузов ориентирован на практичность: посадка, багаж и универсальность.')
  }

  if (spec.drivetrain === 'all' && (answers.usage === 'travel' || answers.environment === 'mixed')) {
    reasons.push('Полный привод соответствует смешанному сценарию и поездкам за город.')
  }

  if (answers.priority === 'dynamics' && spec.power === undefined) {
    considerations.push('Динамику лучше оценить на тестовом осмотре: мощность для этого автомобиля в данных не указана.')
  }

  if (reasons.length === 0) {
    reasons.push('По базовым параметрам автомобиль можно рассматривать, но лучше сверить сценарий со специалистом.')
  }

  return { reasons: [...new Set(reasons)], considerations: [...new Set(considerations)] }
}
