# Landing Redesign and Blog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page with layout A and add a blog that stays hidden until its first post.

**Architecture:** A third look, "blue", gets its own layout and plain CSS and serves `/` and `/blog`. `/apps` keeps `SiteLayout` and Tailwind. Content still comes only through `src/lib/content.ts`.

**Tech Stack:** Astro 7 static, plain CSS, Geist via Astro fonts (Fontsource), `@astrojs/rss`, Vitest, Playwright, axe.

**Spec:** `docs/superpowers/specs/2026-12-19-landing-redesign-design.md`. Layout: `design/landing.figcraft`, frames "A. Desktop" and "A. Phone".

## Global Constraints

- Colours: blue `#1046FF`, ink `#0A1A4A`, pale `#EAF0FF`, line `#B9CAFF`, muted `#4A5A8C`, white.
- Geist everywhere; monospace only inside the portrait image. Square corners, except app panels.
- Two looks never share a page: nothing from `site.css` or Photo Helper loads on `/` or `/blog`.
- No full-screen snapping. No endlessly running animation.
- Size limits as in `scripts/size-check.mjs`. Portrait files at most 120 KB each.
- The site must work from 320 px, by keyboard, without JavaScript and with reduced motion.
- No Censly screenshot on the home page. No placeholder posts in `dist/`.
- Commits and PR text carry no AI attribution. Nothing is pushed without the owner's word.

## Review Focus

1. No published posts: no Blog link, section, `/blog`, feed or sitemap entry (Task 4).
2. Touch screens have no hover: a tap on the portrait toggles the photo, a second tap undoes it (Task 3).
3. A long app or post title at 320 px wraps instead of overflowing (Tasks 2 and 4, fixtures).
4. `/#work` from the bottom bar on `/apps`, and Back after it, land in the right place (Task 2).
5. A post dated in the future or marked draft stays out of the production build (Task 4).

## Files

| File | Job |
|---|---|
| `src/lib/person.ts` | Name, email, profiles, intro facts; `personJsonLd()` |
| `src/lib/posts.ts` | Pure post rules: which are public, order, address |
| `src/layouts/BlueLayout.astro`, `src/styles/blue.css` | Head, font, tokens and base styles of the blue look |
| `src/components/blue/*.astro` | `Header`, `Portrait`, `AppPanel`, `AppRow`, `WorkList`, `PostList`, `Contact` |
| `src/scripts/{portrait,work-preview}.ts` | The two interactions |
| `src/assets/home/` | Portrait (dots, photo), Photo Helper window, receipt, dotted edge, island, flag |
| `src/pages/index.astro`, `src/pages/blog/[...slug].astro`, `src/pages/[feed].xml.ts` | Pages |

---

### Task 1: Blue look and art

**Files:** Create `person.ts`, `person.test.ts`, `BlueLayout.astro`, `blue.css`, `src/assets/home/*`. Modify `astro.config.mjs`, `design/source/art2.py`.

**Produces:**
- `PERSON: { name; email; jobTitle; profiles: { label: string; url: string }[] }`
- `personJsonLd(): object` with `@id` `https://www.cahyadikrishna.com/#person`
- `BlueLayout` props `{ title: string; description: string; ogImage?: string; ogType?: 'website' | 'article'; jsonLd?: object; lang?: 'en' | 'id' }`
- CSS variables `--blue --ink --pale --line --muted --white`, classes `.button`, `.button-outline`, `.wrap`

- [ ] **Step 1: Failing test** `person.test.ts`: `personJsonLd()` has `'@type': 'Person'`, name `Cahyadi Krishna`, the `@id` above, `url` the home page, and `sameAs` equal to the three profile URLs (`linkedin.com/in/cahyadikrishna`, `github.com/cahyadikrishna`, `instagram.com/cahyadikrishnaw`, all `https://www.` except GitHub). It must not contain the email.
- [ ] **Step 2:** `pnpm test person` fails: module not found. Write `person.ts`. Passes.
- [ ] **Step 3: Art.** Make `art2.py` take input and output paths as arguments and draw at 8 px per cell (1280 px wide, never resampled). Save WebP: `portrait-dots` lossless, `portrait-photo` quality 78 with the same size, `photo-helper-window` 1600 wide, `receipt`, `edge`. Fetch the island and Singapore flag SVGs from Google's Noto Emoji repository and record the licence in `src/assets/home/README.md`. Expected: every file at most 120 KB; look at the portrait at 788 px and 376 px.
- [ ] **Step 4: Layout.** Add Geist (variable, latin) as `--font-geist`. `BlueLayout` carries the same head tags as `SiteLayout`, without the icon font. `.button` is at least 44 px high with a visible focus ring on white and on blue.
- [ ] **Step 5:** `pnpm check && pnpm test && pnpm build` pass. Commit `feat: blue look, portrait art and person data`.

