import assert from 'node:assert/strict'
import test from 'node:test'
import { createCompareLeadSnapshot, createSelectionLeadSnapshot, createSellLeadSnapshot, createVehicleLeadSnapshot } from '../lib/domain/leads/snapshots'
import { buildLeadSummary } from '../lib/domain/leads/summary'
import { formatMileageKm, parseMileageKm } from '../lib/domain/sell/formatters'
import { resetSellerVehicleAfterMakeChange, resetSellerVehicleAfterModelChange, resetSellerVehicleAfterYearChange } from '../lib/domain/sell/state'
import { evaluateSellerValuationReadiness } from '../lib/domain/valuation/evaluate'
import { buildTelegramLeadMessage, formatLeadTelegram } from '../lib/server/leads/formatters/telegram'
import type { SelectionProfile, SelectionResult } from '../lib/domain/selection/types'
import type { SellerVehicleSelectionState } from '../lib/domain/sell/types'
import type { Vehicle } from '../lib/domain/vehicles/types'
import { validateLeadRequest } from '../lib/server/leads/validation'
import { normalizeServerLead, submitLead } from '../lib/server/leads/submit'

const vehicles = [
  makeVehicle('bmw-x3-2021', 'bmw-x3-2021', 'BMW', 'X3', 2021, 32500, 68000),
  makeVehicle('volvo-xc60-2020', 'volvo-xc60-2020', 'Volvo', 'XC60', 2020, 31500, 74000),
  makeVehicle('mazda-cx5-2021', 'mazda-cx5-2021', 'Mazda', 'CX-5', 2021, 28500, 63000),
]

test('vehicle detail lead snapshot contains stable vehicle identity and visible context only', () => {
  const vehicle = vehicles[0]
  const snapshot = createVehicleLeadSnapshot(vehicle)

  assert.equal(snapshot.source, 'vehicle_detail')
  assert.equal(snapshot.leadIntent, 'buy')
  assert.equal(snapshot.vehicle.vehicleId, vehicle.id)
  assert.equal(snapshot.vehicle.slug, vehicle.slug)
  assert.equal(snapshot.vehicle.title, `${vehicle.identity.make} ${vehicle.identity.model}`)
  assert.equal(snapshot.vehicle.price, vehicle.pricing.amount)
  assert.equal('media' in snapshot.vehicle, false)
  assert.equal('inspection' in snapshot.vehicle, false)
})

test('selection lead snapshot includes current constraints and excludes internal scores', () => {
  const profile: SelectionProfile = {
    budget: { max: 30000, target: 27000, currency: 'USD' },
    usage: 'family',
    annualMileage: '10to25k',
    environment: 'mixed',
    priorities: ['practicality', 'comfort'],
    requirements: { bodyTypes: ['crossover'], drivetrain: 'all', minimumYear: 2020 },
    preferences: { stockOnly: true, openToImport: true },
  }
  const result: SelectionResult = {
    recommendations: vehicles.slice(0, 3).map((vehicle, index) => ({
      vehicle,
      reasons: ['Подходит под сценарий'],
      considerations: [],
      matchedRequirements: [],
      unmetRequirements: [],
      internalScore: 90 - index,
      isNearMatch: false,
    })),
    nearMatches: [],
    rejectedConstraintSummary: [],
    inventoryCount: vehicles.length,
  }
  const snapshot = createSelectionLeadSnapshot(profile, result)
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.source, 'vehicle_selection')
  assert.equal(snapshot.profile.budgetMax, 30000)
  assert.ok(snapshot.profile.requirements.some((item) => item.includes('Кузов')))
  assert.ok(snapshot.recommendations.length > 0)
  assert.equal(serialized.includes('internalScore'), false)
})

