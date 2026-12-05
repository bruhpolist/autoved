import { expect, test } from '@playwright/test'
import { collectBrowserIssues, expectNoHorizontalOverflow, routesToAudit } from './helpers'

test.describe('route smoke and responsive layout', () => {
  for (const route of routesToAudit) {
    test(`${route} renders without horizontal overflow`, async ({ page }) => {
      const issues = collectBrowserIssues(page)
      await page.goto(route)
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1, h2').first()).toBeVisible()
      await expectNoHorizontalOverflow(page)
      expect(issues).toEqual([])
    })
  }
})
