// Every room: its card, its files and its data agree, and the engine knows nothing of it in advance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { asset, openRoom, ROOMS } from './room.mjs';

const size = (f) => fs.statSync(f).size;

for (const id of ROOMS) {
  const room = await openRoom(id), { model, definition, card, sources, file, json } = room;

  test(`${id}: room.json says what the room holds`, async () => {
    assert.equal(card.id, id);
    assert.deepEqual(card.documents, { clippings: model.coupures.length, issues: model.numeros.length });
    for (const lang of ['fr', 'en']) {
      const { words } = await openRoom(id, lang);
      assert.equal(card.place[lang], words.lieu, `the name of the room, in ${lang}`);
      assert.ok(card.title[lang] && card.teaser[lang] && card.summary[lang], lang);
      for (const n of Object.values(card.documents)) assert.match(card.summary[lang], new RegExp(`\\b${n}\\b`), `the summary in ${lang} gives the count ${n}`);
    }
    // PHP learns from this pair how the Omeka it runs in writes the address of a record.
    assert.ok(model.coupures.some((c) => Number(c.id) === card.first.id && c.f === card.first.identifier), 'first is a clipping of the room');
  });

  test(`${id}: the weights it announces are those of its files`, () => {
    const pictures = fs.readdirSync(file('img')).filter((f) => !f.startsWith('apercu-')).map((f) => `img/${f}`);
    const mastheads = Object.values(definition.logos).filter((l) => l.page).map((l) => l.f);
    for (const [light, other] of [['jour', 'nuit'], ['nuit', 'jour']]) {
      const files = ['data/salle.json', 'data/salle.png', 'data/matieres.json', `data/lumiere-${light}.png`, ...pictures.filter((f) => !f.endsWith(`-${other}.webp`)), ...mastheads];
      assert.equal(definition.poids[light], files.reduce((n, f) => n + size(file(f)), 0), `poids.${light} in definition.js`);
    }
    const least = Math.max(...Object.values(definition.poids)) / 1e6; // to which the engine, the data and the fonts add about one
    assert.ok(card.megabytes >= least && card.megabytes <= least + 2, `megabytes in room.json: ${least.toFixed(1)} for the room alone`);
  });

  test(`${id}: every document has its image in the collection`, () => {
    for (const c of model.coupures) {
      assert.deepEqual(Object.keys(sources.clippings[c.f] || {}), c.m.map((_, i) => String(i + 1)), c.f);
      for (const s of Object.values(sources.clippings[c.f])) assert.match(`${s.m} ${s.h}`, /^\d+ [0-9a-f]{40}$/, c.f);
    }
    assert.deepEqual(Object.keys(sources.clippings).sort(), model.coupures.map((c) => c.f).sort());
    assert.deepEqual(Object.keys(sources.covers).sort(), model.numeros.map((n) => n.f).sort());
    for (const s of Object.values(sources.covers)) assert.ok(s.c.length === 4 && s.w > 0 && /^[0-9a-f]{40}$/.test(s.h), JSON.stringify(s));
  });

  test(`${id}: every object drawn leads somewhere, and every document is drawn`, () => {
    const drawn = new Set(json('data/salle.json').objets.map((o) => o.k));
    for (const key of drawn) assert.ok(model.cles.has(key), key);
    for (const title of model.titres) {
      for (const v of title.volumes) assert.ok(drawn.has(v.id), v.id);
      for (const e of title.exemplaires) assert.ok(e.coupures.some((c) => drawn.has(c.f)), `${title.nom}, ${e.coupures[0].d}`);
    }
    for (const n of model.numeros) assert.ok(drawn.has(n.f), n.f);
  });

  test(`${id}: every light reading above the table sees some light`, () => {
    // One that fell inside a book reads nothing, and darkens the papers beside it: tools/workshop/sondes.py mends it.
    const { sondes } = json('data/salle.json'), count = sondes.x.length * sondes.y.length * sondes.z.length;
    for (const light of ['jour', 'nuit']) {
      assert.equal(sondes[light].length, count * 18, light);
      for (let i = 0; i < count; i++) assert.ok(sondes[light].slice(i * 18, i * 18 + 18).some((v) => v > 0), `${light}, reading ${i}`);
    }
  });

  test(`${id}: it holds no scan, only the thumbnails seen from across the room`, () => {
    for (const f of fs.readdirSync(file('.'), { recursive: true })) assert.ok(!/(^|[\\/])(coupures|unes)[\\/]/.test(f), f);
  });
}

test('the engine names no room and no newspaper', async () => {
  const names = new Set();
  for (const id of ROOMS) {
    const { definition } = await openRoom(id);
    names.add(id).add(id[0].toUpperCase() + id.slice(1));
    for (const t of [...definition.titres, ...definition.periodiques]) names.add(t.nom);
  }
  const pattern = new RegExp([...names].map((n) => `\\b${n.replace(/[’']/g, '[’\']')}\\b`).join('|'));
  for (const f of fs.readdirSync(path.join(asset, 'js'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    fs.readFileSync(path.join(asset, 'js', f), 'utf8').split('\n').forEach((line, i) => assert.doesNotMatch(line, pattern, `asset/js/${f}:${i + 1}`));
  }
});
