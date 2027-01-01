// Every room: its card, its files and its data agree, and the engine knows nothing of it in advance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { emblemeDe, numeroDans, sansImage } from '../../asset/js/modele.js';
import { ouvrirLieu } from '../../asset/js/lieu.js';
import { loaded, weigh } from '../../tools/weights.mjs';
import { asset, openRoom, ROOMS } from './room.mjs';

/** A count as either language writes it: 6805, 6 805 or 6,805. */
const count = (n) => new RegExp(`(?<!\\d)${String(n).replace(/\B(?=(\d{3})+$)/g, '[\\s.,]?')}(?!\\d)`);

for (const id of ROOMS) {
  const room = await openRoom(id), { model, definition, card, sources, file, json, has } = room;

  test(`${id}: room.json says what the room holds`, async () => {
    assert.equal(card.id, id);
    assert.deepEqual(card.documents, { clippings: model.coupures.length, issues: model.numeros.length });
    for (const lang of ['fr', 'en']) {
      const { words } = await openRoom(id, lang);
      assert.equal(card.place[lang], words.lieu, `the name of the room, in ${lang}`);
      assert.ok(card.title[lang] && card.teaser[lang] && card.summary[lang], lang);
      for (const n of Object.values(card.documents)) assert.match(card.summary[lang], count(n), `the summary in ${lang} gives the count ${n}`);
    }
    // PHP learns from this pair how the Omeka it runs in writes the address of a record.
    assert.ok(model.coupures.some((c) => Number(c.id) === card.first.id && c.f === card.first.identifier), 'first is a clipping of the room');
  });

  test(`${id}: exposure corrections point at real camera stops`, () => {
    const stops = json('data/stops.json');
    for (const [light, a] of Object.entries(definition.ambiances)) {
      for (const [stop, value] of Object.entries(a.oeil)) {
        assert.ok(Object.hasOwn(stops, stop) && value > 0, `${light}: ${stop}`);
      }
    }
  });

  if (definition.coins?.some((k) => k.comparaison)) {
    test(`${id}: guided comparisons start with two public images from the selection`, async () => {
      for (const lang of ['fr', 'en']) {
        const { model: m } = await openRoom(id, lang);
        for (const corner of m.coins.filter((k) => k.comparaison)) {
          const keys = corner.proches.map((q) => q.cle);
          assert.ok(corner.comparer && corner.ouvrir, corner.id);
          assert.equal(corner.comparaison.length, 2);
          assert.equal(new Set(corner.comparaison).size, 2);
          for (const key of corner.comparaison) {
            assert.ok(keys.includes(key), key);
            assert.ok(!sansImage(m.cles.get(key).objet), key);
          }
        }
      }
    });
  }

  test(`${id}: the weights it announces are those of its files`, () => {
    for (const light of ['jour', 'nuit']) assert.equal(definition.poids[light], weigh(room, loaded(room, light)), `poids.${light} in definition.js: run « node tools/weights.mjs ${id} »`);
    const data = ['clippings', 'issues', 'piles', 'coins', 'stops', 'summaries.fr'].map((f) => `data/${f}.json`).concat('sources.json').filter(has);
    const least = (Math.max(...Object.values(definition.poids)) + weigh(room, data)) / 1e6; // to which the engine and the fonts add about one
    assert.ok(card.megabytes >= least && card.megabytes <= least + 2, `megabytes in room.json: ${least.toFixed(1)} for the room alone`);
  });

  test(`${id}: every picture it holds is used`, () => {
    const used = new Set(['jour', 'nuit'].flatMap((light) => [...loaded(room, light), `img/apercu-${light}.webp`, `img/apercu-${light}-large.webp`]));
    const previews = definition.planche?.vignettes;
    if (previews) {
      used.add(previews);
      const expected = model.numeros.filter((x) => x.u >= 0 && !sansImage(x)).map((x) => `${x.f}.webp`);
      assert.deepEqual(fs.readdirSync(file(previews)).sort(), expected.sort(), 'only public covers from the drawing');
      for (const name of expected) {
        const bytes = fs.statSync(file(`${previews}/${name}`)).size;
        assert.ok(bytes > 0 && bytes <= 24 * 1024, `${name}: ${bytes} bytes`);
      }
    }
    for (const f of fs.readdirSync(file('img'))) assert.ok(used.has(`img/${f}`), `img/${f}`);
    // A masthead comes when a page shows it: its file is there, and a title of the room bears its name.
    ouvrirLieu(definition);
    const mastheads = new Set([...definition.titres, ...definition.periodiques].flatMap((t) => [t.nom, t.journal]).filter((n) => typeof n === 'string').map((n) => emblemeDe(n)?.f));
    for (const [name, l] of Object.entries(definition.logos || {})) { assert.ok(has(l.f), l.f); assert.ok(mastheads.has(l.f), `${name}: no title of this name`); assert.ok(l.l > 0 && l.h > 0, name); }
    for (const f of has('logos') ? fs.readdirSync(file('logos')) : []) assert.ok(mastheads.has(`logos/${f}`), `logos/${f}`);
  });

  test(`${id}: every public image has its address in the collection, and nothing else has one`, () => {
    // A small room gives them all at once; a large one (definition.parties), title by title.
    const parts = new Map([...model.titres, ...model.periodiques].map((t) => [t.id, definition.parties && has(`data/sources/${t.id}.json`) ? json(`data/sources/${t.id}.json`) : {}]));
    const address = (x) => (definition.parties ? parts.get(x.titre.id)[numeroDans(x.f)] : x.m ? sources.clippings[x.f] : sources.covers[x.f]);
    for (const c of model.coupures) {
      assert.deepEqual(Object.keys(address(c) || {}), c.m.map((_, i) => String(i + 1)), c.f);
      for (const s of Object.values(address(c) || {})) assert.match(`${s.m} ${s.h}`, /^\d+ [0-9a-f]{40}$/, c.f);
    }
    // A cover comes with the way to straighten its photograph, or it is shown as the collection keeps it.
    for (const n of model.numeros) { const s = address(n); assert.equal(!s, sansImage(n), n.f); if (s) assert.ok(/^[0-9a-f]{40}$/.test(s.h) && (s.telle || (s.c.length === 4 && s.w > 0)), `${n.f}: ${JSON.stringify(s)}`); }
    const given = (definition.parties ? [...parts.values()] : Object.values(sources)).reduce((n, part) => n + Object.keys(part).length, 0);
    assert.equal(given, [...model.coupures, ...model.numeros].filter((x) => !sansImage(x)).length, 'an address belongs to no document of the room');
  });

  test(`${id}: every object drawn leads somewhere, and every document is drawn`, () => {
    const { objets, notes = [] } = json('data/salle.json'), drawn = new Set(objets.map((o) => o.k));
    // A shelf also holds the volumes of which the collection has nothing: a note says so.
    const empty = new Set(notes.filter((n) => n.quoi === 'vide').map((n) => `volume-${n.titre}-${n.an}${n.trim ? `-t${n.trim}` : ''}`));
    // A disc has no page of its own: it leads to its record, from the corner that holds it.
    const discs = new Set(model.coins.flatMap((c) => c.donnees).filter((d) => d.quoi === 'disque').map((d) => d.f));
    for (const disc of discs) assert.ok(drawn.has(disc), disc);
    for (const key of drawn) assert.notEqual(model.cles.has(key) || discs.has(key), empty.has(key), key);
    for (const key of empty) assert.ok(drawn.has(key), `${key}: a note about a volume that is not there`);
    for (const title of model.titres) {
      for (const v of title.volumes) assert.ok(drawn.has(v.id), v.id);
      for (const e of title.exemplaires) assert.ok(e.coupures.some((c) => drawn.has(c.f)), `${title.nom}, ${e.coupures[0].d}`);
    }
    // Hundreds of issues do not fit in a rack: some of them are drawn, and the page lists the others.
    for (const p of model.periodiques) assert.ok(p.numeros[definition.parties ? 'some' : 'every']((n) => drawn.has(n.f)), p.nom);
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

test('a door that leads to a document of another room finds it there', async () => {
  for (const id of ROOMS) for (const lang of ['fr', 'en']) {
    const { words } = await openRoom(id, lang);
    for (const [corner, K] of Object.entries(words.coins || {})) for (const [other, link] of Object.entries(K.vers || {})) {
      assert.ok(ROOMS.includes(other), `${id}, ${corner}: there is no room « ${other} »`);
      const { model } = await openRoom(other, lang), found = [...model.coupures, ...model.numeros].find((x) => x.f === link.cle);
      assert.ok(found, `${id}, ${corner} (${lang}): ${link.cle} is not in the room « ${other} »`);
      if (found.t) assert.deepEqual([link.titre, link.l || 'Français'], [found.t, found.l], `${id}, ${corner} (${lang}): the title of ${link.cle}, and its language`);
    }
  }
});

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
