import { expect, test } from '@playwright/test'
import {
  chooseCustomSelect,
  chooseSearchOption,
  collectBrowserIssues,
  fillSellFormForReadyState,
  mockMarketValuation,
  submitLeadModal,
} from './helpers'
import type { LeadRequest } from '@/lib/domain/leads/types'

test('home mobile navigation opens, closes with Escape, and navigates', async ({ page, isMobile }) => {
  const issues = collectBrowserIssues(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  if (isMobile || page.viewportSize()!.width < 1024) {
    const menu = page.getByRole('button', { name: 'Меню' })
    await menu.click()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await menu.click()
  }

  await page.getByRole('link', { name: 'Авто в наличии' }).first().click()
  await expect(page).toHaveURL(/\/cars/)
  expect(issues).toEqual([])
})

test('vehicle detail opens a lead modal and submits without Telegram', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await page.goto('/cars/bmw-x3-xdrive20d-2021')
  await expect(page.getByRole('heading', { name: /BMW X3/i })).toBeVisible()
  await page.getByRole('complementary').getByRole('button', { name: 'Записаться на просмотр' }).click()
  await submitLeadModal(page)
  expect(issues).toEqual([])
})

test('import calculator opens lead conversion with calculated snapshot', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await page.goto('/import')
  await expect(page.getByRole('heading', { name: /Найдём автомобиль/i })).toBeVisible()
  await page.getByRole('button', { name: 'Получить расчёт и варианты' }).first().click()
  await submitLeadModal(page)
  expect(issues).toEqual([])
})

test('import lead preserves known model manual configuration in submitted payload', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  const leadPayload = captureLeadPayload(page)

  await page.goto('/import')
  await page.getByRole('button', { name: 'Знаю цену авто' }).click()
  await page.getByLabel('Стоимость автомобиля, $').fill('35000')
  await page.getByRole('button', { name: 'Знаю модель' }).click()

  await chooseSearchOption(page, 'Марка', 'BMW', /^BMW$/)
  await expect(page.locator('label', { hasText: 'Модель' }).locator('xpath=following-sibling::div').locator('input')).toBeEnabled()
  await chooseSearchOption(page, 'Модель', 'X5', /^X5$/)
  await chooseCustomSelect(page, 'Год выпуска', /^2020$/)

  await page.getByRole('button', { name: 'Не нашли свой двигатель? Указать параметры вручную' }).click()
  await chooseCustomSelect(page, 'Тип двигателя', 'Гибрид')
  await chooseCustomSelect(page, 'Объём двигателя', /^3\.0 л$/)
  await chooseCustomSelect(page, 'Привод', 'Неважно')
  await page.getByLabel('Комментарий / комплектация').fill('Проверить пакет <M Sport>')

  await page.getByRole('button', { name: 'Получить расчёт и варианты' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('BMW X5 · 2020')).toBeVisible()
  await expect(dialog.getByText('3,0 л · Гибрид · Привод без предпочтений')).toBeVisible()

  await submitLeadModal(page)
  const payload = await leadPayload
  const vehicle = payload.snapshot.source === 'import_calculator' ? payload.snapshot.vehicle : undefined

  expect(payload.snapshot.source).toBe('import_calculator')
  expect(payload.snapshot.leadIntent).toBe('import')
  expect(vehicle?.make).toBe('BMW')
  expect(vehicle?.model).toBe('X5')
  expect(vehicle?.year).toBe(2020)
  expect(vehicle?.engineType).toBe('hybrid')
  expect(vehicle?.engineVolumeLiters).toBe(3)
  expect(vehicle?.engineCapacityCc).toBe(3000)
  expect(vehicle?.drivetrainPreference).toBe('any')
  expect(vehicle?.drivetrain).toBeUndefined()
  expect(payload.snapshot.source === 'import_calculator' ? payload.snapshot.money.vehiclePriceUsd : undefined).toBe(35000)
  expect(payload.snapshot.source === 'import_calculator' ? payload.snapshot.sourceMarket : undefined).toBe('any')
  expect(payload.comment).toBe('Проверить пакет <M Sport>')
  expect(issues).toEqual([])
})

