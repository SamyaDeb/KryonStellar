import { defineConfig } from '@playwright/test'

const integrated = process.env.LANDING_URL
const preview = 'http://127.0.0.1:5187'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  webServer: integrated ? undefined : {
    reuseExistingServer: false,
    command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort',
    url: preview,
  },
  use: {
    baseURL: integrated || preview,
    channel: 'chrome',
    viewport: { width: 1512, height: 850 },
  },
})
