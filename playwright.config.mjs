import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT || 8051);
const baseURL = `http://127.0.0.1:${port}`;
const chromium = {
  browserName: 'chromium',
  launchOptions: { executablePath: process.env.CHROMIUM_BINARY },
};
const responsiveSmoke = 'responsive-release.spec.mjs';

export default defineConfig({
  testDir: './qa',
  testMatch: '*.spec.mjs',
  reporter: 'list',
  fullyParallel: true,
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  // 870+ cases with traces. Allow the full matrix to finish inside the
  // 18-minute Actions job, without changing the timeout of any one test.
  globalTimeout: process.env.CI ? 15 * 60_000 : undefined,
  use: {
    baseURL,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  projects: [
    { name: 'chromium', use: chromium },
    {
      name: 'chromium-tablet',
      testMatch: responsiveSmoke,
      use: {
        ...chromium, viewport: { width: 820, height: 1180 },
        isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      },
    },
    {
      name: 'webkit-iphone',
      testMatch: [responsiveSmoke, 'feature-destinations.spec.mjs', 'keyboard-continuity.spec.mjs',
        'list-metric-pricing.spec.mjs', 'meal-finder-parity.spec.mjs', 'pantry-bilingual-transfer.spec.mjs', 'cooking-guide.spec.mjs', 'gen3-*.spec.mjs', 'gen4-*.spec.mjs', 'gen5-*.spec.mjs', 'gen6-*.spec.mjs', 'strict-*.spec.mjs'],
      use: { ...devices['iPhone 16'], browserName: 'webkit' },
    },
  ],
  webServer: {
    command: `python3 qa/preview_server.py ${port}`,
    stderr: 'ignore',
    url: baseURL
  }
});
