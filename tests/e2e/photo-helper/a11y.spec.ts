import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { site } from '../../../src/apps/photo-helper/lib/site'

// Axe reads colours mid-fade otherwise; wait for finite animations (row fadeUp, dialog) to end
const settle = (page: import('@playwright/test').Page) =>
  page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity)
  )

const serious = (violations: { impact?: string | null }[]) =>
  violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')

test('no serious or critical axe violations', async ({ page }) => {
  await page.goto(site.path)
  await settle(page)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(serious(violations), JSON.stringify(serious(violations), null, 2)).toEqual([])
})

test('no serious or critical axe violations in the hero takeover', async ({ page }) => {
  await page.goto(site.path)
  await page.getByRole('button', { name: 'Try it with your own numbers' }).click()
  await settle(page)
  const { violations } = await new AxeBuilder({ page }).include('#demo').analyze()
  expect(serious(violations), JSON.stringify(serious(violations), null, 2)).toEqual([])
})

test('no serious or critical axe violations with the split popover open', async ({ page }) => {
  await page.goto(site.path)
  await page.locator('.hero .split-more').click()
  await expect(page.locator('#dl-alt-hero')).toBeVisible()
  await settle(page)
  const { violations } = await new AxeBuilder({ page }).include('.hero .split').analyze()
  expect(serious(violations), JSON.stringify(serious(violations), null, 2)).toEqual([])
})

test('no serious or critical axe violations in How it works after every step played', async ({ page }) => {
  await page.goto(site.path)
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await page.locator(`#step-${n}`).evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(n === 5 ? 5000 : 1500)
  }
  await settle(page)
  const { violations } = await new AxeBuilder({ page }).include('#how').analyze()
  expect(serious(violations), JSON.stringify(serious(violations), null, 2)).toEqual([])
})

test('skip link moves focus to the content', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.goto(site.path)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
})
