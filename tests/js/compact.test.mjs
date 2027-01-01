// A large room: tight data, volumes by the year, documents whose image is not public, titles that changed their name.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from '../../asset/js/modele.js';
import * as INVENTED from './invented.mjs';

const open = () => M.construire(INVENTED.definition(), INVENTED.words(), { coupures: INVENTED.clippings(), numeros: INVENTED.issues(), piles: INVENTED.piles() });
const clipping = (m, n) => m.cles.get(`iwac-article-${String(n).padStart(7, '0')}`).objet, issue = (m, n) => m.cles.get(`iwac-issue-${String(n).padStart(7, '0')}`).objet;

test('dates: a year alone, days on both sides', () => {
  const said = (d) => M.dateLongue(M.lireDate(d));
  assert.equal(said('2010'), '2010');
  assert.equal(said('2007-02-15/2007-02-18'), '15 au 18 février 2007');
  assert.equal(said('2004-05-01/2004-06-30'), '1er mai au 30 juin 2004');
  assert.equal(said('2013-12-30/2014-01-07'), '30 décembre 2013 au 7 janvier 2014');
});

test('tight clippings read like the others', () => {
  const m = open(), c = clipping(m, 101);
  assert.deepEqual([c.id, c.f, c.j, c.l, c.t, c.a, c.s, c.g, c.source], ['11', 'iwac-article-0000101', 'La Gazette', 'Français', 'Le dernier jour de l’année', ['Awa N’Diaye'], ['Fête de l’Aïd'], ['Abidjan'], 'Bibliothèque d’essai']);
  assert.equal(clipping(m, 102).source, '');
  assert.equal(M.LANGUES[clipping(m, 401).l], 'ddn');
  assert.equal(c.r, undefined, 'its summary has not been asked for');
  M.resumer(c, 'L\'essentiel');
  assert.deepEqual([c.rl, c.r], ['', 'L’essentiel']);
  M.resumer(c, { fr: 'En français seulement' });
  assert.deepEqual([c.rl, c.r], ['fr', 'En français seulement']);
  M.resumer(c, undefined);
  assert.equal(c.r, '', 'asked for, and there is none');
  assert.equal(M.numeroDans('iwac-article-0007804'), '7804');
});

test('an image is public with its size, public with a size still unknown, or not public', () => {
  const m = open(), [known, unknown, none] = [103, 202, 203].map((n) => clipping(m, n));
  assert.deepEqual([known.m, known.supposee], [[[1, 20.5, 14.1]], false]);
  assert.equal(unknown.m.length, 1);
  assert.equal(unknown.supposee, true);
  assert.deepEqual([none.m, none.supposee], [[], false]);
  assert.deepEqual([known, unknown, none, clipping(m, 502), clipping(m, 401)].map(M.face), ['coupure', 'coupure', 'fiche', 'page', 'fiche']);
  assert.deepEqual([known, unknown, none].map(M.sansImage), [false, false, true]);
  assert.equal(M.ouvertures(none).length, 1, 'one goes to its date all the same');
  assert.deepEqual(M.ouvertures(none)[0], { n: 0, m: [] });
  assert.equal(M.vignette(none), null);
  assert.equal(M.vignette(known), null, 'no place on the sheet of loose clippings');
  assert.ok(M.dePres({ type: 'coupure', objet: none }), 'its card can be read close');
});

test('volumes by the year and by the quarter', () => {
  const m = open(), [gazette, courrier] = m.titres;
  assert.deepEqual(gazette.volumes.map((v) => [v.id, M.nomVolume(v), v.jours]), [['volume-gazette-1971', 'La Gazette, 1971', 365], ['volume-gazette-1972', 'La Gazette, 1972', 366]]);
  assert.deepEqual(courrier.volumes.map((v) => [v.id, M.nomVolume(v), v.jours]), [['volume-courrier-1973-t1', 'Le Courrier, janvier à mars 1973', 90], ['volume-courrier-1973-t2', 'Le Courrier, avril à juin 1973', 91]]);
  const [first, last] = gazette.volumes[0].coupures;
  assert.equal(first.t, 'Sans mois', 'without a month, it opens the year');
  assert.ok(first.u > 0 && first.u < 0.01 && last.u > 0.99 && last.u < 1);
  assert.equal(M.voisine(last, 1), gazette.volumes[1].coupures[0]);
  assert.equal(M.voisine(gazette.volumes[1].coupures[0], 1), null, 'a title ends where its name does');
  assert.equal(M.periode({ an: 1986, trim: 2 }), 'avril à juin 1986', 'a volume of which the collection has nothing');
  assert.equal(M.periode({ an: 1986 }), '1986');
});

