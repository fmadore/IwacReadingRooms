// What the page says of a large room: by country, folded, and completed as its parts arrive.
import assert from 'node:assert/strict';
import test from 'node:test';
import { openRoom, ROOMS } from './room.mjs';
import * as INVENTED from './invented.mjs';

const settings = { textContent: JSON.stringify({ room: 'invented', assets: 'https://example.org/asset/', records: 'https://example.org/item/', search: 'https://example.org/search', page: 'https://example.org/room', images: 'omeka', files: 'https://example.org/files/', rooms: [{ id: 'autre', title: 'Une autre salle', url: 'https://example.org/autre' }] }) };
globalThis.document = { baseURI: 'https://example.org/room', getElementById: (id) => (id === 'settings' ? settings : null) };
const { ouvrirLieu } = await import('../../asset/js/lieu.js'), M = await import('../../asset/js/modele.js');
const { creerFiches } = await import('../../asset/js/fiches.js'), { creerDecote } = await import('../../asset/js/decote.js');
const { completer, sourcesParTitre } = await import('../../asset/js/parties.js');
const { declarerSources, aPlusFin, telleQuelle } = await import('../../asset/js/images.js');
const TEXTS = { fr: (await import('../../asset/js/textes/fr.js')).default, en: (await import('../../asset/js/textes/en.js')).default };

/** A room as a visitor finds it, with the documents they have put aside. */
function visit(definition, words, data, lang = 'fr') {
  let aside = [];
  ouvrirLieu(definition);
  const model = data.model || M.construire(definition, words, data), table = creerDecote(model, { lire: () => aside, ecrire: (x) => { aside = x; } });
  const panels = creerFiches(model, TEXTS[lang], words, { vu: () => false, parcours: () => model.coupures.slice(0, 2).map((c) => c.f), suite: () => 0, doigt: () => false, petit: () => false, accueil: () => true, nuit: () => false, decote: (key) => table.a(key), remis: () => 0, emporte: () => false, temoin: () => null, plie: () => false });
  const place = (key) => ({ ...(model.cles.get(key) || { type: 'salle' }), cle: key });
  return { model, table, panels, place, html: (key) => panels.fiche(place(key)).replace(/\s+/g, ' ') };
}
const data = () => ({ coupures: INVENTED.clippings(), numeros: INVENTED.issues(), piles: INVENTED.piles(), listes: INVENTED.corners() });
const invented = (lang) => visit(INVENTED.definition(), INVENTED.words(), data(), lang);
const article = (n) => `iwac-article-${String(n).padStart(7, '0')}`, issue = (n) => `iwac-issue-${String(n).padStart(7, '0')}`;
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)).replace(/\s+/g, ' ').trim();
const order = (html, words) => { const at = words.map((w) => html.indexOf(w)); assert.ok(at.every((x, i) => x >= 0 && (!i || x > at[i - 1])), `${words.join(', ')} : ${at}`); };

