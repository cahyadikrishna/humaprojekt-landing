# Working in this repo

- Static Astro 7 site. No React and no client router: Photo Helper's scripts assume a
  fresh page load on every navigation.
- **Two looks, never on the same page.** `src/layouts/SiteLayout.astro` loads the portfolio
  look (`src/styles/site.css`, Tailwind). `src/apps/photo-helper/` has its own layout and
  plain CSS.
- **Content access.** Pages read apps and work through `src/lib/content.ts` only. The one
  exception is `src/apps/photo-helper/lib/site.ts`, which imports its JSON entry directly
  so that tests can load it outside Astro. Both are the seams for a later move to Sanity.
- `tests/fixtures/apps` holds fake apps for testing the standard pages. They are only built
  with `APPS_FIXTURES=1` and must never reach `dist/`.
- Run `pnpm validate` before calling anything done.
- Design and plan: `docs/superpowers/`.
