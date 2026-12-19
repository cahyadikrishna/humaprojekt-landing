import { expect, test } from '@playwright/test'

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

test('every icon on the page is in the icon font request', async ({ page }) => {
  for (const path of ['/apps', '/apps/censly-expense-app']) {
    await page.goto(path)
    const href = (await page.locator('link[href*="icon_names="]').getAttribute('href'))!
    const requested = new URL(href).searchParams.get('icon_names')!.split(',')
    const used = await page.locator('.material-symbols-outlined').allTextContents()
    expect(used.length).toBeGreaterThan(0)
    expect(used.filter((name) => !requested.includes(name))).toEqual([])
  }
})
