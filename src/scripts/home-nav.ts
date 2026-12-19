// Keeps the nav in step with the snap-scrolling home page, and returns visitors to the
// section they left. Browsers restore the page's own scroll position on Back, but not
// reliably that of an inner container like this one.
const container = document.querySelector<HTMLElement>('.snap-container')
const home = document.querySelector<HTMLAnchorElement>('[data-nav="home"]')
const work = document.querySelector<HTMLAnchorElement>('[data-nav="work"]')
const sections = container ? [...container.querySelectorAll<HTMLElement>('.snap-section')] : []
const firstWork = sections.findIndex((s) => s.id === 'work')

if (container && home && work) {
  // The last section that starts above the middle of the screen. Sections can be taller than it.
  const currentSection = () => {
    const middle = container.scrollTop + container.clientHeight / 2
    return sections.findLastIndex((s) => s.offsetTop <= middle)
  }

  const sync = () => {
    const index = currentSection()
    const current = firstWork >= 0 && index >= firstWork ? work : index === 0 ? home : null
    for (const link of [home, work]) {
      if (link === current) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }
  }

  // Remembered per history entry, as a section rather than pixels so it survives a resize
  const remembered = () => {
    const index: unknown = history.state?.section
    return typeof index === 'number' ? sections[index] : document.getElementById(location.hash.slice(1))
  }
  remembered()?.scrollIntoView({ behavior: 'instant' })

  let saving = 0
  // Back and forward between / and /#work stay on this page, so nothing reloads
  addEventListener('popstate', () => {
    clearTimeout(saving)
    ;(remembered() ?? sections[0]).scrollIntoView()
  })
  container.addEventListener(
    'scroll',
    () => {
      sync()
      clearTimeout(saving)
      saving = window.setTimeout(() => history.replaceState({ section: currentSection() }, ''), 150)
    },
    { passive: true }
  )
  addEventListener('pageshow', sync)
  sync()

  // Already here: scroll up instead of reloading
  home.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    history.replaceState(null, '', '/')
    container.scrollTo({ top: 0 })
  })
}

export {}
