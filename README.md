# cahyadikrishna.com

Cahyadi Krishna's portfolio and the home of the Outside Work Hours (OWH) apps. A static
Astro site on Vercel. Requires Node 22 and pnpm.

```sh
pnpm install
pnpm exec playwright install chromium webkit   # once, for the browser tests
pnpm dev
pnpm validate                           # every check; run before pushing
```

## Add an app

1. Create `src/content/apps/<slug>.json`. The file name becomes the URL, so treat it as
   permanent. `src/lib/app-schema.ts` documents and checks every field.
2. That gives you the `/apps` listing and a details page, with a download section if it has
   `downloads`. `featured: true` shows it as a large panel on the home page and needs
   a `cover`, a picture of its window in `src/assets/home/`. Other apps get a row there, where a
   `cover` is optional. On `/apps` all apps get the same card, with their `icon` and `kind`.
3. For a page of its own, set `customPage: true` and add `src/pages/apps/<slug>/index.astro`. Put
   `AppDownload` in it if the app has `downloads`. Photo Helper is the example.

## Release a new version of an app

Update `version`, `releaseNotesUrl` and each download's `url` and `sizeBytes` in its JSON
file, then run `pnpm check:downloads`.

## Publish a blog post

Create `src/content/blog/<slug>.md`. The file name becomes the URL, so treat it as permanent.

```md
---
title: The title
description: One or two sentences, for lists and search results.
date: 2026-12-19
---

The post, in Markdown.
```

`src/lib/posts.ts` documents the optional fields: `updated`, `app`, `draft` and `lang`. Drafts
and posts with a later date show in `pnpm dev` only. Merging deploys the site and the post goes
public with it. A post with a later date needs a new deploy on that day.

Until the first post is public, the site has no blog pages, feed or links to them, and the build
warns that the blog collection is empty.
