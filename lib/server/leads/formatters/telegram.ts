import type { ImportLeadSnapshot } from '../../../domain/calculators/import-lead'
import type {
  CompareLeadSnapshot,
  LeadSnapshot,
  SelectionLeadSnapshot,
  SellLeadSnapshot,
  ServerLead,
  VehicleLeadSnapshot,
} from '../../../domain/leads/types'
import {
  formatAccidentHistory,
  formatBodyCondition,
  formatDocumentsStatus,
  formatMechanicalCondition,
} from '../../../domain/sell/options'
import { formatMileageKm, formatSellerVehicleTitle } from '../../../domain/sell/formatters'

export interface TelegramLeadMessage {
  text: string
  parseMode: 'HTML'
}

export class TelegramMessageTooLongError extends Error {
  constructor(length: number) {
    super(`Telegram lead message is too long: ${length}`)
    this.name = 'TelegramMessageTooLongError'
  }
}

const MAX_TELEGRAM_MESSAGE_LENGTH = 3900
const MAX_COMMENT_LENGTH = 700
const MAX_LIST_ITEMS = 5

export function buildTelegramLeadMessage(lead: ServerLead): TelegramLeadMessage {
  const sections = [
    header(lead),
    contactSection(lead),
    formatSnapshotContext(lead.snapshot),
    commentSection(lead),
    footer(lead),
  ].filter(isPresent)

  const text = sections.join('\n\n')
  if (text.length > MAX_TELEGRAM_MESSAGE_LENGTH) throw new TelegramMessageTooLongError(text.length)
  return { text, parseMode: 'HTML' }
}

export function formatLeadTelegram(lead: ServerLead) {
  return buildTelegramLeadMessage(lead).text
}

export function htmlEscape(value: string | number) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function telegramField(label: string, value?: string | number | null) {
  if (value === undefined || value === null || value === '') return undefined
  return `• <b>${htmlEscape(label)}:</b> ${htmlEscape(value)}`
}

function header(lead: ServerLead) {
  return `<b>${htmlEscape(messageTitle(lead.snapshot))}</b>\nЗаявка № <code>${htmlEscape(shortLeadId(lead.leadId))}</code>`
}

function contactSection(lead: ServerLead) {
  return section('👤 Контакты клиента', [
    telegramField('Имя', lead.contact.name),
    telegramField('Телефон', lead.contact.phone),
    telegramField('Telegram', lead.contact.telegram),
  ])
}

function formatSnapshotContext(snapshot: LeadSnapshot) {
  if (snapshot.source === 'import_calculator') return formatImport(snapshot)
  if (snapshot.source === 'vehicle_detail') return formatVehicle(snapshot)
  if (snapshot.source === 'vehicle_selection') return formatSelection(snapshot)
  if (snapshot.source === 'vehicle_compare') return formatCompare(snapshot)
  if (snapshot.source === 'sell_vehicle') return formatSell(snapshot)
  return section('💬 Тема обращения', [telegramField('Тема', snapshot.topic)])
}

function formatVehicle(snapshot: VehicleLeadSnapshot) {
  const vehicle = snapshot.vehicle
  return section('🚘 Автомобиль', [
    telegramField('Модель', vehicle.title),
    telegramField('Год', vehicle.year),
    telegramField('Цена', money(vehicle.price, vehicle.currency)),
    telegramField('Пробег', vehicle.mileage ? `${vehicle.mileage.toLocaleString('ru-RU')} км` : undefined),
    telegramField('Двигатель', vehicle.engine),
    telegramField('Коробка', normalizeTransmission(vehicle.transmission)),
    telegramField('Привод', normalizeDrivetrain(vehicle.drivetrain)),
    telegramField('Статус', vehicle.availability),
    telegramField('Происхождение', vehicle.sourceCountry),
    trustedVehicleLinkField(vehicle.slug),
  ])
}

