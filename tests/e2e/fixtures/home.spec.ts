// The home page with a very long app name, from tests/fixtures/apps
import { expect, test } from '@playwright/test'
import { expectNoSidewaysScroll } from '../helpers'

for (const width of [320, 1024])
  test(`a long app name wraps at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const name = page.getByRole('heading', { name: /^Fixture Featured/ })
    await expect(name).toBeVisible()
    expect(await name.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
    await expect(page.locator('[data-app="fixture-featured"]').getByRole('link', { name: 'Open app' })).toBeVisible()
    await expectNoSidewaysScroll(page)
  })
