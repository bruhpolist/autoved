import type { LeadSnapshot } from './types'
import {
  formatAccidentHistory,
  formatBodyCondition,
  formatDocumentsStatus,
  formatMechanicalCondition,
  formatSellerIntent,
} from '../sell/options'
import { formatMileageKm, formatSellerVehicleTitle } from '../sell/formatters'
import { customerOfferReadinessLabel } from '../offers/summary'

export interface LeadSummaryRow {
  label: string
  value: string
  emphasis?: boolean
}

export interface LeadSummaryViewModel {
  eyebrow: string
  title: string
  subtitle?: string
  rows: LeadSummaryRow[]
}

export function buildLeadSummary(snapshot: LeadSnapshot): LeadSummaryViewModel {
  if (snapshot.source === 'import_calculator') return buildImportLeadSummary(snapshot)
  if (snapshot.source === 'vehicle_detail') return buildVehicleLeadSummary(snapshot)
  if (snapshot.source === 'vehicle_selection') return buildSelectionLeadSummary(snapshot)
  if (snapshot.source === 'vehicle_compare') return buildCompareLeadSummary(snapshot)
  if (snapshot.source === 'sell_vehicle') return buildSellLeadSummary(snapshot)
  return compactSummary({
    eyebrow: 'Запрос',
    title: snapshot.topic,
    rows: [],
  })
}

function buildImportLeadSummary(snapshot: Extract<LeadSnapshot, { source: 'import_calculator' }>): LeadSummaryViewModel {
  const rows: LeadSummaryRow[] = [
    snapshot.money.totalBudgetUsd !== undefined
      ? { label: 'Бюджет под ключ', value: money(snapshot.money.totalBudgetUsd), emphasis: true }
      : undefined,
    snapshot.money.vehiclePriceUsd !== undefined
      ? { label: 'Стоимость автомобиля', value: money(snapshot.money.vehiclePriceUsd), emphasis: true }
      : undefined,
    { label: 'Рынок', value: formatMarket(snapshot.sourceMarket) },
    calculationRow(snapshot),
    ...customerVisibleUnresolvedRows(snapshot.calculation.unresolvedItems),
  ].filter(isSummaryRow)

  return compactSummary({
    eyebrow: 'Ваш расчёт',
    title: snapshot.title,
    subtitle: snapshot.engineLabel || formatImportPreferenceSubtitle(snapshot),
    rows,
  })
}

function buildVehicleLeadSummary(snapshot: Extract<LeadSnapshot, { source: 'vehicle_detail' }>): LeadSummaryViewModel {
  const vehicle = snapshot.vehicle
  return compactSummary({
    eyebrow: 'Ваш автомобиль',
    title: `${vehicle.title} · ${vehicle.year}`,
    subtitle: vehicle.engine,
    rows: [
      { label: 'Цена', value: money(vehicle.price), emphasis: true },
      vehicle.mileage ? { label: 'Пробег', value: `${vehicle.mileage.toLocaleString('ru-RU')} км` } : undefined,
      vehicle.availability ? { label: 'Статус', value: vehicle.availability } : undefined,
    ].filter(isSummaryRow),
  })
}

function buildSelectionLeadSummary(snapshot: Extract<LeadSnapshot, { source: 'vehicle_selection' }>): LeadSummaryViewModel {
  return compactSummary({
    eyebrow: 'Ваш подбор',
    title: 'Подбор автомобиля',
    rows: [
      { label: 'Бюджет', value: `до ${money(snapshot.profile.budgetMax)}`, emphasis: true },
      { label: 'Сценарий', value: [snapshot.profile.usage, snapshot.profile.environment].filter(Boolean).join(' · ') },
      snapshot.profile.requirements.length ? { label: 'Требования', value: snapshot.profile.requirements.slice(0, 2).join(', ') } : undefined,
      snapshot.recommendations.length ? { label: 'Рассматриваем', value: snapshot.recommendations.map((item) => item.title).slice(0, 3).join(', ') } : undefined,
    ].filter(isSummaryRow),
  })
}

