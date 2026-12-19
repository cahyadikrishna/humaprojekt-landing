import { expect, test, type Locator, type Page } from '@playwright/test'
import { CLIENT_LIST } from '../../../src/apps/photo-helper/lib/demo-fixture'
import { site } from '../../../src/apps/photo-helper/lib/site'

test.beforeEach(async ({ context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'release page' }))
})

const dashoffset = (l: Locator) => l.evaluate((p) => getComputedStyle(p).strokeDashoffset)
const center = (page: Page, sel: string) => page.locator(sel).evaluate((el) => el.scrollIntoView({ block: 'center' }))
// Proof that a draw ran, not just that the mark ends drawn (marks are drawn by default):
// the path carries a pm-draw animation and/or was sampled undrawn right after the trigger
const drawAnimations = (l: Locator) =>
  l.evaluate((p) => p.getAnimations().map((a) => (a as CSSAnimation).animationName).filter((n) => n === 'pm-draw').length)
const sampleUndrawn = (page: Page, sel: string) =>
  page.waitForFunction((s) => {
    const p = document.querySelector(s)
    return p && getComputedStyle(p).strokeDashoffset
  }, sel, { polling: 'raf' }).then((h) => h.jsonValue() as Promise<string>)
const finished = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))

test('hero: the pencil circles "picks", and the demo rows get their marks', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'small screens do not autoplay')
  await page.goto(site.path, { waitUntil: 'domcontentloaded' })
  const circle = page.locator('.hero .circled .pm path')
  // Sampled at once: still undrawn (it waits for the H1), and it carries the draw animation
  expect(parseFloat(await dashoffset(circle))).toBeGreaterThan(0)
  expect(await drawAnimations(circle)).toBe(1)
  await expect.poll(() => dashoffset(circle)).toBe('0px')
  await page.locator('#demo').scrollIntoViewIfNeeded()
  // The first match rows to appear draw their marks (sampled the frame they're inserted)
  expect(parseFloat(await sampleUndrawn(page, '#hero-app .m-row .pm-draw path'))).toBeGreaterThan(0)
  await expect(page.locator('#hero-app [data-k="status"]')).toHaveText('Ready to copy', { timeout: 10000 })
  for (const sel of ['found"] .pm-tick', 'missing"] .pm-strike', 'multiple"] .pm-circle']) {
    const marks = page.locator(`#hero-app .m-row[data-status="${sel}`)
    for (const m of await marks.all()) {
      await expect(m).toHaveClass(/pm-draw/)
      expect(await drawAnimations(m.locator('path'))).toBe(1)
    }
  }
  await expect(page.locator('#hero-app .m-row[data-status="found"] .pm-tick')).toHaveCount(5)
  await expect(page.locator('#hero-app .m-row[data-status="missing"] .pm-strike')).toHaveCount(1)
  await expect(page.locator('#hero-app .m-row[data-status="multiple"] .pm-circle')).toHaveCount(1)
  // The text stays: the marks never carry the meaning alone
  await expect(page.locator('#hero-app .m-row[data-status="missing"]')).toContainText('not found')
  await expect(page.locator('#hero-app [data-k="summary"]')).toHaveText('7 numbers · 5 found · 1 not found · 1 multiple')
})

