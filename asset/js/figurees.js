// Les pages que l'on voit dans la salle, et les mêmes sur la table.
// Le journal relié montre sa première page : son vrai logo et la vraie date ; le reste n'est pas dans la collection, donc en hachures.
// Un numéro en vrac est plié à la page de sa coupure, la vraie, numérisée, à sa taille. Une bande de papier
// passée autour du haut dit le nom et la date, comme sur un journal envoyé par la poste.
// La règle, sur ces journaux : ce qui est imprimé et se lit est dans la collection ; ce qui est écrit à la main vient de la notice.

import { tirage } from './etiquettes.js';
import { imprimer, manchette, annoncer } from './vrais.js';
import { combler, styleDe } from './hachures.js';
import { tracer, longueur } from './ecriture.js';
import { dateLongue } from './modele.js';
import { LIEU } from './lieu.js';

const PAPIERS = ['#d9d0ba', '#dcd5c3', '#d3c8ae', '#d6cdb5', '#dad2bf'], BLEU = '#2347a8';

/** Le papier jaunit par les bords, garde la trace du pli et quelques taches. */
function vieillir(x, L, H, k, rnd) {
  const f = 0.6 + 0.8 * rnd();
  for (const [a, b, c, d] of [[0, 0, 0, 3 * k], [0, H, 0, H - 3 * k], [L, 0, L - 2.6 * k, 0], [0, 0, 2.6 * k, 0]]) { const g = x.createLinearGradient(a, b, c, d); g.addColorStop(0, `rgba(146,100,46,${0.24 * f})`); g.addColorStop(1, 'rgba(146,100,46,0)'); x.fillStyle = g; x.fillRect(-9, -9, L + 18, H + 18); }
  const y = H * (0.49 + 0.02 * rnd()), g = x.createLinearGradient(0, y - 0.7 * k, 0, y + 0.7 * k); g.addColorStop(0, 'rgba(90,70,45,0)'); g.addColorStop(0.48, 'rgba(90,70,45,.20)'); g.addColorStop(0.52, 'rgba(255,250,235,.30)'); g.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = g; x.fillRect(0, y - 0.7 * k, L, 1.4 * k);
  if (rnd() < 0.4) { const X = L * rnd(), Y = H * rnd(), a = (2 + 4 * rnd()) * k, t = x.createRadialGradient(X, Y, 0, X, Y, a); t.addColorStop(0, 'rgba(130,92,44,.13)'); t.addColorStop(0.7, 'rgba(130,92,44,.09)'); t.addColorStop(1, 'rgba(130,92,44,0)'); x.fillStyle = t; x.fillRect(X - a, Y - a, 2 * a, 2 * a); }
}
const papier = (x, L, H, rnd) => { x.fillStyle = PAPIERS[Math.floor(rnd() * PAPIERS.length)]; x.fillRect(-9, -9, L + 18, H + 18); };

/** Une première page. date : la date lue. */
export function premierePage(x, L, H, nom, date, rnd, logo = null) {
  const k = L / LIEU.format.l, m = 1.4 * k;
  papier(x, L, H, rnd);
  const y = manchette(x, L, k, nom, logo, date) + 0.6 * k;
  combler(x, { x: m, y, l: L - 2 * m, h: H - y - 1.2 * k }, k, rnd, nom, { une: true });
  vieillir(x, L, H, k, rnd);
}

// ---------------------------------------------------------------- un numéro en vrac, plié à la page de sa coupure

/** Où se trouve un morceau de coupure sur sa page, en centimètres : au même endroit dans la salle et sur la table. haut : ce que l'en-tête ou la bande prend. */
export function placeCoupure(c, rang = 1, haut = 5.1) {
  const [, l, h] = c.m.find((q) => q[0] === rang), r = tirage(Number(c.id) * 13 + rang), N = styleDe(c.titre?.nom || c.j).n, large = LIEU.format.l - 3, jeu = large - l, reste = Math.max(0, LIEU.format.h - 1.0 - haut - h), g = 0.6;
  const col = (large + g) / N, prises = Math.min(N, Math.ceil((l + g) / col - 0.12)), i = Math.floor(r() * (N - prises + 1)); // une coupure étroite tombe sur une colonne
  const w = prises * col - g;
  return { x: 1.5 + (jeu < 3.4 ? jeu / 2 : i * col + (w - l) / 2), y: haut + (reste < 5 || r() < 0.45 ? 0 : reste * (0.25 + 0.6 * r())), l, h };
}

