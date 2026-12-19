// @ts-check
import { defineConfig, fontProviders } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { SITE_URL } from './src/lib/app-paths.ts'

/** @param {string} path */
const listed = (path) => !path.endsWith('/404') && !path.endsWith('/og')

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  prefetch: false,
  markdown: { shikiConfig: { theme: 'github-light-high-contrast' } },
  integrations: [sitemap({ filter: (page) => listed(new URL(page).pathname.replace(/\/$/, '')) })],
  image: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/dhtysfkix/**' }]
  },
  // Geist is the blue look's (home page and blog). The other two share Inter: the app pages
  // use the whole weight range, Photo Helper three static weights. Each layout loads only its own.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Geist',
      cssVariable: '--font-geist',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Helvetica Neue', 'Arial', 'sans-serif']
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter-site',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif']
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: [500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif']
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Instrument Serif',
      cssVariable: '--font-instrument-serif',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif']
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Fragment Mono',
      cssVariable: '--font-fragment-mono',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-monospace', 'monospace']
    }
  ]
})