test('each step plays its own state change once it is reached', async ({ page }) => {
  await page.goto(site.path)
  const numbers = page.locator('#step-numbers')
  await expect(numbers).toHaveValue('')
  await center(page, '#step-1')
  await expect(page.locator('#step-1')).toHaveClass(/is-playing/, { timeout: 5000 })
  // The ×2 circle draws after the chips: undrawn right after the play starts, with a draw
  const dupCircle = page.locator('#step-1 .s1-circle path')
  expect(parseFloat(await dashoffset(dupCircle))).toBeGreaterThan(0)
  expect(await drawAnimations(dupCircle)).toBe(1)
  await expect(numbers).toHaveValue(CLIENT_LIST, { timeout: 5000 })
  await expect(page.locator('#step-1 .chips li')).toHaveCount(7)
  await expect.poll(() => dashoffset(page.locator('#step-1 .s1-circle path')), { timeout: 8000 }).toBe('0px')

  await center(page, '#step-3')
  await expect(page.locator('#step-3 input[value="both"]')).toBeChecked({ timeout: 5000 })

  await center(page, '#step-4')
  await expect(page.locator('#step-4 [data-k="folder"]')).toHaveValue('Wedding-Rina', { timeout: 5000 })
  await expect(page.locator('#step-4 .kp-info')).toBeVisible()

  await center(page, '#step-5')
  await expect(page.locator('#step-5 [data-k="progress"]')).toHaveText('12 / 12 · 220 MB of 220 MB', { timeout: 10000 })
  // The answered dialog stays in place above the full bar
  await expect(page.locator('#step-5 .kp-dialog')).toHaveCSS('opacity', '1')

  await center(page, '#step-6')
  await expect.poll(() => page.locator('#step-6 .kp-stats dd').allTextContents(), { timeout: 5000 }).toEqual(['9', '3', '1', '0'])
})

test('step 3: the format toggle strikes and un-strikes the skipped files', async ({ page }) => {
  await page.goto(site.path)
  await center(page, '#step-3')
  await expect(page.locator('#step-3 input[value="both"]')).toBeChecked({ timeout: 5000 })
  const jpgs = page.locator('#step-3 li:not([data-keep~="raw"])')
  await page.locator('#step-3 label', { hasText: 'RAW only' }).click()
  for (const li of await jpgs.all()) {
    await expect.poll(() => dashoffset(li.locator('.s3-strike path'))).toBe('0px')
    await expect(li.locator('.is-skipped')).toBeVisible()
  }
  await page.locator('#step-3 label', { hasText: 'Both' }).click()
  for (const li of await page.locator('#step-3 li').all()) {
    await expect.poll(() => dashoffset(li.locator('.s3-strike path'))).toBe('1px')
    await expect(li.locator('.is-kept')).toBeVisible()
  }
})

// The play flips RAW only to Both 1200 ms after it starts. Both tests wait for the play
// and then 1500 ms, so the flip has had its chance either way.
test('step 3: a format the visitor picked is never overridden by the play', async ({ page }) => {
  await page.goto(site.path)
  await expect(page.locator('#step-3')).toHaveClass(/is-waiting/)
  await page.locator('#step-3 label', { hasText: 'JPG only' }).click()
  await center(page, '#step-3')
  await expect(page.locator('#step-3')).toHaveClass(/is-playing/, { timeout: 5000 })
  await page.waitForTimeout(1500)
  await expect(page.locator('#step-3 input[value="jpg"]')).toBeChecked()
})

test('step 3: untouched, the play does flip RAW only to Both (counter-check)', async ({ page }) => {
  await page.goto(site.path)
  await expect(page.locator('#step-3')).toHaveClass(/is-waiting/)
  await expect(page.locator('#step-3 input[value="raw"]')).toBeChecked()
  await center(page, '#step-3')
  await expect(page.locator('#step-3')).toHaveClass(/is-playing/, { timeout: 5000 })
  await page.waitForTimeout(1500)
  await expect(page.locator('#step-3 input[value="both"]')).toBeChecked()
})

test('step 6: Copy missing list really copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(site.path)
  await center(page, '#step-6')
  const button = page.locator('#step-6').getByRole('button', { name: 'Copy missing list' })
  await button.click()
  await expect(page.locator('#step-6 .kp-copied')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Not found (1): 9999')
  await expect(page.locator('#step-6 [data-copy-status]')).toHaveText('Missing list copied')
  await expect(page.locator('#step-6 [data-clip]')).toBeVisible()
  await expect(page.locator('#step-6 [data-clip]')).toHaveText('Clipboard: Not found (1): 9999')
  await expect.poll(() => dashoffset(page.locator('#step-6 .kp-copied-tick path'))).toBe('0px')
  // Resets so it can be pressed again
  await expect(page.locator('#step-6 .kp-copy-label')).toBeVisible({ timeout: 4000 })
})

