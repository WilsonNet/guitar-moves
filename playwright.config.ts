import { defineConfig, devices } from '@playwright/test';

const url = `http://localhost:4329${process.env.BASE_PATH ?? '/wil-handbook'}/`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: url, launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'bun --bun astro preview --port 4329 --ignore-lock', url, reuseExistingServer: true },
});
