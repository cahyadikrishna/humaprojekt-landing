import { describe, expect, it } from 'vitest'
import { appSchema } from './app-schema'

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
  it('rejects a featured app without showcase content', () =>
    expect(messages({ ...minimal, featured: true })).toEqual(['showcase: a featured app needs showcase content']))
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
