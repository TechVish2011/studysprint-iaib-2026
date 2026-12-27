import { defineConfig } from '@playwright/test';

const useEmulators = process.env.VITE_STUDYSPRINT_EMULATORS === '1';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    channel: 'chrome',
  },
  webServer: {
    command: `npm run ${useEmulators ? 'dev' : 'preview'} -- --port 4173 --strictPort --host 127.0.0.1`,
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI && !useEmulators,
    timeout: 30000,
  },
});
