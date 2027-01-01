// La salle en nombres : le plan des murs, les ouvertures, les lampes, la planche des textes, les zones que l'on désigne.
// Rien ici ne dessine : on peut l'essayer sans navigateur. Toutes les longueurs sont en centimètres.

const CASE = 4; // côté d'une case du plan des murs

/** Le plan des murs, en cases : gauche en (0, 0), droite en (0, h), fond en (0, 2h), devant en (l + 10, 2h), plafond transposé en (0, 3h). */
export function planDesMurs([x0, x1, z0, z1, haut]) {
  const p = Math.floor((z1 - z0) / CASE), l = Math.floor((x1 - x0) / CASE), h = Math.floor(haut / CASE);
  return { p, l, h, devant: l + 10, large: Math.max(p, 2 * l + 10), hauteur: 3 * h + l };
}

const n = (x) => (Number.isInteger(x) ? `${x}.0` : String(x)); // en GLSL, un entier n'est pas un nombre à virgule
/** Les nombres dont le programme des murs a besoin. appui : le bas des fenêtres, d'où l'eau a coulé. */
export function nombresDesMurs(piece, appui) {
  const { p, l, h, devant, large, hauteur } = planDesMurs(piece);
  return {
    PLAN_HAUT: n(piece[4]), PLAN_MP: n(225 / p), PLAN_MH: n(195 / h), PLAN_ML: n(207 / l), // la marge qui évite de lire la case du pan voisin
    PLAN_P: n(p / large), PLAN_L: n(l / large), PLAN_D: `${n(devant)} / ${n(large)}`, PLAN_W: n(l), PLAN_H1: n(h), PLAN_H2: n(2 * h), PLAN_H3: n(3 * h), PLAN_H: n(hauteur),
    PLAN_CM: `${n(CASE * large)}, ${n(CASE * hauteur)}`, COULE_A: n(appui - 68), COULE_B: n(appui - 2), COULE_C: n(appui), COULE_D: n(appui + 5),
  };
}

/** Les ouvertures d'un mur : [[a, b, bas, sommet], …]. Une fenêtre en a une ; `baies` en donne plusieurs. Aucune : le mur est plein. */
export const baies = (f, axe) => (f ? f.baies || [[...f[axe], ...f.y]] : []);

/** Un mur percé, en rectangles [a, b, bas, sommet] : d'abord les pans pleins, puis ce qui reste au-dessous et au-dessus de chaque ouverture. */
export function percer(a, b, haut, trous = []) {
  const t = [...trous].sort((p, q) => p[0] - q[0]), r = [];
  let de = a;
  for (const [c, d] of t) { r.push([de, c, 0, haut]); de = d; }
  r.push([de, b, 0, haut]);
  for (const [c, d, bas, sommet] of t) r.push([c, d, 0, bas], [c, d, sommet, haut]);
  return r;
}

/** L'image qui dit de combien chaque objet s'est déplacé : un point par objet, en rangs. 4 096 objets au plus. */
export const OBJETS = { l: 128, h: 32 };

/** La clarté de chaque lampe : { g } dit son genre. A.allume : ce qu'elle éclaire, de 0 à 1, soit une valeur par lampe, dans l'ordre, soit par genre { tube: 1, globe: 0 }. Éteinte, on la voit encore, grise. */
export function clartes(lampes, A) {
  const defaut = { globe: A.ampoule.map((x) => x * 0.3), ecran: [0.5, 0.6, 0.72], vitre: A.ciel.map((x) => x * 2) };
  return lampes.map(({ g }, i) => { const c = A[g] || defaut[g] || A.tube, k = (Array.isArray(A.allume) ? A.allume[i] : A.allume?.[g]) ?? 1; return A.eteint.map((e, j) => e + (c[j] - e) * k); });
}

/** Range des rectangles { l, h } sur une planche large de L : les plus hauts d'abord, chacun dans le premier rang où il tient. Rend leurs places et la hauteur atteinte. B : le bord laissé autour de chacun. */
export function disposer(tailles, L, B = 5) {
  const ordre = tailles.map((_, i) => i).sort((a, b) => tailles[b].h - tailles[a].h), rangs = [], places = [];
  let bas = 0;
  for (const i of ordre) {
    const d = tailles[i], w = d.l + 2 * B;
    let r = rangs.find((q) => q.x + w <= L);
    if (!r) { rangs.push(r = { x: 0, y: bas }); bas += d.h + 2 * B; }
    places[i] = { x: r.x + B, y: r.y + B }; r.x += w;
  }
  return [places, Math.ceil(bas / 4) * 4];
}
/** La même planche, qui tient dans max × max : plus large d'abord, puis moins fine, plutôt que d'en laisser hors du cadre. tailles : celles que l'on dessine, réduites ou non. */
export function tenir(tailles, L, max = 4096) {
  for (const l of [L, 1.5 * L, max]) { const [places, H] = disposer(tailles, l); if (H <= max) return { L: l, H, tailles, places }; }
  for (let k = 0.94; ; k *= 0.94) {
    const t = tailles.map((d) => ({ l: Math.max(1, Math.round(d.l * k)), h: Math.max(1, Math.round(d.h * k)) })), [places, H] = disposer(t, max);
    if (H <= max) return { L: max, H, tailles: t, places };
  }
}

const dedans = (x, [a, b]) => x >= a && x <= b, etendue = ({ x, y, z }) => (x[1] - x[0]) * (y[1] - y[0]) * (z[1] - z[0]);
/** Le meuble que l'on désigne : la plus petite zone qui contient ce point, ou rien. Un journal posé sur un chariot passe avant le chariot. */
export function zoneDe(zones, [x, y, z]) {
  let mieux = null;
  for (const q of zones) if (dedans(x, q.x) && dedans(y, q.y) && dedans(z, q.z) && (!mieux || etendue(q) < etendue(mieux))) mieux = q;
  return mieux;
}

/** Le numéro dessiné dont partent ceux qui ne le sont pas : la couverture au pupitre de leur titre, jamais celle qu'un coin de la salle expose. objets : ceux de data/salle.json. */
export const auPupitre = (numeros, objets) => numeros.find((n) => n.dessin !== undefined && !objets[n.dessin].coin);

/** De quel côté regarde le dos d'un volume tourné de ry : c'est par là qu'on le tire. Rangé un peu de travers, il sort droit devant, sinon il accrocherait ses voisins. */
export function versAllee(ry) {
  const q = Math.PI / 2, t = Math.abs(Math.sin(2 * ry)) < 0.2 ? Math.round(ry / q) * q : ry, net = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
  return [net(Math.sin(t)), net(Math.cos(t))];
}