test.describe('on a Mac', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' })

  test('split download: macOS first, the other platform behind ▾', async ({ page }) => {
    await page.goto(site.path)
    const main = page.locator('.hero .split > a[data-download]')
    // textContent holds both labels; the visible one follows the OS
    expect((await main.innerText()).trim()).toBe('Download for macOS')
    await page.locator('.hero .split-more').click()
    const menu = page.locator('#dl-alt-hero')
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: /Download for Windows/ }).click()
    await expect(page).toHaveURL(new RegExp(`${site.downloadPath}#windows$`))
  })
})

test.describe('on Windows', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' })

  test('the split button leads with Windows', async ({ page }) => {
    await page.goto(site.path)
    expect((await page.locator('.hero .split > a[data-download]').innerText()).trim()).toBe('Download for Windows')
    await page.locator('#download .split-more').scrollIntoViewIfNeeded()
    await page.locator('#download .split-more').click()
    await page.locator('#dl-alt-download').getByRole('link', { name: /Download for macOS/ }).click()
    await expect(page).toHaveURL(new RegExp(`${site.downloadPath}#macos$`))
  })
})

test('nav underlines the section in view', async ({ page }) => {
  await page.goto(site.path)
  await center(page, '#features')
  await expect(page.locator('.nav-links a[href="#features"]')).toHaveAttribute('data-active', '')
  await expect(page.locator('.nav-links a[href="#how"]')).not.toHaveAttribute('data-active')
})

// Round 2, F1: the loop around "picks" is complete and never clipped, at 1440, 390 and 360
test('hero circle: a complete loop around the whole word, inside its visible area', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'runs its own viewports')
  for (const width of [1440, 390, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: 2 })
    await page.goto(site.path)
    await finished(page)
    const svg = page.locator('.hero .circled .pm')
    // Fully drawn, and drawn in viewBox units (non-scaling-stroke broke the pathLength dash)
    expect(await svg.locator('path').evaluate((p) => [getComputedStyle(p).strokeDashoffset, getComputedStyle(p).vectorEffect])).toEqual(['0px', 'none'])
    // Not clipped: inside the viewport and inside every ancestor that clips
    const clipped = await svg.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const out: string[] = []
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push('viewport')
      for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const cs = getComputedStyle(a)
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
        const b = a.getBoundingClientRect()
        if (r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom) out.push(a.tagName + '.' + a.className)
      }
      // The loop surrounds the word
      const w = el.parentElement!.getBoundingClientRect()
      if (!(r.left < w.left && r.right > w.right && r.top < w.top && r.bottom > w.bottom)) out.push('does not surround the word')
      return out
    })
    expect(clipped, `${width}px`).toEqual([])
    // Red pencil pixels in all four edge bands of the loop: left, right, top and bottom
    const box = (await svg.boundingBox())!
    const png = await page.screenshot({ clip: box })
    const bands = await page.evaluate(async (b64) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, c.width, c.height).data
      const n = { left: 0, right: 0, top: 0, bottom: 0 }
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const k = (y * c.width + x) * 4
          if (!(d[k] > 150 && d[k + 1] < 110 && d[k + 2] < 110)) continue
          if (x < c.width * 0.2) n.left++
          if (x > c.width * 0.8) n.right++
          if (y < c.height * 0.25) n.top++
          if (y > c.height * 0.75) n.bottom++
        }
      return n
    }, png.toString('base64'))
    for (const [side, count] of Object.entries(bands)) expect(count, `${width}px ${side} band`).toBeGreaterThan(40)
    await page.close()
  }
})