test('a title that changed its name leads to the other', () => {
  const [gazette, courrier, eclair] = open().titres;
  assert.deepEqual([gazette.devient.titre, gazette.devient.an, courrier.etait.titre, courrier.etait.an], [courrier, 1973, gazette, 1973]);
  assert.equal(eclair.devient || eclair.etait, undefined);
  const wrong = INVENTED.definition();
  wrong.titres[0].suite = 'nowhere';
  assert.throws(() => M.construire(wrong, INVENTED.words(), { coupures: INVENTED.clippings(), numeros: INVENTED.issues(), piles: INVENTED.piles() }), /nowhere/);
});

test('issues: by date, then by number; double numbers; no number; no cover', () => {
  const m = open(), [lumiere, etoile] = m.periodiques;
  assert.deepEqual(lumiere.numeros.slice(0, 3).map(M.numeroDit), ['n° 0', 'n° 1', 'n° 2']);
  assert.deepEqual(etoile.numeros.map(M.numeroDit), ['1973', 'n° 3-4', 'n° 5']);
  assert.equal(M.dateLongue(etoile.numeros[1].date), 'mai à juin 1974');
  assert.deepEqual(etoile.numeros.map((n) => [n.couverture, n.l, n.source]), [[false, 'Arabe', 'Awa N’Diaye'], [true, 'Français', ''], [true, 'Français', 'Awa N’Diaye']]);
  assert.equal(issue(m, 1).une, 'L’entraide d’abord');
  assert.equal(issue(m, 1).toc, undefined, 'its contents have not been asked for');
  M.detailler(issue(m, 1), [{ p: [2], t: 'L\'éditorial' }]);
  assert.deepEqual(issue(m, 1).toc, [{ p: [2], t: 'L’éditorial' }]);
  assert.equal(M.dePres({ type: 'numero', objet: etoile.numeros[0] }), false, 'nothing to read on a sheet that only has its name');
  assert.deepEqual([etoile.numeros[0], etoile.numeros[1], lumiere.numeros[0]].map(M.face), ['couverture', 'couverture', 'une']);
});

test('a page of a periodical and its complete issues are two titles of one name', () => {
  const m = open();
  assert.equal(clipping(m, 502).titre, m.titres[4]);
  assert.equal(m.cles.get('titre-lumiere-pages').objet.nom, m.cles.get('lumiere').objet.nom);
});

test('the same week elsewhere: another country first, then the nearest day, one document a title', () => {
  const m = open(), found = M.memeSemaine(m, clipping(m, 202)).map(({ x, jours }) => [x.titre.nom, jours]);
  assert.deepEqual(found, [['L’Éclair', 2], ['La Feuille', -4], ['L’Éclair', 6], ['La Lumière', 0], ['La Lumière', 5]].map(([n, j]) => [n.replace('’', '\''), j]));
  assert.deepEqual(M.memeSemaine(m, clipping(m, 202), 2).map(({ x }) => x.f), ['iwac-article-0000301', 'iwac-article-0000401'], 'one a title before a second of the same');
  assert.deepEqual(M.memeSemaine(m, clipping(m, 501)), [], 'the day is not known');
  assert.deepEqual(M.memeSemaine(m, clipping(m, 102)), []);
  assert.ok(M.memeSemaine(m, issue(m, 1)).every(({ x }) => x.titre.nom !== 'La Lumière'), 'its own pages are not elsewhere');
});

test('thousands of documents are shelved at once', () => {
  const C = INVENTED.clippings(), I = INVENTED.issues(), day = (i) => new Date(Date.UTC(1973, 0, 1 + (i % 9000))).toISOString().slice(0, 10);
  C.titres.eclair = Array.from({ length: 7000 }, (_, i) => [100000 + i, 10000 + i, day(i), 0, `L'article numéro ${i}`, [0], [0, 1], [0], [], 1, 0]);
  I.titres.lumiere = Array.from({ length: 1400 }, (_, i) => [200000 + i, 10000 + i, day(i * 5), String(i), 8, 0, 0, 1, -1, 'À l\'honneur']);
  const t = performance.now(), m = M.construire(INVENTED.definition(), INVENTED.words(), { coupures: C, numeros: I, piles: INVENTED.piles() });
  assert.ok(performance.now() - t < 1500, 'nothing here grows with the square of the documents');
  assert.equal(m.titres[2].coupures.length, 7000);
  const u = performance.now();
  for (let i = 0; i < 200; i++) M.memeSemaine(m, m.coupures[i * 30]);
  assert.ok(performance.now() - u < 1500);
});
