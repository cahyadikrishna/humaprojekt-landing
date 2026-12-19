# OWH apps platform: site structure

Status: draft, awaiting approval. Scope: structure only (step 1 of 4).

## Intent

cahyadikrishna.com becomes the front door for the apps Cahyadi Krishna builds and
gives away under the brand **Outside Work Hours (OWH)**, "Diluar Jam Kerja" in
Indonesian. It stays a personal site: the person comes first, the apps sit under
their name, and the app list doubles as a live portfolio of real products. The
presentation reference is getartcraft.com: a numbered app line-up with status and
platform tags, and a page per app.

The list will grow, so adding an app must be mostly a content change.

## Goals

- Serve `/`, `/apps`, `/apps/<slug>` and `/apps/<slug>/download` from one site.
- Move the portfolio and the Photo Helper page into it, keeping their current looks.
- Get visitors from an app page to the right installer without passing through GitHub.
- Leave clean places to attach a shared design system and Sanity.

## Non-goals

These are later tasks, in this order:

2. Visual revamp and shared design system, including page transitions and new animation.
3. Renaming the desktop app: product name, updater, releases repo, code signing.
4. Sanity.

Also out: accounts, payments, email capture, analytics, Indonesian translation.

## What would make this a failure

- The site reads as a faceless app store and the person disappears.
- Adding a second app requires copying Photo Helper's page code.
- Existing Photo Helper installs stop finding updates.
- The live portfolio is down or broken during the switch.

## Today

| | Portfolio | Photo Helper page |
|---|---|---|
| Repo | `cahyadikrishna/humaprojekt-landing` | `kayana-dev/photo-helper-landing` |
| Stack | Next.js 16, React 19, Tailwind 4 | Astro 7, static, plain CSS, almost no JS |
| Live | `www.cahyadikrishna.com` on Vercel; apex redirects to www | No deployment found; domain is a placeholder |
| Content | 8 projects hardcoded in `project-section.tsx` | `src/lib/site.ts`, `faq.ts`, `formats.ts` |
| Tests | None | Vitest, Playwright, axe, size budgets |

Two facts the move depends on:

- The newest Photo Helper design is **uncommitted**, in the worktree
  `~/.herdr/worktrees/kayana-photo-helper-landing/feat-alive-redesign`
  (34 changed files plus 9 new ones, dated 2 November 2026).
- Its email step stores nothing: no endpoint is set, so addresses are dropped.

## Approaches

- **A. One Astro site, one repo. Chosen.** Apps are content entries; pages are
  generated, and an app may bring its own details page. One design system, one Sanity
  setup. Trade-off: all app pages ship together.
- **B. A main site plus one site per app,** joined by Vercel routing. App pages are
  independent, but moving between sites is a full load from another project and the
  design system must be versioned across repos. Suits several teams, not one person.
- **Staying on Next.js** was also considered. Cahyadi Krishna's rule was "if Astro can do
  it, choose it". Astro supports the animation libraries and has an official Sanity
  integration, and moving the small portfolio costs less than rebuilding Photo Helper.

## Design

### Where it lives

The portfolio repo, keeping its history, its Vercel project and its domain. Next.js is
replaced by Astro on a branch. Repo and folder names stay as they are for now.

### Routes

| Route | Content |
|---|---|
| `/` | Intro → featured OWH apps → link to all apps → other work |
| `/apps` | Every app: number, name, one-line summary, status, platforms |
| `/apps/<slug>` | App details |
| `/apps/<slug>/download` | Installers, version, size, install help, release notes |
| 404, `/robots.txt`, sitemap | Site-wide |

The canonical host is `https://www.cahyadikrishna.com`, as today. No trailing slashes.
Slugs are permanent once published. `/apps/<slug>/download` exists only when an app has
installers. A web app gets an "Open app" link on its details page instead.

### Content model

Two Astro content collections with validated schemas. A bad entry fails the build.

**apps**, one file each; the file name is the slug:

- `name`, `summary`, `description`, `order`, `featured`
- `status`: `available`, `beta` or `in-development`
- `platforms`: any of `macos`, `windows`, `linux`, `android`, `ios`, `web`
- `icon`, `screenshots`
- `version`, `releaseNotesUrl`, and `downloads`: platform, label, direct URL, size
- `openUrl` for web apps, `sourceUrl` if open source
- `features` and `faq`; FAQ items can be marked as install help for a platform
- `customPage`: true when the app supplies its own details page

An app with downloads must have a version. An `in-development` app must have no downloads.

**work**: the fields the current showcase sections use, moved out of the component.

Pages read both through one module, `src/lib/content.ts`, and never import a collection
directly. That module is what changes when Sanity arrives.