/** Au crayon bleu, à main levée : deux crochets, comme on marque une coupure avant de la relever. discret : les coins seulement, pour les autres coupures de la page. */
export function crochets(x, r, k, rnd, discret = false) {
  const e = 0.5 * k, d = 1.1 * k;
  x.save();
  x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = BLEU;
  if (discret) {
    const E = 0.3 * k, b = Math.min(1.1 * k, r.h * 0.3);
    for (const s of [-1, 1]) for (const v of [-1, 1]) for (let q = 0; q < 2; q++) {
      const X = (s < 0 ? r.x - E : r.x + r.l + E) + (rnd() - 0.5) * 0.08 * k, Y = (v < 0 ? r.y - E : r.y + r.h + E) + (rnd() - 0.5) * 0.08 * k;
      x.globalAlpha = 0.34; x.lineWidth = k * (0.08 + rnd() * 0.05);
      x.beginPath(); x.moveTo(X - s * b * (0.7 + 0.5 * rnd()), Y + (rnd() - 0.5) * 0.12 * k); x.lineTo(X, Y); x.lineTo(X + (rnd() - 0.5) * 0.1 * k, Y - v * b * (0.7 + 0.5 * rnd())); x.stroke();
    }
    x.restore(); return;
  }
  for (const s of [-1, 1]) {
    const X = s < 0 ? r.x - e : r.x + r.l + e, y0 = r.y - e * 0.5, y1 = r.y + r.h + e * 0.4, n = Math.max(4, Math.round((y1 - y0) / (3 * k)));
    const P = [[X - s * d * (0.9 + rnd() * 0.5), y0 + (rnd() - 0.5) * 0.3 * k]];
    for (let i = 0; i <= n; i++) P.push([X + (rnd() - 0.5) * 0.16 * k, y0 + ((y1 - y0) * i) / n]);
    P.push([X - s * d * (0.7 + rnd() * 0.6), y1 + (rnd() - 0.5) * 0.35 * k]);
    // plusieurs passages légers : le grain d'une mine grasse
    for (let q = 0; q < 5; q++) {
      x.globalAlpha = 0.42; x.lineWidth = k * (0.10 + rnd() * 0.07);
      x.beginPath(); x.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length; i++) x.lineTo(P[i][0] + (rnd() - 0.5) * 0.07 * k, P[i][1] + (rnd() - 0.5) * 0.07 * k);
      x.stroke();
    }
  }
  x.restore();
}

/** La bande : le nom en capitales, puis la date et la page. Deux personnes ont rangé ici, chacune son écriture et son papier. */
function bande(x, L, k, nom, date, page, r) {
  const y = 0.35 + 0.3 * r(), h = 4.05, sorte = Math.floor(r() * 5), kraft = sorte === 4, main = r() < 0.55;
  x.save();
  x.translate(L / 2, (y + h / 2) * k); x.rotate((r() - 0.5) * 0.026);
  x.shadowColor = 'rgba(34,24,12,.55)'; x.shadowBlur = 0.5 * k; x.shadowOffsetY = 0.13 * k;
  x.fillStyle = kraft ? '#c2a376' : ['#efeadd', '#e9e2d0', '#f1ede3', '#e4dbc4'][sorte]; x.fillRect(-0.56 * L, (-h / 2) * k, 1.12 * L, h * k);
  x.shadowColor = 'transparent';
  // elle tourne autour du journal : le bord s'arrondit
  for (const s of [-1, 1]) { const g = x.createLinearGradient(s * L * 0.5, 0, s * (L * 0.5 - 1.1 * k), 0); g.addColorStop(0, 'rgba(60,44,24,.30)'); g.addColorStop(0.35, 'rgba(60,44,24,.07)'); g.addColorStop(1, 'rgba(60,44,24,0)'); x.fillStyle = g; x.fillRect(-0.56 * L, (-h / 2) * k, 1.12 * L, h * k); }
  x.fillStyle = 'rgba(70,52,30,.16)'; x.fillRect(-0.56 * L, (h / 2) * k - Math.max(1, 0.05 * k), 1.12 * L, Math.max(1, 0.05 * k));
  const T = nom.replace('\'', '’').toUpperCase(), sous = `${date}${page ? `, p. ${page}` : ''}`, large = (LIEU.format.l - 2.4) * k, a = Math.min(1.5 * k, large / longueur(T, 1)), b = Math.min(1.05 * k, (large * 0.9) / longueur(sous, 1)), gx = -L / 2 + (1.2 + 0.7 * r()) * k;
  const gras = main ? { trait: 0.115, penche: 0.06 } : { trait: 0.085, penche: 0.24 };
  x.strokeStyle = main ? 'rgba(22,20,24,.9)' : 'rgba(52,44,40,.88)';
  tracer(x, T, gx, 0.08 * k, a, r, gras); tracer(x, sous, gx + (main ? 0 : large - longueur(sous, b) - 0.6 * k), 1.5 * k, b, r, { ...gras, trait: gras.trait * 1.05 });
  x.restore();
}

/** Un numéro en vrac. c : la coupure, avec sa date lue. image : la coupure numérisée, et `ou` sa place si elle vient de la planche [x, y, l, h] ; attendue : son nom, tant qu'elle n'est pas là. Rend la place de la coupure, en centimètres. */
export function pageEnVrac(x, L, H, c, image, ou = null, attendue = '') {
  const k = L / LIEU.format.l, nom = c.titre?.nom || c.j, rnd = tirage(Number(c.id) * 7 + 3), P = placeCoupure(c), vrai = { x: P.x * k, y: P.y * k, l: P.l * k, h: P.h * k };
  papier(x, L, H, rnd);
  combler(x, { x: 1.4 * k, y: 4.9 * k, l: L - 2.8 * k, h: H - 5.9 * k }, k, tirage(Number(c.id) * 5 + 1), nom, { vrai });
  if (image) imprimer(x, image, vrai.x, vrai.y, vrai.l, vrai.h, ou); else if (attendue) annoncer(x, attendue, vrai, k);
  vieillir(x, L, H, k, rnd);
  crochets(x, vrai, k, rnd);
  bande(x, L, k, nom, dateLongue(c.date), c.p?.[0], tirage(Number(c.id) * 3 + 11));
  return P;
}
