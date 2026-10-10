import type {
  BodyType,
  DrivetrainType,
  FuelType,
  TransmissionType,
} from '@/lib/domain/vehicles/types'
import type {
  SelectionAnnualMileage,
  SelectionEnvironment,
  SelectionPriority,
  SelectionProfile,
  SelectionUsage,
} from './types'

export const budgetOptions = [
  { label: 'До $20 000', max: 20000, target: 18000 },
  { label: 'До $25 000', max: 25000, target: 22500 },
  { label: 'До $30 000', max: 30000, target: 27000 },
  { label: 'До $40 000', max: 40000, target: 35000 },
  { label: 'Свыше $40 000', max: 60000, target: 45000 },
] as const

export const usageOptions: Array<{ value: SelectionUsage; label: string; description: string }> = [
  { value: 'solo', label: 'Один', description: 'Ежедневные поездки без постоянной нагрузки.' },
  { value: 'couple', label: 'Пара', description: 'Комфорт и запас места на каждый день.' },
  { value: 'family', label: 'Семья', description: 'Салон, багаж и универсальность важнее всего.' },
  { value: 'frequentTrips', label: 'Частые поездки', description: 'Трасса, багаж и предсказуемые расходы.' },
]

export const mileageOptions: Array<{ value: SelectionAnnualMileage; label: string }> = [
  { value: 'under10k', label: 'До 10 000 км' },
  { value: '10to25k', label: '10–25 000 км' },
  { value: 'over30k', label: '30 000+ км' },
]

export const environmentOptions: Array<{ value: SelectionEnvironment; label: string }> = [
  { value: 'city', label: 'Город' },
  { value: 'mixed', label: 'Смешанно' },
  { value: 'highway', label: 'Трасса' },
]

export const priorityOptions: Array<{ value: SelectionPriority; label: string }> = [
  { value: 'comfort', label: 'Комфорт' },
  { value: 'economy', label: 'Экономичность' },
  { value: 'practicality', label: 'Практичность' },
  { value: 'dynamics', label: 'Динамика' },
]

export const bodyTypeOptions: Array<{ value: BodyType; label: string }> = [
  { value: 'crossover', label: 'Кроссовер' },
  { value: 'sedan', label: 'Седан' },
  { value: 'wagon', label: 'Универсал' },
  { value: 'hatchback', label: 'Хэтчбек' },
]

export const drivetrainOptions: Array<{ value: DrivetrainType; label: string }> = [
  { value: 'all', label: 'Полный' },
  { value: 'front', label: 'Передний' },
  { value: 'rear', label: 'Задний' },
]

export const transmissionOptions: Array<{ value: TransmissionType; label: string }> = [
  { value: 'automatic', label: 'Автомат' },
  { value: 'robot', label: 'Робот' },
  { value: 'cvt', label: 'Вариатор' },
  { value: 'manual', label: 'Механика' },
]

export const fuelTypeOptions: Array<{ value: FuelType; label: string }> = [
  { value: 'gasoline', label: 'Бензин' },
  { value: 'diesel', label: 'Дизель' },
  { value: 'hybrid', label: 'Гибрид' },
]

export const minimumYearOptions = [
  { value: 2019, label: '2019+' },
  { value: 2020, label: '2020+' },
  { value: 2021, label: '2021+' },
  { value: 2022, label: '2022+' },
] as const

export const maximumMileageOptions = [
  { value: 50000, label: 'до 50 000 км' },
  { value: 80000, label: 'до 80 000 км' },
  { value: 100000, label: 'до 100 000 км' },
  { value: 150000, label: 'до 150 000 км' },
] as const

export function getAnnualKm(value: SelectionAnnualMileage) {
  if (value === 'under10k') return 10000
  if (value === 'over30k') return 30000
  return 20000
}

export function getCityPercent(value: SelectionEnvironment) {
  if (value === 'city') return 80
  if (value === 'highway') return 25
  return 60
}

export function formatProfileSummary(profile: SelectionProfile): string[] {
  const budget = `до $${profile.budget.max.toLocaleString('ru-RU')}`
  const usage = usageOptions.find((option) => option.value === profile.usage)?.label
  const mileage = mileageOptions.find((option) => option.value === profile.annualMileage)?.label
  const environment = environmentOptions.find((option) => option.value === profile.environment)?.label
  const priorities = profile.priorities
    .map((priority) => priorityOptions.find((option) => option.value === priority)?.label)
    .filter(Boolean)
    .join(' + ')

  return [budget, usage, mileage, environment, priorities].filter(Boolean) as string[]
}
