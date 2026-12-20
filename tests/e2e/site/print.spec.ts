// Things print in as they come into view, on every page in the blue look
import { expect, test, type Page } from '@playwright/test'

const PAGES = ['/', '/apps', '/apps/censly-expense-app', '/nope']
const waiting = (page: Page) => page.locator('[data-wait]')
const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0)

test('every page prints its first screen, and nothing in view stays hidden', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path)
    expect(await page.locator('.print').count(), path).toBeGreaterThan(0)
    expect(await page.locator('.print').first().evaluate((e) => getComputedStyle(e).animationName), path).toBe('print')
    await settled(page)
    const hidden = await waiting(page).evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().top < innerHeight).length)
    expect(hidden, path).toBe(0)
  }
})

test('what is further down waits, then prints once', async ({ page }) => {
  await page.goto('/')
  const title = page.locator('#work h2')
  await expect(title).toHaveAttribute('data-wait')
  await title.scrollIntoViewIfNeeded()
  await page.evaluate(() => scrollBy(0, 300))
  await expect(title).not.toHaveAttribute('data-wait')
  await settled(page)
  await page.evaluate(() => scrollTo(0, 0))
  await title.scrollIntoViewIfNeeded()
  await expect(title).not.toHaveAttribute('data-wait')
})

test('scrolling to the end leaves nothing waiting', async ({ page }) => {
  for (const path of [...PAGES, '/apps/owh-photo-helper']) {
    await page.goto(path)
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= height; y += 400) {
      await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y)
      // A busy browser reports what it sees late, so give each screen its time
      const hidden = () => waiting(page).evaluateAll((els) => els.filter((e) => {
        const { top, bottom } = e.getBoundingClientRect()
        return bottom > 0 && top < innerHeight
      }).length)
      await expect.poll(hidden, { message: `${path} at ${y}`, intervals: [50] }).toBe(0)
    }
    await expect(waiting(page), path).toHaveCount(0)
  }
})

test('tabbing to a link further down shows it', async ({ page }) => {
  await page.goto('/apps')
  const link = page.getByRole('link', { name: 'LinkedIn' })
  await link.focus()
  await settled(page)
  expect(await link.evaluate((e) => !e.closest('[data-wait]'))).toBe(true)
})

test('an app name carries over to its own page', async ({ page }) => {
  await page.goto('/apps')
  const name = await page.locator('[data-app="censly-expense-app"] h2').evaluate((e) => getComputedStyle(e).viewTransitionName)
  await page.goto('/apps/censly-expense-app')
  expect(name).not.toBe('none')
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).viewTransitionName)).toBe(name)
})

for (const [what, use] of [['reduced motion', { reducedMotion: 'reduce' }], ['no JavaScript', { javaScriptEnabled: false }]] as const)
  test.describe(`with ${what}`, () => {
    test.use(use)
    test('nothing waits', async ({ page }) => {
      for (const path of PAGES) {
        await page.goto(path)
        await expect(waiting(page)).toHaveCount(0)
      }
    })
  })

test('paper gets the whole page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#work h2')).toHaveAttribute('data-wait')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#work h2')).toHaveCSS('clip-path', 'none')
})
