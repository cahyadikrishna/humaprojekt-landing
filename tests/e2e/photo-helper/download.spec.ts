import { expect, test } from '@playwright/test'
import vercel from '../../../vercel.json' with { type: 'json' }
import { expectAccessible, expectNoSidewaysScroll } from '../helpers'

const DETAILS = '/apps/owh-photo-helper'

test('hides downloads and GitHub release links while unreleased', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(DETAILS)
  await expect(page.locator('#download')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /download|release notes/i })).toHaveCount(0)
  await expect(page.locator('main .page a[href*="github.com"]')).toHaveCount(0)
  await expectNoSidewaysScroll(page)
  await expectAccessible(page)
  expect(errors).toEqual([])
})

test('the page knows its own address and leads back to all apps', async ({ page }) => {
  await page.goto(DETAILS)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://www.cahyadikrishna.com${DETAILS}`)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://www.cahyadikrishna.com/apps/owh-photo-helper/og.png')
  await expect(page.getByRole('link', { name: 'All apps' })).toHaveAttribute('href', '/apps')
})

test('the hero button leads to how it works', async ({ page }) => {
  await page.goto(DETAILS)
  await page.locator('.hero').getByRole('link', { name: 'See how it works' }).click()
  await expect(page.locator('#how')).toBeInViewport()
})

// Vercel answers the old address; `astro preview` doesn't read vercel.json
test('the old download page forwards to the section', () => {
  expect(vercel.redirects).toContainEqual({ source: '/apps/:slug/download', destination: '/apps/:slug#download', permanent: true })
})

test('the share image composition stays out of search', async ({ page, request }) => {
  await page.goto(`${DETAILS}/og`)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('/og')
})
