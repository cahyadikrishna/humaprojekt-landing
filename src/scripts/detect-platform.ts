import type { PlatformId } from '../lib/app-paths'

// Which system a visitor is on, or null when it has nothing to install from here.
export function detectPlatform(ua: string, maxTouchPoints: number): PlatformId | null {
  if (/iPhone|iPad|iPod/i.test(ua)) return null
  // Before Linux, which Android also mentions
  if (/Android/i.test(ua)) return 'android'
  if (/Windows/i.test(ua)) return 'windows'
  // An iPad reports itself as a Mac, but no Mac has a touch screen
  if (/Macintosh|Mac OS X/i.test(ua)) return maxTouchPoints > 1 ? null : 'macos'
  if (/Linux|X11/i.test(ua)) return 'linux'
  return null
}