function formatImport(snapshot: ImportLeadSnapshot) {
  const desiredVehicle = snapshot.vehicle ? formatKnownImportVehicle(snapshot) : formatDiscoveryImportVehicle(snapshot)

  const budget = section('🌍 Бюджет и рынок', [
    telegramField('Рынок поиска', formatMarket(snapshot.sourceMarket)),
    telegramField('Бюджет под ключ', snapshot.money.totalBudgetUsd ? money(snapshot.money.totalBudgetUsd) : undefined),
    telegramField('Цена автомобиля', snapshot.money.vehiclePriceUsd ? money(snapshot.money.vehiclePriceUsd) : undefined),
  ])

  return [desiredVehicle, budget, formatCalculation(snapshot)].filter(isPresent).join('\n\n')
}

function formatKnownImportVehicle(snapshot: ImportLeadSnapshot) {
  const vehicle = snapshot.vehicle
  if (!vehicle) return undefined
  return section('🚘 Выбранный автомобиль', [
    telegramField('Марка и модель', [vehicle.make, vehicle.model].filter(Boolean).join(' ') || snapshot.title),
    telegramField('Год выпуска', vehicle.year),
    telegramField('Поколение', vehicle.generation),
    telegramField('Тип двигателя', formatEngineType(vehicle.engineType ?? vehicle.fuelType)),
    telegramField('Объём двигателя', formatEngineVolume(vehicle.engineVolumeLiters, vehicle.engineCapacityCc)),
    telegramField('Мощность', vehicle.powerHp ? `${vehicle.powerHp} л.с.` : undefined),
    telegramField('Привод', formatDrivetrainPreference(vehicle.drivetrainPreference ?? vehicle.drivetrain)),
    telegramField('Коробка', normalizeTransmission(vehicle.transmission)),
    telegramField('Версия двигателя', cleanEngineLabel(vehicle.engineLabel)),
  ])
}

function formatDiscoveryImportVehicle(snapshot: ImportLeadSnapshot) {
  const discovery = snapshot.discovery
  if (!discovery) {
    return section('🚘 Желаемый автомобиль', [
      telegramField('Сценарий', formatImportIntent(snapshot.intent)),
      telegramField('Автомобиль', snapshot.title),
    ])
  }
  return section('🚘 Пожелания к автомобилю', [
    telegramField('Сценарий', formatImportIntent(snapshot.intent)),
    telegramField('Кузов', discovery.bodyType),
    telegramField('Год от', discovery.yearFrom),
    telegramField('Тип двигателя', formatEngineType(discovery.engineType ?? discovery.fuelType)),
    telegramField('Объём двигателя', formatEngineVolume(discovery.engineVolumeLiters, discovery.engineCapacityCc)),
    telegramField('Привод', formatDrivetrainPreference(discovery.drivetrainPreference ?? discovery.drivetrain)),
  ])
}

function formatSelection(snapshot: SelectionLeadSnapshot) {
  const budget = section('💵 Бюджет', [
    telegramField('До', money(snapshot.profile.budgetMax, snapshot.profile.currency)),
    telegramField('Целевой бюджет', snapshot.profile.budgetTarget ? money(snapshot.profile.budgetTarget, snapshot.profile.currency) : undefined),
  ])
  const preferences = section('🎯 Пожелания к подбору', [
    telegramField('Использование', snapshot.profile.usage),
    telegramField('Пробег в год', snapshot.profile.annualMileage),
    telegramField('Среда', snapshot.profile.environment),
    telegramField('Приоритеты', snapshot.profile.priorities.length ? limitList(snapshot.profile.priorities).join(', ') : undefined),
    telegramField('Требования', snapshot.profile.requirements.length ? limitList(snapshot.profile.requirements).join('; ') : undefined),
    telegramField('Под заказ', snapshot.profile.openToImport ? 'готов рассматривать' : 'только наличие'),
  ])
  const recommendations = snapshot.recommendations.length
    ? section('🚘 Подходящие варианты', formatVehicleList(snapshot.recommendations))
    : undefined

  return [budget, preferences, recommendations].filter(isPresent).join('\n\n')
}

