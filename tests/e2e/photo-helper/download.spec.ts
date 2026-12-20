import { expect, test } from '@playwright/test'
import entry from '../../../src/content/apps/owh-photo-helper.json' with { type: 'json' }
import vercel from '../../../vercel.json' with { type: 'json' }
import { formatSize } from '../../../src/lib/app-paths'
import { expectAccessible, expectNoSidewaysScroll, IPHONE_UA, MAC_UA, WINDOWS_UA } from '../helpers'

const DETAILS = '/apps/owh-photo-helper'
const DOWNLOAD = `${DETAILS}#download`

test('offers both installers with their own help, and asks for nothing', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(DOWNLOAD)
  await expect(page.getByRole('heading', { name: 'Download', exact: true })).toBeInViewport()
  const mac = page.locator('[data-installer="macos"]')
  await expect(mac.getByRole('link')).toHaveAttribute('href', entry.downloads[0].url)
  await expect(mac).toContainText(formatSize(entry.downloads[0].sizeBytes))
  await expect(mac).toContainText('Open Anyway')
  await expect(mac).not.toContainText('Run anyway')
  const win = page.locator('[data-installer="windows"]')
  await expect(win.getByRole('link')).toHaveAttribute('href', entry.downloads[1].url)
  await expect(win).toContainText(formatSize(entry.downloads[1].sizeBytes))
  await expect(win).toContainText('Run anyway')
  await expect(page.locator('#download').getByText(`Version ${entry.version}`)).toBeVisible()
  await expect(page.getByText(entry.installNote)).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: 'Release notes' })).toHaveAttribute('href', entry.releaseNotesUrl)
  await expect(page.locator('#download input')).toHaveCount(0)
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
  expect(errors).toEqual([])
})

for (const [device, userAgent, suggested] of [
  ['Mac', MAC_UA, ['macos']],
  ['Windows', WINDOWS_UA, ['windows']],
  ['iPhone', IPHONE_UA, []]
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ userAgent, hasTouch: device === 'iPhone' })
    test(`suggests ${suggested[0] ?? 'nothing'}`, async ({ page }) => {
      await page.goto(DOWNLOAD)
      expect(await page.locator('[data-suggested]').evaluateAll((els) => els.map((el) => el.id))).toEqual(suggested)
      await expect(page.getByText('Suggested for you').filter({ visible: true })).toHaveCount(suggested.length)
      for (const card of await page.locator('[data-installer]').all()) await expect(card).toBeVisible()
    })
  })
}

test('following the link for the other system suggests that one', async ({ page }) => {
  await page.goto(`${DETAILS}#windows`)
  expect(await page.locator('[data-suggested]').evaluateAll((els) => els.map((el) => el.id))).toEqual(['windows'])
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('both installers are offered, none suggested', async ({ page }) => {
    await page.goto(DOWNLOAD)
    await expect(page.locator('[data-suggested]')).toHaveCount(0)
    for (const card of await page.locator('[data-installer]').all()) await expect(card.getByRole('link')).toBeVisible()
  })
})

test('the page knows its own address and leads back to all apps', async ({ page }) => {
  await page.goto(DETAILS)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://www.cahyadikrishna.com${DETAILS}`)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://www.cahyadikrishna.com/apps/owh-photo-helper/og.png')
  await expect(page.getByRole('link', { name: 'All apps' })).toHaveAttribute('href', '/apps')
})

test('the button at the top leads to the installers', async ({ page }) => {
  await page.goto(DETAILS)
  await page.locator('.hero').getByRole('link', { name: 'Download' }).click()
  await expect(page.getByRole('heading', { name: 'Download', exact: true })).toBeInViewport()
})

// Vercel answers the old address; `astro preview` doesn't read vercel.json
test('the old download page forwards to the section', () => {
  expect(vercel.redirects).toContainEqual({ source: '/apps/:slug/download', destination: '/apps/:slug#download', permanent: true })
})

test('the share image composition stays out of search', async ({ page, request }) => {
  await page.goto(`${DETAILS}/og`)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('/og')
})
