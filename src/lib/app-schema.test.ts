import { describe, expect, it } from 'vitest'
import { appSchema, workSchema } from './app-schema'

const minimal = {
  name: 'Tiny',
  summary: 'A tiny app',
  description: 'A tiny app that does one thing.',
  order: 1,
  featured: false,
  status: 'in-development',
  platforms: ['macos'],
  symbol: 'bolt'
}
const download = { platform: 'macos', label: '.dmg', url: 'https://example.com/tiny-1.0.0.dmg', sizeBytes: 1000000 }
const released = { ...minimal, status: 'available', version: '1.0.0', downloads: [download] }

const messages = (entry: unknown) => {
  const r = appSchema.safeParse(entry)
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
}

describe('appSchema', () => {
  it('accepts the required fields alone and fills in empty lists', () => {
    expect(appSchema.parse(minimal)).toMatchObject({ screenshots: [], downloads: [], features: [], faq: [], customPage: false })
  })
  it('accepts a released app', () => expect(messages(released)).toEqual([]))

  it('rejects downloads without a version', () =>
    expect(messages({ ...released, version: undefined })).toEqual(['version: an app with downloads needs a version']))
  it('rejects downloads on an app in development', () =>
    expect(messages({ ...released, status: 'in-development' })).toEqual(['downloads: an app in development has no downloads']))
  it('rejects a featured app without a cover', () => {
    expect(messages({ ...minimal, featured: true })).toEqual(['cover: a featured app needs a cover'])
    expect(messages({ ...minimal, featured: true, cover: 'tiny.webp' })).toEqual([])
  })
  it('rejects the old showcase content', () => expect(messages({ ...minimal, showcase: {} })).toHaveLength(1))
  it('rejects a download for a platform the app does not list', () =>
    expect(messages({ ...released, downloads: [{ ...download, platform: 'windows' }] })).toEqual([
      'downloads.0.platform: not listed in platforms'
    ]))
  it('rejects two installers for one platform', () =>
    expect(messages({ ...released, downloads: [download, download] })).toEqual([
      'downloads.1.platform: one installer per platform'
    ]))
  it('rejects an unknown platform, a plain http URL and a misspelled field', () => {
    expect(messages({ ...minimal, platforms: ['amiga'] })).toHaveLength(1)
    expect(messages({ ...minimal, sourceUrl: 'http://example.com' })).toHaveLength(1)
    expect(messages({ ...minimal, sorceUrl: 'https://example.com' })).toHaveLength(1)
  })
})

describe('workSchema', () => {
  const work = { order: 1, title: 'Site', summary: 'A site', tags: ['Vue'], image: { src: 'https://example.com/a.webp', width: 10, height: 20 } }
  it('accepts a project with or without a public address', () => {
    expect(workSchema.safeParse(work).success).toBe(true)
    expect(workSchema.safeParse({ ...work, url: 'https://example.com' }).success).toBe(true)
  })
  it('needs either a screenshot or a drawing', () => {
    const { image, ...bare } = work
    expect(workSchema.safeParse({ ...bare, cover: 'tiny.webp' }).success).toBe(true)
    expect(workSchema.safeParse({ ...work, cover: 'tiny.webp' }).success).toBe(false)
    expect(workSchema.safeParse(bare).success).toBe(false)
  })
  it('rejects the old decoration fields', () =>
    expect(workSchema.safeParse({ ...work, gradientFrom: 'from-sky-500' }).success).toBe(false))
})
