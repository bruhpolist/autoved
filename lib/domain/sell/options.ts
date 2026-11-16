import type {
  SellerAccidentHistory,
  SellerBodyCondition,
  SellerDocumentsStatus,
  SellerIntentType,
  SellerMechanicalCondition,
} from './types'

export const mechanicalConditionOptions: Array<{ value: SellerMechanicalCondition; label: string; description: string }> = [
  { value: 'running_no_known_issues', label: 'На ходу, без известных проблем', description: 'Автомобиль используется, явных неисправностей нет' },
  { value: 'minor_issues', label: 'Есть мелкие неисправности', description: 'Нужны небольшие вложения или диагностика' },
  { value: 'needs_repair', label: 'Требуется ремонт', description: 'Есть проблема, влияющая на эксплуатацию' },
  { value: 'not_running', label: 'Не на ходу', description: 'Автомобиль сейчас нельзя нормально использовать' },
]

export const bodyConditionOptions: Array<{ value: SellerBodyCondition; label: string; description: string }> = [
  { value: 'no_visible_damage', label: 'Без заметных повреждений', description: 'Кузов визуально в порядке' },
  { value: 'minor_defects', label: 'Есть небольшие дефекты', description: 'Царапины, сколы или локальная косметика' },
  { value: 'damaged_or_needs_repair', label: 'Есть повреждения / требуется ремонт', description: 'Нужны кузовные работы' },
]

export const accidentHistoryOptions: Array<{ value: SellerAccidentHistory; label: string }> = [
  { value: 'no', label: 'Нет' },
  { value: 'yes', label: 'Да' },
  { value: 'unknown', label: 'Не знаю' },
]

export const documentsStatusOptions: Array<{ value: SellerDocumentsStatus; label: string }> = [
  { value: 'ok', label: 'В порядке' },
  { value: 'has_nuances', label: 'Есть нюансы' },
  { value: 'needs_clarification', label: 'Нужно уточнить' },
]

export const sellerIntentOptions: Array<{ value: SellerIntentType; label: string; description: string }> = [
  { value: 'sell', label: 'Продать автомобиль', description: 'Рассмотреть выкуп AutoVed' },
  { value: 'trade_in', label: 'Обменять на другой автомобиль', description: 'Использовать автомобиль в сторону новой покупки' },
]

export function formatMechanicalCondition(value?: string) {
  return mechanicalConditionOptions.find((option) => option.value === value)?.label
}

export function formatBodyCondition(value?: string) {
  return bodyConditionOptions.find((option) => option.value === value)?.label
}

export function formatAccidentHistory(value?: string) {
  return accidentHistoryOptions.find((option) => option.value === value)?.label
}

export function formatDocumentsStatus(value?: string) {
  return documentsStatusOptions.find((option) => option.value === value)?.label
}

export function formatSellerIntent(value?: string) {
  return sellerIntentOptions.find((option) => option.value === value)?.label
}

