// The browser tests: the module's own pages and its built engine, on a local server, without Omeka or the network.
//   npm run build && npm run test:browser
import { defineConfig, devices } from '@playwright/test';

const port = 8141, base = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.spec.mjs',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: base, trace: 'retain-on-failure' },
  webServer: { command: `node tests/browser/server.mjs ${port} --built`, url: `${base}/s/westafrica/reading-room/togo`, reuseExistingServer: !process.env.CI },
  projects: [
    // SwiftShader draws the room on the processor: a machine without a graphics card can run the test, slowly.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } } },
    { name: 'firefox', use: devices['Desktop Firefox'], grepInvert: /@drawing|@axe/ },
    { name: 'webkit', use: devices['Desktop Safari'], grepInvert: /@drawing|@axe/ },
  ],
});
