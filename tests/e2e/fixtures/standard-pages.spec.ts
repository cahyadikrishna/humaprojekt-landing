// Standard pages, seen through the fake apps in tests/fixtures/apps
import { expect, test } from '@playwright/test'
import { expectAccessible, expectNoSidewaysScroll, IPHONE_UA, MAC_UA, WINDOWS_UA } from '../helpers'

const DOWNLOAD = '/apps/fixture-desktop#download'

test('details lead to the installers', async ({ page }) => {
  await page.goto('/apps/fixture-desktop')
  for (const name of ['Features', 'FAQ']) await expect(page.getByRole('heading', { name })).toBeVisible()
  await expect(page.getByText('Beta for macOS and Windows')).toBeVisible()
  // Install help stands next to its installer, once
  await expect(page.getByText('Mac warning?')).toHaveCount(1)
  await expect(page.locator('[data-installer="macos"]')).toContainText('Mac warning?')
  await expect(page.getByRole('link', { name: 'Source code' })).toHaveAttribute('href', 'https://fixture.example/source')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Download' }).first().click()
  await expect(page).toHaveURL(new RegExp(`${DOWNLOAD}$`))
})

test('the download section offers every installer with its own help', async ({ page }) => {
  await page.goto(DOWNLOAD)
  await expect(page.getByText('Version 2.3.4')).toBeVisible()
  await expect(page.getByText('A note to read before installing.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Release notes' })).toHaveAttribute('href', 'https://fixture.example/notes')
  const mac = page.locator('[data-installer="macos"]')
  await expect(mac.getByRole('link')).toHaveAttribute('href', 'https://fixture.example/app-2.3.4.dmg')
  await expect(mac).toContainText('12 MB')
  await expect(mac).toContainText('Open it from System Settings.')
  await expect(mac).not.toContainText('Run anyway')
  const win = page.locator('[data-installer="windows"]')
  await expect(win.getByRole('link')).toHaveAttribute('href', 'https://fixture.example/app-2.3.4.exe')
  await expect(win).toContainText('34 MB')
  await expect(win).toContainText('Choose Run anyway.')
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
})

for (const [device, userAgent, suggested] of [
  ['Mac', MAC_UA, ['macos']],
  ['Windows', WINDOWS_UA, ['windows']],
  ['iPhone', IPHONE_UA, []]
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ userAgent, hasTouch: device === 'iPhone' })
    test(`suggests ${suggested[0] ?? 'nothing'} and keeps every installer visible`, async ({ page }) => {
      await page.goto(DOWNLOAD)
      const found = await page.locator('[data-suggested]').evaluateAll((els) => els.map((el) => el.getAttribute('data-installer')))
      expect(found).toEqual(suggested)
      await expect(page.getByText('Suggested for you').filter({ visible: true })).toHaveCount(suggested.length)
      for (const card of await page.locator('[data-installer]').all()) await expect(card).toBeVisible()
    })
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('both installers are offered, none suggested', async ({ page }) => {
    await page.goto(DOWNLOAD)
    await expect(page.locator('[data-suggested]')).toHaveCount(0)
    for (const card of await page.locator('[data-installer]').all()) await expect(card.getByRole('link')).toBeVisible()
  })
})

test('an app with installers and a web version offers both', async ({ page }) => {
  await page.goto('/apps/fixture-desktop')
  await expect(page.getByRole('link', { name: 'Open app' }).first()).toHaveAttribute('href', 'https://fixture.example/web')
  await expect(page.getByRole('link', { name: 'Download' }).first()).toBeVisible()
})

test('a web app opens instead of downloading', async ({ page, request }) => {
  await page.goto('/apps/fixture-web')
  await expect(page.getByRole('link', { name: 'Open app' }).first()).toHaveAttribute('href', 'https://fixture.example/app')
  await expect(page.getByRole('link', { name: /download/i })).toHaveCount(0)
  expect((await request.get('/apps/fixture-web/download')).status()).toBe(404)
})

test('an entry with only the required fields leaves no empty parts', async ({ page }) => {
  await page.goto('/apps/fixture-minimal')
  await expect(page.locator('h1')).toHaveText('Fixture Minimal')
  await expect(page.getByRole('heading', { name: /Features|FAQ/ })).toHaveCount(0)
  await expect(page.locator('img')).toHaveCount(0)
  const empty = await page.locator('section').evaluateAll((els) => els.filter((el) => !el.textContent?.trim()).length)
  expect(empty).toBe(0)
})
