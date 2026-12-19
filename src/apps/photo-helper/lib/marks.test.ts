import { describe, expect, it } from 'vitest'
import { circle, mark, strike, tick, underline } from './marks'

describe('pencil marks', () => {
  it('every kind has at least 3 hand-drawn variants', () => {
    for (const paths of [circle, tick, strike, underline]) expect(paths.length).toBeGreaterThanOrEqual(3)
  })

  it('stay small: all paths together under 1.2 KB', () => {
    expect([circle, tick, strike, underline].flat().join('').length).toBeLessThan(1200)
  })

  it('are decorative and drawable with a unit dash', () => {
    const html = mark('tick', 0, 'x')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('focusable="false"')
    expect(html).toContain('pathLength="1"')
    expect(html).toContain('class="pm pm-tick x"')
  })

  it('picks the variant by index, deterministically, and wraps', () => {
    expect(mark('circle', 1)).toBe(mark('circle', 1))
    expect(mark('circle', 1)).not.toBe(mark('circle', 0))
    expect(mark('strike', 3)).toBe(mark('strike', 0))
    expect(mark('underline', 5)).toContain(underline[2])
  })
})
