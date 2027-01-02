// Les pages que l'on voit dans la salle, et les mêmes sur la table.
// Le journal relié montre sa première page : son vrai logo et la vraie date ; le reste n'est pas dans la collection, donc en hachures.
// Un numéro en vrac est plié à la page de sa coupure, la vraie, numérisée, à sa taille. Une bande de papier
// passée autour du haut dit le nom et la date, comme sur un journal envoyé par la poste.
// La règle, sur ces journaux : ce qui est imprimé et se lit est dans la collection ; ce qui est écrit à la main vient de la notice.

import { tirage, toile, ligne, couper } from './etiquettes.js';
import { imprimer, manchette, annoncer, nomEnTete, dits } from './vrais.js';
import { combler, hacher, styleDe } from './hachures.js';
import { tracer, longueur } from './ecriture.js';
import { dateLongue, uneDe } from './modele.js';
import { absente } from './images.js';
import { reglages } from './adresses.js';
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

/** Le haut d'une première page dont l'image n'est pas publique : le vrai logo du journal, puis des hachures. Ni date ni titre : plusieurs numéros la partagent. */
export function teteDeJournal(x, L, H, nom, logo, rnd) {
  const k = L / LIEU.format.l, m = 1.4 * k, l = L - 2 * m;
  papier(x, L, H, rnd);
  let y = 1.2 * k;
  if (logo) { const q = Math.min(l / logo.width, (8 * k) / logo.height), a = logo.width * q, h = logo.height * q; imprimer(x, logo, (L - a) / 2, y, a, h); y += h; } else if (nom) { nomEnTete(x, L, k, nom); y = 5 * k; }
  y += 0.5 * k; x.fillStyle = 'rgba(24,22,26,.92)'; x.fillRect(m, y, l, Math.max(1, 0.1 * k)); y += 0.9 * k;
  combler(x, { x: m, y, l, h: H - y - 1.2 * k }, k, rnd, nom, { une: true });
  vieillir(x, L, H, k, rnd);
}

// ---------------------------------------------------------------- ce dont l'image n'est pas publique

/** Une fiche de bristol, en centimètres. Elle dit ce que dit la notice, dans la typographie de la page : on ne la prend jamais pour une coupure. */
export const FICHE = { l: 21, h: 14.8 };
const PALE = '#96b2dc', ENCRE = '#1b191c', brun = (a) => `rgba(66,54,38,${a})`; // PALE : le bleu des signets qui mènent à une fiche

/** Où elle se pose sur une page de l × h, et de combien elle est de travers (en radians, vers la gauche). */
export function placeFiche(c, l, h) {
  const r = tirage(Number(c.id) * 19 + 3), jeu = l - FICHE.l;
  return { x: jeu * (0.5 + 0.3 * (r() - 0.5)), y: h * 0.34 + 2.2 * (r() - 0.5), ...FICHE, biais: (0.016 + 0.034 * r()) * (r() < 0.5 ? -1 : 1) };
}
/** Un texte en lignes, au plus gros corps qui tient dans ce rectangle. L'éwé et le kabyè ont des lettres que Besley n'a pas ; l'arabe se lit de droite à gauche. */
function composer(x, texte, langue, l, h, gros, petit) {
  const police = ['Français', 'Anglais'].includes(langue) ? '"Besley"' : 'Cambria, "Noto Serif", "Times New Roman", serif';
  for (let k = gros; ; k = Math.max(petit, k * 0.96)) {
    x.font = `800 ${k}px ${police}`;
    const max = Math.floor(h / (k * 1.2)), L = couper(x, texte, l, k > petit ? 99 : max);
    if (L.length <= max || k <= petit) return { L, k, droite: langue === 'Arabe' };
  }
}
/** Ce que l'on dit au milieu des hachures : sur un papier à part, collé dessus. Rend la place prise. */
function dire(x, texte, px, py, k, fond, corps = 0.6) {
  x.font = `600 ${corps * k}px "Public Sans"`;
  const l = x.measureText(texte).width + 1.1 * k, h = corps * 2.15 * k;
  x.fillStyle = fond; x.fillRect(px, py, l, h); x.fillStyle = ENCRE; x.textAlign = 'left'; x.fillText(texte, px + 0.55 * k, py + h / 2 + corps * 0.35 * k);
}

