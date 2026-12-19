import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { appSchema, workSchema } from '../lib/app-schema'

const read = (dir: string) =>
  readdirSync(`src/content/${dir}`).map((file) => ({
    slug: file.replace(/\.json$/, ''),
    data: JSON.parse(readFileSync(`src/content/${dir}/${file}`, 'utf8'))
  }))
const unique = (list: unknown[]) => new Set(list).size === list.length

describe('content entries', () => {
  it('has the published slugs, all valid, in a clear order', () => {
    const apps = read('apps').map(({ slug, data }) => ({ slug, ...appSchema.parse(data) }))
    expect(apps.map((a) => a.slug)).toEqual(expect.arrayContaining(['censly-expense-app', 'owh-photo-helper']))
    expect(unique(apps.map((a) => a.order))).toBe(true)
  })
  it('has every page that a custom app promises', () => {
    for (const { slug, data } of read('apps').filter(({ data }) => data.customPage)) {
      expect(existsSync(`src/pages/apps/${slug}/index.astro`), slug).toBe(true)
      if (data.downloads?.length) expect(existsSync(`src/pages/apps/${slug}/download.astro`), slug).toBe(true)
    }
  })
  it('has valid work entries in a clear order', () => {
    const work = read('work').map(({ data }) => workSchema.parse(data))
    expect(work.length).toBeGreaterThan(0)
    expect(unique(work.map((w) => w.order))).toBe(true)
  })
})
