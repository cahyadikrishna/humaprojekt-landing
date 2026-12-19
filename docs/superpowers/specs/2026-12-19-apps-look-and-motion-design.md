# App pages in the blue look, and motion on every page

Issues #9 and #10. Going from the home page to `/apps` felt like another site, and only the
home page and Photo Helper moved.

## Approaches

- **Scope of #9.** Restyling `/apps` alone would move the break in style one click further, so
  the list, the standard app and download pages and the 404 page change together. The old
  portfolio look then has no pages left and goes: Tailwind, its Inter font, the Google icon font.
- **Motion.** A library (GSAP, Motion) was considered and dropped: one CSS effect and a few lines
  of script cover it, within the size limits. Scroll-driven CSS alone was dropped too: not every
  browser has it, and it ties the effect to scroll position instead of playing once.

## App pages

- `/apps`: title, one line, then "Out now" and "In the works". Same panels and rows as the home
  page, so new apps need only a JSON file. A group without apps is left out.
- Details page: name, description, status, actions, with phone screenshots beside them.
- Download page: one card per system. The suggested one turns blue.
- 404: the number drawn in letters, like the portrait.
- The menu's "Apps" leads to `/apps` everywhere but on the home page, where it scrolls.

## Motion

One idea: things **print in**, top to bottom in steps, as the portrait does.

- What is on the first screen prints as the page opens, in CSS. What is further down waits until
  it scrolls into view. It plays once.
- The dotted edge above "Let's talk." grows upwards.
- Page changes blend, and an app's name glides from its panel to its own page (cross-document
  view transitions; browsers without them change pages as before). Photo Helper takes part in
  this and otherwise keeps its own motion.
- Panels answer the pointer: the app window rises, the receipt is pulled out.
- Article text never moves.

Never hidden: without JavaScript, with reduced motion, and on paper, everything is simply there.