/** La fiche d'une coupure : le journal et la date, le titre, qui signe et à quelle page, ce qui manque, et qui garde le journal. */
export function ficheCarton(x, L, H, c, texte = '') {
  const k = L / FICHE.l, r = tirage(Number(c.id) * 7 + 3), T = dits().carton, m = 1.35 * k, l = L - 2 * m, fond = ['#ede5d1', '#efe8d7', '#e9e0ca'][Math.floor(r() * 3)];
  x.save(); x.fillStyle = fond; x.fillRect(-9, -9, L + 18, H + 18);
  // la pâte du bristol : des fibres et de petits points
  x.lineWidth = Math.max(0.6, 0.022 * k);
  for (let i = 0; i < 260; i++) { const X = r() * L, Y = r() * H, a = r() * 6.3, d = (0.1 + 0.4 * r()) * k; x.strokeStyle = r() < 0.55 ? 'rgba(255,252,242,.34)' : brun(0.09); x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * d * 0.6, Y + Math.sin(a) * d * 0.4, X + Math.cos(a) * d, Y + Math.sin(a) * d); x.stroke(); }
  // la tête est du bleu pâle de son signet : c'est à cela qu'on la reconnaît dans un volume
  x.fillStyle = PALE; x.fillRect(-9, -9, L + 18, 0.66 * k + 9); x.fillStyle = 'rgba(40,58,104,.34)'; x.fillRect(-9, 0.62 * k, L + 18, Math.max(1, 0.05 * k));
  x.textBaseline = 'alphabetic'; x.fillStyle = ENCRE;
  const date = T.date(c.date), nom = c.titre?.nom || c.j;
  x.font = `600 ${0.72 * k}px "Fira Sans Condensed"`; const large = Math.min(l * 0.56, x.measureText(date).width);
  ligne(x, date, L - m, 2.12 * k, large + 1, 0.72 * k, 'Fira Sans Condensed', { aligne: 'right' });
  ligne(x, nom, m, 2.12 * k, l - large - 0.9 * k, 0.92 * k, 'Fira Sans Condensed', { aligne: 'left' });
  x.fillStyle = brun(0.62); x.fillRect(m, 2.6 * k, l, Math.max(1, 0.045 * k));
  // le titre prend la place qu'il lui faut ; le reste suit
  const { L: lignes, k: corps, droite } = composer(x, c.t, c.l, l, 5.7 * k, 1.22 * k, 0.62 * k);
  x.fillStyle = ENCRE; x.textAlign = droite ? 'right' : 'left'; x.direction = droite ? 'rtl' : 'ltr';
  let y = 3.05 * k + corps; for (const t of lignes) { x.fillText(t, droite ? L - m : m, y); y += corps * 1.2; }
  x.direction = 'ltr';
  const signe = [c.a.join(', '), c.p?.length ? T.page(c.p) : ''].filter(Boolean).join('   ·   ');
  if (signe) { x.fillStyle = brun(0.95); ligne(x, signe, m, y - corps * 0.2 + 0.72 * k, l, 0.68 * k, 'Source Serif 4', { graisse: 400, aligne: 'left' }); }
  if (texte) {
    // Un extrait du texte public sur le carton, jamais une imitation de la page du journal.
    const haut = Math.max(8.7 * k, y + (signe ? 1.1 : .35) * k);
    x.textAlign = droite ? 'right' : 'left'; x.direction = droite ? 'rtl' : 'ltr';
    x.font = `400 ${.60 * k}px "Source Serif 4", serif`; x.fillStyle = ENCRE;
    const extrait = couper(x, texte.slice(0, 640), l, Math.max(1, Math.floor((12.35 * k - haut) / (.80 * k))));
    for (const [i, t] of extrait.entries()) x.fillText(t, droite ? L - m : m, haut + (i + 1) * .80 * k, l);
    x.direction = 'ltr';
  } else {
    const bande = { x: m, y: 10.25 * k, l, h: 1.95 * k }; hacher(x, bande, k, 0.2); dire(x, T.absente, m + 0.6 * k, bande.y + 0.33 * k, k, fond);
  }
  x.fillStyle = brun(0.92); if (c.source) ligne(x, T.gardien(c.source), m, 13.05 * k, l * 0.7, 0.5 * k, 'Public Sans', { graisse: 500, aligne: 'left' });
  x.fillStyle = brun(0.66); ligne(x, c.f, L - m, 13.05 * k, l * 0.28, 0.46 * k, 'Fira Sans Condensed', { aligne: 'right' });
  // le trou de la tringle, comme aux fiches d'un catalogue
  const X = L / 2, Y = 13.95 * k, R = 0.33 * k, g = x.createLinearGradient(0, Y - R, 0, Y + R); g.addColorStop(0, '#4f4636'); g.addColorStop(0.55, '#8c8068'); g.addColorStop(1, '#a89b80');
  x.fillStyle = 'rgba(255,253,244,.7)'; x.beginPath(); x.arc(X, Y + 0.035 * k, R + 0.03 * k, 0, 6.3); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 6.3); x.fill();
  // les bords, là où les doigts la prennent
  for (const [a, b, d, e] of [[0, 0, 0, 0.9 * k], [0, H, 0, H - 1.1 * k], [L, 0, L - 0.9 * k, 0], [0, 0, 0.9 * k, 0]]) { const q = x.createLinearGradient(a, b, d, e); q.addColorStop(0, `rgba(120,92,54,${0.13 + 0.1 * r()})`); q.addColorStop(1, 'rgba(120,92,54,0)'); x.fillStyle = q; x.fillRect(-9, -9, L + 18, H + 18); }
  x.restore();
}
/** Un journal en vrac dont la page n'est pas publique, et sa fiche posée dessus. La page est celle que l'on voyait dans la salle (maquette : laquelle). */
export function pageEtFiche(x, L, H, c, logo, texte) {
  const k = L / LIEU.format.l, P = placeFiche(c, LIEU.format.l, LIEU.format.h), [t, q] = toile(Math.round(P.l * k), Math.round(P.h * k));
  teteDeJournal(x, L, H, c.titre.nom, logo, tirage((c.exemplaire?.maquette ?? Number(c.id)) * 7 + 3)); ficheCarton(q, t.width, t.height, c, texte);
  x.save(); x.translate((P.x + P.l / 2) * k, (P.y + P.h / 2) * k); x.rotate(-P.biais); x.shadowColor = 'rgba(34,24,12,.62)'; x.shadowBlur = 0.7 * k; x.shadowOffsetY = 0.22 * k; x.drawImage(t, -t.width / 2, -t.height / 2); x.restore();
  return P;
}

