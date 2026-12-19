import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { appSchema, workSchema } from './lib/app-schema'
import { postSchema } from './lib/posts'

const fixtures = process.env.APPS_FIXTURES === '1'

// APPS_FIXTURES=1 adds the fake apps in tests/fixtures/, and swaps the posts for the fake ones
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
    pattern: fixtures ? 'tests/fixtures/blog/*.md' : 'src/content/blog/*.md',
    generateId: ({ entry }) => entry.split('/').at(-1)!.replace(/\.md$/, '')
  }),
  schema: postSchema
})

export const collections = { apps, work, blog }
