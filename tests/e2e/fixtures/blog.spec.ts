// The blog, seen through the fake posts in tests/fixtures/blog
import { expect, test } from '@playwright/test'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

const LONG = /^Pneumono/

test('the home page shows the latest posts between work and contact', async ({ page, isMobile }) => {
  await page.goto('/')
  expect(await page.locator('main > section').evaluateAll((s) => s.map((e) => e.id))).toEqual(['top', 'about', 'apps', 'work', 'blog', 'contact'])
  await expect(page.locator('#blog').getByRole('heading', { level: 3 })).toHaveText(['A public post', LONG])
  await expect(page.locator('#blog').getByRole('link', { name: 'Read all posts' })).toHaveAttribute('href', '/blog')
  const nav = page.getByRole('navigation')
  if (isMobile) await nav.getByText('Menu').click()
  expect(await nav.locator('a:visible').allTextContents()).toEqual(['About', 'Apps', 'Work', 'Blog', 'Contact'])
})

test('/blog lists the public posts, newest first', async ({ page }) => {
  await page.goto('/blog')
  await expect(page).toHaveTitle('Blog | Cahyadi Krishna')
  await expect(page.locator('main article h2')).toHaveText(['A public post', LONG])
  await expect(page.locator('link[rel=alternate]')).toHaveAttribute('href', '/rss.xml')
  await expectAccessible(page)
})

test('a post names its author and links onwards', async ({ page }) => {
  await page.goto('/blog')
  await page.getByRole('link', { name: 'A public post' }).click()
  await expect(page).toHaveURL(/\/blog\/public$/)
  await expect(page).toHaveTitle('A public post | Cahyadi Krishna')
  await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  for (const part of ['header', '#contact']) await expect(page.locator(part).first()).toHaveAttribute('lang', 'en')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('article time').first()).toHaveAttribute('datetime', '2026-11-01')
  await expect(page.locator('article').getByRole('link', { name: 'Cahyadi Krishna' })).toHaveAttribute('href', '/')
  await expect(page.locator('main').getByRole('link', { name: 'Fixture Desktop' })).toHaveAttribute('href', '/apps/fixture-desktop')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/blog/public')
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(ld).toMatchObject({ '@type': 'BlogPosting', inLanguage: 'id', author: { '@id': 'https://www.cahyadikrishna.com/#person' } })
  await expectAccessible(page)
})

test('drafts and future posts are nowhere', async ({ page, request }) => {
  for (const slug of ['draft', 'future']) expect((await request.get(`/blog/${slug}`)).status()).toBe(404)
  const feed = await (await request.get('/rss.xml')).text()
  expect([...feed.matchAll(/<link>([^<]*\/blog\/[^<]+)<\/link>/g)].map((m) => m[1])).toEqual([
    'https://www.cahyadikrishna.com/blog/public',
    'https://www.cahyadikrishna.com/blog/long-title'
  ])
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toMatch(/blog\/(draft|future)/)
  await page.goto('/blog')
  await expect(page.locator('body')).not.toContainText(/The (draft|future) post/)
})

for (const path of ['/', '/blog', '/blog/public', '/blog/long-title'])
  test(`${path} fits a 320px wide screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto(path)
    await expectNoSidewaysScroll(page)
    const cut = await page.locator('h1, h2, h3').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))
    expect(cut).toEqual([])
  })
