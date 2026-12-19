// What an app or work entry may contain. Strict on purpose: a misspelled field fails the
// build instead of silently disappearing from the page.
import { z } from 'astro/zod'
import { PLATFORM_LABELS, type PlatformId } from './app-paths'

const platform = z.enum(Object.keys(PLATFORM_LABELS) as [PlatformId, ...PlatformId[]])
const httpsUrl = z.url({ protocol: /^https$/ })

export const workSchema = z
  .strictObject({
    order: z.number(),
    title: z.string(),
    summary: z.string(),
    // Not shown yet
    tags: z.array(z.string()).default([]),
    // A screenshot, or a drawing (a file in src/assets/home/) when the real thing shows private data
    image: z.strictObject({ src: httpsUrl, width: z.number(), height: z.number() }).optional(),
    cover: z.string().optional(),
    // Where the project lives, if it is public
    url: httpsUrl.optional()
  })
  .refine((work) => !work.image !== !work.cover, 'give either an image or a cover')

export const appSchema = z
  .strictObject({
    name: z.string(),
    // One line, for lists
    summary: z.string(),
    // A sentence or two, for the details page and search results
    description: z.string(),
    // What it's about or who it's for, in a word or two
    kind: z.string().optional(),
    // A square SVG in src/assets/icons/. Without one, the first letter of the name stands in.
    icon: z.string().optional(),
    order: z.number(),
    // Featured apps get a large panel on the home page, the others a row
    featured: z.boolean(),
    // A file in src/assets/home/: a featured app's window, or another app's drawing
    cover: z.string().optional(),
    status: z.enum(['available', 'beta', 'in-development']),
    platforms: z.array(platform).min(1),
    screenshots: z
      .array(z.strictObject({ src: httpsUrl, alt: z.string(), width: z.number(), height: z.number() }))
      .default([]),
    version: z.string().optional(),
    releaseNotesUrl: httpsUrl.optional(),
    // Something to know before installing, shown on the download page
    installNote: z.string().optional(),
    downloads: z
      .array(z.strictObject({ platform, label: z.string(), url: httpsUrl, sizeBytes: z.number().positive() }))
      .default([]),
    // Where a web app runs
    openUrl: httpsUrl.optional(),
    sourceUrl: httpsUrl.optional(),
    features: z.array(z.strictObject({ title: z.string(), text: z.string() })).default([]),
    // `install` marks an answer as install help for that platform
    faq: z.array(z.strictObject({ q: z.string(), a: z.string(), install: platform.optional() })).default([]),
    // The app has its own details page, and download page if it has downloads, in src/pages/apps/<slug>/
    customPage: z.boolean().default(false)
  })
  .superRefine((app, ctx) => {
    const fail = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
    if (app.downloads.length && !app.version) fail(['version'], 'an app with downloads needs a version')
    if (app.downloads.length && app.status === 'in-development')
      fail(['downloads'], 'an app in development has no downloads')
    if (app.featured && !app.cover) fail(['cover'], 'a featured app needs a cover')
    app.downloads.forEach((d, i) => {
      if (!app.platforms.includes(d.platform)) fail(['downloads', i, 'platform'], 'not listed in platforms')
      if (app.downloads.findIndex((other) => other.platform === d.platform) < i)
        fail(['downloads', i, 'platform'], 'one installer per platform')
    })
  })

export type Work = z.infer<typeof workSchema>
export type AppEntry = z.infer<typeof appSchema>
export type App = AppEntry & { slug: string }
