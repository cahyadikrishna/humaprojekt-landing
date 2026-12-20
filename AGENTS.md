# Working in this repo

- Static Astro 7 site. No React and no client router: Photo Helper's scripts assume a
  fresh page load on every navigation.
- **One look.** Every page uses `src/layouts/BlueLayout.astro` (`src/styles/blue.css`, plain CSS,
  components in `src/components/blue/`). Photo Helper's page adds its own sections from
  `src/apps/photo-helper/`. The app window and step demos there (`app.css`, `tokens.css`) copy the
  desktop app as it is today, so they stay neutral with a red pencil until the app itself changes.
- **Motion.** In the blue look, give an element the class `print` and it prints in when it comes
  into view (`blue.css`, `src/scripts/print.ts`). Not for article text. Nothing may depend on it:
  without JavaScript, with reduced motion and on paper everything is simply there. An app's name
  has the same `view-transition-name` on every page, once per page, so it moves between them.
- **Content access.** Pages read apps, work and posts through `src/lib/content.ts` only. The one
  exception is `src/apps/photo-helper/lib/site.ts`, which imports its JSON entry directly
  so that tests can load it outside Astro. Both are the seams for a later move to Sanity.
- `tests/fixtures/` holds fake apps and blog posts for testing their pages. They are only built
  with `APPS_FIXTURES=1` and must never reach `dist/`.
- Run `pnpm validate` before calling anything done.
- Design and plan: `docs/superpowers/`.