function formatCompare(snapshot: CompareLeadSnapshot) {
  const question = [
    snapshot.scenario.usage,
    snapshot.scenario.environment,
    snapshot.scenario.annualMileage,
    `приоритет: ${snapshot.scenario.priority}`,
  ].join(' · ')

  return [
    section('⚖️ Сравниваемые автомобили', formatVehicleList(snapshot.vehicles)),
    section('❓ Вопрос клиента', [telegramField('Сценарий', question)]),
  ].filter(isPresent).join('\n\n')
}

function formatSell(snapshot: SellLeadSnapshot) {
  return [
    formatSellVehicle(snapshot),
    formatSellCondition(snapshot),
    formatSellMarketValuation(snapshot),
    formatSpecialistNotes(snapshot),
  ].filter(isPresent).join('\n\n')
}

function formatSellVehicle(snapshot: SellLeadSnapshot) {
  const vehicle = snapshot.vehicle
  const engine = formatEngine(vehicle.engineLabel, vehicle.fuelType, vehicle.engineCapacityCc, vehicle.powerHp)
  const transmission = normalizeTransmission(vehicle.transmission) ?? transmissionFromEngineLabel(vehicle.engineLabel)
  const drivetrain = normalizeDrivetrain(vehicle.drivetrain) ?? drivetrainFromEngineLabel(vehicle.engineLabel)

  return section('🚘 Автомобиль', [
    telegramField('Модель', formatSellerVehicleTitle(vehicle.makeName, vehicle.modelName, vehicle.vehicleYear)),
    telegramField('Год', vehicle.vehicleYear),
    telegramField('Поколение', vehicle.generationName),
    telegramField('Двигатель', engine),
    telegramField('Коробка', transmission),
    telegramField('Привод', drivetrain),
    telegramField('Пробег', snapshot.condition.mileageKm ? formatMileageKm(snapshot.condition.mileageKm) : undefined),
    snapshot.sellerIntent.type === 'trade_in' ? telegramField('Интересует взамен', snapshot.sellerIntent.desiredVehicleText) : undefined,
  ])
}

function formatSellCondition(snapshot: SellLeadSnapshot) {
  const condition = snapshot.condition
  return section('🔧 Состояние', [
    telegramField('Технически', condition.mechanicalCondition ? formatMechanicalCondition(condition.mechanicalCondition) : undefined),
    telegramField('Кузов', condition.bodyCondition ? formatBodyCondition(condition.bodyCondition) : undefined),
    telegramField('ДТП', condition.seriousAccidentHistory ? formatAccidentHistory(condition.seriousAccidentHistory) : undefined),
    telegramField('Документы', condition.documentsStatus ? formatDocumentsStatus(condition.documentsStatus) : undefined),
  ])
}

function formatSellMarketValuation(snapshot: SellLeadSnapshot) {
  const market = snapshot.valuation.market
  if (!market) return undefined
  if (market.status !== 'available') {
    return section('📊 Рыночный ориентир', [
      telegramField('Статус', `недостаточно данных: ${market.reason}`),
    ])
  }
  return [
    section('📊 Рыночный ориентир', [
      telegramField('Диапазон объявлений', `${money(market.range.low, market.range.currency)}–${money(market.range.high, market.range.currency)}`),
      telegramField('Медиана', money(market.median, market.range.currency)),
      telegramField('Сопоставимых', market.comparableCount),
      telegramField('Надёжность оценки', formatMarketConfidence(market.confidence)),
      telegramField('Актуальность', formatMarketFreshness(market.freshness)),
    ]),
    '<i>Цены объявлений, не предложение выкупа AutoVed.</i>',
  ].join('\n')
}

function formatSpecialistNotes(snapshot: SellLeadSnapshot) {
  const notes = [
    ...snapshot.valuation.missingFactors.map((item) => `уточнить: ${item}`),
    ...(snapshot.valuation.offerReadiness?.specialistRequirements ?? []).map((item) => item.label),
  ]
    .filter((item) => meaningfulSpecialistNote(item))
    .slice(0, MAX_LIST_ITEMS)

  return notes.length ? section('📝 Для специалиста', [
    telegramField('Проверить', unique(notes).join(', ')),
  ]) : undefined
}