function buildCompareLeadSummary(snapshot: Extract<LeadSnapshot, { source: 'vehicle_compare' }>): LeadSummaryViewModel {
  return compactSummary({
    eyebrow: 'Ваше сравнение',
    title: 'Помочь выбрать между авто',
    rows: [
      { label: 'Сценарий', value: [snapshot.scenario.usage, snapshot.scenario.environment].filter(Boolean).join(' · ') },
      { label: 'Автомобили', value: snapshot.vehicles.map((item) => item.title).join(', ') },
    ],
  })
}

function buildSellLeadSummary(snapshot: Extract<LeadSnapshot, { source: 'sell_vehicle' }>): LeadSummaryViewModel {
  const vehicle = snapshot.vehicle
  const condition = snapshot.condition
  return compactSummary({
    eyebrow: 'Ваш автомобиль',
    title: formatSellerVehicleTitle(vehicle.makeName, vehicle.modelName, vehicle.vehicleYear),
    subtitle: vehicle.engineLabel,
    rows: [
      condition.mileageKm ? { label: 'Пробег', value: formatMileageKm(condition.mileageKm) ?? '' } : undefined,
      condition.mechanicalCondition ? { label: 'Технически', value: formatMechanicalCondition(condition.mechanicalCondition) ?? '' } : undefined,
      condition.bodyCondition ? { label: 'Кузов', value: formatBodyCondition(condition.bodyCondition) ?? '' } : undefined,
      condition.seriousAccidentHistory ? { label: 'Серьёзные ДТП', value: formatAccidentHistory(condition.seriousAccidentHistory) ?? '' } : undefined,
      condition.documentsStatus ? { label: 'Документы', value: formatDocumentsStatus(condition.documentsStatus) ?? '' } : undefined,
      { label: 'Цель', value: formatSellerIntent(snapshot.sellerIntent.type) ?? '' },
      snapshot.sellerIntent.desiredVehicleText ? { label: 'Рассматривает', value: snapshot.sellerIntent.desiredVehicleText } : undefined,
      { label: 'Предварительно', value: snapshot.valuation.status === 'ready_for_review' ? 'Данных достаточно для оценки' : 'Нужно уточнить данные' },
      customerOfferReadinessLabel(snapshot.valuation.offerReadiness)
        ? { label: 'Предложение AutoVed', value: customerOfferReadinessLabel(snapshot.valuation.offerReadiness) ?? '' }
        : undefined,
      snapshot.valuation.market?.status === 'available'
        ? { label: 'Ориентир рынка', value: `${money(snapshot.valuation.market.range.low)}–${money(snapshot.valuation.market.range.high)}` }
        : undefined,
    ].filter(isSummaryRow),
  })
}

function calculationRow(snapshot: Extract<LeadSnapshot, { source: 'import_calculator' }>): LeadSummaryRow | undefined {
  const calc = snapshot.calculation
  if (calc.headlineRange) return { label: calc.headlineLabel, value: `${money(calc.headlineRange.min)}–${money(calc.headlineRange.max)}`, emphasis: true }
  if (typeof calc.headlineAmount === 'number') return { label: calc.headlineLabel, value: money(calc.headlineAmount), emphasis: true }
  return undefined
}

function customerVisibleUnresolvedRows(items: string[]): LeadSummaryRow[] {
  const rows: LeadSummaryRow[] = []
  const set = new Set(items)
  if (set.has('Таможенный статус автомобиля') || set.has('Возрастная категория по документам') || set.has('Классификация автомобиля')) {
    rows.push({ label: 'Таможенные платежи', value: 'уточняются' })
  }
  if (set.has('Объём двигателя')) {
    rows.push({ label: 'Объём двигателя', value: 'нужно уточнить' })
  }
  if (set.has('Рынок поиска')) {
    rows.push({ label: 'Рынок поиска', value: 'нужно выбрать' })
  }
  return rows
}

