import type { BodyType, DrivetrainType, FuelType, TransmissionType, Vehicle } from './types'

export function formatVehiclePrice(vehicle: Vehicle) {
  if(!Number.isFinite(vehicle.pricing.amount)||vehicle.pricing.amount<=0) return 'Цена уточняется'
  const prefix = vehicle.pricing.currency === 'USD' ? '$' : ''
  return `${prefix}${vehicle.pricing.amount.toLocaleString('ru-RU')}`
}

export function formatMileage(mileage?: number) {
  return typeof mileage === 'number' ? `${mileage.toLocaleString('ru-RU')} км` : 'Пробег уточняется'
}

export function formatFuelType(fuelType?: FuelType) {
  const labels: Record<FuelType, string> = {
    gasoline: 'Бензин',
    diesel: 'Дизель',
    hybrid: 'Гибрид',
  }
  return fuelType ? labels[fuelType] : 'Топливо уточняется'
}

export function formatTransmission(type?: TransmissionType, label?: string) {
  if (label) return label
  if (!type) return 'КПП уточняется'
  const labels: Record<TransmissionType, string> = {
    automatic: 'Автомат',
    manual: 'Механика',
    robot: 'Робот',
    cvt: 'Вариатор',
  }
  return labels[type]
}

export function formatDrivetrain(type?: DrivetrainType) {
  if (!type) return 'Привод уточняется'
  const labels: Record<DrivetrainType, string> = {
    front: 'Передний привод',
    rear: 'Задний привод',
    all: 'Полный привод',
  }
  return labels[type]
}

export function formatBodyType(type?: BodyType, label?: string) {
  if (label) return label
  if (!type) return 'Автомобиль'
  const labels: Record<BodyType, string> = {
    crossover: 'Кроссовер',
    sedan: 'Седан',
    wagon: 'Универсал',
    hatchback: 'Хэтчбек',
  }
  return labels[type]
}

export function formatEngine(vehicle: Vehicle) {
  return vehicle.specification.engine
}

export function formatVehicleTitle(vehicle: Vehicle) {
  const { make, model } = vehicle.identity
  return `${make} ${model}`
}

export function formatVehicleSubtitle(vehicle: Vehicle) {
  return `${formatVehicleYear(vehicle.identity.year)} · ${formatMileage(vehicle.specification.mileage)} · ${vehicle.specification.engine}`
}

export function formatVehicleYear(year: number) { return year >= 1900 ? String(year) : "Год уточняется" }
