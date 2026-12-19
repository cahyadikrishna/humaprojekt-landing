import { expect, test, type Page } from '@playwright/test'
import { apps, featured, work } from '../content'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

const sections = [...featured.map((a) => a.showcase!.title), ...work.map((w) => w.title)]
const link = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name, exact: true })
// Instant, so tests don't race the smooth scrolling
const showSection = (page: Page, i: number) =>
  page.locator('.snap-section').nth(i).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))

test('shows the person first, then the featured app, then other work', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.snap-section').first().locator('h1')).toHaveText('Cahyadi Krishna')
  await expect(page.locator('h2')).toHaveText(sections)
  for (const { name } of apps.filter((a) => !a.featured)) await expect(page.locator('body')).not.toContainText(name)
  await expect(page.locator('body')).not.toContainText('Kayana')
})

test('the featured app links to its page and to all apps', async ({ page }) => {
  await page.goto('/')
  const featured = page.locator('.snap-section', { has: page.getByRole('heading', { name: 'Photo Helper' }) })
  await expect(featured.getByRole('link', { name: 'View app' })).toHaveAttribute('href', '/apps/owh-photo-helper')
  await expect(featured.getByRole('link', { name: 'All apps' })).toHaveAttribute('href', '/apps')
})

test('the nav is three real links and follows the scroll', async ({ page }) => {
  await page.goto('/')
  const links = page.getByRole('navigation').getByRole('link')
  await expect(links).toHaveCount(3)
  await expect(link(page, 'Home')).toHaveAttribute('href', '/')
  await expect(link(page, 'Apps')).toHaveAttribute('href', '/apps')
  await expect(link(page, 'Work')).toHaveAttribute('href', '/#work')
  await expect(link(page, 'Home')).toHaveAttribute('aria-current', 'true')
  await showSection(page, featured.length + 1)
  await expect(link(page, 'Work')).toHaveAttribute('aria-current', 'true')
  await expect(link(page, 'Home')).not.toHaveAttribute('aria-current')
})

test('/#work opens on the first work section, also after going back', async ({ page }) => {
  await page.goto('/#work')
  const firstWork = page.getByRole('heading', { name: work[0].title })
  await expect(firstWork).toBeInViewport()
  await expect(link(page, 'Work')).toHaveAttribute('aria-current', 'true')
  await page.goto('/nope')
  await page.goBack()
  await expect(firstWork).toBeInViewport()
  await expect(link(page, 'Work')).toHaveAttribute('aria-current', 'true')
})

test('Back from another page returns to the section that was on screen', async ({ page }) => {
  await page.goto('/')
  await showSection(page, 1)
  const app = page.getByRole('heading', { name: 'Photo Helper' })
  await expect(app).toBeInViewport()
  await page.waitForTimeout(400)
  await page.goto('/nope')
  await page.goBack()
  await expect(app).toBeInViewport()
})

test('Back after following Work in the nav returns to the top', async ({ page }) => {
  await page.goto('/')
  await link(page, 'Work').click()
  await expect(page.getByRole('heading', { name: work[0].title })).toBeInViewport()
  await page.waitForTimeout(400)
  await page.goBack()
  await expect(page.locator('h1')).toBeInViewport()
  await expect(link(page, 'Home')).toHaveAttribute('aria-current', 'true')
  await page.goForward()
  await expect(page.getByRole('heading', { name: work[0].title })).toBeInViewport()
})

// Small laptops, a small phone, and a phone on its side
for (const [width, height] of [[1366, 625], [1280, 600], [375, 553], [320, 568], [844, 390]]) {
  test(`the nav never covers the app buttons at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await showSection(page, 1)
    const button = page.locator('.snap-section').nth(1).getByRole('link', { name: 'View app' })
    if (height < 500) await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const [b, nav] = [(await button.boundingBox())!, (await page.getByRole('navigation').boundingBox())!]
    expect(b.y).toBeGreaterThanOrEqual(0)
    expect(b.y + b.height).toBeLessThanOrEqual(nav.y)
    await button.click()
    await expect(page).toHaveURL(/\/apps\/owh-photo-helper$/)
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('every section is readable', async ({ page }) => {
    await page.goto('/')
    const reveals = page.locator('[data-reveal]')
    expect(await reveals.count()).toBe(sections.length * 2)
    for (const el of await reveals.all()) await expect(el).toHaveCSS('opacity', '1')
  })
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('nothing keeps moving, and content still appears', async ({ page }) => {
    await page.goto('/')
    for (let i = 0; i <= sections.length; i++) {
      await showSection(page, i)
      if (i > 0) await expect(page.locator('.snap-section').nth(i).locator('[data-reveal]').first()).toHaveCSS('opacity', '1')
    }
    // Short colour transitions may still finish; floating or looping motion never would
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length))
      .toBe(0)
  })
})

test('no console errors, no sideways scroll, no serious accessibility problems', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  for (let i = 0; i <= sections.length; i++) {
    await showSection(page, i)
    await page.waitForTimeout(150)
  }
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
  expect(errors).toEqual([])
})
