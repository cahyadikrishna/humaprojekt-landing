import { expect, test } from '@playwright/test'
import { site } from '../../../src/apps/photo-helper/lib/site'

test.beforeEach(async ({ context }) => {
  // Never hit GitHub from tests
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'release page' }))
})

test('renders every section without console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.path)

  await expect(page.locator('h1')).toHaveText('Your client’s picks, copied in seconds.')
  await expect(page.locator('h1')).toHaveCount(1)
  for (const sel of ['header.nav', 'section.hero', '#how', '#features', '#formats', '#faq', '#download', 'footer.footer'])
    await expect(page.locator(sel)).toHaveCount(1)
  // No brand strip and no generic scroll reveals
  await expect(page.locator('.strip, .reveal')).toHaveCount(0)
  await expect(page.locator('.step')).toHaveCount(6)
  expect(errors).toEqual([])
})

test('download links lead to the download page', async ({ page }) => {
  await page.goto(site.path)
  const hrefs = await page.locator('a[data-download]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
  // nav 1, hero split 3, download split 3
  expect(hrefs.length).toBe(7)
  // Main buttons go to the page; only the other-platform links name an installer
  expect(hrefs.filter((h) => h === '/apps/owh-photo-helper/download').length).toBe(3)
  expect(hrefs.filter((h) => /^\/apps\/owh-photo-helper\/download#(macos|windows)$/.test(h!)).length).toBe(4)
})

test('JSON-LD parses and describes the app', async ({ page }) => {
  await page.goto(site.path)
  const raw = await page.locator('script[type="application/ld+json"]').textContent()
  const data = JSON.parse(raw!)
  const app = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'SoftwareApplication')
  expect(app).toMatchObject({ name: site.name, operatingSystem: 'macOS, Windows', softwareVersion: site.version })
  expect(app.publisher.name).toBe('Outside Work Hours')
  const faq = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage')
  await expect(page.locator('#faq details')).toHaveCount(faq.mainEntity.length)
})

test('no horizontal scroll', async ({ page }) => {
  await page.goto(site.path)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('typing into the hero runs the real matcher', async ({ page }) => {
  await page.goto(site.path)
  await page.getByRole('button', { name: 'Try it with your own numbers' }).click()
  const textarea = page.getByLabel('Try it: paste photo numbers')
  await expect(textarea).toBeFocused()
  await textarea.fill('3185\n9999')
  await expect(page.locator('#hero-app [data-k="summary"]')).toHaveText('2 numbers · 1 found · 1 not found')
  // The takeover keeps whichever format the demo was on; pick one explicitly
  await page.locator('#hero-app [data-k="format"] label', { hasText: 'Both' }).click()
  await expect(page.locator('#hero-app [data-k="copyLabel"]')).toHaveText('Copy 2 files · 35 MB')
  await page.locator('#hero-app [data-k="format"] label', { hasText: 'RAW only' }).click()
  await expect(page.locator('#hero-app [data-k="copyLabel"]')).toHaveText('Copy 1 file · 25 MB')
  await expect(page.getByRole('button', { name: 'Replay demo' })).toBeVisible()
})

test.describe('hero match list', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the demo list fits the window and nothing is clipped', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'the small-screen slice has no fixed height')
    await page.goto(site.path)
    const fits = await page.evaluate(() =>
      ['#hero-app .kp-rows', '#hero-app .kp-body'].map((sel) => {
        const el = document.querySelector(sel)!
        return el.scrollHeight <= el.clientHeight + 1
      })
    )
    expect(fits).toEqual([true, true])
  })

  test('a long list in the takeover scrolls', async ({ page }) => {
    await page.goto(site.path)
    await page.getByRole('button', { name: 'Try it with your own numbers' }).click()
    await page.getByLabel('Try it: paste photo numbers').fill(Array.from({ length: 12 }, (_, i) => 3181 + i).join('\n'))
    await expect(page.locator('#hero-app [data-k="summary"]')).toHaveText('12 numbers · 12 found')
    const rows = page.locator('#hero-app .kp-rows')
    await expect(rows.locator('.m-row')).toHaveCount(12)
    const last = rows.locator('.m-row').last()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport()
    const { overflowY, scrollable } = await rows.evaluate((el) => ({
      overflowY: getComputedStyle(el).overflowY,
      scrollable: el.scrollHeight > el.clientHeight
    }))
    // Desktop: a scrolling list; the small-screen slice simply grows
    if (scrollable) expect(overflowY).toBe('auto')
  })
})

test('between 640 and 700px wide the hero uses the slice and does not autoplay', async ({ browser }) => {
  for (const width of [640, 660, 690]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.goto(site.path)
    await page.locator('#demo').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1500)
    await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy')
    await expect(page.getByRole('button', { name: 'Play demo' })).toBeVisible()
    const gap = await page.evaluate(() => {
      const scaler = document.querySelector('[data-hero-scaler]')!.getBoundingClientRect()
      const win = document.querySelector('#hero-app')!.getBoundingClientRect()
      return scaler.height - win.height
    })
    expect(Math.abs(gap), `blank space at ${width}px`).toBeLessThan(2)
    await page.close()
  }
})

test('resizing across the breakpoint switches between slice and autoplay', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await page.goto(site.path)
  await page.locator('#demo').scrollIntoViewIfNeeded()
  await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Choose a source folder')
  await page.setViewportSize({ width: 600, height: 900 })
  await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy')
  await expect(page.getByRole('button', { name: 'Play demo' })).toBeVisible()
  await page.close()
})

test('step 4: only the destination radios are interactive', async ({ page }) => {
  await page.goto(site.path)
  const focusable = await page.locator('#step-4 .step-card').evaluate((card) =>
    [...card.querySelectorAll<HTMLElement>('a, button, input, textarea, select, [tabindex]')]
      .filter((el) => !el.closest('[inert]') && (el as HTMLInputElement).type !== 'hidden')
      .map((el) => `${el.tagName.toLowerCase()}:${(el as HTMLInputElement).type ?? ''}`)
  )
  expect(focusable).toEqual(['input:radio', 'input:radio'])
  await page.locator('#step-4 label', { hasText: 'Existing path' }).click()
  await expect(page.locator('#step-4 .kp-error')).toBeVisible()
})

test('no em dash anywhere a visitor can read it', async ({ page }, testInfo) => {
  const dashFree = async () => {
    const texts = await page.evaluate(() => [
      document.body.innerText,
      document.title,
      ...[...document.querySelectorAll('[placeholder], [aria-label]')].flatMap((el) => [el.getAttribute('placeholder') ?? '', el.getAttribute('aria-label') ?? '']),
      ...[...document.querySelectorAll('meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]')].map((m) => m.getAttribute('content') ?? '')
    ])
    for (const t of texts) expect(t).not.toContain('—')
  }
  await page.goto(site.downloadPath)
  await dashFree()
  await page.goto(site.path)
  await dashFree()
  if (testInfo.project.name === 'mobile') return
  await page.locator('#demo').scrollIntoViewIfNeeded()
  await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Done with issues', { timeout: 20000 })
  await dashFree()
})
