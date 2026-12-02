import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  // One retry on CI absorbs slow-runner flakes; locally a failure shows immediately.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    // Browsers run in UTC so date-based tests behave the same on any machine.
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'phone',
      use: {
        ...devices['iPhone 13'],
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: {
    // Real Worker + a fresh local D1 database each run, with dev-only sign-in/checkout shortcuts.
    command: 'npm run start:e2e',
    url: 'http://localhost:4173/api/me',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
