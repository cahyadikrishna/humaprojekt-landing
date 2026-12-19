// /rss.xml, once there is a public post
import rss from '@astrojs/rss'
import type { APIRoute } from 'astro'
import { SITE_URL } from '../lib/app-paths'
import { getPosts } from '../lib/content'
import { PERSON } from '../lib/person'
import { postPath } from '../lib/posts'

export async function getStaticPaths() {
  return (await getPosts()).length ? [{ params: { feed: 'rss' } }] : []
}

export const GET: APIRoute = async () =>
  rss({
    title: PERSON.name,
    description: `Posts by ${PERSON.name}.`,
    site: SITE_URL,
    trailingSlash: false,
    items: (await getPosts()).map((p) => ({ title: p.title, description: p.description, pubDate: p.date, link: postPath(p.slug) }))
  })
