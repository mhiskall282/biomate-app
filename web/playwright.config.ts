import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Locally we can drive the installed Microsoft Edge (PW_CHANNEL=msedge); CI uses Playwright's Chromium.
const channel = process.env.PW_CHANNEL || undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // One shared server hashes passwords with scrypt (~0.5 s each, by design) while other workers drive
  // 3D and lab pages; on modest machines 30 s per test is too tight. A time budget, not a weaker assertion.
  timeout: 60_000,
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
    // Cross-browser runs (PW_ALL_BROWSERS=1): Firefox, and WebKit as the closest stand-in for iPhone Safari.
    ...(process.env.PW_ALL_BROWSERS
      ? [
          { name: 'firefox', timeout: 120_000, use: { ...devices['Desktop Firefox'] } },
          // Playwright's WebKit on Windows is much slower than Safari on a phone, hence the longer budget.
          { name: 'webkit-iphone', timeout: 120_000, use: { ...devices['iPhone 14'] } },
        ]
      : []),
  ],
  globalSetup: './e2e/global-setup.ts',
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
      AUTH_REQUESTS_PER_15_MIN_PER_IP: '100000',
      // In-memory PostgreSQL (PGlite): every run starts empty and leaves nothing behind.
      DATA_DIR: '',
      PWNED_PASSWORD_CHECK: '0',
      BOOTSTRAP_ADMIN_USERNAME: 'e2e-admin',
      BOOTSTRAP_ADMIN_PASSWORD: 'e2e bootstrap only passphrase',
    },
  },
});
