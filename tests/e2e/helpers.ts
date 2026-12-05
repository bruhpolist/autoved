import { expect, type Page } from '@playwright/test'

export const routesToAudit = [
  '/',
  '/cars',
  '/cars/bmw-x3-xdrive20d-2021',
  '/import',
  '/select',
  '/sell',
  '/compare',
  '/dev/market',
  '/dev/offers',
] as const

export function collectBrowserIssues(page: Page) {
  const issues: string[] = []
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const text = message.text()
    if (text.includes('Failed to load resource')) return
    if (text.includes('/_next/hmr')) return
    issues.push(`console:${text}`)
  })
  page.on('pageerror', (error) => issues.push(`pageerror:${error.message}`))
  return issues
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))
  expect(overflow.scrollWidth, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.clientWidth + 2)
  expect(overflow.bodyScrollWidth, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.clientWidth + 2)
}

export async function submitLeadModal(page: Page, input: { name?: string; phone?: string } = {}) {
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Имя').fill(input.name ?? 'E2E Клиент')
  await dialog.getByLabel('Телефон').fill(input.phone ?? '+375 29 000-00-00')
  await dialog.getByRole('button', { name: 'Отправить запрос' }).click()
  await expect(dialog.getByText('Запрос отправлен')).toBeVisible()
}

export async function chooseSearchOption(page: Page, label: string, query: string, optionText: RegExp | string) {
  const field = page.locator('label', { hasText: label }).locator('xpath=following-sibling::div').first()
  await field.locator('input').fill(query)
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.getByRole('option', { name: optionText }).first().click()
}

export async function chooseCustomSelect(page: Page, label: string, optionText: RegExp | string) {
  const button = page.locator('label', { hasText: label }).locator('xpath=following-sibling::button').first()
  await button.click()
  await page.getByRole('option', { name: optionText }).first().click()
}

export async function fillSellFormForReadyState(page: Page) {
  await chooseSearchOption(page, 'Марка', 'Toyota', /^Toyota$/)
  await expect(page.locator('label', { hasText: 'Модель' }).locator('xpath=following-sibling::div').locator('input')).toBeEnabled()
  await chooseSearchOption(page, 'Модель', 'RAV4', /^RAV4$/)
  await page.getByLabel('Пробег, км').fill('87000')
  await page.getByRole('button', { name: /На ходу, без известных проблем/i }).click()
  await page.getByRole('button', { name: /Без заметных повреждений/i }).click()
}

export async function mockMarketValuation(page: Page, mode: 'available' | 'insufficient' | 'error' = 'available') {
  await page.route('**/api/market/valuation', async (route) => {
    if (mode === 'error') {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false }) })
      return
    }

    const valuation = mode === 'available'
      ? {
        status: 'available',
        range: { low: 24500, high: 28600, currency: 'USD' },
        median: 26600,
        comparableCount: 12,
        confidence: 'medium',
        querySpecificity: 'configured',
        freshness: 'fresh',
        evaluatedAt: '2026-10-08T00:00:00.000Z',
      }
      : {
        status: 'insufficient_data',
        reason: 'Недостаточно рыночных наблюдений',
        evaluatedAt: '2026-10-08T00:00:00.000Z',
      }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, valuation }),
    })
  })
}
