// Structured data for search engines. Leaves out anything the entry does not have.
import { appPath, canonicalUrl, downloadPath, PLATFORM_LABELS } from './app-paths'
import type { App } from './app-schema'
import { PERSON_ID } from './person'

export const PUBLISHER = 'Outside Work Hours'

export const appJsonLd = (app: App) => ({
  '@type': 'SoftwareApplication',
  name: app.name,
  description: app.description,
  operatingSystem: app.platforms.map((p) => PLATFORM_LABELS[p]).join(', '),
  url: canonicalUrl(appPath(app.slug)),
  ...(app.version && { softwareVersion: app.version }),
  ...(app.downloads.length && { downloadUrl: canonicalUrl(downloadPath(app.slug)) }),
  ...(app.status !== 'in-development' && { offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' } }),
  publisher: { '@type': 'Organization', name: PUBLISHER, founder: { '@id': PERSON_ID } }
})
