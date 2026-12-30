// The page block in a browser, in a running Omeka S: see theme.spec.mjs.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), up = process.env.OMEKA_URL;

export default defineConfig({
  testDir: '.',
  testMatch: 'theme.spec.mjs',
  // Not where the tests in tests/browser put theirs: each run empties its folder, the other one's with it.
  outputDir: path.join(here, 'test-results'),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  // PHP's own server answers one request at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: path.join(here, 'playwright-report') }]] : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: up || `http://127.0.0.1:${process.env.OMEKA_PORT || 8098}`, trace: 'retain-on-failure' },
  // It installs Omeka and checks its pages first; it says so when it is done.
  webServer: up ? undefined : { command: 'php tests/omeka/render.php --serve', cwd: root, wait: { stdout: /Serving/ }, stdout: 'pipe', timeout: 240_000 },
});