test('sell lead snapshot captures BMW X3 structured seller context', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeId: 'bmw',
      makeName: 'BMW',
      modelId: 'x3',
      modelName: 'X3',
      vehicleYear: 2021,
      generationId: 'g01',
      generationName: 'G01 · 2017–2024',
      engineVariantId: 'bmw-x3-diesel-awd',
      engineLabel: '2,0 л · Дизель · 190 л.с. · Полный · Автомат',
      fuelType: 'diesel',
      engineCapacityCc: 1995,
      powerHp: 190,
      drivetrain: 'all',
      transmission: 'automatic',
    },
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'minor_defects',
      seriousAccidentHistory: 'no',
      documentsStatus: 'ok',
    },
    sellerIntent: { type: 'sell' },
  })

  assert.equal(snapshot.source, 'sell_vehicle')
  assert.equal(snapshot.leadIntent, 'sell')
  assert.equal(snapshot.vehicle.makeName, 'BMW')
  assert.equal(snapshot.vehicle.modelName, 'X3')
  assert.equal(snapshot.condition.mileageKm, 84000)
  assert.equal(snapshot.valuation.status, 'ready_for_review')
  assert.equal('vin' in snapshot.vehicle, false)
  assert.equal(validateLeadRequest({ contact: { name: 'Иван', phone: '+375 29 000-00-00' }, snapshot }).ok, true)
})

test('sell lead snapshot supports Toyota RAV4 trade-in intent and desired vehicle text', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeId: 'toyota',
      makeName: 'Toyota',
      modelId: 'rav4',
      modelName: 'RAV4',
      vehicleYear: 2020,
      engineVariantId: 'rav4-hybrid-awd',
      engineLabel: '2,5 л · Гибрид · 222 л.с. · Полный · Автомат',
    },
    condition: {
      mileageKm: 92000,
      mechanicalCondition: 'minor_issues',
      bodyCondition: 'no_visible_damage',
      seriousAccidentHistory: 'unknown',
      documentsStatus: 'has_nuances',
    },
    sellerIntent: { type: 'trade_in', desiredVehicleText: 'Кроссовер до $30 000' },
  })

  assert.equal(snapshot.vehicle.makeName, 'Toyota')
  assert.equal(snapshot.sellerIntent.type, 'trade_in')
  assert.equal(snapshot.sellerIntent.desiredVehicleText, 'Кроссовер до $30 000')
  assert.equal(snapshot.valuation.status, 'ready_for_review')
})

test('sell snapshot accepts manual engine fallback without blocking the lead', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeId: 'xiaomi',
      makeName: 'Xiaomi',
      modelId: 'su7',
      modelName: 'SU7',
      vehicleYear: 2024,
      manualVehicleConfiguration: true,
      fuelType: 'electric',
      drivetrain: 'all',
      transmission: 'automatic',
    },
    condition: {
      mileageKm: 12000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'no_visible_damage',
    },
    sellerIntent: { type: 'sell' },
  })

  assert.equal(snapshot.vehicle.manualVehicleConfiguration, true)
  assert.equal(snapshot.vehicle.engineVariantId, undefined)
  assert.equal(snapshot.valuation.status, 'ready_for_review')
})

test('seller vehicle dependent state clears stale selections', () => {
  const state: SellerVehicleSelectionState = {
    makeId: 'bmw',
    makeQuery: 'BMW',
    modelId: 'x3',
    modelQuery: 'X3',
    year: '2021',
    generationId: 'g01',
    engineVariantId: 'engine-a',
    engineQuery: '2,0 л · Дизель',
    manualVehicleConfiguration: true,
  }

  const afterMake = resetSellerVehicleAfterMakeChange(state, { makeId: 'toyota', makeQuery: 'Toyota' })
  assert.equal(afterMake.modelId, '')
  assert.equal(afterMake.year, '')
  assert.equal(afterMake.engineVariantId, '')
  assert.equal(afterMake.manualVehicleConfiguration, false)

  const afterModel = resetSellerVehicleAfterModelChange(state, { modelId: 'rav4', modelQuery: 'RAV4', year: '2020' })
  assert.equal(afterModel.year, '2020')
  assert.equal(afterModel.generationId, '')
  assert.equal(afterModel.engineVariantId, '')

  const afterYear = resetSellerVehicleAfterYearChange(state, '2019')
  assert.equal(afterYear.generationId, '')
  assert.equal(afterYear.engineVariantId, '')
})

test('seller mileage formatting and readiness do not create fake prices', () => {
  assert.equal(parseMileageKm('128000'), 128000)
  assert.equal(formatMileageKm(128000), '128 000 км')
  const readiness = evaluateSellerValuationReadiness({
    vehicle: { makeName: 'BMW', modelName: 'X3', vehicleYear: 2021 },
    condition: { mileageKm: 84000, mechanicalCondition: 'running_no_known_issues', bodyCondition: 'minor_defects' },
    sellerIntent: { type: 'sell' },
  })
  const serialized = JSON.stringify(readiness)

  assert.equal(readiness.status, 'ready_for_review')
  assert.equal(serialized.includes('$'), false)
  assert.equal(serialized.includes('price'), false)
})

