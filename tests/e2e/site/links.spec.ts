import { expect, test } from '@playwright/test'
import { apps, posts } from '../content'

const SITE = 'https://www.cahyadikrishna.com'
const PAGES = ['/', '/apps', ...apps.flatMap((a) => [`/apps/${a.slug}`, ...(a.downloads?.length ? [`/apps/${a.slug}/download`] : [])]), ...(posts.length ? ['/blog', ...posts.map((p) => `/blog/${p.slug}`)] : [])]

// The pages are static, so one run covers every screen size
test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name === 'mobile'))

test('the sitemap lists exactly the public pages', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text()
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    expect(m[1].startsWith(SITE)).toBe(true)
    return m[1].slice(SITE.length) || '/'
  })
  expect(paths.sort()).toEqual([...PAGES].sort())
})

test('every internal link and its #target resolves, and every page has its own canonical', async ({ page, request }) => {
  const canonicals = new Set<string>()
  const links = new Map<string, string>()
  for (const path of PAGES) {
    await page.goto(path)
    canonicals.add((await page.locator('link[rel=canonical]').getAttribute('href'))!)
    const hrefs = await page.locator('a[href], link[rel~=icon], link[rel=apple-touch-icon]').evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href))
    const origin = new URL(page.url()).origin
    for (const href of hrefs) if (href.startsWith(origin)) links.set(href, path)
  }
  expect([...canonicals].sort()).toEqual(PAGES.map((p) => `${SITE}${p}`).sort())

  for (const [href, from] of links) {
    const { hash, pathname } = new URL(href)
    const response = await request.get(pathname, { maxRedirects: 0 })
    expect(response.status(), `${href}, linked from ${from}`).toBe(200)
    if (!hash) continue
    expect(await response.text(), `${href}, linked from ${from}`).toMatch(new RegExp(`\\bid="?${hash.slice(1)}["\\s>]`))
  }
})
