import { expect, test } from '@playwright/test'
import { posts } from '../content'
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

test('there is no trace of the blog before the first post', async ({ page, request }) => {
  test.skip(posts.length > 0, 'the blog has posts')
  await page.goto('/')
  await expect(page.locator('#blog')).toHaveCount(0)
  expect(await page.locator('a[href*="blog"], link[rel=alternate]').count()).toBe(0)
  for (const path of ['/blog', '/rss.xml']) expect((await request.get(path)).status()).toBe(404)
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('/blog')
})

for (const post of posts)
  test(`/blog/${post.slug} reads well on any screen`, async ({ page }) => {
    await page.goto(`/blog/${post.slug}`)
    await expect(page.locator('h1')).toHaveText(post.title)
    await expectNoSidewaysScroll(page)
    await expectAccessible(page)
  })
