// Ce que la collection n'a pas. Un restaurateur comble une lacune de fines hachures verticales : de loin, l'image tient ;
// de près, on voit où finit l'original. Ici de même : des colonnes, des titres, des photographies, et rien à lire.
// rnd décide de la mise en page ; grain, du détail des traits. Ainsi une page a la même maquette en petit et en grand.

import { LIEU } from './lieu.js';

export const encre = (a) => `rgba(34,30,27,${a})`;
const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return [c, c.getContext('2d')]; };
let s = 7;
const grain = () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** La manière d'un journal, inventée, mais tenue d'une page à l'autre (LIEU.journaux) ; celle du premier, si le nom n'est pas connu. */
export const styleDe = (nom) => LIEU.journaux[nom?.replace('’', '\'')] || Object.values(LIEU.journaux)[0];

// ---------------------------------------------------------------- le texte courant

const BL = 1100, BN = 64, bandes = new Map();
/** Des lignes de mots illisibles, tracées une fois par interligne (en pixels) : de petits traits, dont certains montent ou descendent. */
function bande(pas) {
  let b = bandes.get(pas);
  if (b) return b;
  const [c, x] = toile(BL, BN * pas), k = pas / 1.2, e = Math.max(0.65, k * 0.105), p = Math.max(1.5, k * 0.235), oeil = k * 0.46;
  s = 7 + pas; x.fillStyle = '#221e1b'; x.beginPath();
  for (let i = 0; i < BN; i++) {
    const y = i * pas + k * 0.9;
    for (let a = 0; a < BL; a += k * 0.3) for (let j = 2 + Math.floor(grain() * grain() * 17); j > 0 && a < BL; j--, a += p) { const q = grain(), h = q < 0.15 ? oeil * 1.55 : oeil; x.rect(a, y - h, e, h + (q > 0.93 ? oeil * 0.45 : 0)); }
  }
  x.fill();
  bandes.set(pas, c);
  return c;
}
/** Une colonne : alinéas, fins de paragraphe, et parfois un intertitre. */
export function colonne(x, px, py, l, h, corps, ton, inter = 0) {
  const pas = Math.max(3, Math.round(corps * 1.2)), n = Math.floor(h / pas), b = bande(pas), X = Math.round(px), Y = Math.round(py), L = Math.round(l), al = Math.round(corps);
  if (n < 1 || L < 4) return;
  const tranche = (a, i, w, k) => { for (let r = 0; r < k && w > 1; ) { const oy = Math.floor(grain() * (BN - 1)), q = Math.min(k - r, BN - oy, 12), ox = Math.floor(grain() * Math.max(1, BL - w)); x.drawImage(b, ox, oy * pas, Math.min(w, BL), q * pas, X + a, Y + (i + r) * pas, Math.min(w, BL), q * pas); r += q; } };
  x.save(); x.globalAlpha = ton;
  for (let i = 0; i < n; ) {
    const k = Math.min(n - i, 3 + Math.floor(grain() * 9));
    tranche(al, i, L - al, 1); tranche(0, i + 1, L, k - 2); if (k > 1) tranche(0, i + k - 1, Math.round(L * (0.25 + 0.6 * grain())), 1);
    i += k;
    if (n - i > 6 && grain() < inter * 0.4) { x.globalAlpha = 1; titre(x, X, Y + (i + 1.55) * pas, L, corps * 1.35, grain, { plein: 0.4 + 0.4 * grain(), ton: Math.min(0.8, ton * 1.25) }); x.globalAlpha = ton; i += 2; }
  }
  x.restore();
}
export function colonnes(x, r, large, gouttiere, corps, ton, st = {}) {
  if (r.h < corps * 2 || r.l < corps * 2) return;
  const n = Math.max(1, Math.round((r.l + gouttiere) / (large + gouttiere))), l = (r.l - (n - 1) * gouttiere) / n;
  for (let i = 0; i < n; i++) {
    colonne(x, r.x + i * (l + gouttiere), r.y, l, r.h, corps, ton, st.inter);
    if (i && st.filet) { x.fillStyle = encre(st.filet); x.fillRect(r.x + i * (l + gouttiere) - gouttiere / 2, r.y, Math.max(1, corps * 0.1), r.h - corps * 0.4); }
  }
}

