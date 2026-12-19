import { expect, test } from '@playwright/test'
import { PERSON } from '../../../src/lib/person'
import { apps, featured, posts, work } from '../content'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

test('says who this is and what to do next', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('Cahyadi Krishna')
  await expect(page.locator('#intro')).toHaveText(
    'I’m a fullstack developer based in Bali, currently working remotely for a Singapore company. Outside work hours, I design and build my own apps.'
  )
  await expect(page.getByRole('link', { name: 'See my apps' })).toHaveAttribute('href', '#apps')
  await expect(page.getByRole('link', { name: 'Email me' }).first()).toHaveAttribute('href', `mailto:${PERSON.email}`)
  for (const { label, url } of PERSON.profiles) await expect(page.locator('#contact').getByRole('link', { name: label })).toHaveAttribute('href', url)
  expect(await page.locator('main > section').evaluateAll((s) => s.map((e) => e.id))).toEqual(['top', 'about', 'apps', 'work', ...(posts.length ? ['blog'] : []), 'contact'])
})

test('the first screen holds the name, the intro and both buttons', async ({ page }) => {
  await page.goto('/')
  for (const el of [page.locator('h1'), page.locator('#intro'), page.getByRole('link', { name: 'See my apps' })])
    await expect(el).toBeInViewport({ ratio: 1 })
})

test('shows every app once, the featured ones in full', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#apps')
  await expect(section.getByRole('heading', { level: 3 })).toHaveText([...featured, ...apps.filter((a) => !a.featured)].map((a) => a.name))
  for (const app of apps) {
    const card = section.locator(`[data-app="${app.slug}"]`)
    await expect(card.locator(`a[href="/apps/${app.slug}"]`)).toHaveCount(1)
    if (!app.featured) await expect(card).toContainText(app.status === 'in-development' ? 'In development' : /Available|Beta/)
  }
  const photoHelper = section.locator('[data-app="owh-photo-helper"]')
  await expect(photoHelper.getByRole('link', { name: 'Download' })).toHaveAttribute('href', '/apps/owh-photo-helper/download')
  await expect(photoHelper.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/apps/owh-photo-helper')
  await expect(section.getByRole('link', { name: 'See all apps' })).toHaveAttribute('href', '/apps')
})

test('lists the other work in order', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#work').getByRole('heading', { level: 3 })).toHaveText(work.map((w) => w.title))
})

test('never shows an unreleased app’s screenshots', async ({ page }) => {
  await page.goto('/')
  const html = await page.content()
  const ids = apps.filter((a) => a.status === 'in-development').flatMap((a) => a.screenshots ?? []).map((s) => s.src.split('/').at(-1)!.replace(/\.\w+$/, ''))
  expect(ids.length).toBeGreaterThan(0)
  for (const id of ids) expect(html).not.toContain(id)
})

test('/#work opens on the work section, and Back returns there', async ({ page }) => {
  await page.goto('/#work')
  const heading = page.locator('#work h2')
  await expect(heading).toBeInViewport()
  await page.waitForTimeout(400)
  await page.goto('/nope')
  await page.goBack()
  await expect(heading).toBeInViewport()
})

test('tells search engines whose page this is', async ({ page }) => {
  await page.goto('/')
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(ld).toMatchObject({ '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: PERSON.name } })
})

test('the menu links to every section', async ({ page, isMobile }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation')
  if (isMobile) await nav.getByText('Menu').click()
  for (const [name, href] of [['About', '/#about'], ['Apps', '/#apps'], ['Work', '/#work'], ['Contact', '/#contact']])
    await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('href', href)
  await nav.getByRole('link', { name: 'Work', exact: true }).click()
  await expect(page.locator('#work h2')).toBeInViewport()
  if (isMobile) await expect(nav.getByRole('link', { name: 'Work', exact: true })).toBeHidden()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('the menu still opens', async ({ page, isMobile }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation')
    if (isMobile) await nav.getByText('Menu').click()
    await expect(nav.getByRole('link', { name: 'Apps', exact: true })).toBeVisible()
  })
})

for (const width of [320, 375, 768, 900, 1024, 1440, 1920])
  test(`fits a ${width}px wide screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expectNoSidewaysScroll(page)
    // Text may not run out of its own box either, which clipping would hide
    // (the folder tab has a drawn corner outside its box)
    const cut = await page.locator('h1, h2, h3, p:not(.tab), a').evaluateAll((els) => els.filter((e) => e.checkVisibility() && e.clientWidth && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    expect(cut).toEqual([])
  })

test('no console errors, no serious accessibility problems', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expectAccessible(page)
  expect(errors).toEqual([])
})

test('button labels stay on one line on the smallest phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  const lines = await page.locator('.button').evaluateAll((all) =>
    all.map((button) => {
      const text = document.createRange()
      text.selectNodeContents(button)
      return new Set([...text.getClientRects()].map((r) => r.top)).size
    })
  )
  expect(lines.length).toBeGreaterThan(0)
  expect(new Set(lines)).toEqual(new Set([1]))
})

test('Censly Fin shows a drawing instead of a screenshot', async ({ page }) => {
  await page.goto('/')
  const row = page.locator('#work li').filter({ hasText: 'Censly Fin' })
  await expect(row.locator('img')).toHaveCount(1)
  await expect(row.locator('img')).toHaveAttribute('src', /receipt/)
})

test('the project choices have a group name', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have no previews to choose')
  await page.goto('/')
  await expect(page.getByRole('radiogroup', { name: 'Projects' }).getByRole('radio')).toHaveCount(work.length)
})
