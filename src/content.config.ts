import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { appSchema, workSchema } from './lib/app-schema'
import { postSchema } from './lib/posts'

const fixtures = process.env.APPS_FIXTURES === '1'

// APPS_FIXTURES=1 adds the fake apps and posts in tests/fixtures/
const apps = defineCollection({
  loader: glob({
    base: '.',
    pattern: ['src/content/apps/*.json', ...(fixtures ? ['tests/fixtures/apps/*.json'] : [])],
    generateId: ({ entry }) => entry.split('/').at(-1)!.replace(/\.json$/, '')
  }),
  schema: appSchema
})

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '*.json' }),
  schema: workSchema
})

const blog = defineCollection({
  loader: glob({
    base: '.',
    pattern: ['src/content/blog/*.md', ...(fixtures ? ['tests/fixtures/blog/*.md'] : [])],
    generateId: ({ entry }) => entry.split('/').at(-1)!.replace(/\.md$/, '')
  }),
  schema: postSchema
})

export const collections = { apps, work, blog }
