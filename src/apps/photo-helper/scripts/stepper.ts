// Marks the step in the middle of the viewport as current: aria-current on the rail link
// and .is-active on the panel. Revealing and playing each step is scripts/steps.ts.
const links = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>('[data-step-link]')].map((a) => [a.dataset.stepLink, a])
)
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const panel = e.target as HTMLElement
      for (const p of document.querySelectorAll('.step.is-active')) p.classList.remove('is-active')
      panel.classList.add('is-active', 'seen')
      for (const [n, a] of links) {
        if (n === panel.dataset.step) a.setAttribute('aria-current', 'step')
        else a.removeAttribute('aria-current')
      }
    }
  },
  { rootMargin: '-45% 0px -45% 0px' }
)
for (const panel of document.querySelectorAll('.step')) io.observe(panel)

export {}
