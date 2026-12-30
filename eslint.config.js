import js from '@eslint/js';
import globals from 'globals';

export default [
  // scripts/theme-token-guard.cjs is IWAC-theme's file, copied as it is.
  { ignores: ['asset/lib/', 'asset/dist/', 'vendor/', 'tools/workshop/', 'scripts/theme-token-guard.cjs'] },
  js.configs.recommended,
  {
    files: ['asset/**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, WorkerGlobalScope: 'readonly' } },
  },
  { files: ['asset/js/block.js'], languageOptions: { sourceType: 'script' } },
  {
    files: ['scripts/**/*.mjs', 'tests/**/*.mjs', 'tools/*.mjs', '*.js', '*.mjs'],
    // The browser tests also hold functions that Playwright runs in the page.
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
  },
];