/** La face d'un numéro entier dont on n'a pas la couverture, ou pas encore : son titre, vrai logo ou lettres composées, son numéro et sa date ; puis des hachures. */
export function numeroCompose(x, L, H, n, logo) {
  const k = L / n.titre.l, m = 1.3 * k, l = L - 2 * m, r = tirage(Number(n.id) * 7 + 3), T = dits().carton, fond = ['#e4dac2', '#ddd1b6', '#e8dfca', '#d8ccb0', '#e2d6ba'][Math.floor(r() * 5)];
  x.save(); x.fillStyle = fond; x.fillRect(-9, -9, L + 18, H + 18); x.textBaseline = 'alphabetic';
  let y = 1.3 * k;
  if (logo) { const q = Math.min(l / logo.width, (6 * k) / logo.height), h = logo.height * q; imprimer(x, logo, (L - logo.width * q) / 2, y, logo.width * q, h); y += h; } else { x.fillStyle = ENCRE; const { L: lignes, k: corps } = composer(x, n.titre.nom.toUpperCase(), 'Français', l, 5 * k, 3.4 * k, 1.1 * k); x.textAlign = 'center'; y += corps * 0.85; for (const t of lignes) { x.fillText(t, L / 2, y); y += corps * 1.12; } y -= corps * 0.8; }
  x.fillStyle = ENCRE; x.fillRect(m, y + 0.55 * k, l, Math.max(1, 0.1 * k)); x.fillRect(m, y + 1.85 * k, l, Math.max(1, 0.04 * k));
  ligne(x, [n.n ? `N° ${n.n}` : '', dateLongue(n.date)].filter(Boolean).join('   ·   '), L / 2, y + 1.47 * k, l, 0.78 * k, 'Fira Sans Condensed'); y += 2.5 * k;
  combler(x, { x: m, y, l, h: H - y - 1.3 * k }, k, r, n.titre.nom, { une: true, titres: true, ton: 0.17 });
  const dit = n.couverture === false ? T.couverture : absente(uneDe(n)) ? reglages.missing[0] : '';
  if (dit) { x.save(); x.shadowColor = 'rgba(34,24,12,.45)'; x.shadowBlur = 0.4 * k; x.shadowOffsetY = 0.12 * k; const corps = Math.min(0.62, (n.titre.l - 5) / 18); x.font = `600 ${corps * k}px "Public Sans"`; dire(x, dit, (L - x.measureText(dit).width) / 2 - 0.55 * k, H * 0.62, k, '#f4efe3', corps); x.restore(); }
  vieillir(x, L, H, k, r);
  x.restore();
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

// ---------------------------------------------------------------- une coupure d'un volume relié, mise de côté

const HAUT = 2.9, FEUILLES = [[14.8, 21], [21, 29.7], [29.7, 21], [29.7, 42]]; // le haut de la feuille dit d'où vient la coupure ; A5, A4 debout ou couché, A3
/** Un volume relié ne se démembre pas : on en garde une copie, à sa taille, sur la plus petite feuille qui la contient. Rend la feuille et la place de la coupure, en centimètres.
 *  Seulement le premier morceau d'une coupure qui en a plusieurs. */
export function feuilleDe(c) {
  const [, l, h] = c.m.find((q) => q[0] === 1), r = tirage(Number(c.id) * 17 + 5), [L, H] = FEUILLES.find(([a, b]) => l <= a - 2.4 && h <= b - HAUT - 1) || FEUILLES.at(-1), x = (L - l) / 2, y = Math.max(0, H - HAUT - 1 - h);
  return { l: L, h: H, coupure: { x: x + (r() - 0.5) * Math.min(1.2, x * 0.5), y: HAUT + Math.min(1.4, y) * r(), l, h } };
}
/** Un volume relié ne s'aplatit pas sur la vitre : la page s'assombrit du côté de la reliure, à gauche pour une page impaire, à droite pour une paire. L'ombre tient dans la marge et ne touche pas la coupure. */
function ombreReliure(x, L, H, k, page, P, F, r) {
  if (!page) return;
  const droite = page % 2 === 0, marge = droite ? F.l - P.x - P.l : P.x, large = Math.min(2.6, marge + 0.3) * k, bord = droite ? L : 0, sens = droite ? -1 : 1;
  if (large < 0.6 * k) return;
  // un peu plus large d'un bout à l'autre de la feuille, parce que le volume n'est jamais posé tout à fait droit
  const g = x.createLinearGradient(bord, 0, bord + sens * large, ((r() - 0.5) * 0.9 * k * large) / H);
  for (const [ou, a] of [[0, 0.46], [0.1, 0.3], [0.32, 0.12], [0.65, 0.03], [1, 0]]) g.addColorStop(ou, `rgba(44,40,38,${a})`);
  x.fillStyle = g; x.fillRect(droite ? L - large - k : -9, -9, large + k + 9, H + 18);
}

/** La copie : la coupure numérisée sur du papier blanc, et au-dessus, écrits à la main d'après la notice, le journal, la date et la page. Mêmes arguments que pageEnVrac. */
export function feuilleCopiee(x, L, H, c, image, ou = null, attendue = '') {
  const F = feuilleDe(c), k = L / F.l, r = tirage(Number(c.id) * 7 + 3), P = F.coupure, vrai = { x: P.x * k, y: P.y * k, l: P.l * k, h: P.h * k };
  x.fillStyle = ['#e8e5dc', '#eae7de', '#e5e1d7'][Math.floor(r() * 3)]; x.fillRect(-9, -9, L + 18, H + 18);
  if (image) imprimer(x, image, vrai.x, vrai.y, vrai.l, vrai.h, ou); else if (attendue) annoncer(x, attendue, vrai, k);
  // la feuille a été manipulée : les bords ne sont plus tout à fait blancs
  for (const [a, b, d, e] of [[0, 0, 0, 1.6 * k], [0, H, 0, H - 1.8 * k], [L, 0, L - 1.5 * k, 0], [0, 0, 1.5 * k, 0]]) { const g = x.createLinearGradient(a, b, d, e); g.addColorStop(0, `rgba(96,84,66,${0.10 + 0.08 * r()})`); g.addColorStop(1, 'rgba(96,84,66,0)'); x.fillStyle = g; x.fillRect(-9, -9, L + 18, H + 18); }
  ombreReliure(x, L, H, k, c.p?.[0], P, F, r);
  crochets(x, vrai, k, r);
  const T = (c.titre?.nom || c.j).replace('\'', '’').toUpperCase(), sous = `${dateLongue(c.date)}${c.p?.[0] ? `, p. ${c.p[0]}` : ''}`, large = (F.l - 2.2 - (c.m.length > 1 ? 1.8 : 0)) * k, a = Math.min(0.92 * k, large / longueur(T, 1)), b = Math.min(0.78 * k, large / longueur(sous, 1)), main = { trait: 0.135, penche: 0.12 };
  x.strokeStyle = 'rgba(20,18,24,.94)';
  tracer(x, T, 1.1 * k, 1.42 * k, a, r, main); tracer(x, sous, 1.1 * k, 2.52 * k, b, r, main);
  if (c.m.length > 1) { const n = `1/${c.m.length}`, q = 0.92 * k; tracer(x, n, L - 1 * k - longueur(n, q), 1.42 * k, q, r, main); } // la première de plusieurs
  return P;
}
