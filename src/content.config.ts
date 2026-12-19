import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { appSchema, workSchema } from './lib/app-schema'

// APPS_FIXTURES=1 adds fake apps that exercise the standard pages in tests
const apps = defineCollection({
  loader: glob({
    base: '.',
    pattern: ['src/content/apps/*.json', ...(process.env.APPS_FIXTURES === '1' ? ['tests/fixtures/apps/*.json'] : [])],
    generateId: ({ entry }) => entry.split('/').at(-1)!.replace(/\.json$/, '')
  }),
  schema: appSchema
})

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '*.json' }),
  schema: workSchema
})

export const collections = { apps, work }