function formatCalculation(snapshot: ImportLeadSnapshot) {
  const calc = snapshot.calculation
  const headline = calc.headlineRange
    ? `${money(calc.headlineRange.min)}–${money(calc.headlineRange.max)}`
    : calc.headlineAmount
      ? money(calc.headlineAmount)
      : undefined
  const knownCosts = calc.knownCosts !== undefined && calc.headlineLabel !== 'Известная часть расходов'
    ? money(calc.knownCosts)
    : undefined
  const unresolvedItems = formatOperationalUnresolvedItems(calc.unresolvedItems)

  return section('🧮 Ориентировочный расчёт', [
    telegramField(calc.headlineLabel, headline),
    telegramField('Известная часть расходов', knownCosts),
    telegramField('Уточнить', unresolvedItems.length ? unresolvedItems.join(', ') : undefined),
  ])
}

function commentSection(lead: ServerLead) {
  const comments = collectComments(lead)
  if (!comments.length) return undefined
  if (comments.length === 1) {
    return `<b>💬 Комментарий клиента</b>\n${htmlEscape(truncate(comments[0].value, MAX_COMMENT_LENGTH))}`
  }
  return section('💬 Комментарий клиента', comments.map((comment) => telegramField(comment.label, truncate(comment.value, MAX_COMMENT_LENGTH))))
}

function collectComments(lead: ServerLead) {
  const comments: Array<{ label: string; value: string }> = []
  const add = (label: string, value?: string) => {
    const clean = value?.trim()
    if (!clean) return
    if (comments.some((comment) => normalizeText(comment.value) === normalizeText(clean))) return
    comments.push({ label, value: clean })
  }

  add('Комментарий', lead.comment)
  if ('comment' in lead.snapshot) add('Комментарий', lead.snapshot.comment)
  if (lead.snapshot.source === 'sell_vehicle') add('Комментарий к авто', lead.snapshot.vehicle.comment)
  return comments
}

function footer(lead: ServerLead) {
  return [
    `🕒 ${htmlEscape(formatMinskDateTime(lead.receivedAt))} · ${htmlEscape(leadCategory(lead.snapshot))}`,
    `🆔 <code>${htmlEscape(lead.leadId)}</code>`,
  ].join('\n')
}

function section(title: string, rows: Array<string | undefined>) {
  const cleanRows = rows.filter(isPresent)
  if (!cleanRows.length) return undefined
  return [`<b>${htmlEscape(title)}</b>`, ...cleanRows].join('\n')
}

function messageTitle(snapshot: LeadSnapshot) {
  if (snapshot.source === 'import_calculator') return '🌍 AutoVed · Новая заявка на импорт'
  if (snapshot.source === 'vehicle_detail') return '🚘 AutoVed · Заявка по автомобилю'
  if (snapshot.source === 'vehicle_selection') return '🎯 AutoVed · Заявка на подбор'
  if (snapshot.source === 'vehicle_compare') return '⚖️ AutoVed · Заявка на сравнение'
  if (snapshot.source === 'sell_vehicle') {
    if (snapshot.sellerIntent.type === 'trade_in') return '🔄 AutoVed · Новая заявка на trade-in'
    return '💰 AutoVed · Новая заявка на продажу'
  }
  return '💬 AutoVed · Новое обращение'
}

function leadCategory(snapshot: LeadSnapshot) {
  if (snapshot.source === 'sell_vehicle' && snapshot.sellerIntent.type === 'trade_in') return 'Trade-in'
  if (snapshot.source === 'sell_vehicle') return 'Продажа автомобиля'
  if (snapshot.source === 'vehicle_detail') return 'Интерес к автомобилю'
  if (snapshot.source === 'import_calculator') return 'Импорт автомобиля'
  if (snapshot.source === 'vehicle_selection') return 'Подбор автомобиля'
  if (snapshot.source === 'vehicle_compare') return 'Сравнение автомобилей'
  return 'Консультация'
}

