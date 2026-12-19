import { describe, expect, it } from 'vitest'
import {
  buildTimeline,
  deriveView,
  EMPTY,
  keyFrames,
  previewOf,
  resultsView,
  SETTLED,
  simulateCopy,
  summaryOf,
  summaryParts,
  summaryText
} from './demo-machine'
import { parseIdentifiers } from './app/matching'
import { DOWNLOADS, STEPS_FOLDER } from './demo-fixture'
import { matchRowsHtml } from './render'

const timeline = buildTimeline()
const views = timeline.map((f) => deriveView(f.state))
const labels = [...new Set(views.map((v) => v.status.label))]

describe('hero timeline', () => {
  it('walks the footer status through the app’s states in order', () => {
    expect(labels).toEqual([
      'Choose a source folder',
      'Scanning folder…',
      'Choose a destination',
      'Paste photo numbers',
      'Ready to copy',
      'Copying…',
      'Done with issues'
    ])
  })

  it('starts empty and awaiting input', () => {
    expect(views[0]).toMatchObject({ emptyLine: 'Awaiting input', ready: false, copyLabel: 'Start copy' })
  })

  it('runs about 14 s per loop', () => {
    const total = timeline.reduce((sum, f) => sum + f.delay, 0)
    expect(total).toBeGreaterThan(9000)
    expect(total).toBeLessThan(16000)
  })

  it('reports progress by bytes up to the full total', () => {
    const running = views.filter((v) => v.running)
    expect(running[0].progressPercent).toBe(0)
    expect(running.at(-1)!.progressPercent).toBe(100)
    expect(running.at(-1)!.progressLabel).toBe('12 / 12 · 220 MB of 220 MB')
  })

  it('ends with an honest report: the missing number is not hidden', () => {
    const results = views.at(-1)!.results!
    expect(results.headline).toBe('Copy finished with issues')
    expect(results.stats.map((s) => s.value)).toEqual([12, 0, 1, 0])
    expect(results.missingText).toBe('Not found (1): 9999')
  })

  it('keeps every beat when typing is collapsed for reduced motion', () => {
    const keys = keyFrames(timeline).map((f) => deriveView(f.state).status.label)
    expect([...new Set(keys)]).toEqual(labels)
    expect(keyFrames(timeline).length).toBeLessThan(timeline.length / 2)
  })
})

describe('copy on the page matches the logic', () => {
  it('the client list gives the summary used in the hero and steps', () => {
    const v = deriveView(SETTLED)
    expect(v.summary).toBe('7 numbers · 5 found · 1 not found · 1 multiple')
    expect(v.status.label).toBe('Ready to copy')
    expect(v.copyLabel).toBe('Copy 12 files · 220 MB')
    expect(deriveView({ ...SETTLED, format: 'raw' }).copyLabel).toBe('Copy 7 files · 176 MB')
  })

  it('flags the duplicate and the two-camera number', () => {
    const rows = deriveView(SETTLED).preview!.rows
    expect(rows.find((r) => r.identifier === '3185')!.duplicateCount).toBe(2)
    expect(rows.find((r) => r.identifier === '3202')).toMatchObject({ status: 'multiple', shots: 2 })
    expect(rows[0]).toMatchObject({ identifier: '9999', status: 'missing' })
  })

  it('never matches the AppleDouble companion', () => {
    const files = deriveView(SETTLED).preview!.rows.flatMap((r) => r.files)
    expect(files.some((f) => f.startsWith('._'))).toBe(false)
  })

  it('the existing-folder scenario skips the 3 files already there', () => {
    const plan = { ...SETTLED, folderName: STEPS_FOLDER }
    const ids = parseIdentifiers(plan.numbers).identifiers
    const results = simulateCopy(previewOf(plan)!, ids, DOWNLOADS[STEPS_FOLDER])
    expect(results.skipped.map((s) => s.matched)).toEqual(DOWNLOADS[STEPS_FOLDER])
    expect(results.success).toHaveLength(9)
    expect(deriveView(plan).existingInfo).toBe(
      'Folder already exists in Downloads (3 files), so photos will be added to it.'
    )
  })

  it('result log lines carry no em dash', () => {
    const lines = resultsView(
      { success: [], notFound: [], skipped: [{ input: '3185', matched: 'DSC03185.ARW', reason: 'Already exists in destination' }], failed: [{ input: '3190', matched: 'DSC03190.ARW', error: 'Disk full' }] },
      1
    ).logs.flatMap((g) => g.lines)
    expect(lines).toEqual(['3190 → DSC03190.ARW: Disk full', '3185 → DSC03185.ARW: Already exists in destination'])
    for (const l of lines) expect(l).not.toContain('—')
  })

  it('the summary is built from its parts, so a count-up ends on the exact string', () => {
    const p = deriveView(SETTLED).preview!
    expect(summaryOf(p)).toBe(summaryText(summaryParts(p)))
    // Mid-tween the shape stays the final one: no part appears or disappears
    expect(summaryText({ total: 0, found: 0, missing: 0, multiple: 0 }, summaryParts(p))).toBe('0 numbers · 0 found · 0 not found · 0 multiple')
  })

  it('a typed list with no source shows the hint line, like the app', () => {
    expect(deriveView({ ...EMPTY, numbers: '3185\n9999' }).emptyLine).toBe(
      '2 numbers · choose a source folder to see matches'
    )
  })
})

describe('matchRowsHtml', () => {
  it('escapes what the visitor types', () => {
    const v = deriveView({ ...SETTLED, numbers: 'DSC<img src=x>' })
    expect(matchRowsHtml(v.preview!.rows)).not.toContain('<img')
  })

  it('only animates rows that are new', () => {
    const rows = deriveView(SETTLED).preview!.rows
    const html = matchRowsHtml(rows, new Set(['9999', '3202', '3185', '3190', '3194', '3201']))
    expect(html.match(/is-new/g)).toHaveLength(1)
  })

  it('marks each row by status: tick found, strike missing, circle multiple', () => {
    const rows = deriveView(SETTLED).preview!.rows
    const html = matchRowsHtml(rows)
    const byStatus = (status: string) => html.split('<li').filter((r) => r.includes(`data-status="${status}"`))
    expect(byStatus('found').every((r) => r.includes('pm-tick'))).toBe(true)
    expect(byStatus('found')).toHaveLength(5)
    expect(byStatus('missing')[0]).toContain('pm-strike')
    expect(byStatus('missing')[0]).toContain('not found')
    expect(byStatus('multiple')[0]).toContain('pm-circle')
  })

  it('only new rows draw their mark', () => {
    const rows = deriveView(SETTLED).preview!.rows
    expect(matchRowsHtml(rows)).not.toContain('pm-draw')
    const html = matchRowsHtml(rows, new Set(['9999', '3202', '3185', '3190', '3194', '3201']))
    expect(html.match(/pm-draw/g)).toHaveLength(1)
    expect(html).toContain('--pm-delay:160ms')
  })
})
