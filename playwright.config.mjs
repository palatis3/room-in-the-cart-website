import { defineConfig } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT || 8051);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './qa',
  testMatch: '*.spec.mjs',
  reporter: 'list',
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL,
    browserName: 'chromium',
    reducedMotion: 'reduce',
    launchOptions: { executablePath: process.env.CHROMIUM_BINARY }
  },
  webServer: {
    command: `python3 qa/preview_server.py ${port}`,
    stderr: 'ignore',
    url: baseURL
  }
});
