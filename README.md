# cahyadikrishna.com

Cahyadi Krishna's portfolio and the home of the Outside Work Hours (OWH) apps. A static
Astro site on Vercel. Requires Node 22 and pnpm.

```sh
pnpm install
pnpm exec playwright install chromium   # once, for the browser tests
pnpm dev
pnpm validate                           # every check; run before pushing
```

## Add an app

1. Create `src/content/apps/<slug>.json`. The file name becomes the URL, so treat it as
   permanent. `src/lib/app-schema.ts` documents and checks every field.
2. That gives you the `/apps` listing, a details page and, if it has `downloads`, a
   download page. `featured: true` also puts it in a large panel on the home page (needs a
   `cover`, a picture in `src/assets/home/`).
3. For pages of its own, set `customPage: true` and add `src/pages/apps/<slug>/index.astro`,
   plus `download.astro` if it has `downloads`. Photo Helper is the example.

## Release a new version of an app

Update `version`, `releaseNotesUrl` and each download's `url` and `sizeBytes` in its JSON
file, then run `pnpm check:downloads`.
