// How it works: each step arrives once, then its component plays its own state change once.
// The server renders every step in its END state, visible. With motion allowed, the steps
// that aren't on screen yet are reset to their start state and hidden (.is-waiting); as a
// step enters, its text fades in and its frame rises (.is-revealing, CSS); the play starts
// once the reveal has ended, a short pause has passed and the frame is about 35% visible
// (.is-playing). Under reduced motion nothing is hidden, reset or played.
// The step 6 "Copy missing list" button really copies, in every mode.
import { countUp } from './count'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const panel = (n: number): HTMLElement => document.getElementById(`step-${n}`)!
const q = <T extends HTMLElement = HTMLElement>(root: ParentNode, sel: string): T => root.querySelector(sel) as T
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
// Text fade 400 ms, frame rise 500 ms from 150 ms (HowItWorks.astro), then a beat to look
const REVEAL = 650
const PAUSE = 300
const SEEN = 0.35
async function type(el: HTMLInputElement | HTMLTextAreaElement, text: string, every: number, onChar?: (v: string) => void): Promise<void> {
  for (let i = 1; i <= text.length; i++) {
    el.value = text.slice(0, i)
    onChar?.(el.value)
    await wait(every)
  }
}

if (document.getElementById('step-6')) {
  // 1. Paste: the list types in, then the chips (CSS) and the ×2 circle (CSS)
  const numbers = q<HTMLTextAreaElement>(panel(1), 'textarea')
  const list = numbers.value
  // 2. Source: after the path types in (CSS, 1.2 s), the item count ticks up
  const count = q(panel(2), '[data-count]')
  // 3. Format rule: RAW only flips to Both, unless the visitor already chose
  const s3 = panel(3)
  const radios = [...s3.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
  const check = (value: string): void => radios.forEach((r) => (r.checked = r.value === value))
  for (const r of radios) r.addEventListener('change', () => (s3.dataset.touched = ''))
  // 4. Destination: the folder name types, then the "already exists" note
  const s4 = q(panel(4), '[data-folder]')
  const folder = q<HTMLInputElement>(s4, '[data-k="folder"]')
  const destPreview = q(s4, '[data-k="destPreview"]')
  const info = q(s4, '.kp-info')
  const setFolder = (name: string): void => {
    folder.value = name
    destPreview.textContent = `‎~/Downloads/${name || 'folder-name'}‎`
  }
  // 5. Copy: the conflict question, Skip existing pressed, then the bar fills by bytes
  const s5 = q(panel(5), '[data-frames]')
  const frames = JSON.parse(s5.dataset.frames!) as [number, string][]
  const fill = q(s5, '[data-k="fill"]')
  const progress = q(s5, '[data-k="progress"]')
  const show = (i: number): void => {
    fill.style.width = `${frames[i][0]}%`
    progress.textContent = frames[i][1]
  }
  // 6. Results: the numbers count up
  const s6 = q(panel(6), '[data-stats]')
  const stats = JSON.parse(s6.dataset.stats!) as number[]
  const dds = [...s6.querySelectorAll('.kp-stats dd')]

  const steps: { reset: () => void; play: () => unknown }[] = [
    { reset: () => (numbers.value = ''), play: () => type(numbers, list, 28) },
    { reset: () => (count.textContent = '0'), play: () => setTimeout(() => countUp(count, Number(count.dataset.count)), 1200) },
    { reset: () => check('raw'), play: () => setTimeout(() => s3.dataset.touched === undefined && check('both'), 1200) },
    {
      reset: () => {
        setFolder('')
        info.hidden = true
      },
      play: async () => {
        await type(folder, s4.dataset.folder!, 70, setFolder)
        info.hidden = false
      }
    },
    {
      reset: () => {
        s5.dataset.phase = 'start'
        show(0)
      },
      play: async () => {
        s5.dataset.phase = 'ask'
        await wait(1300)
        s5.dataset.phase = 'press'
        await wait(450)
        s5.dataset.phase = 'copy'
        for (let i = 0; i < frames.length; i++) {
          await wait(i === 0 ? 300 : 260)
          show(i)
        }
      }
    },
    { reset: () => dds.forEach((d) => (d.textContent = '0')), play: () => dds.forEach((d, i) => countUp(d, stats[i])) }
  ]

  // Decide which steps to reset only once the browser has scrolled to a #fragment or
  // restored the scroll position (after load, next frame). A step that is on screen then,
  // or the one the URL points at, keeps its end state and never replays.
  const setUp = (): void => steps.forEach((s, i) => {
      const p = panel(i + 1)
      const card = q(p, '.step-card')
      const r = p.getBoundingClientRect()
      if (location.hash === `#${p.id}` || (r.top < innerHeight && r.bottom > 0)) return
      // The start state can be shorter. Keep the height, or a link to a section further down
      // lands in the wrong place.
      card.style.minHeight = `${card.getBoundingClientRect().height}px`
      s.reset()
      p.classList.add('is-waiting')
      let revealed = false
      let inView = false
      const maybePlay = (): void => {
        if (!revealed || !inView || !p.classList.contains('is-revealing')) return
        p.classList.replace('is-revealing', 'is-playing')
        s.play()
      }
      const reveal = (instant: boolean): void => {
        if (!p.classList.contains('is-waiting')) return
        arrive.disconnect()
        // A keyboard visitor tabbing into a waiting step sees it at once, no animation
        p.classList.toggle('is-instant', instant)
        p.classList.replace('is-waiting', 'is-revealing')
        setTimeout(() => {
          revealed = true
          maybePlay()
        }, (instant ? 0 : REVEAL) + PAUSE)
      }
      // Arrival: the step's top crosses 85% of the viewport height
      const arrive = new IntersectionObserver(([e]) => e.isIntersecting && reveal(false), { rootMargin: '0px 0px -15% 0px' })
      arrive.observe(p)
      // Keyboard focus only: a pointer press also focuses, and moving the frame up 24 px
      // between mousedown and mouseup would make that click miss
      p.addEventListener('focusin', (e) => (e.target as Element).matches(':focus-visible') && reveal(true))
      // Seen: about 35% of the frame is on screen (or 35% of the viewport, for a tall frame)
      const seen = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.intersectionRatio < SEEN && e.intersectionRect.height < innerHeight * SEEN) continue
          seen.disconnect()
          inView = true
          maybePlay()
        }
      }, { threshold: Array.from({ length: 21 }, (_, k) => k / 20) })
      seen.observe(card)
    })
  if (!reduced) {
    // The kept heights only fit the width they were measured at
    let width = innerWidth
    addEventListener('resize', () => {
      if (innerWidth === width) return
      width = innerWidth
      for (const el of document.querySelectorAll<HTMLElement>('.step-card')) el.style.minHeight = ''
    })
    const later = (): number => requestAnimationFrame(setUp)
    if (document.readyState === 'complete') later()
    else addEventListener('load', later, { once: true })
  }

  const copy = q<HTMLButtonElement>(s6, '[data-copy-missing]')
  const actions = copy.closest<HTMLElement>('.kp-dactions')!
  const clip = q(s6, '[data-clip]')
  const status = q(s6, '[data-copy-status]')
  // With JS the live region announces the copy, so the visual line is hidden from assistive
  // tech; without JS it stays readable (the button is hidden then and the line is the list)
  clip.setAttribute('aria-hidden', 'true')
  let resetTimer = 0
  copy.addEventListener('click', async () => {
    let ok = true
    try {
      await navigator.clipboard.writeText(copy.dataset.copyMissing!)
    } catch {
      ok = false
    }
    clearTimeout(resetTimer)
    actions.toggleAttribute('data-copied', ok)
    q(clip, '[data-clip-label]').textContent = ok ? 'Clipboard:' : 'Missing list:'
    clip.dataset.shown = ''
    status.textContent = ok ? 'Missing list copied' : 'Couldn’t copy. The list is shown below.'
    resetTimer = window.setTimeout(() => {
      actions.removeAttribute('data-copied')
      status.textContent = ''
    }, 2500)
  })
}
