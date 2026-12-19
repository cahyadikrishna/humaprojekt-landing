// Underlines the nav link of the section in the middle of the viewport (visual only:
// data-active, not aria-current, since a section highlight isn't a current location).
const links = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>('.nav-links a')].map((a) => [a.hash.slice(1), a])
)
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const link = links.get(e.target.id)
      if (!e.isIntersecting) {
        link?.removeAttribute('data-active')
        continue
      }
      for (const a of links.values()) a.toggleAttribute('data-active', a === link)
    }
  },
  { rootMargin: '-45% 0px -50% 0px' }
)
for (const id of links.keys()) {
  const section = document.getElementById(id)
  if (section) io.observe(section)
}

export {}