### Task 2: The home page

**Files:** Rewrite `src/pages/index.astro`, `tests/e2e/site/home.spec.ts`. Create the `blue/` components except `PostList`. Modify `app-schema.ts` with its test, `content.ts`, all `work/*.json`, `owh-photo-helper.json`, `app-jsonld.ts` with its test, `shell.spec.ts`. Delete `Landing`, `ShowcaseSection`, `DesktopMockup`, `MobileMockup`, `FeatureCards`, `TechCards`, `home-nav.ts`, `reveal.ts`, and `site.css` rules only they used.

**Produces:**
- `workSchema`: `{ order: number; title: string; summary: string; tags: string[]; image: { src: httpsUrl; width: number; height: number }; url?: httpsUrl }`
- `appSchema`: no `showcase`; new `cover?: string`, a file name in `src/assets/home/`; a featured app must have one.
- `Header` props `{ links: { label: string; href: string }[] }`; `Contact` takes none. Both are reused by the blog.

- [ ] **Step 1: Failing schema tests:** a featured app without `cover` fails at path `cover`; `showcase` is rejected as unknown; a work entry with `gradientFrom` is rejected.
- [ ] **Step 2: Failing page tests**, replacing the old file:

```ts
await expect(page.locator('h1')).toHaveText('Cahyadi Krishna')
await expect(page.locator('#intro')).toHaveText('I’m a fullstack developer based in Bali, currently working remotely for a Singapore company. Outside work hours, I design and build my own apps.')
await expect(page.getByRole('link', { name: 'See my apps' })).toHaveAttribute('href', '#apps')
await expect(page.getByRole('link', { name: 'Email me' }).first()).toHaveAttribute('href', `mailto:${PERSON.email}`)
expect(await page.locator('main > section').evaluateAll((s) => s.map((e) => e.id))).toEqual(['top', 'about', 'apps', 'work', 'contact'])
```

  Also: every app in `content.ts` appears once and links to its page; the featured app has "Download" to `/apps/owh-photo-helper/download` and "How it works" to its page; non-featured apps show their status; every work title appears in order; no image on the page comes from a Censly entry's `screenshots`; `/#work` opens on Work, and Back from `/nope` returns there; the Menu button opens the links on mobile with JavaScript off; no sideways scroll at 320, 375, 768, 1024, 1440 and 1920; no console errors; axe clean.
- [ ] **Step 3:** Run `pnpm test` and `pnpm build && pnpm e2e home`. The new tests fail.
- [ ] **Step 4: Content.** Work summaries, in order: Lokerian "Daily job listings"; Agung Bali Car Rental "Car rental site with WhatsApp booking"; Fundamental Codes "Online coding courses"; Censly Gen "AI assistant inside Telegram"; Censly Fin "Expense logging by Telegram bot"; Evisa "Visa application platform". Keep each image URL and store its real size.
- [ ] **Step 5: Page.** Build to the design file. Widths between 390 and 1440 scale with `clamp()`; below 900 px it becomes one column with the portrait between name and intro. Each icon stays on the same line as the word before it and has empty alt text. About text:
  > I build for the web with TypeScript, Vue and React, from the interface down to the server. So far: job listings, car rental, online courses and visa applications.

  > Outside Work Hours is the name I release my own apps under. In Indonesian it’s Diluar Jam Kerja. They’re small tools that each do one job.

  The Menu is a `<details>` element. The fixture build adds a featured app with a 60-character name, to prove wrapping at 320 px.
