# Working in this repo

- Static Astro 7 site. No React and no client router: Photo Helper's scripts assume a
  fresh page load on every navigation.
- **Two looks, never on the same page.** `src/layouts/BlueLayout.astro` loads the blue look
  (`src/styles/blue.css`, plain CSS, components in `src/components/blue/`). Photo Helper, in
  `src/apps/photo-helper/`, has its own layout and plain CSS.
- **Content access.** Pages read apps, work and posts through `src/lib/content.ts` only. The one
  exception is `src/apps/photo-helper/lib/site.ts`, which imports its JSON entry directly
  so that tests can load it outside Astro. Both are the seams for a later move to Sanity.
- `tests/fixtures/` holds fake apps and blog posts for testing their pages. They are only built
  with `APPS_FIXTURES=1` and must never reach `dist/`.
- Run `pnpm validate` before calling anything done.
- Design and plan: `docs/superpowers/`.
