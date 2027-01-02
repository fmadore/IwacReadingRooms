// Ce que l'on pose sur la table : un volume fermé, un volume ouvert à une date, un journal plié à la page de sa coupure, un numéro complet sous sa vraie une.
// Repère du poste de lecture : x vers la droite, y vers le haut depuis la table, z vers le lecteur. Les signets sortent vers le lecteur.

import * as T from '../lib/three-0.187.0.min.js';
import { LIEU } from './lieu.js';
import { transcription } from './transcriptions.js';
import { periode, logoDe, emblemeDe, morceau, uneDe, ouvertures, pageDe, sansImage, memeForme, mesurer } from './modele.js';
import { Forme, teindre, extraire, alea } from './formes.js';
import { creerSignets, PRIS } from './signets.js';
import { matiere, attendreImage } from './matieres.js';
import { tirage, toile, texture } from './etiquettes.js';
import { doublePage, pagesDuVolume, pagePassee, plaqueVolume, regletteMois } from './papiers.js';
import { pageEnVrac, placeCoupure, teteDeJournal, ficheCarton, placeFiche, numeroCompose } from './figurees.js';
import { vraie } from './vrais.js';
import { lireImage, aPlusFin } from './images.js';

const BLANC = [1, 1, 1], CREME = [1.02, 1.0, 0.98];
/** De combien se décale ce que l'on tient, quand on le met de côté : assez pour que cela se voie, pas assez pour toucher la pile voisine (centimètres, radians). */
export const COTE = { journal: { x: 2, r: -0.03 }, numero: { x: 1.1, r: -0.02 } };
const tenu = (a, b, t) => { const p = a.pris ?? PRIS; return p + ((b.pris ?? PRIS) - p) * t; }; // ce que le papier tient d'un signet, pendant qu'on tourne la page
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** La hauteur d'un numéro : la sienne, quand sa couverture n'a pas la forme des autres. */
const hauteur = (n) => n.h ?? n.titre.h;
/** Une couverture ne s'étire jamais : celle qui n'a pas la forme de sa feuille y est posée entière, au milieu, avec des marges au ton du papier. */
export function surFeuille(i, l, h) {
  if (memeForme(l, h, i.width, i.height)) return i;
  const large = i.height / i.width < h / l, [c, x] = large ? toile(i.width, Math.round((i.width * h) / l)) : toile(Math.round((i.height * l) / h), i.height);
  x.fillStyle = '#ece6d8'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, Math.round((c.width - i.width) / 2), Math.round((c.height - i.height) / 2)); i.close?.();
  return c;
}

/** Les signets d'un volume, le long de la tranche : leur place dit la date, mais deux voisins ne se cachent jamais tout à fait.
 *  Le plus près possible de la date, avec un écart minimal : les groupes trop serrés s'étalent autour de leur milieu. */
const ECART = 0.96;
function etaler(v) {
  if (v.etale) return v.etale;
  const L = v.coupures, serre = Math.min(1, (v.D - 2.4) / Math.max(1, L.reduce((s, c, i) => s + (i ? (c.k ? 0.26 : ECART) : 0), 0))), cum = [], blocs = [];
  L.forEach((c, i) => {
    cum.push(i ? cum[i - 1] + (c.k ? 0.26 : ECART) * serre : 0);
    blocs.push({ s: 2.4 + c.u * (v.D - 4.8) - cum[i], n: 1 });
    while (blocs.length > 1 && blocs.at(-2).s / blocs.at(-2).n > blocs.at(-1).s / blocs.at(-1).n) { const b = blocs.pop(); blocs.at(-1).s += b.s; blocs.at(-1).n += b.n; }
  });
  const X = blocs.flatMap((b) => Array(b.n).fill(b.s / b.n)).map((x, i) => x + cum[i]), fin = cum.at(-1);
  let bout = 0, tete = 3.7, la = -9;
  return (v.etale = L.map((c, i) => {
    const x = Math.min(v.D - 1.2 - (fin - cum[i]), Math.max(1.2 + cum[i], X[i])), h = alea(Number(c.id) * 3.1);
    if (!c.k) { bout = i && x - la < 1.35 ? 1 - bout : 0; tete = 3.6 + bout * 0.85 + h * 0.16; la = x; } // un court, un long : le numéro de chacun reste visible
    return { X: x, long: tete + (c.k ? 0.12 + Math.min(4, c.k) * 0.2 + h * 0.16 : 0) };
  }));
}
/** Place d'un signet dans un volume : X depuis le dos, Y depuis la table. */
const placeSignet = (c, v) => ({ ...etaler(v)[c.rang], Y: v.T - 0.45 - c.u * (v.T - 0.9) + (c.nk - 1 - c.k) * 0.02, e: c.k - (c.nk - 1) / 2 }); // e : place dans l'éventail des coupures du même jour