test('import lead submits latest visible manual configuration after edits', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  const leadPayload = captureLeadPayload(page)

  await page.goto('/import')
  await page.getByRole('button', { name: 'Знаю цену авто' }).click()
  await page.getByLabel('Стоимость автомобиля, $').fill('35000')
  await page.getByRole('button', { name: 'Знаю модель' }).click()

  await chooseSearchOption(page, 'Марка', 'BMW', /^BMW$/)
  await expect(page.locator('label', { hasText: 'Модель' }).locator('xpath=following-sibling::div').locator('input')).toBeEnabled()
  await chooseSearchOption(page, 'Модель', 'X5', /^X5$/)
  await chooseCustomSelect(page, 'Год выпуска', /^2020$/)

  await page.getByRole('button', { name: 'Не нашли свой двигатель? Указать параметры вручную' }).click()
  await chooseCustomSelect(page, 'Тип двигателя', 'Гибрид')
  await chooseCustomSelect(page, 'Объём двигателя', /^3\.0 л$/)
  await chooseCustomSelect(page, 'Привод', 'Неважно')
  await chooseCustomSelect(page, 'Тип двигателя', 'Бензин')
  await chooseCustomSelect(page, 'Объём двигателя', /^2\.5 л$/)
  await chooseCustomSelect(page, 'Привод', 'Полный')

  await page.getByRole('button', { name: 'Получить расчёт и варианты' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('2,5 л · Бензин · Полный привод')).toBeVisible()
  await expect(dialog.getByText('3,0 л · Гибрид · Привод без предпочтений')).toHaveCount(0)

  await submitLeadModal(page)
  const payload = await leadPayload
  const vehicle = payload.snapshot.source === 'import_calculator' ? payload.snapshot.vehicle : undefined

  expect(vehicle?.engineType).toBe('gasoline')
  expect(vehicle?.engineVolumeLiters).toBe(2.5)
  expect(vehicle?.engineCapacityCc).toBe(2500)
  expect(vehicle?.drivetrainPreference).toBe('all')
  expect(vehicle?.drivetrain).toBe('all')
  expect(issues).toEqual([])
})

test('personalized selection produces recommendations and lead snapshot', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await page.goto('/select')
  await page.getByRole('button', { name: 'До $30 000' }).click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page.getByRole('button', { name: 'Семья' }).click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page.getByRole('button', { name: '10–25 000 км' }).click()
  await page.getByRole('button', { name: 'Смешанно' }).click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page.getByRole('button', { name: 'Практичность' }).click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await page.getByRole('button', { name: 'Кроссовер' }).click()
  await page.getByRole('button', { name: 'Автомат' }).click()
  await page.getByRole('button', { name: 'Показать варианты' }).click()
  await expect(page.getByRole('heading', { name: /Автомобили, которые разумно рассмотреть/i })).toBeVisible()
  await page.getByRole('button', { name: 'Получить варианты' }).click()
  await submitLeadModal(page)
  expect(issues).toEqual([])
})

test('comparison page supports direct comparison lead flow', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await page.goto('/compare?ids=rav4-2021,tiguan-2020,bmwx3-2021')
  await expect(page.getByRole('heading', { name: /Сравните не только характеристики/i })).toBeVisible()
  await page.getByRole('button', { name: 'Помочь выбрать между этими авто' }).click()
  await submitLeadModal(page)
  expect(issues).toEqual([])
})

test('sell flow uses mocked market valuation and opens sell lead', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await mockMarketValuation(page, 'available')
  await page.goto('/sell')
  await fillSellFormForReadyState(page)
  await expect(page.getByText('Ориентир рынка')).toBeVisible({ timeout: 12000 })
  await page.getByRole('button', { name: 'Получить предложение AutoVed' }).click()
  await submitLeadModal(page)
  expect(issues).toEqual([])
})

test('sell flow shows calm fallback when market API fails', async ({ page }) => {
  const issues = collectBrowserIssues(page)
  await mockMarketValuation(page, 'error')
  await page.goto('/sell')
  await fillSellFormForReadyState(page)
  await expect(page.getByText('Рыночный ориентир временно не загрузился')).toBeVisible({ timeout: 12000 })
  await expect(page.getByRole('button', { name: 'Получить предложение AutoVed' })).toBeEnabled()
  expect(issues).toEqual([])
})

function captureLeadPayload(page: Parameters<typeof submitLeadModal>[0]) {
  return new Promise<LeadRequest>((resolve) => {
    page.route('**/api/leads', async (route) => {
      if (route.request().method() === 'POST') {
        resolve(route.request().postDataJSON() as LeadRequest)
      }
      await route.continue()
    })
  })
}
