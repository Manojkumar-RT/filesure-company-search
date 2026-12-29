import { defineConfig } from '@playwright/test'
const baseURL = process.env.TEST_URL || 'http://127.0.0.1:4173/'
export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  use: { baseURL, launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  webServer: process.env.TEST_URL
    ? undefined
    : { command: 'npm run preview', url: baseURL, reuseExistingServer: true },
})