### Details pages

- **Standard:** generated from the entry: header, screenshots, features, FAQ, download.
- **Custom:** a route file for that slug, for apps that deserve more. The standard route
  skips entries with `customPage`. Name, version, platforms and links still come from the
  entry, so `/apps`, the details page and the download page cannot disagree.

Photo Helper is custom. Its components, demo logic, scripts, styles and tests move to
`src/apps/photo-helper/`.

### Initial content

- **Apps:** `owh-photo-helper` (available, featured) and `censly-expense-app`
  (in development, standard page). Two entries prove both page types.
- **Other work:** Lokerian, Agung Bali Car Rental, Fundamental Codes, Censly Gen,
  Censly Fin, Evisa. Sections keep their existing design and order.
- **On the home page:** Photo Helper's section moves from fourth to first, because it is
  featured, and gains a link to its page. Censly Expense App moves from the home page to
  `/apps`, because it isn't featured.

Private projects such as CyComp are not listed until Cahyadi Krishna says so.

### Naming during the transition

The page says "Photo Helper" by "Outside Work Hours". The installed app still calls
itself "Kayana Photo Helper", so the download page says so in one line. Download links use
the existing `kayana-photo-helper-releases` repo. Nothing in the desktop app, its app ID
or its update feed changes in this step.

### Download flow

1. Every download button on the details page goes to the download page.
2. The download page highlights the visitor's platform. All installers stay visible, and
   it works without JavaScript.
3. Clicking an installer downloads the file directly. There is no email step and no
   automatic download.
4. Install help for unsigned builds (Gatekeeper, SmartScreen) sits beside each installer.

The line claiming the app "updates itself" is corrected: that holds on Windows, while
macOS only notifies, because the build is unsigned.

For a new release, edit the entry's version, URLs and sizes. `pnpm check:downloads`
confirms that every URL responds and contains the stated version. It runs on demand and
in `validate`, not in the Vercel build, so a GitHub outage can't block a deploy.

### Navigation

The bottom nav becomes Home, Apps and Work, as real links. The Contact button does nothing
today, so it is removed until there is a destination for it. Photo Helper keeps its own
header and gains a link back to `/apps`.

### Styles

Both looks coexist until step 2. The portfolio layout loads Tailwind, Inter and Material
Symbols; the Photo Helper layout loads its own tokens and CSS. Neither stylesheet may load
on the other's pages. `/apps`, standard details pages and the standard download page use
the portfolio look. Photo Helper's download page uses the Photo Helper look.

### Rendering and JavaScript

Every page is static. Portfolio components become `.astro` files with small scripts for
scroll position and reveal; React is not needed yet. For step 2, prefer the browser's
native cross-page transitions over Astro's client router, because Photo Helper's scripts
assume a fresh page load. Sanity's click-to-edit preview will need server rendering on
preview routes only.

### SEO

Each page has its own title, description, canonical URL and share image. App details pages
carry `SoftwareApplication` data; Photo Helper also keeps its FAQ data. The home page keeps
its current title. The share-image generator is kept, unindexed and out of the sitemap.

## Testing

- Photo Helper's unit, accessibility, motion and size checks keep passing at the new path.
  Email-step tests are replaced by download-page tests.
- Every route returns 200, unknown slugs return 404, and an in-development app has no
  download page or button.
- Internal links resolve, canonicals use the www host, no page scrolls sideways.
- The portfolio is compared with the live site by screenshot, desktop and mobile.
- Size budgets apply per page, so one app cannot use up another's allowance.

## Rollout

1. Commit and push the Photo Helper redesign on its own branch, after running its tests.
   This comes first, because it exists in one place only.
2. Build on a branch of the portfolio repo. Set the framework to Astro in `vercel.json`,
   so production keeps building Next.js until the merge.
3. Check the Vercel preview, especially clean URLs and nested routes.
4. Cahyadi Krishna approves the preview; merge; check production.
5. If something is wrong, roll back to the previous Vercel deployment.
6. Archive `photo-helper-landing` later, only on Cahyadi Krishna's word.

## Decisions

**By Cahyadi Krishna:** person first, apps under their name; the URL scheme; the OWH
brand; Astro if capable; approach A; Sanity later; structure before visuals.

**Proposed, to confirm by approving this document:** dropping the email step; using the
uncommitted redesign; listing Censly Expense App as in development; removing Contact for
now; the "Photo Helper by Outside Work Hours" wording; the order of steps 2 to 4.

**Left to the builder:** file layout inside `src/`, component boundaries, how the demo code
is split, exact copy on `/apps` and the download page, test file organisation.
