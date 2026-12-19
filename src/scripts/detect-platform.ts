// Which desktop system a visitor is on, or null when none of the installers would run there.
export type DesktopPlatform = 'macos' | 'windows' | 'linux'

export function detectPlatform(ua: string, maxTouchPoints: number): DesktopPlatform | null {
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return null
  if (/Windows/i.test(ua)) return 'windows'
  // An iPad reports itself as a Mac, but no Mac has a touch screen
  if (/Macintosh|Mac OS X/i.test(ua)) return maxTouchPoints > 1 ? null : 'macos'
  if (/Linux|X11/i.test(ua)) return 'linux'
  return null
}