function formatVehicleList(items: Array<{ title: string; year: number; price: number; currency: 'USD'; slug?: string; isNearMatch?: boolean }>) {
  const shown = items.slice(0, MAX_LIST_ITEMS).map((item, index) => {
    const marker = item.isNearMatch ? ' · почти подходит' : ''
    return telegramField(String(index + 1), `${item.title} · ${item.year} · ${money(item.price, item.currency)}${marker}`)
  })
  if (items.length > MAX_LIST_ITEMS) shown.push(telegramField('Ещё', `${items.length - MAX_LIST_ITEMS} вариантов`))
  return shown
}

function trustedVehicleLinkField(slug?: string) {
  if (!slug) return undefined
  const url = absoluteVehicleUrl(slug)
  return `• <b>Страница:</b> <a href="${htmlEscape(url)}">открыть автомобиль</a>`
}

function absoluteVehicleUrl(slug: string) {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://autoved.by').trim().replace(/\/+$/, '')
  return `${origin}/cars/${encodeURIComponent(slug)}`
}

function formatMinskDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Minsk',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatOperationalUnresolvedItems(items: string[]) {
  const labels = new Set<string>()
  items.forEach((item) => {
    if (item === 'Рынок поиска' || item === 'sourceMarket') labels.add('рынок поиска')
    if (item === 'Таможенный статус автомобиля' || item === 'eaeuStatus') labels.add('таможенный статус')
    if (item === 'Возрастная категория по документам' || item === 'releaseDate') labels.add('возрастная категория по документам')
    if (item === 'Объём двигателя' || item === 'engineCapacity') labels.add('объём двигателя')
    if (item === 'Классификация автомобиля' || item === 'tnvedClassification') labels.add('классификация автомобиля')
    if (item === 'evTariffReliefEligibility') labels.add('льготы для электромобиля')
  })
  return [...labels]
}

function formatEngineType(value?: string) {
  return normalizeFuel(value)
}

function formatEngineVolume(engineVolumeLiters?: number, engineCapacityCc?: number) {
  if (engineVolumeLiters !== undefined) return `${engineVolumeLiters.toFixed(1).replace('.', ',')} л`
  if (engineCapacityCc !== undefined) return `${(engineCapacityCc / 1000).toFixed(1).replace('.', ',')} л`
  return undefined
}

function formatDrivetrainPreference(value?: string) {
  if (value === 'any') return 'без предпочтений'
  return normalizeDrivetrain(value)
}

function formatImportIntent(intent: ImportLeadSnapshot['intent']) {
  if (intent === 'budget_discovery') return 'подобрать в бюджет'
  if (intent === 'budget_specific_vehicle') return 'найти выбранный автомобиль в бюджет'
  if (intent === 'known_price_specific_vehicle') return 'рассчитать выбранный автомобиль'
  return 'рассчитать автомобиль с указанной ценой'
}

function formatMarket(market: ImportLeadSnapshot['sourceMarket']) {
  if (market === 'europe') return 'Европа'
  if (market === 'russia') return 'Россия'
  return 'Не выбран'
}

function formatMarketConfidence(value: 'high' | 'medium' | 'low') {
  if (value === 'high') return 'высокая'
  if (value === 'medium') return 'средняя'
  return 'низкая'
}

function formatMarketFreshness(value: 'fresh' | 'aging' | 'stale') {
  if (value === 'fresh') return 'свежие наблюдения'
  if (value === 'aging') return 'наблюдения за последние дни'
  return 'устаревшие наблюдения'
}

function formatEngine(engineLabel?: string, fuelType?: string, capacityCc?: number, powerHp?: number) {
  const parts = [
    ...engineLabelParts(engineLabel).filter((part) => !isTransmissionValue(part) && !isDrivetrainValue(part)),
    !engineLabel && capacityCc ? `${(capacityCc / 1000).toFixed(1)} л` : undefined,
    !engineLabel ? normalizeFuel(fuelType) : undefined,
    !engineLabel && powerHp ? `${powerHp} л.с.` : undefined,
  ].filter(isPresent)

  return unique(parts.map((part) => normalizeFuel(part) ?? normalizeReadableText(part)).filter(isPresent)).join(' · ') || undefined
}

