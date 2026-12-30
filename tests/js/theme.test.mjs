// The room's own page and IWAC-theme. It is printed without the theme, in the theme's colours and faces, under other
// names: they are compared here with tokens.json, which the theme publishes. The page block is scripts/check-theme-tokens.mjs's.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { asset } from './room.mjs';

const css = fs.readFileSync(path.join(asset, 'css/room.css'), 'utf8');
const tokens = JSON.parse(fs.readFileSync(path.join(asset, '../tokens.json'), 'utf8'));
const long = (hex) => (hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex).toLowerCase();

/** The names in room.css, and the theme's. */
const COLOURS = {
  surface: 'surface', creux: 'surface-sunken', leve: 'surface-raised',
  encre: 'ink', 'encre-forte': 'ink-strong', 'encre-claire': 'ink-light', 'encre-douce': 'ink-subtle',
  filet: 'border-light', bord: 'border', 'bord-fort': 'border-strong',
  bleu: 'primary', 'bleu-vif': 'primary-hover', 'sur-bleu': 'ink-on-primary',
};
const FACES = { titre: 'font-headings', texte: 'font-serif-text', outil: 'font-body', etroit: 'font-condensed' };

test('the colours of the page are the theme’s, light and dark', () => {
  const page = {}, theme = {};
  for (const [name, token] of Object.entries(COLOURS)) {
    const [, light, dark] = css.match(new RegExp(`--${name}:light-dark\\((#[\\da-f]+),(#[\\da-f]+)\\)`, 'i')) || [];
    page[name] = light && [long(light), long(dark)];
    theme[name] = [tokens.light[`--${token}`], tokens.dark[`--${token}`]];
  }
  assert.deepEqual(page, theme);
});

test('the faces of the page are the theme’s, in weights it has', () => {
  const declared = [...css.matchAll(/@font-face\{font-family:"([^"]+)";font-weight:(\d+)(?: (\d+))?/g)];
  for (const [name, token] of Object.entries(FACES)) {
    const { family, normal } = tokens.fonts[`--${token}`];
    assert.equal(css.match(new RegExp(`--${name}:"([^"]+)"`))?.[1], family, name);
    const faces = declared.filter(([, f]) => f === family);
    assert.ok(faces.length, `${family} is loaded`);
    // A variable font is one file for every weight.
    for (const [, , weight] of faces.filter(([, , , to]) => !to)) assert.ok(normal.some(([from, to]) => from <= weight && weight <= to), `${family} ${weight}`);
  }
});
