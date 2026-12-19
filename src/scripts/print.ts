// Everything with the class `print` prints in as the page opens (see blue.css). What is below
// the first screen waits here until it scrolls into view.
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      target.removeAttribute('data-wait')
      seen.unobserve(target)
    }
  })
  for (const el of document.querySelectorAll('.print')) {
    if (el.getBoundingClientRect().top < innerHeight) continue
    el.setAttribute('data-wait', '')
    seen.observe(el)
  }
}
