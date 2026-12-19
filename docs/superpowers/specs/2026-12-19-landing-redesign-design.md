# Landing page redesign and blog

Status: both open questions answered on 2026-12-19; plan written, build not started. Layout: frames "A. Desktop" and "A. Phone" in `design/landing.figcraft`.

## Why

Visitors should understand who Cahyadi Krishna is, then see the apps they build. The site should
also rank for the name "Cahyadi Krishna"; the blog exists for that. Today's page has one sentence
about the person, no contact link, and gives other work six times the space of the one app.

## Goals

- The first screen says who this is, and offers "See my apps" and "Email me".
- Order: person, about, apps, other work, blog, contact.
- A blog whose posts are found under the author's name.
- One blue look, modern and technical, with dot-pattern and ASCII art.

## Not in this project

- `/apps`, the standard app pages and Photo Helper's pages keep their look. They come next.
- Sanity. Content stays in files, read only through `src/lib/content.ts`.
- Writing the posts.

## What would make it a failure

- An empty blog, or placeholder posts, on the live site.
- A portrait in which the person isn't recognisable.
- Movement that gets in the way of reading or scrolling. No full-screen snapping.

## Approaches

| | What it is | Trade-off |
|---|---|---|
| **A. Name first (picked)** | White page, large name left, dot portrait right, about before apps | Calmer. Introduces the person before the apps, closest to the reference |
| B. Blue stage | Blue first screen, name across the full width, apps before about | Stronger first impression, the person is explained late |

Picked by the site owner because it matches the order they asked for.

## The look

- Colours: blue `#1046FF`, ink `#0A1A4A`, pale blue `#EAF0FF`, line `#B9CAFF`, muted text `#4A5A8C`, white.
- Type: Geist, one variable file, self-hosted through Astro's fonts. It replaces Helvetica Neue
  from the design file, which needs a paid web licence. Monospace appears only inside the portrait.
- Buttons, posts and previews have square corners. Only app panels are rounded: the featured app
  sits in a folder shape, because Photo Helper copies photos into folders.
- The portrait is the one loud element. The only other art is the dotted receipt and the dotted
  edge above the contact section.

## The page

1. **Top.** Name as `h1`, intro, two buttons, portrait. Links: About, Apps, Work, Blog, Contact.
   On phones the links sit behind a "Menu" button that works without JavaScript.
2. **About.** Two short paragraphs.
3. **Apps.** Every featured app gets the folder panel with its image, "Download" when it has
   installers, and "How it works" to its page. Every other app gets a compact row with its status,
   linking to its page. "See all apps" goes to `/apps`.
4. **Other work.** A list. Hovering or focusing a row shows its screenshot beside the list; the
   first is shown by default. Phones show the list only. Rows are links only when a project has a
   public address; otherwise they are plain rows that still react to hover.
5. **Blog.** The latest three posts and "Read all posts".
6. **Contact.** "Let's talk.", "Email me", LinkedIn, GitHub, Instagram.

`/#work` keeps working, since the bottom bar on `/apps` links to it.

## The portrait

Made once from the current photo and saved as image files; nothing is computed in the browser.
Face in square dots, shirt in the letters CAHYADIKRISHNA. The script is kept in `design/source/`.

- On load it prints from top to bottom once, in under a second.
- Hovering fades it into the real photo. On touch screens a tap does the same.
- With reduced motion, it is simply there.

## The blog

- Posts are Markdown files in `src/content/blog/`, with title, description, date, optional update
  date, optional related app, and a draft flag. Addresses: `/blog` and `/blog/<file name>`.
- Until one post is published, the home section, the menu link and `/blog` don't exist.
  Drafts show only while developing.
- Each post shows the author's name, links to the home page and, if set, to the related app.
- Posts are in English unless the file says `lang: id`.
- An RSS feed is published alongside.

## Search

- Home: title "Cahyadi Krishna, fullstack developer in Bali". Profile data (`ProfilePage` with a
  `Person`) lists the LinkedIn, GitHub and Instagram profiles.
- Posts: `BlogPosting` data whose author is that same person.
- Outside Work Hours stays the publisher of the apps, with the same person as its founder.

## Content changes

- `work` entries shrink to order, title, summary, tags, image and optional address. Colours,
  positions and floating cards go. Summaries are in English.
- Apps lose `showcase`. A featured app needs an `image` instead.
- Components only used by the old home page are deleted, with their tests.
- No screenshot of Censly on this page. Its balances may be real; the dotted receipt stands in.

## Quality bar

- `pnpm validate` passes, including the size limits. Portrait at most 120 KB per file.
- Works from 320 px to wide screens, by keyboard, without JavaScript and with reduced motion.
- No serious accessibility problems on home, `/blog` or a post.

## Left to the builder

Exact spacing between the two drawn widths, component split, how the menu and previews are coded,
and the share image (portrait plus name, in the same look).

## The owner's answers

- "Email me" opens a message to the owner's Gmail address, which may be public.
- Intro: "I’m a fullstack developer based in Bali 🏝️, currently working remotely for a Singapore
  company 🇸🇬. Outside work hours, I design and build my own apps."
- The island and the flag are small image files, not emoji characters: Windows has no flag emoji
  and would show the letters "SG".
