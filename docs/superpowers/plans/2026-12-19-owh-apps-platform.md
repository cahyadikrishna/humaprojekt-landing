# OWH Apps Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the portfolio into one static Astro site serving `/`, `/apps`, `/apps/<slug>` and `/apps/<slug>/download`, with Photo Helper moved in.

**Architecture:** The portfolio repo switches from Next.js to Astro in place. Apps and work are JSON content entries validated by one schema; list, standard details and download pages are generated from them. Photo Helper keeps its own page code in `src/apps/photo-helper/` and reads its facts from its entry.

**Tech Stack:** Astro 7, TypeScript, Tailwind 4 (portfolio look only), Vitest, Playwright, axe, pnpm, Vercel static hosting.

**Spec:** `docs/superpowers/specs/2026-12-19-owh-apps-platform-design.md`

## Global Constraints

- Canonical host `https://www.cahyadikrishna.com`. No trailing slashes. Every page static.
- No React, no client router, no email capture, no automatic download.
- Slugs: `owh-photo-helper`, `censly-expense-app`.
- Visible name "Photo Helper", publisher "Outside Work Hours". Home title stays `Cahyadi Krishna | Projects Portfolio`.
- Do not touch the desktop app, its app ID, or `cahyadikrishna/kayana-photo-helper-releases`.
- Current looks are kept. The portfolio and Photo Helper stylesheets never load on the same page.
- Do not list CyComp or any other private project.
- Photo Helper pages contain no em dash (an existing test enforces it).
- Work on `feat/owh-apps-platform`, branched from `docs/owh-apps-platform`. Nothing reaches `main` before Task 8.

Two refinements of the spec:

- `src/apps/photo-helper/lib/site.ts` imports its JSON entry directly instead of going through `content.ts`, because unit and Playwright tests import it outside Astro. It is the second, and only other, place to change for Sanity.
- Production has no standard app with installers yet, so test-only entries in `tests/fixtures/apps` exercise those pages in a separate build.

## Review Focus

- A phone or tablet visitor opens a download page → both installers are visible and neither is marked as theirs (iPads report themselves as Macs). Task 6.
- JavaScript is off → every home section is readable, not stuck at opacity 0. Task 4.
- Someone opens `/#work` directly or returns with Back → they land on the work section and the nav highlights Work. Task 4.
- An entry omits every optional field → no empty headings, broken images or dead buttons. Task 5.
- Someone types `/apps/` or `/apps/owh-photo-helper.html` → redirect to the clean URL, not a 404 or duplicate. Task 8, on the Vercel preview.

## File Structure

```
src/
  content.config.ts            collections `apps` and `work`
  content/{apps,work}/*.json   one file per entry
  lib/app-schema.ts            zod schemas and types
  lib/content.ts               the only reader of the collections
  lib/app-paths.ts             URL, label and size helpers (pure)
  layouts/SiteLayout.astro     portfolio look: head, nav, site.css
  components/site/             portfolio components
  apps/photo-helper/           components, layouts, lib, scripts, styles
  pages/index.astro, 404.astro, robots.txt.ts
  pages/apps/index.astro
  pages/apps/[slug]/{index,download}.astro
  pages/apps/owh-photo-helper/{index,download,og}.astro
  styles/site.css
tests/{fixtures/apps,e2e/site,e2e/photo-helper}/
scripts/{size-check,og,check-downloads}.mjs
```

---

### Task 1: Save the Photo Helper redesign

Runs in `~/.herdr/worktrees/kayana-photo-helper-landing/feat-alive-redesign`, not the portfolio repo.

**Produces:** a pushed commit on `feat/alive-redesign`. Its SHA is `REDESIGN_SHA` in Task 6.

- [ ] **Step 1:** Run `pnpm validate`. Expected: all pass. If something fails, still do Step 2 so the work is saved, record the failures, and fix them in Task 6.
- [ ] **Step 2:** Commit the 34 changed and 9 new files; confirm `dist/` and `test-results/` are not staged:

```bash
git add -A && git status --short
git commit -m "feat: pencil-mark redesign of the landing page"
git push -u origin feat/alive-redesign && git rev-parse HEAD
```

---

### Task 2: Replace Next.js with an Astro shell

