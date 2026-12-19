// Checks every installer link in src/content/apps: it responds, has the stated size and
// carries the stated version. Run after editing an entry for a new release.
import { readdirSync, readFileSync } from 'node:fs'

const DIR = 'src/content/apps'
let failed = 0

for (const file of readdirSync(DIR)) {
  const app = JSON.parse(readFileSync(`${DIR}/${file}`, 'utf8'))
  for (const { url, sizeBytes } of app.downloads ?? []) {
    const problems = []
    if (!url.includes(app.version)) problems.push(`URL does not contain version ${app.version}`)
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20_000) })
      const size = Number(res.headers.get('content-length'))
      if (!res.ok) problems.push(`HTTP ${res.status}`)
      else if (size !== sizeBytes) problems.push(`sizeBytes is ${sizeBytes}, the file is ${size}`)
    } catch (error) {
      problems.push(String(error))
    }
    if (problems.length) failed++
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${url}${problems.map((p) => `\n     ${p}`).join('')}`)
  }
}

if (failed) process.exit(1)