// ---------------------------------------------------------------- les titres et les photographies

/** Une ligne de titre posée sur y : des mots en hachures, tracées à la main. plein : la part de la largeur qu'elle occupe. */
export function titre(x, px, y, l, corps, rnd, { plein = 1, centre = false, haut = false, ton = 0.52 } = {}) {
  const p = Math.max(1.6, corps * 0.1), e = p * 0.5, H = corps * (haut ? 0.68 : 0.5), mots = [];
  let c = 0;
  while (c < l * plein - corps * 0.55) { const w = Math.min(corps * (0.75 + 2.9 * rnd()), l * plein - c); mots.push([c, w]); c += w + corps * 0.32; }
  const d = px + (centre ? (l - (c - corps * 0.32)) / 2 : 0);
  x.fillStyle = encre(ton); x.beginPath();
  for (const [m, w] of mots) for (let a = 0, i = 0; a < w - e; a += p * (0.72 + 0.56 * grain()), i++) {
    const q = grain(), h = (haut ? H : !i && m === 0 ? corps * 0.7 : q < 0.2 ? corps * 0.74 : H) * (0.93 + 0.14 * grain()), b = y + (grain() - 0.5) * corps * 0.05 + (!haut && q > 0.92 ? corps * 0.2 : 0), g = e * (0.7 + 0.6 * grain()), f = (grain() - 0.4) * corps * 0.05, X = d + m + a;
    x.moveTo(X + f, y - h); x.lineTo(X + f + g, y - h); x.lineTo(X + g, b); x.lineTo(X, b); x.closePath();
  }
  x.fill();
}
/** Une photographie : des lignes plus ou moins grasses, qui donnent ses ombres et ses clairs sans dire ce qu'elle montre. */
export function photo(x, r, k, rnd, { legende = true, ton = 0.62 } = {}) {
  const h = r.h - (legende ? 0.6 * k : 0), p = Math.max(2.2, 0.17 * k), n = Math.floor(r.l / p), m = Math.max(6, Math.round(h / Math.max(3, 0.4 * k)));
  const O = Array.from({ length: 5 }, (_, i) => [rnd(), 0.3 + 0.6 * rnd(), 0.07 + 0.16 * rnd(), 0.12 + 0.24 * rnd(), i < 3 ? 0.34 + 0.3 * rnd() : -0.28]), sol = 0.12 + 0.2 * rnd(), cote = (rnd() - 0.5) * 0.3;
  const gris = (u, v) => { let g = 0.26 + sol * v + cote * u; for (const [a, b, c, d, f] of O) g += f * Math.exp(-(((u - a) / c) ** 2) - ((v - b) / d) ** 2); return Math.max(0.12, Math.min(0.9, g)); };
  x.fillStyle = encre(ton); x.beginPath();
  for (let i = 0; i < n; i++) {
    const X = r.x + (i + 0.5) * p, u = (i + 0.5) / n, W = Array.from({ length: m + 1 }, (_, j) => (gris(u, j / m) * p) / 2), Y = (j) => r.y + (h * j) / m;
    x.moveTo(X - W[0], Y(0)); for (let j = 0; j <= m; j++) x.lineTo(X + W[j], Y(j)); for (let j = m; j >= 0; j--) x.lineTo(X - W[j], Y(j)); x.closePath();
  }
  x.fill();
  if (legende) titre(x, r.x, r.y + r.h - 0.1 * k, r.l, 0.36 * k, rnd, { plein: 0.45 + 0.45 * rnd(), ton: 0.5 });
}

// ---------------------------------------------------------------- la mise en page