test('customer sell summary uses Russian presentation labels and hides raw keys', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeId: 'bmw',
      makeName: 'BMW',
      modelId: 'x3',
      modelName: 'X3',
      vehicleYear: 2021,
      engineVariantId: 'internal-engine-id',
      engineLabel: '2,0 л · Дизель · 190 л.с. · Полный · Автомат',
    },
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'minor_defects',
      seriousAccidentHistory: 'no',
      documentsStatus: 'ok',
    },
    sellerIntent: { type: 'sell' },
  })
  const summary = buildLeadSummary({ ...snapshot, internalOnly: 'hidden' } as typeof snapshot)
  const serialized = JSON.stringify(summary)

  assert.ok(summary.rows.some((row) => row.label === 'Технически' && row.value === 'На ходу, без известных проблем'))
  assert.ok(summary.rows.some((row) => row.label === 'Кузов' && row.value === 'Есть небольшие дефекты'))
  assert.equal(serialized.includes('mechanicalCondition'), false)
  assert.equal(serialized.includes('engineVariantId'), false)
  assert.equal(serialized.includes('internalOnly'), false)
})

test('telegram sell formatter produces human-readable seller context', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeName: 'BMW',
      modelName: 'X3',
      vehicleYear: 2021,
      engineLabel: '2,0 л · Дизель · 190 л.с. · Полный · Автомат',
      comment: 'Есть второй комплект колёс',
    },
    condition: {
      mileageKm: 84000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'minor_defects',
      seriousAccidentHistory: 'no',
      documentsStatus: 'ok',
    },
    sellerIntent: { type: 'trade_in', desiredVehicleText: 'Volvo XC60' },
  })
  const message = formatLeadTelegram({
    leadId: 'lead-test',
    receivedAt: '2026-10-01T00:00:00.000Z',
    source: 'sell_vehicle',
    leadIntent: 'sell',
    contact: { name: 'Иван', phone: '+375 29 000-00-00' },
    snapshot,
  })

  assert.ok(message.includes('<b>🔄 AutoVed · Новая заявка на trade-in</b>'))
  assert.ok(message.includes('<b>👤 Контакты клиента</b>'))
  assert.ok(message.includes('• <b>Технически:</b> На ходу, без известных проблем'))
  assert.ok(message.includes('• <b>Интересует взамен:</b> Volvo XC60'))
  assert.ok(message.includes('<b>💬 Комментарий клиента</b>'))
  assert.equal((message.match(/Есть второй комплект колёс/g) ?? []).length, 1)
  assert.equal(message.includes('mechanicalCondition'), false)
  assert.equal(message.includes('engineVariantId'), false)
})

