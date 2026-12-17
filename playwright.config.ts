import { defineConfig, devices } from '@playwright/test';

import { parseEnv } from './src/lib/env.schema';

// Not "localhost": that name has two addresses, and the server listens on only one of them. When
// Firefox tries the other one, the page opens seconds later or not at all.
const HOST = '127.0.0.1';
const PORT = 4173;
const isCi = Boolean(process.env.CI);
// The pipeline sets these two for production. The tests then run with the real address of the API.
const { appName, apiBaseUrl } = parseEnv(process.env);
// Not with "pnpm preview": on Windows, pnpm reports an error when the server is stopped at the end.
const previewCommand = `node node_modules/vite/bin/vite.js preview --host ${HOST} --port ${PORT} --strictPort`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  // The longest test fills in several forms. On a busy computer, that takes more than a minute.
  timeout: 120_000,
  // The default of five seconds is not enough for the first page while other programs are busy.
  expect: { timeout: 15_000 },
  reporter: [[isCi ? 'github' : 'list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://${HOST}:${PORT}`,
    // Recording every test takes a lot of time, above all in WebKit.
    trace: 'on-first-retry',
  },
  // The three engines that are behind almost every browser. WebKit is the one of Safari.
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 10'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'safari', use: devices['Desktop Safari'] },
    { name: 'iphone', use: devices['iPhone 17'] },
  ],
  // Tests the files that get deployed, with the security headers of a real server. The mock API runs
  // outside of the app (tests/e2e/support/test.ts), so the build contains nothing that is made for tests.
  webServer: {
    // In CI, an earlier job has built dist/ already.
    command: isCi ? previewCommand : `pnpm build && ${previewCommand}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 180_000,
    // Every variable has a value here, so that a local .env file cannot change the outcome of a test.
    env: {
      VITE_APP_NAME: appName,
      VITE_API_BASE_URL: apiBaseUrl,
      VITE_API_TIMEOUT_MS: '15000',
      VITE_ENABLE_API_MOCKING: 'false',
      // Another address than the one of the tests, so that the header also has to fit with its badge.
      VITE_PRODUCTION_URL: 'https://app.example.com',
    },
  },
});
