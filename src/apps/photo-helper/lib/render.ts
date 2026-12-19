// MatchList rows as an HTML string: the one markup source for the server-rendered
// mockups and the live hero demo, so both always look the same.

import { formatBytes, type PreviewRow, type PreviewStatus } from './app/preview'
import { circleCheck, circleX, svg, triangleAlert } from './icons'
import { mark } from './marks'

const STATUS: Record<PreviewStatus, { icon: string; label: string }> = {
  missing: { icon: circleX, label: 'Not found' },
  multiple: { icon: triangleAlert, label: 'Multiple matches' },
  found: { icon: circleCheck, label: 'Found' }
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// `delay` staggers rows that just appeared (ms), like the app's fadeUp. `i` picks the pencil
// mark's variant. Only new rows draw their mark (.pm-draw), just after the row fades in;
// rows rendered on the server or re-rendered unchanged show it already drawn.
export function matchRowHtml(row: PreviewRow, isNew = false, delay = 0, i = 0): string {
  const { icon, label } = STATUS[row.status]
  const missing = row.status === 'missing'
  const draw = isNew ? ' pm-draw' : ''
  const files = escapeHtml(row.files.join(', '))
  const notes =
    (row.status === 'multiple' ? `<span class="m-shots">${row.shots} shots${mark('circle', i, `m-circle${draw}`)}</span>` : '') +
    (row.duplicateCount > 1 ? `<span class="m-dup">×${row.duplicateCount} in list</span>` : '')
  return (
    `<li class="m-row${isNew ? ' is-new' : ''}" data-status="${row.status}"${isNew ? ` style="animation-delay:${delay}ms;--pm-delay:${delay + 160}ms"` : ''}>` +
    svg(icon, 12, label) +
    `<span class="m-id">${escapeHtml(row.identifier)}</span>` +
    (missing
      ? `<span class="m-files"><i>not found${mark('strike', i, `m-strike${draw}`)}</i></span>`
      : `<span class="m-files">${files}</span>`) +
    `<span class="m-notes">${notes}</span>` +
    `<span class="m-size">${missing ? '' : formatBytes(row.bytes)}</span>` +
    (row.status === 'found' ? mark('tick', i, `m-mark${draw}`) : '') +
    '</li>'
  )
}

export function matchRowsHtml(rows: PreviewRow[], previous?: Set<string>): string {
  let fresh = 0
  return rows
    .map((r, i) => {
      const isNew = !!previous && !previous.has(r.identifier)
      return matchRowHtml(r, isNew, isNew ? 40 * fresh++ : 0, i)
    })
    .join('')
}

// Keeps punctuation in place when a path is shown right-to-left (so it truncates from
// the start), as in App.tsx: "/Volumes/SD/DCIM" instead of "Volumes/SD/DCIM/"
export const ltr = (text: string): string => `‎${text}‎`
