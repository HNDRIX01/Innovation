import { defineConfig } from '@playwright/test'

// Uses the Edge already installed on Windows, so nothing is downloaded.
// Set WASLA_BROWSER=chrome to run in Chrome.
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true,
  workers: 6,
  timeout: 12_000,
  expect: { timeout: 4_000 },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.WASLA_BROWSER ?? 'msedge',
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'npm start', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
})