test('telegram formatter builds structured HTML customer-safe vehicle detail message', () => {
  const formatted = buildTelegramLeadMessage({
    leadId: 'lead-test',
    receivedAt: '2026-10-01T00:00:00.000Z',
    source: 'vehicle_detail',
    leadIntent: 'buy',
    contact: { name: 'Анна <test>', phone: '+375 29 111-22-33', telegram: '@anna' },
    comment: 'Хочу посмотреть <script>alert(1)</script> & получить детали',
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })
  const message = formatted.text

  assert.equal(formatted.parseMode, 'HTML')
  assert.ok(message.includes('<b>🚘 AutoVed · Заявка по автомобилю</b>'))
  assert.ok(message.includes('Заявка № <code>AV-LEADTEST</code>'))
  assert.ok(message.indexOf('<b>👤 Контакты клиента</b>') < message.indexOf('<b>🚘 Автомобиль</b>'))
  assert.ok(message.includes('• <b>Телефон:</b> +375 29 111-22-33'))
  assert.ok(message.includes('• <b>Страница:</b> <a href="https://autoved.by/cars/bmw-x3-2021">открыть автомобиль</a>'))
  assert.equal(message.includes('<script>'), false)
  assert.ok(message.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; получить детали'))
  assert.equal(message.includes('vehicleId'), false)
  assert.equal(/\n{3,}/.test(message), false)
})

test('telegram sell formatter normalizes technical values and avoids duplicate engine facts', () => {
  const snapshot = createSellLeadSnapshot({
    vehicle: {
      makeName: 'BMW',
      modelName: 'X5',
      vehicleYear: 2026,
      engineLabel: '3,0 л · Gasoline · 306 л.с. · all · Eight-speed automatic with Steptronic',
      fuelType: 'Gasoline',
      engineCapacityCc: 2998,
      powerHp: 306,
      drivetrain: 'all',
      transmission: 'Eight-speed automatic with Steptronic',
      comment: 'Комментарий один',
    },
    condition: {
      mileageKm: 120000,
      mechanicalCondition: 'running_no_known_issues',
      bodyCondition: 'no_visible_damage',
    },
    sellerIntent: { type: 'sell' },
  })
  const message = formatLeadTelegram({
    leadId: 'lead-test',
    receivedAt: '2026-10-01T00:00:00.000Z',
    source: 'sell_vehicle',
    leadIntent: 'sell',
    contact: { name: 'Иван', phone: '+375 29 000-00-00' },
    comment: 'Комментарий один',
    snapshot,
  })

  assert.ok(message.includes('• <b>Двигатель:</b> 3,0 л · бензин · 306 л.с.'))
  assert.ok(message.includes('• <b>Коробка:</b> автоматическая'))
  assert.ok(message.includes('• <b>Привод:</b> полный'))
  assert.equal(message.includes('Gasoline'), false)
  assert.equal(message.includes('Eight-speed automatic with Steptronic'), false)
  assert.equal((message.match(/<b>Двигатель:<\/b>/g) ?? []).length, 1)
  assert.equal((message.match(/Комментарий один/g) ?? []).length, 1)
})

test('telegram formatter covers all unified lead source headers', () => {
  const selectionSnapshot = createSelectionLeadSnapshot({
    budget: { max: 30000, target: 27000, currency: 'USD' },
    usage: 'family',
    annualMileage: '10to25k',
    environment: 'mixed',
    priorities: ['practicality'],
    requirements: {},
    preferences: { stockOnly: true, openToImport: true },
  }, {
    recommendations: [],
    nearMatches: [],
    rejectedConstraintSummary: [],
    inventoryCount: 0,
  })
  const compareSnapshot = createCompareLeadSnapshot(vehicles, {
    annualMileage: '20k',
    environment: 'mixed',
    usage: 'family',
    priority: 'practicality',
  })
  const generalSnapshot = {
    source: 'general' as const,
    leadIntent: 'consultation' as const,
    capturedAt: '2026-10-01T00:00:00.000Z',
    topic: 'Нужна консультация',
  }

  const messages = [selectionSnapshot, compareSnapshot, generalSnapshot].map((snapshot) => formatLeadTelegram({
    leadId: 'lead-test',
    receivedAt: '2026-10-01T00:00:00.000Z',
    source: snapshot.source,
    leadIntent: snapshot.leadIntent,
    contact: { name: 'Иван', phone: '+375 29 000-00-00' },
    snapshot,
  }))

  assert.ok(messages[0].includes('<b>🎯 AutoVed · Заявка на подбор</b>'))
  assert.ok(messages[1].includes('<b>⚖️ AutoVed · Заявка на сравнение</b>'))
  assert.ok(messages[2].includes('<b>💬 AutoVed · Новое обращение</b>'))
  messages.forEach((message) => {
    assert.ok(message.includes('<b>👤 Контакты клиента</b>'))
    assert.ok(message.includes('• <b>Телефон:</b> +375 29 000-00-00'))
    assert.equal(message.includes('undefined'), false)
    assert.equal(message.includes('[object Object]'), false)
  })
})

test('compare lead snapshot includes compared vehicles but no winner or score', () => {
  const snapshot = createCompareLeadSnapshot(vehicles, {
    annualMileage: '20k',
    environment: 'mixed',
    usage: 'family',
    priority: 'practicality',
  })
  const serialized = JSON.stringify(snapshot)

  assert.equal(snapshot.source, 'vehicle_compare')
  assert.equal(snapshot.vehicles.length, 3)
  assert.equal(serialized.includes('winner'), false)
  assert.equal(serialized.includes('score'), false)
})

test('unified lead validation rejects malformed snapshots and honeypot', () => {
  const vehicle = vehicles[0]
  const snapshot = createVehicleLeadSnapshot(vehicle)

  assert.equal(validateLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot,
  }).ok, true)

  assert.equal(validateLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot,
    website: 'bot',
  }).ok, false)

  assert.equal(validateLeadRequest({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: { ...snapshot, source: 'vehicle_selection' },
  }).ok, false)
})

