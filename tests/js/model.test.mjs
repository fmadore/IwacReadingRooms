// The model: how the documents are shelved, and that one can go through all of them.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from '../../asset/js/modele.js';
import { LIEU, ouvrirLieu } from '../../asset/js/lieu.js';
import { pageDuJour } from '../../asset/js/miseenpage.js';
import { openRoom, ROOMS } from './room.mjs';

test('dates: a day, a month alone, a quarter', () => {
  assert.equal(`${M.jourSemaine(M.lireDate('2015-09-28'))} ${M.dateLongue(M.lireDate('2015-09-28'))}`, 'lundi 28 septembre 2015');
  assert.equal(M.dateLongue(M.lireDate('1970-01-01')), '1er janvier 1970');
  assert.equal(M.dateLongue(M.lireDate('1996-07')), 'juillet 1996');
  assert.equal(M.dateLongue(M.lireDate('2015-06/2015-08')), 'juin à août 2015');
  assert.equal(M.dateLongue(M.lireDate('2016-11/2017-01')), 'novembre 2016 à janvier 2017');
});

test('French punctuation gets its space, even where a record forgot it', () => {
  assert.equal(M.espacer('Manipulé ou manipulateur?'), 'Manipulé ou manipulateur\u00a0?');
  assert.equal(M.espacer('Demain, le Ramadan ! Vraiment ?!'), 'Demain, le Ramadan\u00a0! Vraiment\u00a0?!');
  assert.equal(M.espacer('« Qui sommes-nous?» n° 12'), '«\u00a0Qui sommes-nous\u00a0?» n°\u00a012');
  assert.equal(M.espacer('https://exemple.org/?page=2'), 'https://exemple.org/?page=2');
});
test('years, as labels write them', () => {
  assert.deepEqual(M.deplierAnnees('1963/70/2000/01'), [1963, 1970, 2000, 2001]);
  assert.equal(M.plierAnnees([1963, 1970, 2000, 2001]), '1963/70/2000/01');
});

for (const id of ROOMS) {
  const { model, definition } = await openRoom(id);
  const walk = (first) => {
    const seen = new Set();
    for (let c = first; c; c = M.voisine(c, 1)) {
      assert.ok(!seen.has(c), `${c.f} comes twice`);
      seen.add(c);
      const next = M.voisine(c, 1);
      if (next) assert.equal(M.voisine(next, -1), c, `back from ${next.f}`);
    }
    return seen.size;
  };

  test(`${id}: from one clipping to the next, one goes through all of them once`, () => {
    for (const t of model.titres.filter((t) => t.volumes.length)) assert.equal(walk(t.volumes[0].coupures[0]), t.coupures.length, t.nom);
    for (const pile of model.tas) assert.equal(walk(pile.coupures[0]), pile.coupures.length, pile.id);
  });

  test(`${id}: a periodical's issues follow their dates`, () => {
    for (const p of model.periodiques) {
      let n = p.numeros[0], count = 0;
      assert.equal(n.avant, null);
      // Two issues of one date follow their numbers.
      for (; n; n = n.apres) { count++; const next = n.apres; if (next) assert.ok(n.date.t < next.date.t || (n.date.t === next.date.t && !(parseInt(n.n, 10) > parseInt(next.n, 10))), n.f); }
      assert.equal(count, p.numeros.length, p.nom);
    }
    const places = model.numeros.map((n) => n.u).filter((u) => u >= 0);
    assert.equal(new Set(places).size, places.length, 'each cover has its own place on the sheet');
    assert.ok(places.every((u) => u < definition.planche.colonnes * definition.planche.rangs));
  });

  test(`${id}: on a page of a bound volume, clippings neither overlap nor run off`, () => {
    ouvrirLieu(definition); // the last room opened is another one
    const PAGE = LIEU.page;
    for (const c of model.coupures.filter((c) => c.volume)) {
      const openings = M.ouvertures(c);
      assert.equal(openings.flatMap((o) => o.m).length, c.m.length, `${c.f}: every piece is on a page`);
      // Without a page number, each image of a clipping has a page of its own.
      for (const [o, k] of openings.flatMap((view, o) => view.m.map(([k]) => [o, k]))) {
        const page = M.pageDe(c, k), placed = pageDuJour(c, page, o);
        assert.ok(placed.some((q) => q.c === c && q.k === k), `${c.f}-${k} is on its page`);
        // Whichever clipping of the page one comes from, the page is the same.
        for (const other of c.memeJour) if (page && other.m.some(([z]) => M.pageDe(other, z) === page)) assert.equal(pageDuJour(other, page), placed);
        for (const a of placed) {
          assert.ok(a.x >= PAGE.marge - 0.05 && a.x + a.l <= PAGE.l - PAGE.marge + 0.06, `${a.c.f} runs into the margin`);
          assert.ok(a.y >= (page === 1 ? PAGE.une : PAGE.haut) - 0.01 && a.y + a.h <= PAGE.bas + 0.02, `${a.c.f} runs off the page`);
          for (const b of placed) if (a !== b) assert.ok(a.x + a.l <= b.x + 0.05 || b.x + b.l <= a.x + 0.05 || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.c.f} and ${b.c.f} overlap`);
        }
      }
    }
  });
}

test('togo: what the curator counted', async () => {
  const { model } = await openRoom('togo'), [bound] = model.titres, loose = model.titres.filter((t) => t.range === 'vrac');
  assert.deepEqual([bound.volumes.length, bound.coupures.length], [35, 302]);
  assert.equal(loose.reduce((n, t) => n + t.coupures.length, 0), 27);
  assert.deepEqual(model.tas.map((q) => q.exemplaires.length), [8, 8, 7, 1, 1, 1]);
  assert.deepEqual(model.periodiques.map((p) => p.numeros.length), [15, 6]);
  const c = model.cles.get('iwac-article-0012394').objet;
  assert.equal(`${M.dateLongue(c.date)}, ${M.nomVolume(c.volume)}, ${c.memeJour.length}`, '28 septembre 2015, Togo-Presse, juillet à septembre 2015, 7');
});
