// Numbers that tick up instead of jumping. One tween per element: a new call (or stop())
// cancels the running one. Under reduced motion the final value is set at once.
const running = new WeakMap<Element, number>()
const easeOut = (t: number): number => 1 - (1 - t) ** 3
const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

export function stop(el: Element): void {
  cancelAnimationFrame(running.get(el) ?? 0)
  running.delete(el)
}

// Calls frame(e) with eased progress 0..1 on each animation frame; the last call gets 1
export function tween(el: Element, ms: number, frame: (e: number) => void): void {
  stop(el)
  if (reduced()) return frame(1)
  const start = performance.now()
  const tick = (now: number): void => {
    const t = Math.min(1, (now - start) / ms)
    frame(easeOut(t))
    if (t < 1) running.set(el, requestAnimationFrame(tick))
    else running.delete(el)
  }
  running.set(el, requestAnimationFrame(tick))
}

export function countUp(el: Element, to: number, ms = 800): void {
  tween(el, ms, (e) => (el.textContent = String(Math.round(to * e))))
}