test('server lead normalization generates authoritative lead id and receivedAt', () => {
  const snapshot = createVehicleLeadSnapshot(vehicles[0])
  const normalized = normalizeServerLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot,
  })

  assert.ok(normalized.leadId.length > 20)
  assert.equal(normalized.source, 'vehicle_detail')
  assert.equal(normalized.leadIntent, 'buy')
  assert.ok(normalized.receivedAt)
})

test('provider failure is propagated when no delivery provider is configured', async () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN
  const originalChat = process.env.TELEGRAM_CHAT_ID
  delete process.env.TELEGRAM_BOT_TOKEN
  delete process.env.TELEGRAM_CHAT_ID

  const result = await submitLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })

  assert.equal(result.ok, false)
  assert.equal(result.providerResult.provider, 'telegram')
  assert.equal(result.providerResult.errorCode, 'provider_not_configured')

  if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN
  else process.env.TELEGRAM_BOT_TOKEN = originalToken
  if (originalChat === undefined) delete process.env.TELEGRAM_CHAT_ID
  else process.env.TELEGRAM_CHAT_ID = originalChat
})

test('production never treats E2E lead delivery bypass as success', async () => {
  const originalNodeEnv = process.env.NODE_ENV
  const originalE2e = process.env.E2E_LEAD_DELIVERY
  const originalToken = process.env.TELEGRAM_BOT_TOKEN
  const originalChat = process.env.TELEGRAM_CHAT_ID
  Reflect.set(process.env, 'NODE_ENV', 'production')
  process.env.E2E_LEAD_DELIVERY = 'success'
  delete process.env.TELEGRAM_BOT_TOKEN
  delete process.env.TELEGRAM_CHAT_ID

  const result = await submitLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })

  assert.equal(result.ok, false)
  assert.equal(result.providerResult.provider, 'telegram')
  assert.equal(result.providerResult.errorCode, 'provider_not_configured')

  if (originalNodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV')
  else Reflect.set(process.env, 'NODE_ENV', originalNodeEnv)
  if (originalE2e === undefined) delete process.env.E2E_LEAD_DELIVERY
  else process.env.E2E_LEAD_DELIVERY = originalE2e
  if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN
  else process.env.TELEGRAM_BOT_TOKEN = originalToken
  if (originalChat === undefined) delete process.env.TELEGRAM_CHAT_ID
  else process.env.TELEGRAM_CHAT_ID = originalChat
})

test('telegram delivery timeout is reported explicitly', async () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN
  const originalChat = process.env.TELEGRAM_CHAT_ID
  const originalTimeout = process.env.TELEGRAM_REQUEST_TIMEOUT_MS
  const originalFetch = globalThis.fetch
  process.env.TELEGRAM_BOT_TOKEN = 'token'
  process.env.TELEGRAM_CHAT_ID = 'chat'
  process.env.TELEGRAM_REQUEST_TIMEOUT_MS = '5000'
  globalThis.fetch = (async () => {
    const error = new Error('aborted')
    error.name = 'AbortError'
    throw error
  }) as typeof fetch

  const result = await submitLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })

  assert.equal(result.ok, false)
  assert.equal(result.providerResult.errorCode, 'provider_timeout')

  globalThis.fetch = originalFetch
  if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN
  else process.env.TELEGRAM_BOT_TOKEN = originalToken
  if (originalChat === undefined) delete process.env.TELEGRAM_CHAT_ID
  else process.env.TELEGRAM_CHAT_ID = originalChat
  if (originalTimeout === undefined) delete process.env.TELEGRAM_REQUEST_TIMEOUT_MS
  else process.env.TELEGRAM_REQUEST_TIMEOUT_MS = originalTimeout
})

