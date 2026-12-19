// The demo app: a pure state machine plus the view the mockups render.
// deriveView() mirrors the derived values in the app's App.tsx, using the ported logic.

import { matchIdentifiers, parseIdentifiers, type FormatPreference } from './app/matching'
import { buildPreview, formatBytes, missingListText, type Preview } from './app/preview'
import { resultHeadline, resultOutcome, type ResultOutcome } from './app/results'
import { footerStatus, type JobStatus, type StatusTone } from './app/status'
import type { CopyProgress, CopyResults, ConflictPolicy } from './app/types'
import { CLIENT_LIST, DOWNLOADS, HERO_FOLDER, SOURCE_FILES, SOURCE_PATH } from './demo-fixture'

export interface DemoState {
  source: string
  scanning: boolean
  folderName: string
  numbers: string
  format: FormatPreference
  job: JobStatus
  progress: CopyProgress | null
  results: CopyResults | null
  elapsed: number
  // Which button shows a pressed state this frame
  press: 'source' | 'copy' | null
}

export const EMPTY: DemoState = {
  source: '',
  scanning: false,
  folderName: '',
  numbers: '',
  format: 'raw',
  job: 'idle',
  progress: null,
  results: null,
  elapsed: 0,
  press: null
}

const SIZES = new Map(SOURCE_FILES.map((f) => [f.name, f.size]))
const NAMES = SOURCE_FILES.map((f) => f.name)

const plural = (n: number, word: string): string => `${n} ${word}${n !== 1 ? 's' : ''}`

export function previewOf(state: Pick<DemoState, 'source' | 'numbers' | 'format'>): Preview | null {
  const { identifiers, duplicates } = parseIdentifiers(state.numbers)
  if (!state.source || identifiers.length === 0) return null
  return buildPreview(matchIdentifiers(NAMES, identifiers, state.format), SIZES, duplicates)
}

export interface SummaryParts {
  total: number
  found: number
  missing: number
  multiple: number
}

export const summaryParts = ({ total, found, missing, multiple }: Preview): SummaryParts => ({ total, found, missing, multiple })

// Same wording as the summary line App.tsx passes to MatchList. `shape` decides which parts
// show, so a count-up (scaled numbers, final shape) never adds or drops a part mid-tween.
export function summaryText(p: SummaryParts, shape: SummaryParts = p): string {
  return [
    plural(p.total, 'number'),
    `${p.found} found`,
    shape.missing > 0 ? `${p.missing} not found` : '',
    shape.multiple > 0 ? `${p.multiple} multiple` : ''
  ]
    .filter(Boolean)
    .join(' · ')
}

export const summaryOf = (preview: Preview): string => summaryText(summaryParts(preview))

// Files the copy would write, in the order the app's copy loop visits them
// (input order, not the preview's problems-first order)
const inInputOrder = (preview: Preview, identifiers: string[]): Preview['rows'] =>
  [...preview.rows].sort(
    (a, b) => identifiers.indexOf(a.identifier) - identifiers.indexOf(b.identifier)
  )

export function copyJobs(
  preview: Preview,
  identifiers: string[]
): { identifier: string; file: string }[] {
  return inInputOrder(preview, identifiers).flatMap((r) =>
    r.files.map((file) => ({ identifier: r.identifier, file }))
  )
}

// Mirrors copyFiles() in the app's src/main/copy.ts, minus the file system
export function simulateCopy(
  preview: Preview,
  identifiers: string[],
  existing: string[] = [],
  policy: ConflictPolicy = 'skip'
): CopyResults {
  const results: CopyResults = { success: [], failed: [], skipped: [], notFound: [] }
  for (const row of inInputOrder(preview, identifiers))
    if (row.files.length === 0) results.notFound.push(row.identifier)
  for (const { identifier, file } of copyJobs(preview, identifiers)) {
    if (policy === 'skip' && existing.includes(file)) {
      results.skipped.push({ input: identifier, matched: file, reason: 'Already exists in destination' })
    } else {
      results.success.push({ input: identifier, matched: file })
    }
  }
  return results
}

export function progressAt(preview: Preview, identifiers: string[], done: number): CopyProgress {
  const jobs = copyJobs(preview, identifiers)
  const bytesOf = (n: number): number =>
    jobs.slice(0, n).reduce((sum, j) => sum + (SIZES.get(j.file) ?? 0), 0)
  return {
    done,
    total: jobs.length,
    bytesDone: bytesOf(done),
    bytesTotal: bytesOf(jobs.length),
    current: jobs[Math.max(0, done - 1)]?.file ?? ''
  }
}

export interface ResultsView {
  outcome: ResultOutcome
  headline: string
  summary: string
  stats: { label: string; value: number }[]
  logs: { title: string; lines: string[] }[]
  missingText: string
}

export function resultsView(results: CopyResults, elapsed: number): ResultsView {
  return {
    outcome: resultOutcome(results),
    headline: resultHeadline(results),
    summary:
      `${results.success.length} copied, ${results.skipped.length} skipped, ` +
      `${results.notFound.length} not found, ${results.failed.length} failed · ${elapsed.toFixed(1)}s`,
    stats: [
      { label: 'COPIED', value: results.success.length },
      { label: 'SKIPPED', value: results.skipped.length },
      { label: 'NOT FOUND', value: results.notFound.length },
      { label: 'FAILED', value: results.failed.length }
    ],
    logs: [
      { title: 'Failed', lines: results.failed.map((f) => `${f.input} → ${f.matched}: ${f.error}`) },
      { title: 'Not found', lines: results.notFound },
      { title: 'Skipped', lines: results.skipped.map((s) => `${s.input} → ${s.matched}: ${s.reason}`) },
      { title: 'Copied', lines: results.success.map((s) => `${s.input} → ${s.matched}`) }
    ].filter((g) => g.lines.length > 0),
    missingText: missingListText(results.notFound)
  }
}

