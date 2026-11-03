import type { Vehicle } from './types'

export function getAlternativeReasons(base: Vehicle, alternative: Vehicle): string[] {
  const reasons: string[] = []
  const priceDiff = alternative.pricing.amount - base.pricing.amount

  if (Math.abs(priceDiff) <= 3000) reasons.push('Похожий бюджет')
  if (priceDiff < -3000) reasons.push('Ниже цена покупки')
  if (base.specification.drivetrain === 'all' && alternative.specification.drivetrain === 'all') reasons.push('Похожий полный привод')
  if (base.specification.fuelType !== alternative.specification.fuelType) {
    reasons.push(`${fuelShortLabel(alternative)} альтернатива`)
  }
  if (base.specification.bodyType === alternative.specification.bodyType) reasons.push('Похожий тип кузова')
  if (alternative.identity.year > base.identity.year) reasons.push('Более свежий год')

  return reasons.slice(0, 3)
}

function fuelShortLabel(vehicle: Vehicle) {
  if (vehicle.specification.fuelType === 'diesel') return 'Дизельная'
  if (vehicle.specification.fuelType === 'hybrid') return 'Гибридная'
  return 'Бензиновая'
}
