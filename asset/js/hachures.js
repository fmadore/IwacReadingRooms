// Ce que la collection n'a pas. Sur un plan, une zone hachurée est une zone dont on ne dit rien ; ici de même. D'une page de journal
// on garde l'architecture, celle de son titre : ses colonnes, ses filets, la place des photographies. Le reste est en hachures, en biais,
// fines et égales. Rien n'y ressemble à des mots, ni de près ni de loin : seul le vrai document se lit.
// rnd décide de la mise en page, et d'elle seule : une page a la même maquette en petit et en grand.

import { LIEU } from './lieu.js';

export const encre = (a) => `rgba(34,30,27,${a})`;
/** La manière d'un journal, inventée, mais tenue d'une page à l'autre (LIEU.journaux) ; celle du premier, si le nom n'est pas connu. */
export const styleDe = (nom) => LIEU.journaux[nom?.replaceAll('’', '\'')] || Object.values(LIEU.journaux)[0];

let s = 7;
const grain = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const filet = (x, a, b, l, h) => { x.fillStyle = encre(0.36); x.fillRect(a, b, l, h); };

/** Des hachures dans ce rectangle. ton : ce qu'elles noircissent du papier en moyenne, le même en petit et en grand ; sens : 1 monte vers la droite, −1 descend ; plein : la part du trait dans le pas, qu'il faut large pour noircir beaucoup. */
export function hacher(x, r, k, ton, sens = 1, plein = 0.2) {
  if (r.l < 2 || r.h < 2) return;
  const p = Math.max(3, 0.15 * k), e = Math.max(0.7, p * plein), q = p * Math.SQRT2, X = (v) => (sens > 0 ? r.x + v : r.x + r.l - v);
  x.strokeStyle = encre(Math.min(0.9, (ton * p) / e)); x.lineWidth = e; x.lineCap = 'butt'; x.beginPath();
  for (let c = q * (0.3 + 0.4 * grain()); c < r.l + r.h; c += q * (0.95 + 0.1 * grain())) { const a = Math.max(0, c - r.h), b = Math.min(r.l, c); x.moveTo(X(a), r.y + c - a); x.lineTo(X(b), r.y + c - b); }
  x.stroke();
}
/** La place d'un gros titre : une barre ou deux, presque pleines ; la dernière finit plus tôt. Rend ce qui reste dessous. */
function titrer(x, r, k, rnd) {
  const c = Math.min(1.5 * k, 0.34 * k + r.l * 0.055), n = r.l > 4.5 * k ? 2 : 1, d = n * c * 1.36 + 0.2 * k;
  for (let i = 0; i < n; i++) hacher(x, { x: r.x, y: r.y + i * c * 1.36, l: r.l * (i === n - 1 ? 0.45 + 0.4 * rnd() : 0.92 + 0.08 * rnd()), h: c }, k, 0.72, 1, 0.82);
  return { ...r, y: r.y + d, h: r.h - d };
}
/** Une photographie d'encre épaisse : des masses plus ou moins sombres, où l'on ne reconnaît rien. */
function masses(x, r, k, rnd) {
  hacher(x, r, k, 0.2, -1, 0.3);
  for (let i = 0; i < 4; i++) {
    x.save(); x.beginPath(); x.rect(r.x, r.y, r.l, r.h); x.clip(); x.beginPath();
    x.ellipse(r.x + r.l * (0.1 + 0.8 * rnd()), r.y + r.h * (0.35 + 0.65 * rnd()), r.l * (0.14 + 0.24 * rnd()), r.h * (0.22 + 0.34 * rnd()), (rnd() - 0.5) * 0.8, 0, 6.3); x.clip();
    hacher(x, r, k, 0.28 + 0.2 * rnd(), i % 2 ? 1 : -1, 0.5); x.restore();
  }
}
/** La place d'un article : un filet, celle de son titre si la page est contrastée, celle d'une photographie s'il y a de quoi, puis ses colonnes ; la dernière finit plus haut. */
function article(x, r0, k, large, g, rnd, st, ton, titres) {
  const fin = Math.max(1, 0.035 * k);
  let r = r0;
  if (rnd() < st.cadre && r.l > 5 * k && r.h > 6 * k) { const e = 0.35 * k; x.strokeStyle = encre(0.36); x.lineWidth = fin; x.strokeRect(r.x, r.y, r.l, r.h); r = { x: r.x + e, y: r.y + e, l: r.l - 2 * e, h: r.h - 2 * e }; } else { filet(x, r.x, r.y, r.l, st.trait ? 3 * fin : fin); r = { ...r, y: r.y + 0.35 * k, h: r.h - 0.35 * k }; }
  if (titres && r.h > 3.2 * k) r = titrer(x, r, k, rnd);
  if (r.l > (titres ? 5.6 : 7) * k && r.h > (titres ? 6 : 8) * k && rnd() < (titres ? 0.75 : 0.55)) {
    const h = Math.min(r.h * 0.5, r.l * 0.62);
    x.strokeStyle = encre(0.36); x.lineWidth = fin; x.strokeRect(r.x, r.y, r.l, h); hacher(x, { x: r.x, y: r.y, l: r.l, h }, k, ton * 1.5, -1); if (titres) masses(x, { x: r.x, y: r.y, l: r.l, h }, k, rnd);
    r = { ...r, y: r.y + h + 0.45 * k, h: r.h - h - 0.45 * k };
  }
  const n = Math.max(1, Math.round((r.l + g) / (large + g))), l = (r.l - (n - 1) * g) / n;
  for (let i = 0; i < n; i++) {
    hacher(x, { x: r.x + i * (l + g), y: r.y, l, h: r.h * (i === n - 1 ? 0.74 + 0.26 * rnd() : 1) }, k, ton);
    if (i && st.filet) filet(x, r.x + i * (l + g) - g / 2, r.y, fin, r.h);
  }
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

/** Comble une page autour de ce qui est vrai. z : la page sous l'en-tête ; vrai : le rectangle à laisser, s'il y en a un ; vrais : plusieurs, posés sur les colonnes ; jeu : le blanc autour ; une : c'est une première page ; titres : la place des titres et des photographies y est noire, comme sur les journaux que l'on voit dans la salle. */
export function combler(x, z, k, rnd, nom, { vrai = null, vrais = null, jeu = 1, ton = 0.12, une = false, titres = false } = {}) {
  const st = styleDe(nom), g = (st.gouttiere || 0.6) * k, large = (z.l + g) / st.n - g, blocs = [], mettre = (r) => partager(r, k, rnd, blocs, g);
  if (vrais?.length) {
    // ce qui reste libre dans chaque colonne ; les voisines qui ont le même vide ne font qu'un
    const pas = large + g, libres = Array.from({ length: st.n }, (_, i) => vrais.filter((v) => v.x < z.x + i * pas + large * 0.7 && v.x + v.l > z.x + i * pas + large * 0.3).reduce((L, v) => L.flatMap(([a, b]) => [[a, Math.min(b, v.y - jeu * k)], [Math.max(a, v.y + v.h + jeu * k), b]].filter(([p, q]) => q - p > 2.4 * k)), [[z.y, z.y + z.h]]));
    for (let i = 0, j; i < st.n; i = j) { for (j = i + 1; j < st.n && String(libres[j]) === String(libres[i]);) j++; for (const [a, b] of libres[i]) mettre({ x: z.x + i * pas, y: a, l: (j - i) * pas - g, h: b - a }); }
  } else if (!vrai && une) {
    // un article ouvre la première page, sur plus de la moitié de sa largeur
    const c = Math.max(2, Math.round(st.n * 0.6)), l = c * (large + g) - g, h = z.h * (0.5 + 0.08 * rnd()), d = rnd() < 0.6;
    blocs.push({ x: d ? z.x : z.x + z.l - l, y: z.y, l, h: h - 0.4 * k });
    mettre({ x: d ? z.x + l + g : z.x, y: z.y, l: z.l - l - g, h: h - 0.4 * k }); mettre({ ...z, y: z.y + h + 0.4 * k, h: z.h - h - 0.4 * k });
  } else if (!vrai) mettre(z);
  else {
    const e = jeu * k, xe = vrai.x + vrai.l + e, ye = vrai.y + vrai.h + e;
    mettre({ ...z, l: vrai.x - z.x - e }); mettre({ x: xe, y: z.y, l: z.x + z.l - xe, h: z.h });
    mettre({ x: vrai.x, y: z.y, l: vrai.l, h: vrai.y - z.y - e }); mettre({ x: vrai.x, y: ye, l: vrai.l, h: z.y + z.h - ye });
  }
  s = 11 + Math.floor(rnd() * 1e6);
  for (const b of blocs) article(x, b, k, large, g, rnd, st, ton, titres);
}