export function creerTable(commun, salle, { finesse = 1, demander = () => {}, deplace = () => {} } = {}) {
  const { regles, img, surf, J } = salle, groupe = new T.Group(), pris = new T.Group();
  const POSTE = LIEU.poste, JOURNAL = LIEU.format;
  groupe.position.set(POSTE.x, POSTE.y, POSTE.z);
  groupe.add(pris);
  const defs = { SANSSOLEIL: '' };
  const M = Object.fromEntries(['toile', 'cuir', 'marbre', 'tranche', 'papier'].map((n) => [n, matiere(commun, { ...regles[n], pente: 1.2 }, { nom: `table-${n}`, image: img[n], surface: surf[n], sonde: true, defs: n === 'tranche' ? { ...defs, MOYENNE: '0.75' } : { ...defs, VARIE: '' } })]));
  const mTexte = matiere(commun, regles.texte, { nom: 'table-texte', image: salle.planches[0].texture, sonde: true, defs: { ...defs, TEXTES: '', SANSUSURE: '' }, plus: { uCases: { value: salle.planches[0].cases } } });
  M.texte = mTexte;
  const S = creerSignets(commun, { ...regles.bleu, couleur: [0.078, 0.175, 0.54] }, surf.papier), { bleu } = S; // un peu plus clair que dans la salle : le jour écrit dessus doit se lire
  const FEUILLE = { taille: [1, 1], couleur: [1.06, 1.06, 1.06], rug: 0.9, use: BLANC, userug: 0.9, pente: 1.1 };
  /** Une page imprimée. l, h : sa taille en centimètres, pour que le grain du papier garde son échelle. */
  const imprime = (t, l, h, plus = {}, papier = FEUILLE) => matiere(commun, papier, { nom: 'page', image: t, surface: surf.papier, sonde: true, defs: { ...defs, SANSUSURE: '', FEUILLE: '' }, plus: { uPapier: { value: new T.Vector2(l / 30, h / 30) } }, ...plus });

  // --- ombres de contact : un rectangle flou, calculé. Le jour vient de la fenêtre, derrière la table : elles tombent vers le lecteur.
  const mOmbre = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uDemi: { value: new T.Vector2() }, uFlou: { value: 1 }, uForce: { value: 0.5 } },
    vertexShader: 'varying vec2 p; void main() { p = ( modelMatrix * vec4( position, 1.0 ) ).xz - ( modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `
      uniform vec2 uDemi; uniform float uFlou; uniform float uForce; varying vec2 p;
      vec2 erf2( vec2 x ) { vec2 s = sign( x ), a = abs( x ); vec2 t = 1.0 + ( 0.278393 + ( 0.230389 + 0.078108 * ( a * a ) ) * a ) * a; t *= t; return s - s / ( t * t ); }
      void main() {
        vec2 a = erf2( ( p + uDemi ) / ( uFlou * 1.4142 ) ), b = erf2( ( p - uDemi ) / ( uFlou * 1.4142 ) ), q = ( a - b ) * 0.5;
        gl_FragColor = vec4( 0.0, 0.0, 0.0, q.x * q.y * uForce );
      }`,
  });
  const mPlat = mOmbre.clone(); mPlat.vertexShader = 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }'; // la même, qui tourne avec ce qui la jette
  const ombres = [];
  function faireOmbre(x, z, lx, lz, flou, force, dx = 0, dz = 0, y = 0.05, modele = mOmbre) {
    const m = modele.clone();
    m.uniforms.uDemi.value.set(lx / 2, lz / 2); m.uniforms.uFlou.value = flou; m.uniforms.uForce.value = force;
    const o = new T.Mesh(new T.PlaneGeometry(lx + flou * 6, lz + flou * 6).rotateX(-Math.PI / 2), m);
    o.position.set(x + dx, y, z + dz); o.renderOrder = 1; o.userData.force = force;
    return o;
  }
  /** L'ombre d'un document que l'on a en main : elle suit ses mouvements. */
  function ombre(...a) { const o = faireOmbre(...a); ombres.push(o); pris.add(o); return o; }

  /** Les signets d'un document, et leur ombre. place(c) → { x, y, z, long, eventail, sol } */
  function signets(liste, place) {
    const s = S.faire(liste, place);
    jetable(s.ombre.material); Object.assign(s.ombre.userData, { force: 1, y: 0 });
    ombres.push(s.ombre); pris.add(s.groupe);
    return s;
  }

  const jetable = (m) => { m.userData.jetable = true; return m; };
  function jeter(o) {
    o.geometry.dispose();
    for (const m of [].concat(o.material)) if (m.userData.jetable) { m.uniforms.uCarte?.value?.dispose(); m.dispose(); }
  }
  function vider() {
    pris.traverse((o) => { if (o.isMesh) jeter(o); });
    pris.clear(); ombres.length = 0; pris.position.set(0, 0, 0); pris.rotation.set(0, 0, 0);
  }
  const pointsFerme = (v) => { const { T: E, H, D } = v; return [[-D / 2, E, -H / 2], [D / 2, E, -H / 2], [-D / 2, 0, H / 2 + 6.6], [D / 2, 0, H / 2 + 6.6]]; };
  /** cote : une seule des deux pages, 'g' ou 'd', quand l'image est trop étroite pour les deux. */
  const pointsOuvert = (v, cote = '') => { const { T: E, H } = v, W = v.D + 0.4, a = cote === 'd' ? -1.6 : -W, b = cote === 'g' ? 1.6 : W; return [[a, E * 0.8, -H / 2], [b, E * 0.8, -H / 2], [a, 0, H / 2 + 5], [b, 0, H / 2 + 5]]; };
  /** Une page de volume, seule : de près, l'œil se règle sur elle. */
  const pointsPage = (v) => { const X = v.D / 2, Z = v.H / 2; return [[-X, v.T, -Z], [X, v.T, -Z], [-X, v.T, Z], [X, v.T, Z]]; };

  // ---------------------------------------------------------------- un volume fermé
  /** L'étiquette du plat, et la réglette des mois le long de la tranche. x0 : côté du dos. */
  /** La hauteur du dessus d'un volume, en un point de la table. Il n'est pas toujours plat : sous le poids des autres, il a ployé. */
  function dessusDe({ index: { array: I }, attributes: { position: { array: p } } }) {
    return (x, z) => { // dans son propre repère, le dos regarde vers +z : (z, −x)
      let y = -1;
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = p[b] - p[a], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vz = p[c + 2] - p[a + 2], d = ux * vz - vx * uz;
        if (Math.abs(d) < 1e-6) continue;
        const qx = z - p[a], qz = -x - p[a + 2], r = (qx * vz - vx * qz) / d, s = (ux * qz - qx * uz) / d;
        if (r > -1e-4 && s > -1e-4 && r + s < 1.0001) y = Math.max(y, p[a + 1] + r * (p[b + 1] - p[a + 1]) + s * (p[c + 1] - p[a + 1]));
      }
      return y;
    };
  }
  /** dessus(x, z) : la hauteur du plat, s'il n'est pas droit ; les papiers collés le suivent. */
  function etiquettesPlat(v, x0, y, dessus = null) {
    const { H, D } = v, g = new T.Group();
    const poser = (t, l, h, x, dy, z) => {
      const forme = new T.PlaneGeometry(l, h, dessus ? 12 : 1, dessus ? 8 : 1).rotateX(-Math.PI / 2), p = forme.attributes.position;
      if (dessus) { for (let i = 0; i < p.count; i++) { const Y = dessus(x + p.getX(i), z + p.getZ(i)); if (Y > 0) p.setY(i, Y - y); } forme.computeVertexNormals(); }
      const m = new T.Mesh(teindre(forme), jetable(imprime(t, l, h))); m.position.set(x, y + dy, z); g.add(m);
    };
    const plaque = plaqueVolume(v, periode(v), () => { const t = plaqueVolume(v, periode(v)); plaque.image = t.image; plaque.needsUpdate = true; demander(); });
    poser(plaque, 16, 8.9, x0 + 3.2 + D / 2, 0.05, -3.5);
    poser(regletteMois(v, D - 4.8, 2.1), D - 4.8, 2.1, x0 + D / 2, 0.06, H / 2 - 1.5);
    return g;
  }
  const objetDe = (v) => J.objets[v.dessin];
  function volumeFerme(v) {
    vider();
    const o = objetDe(v), { H, D } = v, E = v.T = o.T, { forme, matieres } = extraire(salle, v.dessin, ['bleu']);
    const m = new T.Mesh(forme, matieres.map((n) => M[n] || M.papier));
    m.rotation.y = -Math.PI / 2; // le dos à gauche, les signets vers le lecteur
    const dessus = dessusDe(forme), droit = [-8, 0, 8].every((x) => [-8, 0, 8, H / 2 - 1.5].every((z) => Math.abs(dessus(x, z) - E) < 0.1));
    pris.add(m, etiquettesPlat(v, -D / 2, E, droit ? null : dessus));
    ombre(0, 0, D, H, 0.55, 0.62); ombre(0, 0, D, H, E * 0.42, 0.55, 0, E * 0.32); ombre(0, 0, D + 4, H + 4, E * 1.3, 0.24, 0, 1.5);
    const sol = (x, z) => (z < H / 2 + 0.02 ? 0.36 : 0); // le plat du dessous, puis la table
    const place = (c) => { const q = placeSignet(c, v); return { x: -D / 2 + q.X, y: q.Y - c.k * 0.03, z: H / 2 - 1.2, long: q.long + 1.4, eventail: c.k * 0.03, sol }; };
    return { signets: signets(v.coupures, place), corps: { centre: [0, E / 2, 0], demi: [D / 2, E / 2, H / 2] } };
  }

  // ---------------------------------------------------------------- la fiche d'une coupure dont l'image n'est pas publique
  /** Posée sur une page, un peu de travers. P : sa place sur la page (placeFiche) ; cote : quelle page ; x0, z0 : le coin de la page, à gauche et au fond ; sommet(x, z) : la hauteur du papier, là-dessous.
   *  Du bristol : elle repose sur ce qui dépasse le plus. arriver(t) : elle descend, la dernière ; à 1, elle est posée. morceau : elle se touche et se lit de près comme une coupure. */
  function poserFiche(c, P, cote, x0, z0, sommet) {
    const k = 52 * finesse, [t, x] = toile(Math.round(P.l * k), Math.round(P.h * k)), X = x0 + P.x + P.l / 2, Z = z0 + P.y + P.h / 2, C = Math.cos(P.biais), S_ = Math.sin(P.biais);
    ficheCarton(x, t.width, t.height, c);
    let y = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) { const a = (i / 8 - 0.5) * P.l, b = (j / 6 - 0.5) * P.h; y = Math.max(y, sommet(X + a * C + b * S_, Z + b * C - a * S_)); }
    const f = fascicule({ id: c.id, titre: P, toile: [t, x], feuille: true, raide: true });
    transcription(c)?.then((texte) => {
      if (!texte || !f.g.parent) return;
      ficheCarton(x, t.width, t.height, c, texte);
      f.dessus.material.uniforms.uCarte.value.needsUpdate = true;
      demander();
    });
    const arriver = (u) => { f.g.visible = u > 0; f.placer(X, y, Z, P.biais, u, 0, 7 * (1 - u) ** 2); };
    arriver(1);
    return { arriver, morceau: { c, k: 1, cote, x: P.x, y: P.y, l: P.l, h: P.h, centre: [X, y + 0.15, Z], demi: [P.l / 2 + 0.2, 0.6, P.h / 2 + 0.3] } };
  }

  // ---------------------------------------------------------------- un volume ouvert
  const N = 30, BASE = 0.42, PLAT = 0.34;

  /** Profil d'une page posée sur e centimètres de papier : elle monte de la pliure, puis s'étale. */
  function profil(e, D) {
    const w = Math.min(8, 2.6 + e * 0.95), pts = [];
    const f = (q) => BASE + 0.05 + e * (1 - (1 - Math.min(1, q / w)) ** 2.5) - e * 0.05 * doux(w, D, q);
    let x = 0, y = f(0), l = 0;
    const tout = [{ x, y, l }];
    while (l < D) { const X = x + 0.25, Y = f(X); l += Math.hypot(X - x, Y - y); x = X; y = Y; tout.push({ x, y, l }); }
    for (let i = 0; i <= N; i++) {
      const s = D * (i / N) ** 1.35, j = Math.max(1, tout.findIndex((q) => q.l >= s)), A = tout[j - 1], B = tout[j], k = (s - A.l) / (B.l - A.l);
      const n = [-(B.y - A.y), B.x - A.x], ln = Math.hypot(...n);
      pts.push({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, s, n: [n[0] / ln, n[1] / ln] });
    }
    return { pts, hauteur: f };
  }
  const ombrePli = (s, e) => { const o = 0.42 + 0.58 * doux(0, 3 + e * 0.55, s); return [o, o * (0.985 + 0.015 * o), o * (0.96 + 0.04 * o)]; };

  /** Les surfaces d'une moitié de volume. sg : 1 à droite, -1 à gauche. Même nombre de points quelle que soit l'épaisseur. */
  function moitie(P, e, sg, D, z0) {
    const { pts } = P, t = new Forme(), tr = new Forme();
    for (let i = 0; i < N; i++) {
      const A = pts[i], B = pts[i + 1], uu = (q) => (sg > 0 ? q.s / D : 1 - q.s / D);
      const S = (q, z, vv) => ({ p: [sg * q.x, q.y, z], n: [sg * q.n[0], q.n[1], 0], uv: [uu(q), vv], c: ombrePli(q.s, e) });
      t.face(sg > 0 ? [S(A, z0, 0), S(B, z0, 0), S(B, -z0, 1), S(A, -z0, 1)] : [S(A, z0, 0), S(A, -z0, 1), S(B, -z0, 1), S(B, z0, 0)]);
      // tête et queue : les tranches des feuilles suivent la courbe
      for (const [z, nz] of [[z0, 1], [-z0, -1]]) {
        const Q = (q, bas) => ({ p: [sg * (bas ? q.s * 0.996 : q.x), bas ? BASE : q.y, z], n: [0, 0, nz], uv: [q.s, bas ? 0 : e], c: ombrePli(q.s, e) }), f = [Q(A, true), Q(B, true), Q(B, false), Q(A, false)];
        tr.face(sg * nz > 0 ? f : f.reverse(), CREME);
      }
    }
    const q = pts[N], G = (bas, z) => ({ p: [sg * (bas ? D : q.x), bas ? BASE : q.y, z], n: [sg * 0.95, 0.3, 0], uv: [z, bas ? 0 : e] }), f = [G(true, z0), G(true, -z0), G(false, -z0), G(false, z0)];
    tr.face(sg > 0 ? f : f.reverse(), CREME);
    return { page: t.finir(), tranche: tr.finir() };
  }
  /** Un plat de reliure, bords compris. */
  function pave(X0, X1, Y0, Y1, Z0, Z1, genre, teinte) {
    const t = new Forme(), p = (x, y, z, n, uu, vv) => ({ p: [x, y, z], n, uv: [uu, vv] });
    t.face([p(X0, Y1, Z1, [0, 1, 0], X0, Z1), p(X1, Y1, Z1, [0, 1, 0], X1, Z1), p(X1, Y1, Z0, [0, 1, 0], X1, Z0), p(X0, Y1, Z0, [0, 1, 0], X0, Z0)], teinte, 0.1);
    t.face([p(X0, Y0, Z0, [0, -1, 0], X0, Z0), p(X1, Y0, Z0, [0, -1, 0], X1, Z0), p(X1, Y0, Z1, [0, -1, 0], X1, Z1), p(X0, Y0, Z1, [0, -1, 0], X0, Z1)], teinte, 0.1);
    t.face([p(X0, Y0, Z1, [0, 0, 1], X0, Y0), p(X1, Y0, Z1, [0, 0, 1], X1, Y0), p(X1, Y1, Z1, [0, 0, 1], X1, Y1), p(X0, Y1, Z1, [0, 0, 1], X0, Y1)], teinte, 0.8);
    t.face([p(X1, Y0, Z0, [0, 0, -1], X1, Y0), p(X0, Y0, Z0, [0, 0, -1], X0, Y0), p(X0, Y1, Z0, [0, 0, -1], X0, Y1), p(X1, Y1, Z0, [0, 0, -1], X1, Y1)], teinte, 0.8);
    t.face([p(X1, Y0, Z1, [1, 0, 0], Z1, Y0), p(X1, Y0, Z0, [1, 0, 0], Z0, Y0), p(X1, Y1, Z0, [1, 0, 0], Z0, Y1), p(X1, Y1, Z1, [1, 0, 0], Z1, Y1)], teinte, 0.8);
    t.face([p(X0, Y0, Z0, [-1, 0, 0], Z0, Y0), p(X0, Y0, Z1, [-1, 0, 0], Z1, Y0), p(X0, Y1, Z1, [-1, 0, 0], Z1, Y1), p(X0, Y1, Z0, [-1, 0, 0], Z0, Y1)], teinte, 0.8);
    return new T.Mesh(t.finir(), M[genre]);
  }

  /** o : laquelle des ouvertures de la coupure, quand elle prend plusieurs pages. */
  function volumeOuvert(v, c, o_ = 0) {
    const o = objetDe(v); v.T = o.T;
    const { H } = v, D = v.D - 0.5, Hp = H - 0.7, z0 = Hp / 2, W = D + 0.9, genre = o.genre, teinte = genre === 'marbre' ? BLANC : o.teinte, dosM = genre === 'toile' ? 'toile' : 'cuir';
    const u = Math.min(0.985, Math.max(0.015, c.u)), E = { g: Math.max(0.35, (v.T - 0.7) * u), d: Math.max(0.35, (v.T - 0.7) * (1 - u)) };
    let recaler = () => {}; // une image arrivée d'une autre forme que prévu : ce qui se touche sur la page a changé de place
    const textes = pagesDuVolume(c, o_, D, Hp, 40 * finesse, demander, () => recaler()), vus = textes.morceaux(), P = { d: profil(E.d, D), g: profil(E.g, D) }, F = {};
    const gauche = new T.Group();
    pris.add(gauche, pave(0, W, 0, PLAT, -H / 2, H / 2, genre, teinte));
    gauche.add(pave(-W, 0, 0, PLAT, -H / 2, H / 2, genre, teinte));
    for (const cote of ['g', 'd']) {
      const g = moitie(P[cote], E[cote], cote === 'd' ? 1 : -1, D, z0);
      F[cote] = { page: new T.Mesh(g.page, jetable(imprime(cote === 'd' ? textes.droite : textes.gauche, D, Hp))), tranche: new T.Mesh(g.tranche, M.tranche) };
      (cote === 'g' ? gauche : pris).add(F[cote].page, F[cote].tranche);
    }
    ombre(0, 0, 2 * W, H, 0.5, 0.6);
    for (const cote of ['d', 'g']) { const e = E[cote] + 0.5, sg = cote === 'd' ? 1 : -1; ombre(sg * W / 2, 0, W, H, 0.6 + e * 0.42, 0.5, sg * 0.3, e * 0.3); }
    ombre(0, 0, 2 * W + 4, H + 4, 6, 0.22, 0, 1.5);

    // les signets : ceux d'avant à gauche, ceux d'après à droite, ceux de ces deux pages sur leur page
    const tete1 = (q, k) => (k.nk > 1 ? 4 : q.long), feuille = ouvertures(c)[o_].n >> 1;
    /** Avant ces pages (-1), après (1), ou dessus (0). */
    const ordre = (k) => (k.date.t !== c.date.t ? Math.sign(k.date.t - c.date.t) : k === c || vus.some((q) => q.c === k) ? 0 : (pageDe(k, 1) && Math.sign((pageDe(k, 1) >> 1) - feuille)) || Math.sign(k.rang - c.rang));
    const place = (k) => {
      const q = placeSignet(k, v), ou = ordre(k), apres = ou > 0, avant = ou < 0;
      if (!ou) {
        // les coupures du même jour, en éventail : on voit combien elles sont
        const ici = k === c ? textes.cote : vus.find((q) => q.c === k).cote, sc = ici === 'g' ? -1 : 1;
        const [r1, r2, r3] = [4.7, 7.9, 9.3].map((x) => alea(Number(k.id) * x) - 0.5), X = Math.min(D - 1.5 - (k.nk - 1) * 1.5, Math.max(1.5, q.X - ((k.nk - 1) / 2) * 1.5)) + k.k * 1.5 + (k.nk > 1 ? r1 * 0.3 : 0); // glissés à la main : ni le même écart, ni la même longueur
        const tire = k === c ? 0.9 : 0; // celui de la coupure ouverte est tiré un peu plus loin, par-dessus ses voisins
        return { dessus: k === c, pris: 2.2 + tire, x: sc * X, y: P[ici].hauteur(X) + 0.09, z: z0 - 1.9 - tire, long: tete1(q, k) + 2.1 + 2 * tire + (k.nk > 1 ? r3 * 1.1 : 0), eventail: q.e * 0.04 + (k.nk > 1 ? r2 * 0.09 : 0), sol: (x, z) => (z < z0 ? P[ici].hauteur(Math.max(0, sc * x)) : z < H / 2 ? PLAT : 0) };
      }
      const f = Math.max(0, apres ? (k.u - c.u) / Math.max(1e-6, 1 - c.u) : (c.u - k.u) / Math.max(1e-6, c.u)), cote = apres ? 'd' : 'g';
      return { x: (apres ? 1 : -1) * q.X, y: BASE + Math.max(0.05, (P[cote].hauteur(etaler(v)[k.memeJour[0].rang].X) - BASE) * (1 - f)) - 0.03 + (apres ? k.nk - 1 - k.k : k.k) * 0.02, z: z0 - 0.9, long: q.long + 1.2, eventail: (apres ? 1 : -1) * k.k * 0.03, verso: avant, sol: (x, z) => (z < H / 2 ? PLAT : 0) };
    };
    const si = signets(v.coupures, place);
    si.eclairer(c.rang, 1);
    const fiche = sansImage(c) ? poserFiche(c, placeFiche(c, D, Hp), textes.cote, textes.cote === 'g' ? -D : 0, -z0, (x) => P[textes.cote].hauteur(Math.abs(x))) : null;

    // la moitié gauche tourne d'un bloc autour du dos : 0, volume fermé ; 1, volume ouvert à plat
    let orne = null, dos = null;
    function ouverture(t) {
      if (t >= 1) {
        for (const x of [orne, dos]) if (x) { x.traverse((y) => { if (y.isMesh) jeter(y); }); x.removeFromParent(); }
        orne = dos = null;
        gauche.position.set(0, 0, 0); gauche.rotation.z = 0; pris.position.x = 0;
        si.places.forEach((p, i) => si.placer(i, p));
        for (const x of ombres) x.material.uniforms.uForce.value = x.userData.force;
        fiche?.arriver(1);
        return;
      }
      fiche?.arriver(part(t, 0.7, 1)); // la fiche se pose quand le volume est à plat
      if (!orne) {
        orne = new T.Group(); orne.add(etiquettesPlat(v, 0, 0.02)); orne.rotation.z = Math.PI; gauche.add(orne);
        dos = new T.Mesh(new T.BufferGeometry(), M[dosM]); pris.add(dos);
      }
      const a = -Math.PI * (1 - t), axe = v.T / 2, C = Math.cos(a), S = Math.sin(a);
      const tourne = (x, y) => [x * C - (y - axe) * S, axe + x * S + (y - axe) * C];
      const [ox, oy] = tourne(0, 0);
      gauche.rotation.z = a; gauche.position.set(ox, oy, 0);
      pris.position.x = (-v.D / 2) * (1 - t);
      si.places.forEach((p, i) => { if (p.x < 0) { const [x, y] = tourne(p.x, p.y); si.placer(i, { ...p, x, y, roulis: a }); } else si.placer(i, p); });
      // le dos : tendu quand le volume est fermé, replié quand il est ouvert
      const corde = Math.hypot(ox, oy), fl = Math.min(1.3, Math.sqrt(Math.max(0.02, 0.375 * ((v.T + 0.45) ** 2 - corde ** 2)))), nx = -oy / Math.max(0.01, corde), ny = ox / Math.max(0.01, corde), d = new Forme(), K = 8;
      const B = (k, z) => { const q = k / K, b = 4 * q * (1 - q) * fl, pente = (4 - 8 * q) * fl / Math.max(0.5, corde); return { p: [ox * q + nx * b, Math.max(0.05, oy * q + ny * b), z], n: [nx, ny + pente * 0.5, 0], uv: [q * v.T, z] }; };
      for (let k = 0; k < K; k++) d.face([B(k, H / 2), B(k + 1, H / 2), B(k + 1, -H / 2), B(k, -H / 2)], o.teinte, 0.4);
      dos.geometry.dispose(); dos.geometry = d.finir(); dos.material.side = T.DoubleSide;
      ombres.forEach((x, i) => { x.material.uniforms.uForce.value = x.userData.force * (i === 1 ? 1 : t); });
    }
    // ce que l'on voit de la collection sur ces deux pages, et où : x depuis la pliure, z depuis le milieu
    const morceaux = [], situer = (L) => { morceaux.length = 0; for (const q of L) { const x = (q.cote === 'g' ? -D : 0) + q.x + q.l / 2; morceaux.push({ ...q, centre: [x, P[q.cote].hauteur(Math.abs(x)) + 0.1, q.y + q.h / 2 - z0], demi: [q.l / 2 + 0.3, 0.6, q.h / 2 + 0.3] }); } if (fiche) morceaux.push(fiche.morceau); };
    situer(vus); recaler = () => { situer(textes.morceaux()); deplace(); };
    return {
      v, c, o: o_, D, Hp, z0, E, P, F, textes, morceaux, fiche, signets: si, ouverture, lieu: () => { const q = morceaux.find((m) => m.c === c); return { x: q.centre[0], y: q.centre[1], z: q.y - z0, l: q.l }; },
      pages: { g: { centre: [-D / 2, E.g + BASE, 0], demi: [D / 2, 0.4, z0] }, d: { centre: [D / 2, E.d + BASE, 0], demi: [D / 2, 0.4, z0] } },
    };
  }

  // ---------------------------------------------------------------- d'un signet à l'autre : on tourne les pages
  let neutre = null, neutreUne = null; // la face des feuilles que l'on passe sans les lire, et la première page des numéros que l'on passe
  function feuilleter(A, c, o_ = 0) {
    const feuille = (x, o) => { const { n } = ouvertures(x)[o]; return n ? n >> 1 : null; }, f0 = feuille(A.c, A.o), f1 = feuille(c, o_), jour = c.d === A.c.d && f0 !== null && f1 !== null; // le même journal : on compte ses feuilles
    const avance = jour && f1 !== f0 ? f1 > f0 : c === A.c ? o_ > A.o : c.rang > A.c.rang, { v, D, Hp, z0 } = A, passe = Math.abs(c.u - A.c.u);
    const vieux = A.textes, places0 = A.signets.places, geo0 = {};
    for (const k of ['g', 'd']) {
      geo0[k] = {};
      for (const q of ['page', 'tranche']) geo0[k][q] = { p: A.F[k][q].geometry.attributes.position.array.slice(), n: A.F[k][q].geometry.attributes.normal.array.slice() };
      A.F[k].page.material.uniforms.uCarte.value = null; // on garde l'image : la feuille qui tourne la porte encore
    }
    vider();
    const B = volumeOuvert(v, c, o_), geo1 = {};
    for (const k of ['g', 'd']) { geo1[k] = {}; for (const q of ['page', 'tranche']) geo1[k][q] = { p: B.F[k][q].geometry.attributes.position.array.slice(), n: B.F[k][q].geometry.attributes.normal.array.slice() }; }
    const [depart, arrivee] = avance ? ['d', 'g'] : ['g', 'd'], sg = avance ? 1 : -1;
    const image = (T_, k) => (k === 'd' ? T_.droite : T_.gauche);
    // le côté d'arrivée montre l'ancienne page jusqu'à ce que la feuille s'y pose
    const recoit = B.F[arrivee].page.material.uniforms.uCarte, finale = recoit.value;
    const nb = jour ? Math.min(4, Math.abs(f1 - f0)) : 1 + Math.min(4, Math.round(passe * 9)); // 0 : les deux coupures sont sur les mêmes pages, rien ne tourne
    if (nb) recoit.value = image(vieux, arrivee);
    neutre ||= pagePassee(D, z0 * 2, 14, 7);
    const enTete = logoDe(v.titre.journal, v.an), logo = vraie(enTete, null, { reste: true });
    if (logo && neutreUne?.f !== enTete) { neutreUne?.t.dispose(); neutreUne = { f: enTete, t: pagePassee(D, z0 * 2, 18, 11, v.titre, v.an) }; } // on ne feuillette qu'un titre à la fois
    const premiere = logo ? neutreUne.t : neutre;
    /** Ce que montre une feuille que l'on passe : à droite, une fois sur deux, la première page d'un numéro. */
    const passee = (j, cote) => (cote === 'd' && j % 2 ? premiere : neutre);

    const pente = (pts, i) => { const a = pts[Math.min(i, N - 1)], b = pts[Math.min(i, N - 1) + 1]; return Math.atan2(b.y - a.y, b.x - a.x); };
    const P0 = A.P[depart].pts, P1 = B.P[arrivee].pts;
    /** Forme d'une feuille à l'instant t : le bord mène, la pliure suit ; sa longueur ne change pas. */
    function forme(t) {
      const pts = [], y0 = P0[0].y + (P1[0].y - P0[0].y) * t + 0.03;
      let x = 0, y = y0;
      for (let i = 0; i <= N; i++) {
        const f = doux(0, 1, part(t * 1.42 - 0.42 * (1 - i / N), 0, 1)), a = pente(P0, i) * (1 - f) + (Math.PI - pente(P1, i)) * f;
        pts.push({ x: sg * x, y, s: P0[i].s, a, n: [-sg * Math.sin(a), Math.cos(a)] });
        if (i < N) { const l = P0[i + 1].s - P0[i].s; x += Math.cos(a) * l; y = Math.max(BASE, y + Math.sin(a) * l); }
      }
      return pts;
    }
    const feuilles = Array.from({ length: nb }, (_, j) => {
      const faces = [1, -1].map((k) => {
        const g = new T.BufferGeometry(), n = (N + 1) * 2, uv = new Float32Array(n * 2), I = [];
        for (let i = 0; i <= N; i++) for (const q of [0, 1]) {
          const r = P0[i].s / D, cote = k > 0 ? depart : arrivee;
          uv[(i * 2 + q) * 2] = cote === 'd' ? r : 1 - r; uv[(i * 2 + q) * 2 + 1] = q;
          if (i < N && !q) { const a = i * 2, endroit = sg * k > 0; I.push(...(endroit ? [a, a + 2, a + 3, a, a + 3, a + 1] : [a, a + 3, a + 2, a, a + 1, a + 3])); }
        }
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(I); teindre(g);
        const m = new T.Mesh(g, imprime(k > 0 ? (j === 0 ? image(vieux, depart) : passee(j, depart)) : (j === nb - 1 ? finale : passee(j, arrivee)), D, Hp)); m.frustumCulled = false;
        pris.add(m);
        return { g, k, m };
      });
      return { faces, r: j / Math.max(1, nb - 1) };
    });
    function plier({ faces }, t, j) {
      const pts = forme(t);
      for (const { g, k } of faces) {
        const p = g.attributes.position, n = g.attributes.normal;
        pts.forEach((q, i) => { for (const z of [0, 1]) { p.setXYZ(i * 2 + z, q.x + q.n[0] * 0.012 * k, q.y + q.n[1] * 0.012 * k + (nb - j) * 0.012 * (1 - t) + j * 0.012 * t, z ? -z0 : z0); n.setXYZ(i * 2 + z, q.n[0] * k, q.n[1] * k, 0); } });
        p.needsUpdate = n.needsUpdate = true;
      }
    }
    const ecartF = nb > 1 ? 0.34 : 0; // part du temps où les feuilles se suivent
    function animer(t) {
      B.fiche?.arriver(part(t, 0.7, 1));
      for (const k of ['g', 'd']) for (const q of ['page', 'tranche']) {
        const a = B.F[k][q].geometry.attributes, X = geo0[k][q], Y = geo1[k][q];
        for (const [at, z] of [[a.position, 'p'], [a.normal, 'n']]) { for (let i = 0; i < at.array.length; i++) at.array[i] = X[z][i] + (Y[z][i] - X[z][i]) * t; at.needsUpdate = true; }
      }
      feuilles.forEach((f, j) => plier(f, part(t, f.r * ecartF, f.r * ecartF + 1 - ecartF), j));
      const lo = Math.min(A.c.rang, c.rang), hi = Math.max(A.c.rang, c.rang);
      B.signets.places.forEach((b, i) => {
        const a = places0[i];
        // il reste de son côté ; ou la main l'enlève pour le remettre de l'autre, à rebours de la feuille
        if (a.x * b.x > 0 || (b.x < 0) !== avance) { B.signets.placer(i, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + (a.x * b.x > 0 ? 0 : 3.2 * Math.sin(Math.PI * t)), z: a.z + (b.z - a.z) * t, long: a.long + (b.long - a.long) * t, eventail: a.eventail + (b.eventail - a.eventail) * t, pris: tenu(a, b, t), sol: t < 0.5 ? a.sol : b.sol }); return; }
        // un signet qui change de côté suit la feuille où il est glissé
        const r = (avance ? i - lo : hi - i) / Math.max(1, hi - lo), f = part(t, r * ecartF, r * ecartF + 1 - ecartF), pts = forme(f), s = Math.abs(b.x);
        const j = Math.max(1, pts.findIndex((q) => q.s >= s)), U = pts[j - 1], Vv = pts[j], k = (s - U.s) / Math.max(1e-6, Vv.s - U.s), an = sg * U.a;
        B.signets.placer(i, { x: U.x + (Vv.x - U.x) * k, y: U.y + (Vv.y - U.y) * k + 0.05, z: a.z + (b.z - a.z) * f, long: a.long + (b.long - a.long) * f, eventail: a.eventail + (b.eventail - a.eventail) * f, pris: tenu(a, b, f), roulis: Math.abs(U.a) > Math.PI / 2 ? an - sg * Math.PI : an });
      });
    }
    function finir() {
      for (const { faces } of feuilles) for (const { m, g } of faces) { m.removeFromParent(); g.dispose(); m.material.dispose(); }
      recoit.value = finale; B.fiche?.arriver(1);
      vieux.gauche.dispose(); vieux.droite.dispose();
      B.signets.places.forEach((p, i) => B.signets.placer(i, p));
      for (const k of ['g', 'd']) for (const q of ['page', 'tranche']) { const a = B.F[k][q].geometry.attributes; a.position.array.set(geo1[k][q].p); a.normal.array.set(geo1[k][q].n); a.position.needsUpdate = a.normal.needsUpdate = true; }
    }
    return { ...B, animer, finir, ms: nb ? 620 + nb * 70 : 380, feuilles: nb };
  }

  // ---------------------------------------------------------------- un numéro en vrac, plié à la page de sa coupure ; il ne s'ouvre que si elle a une suite
  /** Ce qu'il faut voir : la page, ou les deux s'il est ouvert, et le signet. */
  const pointsJournal = (ouvert, cote = '') => { const X = ouvert ? JOURNAL.l + 0.6 : JOURNAL.l / 2 + 0.5, Z = JOURNAL.h / 2, a = ouvert && cote === 'd' ? -1.6 : -X, b = ouvert && cote === 'g' ? 1.6 : X; return [[a, 1, -Z], [b, 1, -Z], [a, 0, Z + 3.4], [b, 0, Z + 3.4]]; };
  /** depuis : sa place sur la table, s'il y était déjà { x, y, z, r }. */
  function journal(e, c, depuis = null) {
    vider();
    const { l, h } = JOURNAL, r = tirage(Number(e.coupures[0].id)), k = [r(), r(), r(), r(), r(), r()], A = 18, B = 26;
    // un journal plié en deux puis rangé : la pliure fait ressort, le second pli traverse les pages, les coins se relèvent
    const haut = (s, z, sg) => 0.22 + 1.15 * (1 - Math.exp(-s / 1.7)) * Math.exp(-s / (9 + 5 * k[0])) + 0.62 * Math.exp(-Math.abs(z - 0.6) / 2.4) * (0.35 + 0.65 * s / l) * (sg > 0 ? 1 : 0.7)
      + 2.4 * Math.max(0, (s / l - 0.7) / 0.3) ** 2 * Math.max(0, (Math.abs(z) / (h / 2) - 0.62) / 0.38) ** 2 * (z * (k[1] - 0.5) * sg > 0 ? 1 : 0.25) + 0.16 * Math.sin(s * 0.21 + k[2] * 6) * Math.sin(z * 0.17 + k[3] * 6) + 0.1;
    const nappe = (sg, dessous) => {
      const P = [], N_ = [], U = [], I = [], C = [], d = 0.05, y = (s, z) => haut(Math.max(0, s), z, sg) - (dessous ? 0.03 : 0);
      for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
        const s = l * (i / A) ** 1.25, z = (j / B - 0.5) * h, a = (y(s + d, z) - y(s - d, z)) / (2 * d) * sg, b = (y(s, z + d) - y(s, z - d)) / (2 * d), q = (dessous ? -1 : 1) / Math.hypot(a, 1, b), ou = s / l, o = 0.62 + 0.38 * doux(0, 2.6, s);
        P.push(sg * s, y(s, z), z); N_.push(-a * q, q, -b * q); U.push((sg > 0) !== dessous ? ou : 1 - ou, 1 - j / B); C.push(...[o, o, o].map((x) => Math.sqrt(x / 4.2)), 0);
      }
      const w = B + 1;
      for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * w + j, f = [a, a + 1, a + w + 1, a, a + w + 1, a + w]; I.push(...((sg > 0) !== dessous ? f : f.reverse())); }
      const g = new T.BufferGeometry(), F = (x, n) => new T.BufferAttribute(new Float32Array(x), n);
      g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N_, 3)); g.setAttribute('uv', F(U, 2)); g.setAttribute('teinte', F(C, 4)); g.setIndex(I);
      return g;
    };
    // la page pliée, la même que dans la salle, en plus fin : on y lit la coupure
    const fin = 36 * finesse, [cu, xu] = toile(Math.round(l * fin), Math.round(h * fin)), carte = texture(cu), sans = sansImage(c), P = sans ? placeFiche(c, l, h) : placeCoupure(c);
    let jetee = false; carte.addEventListener('dispose', () => { jetee = true; });
    const vue = sans ? emblemeDe(c.j)?.f : morceau(c, 1), imprimer = () => {
      if (jetee) return;
      const i = vraie(vue, imprimer, sans ? { reste: true } : { fine: true });
      if (sans) teteDeJournal(xu, cu.width, cu.height, e.titre.nom, i, tirage((e.maquette ?? Number(c.id)) * 7 + 3)); // la page que l'on voyait dans la salle ; la fiche se pose dessus
      else { if (i && mesurer(c, 1, i.width, i.height)) { Object.assign(P, placeCoupure(c)); deplace(); } pageEnVrac(xu, cu.width, cu.height, c, i, null, vue); }
      carte.needsUpdate = true; demander();
    };
    imprimer();
    const textes = ouvertures(c).length > 1 ? doublePage(c, l, h, 34 * finesse, e.titre.nom, demander) : null, sc = textes?.cote === 'g' ? -1 : 1;
    /** Fermée, la moitié gauche repose sur la droite : elle en prend la forme, à l'envers, l'épaisseur des feuilles en plus. */
    const ferme = (s, z) => -(haut(Math.max(0, s), z, 1) + 0.2 * (1 - Math.exp(-Math.max(0, s) / 0.8)));
    const plis = (g, dessous) => {
      const p = g.attributes.position, m = g.attributes.normal, d = 0.05, q = dessous ? -1 : 1, D_ = [];
      for (let i = 0; i < p.count; i++) { const s = -p.getX(i), z = p.getZ(i), de = (f) => [f(s, z) - (dessous ? 0.03 : 0), -(f(s + d, z) - f(Math.max(0, s - d), z)) / (s < d ? s + d : 2 * d), (f(s, z + d) - f(s, z - d)) / (2 * d)]; D_.push([...de((a, b) => haut(Math.max(0, a), b, -1)), ...de(ferme)]); }
      return (w) => { D_.forEach((v, i) => { const [y, a, b] = [0, 1, 2].map((k) => v[k] + (v[k + 3] - v[k]) * w), n = q / Math.hypot(a, 1, b); p.setY(i, y); m.setXYZ(i, -a * n, n, -b * n); }); p.needsUpdate = m.needsUpdate = true; };
    };
    const gauche = new T.Group(), droite = new T.Mesh(nappe(1, false), textes ? jetable(imprime(textes.droite, l, h)) : M.papier), une = new T.Mesh(nappe(-1, true), jetable(imprime(carte, l, h)));
    gauche.add(une); pris.add(gauche, droite); une.frustumCulled = false;
    const feuilles = [plis(une.geometry, true)]; let pli = 0;
    if (textes) { const pageG = new T.Mesh(nappe(-1, false), jetable(imprime(textes.gauche, l, h))); pageG.frustumCulled = false; gauche.add(pageG); feuilles.push(plis(pageG.geometry, false)); }
    ombre(0, 0, 2 * l, h, 0.5, 0.5); ombre(0, 0, 2 * l, h, 1.8, 0.34, 0, 0.6); ombre(l / 2, 0, l, h, 1.2, 0.4, 0, 0.4);
    const fiche = sans ? poserFiche(c, P, 'd', 0, -h / 2, (x, z) => -ferme(x, z)) : null;
    // un signet par coupure, au bas de la page où elle finit
    const S_ = textes?.place, auMilieu = () => { const x = S_ ? (S_.x0 + S_.x1) / 2 : P.x + P.l / 2; return sc > 0 ? x : l - x; }, milieu = auMilieu(); // depuis la pliure
    const place = (q) => { const e = q.k - (q.nk - 1) / 2, x = Math.min(l - 1.4, milieu + e * 1.8 * sc); return { x: sc * x, y: haut(x, h / 2 - 1.9, sc) + 0.09, z: h / 2 - 1.9, long: 5.6 + alea(Number(q.id)) * 0.8, eventail: e * 0.06, sol: (X, z) => (z < h / 2 ? haut(Math.abs(X), z, X < 0 ? -1 : 1) : 0) }; };
    const si = signets(e.coupures, place);
    si.eclairer(c.rang, 1);
    let ouvert = 0, cote = 0; // de 0, plié, à 1, ouvert ; de 0, devant soi, à 1, mis de côté
    const ou = () => ({ x: COTE.journal.x * cote, y: 0, z: 0, r: COTE.journal.r * cote });
    /** Il tourne autour de son milieu, et non de sa pliure. */
    const centrer = (x, z, tour) => { const m = (l / 2) * (1 - ouvert); pris.position.x = x - m * Math.cos(tour); pris.position.z = z + m * Math.sin(tour); pris.rotation.y = tour; };
    const elever = (y) => { pris.position.y = y; for (const x of ombres) x.position.y = (x.userData.y ?? 0.05) - y; };
    function ouvrir(o) {
      ouvert = o;
      const a = Math.PI * (1 - o), w = Math.sin(a / 2) ** 2;
      if (w !== pli) { pli = w; for (const f of feuilles) f(w); }
      const { x: ici, r: tour } = ou(); centrer(ici, 0, tour);
      gauche.rotation.z = -a; gauche.position.y = 0.4 * Math.sin(a);
      if (sc < 0) si.places.forEach((p, i) => { // un signet de la page de gauche tourne avec elle
        const C = Math.cos(-a), D = Math.sin(-a), y = p.y + (ferme(-p.x, p.z) + 0.09 - p.y) * w;
        si.placer(i, o < 1 ? { ...p, x: p.x * C - y * D, y: p.x * D + y * C + gauche.position.y, roulis: -a } : p);
      });
      const f = [o, o, 1];
      ombres.forEach((x, i) => { x.material.uniforms.uForce.value = x.userData.force * (f[i] ?? 1); });
    }
    /** Il arrive plié : de la salle, on le pose ; de la table, on le rapproche. */
    function animer(t) {
      ouvrir(ouvert); fiche?.arriver(depuis ? 1 : part(t, 0.55, 1));
      const d = depuis ? doux(0, 1, t) : 1 - (1 - t) ** 3, k = 1 - d, V = ou(), D = depuis || { ...V, y: 11, z: 6 };
      centrer(V.x + (D.x - V.x) * k, D.z * k, V.r + (D.r - V.r) * k);
      elever(D.y * k + (depuis ? 2.6 * Math.sin(Math.PI * d) : 0));
      if (!depuis) for (const x of ombres) x.material.uniforms.uForce.value *= d;
    }
    /** Mis de côté, il se décale un peu ; repris, il revient devant soi. haut : de combien on le soulève en chemin. */
    function ecarter(k, haut = 0) { cote = k; ouvrir(ouvert); elever(haut); }
    /** La coupure que l'on regarde, depuis le milieu de la table : la page pliée, ou sa suite. */
    const lieu = (o) => { const { x } = ou(); return o ? { x: x + sc * auMilieu(), z: S_.y0 - h / 2, l: S_.x1 - S_.x0 } : { x: x + P.x + P.l / 2 - l / 2, z: P.y - h / 2, l: P.l }; };
    return {
      e, c, signets: si, animer, ouvrir, ecarter, ou, lieu, finir: () => animer(1), ms: 560,
      passer(o) { if (textes && o) textes.montrer(o + 1); }, // un troisième morceau prend, sur la double page, la place du deuxième
      page: (o) => ({ centre: [ou().x, 0.8, 0], demi: [o ? l : l / 2, 0.8, h / 2] }),
    };
  }

  // ---------------------------------------------------------------- un numéro complet, fermé, sous sa vraie une
  // Chacun est posé sur un carton bleu : la collection le garde en entier. Ceux d'avant font une pile à gauche, ceux d'après
  // une pile à droite ; passer au voisin, c'est prendre le dessus d'une pile.
  const SOL = 0.03, GLACE = { ...FEUILLE, rug: 0.3, pente: 0.25 }; // le jour sous un numéro posé, et le papier d'un magazine
  /** Le signet bleu sort de la tête du numéro, vers le coin, à la même place que dans la salle. tour : la place du numéro sur la table. */
  const signetDe = (n, y, sous, { x = 0, z = 0, r = 0 } = {}) => {
    const q = (k) => alea(Number(n.id) * k), [X, , Z] = tourne(r, x, z)([((J.objets[n.dessin]?.us ?? 0.66 + 0.24 * q(5.3)) - 0.5) * n.titre.l, 0, 1.2 - hauteur(n) / 2]);
    return { x: X, y: y + SOL + epais(n) * (0.35 + 0.4 * q(9.1)), z: Z, long: 4.2 + 0.9 * q(6.7), eventail: Math.PI + r + (q(7.3) - 0.5) * 0.34, sol: () => sous };
  };
  const feuillet = (n) => ({ id: n.id, date: {}, k: 0, n }); // rien n'est écrit sur ces signets : la date est imprimée sur la une
  const JEU = 2.9; // entre le numéro du milieu et les piles
  const RESTE = 18; // sept cents numéros ne tiennent pas en pile sur une table : on n'y voit que les plus proches, de part et d'autre
  /** Personne n'aligne une pile à la règle : chaque numéro y a son écart. */
  const ecartDe = (n) => { const q = (k) => alea(Number(n.id) * k) - 0.5; return { x: q(3.1) * 1.3, z: q(4.7) * 1.3, r: q(2.3) * 0.06 }; };
  const glace = (n) => !!n.titre.glace, epais = (n) => (n.feuille ? 0.02 : glace(n) ? (n.p || 32) * 0.0094 : 0.3), pile = (n) => epais(n) + SOL;
  const pointsNumero = (n) => { const X = n.titre.l / 2 + 1, Z = hauteur(n) / 2 + 1; return [[-X, 0, -Z - 1.4], [X, 0, -Z - 1.4], [-X, 0, Z], [X, 0, Z]]; };

  /** Une une en petit, découpée dans la planche que la salle a déjà : elle attend l'image nette. Un numéro que le pupitre ne montre pas attend sous une feuille composée ; celui dont la couverture n'est pas publique la garde. */
  function petite(n, redire) {
    if (sansImage(n) || !(n.u >= 0)) {
      const k = sansImage(n) ? 40 * finesse : 16, [c, x] = toile(Math.round(n.titre.l * k), Math.round(hauteur(n) * k)), peindre = () => numeroCompose(x, c.width, c.height, n, vraie(emblemeDe(n.titre.nom)?.f, () => { peindre(); redire(); }, { reste: true }));
      peindre(); return [c, x];
    }
    const { colonnes, rangs, l, h } = LIEU.planche, [c, x] = toile(l, h);
    x.scale(1, -1); x.drawImage(img.unes.image, (n.u % colonnes) * l, (rangs - 1 - Math.floor(n.u / colonnes)) * h, l, h, 0, -h, l, h); // la planche a été retournée au décodage
    x.setTransform(1, 0, 0, 1, 0, 0);
    return [c, x];
  }
  const nettes = new Map(); // les unes en grand déjà demandées ; la dernière regardée est à la fin
  /** fine : c'est celle que l'on regarde, il la faut aussi dans le détail. */
  function nette(n, fine = false) {
    const f = uneDe(n), t = nettes.get(n.f) || attendreImage({ repete: false }), poser = (i) => { if (nettes.get(n.f) !== t) { i.close(); return; } const avant = t.image; t.image = surFeuille(i, n.titre.l, hauteur(n)); t.needsUpdate = true; avant?.close?.(); demander(); };
    t.userData.recue ||= lireImage(f, { retourne: true }).then(poser);
    nettes.delete(n.f); nettes.set(n.f, t);
    if (fine && !t.userData.fine && aPlusFin(f)) { t.userData.fine = true; t.userData.recue.then(() => lireImage(f, { fine: true, retourne: true })).then(poser).catch(() => { t.userData.fine = false; }); }
    t.userData.recue.catch(() => { nettes.delete(n.f); }); // une panne de réseau n'empêche pas d'essayer à nouveau
    if (nettes.size > 6) { const [f, x] = nettes.entries().next().value; nettes.delete(f); x.dispose(); x.image?.close?.(); }
    return t;
  }

  /** Un document fermé, et son signet bleu : { n, g, leve, placer }. Un journal garde le pli du carton où il attendait ; un magazine, celui de son dos ; une feuille volante n'a que ses coins.
   *  n : un numéro, ou ce qui se pose comme lui { id, titre : { l, h }, toile : sa face, déjà dessinée ; signet : d'où sort le sien ; feuille ; raide : une feuille de carton }. dans : ce qui le reçoit. */
  function fascicule(n, dans = pris) {
    const { l } = n.titre, h = hauteur(n), G = glace(n), seule = !!n.feuille, e = epais(n), q = [1, 2, 3, 4, 5].map((k) => alea(Number(n.id) * 1.7 + k * 11.3)), B = 26;
    // un magazine a un dos collé, un pli où il s'ouvre, et du poids ; un journal de huit pages est presque plat, et souple
    const US = G ? [0, 0.006, 0.014, 0.026, 0.034, 0.04, 0.046, 0.054, 0.07, 0.11, 0.17, 0.25, 0.35, 0.46, 0.57, 0.68, 0.78, 0.87, 0.94, 1] : Array.from({ length: 19 }, (_, i) => i / 18), A = US.length - 1;
    const coin = (a, b) => Math.max(0, (a - 0.6) / 0.4) ** 2 * Math.max(0, (b - 0.64) / 0.36) ** 2;
    const haut = (x, z) => {
      const u = x / l + 0.5, v = z / h + 0.5; // depuis le dos, depuis la tête
      if (n.raide) return SOL + e + 0.03 + 0.03 * Math.sin(u * 3 + q[0] * 6) + 0.16 * q[3] * coin(u, v);
      if (seule) return SOL + e + 0.04 + 0.03 * Math.sin(u * 4 + q[0] * 6) * Math.sin(v * 4 + q[1] * 6) + (0.15 + 0.7 * q[2]) * coin(u, v) + 0.6 * q[3] * coin(u, 1 - v) + 0.45 * q[4] * coin(1 - u, v);
      return SOL + e + (G ? 0.17 * Math.sin(Math.PI * u ** 0.8) - 0.3 * Math.exp(-u * 70) - 0.075 * Math.exp(-(((u - 0.04) / 0.009) ** 2)) + (0.16 + 0.4 * q[0]) * u ** 3 + (0.3 + 0.9 * q[1]) * coin(u, v) + 0.7 * q[2] * coin(u, 1 - v)
        : 0.10 + 0.34 * Math.exp(-(((v - 0.5) * h / 1.7) ** 2)) * (0.55 + 0.45 * u) + 0.11 * Math.sin(u * 5 + q[0] * 6) * Math.sin(v * 5 + q[1] * 6) + (0.08 + 0.3 * q[2]) * u ** 3 + (0.6 + 1.3 * q[3]) * coin(u, v) + 1.1 * q[4] * coin(u, 1 - v));
    };
    let carte = null; const [c, x] = n.toile || petite(n, () => { if (carte) { carte.needsUpdate = true; demander(); } }), P = [], N_ = [], U = [], C = [], I = [], d = 0.05, F = (a, k) => new T.BufferAttribute(new Float32Array(a), k), g = new T.BufferGeometry();
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const X = (US[i] - 0.5) * l, Z = (j / B - 0.5) * h, a = (haut(X + d, Z) - haut(X - d, Z)) / (2 * d), b = (haut(X, Z + d) - haut(X, Z - d)) / (2 * d), k = 1 / Math.hypot(a, 1, b), o = Math.sqrt((1 - (G ? 0.16 : 0.10) * Math.exp(-US[i] * l * 1.6)) / 4.2);
      P.push(X, haut(X, Z), Z); N_.push(-a * k, k, -b * k); U.push(US[i], 1 - j / B); C.push(o, o, o, 0);
      if (i < A && j < B) { const m = i * (B + 1) + j; I.push(m, m + 1, m + B + 2, m, m + B + 2, m + B + 1); }
    }
    g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N_, 3)); g.setAttribute('uv', F(U, 2)); g.setAttribute('teinte', F(C, 4)); g.setIndex(I);
    carte = texture(c); const r = new T.Group(), dessus = new T.Mesh(g, jetable(imprime(carte, l, h, {}, G ? GLACE : FEUILLE)));
    r.add(dessus);
    if (!seule) {
      // les trois tranches où l'on voit les feuilles, puis le dos, de la couleur du bord de la une
      const tr = new Forme(), dos = new Forme(), bord = x.getImageData(1, 0, 1, c.height).data, ton = [0, 1, 2].map((k) => { let t = 0; for (let i = k; i < bord.length; i += 4) t += (bord[i] / 255) ** 2.2; return (t / c.height) * 1.5; });
      const mur = (f, a, b, n_, u) => { const p = ([X, Z], y) => ({ p: [X, y, Z], n: n_, uv: [u ? Z : X, y] }); f.face([p(a, SOL), p(b, SOL), p(b, haut(...b)), p(a, haut(...a))], f === dos ? (G ? ton : BLANC) : CREME); };
      for (let j = 0; j < B; j++) { const z0 = (j / B - 0.5) * h, z1 = ((j + 1) / B - 0.5) * h; mur(tr, [l / 2, z1], [l / 2, z0], [0.97, 0.24, 0], true); mur(dos, [-l / 2, z0], [-l / 2, z1], [-0.97, 0.24, 0], true); }
      for (let i = 0; i < A; i++) { const x0 = (US[i] - 0.5) * l, x1 = (US[i + 1] - 0.5) * l; mur(tr, [x0, h / 2], [x1, h / 2], [0, 0.24, 0.97], false); mur(tr, [x1, -h / 2], [x0, -h / 2], [0, 0.24, -0.97], false); }
      r.add(new T.Mesh(tr.finir(), M.tranche), new T.Mesh(dos.finir(), M.papier));
    }
    if (!seule && !G) {
      // la feuille du dedans dépasse un peu, à droite et en bas
      const f = new Forme(), dx = 0.1 + 0.16 * q[1], dz = 0.05 + 0.17 * q[4], y = (x, z) => Math.max(SOL + 0.05, haut(Math.min(x, l / 2), Math.min(z, h / 2)) - 0.07 - 0.25 * q[3] * coin(x / l + 0.5, z / h + 0.5));
      const p = (x, z) => ({ p: [x, y(x, z), z], n: [0, 1, 0], uv: [x, z] }), ligne = (k, a, b, m) => Array.from({ length: m + 1 }, (_, i) => a + ((b - a) * i) / m);
      const zs = ligne(0, -h / 2 + 0.1, h / 2 + dz, 24), xs = ligne(0, -l / 2 + 0.2, l / 2 + dx, 16);
      for (let i = 0; i < 24; i++) f.face([p(l / 2 - 0.3, zs[i + 1]), p(l / 2 + dx, zs[i + 1]), p(l / 2 + dx, zs[i]), p(l / 2 - 0.3, zs[i])], [0.9, 0.89, 0.87]);
      for (let i = 0; i < 16; i++) f.face([p(xs[i], h / 2 + dz), p(xs[i + 1], h / 2 + dz), p(xs[i + 1], h / 2 - 0.3), p(xs[i], h / 2 - 0.3)], [0.9, 0.89, 0.87]);
      r.add(new T.Mesh(f.finir(), M.papier));
    }
    // deux ombres sur la table, redessinées selon la hauteur ; une troisième, au plus près, sur les documents qu'il recouvre
    const om = [[2.6, 0.5], [4, 0.3]].map(([flou, force]) => faireOmbre(0, 0, l, h, flou, force, 0, 0, 0.05, mPlat)), contact = dans === pris && !n.raide ? null : faireOmbre(0, 0, l, h, 0.9, 0.62, 0, 0, 0, mPlat);
    const sortie = n.signet || signetDe, sg = seule ? null : S.faire([feuillet(n)], () => sortie(n, 0, 0));
    if (sg) { jetable(sg.ombre.material); r.add(sg.groupe); }
    r.add(...om, ...(contact ? [contact] : [])); dans.add(r);
    // tasse : à quel point ce qui est posé dessus l'aplatit ; vol : de combien il est en l'air, le temps d'un trajet
    const o = { n, g: r, dessus, x: 0, y: 0, z: 0, leve: 0, tasse: 0, force: 1,
      placer(x_ = o.x, y = o.y, z = o.z, tour = o.tour || 0, force = o.force, tasse = o.tasse, vol = 0) {
        Object.assign(o, { x: x_, y, z, tour, force, tasse });
        const plat = (r.scale.y = 1 - 0.3 * tasse), Y = y + 0.8 * o.leve + vol + 0.07 * (1 - plat); // aplati, il reste au-dessus des ombres de la table
        r.position.set(x_, Y, z); r.rotation.y = tour;
        if (sg) { sg.placer(0, sortie(n, 0, -Y / plat)); sg.ombre.material.uniforms.uForce.value = force; }
        om.forEach((m, i) => { m.position.set(0, (0.05 - Y) / plat, 0.15 + 0.25 * i + Y * 0.3); m.material.uniforms.uFlou.value = Math.min(i ? 4 : 2.6, (i ? 1.5 : 0.4) + Y * 0.42); m.material.uniforms.uForce.value = (force * m.userData.force) / (1 + Y * 0.12); });
        if (contact) { const q = contact.material.uniforms; contact.position.y = 0.015 + (y - Y) / plat; /* toujours sous la feuille, si aplatie soit-elle */ q.uFlou.value = 0.45 + 0.45 * o.leve; q.uForce.value = contact.userData.force * force * Math.min(1, Math.max(0, y - 0.1) / 0.2) * Math.max(0, 1 - vol); }
      },
      /** L'image nette, dès qu'elle est là. fine : jusqu'au détail, pour celui que l'on regarde. */
      nettete(fini = () => {}, fine = true) {
        if (sansImage(n)) { fini(); return; }
        const t = nette(n, fine), mettre = () => { if (r.parent && dessus.material.uniforms.uCarte.value !== t) { dessus.material.uniforms.uCarte.value.dispose(); dessus.material.uniforms.uCarte.value = t; fini(); } };
        if (t.image) mettre(); else t.userData.recue.then(mettre, () => {});
      } };
    return o;
  }
  /** Un tour et un déplacement dans le plan de la table. dir : pour une direction, sans le déplacement. */
  const tourne = (r, dx = 0, dz = 0) => { const c = Math.cos(r), s = Math.sin(r); return ([x, y, z], dir) => [x * c + z * s + (dir ? 0 : dx), y, z * c - x * s + (dir ? 0 : dz)]; };
  /** Le bord d'une vraie couverture, pris sur la planche que la salle a déjà : la même matière pour toutes. */
  const mBord = LIEU.planche && imprime(img.unes, LIEU.planche.colonnes * 21, LIEU.planche.rangs * 29.7, { nom: 'page' });
  /** La pile sous un voisin : chaque numéro y garde son écart, son pli et ses feuilles, et le bord de sa couverture quand la salle l'a. couvre : celui qui est posé sur elle. */
  function dessous(liste, x, couvre) {
    if (!liste.length) return null;
    const { l } = liste[0].titre, h = Math.max(...liste.map(hauteur)), haute = liste.reduce((s, n) => s + pile(n), 0), tranches = new Forme(), papier = new Forme(), couvertures = new Forme(), g = new T.Group(), places = new Map();
    let y = 0;
    liste.forEach((n, rang) => {
      const ec = ecartDe(n), tour = tourne(ec.r, ec.x, ec.z), e = epais(n) + SOL, X = n.titre.l / 2, Z = hauteur(n) / 2, G = glace(n), q = (k) => alea(Number(n.id) * k), r = e / 2;
      places.set(n, signetDe(n, y, 0, ec));
      const fonce = 0.66 + 0.34 * Math.min(1, y / Math.max(3, haute * 0.7)), vieux = Math.min(1, Math.max(0, (2016 - (n.date.a || 2010)) / 26)) * 0.8 + 0.2 * q(1.3), age = [1, 1 - 0.05 * vieux, 1 - 0.16 * vieux]; // au bas de la pile il fait plus sombre ; un vieux papier a jauni
      const s = ([a, b, c], n_, uv, k = 1) => ({ p: tour([a, y + b, c]), n: tour([...n_], true), uv, c: [k * fonce, k * fonce, k * fonce] });
      const vue = LIEU.planche && !sansImage(n) && n.u >= 0, { colonnes: C, rangs: R } = LIEU.planche || {}, c0 = n.u % C, r0 = Math.floor(n.u / C);
      const uv = (a, c) => (vue ? [(c0 + Math.min(0.995, Math.max(0.005, (a + X) / (2 * X)))) / C, 1 - (r0 + Math.min(0.995, Math.max(0.005, (c + Z) / (2 * Z)))) / R] : [a, c]), dessus = vue ? couvertures : papier, teinte = vue ? BLANC : age;
      // le pli, ou le dos collé d'un magazine
      const X0 = G ? -X : -X + r, dos = G ? [[-X, e, -1, 0.1], [-X, 0, -1, 0]] : [90, 130, 180, 230, 270].map((d) => { const a = (d * Math.PI) / 180, c = Math.cos(a), si = Math.sin(a); return [X0 + r * c, r + r * si, c, si]; });
      for (let i = 1; i < dos.length; i++) {
        const [ax, ay, an, am] = dos[i - 1], [bx, by, bn, bm] = dos[i], k = (t) => 0.55 + 0.45 * (t / e);
        dessus.face([s([bx, by, -Z], [bn, bm, 0], uv(-X, -Z), k(by)), s([bx, by, Z], [bn, bm, 0], uv(-X, Z), k(by)), s([ax, ay, Z], [an, am, 0], uv(-X, Z), k(ay)), s([ax, ay, -Z], [an, am, 0], uv(-X, -Z), k(ay))], teinte);
      }
      if (!G) for (const cote of [1, -1]) { const p = [dos[4], dos[0], dos[1], dos[2], dos[3]].map(([a, b]) => s([a, b, Z * cote], [0, 0, cote], [a, b], 0.8)); tranches.face(cote > 0 ? p : p.reverse(), age); }
      // les feuilles : dans un journal plié, celles du dedans dépassent ; un magazine est rogné d'un seul coup
      const m = G ? 1 : 3, sort = G ? [0] : [0.03 + 0.05 * q(3.7), 0.09 + 0.17 * q(5.9), 0], long = G ? [0] : [0, 0.04 + 0.1 * q(7.7), 0];
      for (let i = 0; i < m; i++) {
        const bas = (e * i) / m, haut = (e * (i + 1)) / m, D = X + sort[i], F = Z + long[i], k0 = 0.55 + 0.45 * (bas / e), k1 = 0.55 + 0.45 * (haut / e);
        tranches.face([s([X0, bas, F], [0, 0, 1], [X0, bas], k0), s([D, bas, F], [0, 0, 1], [D, bas], k0), s([D, haut, F], [0, 0, 1], [D, haut], k1), s([X0, haut, F], [0, 0, 1], [X0, haut], k1)], age);
        tranches.face([s([D, bas, -F], [0, 0, -1], [D, bas], k0), s([X0, bas, -F], [0, 0, -1], [X0, bas], k0), s([X0, haut, -F], [0, 0, -1], [X0, haut], k1), s([D, haut, -F], [0, 0, -1], [D, haut], k1)], age);
        tranches.face([s([D, bas, F], [1, 0, 0], [F, bas], k0), s([D, bas, -F], [1, 0, 0], [-F, bas], k0), s([D, haut, -F], [1, 0, 0], [-F, haut], k1), s([D, haut, F], [1, 0, 0], [F, haut], k1)], age);
        if (i + 1 < m && sort[i] > sort[i + 1]) { const D1 = X + sort[i + 1]; papier.face([s([D1, haut, F], [0, 1, 0], [D1, F], 0.7), s([D, haut, F], [0, 1, 0], [D, F]), s([D, haut, -F], [0, 1, 0], [D, -F]), s([D1, haut, -F], [0, 1, 0], [D1, -F], 0.7)], age); }
      }
      // le dessus, là où le suivant ne le couvre pas : un cadre, plus sombre contre lui
      const sur = liste[rang + 1] || couvre, e2 = ecartDe(sur), va = tourne(e2.r, e2.x, e2.z), X2 = sur.titre.l / 2, Z2 = hauteur(sur) / 2, co = Math.cos(ec.r), si = Math.sin(ec.r), borne = (v, a, b) => Math.min(b, Math.max(a, v));
      const dehors = [[X0, Z], [X, Z], [X, -Z], [X0, -Z]], dedans = [[-X2, Z2], [X2, Z2], [X2, -Z2], [-X2, -Z2]].map(([a, c]) => { const [px, , pz] = va([a, 0, c]), u = px - ec.x, w = pz - ec.z; return [borne(u * co - w * si, X0 + 0.01, X - 0.01), borne(u * si + w * co, -Z + 0.01, Z - 0.01)]; });
      const clair = dehors.map(([a, c], i) => 1 - 0.5 * Math.exp(-Math.max(Math.abs(a - dedans[i][0]), Math.abs(c - dedans[i][1])) / 0.4)), haut = ([a, c], k) => s([a, e, c], [0, 1, 0], uv(a, c), k);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; dessus.face([haut(dehors[i], clair[i]), haut(dehors[j], clair[j]), haut(dedans[j], 0.45), haut(dedans[i], 0.45)], teinte); }
      y += pile(n);
    });
    const om = ombre(0, 0, l + 1, h + 1, 0.5 + y * 0.2, 0.6, 0, y * 0.12);
    const sg = S.faire(liste.map(feuillet), (c) => places.get(c.n)); jetable(sg.ombre.material);
    g.add(new T.Mesh(tranches.finir(), M.tranche), new T.Mesh(papier.finir(), M.papier), om, sg.groupe); g.position.x = x; pris.add(g);
    if (couvertures.i.length) g.add(new T.Mesh(couvertures.finir(), mBord));
    return { g, om, x, sg };
  }

  /** de : le rang du numéro que l'on quitte, quand on passe à son voisin ; null quand on vient de la salle. depuis : sa place sur la table, s'il y était déjà { x, y, z, r }. garde : celui que l'on quitte est mis de côté. */
  function numero(n, de = null, depuis = null, garde = false) {
    vider();
    const L = n.titre.numeros, E = n.titre.l + JEU, a = de ?? n.rang, b = n.rang, bas = Math.max(0, Math.min(a, b) - 1), haut = Math.min(L.length - 1, Math.max(a, b) + 1), somme = (l) => l.reduce((s, x) => s + pile(x), 0), fond = Math.max(0, bas - RESTE), sommet = haut + 1 + RESTE;
    const lieu = (i, c) => { const ec = ecartDe(L[i]), k = garde && i === de ? 1 : 0; return i === c ? { x: COTE.numero.x * k, y: 0, z: 0, r: ec.r * 0.2 + COTE.numero.r * k } : { x: (i < c ? -E : E) + ec.x, y: somme(i < c ? L.slice(fond, i) : L.slice(i + 1, sommet)), z: ec.z, r: ec.r }; };
    const fonds = [dessous(L.slice(fond, bas), -E, L[bas]), dessous(L.slice(haut + 1, sommet).reverse(), E, L[haut])].filter(Boolean);
    const couvert = (i, c) => (Math.abs(i - c) > 1 ? 1 : 0);
    const pieces = L.slice(bas, haut + 1).map((x) => Object.assign(fascicule(x), { dep: lieu(x.rang, a), arr: lieu(x.rang, b), t0: couvert(x.rang, a), t1: couvert(x.rang, b) })), ici = pieces.find((p) => p.n === n), droit = ici.arr.r;
    /** Mis de côté, il se décale un peu vers la pile ; repris, il revient au milieu. haut : de combien on le soulève en chemin. */
    function ecarter(k, haut = 0) { Object.assign(ici.arr, { x: COTE.numero.x * k, r: droit + COTE.numero.r * k }); ici.placer(ici.arr.x, 0, 0, ici.arr.r, 1, 0, haut); }
    if (de !== null) pieces.find((p) => p.n.rang === de).nettete(demander);
    ici.nettete(() => { demander(); if (!navigator.connection?.saveData) for (const v of [n.apres, n.avant]) pieces.find((p) => p.n === v)?.nettete(demander, false); }); // puis ses deux voisins montrent leur vraie couverture
    function animer(t) {
      if (de === null) {
        // il arrive du côté du lecteur ; les deux piles se rapprochent
        const k = 1 - (1 - part(t, 0, 0.72)) ** 3, w = 1 - (1 - part(t, 0.22, 1)) ** 3;
        for (const p of pieces) { const { x, y, z, r } = p.arr; if (p === ici && depuis) { const v = 1 - doux(0, 0.72, t); p.placer(x + (depuis.x - x) * v, depuis.y * v, depuis.z * v, r + (depuis.r - r) * v, 1, 0, 3 * Math.sin(Math.PI * v)); } else if (p === ici) p.placer(x + 5 * (1 - k), 9 * (1 - k), 58 * (1 - k), r + 0.10 * (1 - k), k); else p.placer(x + Math.sign(x) * 26 * (1 - w), y, z, r, w); p.g.visible = p === ici || w > 0; }
        for (const f of fonds) { f.g.position.x = f.x + Math.sign(f.x) * 26 * (1 - w); f.g.visible = w > 0; f.om.material.uniforms.uForce.value = f.om.userData.force * w; f.sg.ombre.material.uniforms.uForce.value = w; }
        return;
      }
      // on lève, on glisse, on pose
      const s = doux(0.12, 0.9, t);
      for (const { placer, dep: d, arr: v, t0, t1 } of pieces) {
        if (d.x === v.x) { placer(v.x, v.y, v.z, v.r, 1, t0 + (t1 - t0) * (t1 > t0 ? doux(0.7, 1, t) : doux(0, 0.3, t))); continue; }
        const top = Math.max(d.y, v.y) + 1.4;
        placer(d.x + (v.x - d.x) * s, t < 0.7 ? d.y + (top - d.y) * doux(0, 0.24, t) : top + (v.y - top) * doux(0.7, 1, t), d.z + (v.z - d.z) * s, d.r + (v.r - d.r) * s);
      }
    }
    return { pieces, animer, ecarter, ou: () => ici.arr, finir: () => animer(1), ms: de === null ? 1000 : 620 };
  }

  // une petite maille par matière : de quoi préparer leurs programmes avant que l'on ouvre un premier volume
  const amorce = new T.Group(), g0 = teindre(new T.PlaneGeometry(1, 1));
  for (const m of [M.toile, mTexte, imprime(img.papier, 1, 1), mOmbre, mPlat]) amorce.add(new T.Mesh(g0, m));
  const gi = g0.clone(); gi.setAttribute('etat', new T.BufferAttribute(new Float32Array(4), 1)); amorce.add(new T.Mesh(gi, bleu), new T.Mesh(g0, S.mOmbre));

  return { groupe, amorce, pris, ombres, fascicule, jeter, matieres: [...Object.values(M), bleu], vider, volumeFerme, volumeOuvert, feuilleter, journal, numero, pointsFerme, pointsOuvert, pointsPage, pointsJournal, pointsNumero, bleu };
}
