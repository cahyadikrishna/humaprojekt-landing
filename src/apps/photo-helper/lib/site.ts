// Photo Helper's facts, read from its entry in src/content/apps. Change names, versions and
// links there; components, copy, structured data and the share image all follow.
import entry from '../../../content/apps/owh-photo-helper.json' with { type: 'json' }
import { PUBLISHER } from '../../../lib/app-jsonld'
import { appPath, PLATFORM_LABELS } from '../../../lib/app-paths'
import { appSchema, type App } from '../../../lib/app-schema'

export type Platform = 'mac' | 'win'

const SLUG = 'owh-photo-helper'
export const app: App = { slug: SLUG, ...appSchema.parse(entry) }

// The short names used in markup and styles, and the ids used in the entry
export const PLATFORM_IDS = { mac: 'macos', win: 'windows' } as const

const platform = (key: Platform) => {
  const id = PLATFORM_IDS[key]
  if (!app.platforms.includes(id)) throw new Error(`${SLUG}.json has no ${id} platform`)
  return { id, label: PLATFORM_LABELS[id] }
}

export const site = {
  path: appPath(SLUG),
  name: app.name,
  publisher: PUBLISHER,
  tagline: app.summary,
  description: app.description,
  version: app.version,
  releaseNotesUrl: app.releaseNotesUrl,
  installNote: app.installNote,
  price: 'Free',
  platforms: { mac: platform('mac'), win: platform('win') },
  year: 2026
}
