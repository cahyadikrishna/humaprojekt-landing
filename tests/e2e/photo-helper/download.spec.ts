import { expect, test } from '@playwright/test'
import entry from '../../../src/content/apps/owh-photo-helper.json' with { type: 'json' }
import { formatSize } from '../../../src/lib/app-paths'
import { expectAccessible, expectNoSidewaysScroll, IPHONE_UA, MAC_UA, WINDOWS_UA } from '../helpers'

const DETAILS = '/apps/owh-photo-helper'
const DOWNLOAD = `${DETAILS}/download`

test('offers both installers with their own help, and asks for nothing', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(DOWNLOAD)
  await expect(page).toHaveTitle('Download Photo Helper | Outside Work Hours')
  await expect(page.locator('h1')).toHaveText('Download Photo Helper')
  const mac = page.locator('[data-installer="macos"]')
  await expect(mac.getByRole('link')).toHaveAttribute('href', entry.downloads[0].url)
  await expect(mac).toContainText(formatSize(entry.downloads[0].sizeBytes))
  await expect(mac).toContainText('Open Anyway')
  await expect(mac).not.toContainText('Run anyway')
  const win = page.locator('[data-installer="windows"]')
  await expect(win.getByRole('link')).toHaveAttribute('href', entry.downloads[1].url)
  await expect(win).toContainText(formatSize(entry.downloads[1].sizeBytes))
  await expect(win).toContainText('Run anyway')
  await expect(page.getByText(`Version ${entry.version}`, { exact: true })).toBeVisible()
  await expect(page.getByText(entry.installNote)).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: 'Release notes' })).toHaveAttribute('href', entry.releaseNotesUrl)
  await expect(page.locator('input')).toHaveCount(0)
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
  await page.goto(`${DOWNLOAD}#windows`)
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

test('both pages know their own address and lead back to all apps', async ({ page }) => {
  for (const path of [DETAILS, DOWNLOAD]) {
    await page.goto(path)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://www.cahyadikrishna.com${path}`)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://www.cahyadikrishna.com/apps/owh-photo-helper/og.png')
    await expect(page.locator('header').getByRole('link', { name: 'All apps' })).toBeVisible()
    await expect(page.locator('header').getByRole('link', { name: 'All apps' })).toHaveAttribute('href', '/apps')
    await expect(page.locator('header').getByRole('link', { name: 'Photo Helper home' })).toHaveAttribute('href', DETAILS)
  }
})

test('the download page’s nav leads to sections of the details page', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'section links are hidden on small screens')
  await page.goto(DOWNLOAD)
  await page.locator('header').getByRole('link', { name: 'FAQ' }).click()
  await expect(page).toHaveURL(new RegExp(`${DETAILS}#faq$`))
  await expect(page.locator('#faq')).toBeInViewport()
})

test('the portfolio and Photo Helper share no stylesheet', async ({ request }) => {
  const assets = async (path: string) => [...(await (await request.get(path)).text()).matchAll(/\/_astro\/[^"' ]+\.css/g)].map((m) => m[0])
  const portfolio = new Set([...(await assets('/')), ...(await assets('/apps'))])
  expect(portfolio.size).toBeGreaterThan(0)
  for (const path of [DETAILS, DOWNLOAD]) expect((await assets(path)).filter((a) => portfolio.has(a))).toEqual([])
})

test('the share image composition stays out of search', async ({ page, request }) => {
  await page.goto(`${DETAILS}/og`)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('/og')
})
