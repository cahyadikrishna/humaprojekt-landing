import { expect, test } from '@playwright/test'
import { apps } from '../content'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

test('/apps lists every app with its status and platforms', async ({ page, isMobile }) => {
  await page.goto('/apps')
  await expect(page).toHaveTitle('Apps | Cahyadi Krishna')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/apps')
  await expect(page.getByText('Small tools I build outside work hours.')).toBeVisible()

  await expect(page.locator('[data-app]')).toHaveCount(apps.length)
  const photoHelper = page.locator('[data-app="owh-photo-helper"]')
  await expect(photoHelper.getByRole('heading', { name: 'Photo Helper' })).toBeVisible()
  await expect(photoHelper.getByRole('listitem')).toHaveText(['Out now', 'macOS', 'Windows'])
  await expect(photoHelper.getByRole('link', { name: 'Download' })).toHaveAttribute('href', '/apps/owh-photo-helper#download')
  await expect(photoHelper.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/apps/owh-photo-helper')
  const censly = page.locator('[data-app="censly-expense-app"]')
  await expect(censly.getByRole('listitem')).toHaveText(['In development', 'Android', 'iOS'])
  await expect(censly.getByRole('link')).toHaveCount(1)

  const nav = page.getByRole('navigation')
  if (isMobile) await nav.getByText('Menu').click()
  await expect(nav.getByRole('link', { name: 'Apps', exact: true })).toHaveAttribute('aria-current', 'page')
  if (isMobile) await nav.getByText('Menu').click()
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
})

test('a card leads to its app, and Download still downloads', async ({ page }) => {
  await page.goto('/apps')
  await page.locator('[data-app="censly-expense-app"]').click({ position: { x: 60, y: 90 } })
  await expect(page).toHaveURL(/\/apps\/censly-expense-app$/)
  await page.goto('/apps')
  await page.locator('[data-app="owh-photo-helper"]').getByRole('link', { name: 'Download' }).click()
  await expect(page).toHaveURL(/\/apps\/owh-photo-helper#download$/)
  // The section itself, not somewhere near it: its top ends up just below the screen's
  const top = () => page.locator('#download').evaluate((e) => Math.round(e.getBoundingClientRect().top))
  await expect.poll(top, { timeout: 8000 }).toBe(32)
  await page.waitForTimeout(2500)
  expect(await top()).toBe(32)
})

test('an app in development has a page but nothing to download', async ({ page, request }) => {
  await page.goto('/apps/censly-expense-app')
  await expect(page).toHaveTitle('Censly Expense App | Outside Work Hours')
  await expect(page.locator('h1')).toHaveText('Censly Expense App')
  await expect(page.getByText('In development for Android and iOS')).toBeVisible()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/apps/censly-expense-app')
  await expect(page.getByRole('link', { name: /download|open app/i })).toHaveCount(0)
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/image\/upload\/c_pad,w_1200,h_630,[^/]+\/v\d+\/IMG_0829/)
  expect(ld).toMatchObject({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Censly Expense App', operatingSystem: 'Android, iOS' })
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
  expect((await request.get('/apps/censly-expense-app/download')).status()).toBe(404)
})

test('unknown apps are a 404', async ({ request }) => {
  expect((await request.get('/apps/unknown')).status()).toBe(404)
})

test('test-only apps never reach the real site', async ({ request }) => {
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('fixture-')
  expect((await request.get('/apps/fixture-desktop')).status()).toBe(404)
})
