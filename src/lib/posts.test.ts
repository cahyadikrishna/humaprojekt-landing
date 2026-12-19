import { describe, expect, it } from 'vitest'
import { formatDate, postJsonLd, postSchema, publicPosts } from './posts'

const post = (title: string, date: string, draft = false) => ({ title, date: new Date(date), draft })
const now = new Date('2026-12-20T03:00:00Z')
const titles = (list: { title: string }[]) => list.map((p) => p.title)

describe('publicPosts', () => {
  const posts = [post('old', '2026-01-01'), post('draft', '2026-02-01', true), post('future', '2027-01-01'), post('new', '2026-12-01')]
  it('keeps published posts, newest first', () => expect(titles(publicPosts(posts, now, false))).toEqual(['new', 'old']))
  it('keeps everything while developing', () =>
    expect(titles(publicPosts(posts, now, true))).toEqual(['future', 'new', 'draft', 'old']))
  it('has nothing to show for no posts', () => expect(publicPosts([], now, false)).toEqual([]))
  it('publishes when the day starts in Bali, not in London', () => {
    const today = [post('today', '2026-12-20')]
    expect(publicPosts(today, new Date('2026-12-19T15:59:00Z'), false)).toHaveLength(0)
    expect(publicPosts(today, new Date('2026-12-19T16:00:00Z'), false)).toHaveLength(1)
  })
})

describe('postSchema', () => {
  const entry = { title: 'A post', description: 'About it.', date: '2026-12-01' }
  it('fills in the defaults', () => expect(postSchema.parse(entry)).toMatchObject({ draft: false, lang: 'en' }))
  it('rejects a misspelled field', () => expect(postSchema.safeParse({ ...entry, darft: true }).success).toBe(false))
  it('rejects an unreadable date', () => expect(postSchema.safeParse({ ...entry, date: 'soon' }).success).toBe(false))
})

it('formats dates in the language of the post, whatever the computer’s time zone', () => {
  expect(formatDate(new Date('2026-12-01'), 'en')).toBe('1 December 2026')
  expect(formatDate(new Date('2026-12-01'), 'id')).toBe('1 Desember 2026')
})

it('describes a post for search engines, with the person as its author', () => {
  const data = postSchema.parse({ title: 'A post', description: 'About it.', date: '2026-12-01', updated: '2026-12-05' })
  expect(postJsonLd({ slug: 'a-post', ...data })).toMatchObject({
    '@type': 'BlogPosting',
    headline: 'A post',
    datePublished: '2026-12-01',
    dateModified: '2026-12-05',
    url: 'https://www.cahyadikrishna.com/blog/a-post',
    author: { '@type': 'Person', '@id': 'https://www.cahyadikrishna.com/#person', name: 'Cahyadi Krishna' }
  })
})
