// La place des coupures sur une page du journal relié. La notice dit la page ; l'image dit la hauteur, et la largeur en colonnes.
// L'endroit dans la page n'est pas connu : on range les coupures sur ses colonnes, sans qu'elles se chevauchent.
// Le même jour, la même page est toujours la même, quelle que soit la coupure par où l'on y arrive.

import { LIEU } from './lieu.js';
import { pageDe, ouvertures } from './modele.js';

const ECART = 0.7; // entre deux coupures

const hasard = (graine) => { let s = (Math.abs(Math.round(graine)) % 2147483646) + 1; for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
const melanger = (L, r) => { const l = [...L]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Combien de colonnes prend une largeur. Celles de 1970 n'ont pas le même pas : elles se centrent dans celles qu'elles touchent. */
const colonnesDe = (l) => Math.min(LIEU.page.n, Math.max(1, Math.ceil((l + LIEU.page.g) / LIEU.page.col - 0.12)));

/** Pose les morceaux l'un après l'autre, chacun le plus haut possible. */
function empiler(L, haut, r) {
  const ciel = Array(LIEU.page.n).fill(haut), S = [];
  for (const p of L) {
    let i = 0, y = Infinity;
    for (let j = 0; j <= LIEU.page.n - p.n; j++) { const q = Math.max(...ciel.slice(j, j + p.n)); if (q < y - 0.01 || (q < y + 0.01 && r() < 0.5)) { i = j; y = q; } }
    S.push({ ...p, i, y }); ciel.fill(y + p.h + ECART, i, i + p.n);
  }
  return { S, bas: Math.max(...ciel) - ECART };
}
function ranger(P, haut, bas, r) {
  if (!P.length) return [];
  let q, taille = 1;
  for (;; taille *= 0.985) { // une image prise de biais, ou qui garde un bord, peut être un peu trop haute pour la page
    const L = P.map((p) => ({ ...p, l: p.l * taille, h: p.h * taille })).sort((a, b) => b.n - a.n || b.h - a.h);
    q = empiler(L, haut, r);
    for (let e = 0; e < 24 && q.bas > bas; e++) { const autre = empiler(melanger(L, r), haut, r); if (autre.bas < q.bas) q = autre; }
    if (q.bas <= bas + 0.01 || taille < 0.5) break;
  }
  // à la une, ce qui prend toute la largeur vient sous le titre du journal ; ailleurs, le reste de la page peut être au-dessus
  const reste = bas - q.bas, saut = reste < 5 || (haut === LIEU.page.une && q.S.some((p) => p.n === LIEU.page.n)) || r() < 0.45 ? 0 : reste * (0.25 + 0.6 * r());
  // un peu plus large que ses colonnes, elle ne mord pas pour autant sur la marge
  const { l: large, marge, col, g } = LIEU.page, cadrer = (x, l) => Math.max(marge - 0.05, Math.min(large - marge + 0.05 - l, x));
  return q.S.map(({ i, n, y, l, ...p }) => ({ ...p, l, y: y + saut, x: cadrer(marge + i * col + (n * col - g - l) / 2, l) }));
}

/** Ce que la collection a de la page n du journal, le jour d'une coupure : [{ c, k, x, y, l, h }], en centimètres.
 *  n = 0 : la page n'est pas connue. La coupure y est seule, et si elle a plusieurs morceaux, chacun a la sienne : o dit laquelle de ses ouvertures. */
export function pageDuJour(c, n, o = 0) {
  const garde = (c.volume.pages ||= new Map()), cle = n ? `${c.d}/${n}` : `${c.f}/${o}`;
  if (!garde.has(cle)) {
    const P = (n ? c.memeJour.flatMap((q) => q.m.filter(([k]) => pageDe(q, k) === n).map((m) => [q, m])) : ouvertures(c)[o].m.map((m) => [c, m])).map(([q, [k, l, h]]) => ({ c: q, k, l, h, n: colonnesDe(l) }));
    garde.set(cle, ranger(P, n === 1 ? LIEU.page.une : LIEU.page.haut, LIEU.page.bas, hasard(graine(c, n, o))));
  }
  return garde.get(cle);
}
/** Les autres coupures que montre un volume ouvert à celle-ci. o : laquelle de ses ouvertures. */
export function voisinesDePage(c, o = 0) {
  const { n } = ouvertures(c)[o];
  return !c.volume || !n ? [] : [...new Set((n === 1 ? [1] : [n - (n % 2), n | 1]).flatMap((p) => pageDuJour(c, p).map((q) => q.c)))].filter((q) => q !== c);
}
/** Un nombre propre à une page : elle garde ainsi la même maquette. */
export const graine = (c, n, o = 0) => (c.date.t / 864e5) * 37 + n * 101 + (n ? 0 : Number(c.id) + o * 211);
