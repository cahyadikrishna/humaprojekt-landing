// Drives the hero AppWindow from the demo timeline. Starts only while the hero is on
// screen, pauses when it scrolls away or the tab is hidden, and hands the window over
// to the visitor (real parsing + matching against the demo card) on interaction.

import {
  buildTimeline,
  deriveView,
  HOLD_AFTER_LOOP,
  keyFrames,
  SETTLED,
  summaryParts,
  summaryText,
  type AppView,
  type DemoState
} from '../lib/demo-machine'
import { ltr, matchRowsHtml } from '../lib/render'
import { countUp, stop, tween } from './count'

const root = document.getElementById('hero-app')
const frame = document.querySelector<HTMLElement>('[data-hero-frame]')
const inertBox = document.querySelector<HTMLElement>('[data-hero-inert]')

if (root && frame && inertBox) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Same measurement as the slice layout's @container query, so CSS and JS agree
  const showcase = frame.closest<HTMLElement>('.showcase') ?? frame
  const isSmall = (): boolean => showcase.clientWidth < 640
  let small = isSmall()
  const frames = reduced ? keyFrames(buildTimeline()) : buildTimeline()
  const k = <T extends HTMLElement = HTMLElement>(key: string): T =>
    root.querySelector(`[data-k="${key}"]`) as T
  const flag = (el: Element, attr: string, on: boolean): void => {
    el.toggleAttribute(attr, on)
  }
  const chips = {
    try: document.querySelector<HTMLButtonElement>('[data-demo="try"]')!,
    play: document.querySelector<HTMLButtonElement>('[data-demo="play"]')!,
    replay: document.querySelector<HTMLButtonElement>('[data-demo="replay"]')!
  }
  const hint = document.querySelector('[data-demo-hint]')!
  const live = document.querySelector('[data-demo-live]')!
  const textarea = k<HTMLTextAreaElement>('numbers')
  const radios = [...root.querySelectorAll<HTMLInputElement>('[data-k="format"] input')]
  const ariaLabel = frame.getAttribute('aria-label') ?? ''

  let shownIds = new Set<string>()
  let rowsKey: string | null = null
  let state: DemoState = SETTLED
  let lastSummary = ''

  function render(v: AppView): void {
    flag(root!, 'data-scanning', v.scanning)
    flag(root!, 'data-running', v.running)
    flag(root!, 'data-results', !!v.results)
    for (const [row, done] of [['source', v.sourceDone], ['dest', v.destDone], ['numbers', v.numbersDone]] as const)
      flag(root!.querySelector(`[data-row="${row}"]`)!, 'data-done', done)

    flag(k('sourceField'), 'data-has', !!v.source)
    k('source').textContent = ltr(v.source)
    flag(k('sourceBtn'), 'data-pressed', v.press === 'source')
    k('destPreview').textContent = ltr(v.destPreview)
    k<HTMLInputElement>('folder').value = v.folderName

    for (const r of radios) r.checked = r.value === v.format
    if (textarea.value !== v.numbers) textarea.value = v.numbers
    flag(k('numbersBox'), 'data-has', !!v.numbers)

    k('empty').hidden = !!v.preview
    k('empty').textContent = v.emptyLine
    k('match').hidden = !v.preview
    const summary = k('summary')
    const identifiers = k('identifiers')
    const matched = k('matched')
    if (v.preview && v.summary && !lastSummary && playing && !takenOver) {
      // The list was just pasted: the counts tick up (800 ms, well inside the 2 s paste beat)
      const to = summaryParts(v.preview)
      const at = (e: number) => ({
        total: Math.round(to.total * e),
        found: Math.round(to.found * e),
        missing: Math.round(to.missing * e),
        multiple: Math.round(to.multiple * e)
      })
      tween(summary, 800, (e) => (summary.textContent = e < 1 ? summaryText(at(e), to) : v.summary))
      countUp(identifiers, v.identifierCount)
      countUp(matched, v.matched)
    } else {
      for (const [el, text] of [[summary, v.summary], [identifiers, String(v.identifierCount)], [matched, String(v.matched)]] as const) {
        stop(el)
        el.textContent = text
      }
    }
    lastSummary = v.summary
    k('copyMissing').hidden = !v.preview?.missing
    const key = v.preview ? v.preview.rows.map((r) => r.identifier + r.files.join()).join('|') : ''
    if (key !== rowsKey) {
      k('rows').innerHTML = v.preview ? matchRowsHtml(v.preview.rows, shownIds) : ''
      shownIds = new Set(v.preview?.rows.map((r) => r.identifier))
      rowsKey = key
    }

    k('tone').dataset.tone = v.status.tone
    k('status').textContent = v.status.label
    k('copyLabel').textContent = v.copyLabel
    k('progress').textContent = v.progressLabel
    k('fill').style.width = `${v.progressPercent}%`
    const go = k('go')
    go.setAttribute('aria-disabled', String(!(v.ready || v.running)))
    flag(go, 'data-pressed', v.press === 'copy')
  }

  function set(next: DemoState): void {
    state = next
    render(deriveView(state))
  }

  // ── Autoplay ──
  let index = 0
  let timer = 0
  let playing = false
  let visible = false
  let takenOver = false
  // Under reduced motion or on small screens the demo only plays when asked to
  let autoplay = !reduced && !small

  function step(): void {
    set(frames[index].state)
    index++
    if (index < frames.length) {
      timer = window.setTimeout(step, frames[index].delay)
    } else if (autoplay) {
      timer = window.setTimeout(() => {
        index = 0
        rowsKey = null
        shownIds = new Set()
        step()
      }, HOLD_AFTER_LOOP)
    } else {
      playing = false
      chips.play.hidden = true
      chips.replay.hidden = false
    }
  }

  function resume(): void {
    if (playing || takenOver || !visible || document.hidden) return
    if (index >= frames.length) {
      // A finished opt-in run stays on its last frame until Play or Replay
      if (!autoplay) return
      // Autoplay paused during the end-of-loop hold: start the next loop
      index = 0
      rowsKey = null
      shownIds = new Set()
    }
    if (!autoplay && index === 0) return
    playing = true
    timer = window.setTimeout(step, index === 0 ? 0 : frames[index]?.delay ?? 0)
  }

  function pause(): void {
    playing = false
    clearTimeout(timer)
  }

  function lock(on: boolean): void {
    // The autoplaying window is one image to assistive tech; the takeover exposes
    // only the controls that work (format + numbers).
    inertBox!.inert = on
    if (on) {
      frame!.setAttribute('role', 'img')
      frame!.setAttribute('aria-label', ariaLabel)
    } else {
      frame!.setAttribute('role', 'group')
      frame!.setAttribute('aria-label', 'Interactive demo: try your own photo numbers')
    }
    for (const el of root!.querySelectorAll<HTMLElement>('.kp-titlebar, [data-row="source"], [data-row="dest"], .kp-footer, .kp-mini .kp-ibtn:last-child, [data-k="copyMissing"]'))
      el.inert = on ? false : true
    k('numbersLabel').textContent = on ? 'Photo numbers' : 'Try it: paste photo numbers'
  }

  function startFromTop(): void {
    takenOver = false
    lock(true)
    index = 0
    rowsKey = null
    shownIds = new Set()
    chips.try.hidden = false
    chips.replay.hidden = true
    chips.play.hidden = true
    hint.textContent = 'Live demo running the app’s real matching logic.'
    resume()
  }

  function takeOver(): void {
    if (takenOver) return
    pause()
    takenOver = true
    // Keep what was typed so far unless a copy was mid-flight
    set({ ...SETTLED, format: state.format, numbers: state.job === 'idle' && state.numbers ? state.numbers : SETTLED.numbers })
    lock(false)
    chips.try.hidden = true
    chips.play.hidden = true
    chips.replay.hidden = false
    hint.textContent = 'Your turn: edit the list or switch formats. Matching runs against a demo card.'
    textarea.focus()
    textarea.select()
  }

  let liveTimer = 0
  const announce = (): void => {
    clearTimeout(liveTimer)
    liveTimer = window.setTimeout(() => {
      const v = deriveView(state)
      live.textContent = v.preview ? `${v.summary}. ${v.copyLabel}.` : v.emptyLine
    }, 600)
  }

  textarea.addEventListener('input', () => {
    set({ ...state, numbers: textarea.value })
    announce()
  })
  for (const r of radios)
    r.addEventListener('change', () => {
      if (r.checked) set({ ...state, format: r.value as DemoState['format'] })
      announce()
    })
  k('clearNumbers').addEventListener('click', () => {
    set({ ...state, numbers: '' })
    textarea.focus()
  })
  frame.addEventListener('pointerdown', () => takeOver())
  chips.try.addEventListener('click', takeOver)
  chips.replay.addEventListener('click', () => {
    autoplay = !reduced && !isSmall()
    startFromTop()
    if (!autoplay) play()
  })
  const play = (): void => {
    pause()
    takenOver = false
    lock(true)
    index = 0
    rowsKey = null
    shownIds = new Set()
    chips.play.hidden = true
    playing = true
    step()
  }
  chips.play.addEventListener('click', play)

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) resume()
    else pause()
  }, { threshold: 0.25 }).observe(frame)
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()))

  // Crossing the small-screen width (rotation, window resize) switches between the
  // autoplaying window and the settled slice
  new ResizeObserver(() => {
    const next = isSmall()
    if (next === small) return
    small = next
    if (reduced || takenOver) return
    autoplay = !small
    if (small) {
      pause()
      index = 0
      rowsKey = null
      shownIds = new Set()
      set(SETTLED)
      chips.play.hidden = false
    } else {
      pause()
      startFromTop()
    }
  }).observe(showcase)

  // Settled "Ready to copy" state stays as rendered; the visitor can opt in
  if (!autoplay) chips.play.hidden = false
}
