// What an app or work entry may contain. Strict on purpose: a misspelled field fails the
// build instead of silently disappearing from the page.
import { z } from 'astro/zod'
import { PLATFORM_LABELS, type PlatformId } from './app-paths'

const platform = z.enum(Object.keys(PLATFORM_LABELS) as [PlatformId, ...PlatformId[]])
const httpsUrl = z.url({ protocol: /^https$/ })
// A full https URL or a file in public/
const asset = z.union([httpsUrl, z.string().startsWith('/')])

const featureCard = z.strictObject({
  icon: z.string(),
  title: z.string(),
  description: z.string(),
  iconBg: z.string(),
  iconColor: z.string(),
  position: z.string(),
  rotation: z.string()
})

const techCard = z.strictObject({
  icon: z.string(),
  label: z.string(),
  position: z.string(),
  rotation: z.string()
})

// A full-screen home page section. Colours, positions and rotations are Tailwind classes.
export const showcaseSchema = z.strictObject({
  display: z.enum(['mobile', 'desktop']),
  title: z.string(),
  subtitle: z.string(),
  tags: z.array(z.string()),
  accentColor: z.string(),
  accentGlow: z.string(),
  gradientFrom: z.string(),
  gradientTo: z.string(),
  icon: z.string(),
  contentImage: httpsUrl.optional(),
  featureCards: z.array(featureCard),
  techCards: z.array(techCard)
})

export const workSchema = showcaseSchema.extend({ order: z.number() })

export const appSchema = z
  .strictObject({
    name: z.string(),
    // One line, for lists
    summary: z.string(),
    // A sentence or two, for the details page and search results
    description: z.string(),
    order: z.number(),
    // Featured apps get a home page section, built from `showcase`
    featured: z.boolean(),
    status: z.enum(['available', 'beta', 'in-development']),
    platforms: z.array(platform).min(1),
    // Material Symbol shown when there is no icon
    symbol: z.string(),
    icon: asset.optional(),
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
    customPage: z.boolean().default(false),
    showcase: showcaseSchema.optional()
  })
  .superRefine((app, ctx) => {
    const fail = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
    if (app.downloads.length && !app.version) fail(['version'], 'an app with downloads needs a version')
    if (app.downloads.length && app.status === 'in-development')
      fail(['downloads'], 'an app in development has no downloads')
    if (app.featured && !app.showcase) fail(['showcase'], 'a featured app needs showcase content')
    app.downloads.forEach((d, i) => {
      if (!app.platforms.includes(d.platform)) fail(['downloads', i, 'platform'], 'not listed in platforms')
      if (app.downloads.findIndex((other) => other.platform === d.platform) < i)
        fail(['downloads', i, 'platform'], 'one installer per platform')
    })
  })

export type Showcase = z.infer<typeof showcaseSchema>
export type Work = z.infer<typeof workSchema>
export type AppEntry = z.infer<typeof appSchema>
export type App = AppEntry & { slug: string }
