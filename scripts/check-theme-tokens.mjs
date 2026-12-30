// The page block against the design tokens of IWAC-theme, the theme of islam.zmo.de.
//   npm run lint:theme
//   node scripts/check-theme-tokens.mjs --against-theme-master    is this copy of the contract the theme's?
//
// The theme publishes its values in tokens.json and the rules in theme-token-guard.cjs. Both are copies here, as in
// IwacSearch and IwacVisualizations: change them in IWAC-theme, never in this repository.
// The room's own page is left out. It is printed without the theme and has a palette of its own, in room.css:
// tests/js/theme.test.mjs compares it with the same tokens.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import guard from './theme-token-guard.cjs';

guard.cli({
  root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  roots: [['asset/css', ['.css']], ['asset/js', ['.js']], ['view', ['.phtml']]],
  skip: (file) => file.endsWith('room.css'),
  ownPrefix: /^--iwac-reading-room-/,
  docs: 'AGENTS.md',
});
