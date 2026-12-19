// Size limits for each page in dist/, counting only what that page loads from this site.
// Exits 1 when any limit is exceeded.
import { readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { gzipSync } from 'node:zlib'

const DIST = 'dist'
const KB = 1024
// Gzipped, per page
const PAGE = { js: 12 * KB, css: 20 * KB, html: 35 * KB }
// Raw, per file. The blue look loads Geist's whole weight range in one file.
const FONT = 40 * KB
const SITE_FONT = 120 * KB
const PUBLIC_IMAGE = 120 * KB
const GENERATED_IMAGE = 250 * KB

const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).slice(DIST.length + 1))
const read = (path) => readFileSync(join(DIST, path))
const gz = (data) => (data.length ? gzipSync(data, { level: 9 }).length : 0)
const fmt = (n) => `${(n / KB).toFixed(1)} KB`

let failed = 0
const check = (label, size, limit) => {
  if (size > limit) failed++
  console.log(`${size > limit ? 'FAIL' : 'ok  '} ${label.padEnd(64)} ${fmt(size).padStart(9)} / ${fmt(limit)}`)
}

const assets = (text) => [...text.matchAll(/\/_astro\/([\w./-]+\.(?:js|css|woff2?))/g)].map((m) => `_astro/${m[1]}`)
// Follows imports between scripts, which the HTML doesn't mention
const withImports = (path, seen = new Set()) => {
  if (seen.has(path)) return seen
  seen.add(path)
  for (const [, name] of read(path).toString().matchAll(/["']\.\/([\w.-]+\.js)["']/g)) withImports(`_astro/${name}`, seen)
  return seen
}

for (const page of files.filter((f) => f.endsWith('.html')).sort()) {
  const html = read(page).toString()
  const used = new Set(assets(html))
  const css = [...used].filter((f) => f.endsWith('.css'))
  for (const f of css) for (const font of assets(read(f).toString())) used.add(font)
  const js = new Set([...used].filter((f) => f.endsWith('.js')).flatMap((f) => [...withImports(f)]))

  const inline = (tag) =>
    [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`, 'g'))]
      .filter(([, attrs]) => !/ld\+json|\ssrc=/.test(attrs))
      .map(([, , body]) => body)
      .join('\n')
  const total = (list) => [...list].reduce((n, f) => n + gz(read(f)), 0)

  check(`${page} JS`, total(js) + gz(inline('script')), PAGE.js)
  check(`${page} CSS`, total(css) + gz(inline('style')), PAGE.css)
  check(`${page} HTML`, gz(html), PAGE.html)
  const photoHelper = page.startsWith('apps/owh-photo-helper')
  for (const f of used) if (/\.woff2?$/.test(f)) check(`${page} font ${basename(f)}`, read(f).length, photoHelper ? FONT : SITE_FONT)
}

for (const f of files.filter((f) => ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.ico', '.svg'].includes(extname(f))))
  check(f, read(f).length, f.startsWith('_astro/') ? GENERATED_IMAGE : PUBLIC_IMAGE)

if (failed) {
  console.error(`\n${failed} size limit(s) exceeded`)
  process.exit(1)
}