// Round 2, F2 + F3: a step arrives (text, then the frame rises), then plays, once
test('a step reveals when reached, and plays only after the reveal and once 35% is visible', async ({ page }) => {
  await page.goto(site.path)
  await page.locator('#step-3').evaluate((el) => {
    const w = window as unknown as { log: [string, number][] }
    w.log = []
    new MutationObserver(() => w.log.push([el.className.replace(/astro-\S+|step/g, '').trim(), performance.now()])).observe(el, { attributeFilter: ['class'] })
  })
  const step = page.locator('#step-3')
  await expect(step).toHaveClass(/is-waiting/)
  await expect(step.locator('.step-card')).toHaveCSS('opacity', '0')
  // Only the copy and the top sliver of the frame in view: it arrives but doesn't play yet
  await step.locator('.step-card').evaluate((card) => {
    const top = card.getBoundingClientRect().top + scrollY
    scrollTo(0, top - innerHeight + card.getBoundingClientRect().height * 0.15)
  })
  await page.waitForTimeout(1500)
  await expect(step).toHaveClass(/is-revealing/)
  await expect(step).not.toHaveClass(/is-playing/)
  await expect(step.locator('.step-card')).toHaveCSS('opacity', '1')
  await expect(step.locator('input[value="raw"]')).toBeChecked()
  // Fully in view: it plays, once, and RAW only flips to Both
  await center(page, '#step-3')
  await expect(step).toHaveClass(/is-playing/)
  await expect(step.locator('input[value="both"]')).toBeChecked({ timeout: 4000 })
  const log = await page.evaluate(() => (window as unknown as { log: [string, number][] }).log)
  const states = log.map(([c]) => c.match(/is-(revealing|playing)/)?.[0]).filter(Boolean)
  expect([...new Set(states)]).toEqual(['is-revealing', 'is-playing'])
  const at = (s: string) => log.find(([c]) => c.includes(s))![1]
  expect(at('is-playing') - at('is-revealing')).toBeGreaterThanOrEqual(900)
  // No layout shift: the reveal is opacity and transform only
  expect(await page.evaluate(() => new Promise<number>((r) => {
    let sum = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number }[]) sum += e.value }).observe({ type: 'layout-shift', buffered: true })
    setTimeout(() => r(sum), 200)
  }))).toBeLessThan(0.01)
})

test('only the How-it-works steps reveal on scroll', async ({ page }) => {
  await page.goto(site.path)
  await expect.poll(() => page.locator('.is-waiting').count()).toBeGreaterThan(0)
  const waiting = await page.locator('.is-waiting').evaluateAll((els) => els.map((e) => e.id))
  expect(waiting.length).toBeGreaterThan(0)
  for (const id of waiting) expect(id).toMatch(/^step-\d$/)
  for (const id of ['features', 'formats', 'faq', 'download']) await expect(page.locator(`#${id} h2`)).toHaveCSS('opacity', '1')
})

// Review r1 #3: a deep link (or a restored scroll position) keeps that step's end state
test('a deep link to a step shows it in its end state, without resetting or replaying', async ({ page }) => {
  await page.goto(site.path + '#step-3')
  await page.waitForTimeout(800)
  const step = page.locator('#step-3')
  await expect(step).not.toHaveClass(/is-(waiting|revealing|playing)/)
  await expect(step.locator('input[value="both"]')).toBeChecked()
  await expect(step.locator('.step-card')).toHaveCSS('opacity', '1')
  // Steps further down still wait for the visitor
  await expect(page.locator('#step-6')).toHaveClass(/is-waiting/)
})

// Review r1 #5: tabbing into a waiting step shows it at once
test('focus inside a waiting step reveals it immediately', async ({ page }) => {
  await page.goto(site.path)
  const step = page.locator('#step-4')
  await expect(step).toHaveClass(/is-waiting/)
  // Tab from the last control before it, like a keyboard visitor
  await page.locator('#step-3 input[value="both"]').focus()
  await page.keyboard.press('Tab')
  await expect(step.locator('input:focus')).toHaveCount(1)
  await expect(step).toHaveClass(/is-instant/)
  await expect(step.locator('.step-card')).toHaveCSS('opacity', '1')
  await expect(step.locator('.step-card')).toHaveCSS('transform', 'none')
})

// Review r1 #4: with JS the live region announces the copy, so the visual line is hidden
test('step 6: the clipboard line is hidden from assistive tech only when JS announces', async ({ page }) => {
  await page.goto(site.path)
  await expect(page.locator('#step-6 [data-clip]')).toHaveAttribute('aria-hidden', 'true')
  await expect(page.locator('#step-6 [data-copy-status]')).toHaveAttribute('aria-live', 'polite')
})
