import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: 'http://localhost:3102',
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run start -- --hostname localhost --port 3102',
    url: 'http://localhost:3102/sr',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
