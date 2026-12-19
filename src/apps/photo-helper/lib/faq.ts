// FAQ content: rendered as <details> and mirrored into FAQPage JSON-LD. Install answers
// also appear on the download page, next to the installer they belong to.
import { app, PLATFORM_IDS, type Platform } from './site'

export interface FaqItem {
  q: string
  a: string
  topic: 'general' | 'install'
  // Install answers are grouped under a small macOS / Windows header
  platform?: Platform
}

const platforms = Object.keys(PLATFORM_IDS) as Platform[]

export const faq: FaqItem[] = app.faq.map(({ q, a, install }) => ({
  q,
  a,
  topic: install ? 'install' : 'general',
  platform: platforms.find((p) => PLATFORM_IDS[p] === install)
}))