**Files:**
- Create: `astro.config.mjs`, `vercel.json`, `.nvmrc`, `vitest.config.ts`, `tests/playwright.config.ts`, `src/lib/app-paths.ts`, `src/layouts/SiteLayout.astro`, `src/styles/site.css` (from `src/app/globals.css`), `src/pages/{index,404}.astro`, `src/pages/robots.txt.ts`, `public/favicon.svg` (from `src/app/icon.svg`)
- Modify: `package.json`, `tsconfig.json`, `postcss.config.mjs`, `.gitignore`, `README.md`, `AGENTS.md`
- Delete: `next.config.ts`, `next-env.d.ts`, `eslint.config.mjs`, `src/app/layout.tsx`, the five unused SVGs in `public/`. Keep `src/app/page.tsx` and `src/app/components/` as reference until Task 4.
- Test: `src/lib/app-paths.test.ts`, `tests/e2e/site/shell.spec.ts`

**Interfaces — Produces:**
- `SITE_URL: string`
- `type PlatformId = 'macos' | 'windows' | 'linux' | 'android' | 'ios' | 'web'`; `PLATFORM_LABELS: Record<PlatformId, string>` = macOS, Windows, Linux, Android, iOS, Web
- `appPath(slug: string): string`, `downloadPath(slug: string, platform?: PlatformId): string`
- `canonicalUrl(pathname: string): string`, `formatSize(bytes: number): string`
- `SiteLayout` props: `{ title: string; description: string; ogImage?: string; noindex?: boolean; jsonLd?: object; snap?: boolean }`

- [ ] **Step 1: Write the failing unit tests**

```ts
expect(appPath('x')).toBe('/apps/x')
expect(downloadPath('x')).toBe('/apps/x/download')
expect(downloadPath('x', 'windows')).toBe('/apps/x/download#windows')
for (const p of ['/apps/x', '/apps/x/', '/apps/x.html', '/apps/x/index.html'])
  expect(canonicalUrl(p)).toBe('https://www.cahyadikrishna.com/apps/x')
for (const p of ['/', '/index', '/index.html'])
  expect(canonicalUrl(p)).toBe('https://www.cahyadikrishna.com/')
expect(formatSize(203680209)).toBe('204 MB')
expect(formatSize(90227608)).toBe('90 MB')
```

- [ ] **Step 2: Swap the toolchain.** Remove every Next, React and ESLint package. Add `astro@^7.4.4`, `@astrojs/sitemap`, and dev packages `@astrojs/check`, `@playwright/test`, `@axe-core/playwright`, `vitest`. Keep `tailwindcss`, `@tailwindcss/postcss` and `typescript`. Set `"type": "module"` and `"engines": { "node": "22.x" }`. Scripts: `dev`, `build`, `preview`, `check` (`astro check`), `test` (`vitest run`), `e2e` (`playwright test -c tests/playwright.config.ts`), `validate` (check, test, build, e2e). `pnpm install` must leave only `pnpm-lock.yaml`.
- [ ] **Step 3: Run** `pnpm test`. Expected: FAIL, `app-paths` not found. Implement `src/lib/app-paths.ts`; expected: PASS.
- [ ] **Step 4: Configure Astro** with `site: SITE_URL`, `trailingSlash: 'never'`, `build: { format: 'file' }`, `prefetch: false`, `image.remotePatterns` for `res.cloudinary.com/dhtysfkix/**`, and a sitemap that excludes `/404` and any path ending `/og`. Copy the Photo Helper repo's font block and add Inter again as `--font-inter-site`, weights 300 to 900, so each look preloads only its own. `vercel.json` is that repo's file plus `"framework": "astro"`.
- [ ] **Step 5: Build the layout and styles.** `site.css` is `globals.css` with `--font-sans: var(--font-inter-site)` and Tailwind limited to portfolio sources: `@import "tailwindcss" source(none)` plus `@source` for `src/components/site`, `src/layouts`, `src/pages` and `src/content`. `SiteLayout` sets `lang="en"`, an inline script adding class `js` to `<html>`, the favicon, canonical, Open Graph and Twitter tags, the Material Symbols link, and the `snap-container` main only when `snap` is true. `index.astro` is a placeholder with the final title and an `h1` "Cahyadi Krishna".
- [ ] **Step 6: Write `shell.spec.ts`**, in `desktop` (1440×900) and `mobile` (Pixel 7) projects against `astro preview`:

```ts
await page.goto('/')
await expect(page).toHaveTitle('Cahyadi Krishna | Projects Portfolio')
await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://www.cahyadikrishna.com/')
expect((await request.get('/nope')).status()).toBe(404)
expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://www.cahyadikrishna.com/sitemap-index.xml')
```

- [ ] **Step 7:** Run `pnpm validate`. Expected: all pass.
- [ ] **Step 8:** Rewrite `README.md` (commands, adding an app, releasing a version) and replace the Next.js notes in `AGENTS.md` with the two-stylesheet rule and the `content.ts` rule. Commit: `feat: replace Next.js with an Astro shell`.

---

### Task 3: Content model and entries

**Files:**
- Create: `src/lib/app-schema.ts`, `src/content.config.ts`, `src/lib/content.ts`, `src/content/apps/{owh-photo-helper,censly-expense-app}.json`, `src/content/work/{lokerian,agung-bali,fundamental-codes,censly-gen,censly-fin,evisa}.json`, `scripts/check-downloads.mjs`
- Test: `src/lib/app-schema.test.ts`, `src/content/entries.test.ts`

**Interfaces:**
- Consumes: `PlatformId` from Task 2.
- Produces `appSchema`, `workSchema`, types `AppEntry`, `App = AppEntry & { slug: string }`, `Work`, `Showcase`, and from `content.ts`: `getApps(): Promise<App[]>` (by `order`), `getFeaturedApps(): Promise<App[]>`, `getWork(): Promise<Work[]>`.

```ts
type Showcase = { display: 'mobile' | 'desktop'; title: string; subtitle: string; tags: string[]
  accentColor: string; accentGlow: string; gradientFrom: string; gradientTo: string; icon: string
  contentImage?: string; featureCards: FeatureCard[]; techCards: TechCard[] }   // fields as in project-section.tsx
type Work = Showcase & { order: number }
type AppEntry = {
  name: string; summary: string; description: string; order: number; featured: boolean
  status: 'available' | 'beta' | 'in-development'; platforms: PlatformId[]   // at least one
  symbol: string            // Material Symbol, shown when there is no icon
  icon?: string; screenshots: { src: string; alt: string; width: number; height: number }[]   // default []
  version?: string; releaseNotesUrl?: string; installNote?: string
  downloads: { platform: PlatformId; label: string; url: string; sizeBytes: number }[]   // default []
  openUrl?: string; sourceUrl?: string
  features: { title: string; text: string }[]                                // default []
  faq: { q: string; a: string; install?: PlatformId }[]                      // default []
  customPage: boolean                                                        // default false
  showcase?: Showcase }
```