function autreArticle(x, r0, k, large, g, rnd, st, ton) {
  let r = r0;
  const encadre = rnd() < st.cadre && r.l > 5 * k && r.h > 6 * k;
  if (encadre) { // un encadré, parfois sur fond gris ; une annonce y laisse du blanc
    const e = 0.4 * k, fond = rnd() < 0.4, annonce = !fond && rnd() < 0.45;
    if (fond) { x.fillStyle = encre(0.06); x.fillRect(r.x, r.y, r.l, r.h); }
    x.strokeStyle = encre(0.5); x.lineWidth = Math.max(1, 0.05 * k); x.strokeRect(r.x, r.y, r.l, r.h);
    r = { x: r.x + e, y: r.y + e, l: r.l - 2 * e, h: r.h - 2 * e };
    if (annonce) {
      const c = Math.min(1.5 * k, r.l * 0.16), o = { haut: true, centre: true, ton: ton * 1.15 }; titre(x, r.x, r.y + r.h * 0.3, r.l, c, rnd, { ...o, plein: 0.75 }); titre(x, r.x, r.y + r.h * 0.3 + c * 1.15, r.l, c * 0.7, rnd, { ...o, plein: 0.55 });
      titre(x, r.x, r.y + r.h - 0.9 * k, r.l, 0.5 * k, rnd, { ...o, haut: false, plein: 0.7 }); titre(x, r.x, r.y + r.h - 0.25 * k, r.l, 0.42 * k, rnd, { ...o, haut: false, plein: 0.5 }); return;
    }
  }
  const corps = k * Math.min(st.haut ? 1.35 : 1.55, 0.66 + (r.l / k) * 0.05) * (0.84 + rnd() * 0.36), n = r.l > 9 * k ? 1 + Math.floor(rnd() * 2) : 2 + (rnd() < 0.3 ? 1 : 0), o = { haut: st.haut, centre: st.centre, ton: ton * 1.1 };
  let y = r.y + corps * 0.7;
  if (st.trait) { x.fillStyle = encre(0.6); x.fillRect(r.x, r.y - 0.05 * k, r.l, Math.max(1, 0.1 * k)); y += 0.25 * k; }
  if (rnd() < 0.4 && r.h > 5 * k) { titre(x, r.x, y - corps * 0.36, r.l, 0.44 * k, rnd, { ...o, plein: 0.3 + rnd() * 0.3 }); y += 0.55 * k; } // la rubrique, au-dessus du titre
  for (let i = 0; i < n; i++) { titre(x, r.x, y, r.l, corps, rnd, { ...o, plein: i === n - 1 && n > 1 ? 0.4 + rnd() * 0.5 : 0.82 + 0.17 * rnd() }); y += corps * 0.95; }
  y -= corps * 0.35;
  let reste = { x: r.x, y, l: r.l, h: r.y + r.h - y };
  const C = k * st.corps;
  if (r.l > 7 * k && reste.h > 8 * k && rnd() < 0.55) {
    const pl = r.l * (r.l > 9 * k && rnd() < 0.5 ? 0.5 : 1), ph = Math.min(reste.h * 0.5, pl * 0.66), moitie = pl < r.l, droite = moitie && rnd() < 0.4, w = moitie ? pl - g / 2 : pl;
    photo(x, { x: droite ? r.x + pl + g / 2 : r.x, y, l: w, h: ph }, k, rnd, { ton: ton * 1.1 });
    if (moitie) colonnes(x, { x: droite ? r.x : r.x + pl + g / 2, y, l: w, h: ph }, large, g, C, ton, st);
    reste = { ...reste, y: y + ph + k * 0.4, h: reste.h - ph - k * 0.4 };
  }
  colonnes(x, reste, large, g, C, ton, st);
}
/** Partage un rectangle en articles, sans jamais descendre sous une taille qui se voit. */
function partager(r, k, rnd, sortie, g) {
  const large = r.l > 13 * k, haut = r.h > 15 * k;
  if (r.l < 3 * k || r.h < 2.4 * k) return;
  if (haut && (!large || rnd() < 0.6)) {
    const a = r.h * (0.36 + rnd() * 0.28);
    partager({ ...r, h: a - k * 0.35 }, k, rnd, sortie, g); partager({ ...r, y: r.y + a + k * 0.35, h: r.h - a - k * 0.35 }, k, rnd, sortie, g);
  } else if (large) {
    const n = Math.round(r.l / (5.4 * k)), c = Math.max(1, Math.round(n * (0.35 + rnd() * 0.3))), a = (r.l * c) / n;
    partager({ ...r, l: a - g / 2 }, k, rnd, sortie, g); partager({ ...r, x: r.x + a + g / 2, l: r.l - a - g / 2 }, k, rnd, sortie, g);
  } else sortie.push(r);
}
/** L'article qui ouvre une première page : un grand titre sur toute sa largeur, une photographie, des colonnes. */
function ouvrir(x, r, k, large, g, rnd, st, ton) {
  const corps = k * (1.9 + 0.5 * rnd()), o = { haut: true, centre: st.centre, ton: ton * 1.15 };
  let y = r.y + corps * 0.75;
  for (const plein of [0.96, 0.5 + 0.4 * rnd()]) { titre(x, r.x, y, r.l, corps, rnd, { ...o, plein }); y += corps * 0.95; }
  y -= corps * 0.3;
  const ph = Math.min((r.y + r.h - y) * 0.62, r.l * (0.5 + 0.12 * rnd()));
  photo(x, { x: r.x, y, l: r.l, h: ph }, k, rnd, { ton: ton * 1.15 }); y += ph + 0.4 * k;
  colonnes(x, { x: r.x, y, l: r.l, h: r.y + r.h - y }, large, g, k * st.corps, ton, st);
}
/** Comble une page autour de ce qui est vrai. z : la page sous l'en-tête ; vrai : le rectangle à laisser, s'il y en a un ; vrais : plusieurs, posés sur les colonnes ; jeu : le blanc autour ; une : c'est une première page. */
export function combler(x, z, k, rnd, nom, { vrai = null, vrais = null, jeu = 1, ton = 0.5, une = false } = {}) {
  const st = styleDe(nom), g = (st.gouttiere || 0.6) * k, large = (z.l + g) / st.n - g, blocs = [], mettre = (r) => partager(r, k, rnd, blocs, g);
  if (vrais?.length) {
    // ce qui reste libre dans chaque colonne ; les voisines qui ont le même vide ne font qu'un
    const pas = large + g, libres = Array.from({ length: st.n }, (_, i) => vrais.filter((v) => v.x < z.x + i * pas + large * 0.7 && v.x + v.l > z.x + i * pas + large * 0.3).reduce((L, v) => L.flatMap(([a, b]) => [[a, Math.min(b, v.y - jeu * k)], [Math.max(a, v.y + v.h + jeu * k), b]].filter(([p, q]) => q - p > 2.4 * k)), [[z.y, z.y + z.h]]));
    for (let i = 0, j; i < st.n; i = j) { for (j = i + 1; j < st.n && String(libres[j]) === String(libres[i]);) j++; for (const [a, b] of libres[i]) mettre({ x: z.x + i * pas, y: a, l: (j - i) * pas - g, h: b - a }); }
  } else if (!vrai && une) {
    const c = Math.max(2, Math.round(st.n * 0.6)), l = c * (large + g) - g, h = z.h * (0.5 + 0.08 * rnd()), d = rnd() < 0.6, xo = d ? z.x : z.x + z.l - l; s = 5 + Math.floor(rnd() * 1e6);
    ouvrir(x, { x: xo, y: z.y, l, h: h - 0.4 * k }, k, large, g, rnd, st, ton);
    mettre({ x: d ? z.x + l + g : z.x, y: z.y, l: z.l - l - g, h: h - 0.4 * k }); mettre({ ...z, y: z.y + h + 0.4 * k, h: z.h - h - 0.4 * k });
  } else if (!vrai) mettre(z);
  else {
    const e = jeu * k, xe = vrai.x + vrai.l + e, ye = vrai.y + vrai.h + e;
    mettre({ ...z, l: vrai.x - z.x - e }); mettre({ x: xe, y: z.y, l: z.x + z.l - xe, h: z.h });
    mettre({ x: vrai.x, y: z.y, l: vrai.l, h: vrai.y - z.y - e }); mettre({ x: vrai.x, y: ye, l: vrai.l, h: z.y + z.h - ye });
  }
  s = 11 + Math.floor(rnd() * 1e6);
  for (const b of blocs) autreArticle(x, b, k, large, g, rnd, st, ton);
}
