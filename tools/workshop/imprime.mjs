// L'encre d'un journal vu de loin, pour deux matières de matieres.py. Tout y est en hachures, comme sur la table : jamais de fausses lettres.
//   imprime-encre.png    quatre pages de 30 × 30 cm, comblées par le moteur lui-même (asset/js/hachures.js)
//   journaux-encre.png   neuf demi-pages de 30 × 30 cm, bien plus contrastées : c'est ce que montre un journal plié. On y voit la place des titres, des
//                        photographies et des aplats de couleur, comme sur un plan. Un rang par époque : sans couleur, puis une ou deux encres, puis toutes. Sur le
//                        pli (vers 21 cm), presque toujours un titre, une photographie ou un aplat : dans une pile, on ne voit que cela. Aucun aplat n'est bleu :
//                        ici le bleu veut dire autre chose.
//   node tools/workshop/imprime.mjs                    puis, pour chaque salle : python matieres.py imprime (ou journaux)
//   node tools/workshop/imprime.mjs feuilles <salle>   les unes sans image publique, pour la planche des couvertures : dessinées par le moteur, comme sur la table
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { serve } from '../../tests/browser/server.mjs';

const { server, base } = await serve(), nav = await chromium.launch(), page = await nav.newPage();
await page.goto(`${base}/modules/IwacReadingRooms/asset/js/hachures.js`);
if (process.argv[2] === 'feuilles') {
  const salle = process.argv[3], dossier = fileURLToPath(new URL(`local/${salle}/feuilles/`, import.meta.url));
  const feuilles = await page.evaluate(async ({ a, salle: s }) => {
    const lire = async (f) => (await fetch(`${a}rooms/${s}/${f}`)).json();
    const L = await import(`${a}js/lieu.js`), { construire, emblemeDe } = await import(`${a}js/modele.js`), { numeroCompose } = await import(`${a}js/figurees.js`), { default: lieu } = await import(`${a}rooms/${s}/definition.js`), { default: mots } = await import(`${a}rooms/${s}/mots.fr.js`);
    L.ouvrirLieu(lieu); const f = new FontFace('Fira Sans Condensed', `url(${a}fonts/fira-sans-condensed-latin-600-normal.woff2)`, { weight: '600' }); document.fonts.add(await f.load().catch(() => f));
    const [coupures, numeros, piles] = await Promise.all(['clippings', 'issues', 'piles'].map((q) => lire(`data/${q}.json`))), M = construire(L.LIEU, mots, { coupures, numeros, piles }), { l, h } = L.LIEU.planche, o = {};
    for (const n of M.numeros.filter((q) => q.u >= 0 && !q.couverture)) {
      const e = emblemeDe(n.titre.nom)?.f, logo = e && await createImageBitmap(await (await fetch(`${a}rooms/${s}/${e}`)).blob()), c = new OffscreenCanvas(l * 2, h * 2), petit = new OffscreenCanvas(l, h), x = petit.getContext('2d');
      numeroCompose(c.getContext('2d'), l * 2, h * 2, { ...n, couverture: true }, logo); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, l, h); o[n.f] = [...new Uint8Array(await (await petit.convertToBlob({ type: 'image/png' })).arrayBuffer())];
    }
    return o;
  }, { a: `${base}/modules/IwacReadingRooms/asset/`, salle });
  fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(dossier, { recursive: true });
  for (const [nom, png] of Object.entries(feuilles)) fs.writeFileSync(path.join(dossier, `${nom}.png`), Buffer.from(png));
  console.log(Object.keys(feuilles).length, 'unes composées'); await nav.close(); server.closeAllConnections(); server.close(); process.exit(0);
}
const planches = await page.evaluate(async ({ js }) => {
  const { ouvrirLieu } = await import(`${js}lieu.js`), { combler } = await import(`${js}hachures.js`), { tirage } = await import(`${js}etiquettes.js`);
  // six mises en page, dont aucune n'est celle d'un titre de la collection
  const journaux = { a: { n: 5, cadre: 0.14 }, b: { n: 6, cadre: 0.1, filet: true }, c: { n: 4, cadre: 0.24, trait: true }, d: { n: 5, cadre: 0.3 }, e: { n: 5, cadre: 0.05, filet: true }, f: { n: 6, cadre: 0.05 } };
  ouvrirLieu({ journaux });
  const ouvrir = (l, h) => { const c = new OffscreenCanvas(l, h), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, l, h); return [c, x]; };
  const png = async (c) => [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())];

  const [c1, x1] = ouvrir(1024, 1024), k1 = 1024 / 60;
  ['a', 'b', 'c', 'd'].forEach((nom, i) => combler(x1, { x: ((i % 2) * 30 + 1.2) * k1, y: ((i >> 1) * 30 + 1.2) * k1, l: 27.6 * k1, h: 27.6 * k1 }, k1, tirage(i * 11 + 5), nom, { ton: 0.17 }));

  // ---- les demi-pages
  const [c2, x] = ouvrir(1536, 1536), k = 1536 / 90, r = tirage(77);
  /** Des hachures serrées : la place d'un gros titre ou d'une photographie. ton : ce qu'elles couvrent du papier. */
  const serre = (X, Y, l, h, ton, sens = 1, pas = 0.17, encre = '#191614') => {
    x.save(); x.beginPath(); x.rect(X * k, Y * k, l * k, h * k); x.clip(); x.strokeStyle = encre; x.lineWidth = pas * ton * k;
    for (let d = -h; d < l + h; d += pas * Math.SQRT2) { x.beginPath(); if (sens > 0) { x.moveTo((X + d) * k, (Y + h) * k); x.lineTo((X + d + h) * k, Y * k); } else { x.moveTo((X + d) * k, Y * k); x.lineTo((X + d + h) * k, (Y + h) * k); } x.stroke(); }
    x.restore();
  };
  /** Un gros titre : une barre ou deux, dont la dernière finit plus tôt. Rend où il s'arrête. */
  const titre = (X, Y, l, corps, lignes, encre) => { for (let i = 0; i < lignes; i++) serre(X, Y + i * corps * 1.3, i === lignes - 1 ? l * (0.5 + 0.35 * r()) : l * (0.93 + 0.07 * r()), corps, 0.82, 1, 0.15, encre); return Y + lignes * corps * 1.3 + 0.3; };
  /** Une photographie : des plages, claires et sombres, sans rien que l'on puisse reconnaître. tons : ses encres, s'il y a de la couleur. */
  const photo = (X, Y, l, h, tons = ['#191614']) => {
    if (tons.length > 1) { x.fillStyle = tons[0]; x.globalAlpha = 0.34; x.fillRect(X * k, Y * k, l * k, h * k); x.globalAlpha = 1; }
    serre(X, Y, l, h, 0.42, -1, 0.16); const n = 3 + Math.floor(r() * 2); let y = Y;
    for (let i = 0; i < n; i++) { const e = (h / n) * (0.6 + 0.7 * r()), a = X + l * 0.5 * r() * (i % 2), b = l * (0.4 + 0.55 * r()); serre(a, y, Math.min(b, X + l - a), Math.min(e, Y + h - y), 0.5 + 0.35 * r(), i % 2 ? 1 : -1, 0.16, tons[i % tons.length]); y += e * 0.9; if (y > Y + h) break; }
    x.strokeStyle = 'rgba(24,21,19,.8)'; x.lineWidth = 0.06 * k; x.strokeRect(X * k, Y * k, l * k, h * k); serre(X, Y + h + 0.28, l * (0.55 + 0.35 * r()), 0.22, 0.34, 1, 0.12); return Y + h + 0.95;
  };
  const aplat = (X, Y, l, h, c) => { x.fillStyle = c; x.fillRect(X * k, Y * k, l * k, h * k); return Y + h + 0.5; };
  /** Des barres claires ou sombres sur un aplat : la place des mots d'une annonce, d'un titre en réserve. */
  const barres = (X, Y, l, h, n, encre) => { const p = h / n; for (let i = 0; i < n; i++) serre(X, Y + i * p + p * 0.14, l * (i === n - 1 && n > 1 ? 0.45 + 0.35 * r() : 0.9 + 0.1 * r()), p * 0.7, 0.8, 1, 0.15, encre); };
  const colonnes = (X, Y, l, h, nom, ton = 0.27) => { if (h > 1.5) combler(x, { x: X * k, y: Y * k, l: l * k, h: h * k }, k, tirage(Math.floor(r() * 1e6)), nom, { ton }); };
  // l'encre d'imprimerie sur du papier journal : franche, jamais fluorescente
  const ROUGE = '#b03a2b', OCRE = '#d8a52f', VERT = '#4d7a45', NOIR = '#292523', LIE = '#97304f', ORANGE = '#cd7132', CLAIR = '#ddd5c3', PEAU = '#8a5a3c', SABLE = '#c8a877';
  const l = 27.6, X0 = 1.2, X1 = 31.2, X2 = 61.2; // une demi-page va de 1,2 à 28,8 cm
  { // ---- 1. le plomb : tout en noir
    let X = X0, y = titre(X, 1.2, l, 1.5, 1); y = titre(X, y + 0.2, l * 0.8, 0.8, 2); colonnes(X, y, l, 18.6 - y, 'b'); y = titre(X, 19.3, l, 1.45, 2); colonnes(X, y, l, 28.6 - y, 'b');
    X = X1; y = titre(X, 1.2, l, 1.1, 1); colonnes(X, y, 9, 25.4, 'a'); y = titre(X + 9.6, y, 18, 1.0, 2); colonnes(X + 9.6, y, 18, 13.4 - y, 'a'); y = photo(X + 9.6, 14, 18, 9.6); colonnes(X + 9.6, y, 18, 28.6 - y, 'a');
    X = X2; y = aplat(X, 1.1, l, 1.0, '#7c3a31'); y = titre(X, y, l * 0.94, 1.7, 1); colonnes(X, y, l * 0.6 - 0.4, 14.6 - y, 'e'); photo(X + l * 0.6, y, l * 0.4, 9.4); aplat(X, 15.4, l, 0.18, NOIR); y = titre(X, 16.2, l * 0.7, 0.8, 1); colonnes(X, y, 9.4, 28.6 - y, 'e'); y = photo(X + 10, 17.6, 17.6, 7); colonnes(X + 10, y, 17.6, 28.6 - y, 'e');
  }
  { // ---- 2. le noir et une ou deux encres
    const h = 30; let X = X0, y = aplat(X, h + 1.1, l, 3.2, ROUGE); barres(X + 1, h + 1.6, 17, 2.2, 1, CLAIR); y = titre(X, y, l, 1.6, 2); photo(X, y, 13.2, 8.2); colonnes(X + 13.8, y, l - 13.8, h + 18.6 - y, 'a'); aplat(X, h + 19.2, l, 4.6, OCRE); barres(X + 0.9, h + 19.9, 19, 3.2, 2, NOIR); colonnes(X, h + 24.5, l, 4.1, 'a');
    X = X1; y = titre(X, h + 1.2, l * 0.7, 1.0, 1); colonnes(X, y, l, h + 17 - y, 'e'); aplat(X, h + 17.8, 12.4, 7.2, NOIR); barres(X + 0.9, h + 18.6, 10.4, 4.4, 2, CLAIR); photo(X + 13, h + 17.8, 14.6, 7.2); colonnes(X, h + 26.6, l, 2, 'e');
    X = X2; y = aplat(X, h + 1.2, l, 1.2, LIE); y = titre(X, y, l * 0.86, 1.4, 1); photo(X, y, 9.6, 8); colonnes(X + 10.2, y, l - 10.2, h + 18.4 - y, 'f'); colonnes(X, y + 9.4, 9.6, h + 18.4 - y - 9.4, 'f'); y = titre(X, h + 19.4, l, 1.7, 2, ROUGE); colonnes(X, y, l, h + 28.6 - y, 'f');
  }
  { // ---- 3. toutes les encres
    const h = 60; let X = X0, y = aplat(X, h + 1.1, l, 2.4, OCRE); barres(X + 0.9, h + 1.6, 21, 1.5, 1, NOIR); y = titre(X, y, l, 1.8, 2); y = photo(X, y, l, 15.4, [SABLE, PEAU, '#191614', VERT]); colonnes(X, y, l, h + 28.6 - y, 'c');
    X = X1; y = photo(X, h + 1.2, 12, 8.4, [SABLE, ROUGE, '#191614']); titre(X + 12.8, h + 1.4, 14.8, 1.5, 3, ROUGE); colonnes(X + 12.8, h + 8, 14.8, 10.2, 'd'); colonnes(X, y, 12, h + 18.2 - y, 'd'); aplat(X, h + 18.9, l, 4.4, LIE); barres(X + 1, h + 19.6, 20, 3, 2, CLAIR); y = photo(X + 15, h + 24, 12.6, 4, [SABLE, VERT, '#191614']); colonnes(X, h + 24, 14.4, 4.6, 'd');
    X = X2; y = titre(X, h + 1.2, l, 1.3, 1); colonnes(X, y, l, h + 11.2 - y, 'e'); aplat(X, h + 11.8, 13.4, 13.6, VERT); barres(X + 1, h + 12.8, 10.4, 5, 3, CLAIR); aplat(X + 1, h + 19, 11.4, 5.4, '#dccb8e'); aplat(X + 14.2, h + 11.8, 13.4, 6.2, OCRE); barres(X + 15, h + 12.6, 11, 4.4, 3, NOIR); aplat(X + 14.2, h + 18.6, 13.4, 6.8, ORANGE); photo(X + 20, h + 19.2, 7, 5.4, [SABLE, NOIR]); barres(X + 14.9, h + 19.4, 4.4, 4.6, 3, CLAIR); colonnes(X, h + 26.2, l, 2.4, 'e');
  }
  return { 'imprime-encre.png': await png(c1), 'journaux-encre.png': await png(c2) };
}, { js: `${base}/modules/IwacReadingRooms/asset/js/` });
for (const [nom, png] of Object.entries(planches)) { fs.writeFileSync(fileURLToPath(new URL(nom, import.meta.url)), Buffer.from(png)); console.log(nom, Math.round(png.length / 1024), 'Ko'); }
await nav.close(); server.closeAllConnections(); server.close();