function cleanEngineLabel(value?: string) {
  const formatted = formatEngine(value)
  return formatted || normalizeReadableText(value)
}

function engineLabelParts(value?: string) {
  return value?.split('·').map((part) => part.trim()).filter(Boolean) ?? []
}

function transmissionFromEngineLabel(value?: string) {
  return engineLabelParts(value).map(normalizeTransmission).find(isPresent)
}

function drivetrainFromEngineLabel(value?: string) {
  return engineLabelParts(value).map(normalizeDrivetrain).find(isPresent)
}

function normalizeFuel(value?: string) {
  const key = normalizeKey(value)
  if (!key) return undefined
  if (key === 'any' || key === 'неважно' || key === 'без предпочтений') return 'без предпочтений'
  if (['gasoline', 'petrol', 'benzin', 'benzine', 'бензин'].includes(key)) return 'бензин'
  if (['diesel', 'дизель'].includes(key)) return 'дизель'
  if (key.includes('hybrid') || key.includes('гибрид')) return 'гибрид'
  if (['electric', 'ev', 'электро', 'электрический'].includes(key)) return 'электро'
  return undefined
}

function normalizeDrivetrain(value?: string) {
  const key = normalizeKey(value)
  if (!key) return undefined
  if (key === 'any' || key === 'неважно' || key === 'без предпочтений') return 'без предпочтений'
  if (['all', 'awd', '4wd', 'xdrive', 'quattro', 'полный'].includes(key)) return 'полный'
  if (['front', 'fwd', 'передний'].includes(key)) return 'передний'
  if (['rear', 'rwd', 'задний'].includes(key)) return 'задний'
  return undefined
}

function normalizeTransmission(value?: string) {
  const key = normalizeKey(value)
  if (!key) return undefined
  if (key.includes('automatic') || key.includes('автомат') || key.includes('steptronic') || key.includes('tiptronic')) return 'автоматическая'
  if (key.includes('manual') || key.includes('механ')) return 'механическая'
  if (key.includes('cvt') || key.includes('вариатор')) return 'вариатор'
  if (key.includes('dct') || key.includes('robot') || key.includes('робот')) return 'роботизированная'
  return undefined
}

function isTransmissionValue(value: string) {
  return Boolean(normalizeTransmission(value))
}

function isDrivetrainValue(value: string) {
  return Boolean(normalizeDrivetrain(value))
}

function normalizeReadableText(value?: string) {
  return value?.trim().replace(/\s+/g, ' ')
}

function normalizeKey(value?: string) {
  return value?.trim().toLowerCase().replace(/\s+/g, ' ')
}

function meaningfulSpecialistNote(value: string) {
  const key = normalizeKey(value) ?? ''
  if (!key) return false
  if (key.includes('commercial policy') || key.includes('автоматический расч')) return false
  if (key.includes('market context') || key.includes('рыночные данные')) return false
  if (key.includes('direct sale') || key.includes('прямая продажа')) return false
  return true
}

function money(value: number, currency = 'USD') {
  const prefix = currency === 'USD' ? '$' : ''
  return `${prefix}${Math.round(value).toLocaleString('ru-RU')}${currency === 'USD' ? '' : ` ${currency}`}`
}

function truncate(value: string, max: number) {
  const clean = value.replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

function limitList(items: string[]) {
  if (items.length <= MAX_LIST_ITEMS) return items
  return [...items.slice(0, MAX_LIST_ITEMS), `ещё ${items.length - MAX_LIST_ITEMS}`]
}

function shortLeadId(leadId: string) {
  return `AV-${leadId.replace(/-/g, '').slice(0, 8).toUpperCase()}`
}

function normalizeText(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function unique(items: string[]) {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = normalizeText(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function isPresent(value: string | undefined): value is string {
  return Boolean(value)
}
