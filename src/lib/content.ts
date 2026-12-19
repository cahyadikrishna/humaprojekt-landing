// The only module that reads the content collections. Pages depend on these functions,
// so moving the content to Sanity later changes this file and not the pages.
import { getCollection, getEntry, render } from 'astro:content'
import type { App, Work } from './app-schema'
import { publicPosts, type Post } from './posts'

export async function getApps(): Promise<App[]> {
  const entries = await getCollection('apps')
  return entries.map(({ id, data }) => ({ slug: id, ...data })).sort((a, b) => a.order - b.order)
}

export async function getWork(): Promise<Work[]> {
  return (await getCollection('work')).map(({ data }) => data).sort((a, b) => a.order - b.order)
}

// Newest first. Drafts and posts with a later date only show while developing.
export async function getPosts(): Promise<Post[]> {
  const posts = (await getCollection('blog')).map(({ id, data }) => ({ slug: id, ...data }))
  const apps = (await getApps()).map((app) => app.slug)
  for (const { slug, app } of posts)
    if (app && !apps.includes(app)) throw new Error(`Blog post "${slug}" is about "${app}", which is not an app`)
  return publicPosts(posts, new Date(), import.meta.env.DEV)
}

export async function renderPost(slug: string) {
  return (await render((await getEntry('blog', slug))!)).Content
}

// Every Material Symbol the app pages can show, so only those glyphs are downloaded.
// Names written directly in a component are listed here by hand.
export async function getSymbolNames(): Promise<string[]> {
  // Google Fonts wants them sorted
  return [...new Set(['home', 'apps', 'work', ...(await getApps()).map((app) => app.symbol)])].sort()
}
