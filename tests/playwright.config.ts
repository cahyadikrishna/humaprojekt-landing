import { defineConfig, devices } from '@playwright/test'

// The real site, and a build that also contains the fake apps in tests/fixtures/apps
const SITE = 4329
const FIXTURES = 4330
const url = (port: number) => `http://localhost:${port}`
const preview = (port: number, outDir: string) => ({
  command: `pnpm exec astro preview --ignore-lock --port ${port} --outDir ${outDir}`,
  cwd: '..',
  url: url(port),
  reuseExistingServer: false
})
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
const mobile = devices['Pixel 7']

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: url(SITE) },
  projects: [
    { name: 'desktop', testIgnore: 'fixtures/**', use: desktop },
    { name: 'mobile', testIgnore: 'fixtures/**', use: mobile },
    // Safari reports taps and sizes some layouts differently from Chromium
    { name: 'iphone', testMatch: ['site/apps.spec.ts', 'site/motion.spec.ts', 'site/print.spec.ts', 'site/shell.spec.ts'], use: devices['iPhone 14'] },
    { name: 'fixtures', testMatch: 'fixtures/**', use: { ...desktop, baseURL: url(FIXTURES) } },
    { name: 'fixtures-mobile', testMatch: 'fixtures/**', use: { ...mobile, baseURL: url(FIXTURES) } }
  ],
  webServer: [preview(SITE, 'dist'), preview(FIXTURES, 'dist-fixtures')]
})
