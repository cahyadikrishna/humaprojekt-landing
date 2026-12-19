// Draws the two share images at 1200×630: the site's, from the home page's name, font and
// portrait, and Photo Helper's, from its /og page.
// Run after `pnpm build` (it serves dist/ with astro preview), then rebuild to ship it.
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const PORT = 4331
const APP = '/apps/owh-photo-helper'
const OUT = `public${APP}/og.png`
const HOME_OUT = 'public/og.png'
const server = spawn('pnpm', ['exec', 'astro', 'preview', '--ignore-lock', '--port', String(PORT)], { stdio: 'ignore' })

try {
  const origin = `http://localhost:${PORT}`
  const url = `${origin}${APP}/og`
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

  await page.goto(origin)
  await page.evaluate(async () => {
    const name = document.querySelector('h1').textContent
    const portrait = new Image()
    portrait.src = document.querySelector('.portrait img').src
    await portrait.decode()
    document.body.innerHTML = `<style>
      body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: var(--white); }
      .name { position: absolute; left: 56px; top: 44px; width: 560px; color: var(--blue);
        font-size: 138px; font-weight: 500; line-height: 0.92; letter-spacing: -0.06em; }
      .role { position: absolute; left: 62px; bottom: 56px; font-size: 34px; font-weight: 500; line-height: 1.25; }
      img { position: absolute; right: 0; bottom: 0; height: 630px; width: auto; }
    </style><p class="name"></p><p class="role">Fullstack developer in Bali</p>`
    document.querySelector('.name').textContent = name
    document.body.append(portrait)
    await document.fonts.ready
  })
  // One blue on white needs few colours, which keeps the file light
  await sharp(await page.screenshot()).png({ palette: true, colours: 16, dither: 0 }).toFile(HOME_OUT)
  await browser.close()
  console.log(`wrote ${OUT} and ${HOME_OUT}`)
} finally {
  server.kill()
}