test('a room of several countries: one fold per country, written once it is opened', () => {
  const v = invented(), room = v.html('salle');
  order(text(room), ['Tout ce qui est ici est inventé.', 'Un bleu plus pâle', 'Côte d\'Ivoire', '9 coupures, 61 numéros complets', 'Burkina Faso', '3 coupures, 3 numéros complets', 'Bénin', '1 coupure', 'Les piles de la salle', 'L’écran', '1 160 articles', 'Les disques', '2 enregistrements']);
  assert.ok(!room.includes('La Gazette</b>'), 'no title is written yet');
  const ivory = v.panels.pli('pays Côte d\'Ivoire');
  order(ivory, ['Presse publique', '#titre-gazette', '#titre-courrier', 'Petits titres', '#titre-lumiere-pages', 'Périodiques islamiques', '#lumiere']);
  assert.ok(!ivory.includes('Grande presse privée'), 'a group without titles is not announced');
  assert.match(v.panels.pli('pays Burkina Faso'), /Grande presse privée.*#titre-eclair.*Périodiques islamiques.*#etoile/s);
  assert.match(v.panels.pli('piles'), /#vrac-etagere/);
  assert.equal(v.panels.pliDe('titre-courrier'), 'pays Côte d\'Ivoire', 'coming back from a title, one finds its line again');
  assert.equal(v.panels.pliDe('vrac-etagere'), 'piles');
  assert.equal(v.panels.pliDe(article(101)), undefined);
});

test('titles marked as Islamic join the periodicals of their country', () => {
  const definition = INVENTED.definition(); definition.titres.at(-1).islamique = true;
  const v = visit(definition, INVENTED.words(), data()); v.html('salle');
  const ivory = v.panels.pli('pays Côte d\'Ivoire');
  assert.ok(!ivory.includes('Petits titres'));
  order(ivory, ['Périodiques islamiques', '#lumiere"', '#titre-lumiere-pages']);
});

test('a title bound by the year has one column, and says what it became', () => {
  const v = invented(), gazette = v.html('titre-gazette'), courrier = v.html('titre-courrier');
  assert.equal((gazette.match(/<th scope="col">/g) || []).length, 2, 'the year, and the volume');
  assert.match(gazette, /href="#volume-gazette-1971"/);
  assert.match(gazette, /Devient <a href="#titre-courrier"><cite>Le Courrier<\/cite><\/a> en 1973\./);
  assert.match(courrier, /Fait suite à <a href="#titre-gazette"><cite>La Gazette<\/cite><\/a>\./);
  assert.equal((courrier.match(/<th scope="col">/g) || []).length, 5);
  assert.match(text(gazette), /^Côte d'Ivoire, presse publique/);
  assert.match(gazette, /<path class="pale" d="M/, 'paler where the image is not public');
  assert.match(courrier, /<path class="pale" d="M[^"]+"\/><path d="M/, 'both, in the same volume');
  assert.match(text(gazette), /Plus pâle : l’image n’est pas publique\./);
  assert.ok(!text(v.html('titre-eclair')).includes('Plus pâle'), 'a title whose images are all public does not mention it');
  const [, last] = v.model.titres[0].volumes; // 1972, whose neighbour belongs to the next title
  assert.equal(last.apres, null);
});

test('a clipping without a public image: its record, and why there is nothing to see', () => {
  const v = invented(), html = v.html(article(101));
  assert.ok(!html.includes('<canvas'));
  assert.match(html, /<p class="absente">L’image n’est pas publique\.<\/p>/);
  assert.match(text(html), /Conservé par ?Bibliothèque d’essai/);
  assert.match(text(html), /le volume est ouvert à cette date, et une fiche de carton/);
  assert.ok(!text(html).includes('reste sous droit d’auteur'), 'no image, no copyright note on an image');
  assert.match(v.html(article(103)), /<canvas data-image="coupures\/iwac-article-0000103-1" width="615" height="423"/);
  assert.ok(!text(v.html(article(103))).includes('Conservé par'));
  assert.deepEqual(v.panels.cartel(v.place(article(101))).slice(0, 3), ['Le dernier jour de l’année', 'La Gazette (Côte d\'Ivoire), 31 décembre 1971.', 'Cliquez sur la fiche pour la voir de près.']);
  assert.match(v.panels.dessin(v.place(article(401))), /La Feuille.*fiche de carton/);
  assert.match(text(v.html('volume-courrier-1973-t2')), /Début avril.*Une semaine après notice seule/, 'where some images are public, each link says when there is only a record');
  assert.ok(!text(v.html('titre-feuille')).includes('notice seule'), 'where none is, the title says it once');
  assert.match(text(v.html('titre-feuille')), /Ses images ne sont pas publiques/);
});

test('a periodical of many issues is folded by year, and says who kept it', () => {
  const v = invented(), html = v.html('lumiere');
  assert.ok(!html.includes('<ol class="unes">'));
  assert.deepEqual([...html.matchAll(/data-pli="(\d+)".*?<span class="n">([^<]+)</g)].map((m) => [m[1], m[2]]), [['1973', '40 numéros'], ['1974', '21 numéros']]);
  const year = v.panels.pli('1974');
  assert.equal((year.match(/<li>/g) || []).length, 21);
  assert.match(year, /<canvas class="mini hachuree" data-image="unes\/iwac-issue-0000041" data-petite/);
  assert.equal(v.panels.pliDe(issue(41)), '1974');
  assert.match(text(html), /Conservés par Awa N’Diaye \(41\) et Bibliothèque d’essai \(20\)\./);
  assert.match(html, /href="#titre-lumiere-pages"/, 'the same name, as clippings');
  assert.match(v.html('titre-lumiere-pages'), /href="#lumiere"/);
  const star = v.html('etoile');
  assert.match(star, /<ol class="unes">/, 'a few issues are shown at once');
  const star1 = v.place('etoile'), what = (e) => v.panels.cartel(e)[2];
  assert.deepEqual([what(v.place('lumiere')), what(star1), what({ ...star1, objet: { ...star1.objet, numeros: star1.objet.numeros.slice(0, 1) } })], ['Prenez-en un, ou choisissez une année dans la liste.', 'Prenez-en un, ou choisissez-le dans la liste.', 'Prenez-le.']);
  assert.match(star, /<i class="mini hachuree"/, 'an issue without a cover');
});

test('an issue without a headline goes by its number and its date', () => {
  const v = invented(), html = v.html(issue(2));
  assert.match(text(html), /^Burkina Faso ?L'Étoile, n° 3-4 Mai à juin 1974\. 16 pages\./);
  assert.ok(!html.includes('class="alaune"'));
  assert.match(html, /aria-label="La couverture de L’Étoile, n° 3-4, mai à juin 1974\."|aria-label="La couverture de L&#39;Étoile, n° 3-4, mai à juin 1974\."/);
  const without = v.html(issue(3));
  assert.match(text(without), /12 pages\. En arabe\./);
  assert.match(without, /Sa couverture n’est pas publique\./);
  assert.ok(!without.includes('class="voir"'));
  assert.match(text(v.html(issue(1))), /À la une L’entraide d’abord/);
});

test('the same week, elsewhere', () => {
  const v = invented(), html = text(v.html(article(202)));
  order(html, ['La même semaine, ailleurs', '2 jours plus tard, Burkina Faso, L\'ÉclairDeux jours plus tard', '4 jours plus tôt, Bénin, La Feuille', 'Le même jour, Côte d\'Ivoire, La Lumière', 'ne dit rien de ce qui a paru']);
  assert.ok(!text(v.html(article(102))).includes('La même semaine'), 'without a day, nothing is compared');
});

test('corners that list what is not on paper', () => {
  const v = invented(), screen = v.html('coin-ecran'), discs = v.html('coin-disques');
  assert.match(screen, /<h3>Burkina Faso<\/h3>.*href="https:\/\/example\.org\/search\?f\.newspaper_ss=Agence\+d%27essai&#38;date\.from=2013&#38;date\.to=2026"/);
  assert.match(text(screen), /Agence d’essai.*1 148 articles ?2013-2026/); // printed with its apostrophe, looked up as the records write it
  assert.match(discs, /href="https:\/\/example\.org\/item\/iwac-video-0000001"/);
  assert.match(text(discs), /Un sermon ?13 juin 2009, 9 h 33 ?Un autre ?sans date/);
});

test('a recording is known by its sleeve: photographed, or hatched when its photograph is not online', () => {
  const v = invented(), { objet: corner } = v.place('coin-disques'), [first, second] = corner.donnees, cards = v.html('coin-disques').split('<li>').slice(1);
  assert.match(cards[0], /data-papier="iwac-video-0000001".*<i class="mini disque" aria-hidden="true" style="--c:2;--r:1">.*<b lang="ha">Un sermon/s);
  assert.match(cards[1], /<i class="mini disque hachuree" aria-hidden="true"><\/i><b lang="">Un autre/);
  assert.equal(first.coin, corner, 'from the drawing, a disc leads to its corner');
  assert.deepEqual(v.panels.bulle({ type: 'papier', objet: first }), ['Un sermon', '13 juin 2009, 9 h 33']);
  assert.deepEqual(v.panels.bulle({ type: 'papier', objet: second }), ['Un autre', 'sans date']);
});

test('a door says what one will find behind it, when that room is there', () => {
  const v = invented();
  assert.deepEqual(v.panels.cartel(v.place('coin-porte')), ['La porte', 'À côté, la même fête.', '']);
});

test('a pile says that its titles are mixed when they are', () => {
  for (const [lang, mixed, alone, panel] of [['fr', '3 numéros d’une presse inventée, titres mêlés.', '2 numéros d’une presse inventée.', '3 numéros d’une presse inventée, 2 titres mêlés. '], ['en', '3 issues d’une presse inventée, titles mixed together.', '2 issues d’une presse inventée.', '3 issues d’une presse inventée, 2 titles mixed together. ']]) {
    const v = invented(lang), shelf = v.place('vrac-etagere'), one = { ...shelf, objet: { ...shelf.objet, exemplaires: shelf.objet.exemplaires.filter((x) => x.titre.id === 'lumiere-pages') } };
    assert.equal(v.panels.cartel(shelf)[1], mixed);
    assert.equal(v.panels.cartel(one)[1], alone, 'dispatches of a single agency are not mixed titles');
    assert.ok(text(v.panels.fiche(shelf)).includes(panel) && text(v.panels.fiche(one)).includes(`${alone} `));
  }
});

test('a corner says what one opens from there, in its own words, and says when it has nothing', () => {
  const v = invented(), room = v.html('salle'), line = (id) => new RegExp(`<li[^>]*><a[^>]*href="#${id}".*?</li>`).exec(room)[0];
  assert.match(text(line('coin-vitrine')), /^La vitrine ?deux unes$/, 'no count: what it leads to may stand elsewhere');
  assert.match(text(line('coin-etabli')), /L’établi ?aucune coupure ?une presse et du fil/);
  assert.ok(line('coin-etabli').includes('absent') && !line('coin-vitrine').includes('absent'));
  assert.deepEqual(['coin-ecran', 'coin-vitrine', 'coin-etabli'].map((id) => v.panels.bulle(v.place(id))[1]), ['1\u202f160 articles', 'deux unes', 'hors collection']);
});

test('a door leads to the other rooms, and the list does without it', () => {
  const v = invented(), room = v.html('salle');
  assert.match(v.html('coin-porte'), /Elle mène ailleurs\.<\/p>\s*<h3>Le même jour, à côté<\/h3><ul class="suite"><li><a href="https:\/\/example\.org\/autre#iwac-article-9999999"><span>3 mai 1990<\/span><b>La même fête<\/b><\/a><\/li><\/ul><h3>Autres salles<\/h3><ul class="suite"><li><a href="https:\/\/example\.org\/autre"><b>Une autre salle<\/b>/);
  assert.ok(!room.includes('#coin-porte') && room.includes('Une autre salle'));
  assert.equal(v.panels.bulle(v.place('coin-porte'))[1], 'vers les autres salles');
});

test('summaries, contents and images arrive after the panel', async (t) => {
  const v = invented(), asked = [], files = {
    'data/summaries.fr/gazette.json': { 101: 'L\'essentiel.' }, 'data/sources/gazette.json': { 103: 'a'.repeat(40) }, 'data/sources/lumiere.json': { 1: 'b'.repeat(40), 2: { h: 'c'.repeat(40), m: 12, c: [0, 0, 1, 1], w: 1 } },
    'data/toc/lumiere/1973.json': { 1: [{ p: [1, 2, 4], b: 'Éditorial', t: 'L\'entraide', a: 'A. B.' }, { t: 'UN TITRE EN CAPITALES' }] },
  };
  let broken = true;
  t.mock.method(globalThis, 'fetch', async (url) => {
    const f = String(url).replace('https://example.org/asset/rooms/invented/', ''); asked.push(f);
    if (f === 'data/summaries.fr/courrier.json' && broken) throw new TypeError('no network');
    return f in files ? new Response(JSON.stringify(files[f])) : new Response('', { status: 404 });
  });
  t.mock.method(console, 'warn', () => {});
  const [a, b, c, first, second, third] = [article(101), article(102), article(202), issue(1), issue(2), issue(41)].map((key) => v.model.cles.get(key).objet);
  assert.match(v.html(a.f), /<div data-partie="resume" aria-busy="true"><p class="attendu"[^>]*><span class="visuel">Le résumé arrive…/);
  assert.ok(await completer(a));
  assert.match(v.panels.partie('resume', a), /Résumé généré par IA.*L’essentiel\./s);
  assert.ok(!v.html(a.f).includes('aria-busy'), 'coming back, it is already there');
  assert.ok(await completer(b));
  assert.match(v.panels.partie('resume', b), /Pas de résumé/);
  assert.deepEqual(asked, ['data/summaries.fr/gazette.json'], 'one file per title, asked for once');
  assert.equal(await completer(c), false, 'the network failed');
  assert.match(v.panels.partie('resume', c, true), /n’a pas pu être chargé/);
  broken = false;
  assert.ok(await completer(c), 'it is asked for again');
  assert.equal(c.r, '');

  assert.match(v.html(first.f), /data-partie="sommaire" aria-busy="true"/);
  assert.equal(v.panels.cartel(v.place(first.f))[1], '6 avril 1973. 8 pages.');
  assert.ok(await completer(first));
  const contents = v.panels.partie('sommaire', first);
  assert.match(text(contents), /Sommaire : 2 articles Relevé généré par IALes résumés sont dans la notice\. L’entraidep\. 1-2, 4 · Éditorial · A\. B\./);
  assert.match(contents, /<ul class="sommaire"/);
  assert.match(contents, /class="capitales"/);
  assert.equal(v.panels.cartel(v.place(first.f))[1], '6 avril 1973. 8 pages, 2 articles au sommaire.');
  third.titre.sommaire = false;
  assert.ok(await completer(third) && !asked.includes(`data/toc/${third.titre.id}/${third.date.a}.json`), 'a title the room says has no contents is not asked for any');
  delete third.toc; delete third.titre.sommaire;
  assert.ok(await completer(third) && await completer(second));
  assert.match(v.panels.partie('sommaire', third), /Pas de sommaire/, 'a missing file is not a failure');

  const [sources, bring] = sourcesParTitre(v.model); declarerSources(sources, bring);
  assert.equal(telleQuelle(`coupures/${article(103)}-1`), '');
  await bring(`coupures/${article(103)}-1`); await bring(`unes/${issue(1)}`);
  assert.equal(telleQuelle(`coupures/${article(103)}-1`), `https://example.org/files/large/${'a'.repeat(40)}.jpg`);
  assert.equal(telleQuelle(`unes/${issue(1)}`), `https://example.org/files/large/${'b'.repeat(40)}.jpg`, 'a cover without a recipe is shown as the collection keeps it');
  assert.equal(aPlusFin(`coupures/${article(103)}-1`), false, 'no finer image without a media number');
});

for (const lang of ['fr', 'en']) {
  const everywhere = (v, name) => {
    const bad = /undefined|NaN|\bnull\b|\[object|\bfunction\b|=>/;
    for (const [key, { type, objet }] of [['salle', { type: 'salle' }], ...v.model.cles]) {
      const e = { type, objet, cle: key }, said = [v.panels.fiche(e), v.panels.nom(e), ...(v.panels.cartel(e) || []), ...(v.panels.bulle(e) || []), v.panels.dessin(e), v.panels.onglet(e)];
      for (const x of said) assert.ok(typeof x === 'string' && !bad.test(x), `${name}, ${key}: ${x === undefined ? x : String(x).slice(Math.max(0, String(x).search(bad) - 80)).slice(0, 200)}`);
    }
  };
  test(`invented, ${lang}: every place has its words`, () => {
    const v = visit(INVENTED.definition(), INVENTED.words(), data(), lang);
    everywhere(v, 'before'); v.table.ajouter(article(101), article(202), issue(1), issue(3)); everywhere(v, 'with a table');
    const [quoi, combien] = v.panels.bulle({ type: 'papier', objet: { quoi: 'vide', titre: 'courrier', an: 1986, trim: 2 } });
    assert.equal(`${quoi} | ${combien}`, lang === 'fr' ? 'Le Courrier, avril à juin 1986 | la collection n’en a rien' : 'Le Courrier, April to June 1986 | the collection has nothing from it');
    assert.ok(!/undefined|null/.test(v.panels.citations(v.model.table, 'https://example.org/#')));
  });
  for (const id of ROOMS) {
    test(`${id}, ${lang}: every place has its words`, async () => { // opened here and not above: only one room is open at a time, and the tests before this one wait for files
      const room = await openRoom(id, lang);
      everywhere(visit(room.definition, room.words, { model: room.model }, lang), id);
    });
  }
}
