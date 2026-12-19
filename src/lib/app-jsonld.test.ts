import { expect, it } from 'vitest'
import { appJsonLd } from './app-jsonld'
import { appSchema } from './app-schema'
import { PERSON_ID } from './person'

it('links the publisher of an app to the person behind it', () => {
  const app = appSchema.parse({
    name: 'Tiny', summary: 'A tiny app', description: 'A tiny app.', order: 1, featured: false,
    status: 'beta', platforms: ['macos'], symbol: 'bolt'
  })
  expect(appJsonLd({ slug: 'tiny', ...app }).publisher).toEqual({
    '@type': 'Organization',
    name: 'Outside Work Hours',
    founder: { '@id': PERSON_ID }
  })
})
