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
