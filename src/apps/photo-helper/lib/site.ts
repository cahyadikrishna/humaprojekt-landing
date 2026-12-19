// Photo Helper's facts, read from its entry in src/content/apps. Change names, versions and
// links there; components, copy, structured data and the share image all follow.
import { z } from 'astro/zod'
import entry from '../../../content/apps/owh-photo-helper.json' with { type: 'json' }
import { PUBLISHER } from '../../../lib/app-jsonld'
import { appPath, downloadPath, formatSize, PLATFORM_LABELS } from '../../../lib/app-paths'
import { appSchema, type App } from '../../../lib/app-schema'

export type Platform = 'mac' | 'win'

const SLUG = 'owh-photo-helper'
export const app: App = { slug: SLUG, ...appSchema.parse(entry) }

// The short names used in markup and styles, and the ids used in the entry
export const PLATFORM_IDS = { mac: 'macos', win: 'windows' } as const

const installer = (platform: Platform) => {
  const id = PLATFORM_IDS[platform]
  const download = app.downloads.find((d) => d.platform === id)
  if (!download) throw new Error(`${SLUG}.json has no ${id} download`)
  return { id, label: PLATFORM_LABELS[id], file: download.label, url: download.url, size: formatSize(download.sizeBytes) }
}

// These pages show them unconditionally, so a missing one stops the build
const required = z.object({ version: z.string(), releaseNotesUrl: z.string(), installNote: z.string() }).parse(app)

export const site = {
  path: appPath(SLUG),
  downloadPath: downloadPath(SLUG),
  name: app.name,
  publisher: PUBLISHER,
  tagline: app.summary,
  description: app.description,
  ...required,
  price: 'Free',
  releasesUrl: required.releaseNotesUrl.replace(/\/tag\/.*$/, ''),
  platforms: { mac: installer('mac'), win: installer('win') },
  year: 2026
}
