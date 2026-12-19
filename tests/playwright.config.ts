import { defineConfig, devices } from '@playwright/test'

const PORT = 4329
const baseURL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    command: `pnpm exec astro preview --ignore-lock --port ${PORT}`,
    cwd: '..',
    url: baseURL,
    reuseExistingServer: false
  }
})
