// Screenshots Photo Helper's /og page at 1200×630 into its share image.
// Run after `pnpm build` (it serves dist/ with astro preview), then rebuild to ship it.
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const PORT = 4331
const APP = '/apps/owh-photo-helper'
const OUT = `public${APP}/og.png`
const server = spawn('pnpm', ['exec', 'astro', 'preview', '--ignore-lock', '--port', String(PORT)], { stdio: 'ignore' })

try {
  const url = `http://localhost:${PORT}${APP}/og`
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(url)).ok) break
    } catch {}
    if (i > 50) throw new Error('preview server did not start')
    await new Promise((r) => setTimeout(r, 200))
  }
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.og').screenshot({ path: OUT })
  await browser.close()
  console.log(`wrote ${OUT}`)
} finally {
  server.kill()
}
