// The two languages of the page say the same things: the same keys, of the same kind, everywhere.
import assert from 'node:assert/strict';
import test from 'node:test';
import fr from '../../asset/js/textes/fr.js';
import en from '../../asset/js/textes/en.js';
import { openRoom, ROOMS } from './room.mjs';

/** Every key, with its kind: « boutons.jour: string », « rangs(2): function ». A list counts its entries. */
function shape(x, path = '') {
  if (typeof x === 'function') return [`${path}(): function`];
  if (Array.isArray(x)) return x.flatMap((v, i) => shape(v, `${path}[${i}]`));
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
  return [`${path}: ${typeof x}`];
}

test('the engine: fr.js and en.js have the same keys', () => assert.deepEqual(shape(en).sort(), shape(fr).sort()));

for (const id of ROOMS) {
  const [french, english] = [await openRoom(id, 'fr'), await openRoom(id, 'en')];
  test(`${id}: mots.fr.js and mots.en.js have the same keys`, () => assert.deepEqual(shape(english.words).sort(), shape(french.words).sort()));
  test(`${id}: no text is left empty`, () => {
    // In a list, an empty entry is an empty line: that of a handwritten note.
    for (const { words } of [french, english]) JSON.stringify(words, (k, v) => { assert.ok(v !== '' || /^\d+$/.test(k), k); return v; });
  });
  test(`${id}: a document has a summary in both languages, or the page says why not`, () => {
    for (const { model, words } of [french, english]) for (const c of model.coupures) assert.ok(c.r || words.sansResume[c.f], c.f);
    // A summary that exists in French only says so: the page marks its language.
    for (const c of english.model.coupures) assert.ok(!c.rl || c.rl === 'fr', c.f);
  });
}
