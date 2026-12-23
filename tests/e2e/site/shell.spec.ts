import { expect, test } from '@playwright/test'
import { apps, posts } from '../content'
import { expectNoSidewaysScroll } from '../helpers'

test('home has its title and canonical URL', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Cahyadi Krishna, fullstack developer in Bali')
  await expect(page.locator('h1')).toHaveText('Cahyadi Krishna')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/')
})

test('home shares its own image', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://www.cahyadikrishna.com/og.png')
  const res = await request.get('/og.png')
  expect(res.status()).toBe(200)
  const png = await res.body()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
})

test('unknown pages return a 404 with a way home', async ({ page }) => {
  const res = await page.goto('/nope')
  expect(res!.status()).toBe(404)
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/')
})

test('robots.txt points at the sitemap', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Sitemap: https://www.cahyadikrishna.com/sitemap-index.xml'
  )
  expect((await request.get('/sitemap-index.xml')).status()).toBe(200)
})

test('no page asks other sites for anything', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (r) => !r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && outside.push(r.url()))
  for (const path of ['/', '/apps', '/apps/censly-expense-app', '/nope']) await page.goto(path, { waitUntil: 'networkidle' })
  expect(outside).toEqual([])
})

for (const path of ['/', '/apps', ...apps.map((a) => `/apps/${a.slug}`), '/blog', ...posts.map((p) => `/blog/${p.slug}`), '/e', '/nope'])
  test(`${path} fits the screen`, async ({ page }) => {
    await page.goto(path)
    await expectNoSidewaysScroll(page)
  })
