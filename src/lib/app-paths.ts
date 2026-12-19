// URL, label and size helpers shared by pages, components, scripts and tests.
export const SITE_URL = 'https://www.cahyadikrishna.com'

export const PLATFORM_LABELS = {
  macos: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
  android: 'Android',
  ios: 'iOS',
  web: 'Web'
} as const

export type PlatformId = keyof typeof PLATFORM_LABELS

// "macOS, Windows and Linux"
export const platformList = (platforms: PlatformId[]) =>
  new Intl.ListFormat('en-GB').format(platforms.map((p) => PLATFORM_LABELS[p]))

const STATUS = { available: 'Available', beta: 'Beta', 'in-development': 'In development' } as const

// On a tag, next to the platforms
export const STATUS_LABELS = { ...STATUS, available: 'Out now' } as const

// "Beta for macOS and Windows"
export const availability = (app: { status: keyof typeof STATUS; platforms: PlatformId[] }) =>
  `${STATUS[app.status]} for ${platformList(app.platforms)}`

export const appPath = (slug: string) => `/apps/${slug}`

export const downloadPath = (slug: string, platform?: PlatformId) =>
  `${appPath(slug)}/download${platform ? `#${platform}` : ''}`

// Astro.url can carry .html, /index or a trailing slash depending on the build format
export const canonicalUrl = (pathname: string) => {
  const clean = pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/+$/, '')
  return `${SITE_URL}${clean || '/'}`
}

// Decimal megabytes, the same unit Finder and GitHub show
export const formatSize = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`
