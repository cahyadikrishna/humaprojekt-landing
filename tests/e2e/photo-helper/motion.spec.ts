import { expect, test } from '@playwright/test'
import { HOLD_AFTER_LOOP } from '../../../src/apps/photo-helper/lib/demo-machine'
import { CLIENT_LIST } from '../../../src/apps/photo-helper/lib/demo-fixture'
import { site } from '../../../src/apps/photo-helper/lib/site'

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('hero is settled, nothing animates, demo is opt-in', async ({ page }) => {
    await page.goto(site.path)
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1500)
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy')
    await expect(page.getByRole('button', { name: 'Play demo' })).toBeVisible()
    for (const n of [1, 2, 3, 4, 5, 6]) {
      await page.locator(`#step-${n}`).evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(500)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    await expect(page.locator('.strip, .reveal')).toHaveCount(0)
    // Every mark shows drawn, except hover-only ones and the ones bound to a state that
    // isn't on (a kept file's strike, the copied tick)
    const undrawn = await page.evaluate(() =>
      [...document.querySelectorAll<SVGPathElement>('.pm path')]
        .filter((p) => !p.closest('.fmt-ul, .s3-strike, .kp-copied-tick'))
        .filter((p) => getComputedStyle(p).strokeDashoffset !== '0px')
        .map((p) => p.parentElement!.getAttribute('class'))
    )
    expect(undrawn).toEqual([])
    // Every step shows at once: no reveal, nothing hidden or offset
    await expect(page.locator('.is-waiting, .is-revealing, .is-playing')).toHaveCount(0)
    for (const el of await page.locator('.step-copy, .step-card').all()) {
      await expect(el).toHaveCSS('opacity', '1')
      await expect(el).toHaveCSS('transform', 'none')
    }
    // End states, with no typing or counting
    await expect(page.locator('#step-numbers')).toHaveValue(CLIENT_LIST)
    await expect(page.locator('#step-3 input[value="both"]')).toBeChecked()
    await expect(page.locator('#step-4 [data-k="folder"]')).toHaveValue('Wedding-Rina')
    expect(await page.locator('#step-6 .kp-stats dd').allTextContents()).toEqual(['9', '3', '1', '0'])
    // Step 5's end state: the conflict answered (Skip existing), the copy at 12 / 12
    await expect(page.locator('#step-5 [data-k="progress"]')).toHaveText('12 / 12 · 220 MB of 220 MB')
    await expect(page.locator('#step-5 [data-frames]')).toHaveAttribute('data-phase', 'copy')
    await expect(page.locator('#step-5 .kp-dactions .kp-push')).toHaveCSS('opacity', '0.4')
  })

  test('a finished Play demo survives scrolling away and back', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(site.path)
    await page.getByRole('button', { name: 'Play demo' }).click()
    await expect(page.getByRole('button', { name: 'Replay demo' })).toBeVisible({ timeout: 30000 })
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(300)
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Done with issues')
    expect(errors).toEqual([])
  })

  test('Play demo steps through the beats', async ({ page }) => {
    await page.goto(site.path)
    await page.getByRole('button', { name: 'Play demo' }).click()
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Choose a source folder')
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Choose a destination', { timeout: 8000 })
  })
})

test('autoplay keeps looping after being paused during the end-of-loop hold', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'small screens do not autoplay')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.path)
  await page.locator('#demo').scrollIntoViewIfNeeded()
  const status = page.locator('#hero-app [data-k="status"]')
  await expect(status).toHaveText('Done with issues', { timeout: 20000 })
  // Leave during the 3 s hold, so the IntersectionObserver pauses the loop-restart timer
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(500)
  await page.locator('#demo').scrollIntoViewIfNeeded()
  await expect(status).not.toHaveText(/^Done/, { timeout: HOLD_AFTER_LOOP + 1000 })
  expect(errors).toEqual([])
})

test('small screens do not autoplay', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile')
  await page.goto(site.path)
  await page.locator('#demo').scrollIntoViewIfNeeded()
  await page.waitForTimeout(2500)
  await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy')
  await expect(page.getByRole('button', { name: 'Play demo' })).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('all content is visible and links work', async ({ page }) => {
    await page.goto(site.path)
    await expect(page.locator('.strip, .reveal')).toHaveCount(0)
    for (const id of ['how', 'features', 'formats', 'faq']) await expect(page.locator(`#${id}`)).toBeVisible()
    await expect(page.locator('#download')).toHaveCount(0)
    // Copy missing list needs JS: hidden, and the list is shown as text instead
    await expect(page.locator('#step-6 [data-copy-missing]')).toBeHidden()
    await expect(page.locator('#step-6 .clip')).toBeVisible()
    await expect(page.locator('#step-6 .clip')).toHaveText('Missing list: Not found (1): 9999')
    // The list is readable to screen readers too: the button that would announce it is hidden
    await expect(page.locator('#step-6 .clip')).not.toHaveAttribute('aria-hidden', /.*/)
    await expect(page.getByRole('main')).toContainText('Missing list: Not found (1): 9999')
    await expect(page.locator('#step-5 [data-k="progress"]')).toHaveText('12 / 12 · 220 MB of 220 MB')
    await expect(page.locator('.hero').getByRole('link', { name: 'Download' })).toHaveCount(0)
    await expect(page.locator('.hero').getByRole('link', { name: 'See how it works' })).toHaveAttribute('href', '#how')
    await expect(page.locator('#step-numbers')).toHaveValue(CLIENT_LIST)
    // Every step is visible as rendered, never waiting for a reveal
    for (const el of await page.locator('.step-copy, .step-card').all()) {
      await expect(el).toBeVisible()
      await expect(el).toHaveCSS('opacity', '1')
    }
    for (const id of ['how', 'features', 'formats', 'faq']) await expect(page.locator(`#${id} h2`)).toBeVisible()
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy')
    await expect(page.locator('#hero-app [data-k="summary"]')).toHaveText('7 numbers · 5 found · 1 not found · 1 multiple')
    await expect(page.locator('#step-6 .kp-dtitle')).toHaveText('Copy finished with issues')
  })
})

test('autoplay walks the hero through the app states', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'small screens show the settled state until Play demo')
  await page.goto(site.path)
  await page.locator('#demo').scrollIntoViewIfNeeded()
  const status = page.locator('#hero-app [data-k="status"]')
  await expect(status).toHaveText('Ready to copy', { timeout: 10000 })
  await expect(page.locator('#hero-app [data-k="summary"]')).toHaveText('7 numbers · 5 found · 1 not found · 1 multiple')
  await expect(status).toHaveText('Done with issues', { timeout: 20000 })
})
