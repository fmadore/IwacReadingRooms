// The reading table: what is set aside, in which order, what the browser remembers, and where each document lies.
import assert from 'node:assert/strict';
import test from 'node:test';
import { adresseDe, creerDecote, motsCommuns, ordonner, PLACES, tableVenue } from '../../asset/js/decote.js';
import { empiler, etaler, lever } from '../../asset/js/etalage.js';
import fr from '../../asset/js/textes/fr.js';
import { openRoom, ROOMS } from './room.mjs';

/** What the browser remembers, without a browser. */
const memory = (kept = null) => ({ kept, lire() { return this.kept; }, ecrire(x) { this.kept = structuredClone(x); } });

for (const id of ROOMS) {
  const { model, definition } = await openRoom(id);
  const documents = [...model.cles].filter(([, d]) => d.type === 'coupure' || d.type === 'numero').map(([key]) => key);
  const some = (n, from = 0) => Array.from({ length: n }, (_, i) => documents[from + Math.floor((i * (documents.length - from)) / n)]);

  test(`${id}: documents stay on the table in the order they were found, or by date`, () => {
    const browser = memory(), table = creerDecote(model, browser), keys = some(5).reverse();
    assert.equal(table.ajouter(...keys), 5);
    assert.deepEqual(model.table.documents.map((d) => d.cle), keys);
    table.trier(true);
    const dates = model.table.documents.map((d) => d.objet.date.t);
    assert.deepEqual(dates, [...dates].sort((a, b) => a - b));
    assert.deepEqual(table.cles, keys, 'the order they were found in is not lost');
    // One more document takes its place among the dates.
    const [other] = documents.filter((k) => !keys.includes(k));
    table.ajouter(other);
    assert.deepEqual(model.table.documents, ordonner(model.table.trouves, true));
    table.retirer(other); table.trier(false);
    assert.deepEqual(model.table.documents.map((d) => d.cle), keys);
    assert.deepEqual(browser.kept, { documents: keys, ordre: 'trouvaille' });
    table.vider();
  });

  test(`${id}: the table holds ${PLACES} documents, each once, and nothing that is not one`, () => {
    const table = creerDecote(model, memory()), place = [...model.cles].find(([, d]) => d.type === 'titre')[0];
    assert.equal(table.ajouter('nowhere', place, 'salle', documents[0], documents[0]), 1);
    assert.equal(table.ajouter(...documents.slice(1, PLACES + 3)), PLACES - 1);
    assert.ok(table.plein);
    assert.equal(table.ajouter(documents[PLACES + 5]), 0);
    assert.equal(table.nombre, PLACES);
    table.vider();
  });

  test(`${id}: what the browser remembers comes back, and nothing it cannot read stops the visit`, () => {
    const keys = some(3);
    for (const [kept, expected, byDate] of [[{ documents: keys, ordre: 'date' }, 3, true], [{ documents: [...keys, 'gone since'] }, 3, false], [null, 0, false], ['nonsense', 0, false], [{ documents: 'nonsense' }, 0, false], [{ documents: [null, 4, {}] }, 0, false]]) {
      const table = creerDecote(model, memory(kept));
      table.relire();
      assert.deepEqual([table.nombre, model.table.parDate], [expected, byDate], JSON.stringify(kept));
    }
    creerDecote(model, memory()).relire();
  });

  test(`${id}: a table's address gives the same table to someone else`, () => {
    const table = creerDecote(model, memory()), keys = some(4);
    assert.equal(adresseDe(model.table), 'table');
    table.ajouter(...keys);
    const address = adresseDe(model.table), received = tableVenue(model, address);
    assert.deepEqual(received.documents.map((d) => d.cle), keys);
    assert.ok(received.venue && table.meme(received.documents));
    assert.equal(tableVenue(model, 'table=nowhere,salle'), null);
    // It can also name two of them, to be seen side by side: the one kept in view, then the one facing it.
    const [a, b, c] = keys, two = (address_) => tableVenue(model, address_).deux;
    assert.deepEqual([received.deux, two(adresseDe(model.table, [b, c])), two(`${address}&garde=${b}`)], [null, [b, c], [b, a]]);
    assert.deepEqual(tableVenue(model, adresseDe(model.table, [b, c])).documents.map((d) => d.cle), keys);
    for (const wrong of [`&garde=nowhere&face=${a}`, '&garde=', `&face=${a}`]) assert.equal(two(address + wrong), null, wrong);
    for (const wrong of ['nowhere', b, '']) assert.deepEqual(two(`${address}&garde=${b}&face=${wrong}`), [b, a], `facing “${wrong}”`);
    assert.equal(two(`table=${a}&garde=${a}&face=${a}`), null, 'one document faces nothing');
    assert.equal(tableVenue(model, `table=${documents.slice(0, PLACES + 4).join(',')}`).documents.length, PLACES);
    table.vider();
  });

  const P = definition.plateau;
  test(`${id}: the free part of the table is inside the table`, () => {
    assert.ok(P.x[0] <= P.fond[0] && P.fond[1] <= P.x[1] && P.x[1] <= P.bout && P.epais >= 0);
    assert.ok(P.z[0] < P.devant && P.devant < P.z[1]);
  });

  // The largest sheets, small ones, and the sizes this room really holds.
  const real = definition.titres.flatMap((t) => (t.l && t.h ? [[t.l, t.h]] : [])), SIZES = [[[29.7, 42]], [[21, 14.8], [29.7, 42], [14.8, 21]], [[42, 29.7], [21, 29.7]], ...(real.length ? [real] : [])];
  test(`${id}: spread out, documents lie on the table and show their name and date`, () => {
    for (const sizes of SIZES) for (let n = 1; n <= PLACES; n++) for (const view of [[1440, 750], [800, 550], [390, 480], [740, 300], [720, 750], [400, 470], [390, 330]]) { // the last three: beside or under a document kept in view
      const docs = Array.from({ length: n }, (_, i) => ({ l: sizes[i % sizes.length][0], h: sizes[i % sizes.length][1], id: 1234 + i * 57 }));
      const places = etaler(docs, P, view), what = (i) => `${n} documents, ${view.join(' × ')}, number ${i + 1}`;
      assert.equal(places.length, n);
      const sides = places.map((p, i) => ({ g: p.x - docs[i].l / 2, d: p.x + docs[i].l / 2, h: p.z - docs[i].h / 2, b: p.z + docs[i].h / 2, y: p.y }));
      for (const [i, s] of sides.entries()) {
        assert.ok(s.g >= P.x[0] - 0.01 && s.d <= P.x[1] + 0.01, `${what(i)}: off the table, sideways`);
        assert.ok(s.h >= P.z[0] - 0.7 && s.b <= P.z[1] + 0.7, `${what(i)}: off the table, front or back`);
        assert.ok(s.d <= P.fond[1] + 0.01 || s.h >= P.devant - 0.01, `${what(i)}: on what stands at the back`);
        // A document's name and date are written at its top left: nothing above it may cover them.
        const l = (s.d - s.g) * 0.42;
        for (const o of sides) if (o.y > s.y) assert.ok(o.g >= s.g + l || o.d <= s.g || o.h >= s.h + 4 || o.b <= s.h, `${what(i)}: its name is hidden`);
        // The one being read comes to the top: nothing hides a word of it.
        const read = structuredClone(places); lever(docs, read, i);
        for (const [j, o] of sides.entries()) if (j !== i && o.g < s.d && o.d > s.g && o.h < s.b && o.b > s.h) assert.ok(read[i].y > read[j].y, `${what(i)}: number ${j + 1} still lies on it`);
      }
    }
  });

  test(`${id}: beside the document in hand, they make a pile that stays on the table`, () => {
    for (const [l, h] of [[29.7, 42], [21, 14.8]]) for (const edge of [0, 15, 32, 60]) {
      const docs = Array.from({ length: PLACES }, (_, i) => ({ l, h, e: 0.3, id: 99 + i })), pile = empiler(docs, P, edge);
      for (const [i, p] of pile.entries()) {
        assert.ok(p.x + l / 2 <= P.bout + 1.8, 'over the side');
        assert.ok(p.z - h / 2 >= P.devant - 0.01 && p.z + h / 2 <= P.z[1] + 2, 'over the edge');
        assert.ok(!i || p.y > pile[i - 1].y + docs[i].e, 'each one lies on the one before');
      }
    }
  });
}

test('the keywords that several clippings share are named, the most shared first', () => {
  const table = (...keywords) => keywords.map((s) => ({ objet: s ? { s } : {} }));
  assert.deepEqual(motsCommuns(table(['Jeûne', 'Ramadan'], ['Ramadan'], ['Hadj', 'Hadj'], null, ['Ramadan', 'Jeûne'])), [['Ramadan', 3], ['Jeûne', 2]]);
  assert.deepEqual(motsCommuns(table(['Hadj'], ['Ramadan'], null)), []);
  assert.equal(motsCommuns(table(...Array(2).fill([...'abcdefgh']))).length, 5);
});

test('a title that quotes keeps its own quotation marks apart, in French', () => {
  assert.equal(fr.table.citer('«Tabaski» et « Ramadan »', 'Togo-Presse', '', '28 septembre 2015', '20'), '« “Tabaski” et “Ramadan” », Togo-Presse, 28 septembre 2015, p. 20');
});
