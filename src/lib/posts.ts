// What a blog post may contain, and which posts are public.
import { z } from 'astro/zod'
import { canonicalUrl } from './app-paths'
import { personJsonLd } from './person'

export const postSchema = z.strictObject({
  title: z.string(),
  // One or two sentences, for lists and search results
  description: z.string(),
  // The day it goes public. A later day needs a new deploy on that day.
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  // The file name, without .json, of an app in src/content/apps/ that the post is about
  app: z.string().optional(),
  draft: z.boolean().default(false),
  lang: z.enum(['en', 'id']).default('en')
})

export type PostEntry = z.infer<typeof postSchema>
export type Post = PostEntry & { slug: string }

export const postPath = (slug: string) => `/blog/${slug}`

// Dates carry no time, so they are read as midnight UTC. A day starts 8 hours earlier in Bali.
const BALI = 8 * 60 * 60 * 1000

export const publicPosts = <T extends { draft: boolean; date: Date }>(posts: T[], now: Date, showDrafts: boolean): T[] =>
  posts
    .filter((p) => showDrafts || (!p.draft && p.date.getTime() <= now.getTime() + BALI))
    .sort((a, b) => b.date.getTime() - a.date.getTime())

export const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export const formatDate = (date: Date, lang: Post['lang']) =>
  new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(date)

export const postJsonLd = (post: Post) => ({
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.description,
  url: canonicalUrl(postPath(post.slug)),
  datePublished: isoDay(post.date),
  dateModified: isoDay(post.updated ?? post.date),
  inLanguage: post.lang,
  author: personJsonLd()
})
