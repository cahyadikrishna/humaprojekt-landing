// Grease-pencil marks (design-plan "contact sheet and grease pencil"): hand-drawn SVG paths
// a client would put on a contact sheet. Pure strings, safe on the server and the client.
// The variant comes from an index (row, chip, li), never from randomness, so server and
// client markup always match. pathLength="1" lets CSS draw them with stroke-dasharray: 1.

export type MarkKind = 'circle' | 'tick' | 'strike' | 'underline'

// Open loops whose ends overshoot (viewBox 0 0 120 48)
export const circle = [
  'M96 9C78 2 30 3 12 16S8 44 54 45s64-9 58-27S70 3 38 6',
  'M20 12C40 2 96 2 113 17s-15 29-55 29S3 38 7 22 50 4 88 5',
  'M102 12C84 3 24 2 9 20s16 27 58 25 51-10 46-26S58 1 30 9'
]
// Checkmarks with uneven arms (viewBox 0 0 24 24)
export const tick = ['M3 13c2 1 4 4 6 7 3-7 7-13 13-18', 'M4 12l5 7C12 12 16 6 21 3', 'M2 14c3 0 5 3 7 6 2-6 6-12 13-17']
// Slightly wavy, slightly rising strikes (viewBox 0 0 100 12)
export const strike = ['M2 9c20-1 32-4 50-4s32-2 46-4', 'M1 8c16 0 30-3 48-3s34-2 50-4', 'M3 10C22 7 40 8 58 5s28-2 40-3']
// Underlines with a small hook at the end (viewBox 0 0 100 10)
export const underline = ['M2 6c26-2 56-3 90-3-2 1-4 3-5 4', 'M3 5c30-1 60-1 88-2 4 0 6 2 5 4', 'M1 7c28-3 58-4 92-3-3 1-5 2-6 3']

const PATHS: Record<MarkKind, { box: string; d: string[] }> = {
  circle: { box: '0 0 120 48', d: circle },
  tick: { box: '0 0 24 24', d: tick },
  strike: { box: '0 0 100 12', d: strike },
  underline: { box: '0 0 100 10', d: underline }
}

export function mark(kind: MarkKind, i = 0, cls = ''): string {
  const { box, d } = PATHS[kind]
  return `<svg class="pm pm-${kind}${cls ? ` ${cls}` : ''}" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="${d[i % d.length]}"/></svg>`
}
