import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Locally we can drive the installed Microsoft Edge (PW_CHANNEL=msedge); CI uses Playwright's Chromium.
const channel = process.env.PW_CHANNEL || undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel } },
  ],
  webServer: {
    command: 'node ../backend/src/server.js',
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      PORT: String(PORT),
      WEB_DIST_DIR: 'dist',
      OPENAI_API_KEY: '',
      KHAYA_API_KEY: '',
      YOUTUBE_API_KEY: '',
      AI_REQUESTS_PER_15_MIN_PER_IP: '10000',
      DAILY_AI_REQUEST_LIMIT: '100000',
    },
  },
});
