import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.A11Y_BASE_URL ?? 'http://127.0.0.1:8888';
const htmlOutputFolder =
  process.env.PLAYWRIGHT_HTML_OUTPUT_DIR || 'playwright-report';
const recordingMode = process.env.CI ? 'on-first-retry' : 'retain-on-failure';

export default defineConfig({
  testDir: './tests/accessibility',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: htmlOutputFolder }]]
    : 'list',
  use: {
    baseURL,
    trace: recordingMode,
    screenshot: 'only-on-failure',
    video: recordingMode,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