test('telegram delivery posts safe plain text to configured chat', async () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN
  const originalChat = process.env.TELEGRAM_CHAT_ID
  const originalE2e = process.env.E2E_LEAD_DELIVERY
  const originalFetch = globalThis.fetch
  let requestedUrl = ''
  let requestedBody: Record<string, unknown> | undefined

  process.env.TELEGRAM_BOT_TOKEN = '  token:test  '
  process.env.TELEGRAM_CHAT_ID = '  -1001234567890  '
  delete process.env.E2E_LEAD_DELIVERY
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    requestedUrl = String(url)
    requestedBody = JSON.parse(String(init?.body))
    return new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }), { status: 200 })
  }) as typeof fetch

  const result = await submitLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })

  // Telegram success alone does not accept a lead without persistence.
  assert.equal(result.ok, false)
  assert.equal(result.providerResult.externalId, '42')
  assert.equal(requestedUrl, 'https://api.telegram.org/bottoken:test/sendMessage')
  assert.equal(requestedBody?.chat_id, '-1001234567890')
  assert.equal(typeof requestedBody?.text, 'string')
  assert.equal(requestedBody?.parse_mode, 'HTML')
  assert.equal(requestedBody?.disable_web_page_preview, true)

  globalThis.fetch = originalFetch
  if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN
  else process.env.TELEGRAM_BOT_TOKEN = originalToken
  if (originalChat === undefined) delete process.env.TELEGRAM_CHAT_ID
  else process.env.TELEGRAM_CHAT_ID = originalChat
  if (originalE2e === undefined) delete process.env.E2E_LEAD_DELIVERY
  else process.env.E2E_LEAD_DELIVERY = originalE2e
})

test('telegram delivery maps provider failures to controlled error codes', async () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN
  const originalChat = process.env.TELEGRAM_CHAT_ID
  const originalE2e = process.env.E2E_LEAD_DELIVERY
  const originalFetch = globalThis.fetch

  process.env.TELEGRAM_BOT_TOKEN = 'token'
  process.env.TELEGRAM_CHAT_ID = 'chat'
  delete process.env.E2E_LEAD_DELIVERY

  const cases: Array<{ response: Response; errorCode: string }> = [
    { response: new Response(JSON.stringify({ ok: false }), { status: 400 }), errorCode: 'provider_rejected' },
    { response: new Response(JSON.stringify({ ok: false }), { status: 429 }), errorCode: 'provider_rate_limited' },
    { response: new Response(JSON.stringify({ ok: false }), { status: 503 }), errorCode: 'provider_unavailable' },
    { response: new Response('not-json', { status: 200 }), errorCode: 'invalid_provider_response' },
  ]

  for (const item of cases) {
    globalThis.fetch = (async () => item.response) as typeof fetch
    const result = await submitLead({
      contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
      snapshot: createVehicleLeadSnapshot(vehicles[0]),
    })
    assert.equal(result.ok, false)
    assert.equal(result.providerResult.errorCode, item.errorCode)
  }

  globalThis.fetch = (async () => {
    throw new Error('network')
  }) as typeof fetch
  const result = await submitLead({
    contact: { name: 'Алексей', phone: '+375 29 000-00-00' },
    snapshot: createVehicleLeadSnapshot(vehicles[0]),
  })
  assert.equal(result.ok, false)
  assert.equal(result.providerResult.errorCode, 'provider_request_failed')

  globalThis.fetch = originalFetch
  if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN
  else process.env.TELEGRAM_BOT_TOKEN = originalToken
  if (originalChat === undefined) delete process.env.TELEGRAM_CHAT_ID
  else process.env.TELEGRAM_CHAT_ID = originalChat
  if (originalE2e === undefined) delete process.env.E2E_LEAD_DELIVERY
  else process.env.E2E_LEAD_DELIVERY = originalE2e
})

function makeVehicle(id: string, slug: string, make: string, model: string, year: number, price: number, mileage: number): Vehicle {
  return {
    id,
    slug,
    identity: { make, model, year },
    pricing: { amount: price, currency: 'USD' },
    specification: {
      mileage,
      engine: '2.0 дизель',
      engineCC: 1998,
      fuelType: 'diesel',
      transmission: 'automatic',
      drivetrain: 'all',
      bodyType: 'crossover',
    },
    source: { market: 'eu', country: 'Германия' },
    availability: { status: 'available', location: 'Минск' },
    media: [],
    content: {},
  }
}