function formatImportPreferenceSubtitle(snapshot: Extract<LeadSnapshot, { source: 'import_calculator' }>) {
  if (snapshot.vehicle) {
    return [
      snapshot.vehicle.engineCapacityCc ? `${(snapshot.vehicle.engineCapacityCc / 1000).toFixed(1).replace('.', ',')} л` : undefined,
      formatFuel(snapshot.vehicle.engineType ?? snapshot.vehicle.fuelType),
      snapshot.vehicle.powerHp ? `${snapshot.vehicle.powerHp} л.с.` : undefined,
      formatDrivetrain(snapshot.vehicle.drivetrainPreference ?? snapshot.vehicle.drivetrain),
      formatTransmission(snapshot.vehicle.transmission),
    ].filter(Boolean).join(' · ')
  }
  if (snapshot.discovery) {
    return [
      formatBodyType(snapshot.discovery.bodyType),
      snapshot.discovery.yearFrom ? `от ${snapshot.discovery.yearFrom} года` : undefined,
      formatFuel(snapshot.discovery.engineType ?? snapshot.discovery.fuelType),
      snapshot.discovery.engineCapacityCc ? `${(snapshot.discovery.engineCapacityCc / 1000).toFixed(1).replace('.', ',')} л` : undefined,
      formatDrivetrain(snapshot.discovery.drivetrainPreference ?? snapshot.discovery.drivetrain),
    ].filter(Boolean).join(' · ')
  }
  return undefined
}

function formatMarket(market: Extract<LeadSnapshot, { source: 'import_calculator' }>['sourceMarket']) {
  if (market === 'europe') return 'Европа'
  if (market === 'russia') return 'Россия'
  return 'Не выбран'
}

function formatFuel(value?: string) {
  if (!value || value === 'any') return undefined
  const normalized = value.toLowerCase()
  if (normalized.includes('gasoline')) return 'Бензин'
  if (normalized.includes('diesel')) return 'Дизель'
  if (normalized.includes('hybrid')) return 'Гибрид'
  if (normalized.includes('electric')) return 'Электро'
  if (value === 'gasoline') return 'Бензин'
  if (value === 'diesel') return 'Дизель'
  if (value === 'hybrid') return 'Гибрид'
  if (value === 'electric') return 'Электро'
  return value
}

function formatDrivetrain(value?: string) {
  if (!value) return undefined
  if (value === 'any') return 'Привод без предпочтений'
  if (value === 'all') return 'Полный привод'
  if (value === 'front') return 'Передний привод'
  if (value === 'rear') return 'Задний привод'
  return value
}

function formatTransmission(value?: string) {
  if (!value) return undefined
  const normalized = value.toLowerCase()
  if (normalized.includes('automatic') || normalized.includes('автомат')) return 'Автомат'
  if (normalized.includes('manual') || normalized.includes('механ')) return 'Механика'
  return value
}

function formatBodyType(value?: string) {
  if (!value) return undefined
  if (value === 'crossover') return 'Кроссовер'
  if (value === 'sedan') return 'Седан'
  if (value === 'wagon') return 'Универсал'
  if (value === 'hatchback') return 'Хэтчбек'
  return value
}

function compactSummary(summary: LeadSummaryViewModel): LeadSummaryViewModel {
  return {
    ...summary,
    subtitle: summary.subtitle?.trim() || undefined,
    rows: summary.rows.filter((row) => row.label.trim() && row.value.trim()),
  }
}

function isSummaryRow(row: LeadSummaryRow | undefined): row is LeadSummaryRow {
  return Boolean(row && row.label.trim() && row.value.trim())
}

function money(value: number) {
  return `$${Math.round(value).toLocaleString('ru-RU')}`
}
