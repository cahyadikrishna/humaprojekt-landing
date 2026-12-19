// The real site's entries, so tests follow the content instead of repeating it
import { readdirSync, readFileSync } from 'node:fs'
import type { AppEntry, Work } from '../../src/lib/app-schema'

const load = <T extends { order: number }>(kind: string) => {
  const dir = new URL(`../../src/content/${kind}/`, import.meta.url)
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ slug: f.replace(/\.json$/, ''), ...(JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as T) }))
    .sort((a, b) => a.order - b.order)
}

export const apps = load<AppEntry>('apps')
export const work = load<Work>('work')
export const featured = apps.filter((a) => a.featured)