export interface AppView {
  source: string
  scanning: boolean
  sourceDone: boolean
  destDone: boolean
  numbersDone: boolean
  folderName: string
  destPreview: string
  existingInfo: string
  numbers: string
  format: FormatPreference
  identifierCount: number
  preview: Preview | null
  // Shown instead of the MatchList when there is nothing to match yet
  emptyLine: string
  summary: string
  status: { label: string; tone: StatusTone }
  matched: number
  ready: boolean
  running: boolean
  copyLabel: string
  progressLabel: string
  progressPercent: number
  press: DemoState['press']
  results: ResultsView | null
}

export function deriveView(state: DemoState): AppView {
  const { identifiers } = parseIdentifiers(state.numbers)
  const preview = previewOf(state)
  const fileCount = preview?.fileCount ?? 0
  const name = state.folderName.trim()
  const existing = DOWNLOADS[name]
  const sourceDone = !!state.source
  const destDone = !!name
  const numbersDone = identifiers.length > 0 && fileCount > 0
  const outcome = state.results ? resultOutcome(state.results) : null
  const status = footerStatus({
    job: state.job,
    outcome,
    hasSource: sourceDone,
    isScanning: state.scanning,
    hasDest: destDone,
    hasNumbers: identifiers.length > 0,
    fileCount,
    notEnoughSpace: false
  })
  const p = state.progress
  const progressPercent = !p ? 0 : p.bytesTotal > 0 ? (p.bytesDone / p.bytesTotal) * 100 : 0
  return {
    source: state.source,
    scanning: state.scanning,
    sourceDone,
    destDone,
    numbersDone,
    folderName: state.folderName,
    destPreview: `~/Downloads/${name || 'folder-name'}`,
    existingInfo: existing
      ? `Folder already exists in Downloads${existing.length > 0 ? ` (${plural(existing.length, 'file')})` : ''}, so photos will be added to it.`
      : '',
    numbers: state.numbers,
    format: state.format,
    identifierCount: identifiers.length,
    preview,
    emptyLine:
      identifiers.length === 0
        ? 'Awaiting input'
        : `${plural(identifiers.length, 'number')} · choose a source folder to see matches`,
    summary: preview ? summaryOf(preview) : '',
    status,
    matched: fileCount,
    ready: sourceDone && destDone && numbersDone && !state.scanning && state.job !== 'running',
    running: state.job === 'running',
    copyLabel:
      preview && fileCount > 0
        ? `Copy ${plural(fileCount, 'file')} · ${formatBytes(preview.totalBytes)}`
        : 'Start copy',
    progressLabel: p
      ? `${p.done} / ${p.total} · ${formatBytes(p.bytesDone)} of ${formatBytes(p.bytesTotal)}`
      : 'Starting…',
    progressPercent,
    press: state.press,
    results: state.results ? resultsView(state.results, state.elapsed) : null
  }
}

export interface Frame {
  // Milliseconds to wait after the previous frame
  delay: number
  state: DemoState
}

// The hero loop. Each beat is a real app state; typing produces one frame per character.
export function buildTimeline(): Frame[] {
  const frames: Frame[] = []
  let s: DemoState = EMPTY
  const push = (delay: number, patch: Partial<DemoState>): void => {
    s = { ...s, ...patch }
    frames.push({ delay, state: s })
  }
  const type = (key: 'source' | 'folderName', text: string, every: number): void => {
    for (let i = 1; i <= text.length; i++) push(every, { [key]: text.slice(0, i) })
  }

  push(0, {})
  // 1-2. Choose the card, it scans once (after the hero's pencil circle has drawn)
  push(1250, { press: 'source' })
  push(220, { press: null, scanning: true })
  type('source', SOURCE_PATH, 22)
  push(650, { scanning: false })
  // 3. Name the new folder in Downloads
  type('folderName', HERO_FOLDER, 45)
  // 4. Paste the client's messy list
  push(700, { numbers: CLIENT_LIST })
  // 5. RAW only -> Both
  push(2000, { format: 'both' })
  // 6. Copy with live progress
  push(1600, { press: 'copy' })
  const preview = previewOf(s)!
  const ids = parseIdentifiers(s.numbers).identifiers
  const total = copyJobs(preview, ids).length
  push(200, { press: null, job: 'running', progress: progressAt(preview, ids, 0) })
  for (let done = 1; done <= total; done++) push(260, { progress: progressAt(preview, ids, done) })
  // 7. The honest report
  push(400, { job: 'done', progress: null, results: simulateCopy(preview, ids), elapsed: 3.4 })
  return frames
}

// The settled state shown without JS, under reduced motion and on small screens:
// everything filled in, Both selected, ready to copy.
export const SETTLED: DemoState = {
  ...EMPTY,
  source: SOURCE_PATH,
  folderName: HERO_FOLDER,
  numbers: CLIENT_LIST,
  format: 'both'
}

export const HOLD_AFTER_LOOP = 3000

// For reduced motion: drop the per-character typing frames and give every remaining
// beat time to be read, so the demo steps instead of animating.
export function keyFrames(frames: Frame[]): Frame[] {
  return frames
    // A typing frame followed by another typing frame is mid-word: skip it
    .filter((f, i) => !(f.delay < 100 && i > 0 && (frames[i + 1]?.delay ?? 1000) < 100))
    .map((f, i) => ({ ...f, delay: i === 0 ? 0 : Math.max(f.delay, 1200) }))
}
