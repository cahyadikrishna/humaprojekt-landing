import { expect, test } from '@playwright/test'
import { apps } from '../content'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

test('/apps lists every app with its status and platforms', async ({ page }) => {
  await page.goto('/apps')
  await expect(page).toHaveTitle('Apps | Cahyadi Krishna')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/apps')
  await expect(page.getByText('Apps I build outside work hours, free to use.')).toBeVisible()

  const cards = page.locator('[data-app]')
  await expect(cards).toHaveCount(apps.length)
  const photoHelper = cards.nth(0)
  for (const text of ['01', 'Photo Helper', 'Available', 'macOS', 'Windows']) await expect(photoHelper.getByText(text, { exact: true })).toBeVisible()
  await expect(photoHelper.getByRole('link')).toHaveAttribute('href', '/apps/owh-photo-helper')
  const censly = cards.nth(1)
  for (const text of ['02', 'Censly Expense App', 'In development', 'Android', 'iOS']) await expect(censly.getByText(text, { exact: true })).toBeVisible()
  await expect(censly.getByRole('link')).toHaveAttribute('href', '/apps/censly-expense-app')

  await expect(page.getByRole('navigation').getByRole('link', { name: 'Apps', exact: true })).toHaveAttribute('aria-current', 'page')
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
})

test('an app in development has a page but nothing to download', async ({ page, request }) => {
  await page.goto('/apps/censly-expense-app')
  await expect(page).toHaveTitle('Censly Expense App | Outside Work Hours')
  await expect(page.locator('h1')).toHaveText('Censly Expense App')
  await expect(page.getByText('In development', { exact: true })).toBeVisible()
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
