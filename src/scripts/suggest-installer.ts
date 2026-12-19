// Marks the installer for the visitor's system, or the one a link asked for (#windows). It
// never hides the others, because the guess can be wrong. Used by every download page.
import { detectPlatform } from './detect-platform'

const cards = [...document.querySelectorAll<HTMLElement>('[data-installer]')]
const suggest = () => {
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints)
  const asked = cards.find((card) => `#${card.id}` === location.hash)
  const suggested = asked ?? cards.find((card) => card.dataset.installer === platform)
  for (const card of cards) card.toggleAttribute('data-suggested', card === suggested)
}
suggest()
addEventListener('hashchange', suggest)