- [ ] **Step 6: Search.** Title "Cahyadi Krishna, fullstack developer in Bali". JSON-LD `ProfilePage` whose `mainEntity` is `personJsonLd()`. The publisher in `appJsonLd` gains `founder: { '@id': …#person }`. Update the title in `shell.spec.ts` and drop `/` from its icon test.
- [ ] **Step 7:** Unit and browser tests pass. Compare screenshots at 1440 and 390 with the design file and fix differences. Commit `feat: new home page`.

### Task 3: Movement

**Files:** Create `portrait.ts`, `work-preview.ts`. Modify `Portrait.astro`, `WorkList.astro`, `blue.css`. Test `tests/e2e/site/motion.spec.ts`.

- [ ] **Step 1: Failing tests:** hovering the portrait brings the photo to opacity 1 and leaving returns it to 0; on mobile a tap toggles it on, a second tap off; the portrait button works with Enter and has `aria-pressed`; focusing the third work row shows the third image; after 1.5 s no animation is running; with reduced motion none ever runs; without JavaScript the dots and the first work image are visible.
- [ ] **Step 2:** They fail. Implement: the print-in is a stepped `clip-path` animation in CSS, 900 ms, once; the photo fades in 350 ms; both images load eagerly but only the dots have high priority. Work previews load when the list nears the screen.
- [ ] **Step 3:** Tests pass. Commit `feat: portrait and work previews respond to the visitor`.

### Task 4: Blog

**Files:** Create `posts.ts`, `posts.test.ts`, `PostList.astro`, `blog/[...slug].astro`, `[feed].xml.ts`, `src/content/blog/.gitkeep`, `tests/fixtures/blog/{public,long-title,draft,future}.md`, `tests/e2e/fixtures/blog.spec.ts`. Modify `content.config.ts`, `content.ts`, `index.astro`, `size-check.mjs`, `links.spec.ts`, `AGENTS.md`, `README.md`.

**Produces:**
- `postSchema`: `{ title; description; date: Date; updated?: Date; app?: string; draft: boolean = false; lang: 'en' | 'id' = 'en' }`, strict
- `publicPosts<T extends { draft: boolean; date: Date }>(posts: T[], now: Date, showDrafts: boolean): T[]`, newest first
- `getPosts()` in `content.ts`; `postPath(slug) => /blog/${slug}`

- [ ] **Step 1: Failing unit tests** for `publicPosts`: drafts and future dates removed when `showDrafts` is false, kept when true; newest first; an empty list returns an empty list.
- [ ] **Step 2: Failing browser tests.** Real site with no posts: no "Blog" link, no `#blog`, `/blog` and `/rss.xml` return 404, neither is in the sitemap. Fixture build: Blog sits between Work and Contact in the menu; home lists at most three posts; `/blog` lists exactly `public` and `long-title`; the post has one `h1`, the author's name linking to `/`, a `<time>`, a link to its related app, `BlogPosting` JSON-LD with `author['@id']` ending `#person`, `html[lang]` from the file; `/blog/draft` and `/blog/future` are 404; the feed lists the same two; axe clean; no sideways scroll at 320.
- [ ] **Step 3:** They fail. Implement. `getStaticPaths` returns nothing when there are no posts, for the pages and the feed. An `app` that doesn't exist fails the build with the post's name. Body text is 18 to 20 px with lines of at most 70 characters.
- [ ] **Step 4:** Document in `README.md` how to publish a post: add the file, set the date, merge. Note that a future date needs a new deploy on that day. Tests pass. Commit `feat: blog, hidden until the first post`.

### Task 5: Share image and final check

**Files:** Modify `scripts/og.mjs`. Create `public/og.png`. Modify `BlueLayout.astro`, `AGENTS.md`.

- [ ] **Step 1:** Failing test in `shell.spec.ts`: the home page's `og:image` is `https://www.cahyadikrishna.com/og.png`, which returns 200 and measures 1200 × 630.
- [ ] **Step 2:** Create it: portrait right, name left, blue on white, at most 120 KB. Passes.
- [ ] **Step 3:** `pnpm validate` passes. Look at the built page at 320, 390, 768, 1440 and 1920, and in WebKit and Firefox.
- [ ] **Step 4:** Update `AGENTS.md` for the third look. Commit `feat: share image in the new look`.
- [ ] **Step 5:** Independent review of the whole branch; fix what it finds. Then ask the owner before pushing and opening the PR.
