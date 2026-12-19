import { expect, test, type Page } from '@playwright/test'
import { work } from '../content'

const portrait = (page: Page) => page.getByRole('button', { name: 'Show the real photo' })
const photo = (page: Page) => page.locator('[data-photo]')
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)

test('hovering the portrait shows the real photo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no hover')
  await page.goto('/')
  await expect(photo(page)).toHaveCSS('opacity', '0')
  await portrait(page).hover()
  await expect(photo(page)).toHaveCSS('opacity', '1')
  await page.mouse.move(5, 5)
  await expect(photo(page)).toHaveCSS('opacity', '0')
})

test('a tap shows the real photo, a second tap hides it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only')
  await page.goto('/')
  await portrait(page).tap()
  await expect(photo(page)).toHaveCSS('opacity', '1')
  await portrait(page).tap()
  await expect(photo(page)).toHaveCSS('opacity', '0')
})

test('the portrait works from the keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(portrait(page)).toHaveAttribute('aria-pressed', 'false')
  await portrait(page).focus()
  await page.keyboard.press('Enter')
  await expect(portrait(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(photo(page)).toHaveCSS('opacity', '1')
})

test('hovering or choosing a project shows its screenshot', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones show the list alone')
  await page.goto('/')
  const image = (i: number) => page.getByAltText(`${work[i].title} screenshot`)
  await expect(image(0)).toBeVisible()
  await page.locator('#work li').nth(3).hover()
  await expect(image(3)).toBeVisible()
  await expect(image(0)).toBeHidden()
  await page.locator('#work input').nth(1).focus()
  await page.keyboard.press('ArrowDown')
  await expect(image(2)).toBeVisible()
  await expect(image(3)).toBeHidden()
})

test('the portrait prints once, then everything is still', async ({ page }) => {
  await page.goto('/')
  expect(await page.locator('[data-dots]').evaluate((e) => getComputedStyle(e).animationName)).toBe('print')
  await page.waitForTimeout(1500)
  expect(await running(page)).toBe(0)
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('nothing moves', async ({ page }) => {
    await page.goto('/')
    expect(await page.locator('[data-dots]').evaluate((e) => getComputedStyle(e).animationName)).toBe('none')
    expect(await running(page)).toBe(0)
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('the portrait and the first screenshot are there', async ({ page, isMobile }) => {
    await page.goto('/')
    await expect(page.locator('[data-dots]')).toBeVisible()
    await expect(portrait(page)).toHaveCount(0)
    if (!isMobile) await expect(page.getByAltText(`${work[0].title} screenshot`)).toBeVisible()
  })
})
