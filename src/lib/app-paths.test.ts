import { describe, expect, it } from 'vitest'
import { appPath, canonicalUrl, downloadPath, formatSize } from './app-paths'

describe('app paths', () => {
  it('builds details and download URLs', () => {
    expect(appPath('x')).toBe('/apps/x')
    expect(downloadPath('x')).toBe('/apps/x/download')
    expect(downloadPath('x', 'windows')).toBe('/apps/x/download#windows')
  })
})

describe('canonicalUrl', () => {
  it.each(['/apps/x', '/apps/x/', '/apps/x.html', '/apps/x/index.html'])('cleans %s', (p) => {
    expect(canonicalUrl(p)).toBe('https://www.cahyadikrishna.com/apps/x')
  })
  it.each(['/', '/index', '/index.html'])('maps %s to the home page', (p) => {
    expect(canonicalUrl(p)).toBe('https://www.cahyadikrishna.com/')
  })
})

describe('formatSize', () => {
  it('rounds to whole megabytes, as GitHub and macOS count them', () => {
    expect(formatSize(203680209)).toBe('204 MB')
    expect(formatSize(90227608)).toBe('90 MB')
  })
})
