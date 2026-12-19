// Marks home page sections while they are on screen. site.css fades content in and runs
// the floating animations only for marked sections, so off-screen ones cost nothing.
const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) e.target.toggleAttribute('data-visible', e.isIntersecting)
  },
  { threshold: 0.15 }
)
for (const section of document.querySelectorAll('[data-section]')) observer.observe(section)

export {}
