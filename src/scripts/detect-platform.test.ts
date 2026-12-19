import { describe, expect, it } from 'vitest'
import { detectPlatform } from './detect-platform'

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'

describe('detectPlatform', () => {
  it.each([
    ['a Mac', mac, 0, 'macos'],
    ['an iPad, which reports itself as a Mac', mac, 5, null],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148', 5, null],
    ['Android, which mentions Linux', 'Mozilla/5.0 (Linux; Android 15; Pixel 7) Chrome/130.0 Mobile', 5, 'android'],
    ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 0, 'windows'],
    ['a Windows laptop with a touch screen', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 10, 'windows'],
    ['desktop Linux', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0', 0, 'linux']
  ])('recognises %s', (_, ua, touch, expected) => {
    expect(detectPlatform(ua, touch)).toBe(expected)
  })
})