- [ ] **Step 1: Write failing schema tests.** A minimal valid entry parses. Each of these is rejected: downloads without `version`; `in-development` with downloads; `featured` without `showcase`; a download whose platform is missing from `platforms`; an unknown platform; an `http://` URL.
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL. Implement the strict schemas with `astro/zod`, so a misspelled field also fails. Expected: PASS.
- [ ] **Step 3: Write the entries.** Work entries copy their objects from `project-section.tsx` unchanged, ordered Lokerian, Agung Bali, Fundamental Codes, Censly Gen, Censly Fin, Evisa.

  `owh-photo-helper.json`: order 1, featured, `available`, macOS and Windows, `customPage: true`, version `1.0.2`, icon `/apps/owh-photo-helper/favicon.svg`. Description and FAQ come from the redesign's `site.ts` and `faq.ts`, with `${site.name}` written out and install answers marked `macos` or `windows`. `showcase` is the current Kayana section retitled "Photo Helper". `installNote`: "The app still installs as “Kayana Photo Helper”. It is the same app." Summary: "Copy your client’s picks from a photo list". Release notes: `https://github.com/cahyadikrishna/kayana-photo-helper-releases/releases/tag/v1.0.2`. Downloads, under `https://github.com/cahyadikrishna/kayana-photo-helper-releases/releases/download/v1.0.2/`:

  | platform | label | file | sizeBytes |
  |---|---|---|---|
  | macos | Universal .dmg | `photo-helper-1.0.2-universal.dmg` | 203680209 |
  | windows | .exe installer | `photo-helper-1.0.2-setup.exe` | 90227608 |

  `censly-expense-app.json`: order 2, not featured, `in-development`, Android and iOS, symbol `receipt_long`, no icon (the repo only has Expo's default), one screenshot from the current section's image, features taken from its two feature cards, summary "Mobile app expense tracker", sourceUrl `https://github.com/cahyadikrishna/censly-expense-app`.

- [ ] **Step 4: Test the real files.** `entries.test.ts` parses every JSON file with its schema and asserts the two app slugs, six work entries, and unique `order` values in each collection.
- [ ] **Step 5: Implement** `content.config.ts` (glob loaders; when `APPS_FIXTURES=1`, also load `tests/fixtures/apps`) and `content.ts`.
- [ ] **Step 6: Implement `check-downloads.mjs`.** For each download: the final response is 200, `content-length` equals `sizeBytes`, and the URL contains the version. Exit 1 on any mismatch. Add `check:downloads` and include it in `validate`.
- [ ] **Step 7:** Run `pnpm validate`. Expected: all pass, with two download URLs reported ok. Commit: `feat: add app and work content entries`.

---

### Task 4: Home page

**Files:**
- Create in `src/components/site/`: `Landing.astro`, `ShowcaseSection.astro`, `TechCards.astro`, `FeatureCards.astro`, `MobileMockup.astro`, `DesktopMockup.astro`, `BottomNav.astro`; `src/scripts/{reveal,home-nav}.ts`
- Modify: `src/pages/index.astro`, `src/styles/site.css`, `src/layouts/SiteLayout.astro`
- Delete: the rest of `src/app/`, including the unused `nav-header.tsx`
- Test: `tests/e2e/site/home.spec.ts`

**Interfaces:**
- Consumes: `getFeaturedApps`, `getWork`, `appPath`.
- Produces: `ShowcaseSection` props `{ item: Showcase; href?: string; id?: string }`; `BottomNav` props `{ current: 'home' | 'apps' }`.

- [ ] **Step 1: Capture the baseline.** With Playwright, screenshot all nine sections of `https://www.cahyadikrishna.com` at 1440×900 and 390×844 into the session scratchpad.
- [ ] **Step 2: Write failing tests:**
  - Section `h2`s in order: Photo Helper, Lokerian, Agung Bali Car Rental, Fundamental Codes, Censly Gen, Censly Fin, Evisa Landing & Dashboard.
  - The Photo Helper section links "View app" to `/apps/owh-photo-helper` and "All apps" to `/apps`. No "Kayana" or "Censly Expense App" text on the page.
  - The nav has exactly three links with accessible names: Home `/`, Apps `/apps`, Work `/#work`.
  - Opening `/#work`, and returning to it with Back, puts Lokerian in the viewport and `aria-current="true"` on Work.
  - JavaScript off: every section heading and mockup has computed opacity 1.
  - Reduced motion: no running animations after scrolling through the page.
  - No console errors, no sideways scroll, no serious or critical axe violations.
- [ ] **Step 3:** Run `pnpm e2e`. Expected: FAIL on the new tests.
- [ ] **Step 4: Port the components**, keeping class names and markup. `useState` visibility becomes a `data-visible` attribute that `reveal.ts` toggles at the same 0.15 threshold, and hidden start states apply only under `html.js`. Images use Astro's `Image`, with the profile photo prioritised. `id="work"` goes on the first work section. `home-nav.ts` sets `aria-current` from the snap container's scroll position. If axe flags existing contrast, change only the failing text colour and note it in the commit.
- [ ] **Step 5:** Run `pnpm e2e`. Expected: PASS. Compare with the Step 1 screenshots; only section order, the new title, the two links and the nav icons may differ.
- [ ] **Step 6:** Commit: `feat: move the portfolio home page to Astro`.

---

### Task 5: App list, standard details and standard download pages

**Files:**
- Create: `src/pages/apps/index.astro`, `src/pages/apps/[slug]/{index,download}.astro`, `src/components/site/{AppCard,StatusTag,PlatformTags,InstallerCard}.astro`, `src/scripts/detect-platform.ts`, `src/lib/app-jsonld.ts`, `tests/fixtures/apps/{fixture-desktop,fixture-web,fixture-minimal}.json`
- Modify: `tests/playwright.config.ts`, `package.json`
- Test: `src/scripts/detect-platform.test.ts`, `tests/e2e/site/apps.spec.ts`, `tests/e2e/fixtures/standard-pages.spec.ts`

**Interfaces — Produces:**
- `detectPlatform(ua: string, maxTouchPoints: number): 'macos' | 'windows' | 'linux' | null`
- `appJsonLd(app: App): object` (a `SoftwareApplication`)
- `InstallerCard` props `{ app: App; download: App['downloads'][number] }`, rendering `id={platform}` and `data-installer={platform}`

- [ ] **Step 1: Write failing unit tests for `detectPlatform`:** Mac with 0 touch points → `macos`; Mac with 5 (iPad) → `null`; iPhone → `null`; Android → `null`, although its user agent contains "Linux"; Windows → `windows`; desktop Linux → `linux`.
- [ ] **Step 2: Write failing page tests.**
  - `/apps`: two cards in order, numbered 01 and 02; Photo Helper shows Available, macOS, Windows; Censly Expense App shows In development, Android, iOS; each links to its details page.
  - `/apps/censly-expense-app` is 200 with no download or "Open app" link; its `/download` is 404; `/apps/unknown` is 404. Each page has its own title, description and canonical.
  - The production sitemap contains no `fixture-`.
  - Fixtures build: `fixture-desktop` (beta, macOS and Windows, `.example` URLs) has a working details → download path, with installer links matching its entry, version, size, release notes, and install help beside the matching installer. `fixture-web` shows "Open app" and has no `/download`. `fixture-minimal` (required fields only) has no empty `section`, no `img` and no "Features" or "FAQ" heading.
  - The download page marks the visitor's installer with `data-suggested`; with an iPhone user agent or JavaScript off, neither is marked and both are visible.
- [ ] **Step 3: Add the fixtures build.** Script `build:fixtures` is `APPS_FIXTURES=1 astro build --outDir dist-fixtures`; Playwright gets a `fixtures` project with its own preview server. `validate` builds fixtures first and the real site last. Ignore `dist-fixtures/`.
- [ ] **Step 4:** Run `pnpm test && pnpm e2e`. Expected: FAIL on the new tests.
- [ ] **Step 5: Implement the pages** in the portfolio look, as normally scrolling pages. `[slug]/index.astro` skips `customPage` entries; `[slug]/download.astro` skips those and any app without downloads. Section order on details: header, screenshots, features, FAQ, download. Titles: `Apps | Cahyadi Krishna`, `<name> | Outside Work Hours`, `Download <name> | Outside Work Hours`. Intro line on `/apps`: "Apps I build outside work hours, free to use."
- [ ] **Step 6:** Run `pnpm validate`. Expected: all pass, including axe on each new page. Commit: `feat: add app list, details and download pages`.

---

### Task 6: Move Photo Helper in

**Files:**
- Create: `src/apps/photo-helper/**` (from `REDESIGN_SHA`), `src/pages/apps/owh-photo-helper/{index,download,og}.astro`, `public/apps/owh-photo-helper/{favicon.svg,favicon.ico,apple-touch-icon.png,og.png}`, `scripts/og.mjs`, `tests/e2e/photo-helper/*.spec.ts`
- Leave behind: `DownloadDialog.astro`, `download-gate.ts`, `subscribe.ts`, `site-url.mjs`, `env.d.ts`, and that repo's 404 and robots pages
- Test: the moved suites, plus `tests/e2e/photo-helper/download.spec.ts`

**Interfaces:**
- Consumes: `downloadPath`, `appPath`, `canonicalUrl`, `formatSize`, `detectPlatform`, `appJsonLd`.
- Produces: `site` with its current shape, minus `releaseUrl`, plus `path`, `downloadPath`, `releaseNotesUrl` and `installNote`. `Platform` stays `'mac' | 'win'`, mapped from `macos` and `windows`.

- [ ] **Step 1: Copy the code** from `REDESIGN_SHA`: `src/{components,layouts,lib,scripts,styles}` into `src/apps/photo-helper/`, unit tests included. Run `pnpm test`. Expected: the matching, preview, results, status, demo and marks tests pass.
- [ ] **Step 2: Move the e2e suites.** Replace `goto('/')` with `goto('/apps/owh-photo-helper')`, and `/#step-3` likewise. Remove the email-dialog tests: "download asks for an email first…", "download dialog: padding clicks…", "the download dialog draws a tick…", and the dialog half of the axe takeover test. Change these:
  - "download links point at the release page" → all 7 `a[data-download]` start with `/apps/owh-photo-helper/download`.
  - The two split-button tests → the alternate link navigates to `/download#windows` on a Mac and `/download#macos` on Windows.
  - The no-JavaScript test → the main link's `href` is `/apps/owh-photo-helper/download`.
- [ ] **Step 3: Write failing tests in `download.spec.ts`:**
  - Both installer links equal the entry's URLs; "204 MB", "90 MB" and "Version 1.0.2" are visible; no `input` exists on the page.
  - The macOS card contains "Open Anyway", the Windows card contains "Run anyway", and the install note is visible.
  - Mac and Windows user agents each get the right `data-suggested`; an iPhone gets none; with JavaScript off both cards are visible.
  - Canonicals are the www URLs of each page. The header links back to `/apps`. No `/_astro` stylesheet is shared between `/` and either Photo Helper page.
  - The existing em dash check also covers the download page.
- [ ] **Step 4:** Run `pnpm e2e`. Expected: FAIL.
- [ ] **Step 5: Implement.** `site.ts` and `faq.ts` become adapters over the JSON entry, imported `with { type: 'json' }`. `DownloadButton` links to `downloadPath`, with the platform hash only on alternates. The logo links to `site.path` and the nav gains an "All apps" link to `/apps`. Icons and the share image resolve under `/apps/owh-photo-helper/`. `Seo.astro` uses `canonicalUrl` and `appJsonLd` and keeps the FAQ data. Publisher becomes "Outside Work Hours". The download page uses the Photo Helper layout, nav and footer.
- [ ] **Step 6: Correct the update claim** in `Download.astro` to: "The Mac build is universal for Apple Silicon and Intel. Windows updates itself; on a Mac, the app tells you when a new version is out."
- [ ] **Step 7:** Point `og.mjs` at the new route and output path, run it, and check the image by eye.
- [ ] **Step 8:** Run `pnpm validate`. Expected: all pass. Compare the details page with a local preview of `REDESIGN_SHA` at both sizes; only links, publisher and the corrected line may differ. Commit: `feat: move Photo Helper under /apps`.

---

### Task 7: Per-page budgets and link check

**Files:**
- Create: `scripts/size-check.mjs` (adapted from the Photo Helper repo), `tests/e2e/site/links.spec.ts`
- Modify: `package.json`

- [ ] **Step 1: Write `links.spec.ts`.** Starting from the sitemap, every internal link and its `#hash` target resolves, every canonical is unique and uses the www host, and the sitemap lists exactly `/`, `/apps`, both details pages and Photo Helper's download page. Run `pnpm e2e` and fix anything it finds.
- [ ] **Step 2: Make the size check per page.** For each HTML file in `dist`, total the JS, CSS and fonts that page references, plus its inline scripts. Gzip limits per page: JS 12 KB, CSS 20 KB, HTML 35 KB. Raw limits per file: Photo Helper fonts 40 KB, site font 120 KB, `public/` images 120 KB, generated images 250 KB. Print the page name on failure.
- [ ] **Step 3:** Add `size` to `validate` after `build`. Run `pnpm validate`. Expected: all pass. To prove the check works, set the JS limit to 0 temporarily, see exit code 1, then restore it. Commit: `test: check links and per-page budgets`.

---

### Task 8: Preview and release

Each outward step needs Cahyadi Krishna's word at that moment.

- [ ] **Step 1:** Push `feat/owh-apps-platform` and open a pull request. Confirm that Vercel builds it as Astro. If dashboard overrides for build command or output directory get in the way, ask Cahyadi Krishna to clear them.
- [ ] **Step 2: Check the preview.** All five pages return 200; `/nope` and `/apps/censly-expense-app/download` return 404; `/apps/` and `/apps/owh-photo-helper.html` redirect to their clean URLs; security headers are present; both installers download. If nested clean URLs fail on Vercel, switch to `build.format: 'directory'`, rerun `pnpm validate` and check again.
- [ ] **Step 3:** Cahyadi Krishna reviews the preview on desktop and phone.
- [ ] **Step 4:** On approval, merge. Repeat Step 2 on `https://www.cahyadikrishna.com`, and confirm that the apex domain still redirects to www.
- [ ] **Step 5:** If production is broken, promote the previous deployment in Vercel, then investigate.
- [ ] **Step 6:** Ask whether to archive `kayana-dev/photo-helper-landing`. Do not archive it unprompted.
