// The only module that reads the content collections. Pages depend on these functions,
// so moving the content to Sanity later changes this file and not the pages.
import { getCollection } from 'astro:content'
import type { App, Work } from './app-schema'

export async function getApps(): Promise<App[]> {
  const entries = await getCollection('apps')
  return entries.map(({ id, data }) => ({ slug: id, ...data })).sort((a, b) => a.order - b.order)
}

export async function getFeaturedApps(): Promise<App[]> {
  return (await getApps()).filter((app) => app.featured)
}

export async function getWork(): Promise<Work[]> {
  return (await getCollection('work')).map(({ data }) => data).sort((a, b) => a.order - b.order)
}

// Every Material Symbol the portfolio pages can show, so only those glyphs are downloaded.
// Names written directly in a component are listed here by hand.
export async function getSymbolNames(): Promise<string[]> {
  const apps = await getApps()
  const showcases = [...apps.flatMap((app) => app.showcase ?? []), ...(await getWork())]
  const names = [
    ...['home', 'apps', 'work'],
    ...apps.map((app) => app.symbol),
    ...showcases.flatMap((s) => [s.icon, ...s.featureCards.map((c) => c.icon), ...s.techCards.map((c) => c.icon)])
  ]
  // Google Fonts wants them sorted
  return [...new Set(names)].sort()
}
