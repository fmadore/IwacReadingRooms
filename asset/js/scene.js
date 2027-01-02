// La salle dessinée. Elle ne décide de rien : app.js lui dit où aller, elle dit ce que l'on a touché.
// Une image se construit en plusieurs prises : la première tout de suite, puis leur moyenne tant que rien ne bouge.

import * as T from '../lib/three-0.187.0.min.js';
import { LIEU } from './lieu.js';
import { recevoirJson } from './adresses.js';
import { voisine, COUPURES, vignette, logoDe, emblemeDe, logoEn, attendues, morceau, dePres, ouvertures, coteDe, sansImage } from './modele.js';
import { vraie, nommer, reprendreCoupures } from './vrais.js';
import { Tirage } from './matieres.js';
import { Salle } from './salle.js';
import { POLICES } from './etiquettes.js';
import { creerTable, COTE } from './table.js';
import { creerDeposes, COUCHES } from './deposes.js';
import { auPupitre, versAllee, zoneDe } from './plan.js';
import { parcours } from './marche.js';

const V = (x, y, z) => new T.Vector3(x, y, z), fois = (a, k) => a.map((x) => x * k);
// amb : part de la lumière calculée d'avance ; expo : réglage de l'œil ; courbe : contraste, saturation, netteté ; lire : ce que l'œil corrige quand il s'approche d'une page ; pic : la lumière au-delà de laquelle un papier de la table n'en reçoit plus que telle part.
// La salle y ajoute ses néons allumés, et ce que l'œil fait à chaque arrêt (LIEU.ambiances).
const AMBIANCES = {
  jour: {
    amb: [2.6, 2.6, 2.75], expo: 6, courbe: [1.1, 1.14, 0.35, 0], soleil: fois([1, 0.73, 0.46], 2.1), ciel: fois([0.95, 0.98, 1], 0.46),
    lire: { expo: 1.6, courbe: [1.9, 0.9, 0.5, 0] }, pic: [1, 1],
    tube: [2.6, 2.5, 2.2], eteint: [0.062, 0.063, 0.06], ampoule: [9, 6, 3.2], halo: 0.05, seuil: 2, voile: 0.3, blanc: [1, 1, 1], jeu: [1, 1, 1, 0.7], bleu: 0.05, bleuTable: 0.03,
  },
  nuit: {
    amb: [2.6, 2.6, 2.75], expo: 12.5, courbe: [1.1, 1.08, 0.35, 0], soleil: [0, 0, 0], ciel: [0.0062, 0.0049, 0.0037],
    lire: { expo: 1.1, courbe: [1.7, 0.9, 0.5, 0], blanc: [0.9, 1, 1.25] }, pic: [0.16, 0.2], // la lampe dore le papier et pâlit l'encre : de près, l'œil s'y fait
    tube: [4.1, 5, 5.2], eteint: [0.011, 0.0115, 0.011], ampoule: [16, 10.5, 5.4], halo: 0.1, seuil: 1.2, voile: 0.5, blanc: [1, 1, 1], jeu: [1, 1, 1, 0.7], bleu: 0.045, bleuTable: 0.02,
  },
};
const SANS_COUR = { nuit: { ciel: [0.0012, 0.0018, 0.0036] } }; // la lueur chaude d'une rue vient de la cour que la salle a peinte ; sans elle, la nuit est bleue
const ambianceDe = (nom) => ({ oeil: {}, allume: [1, 1, 1, 1], ...AMBIANCES[nom], ...(LIEU.cour ? {} : SANS_COUR[nom]), ...LIEU.ambiances?.[nom] });
const PRISES = 16;
const DEBOUT = 150, CHAMP = 58, PORTEE = 200; // hauteur des yeux, champ de vision en marchant, et jusqu'où va la main (centimètres, degrés)
const AXES = { avant: [1, 0], arriere: [-1, 0], droite: [0, 1], gauche: [0, -1] }; // [devant, de côté]

/** Rend la main au navigateur dès qu'une étape a duré : la page reste vive pendant que la salle se prépare. */
const canal = new MessageChannel(), suites = [];
canal.port1.onmessage = () => suites.shift()?.();
let reprise = 0;
async function souffler(max = 12) {
  if (performance.now() - reprise < max) return;
  await new Promise((f) => { suites.push(f); canal.port2.postMessage(0); });
  reprise = performance.now();
}
const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sortie = (t) => 1 - (1 - t) ** 3;
const egal = (t) => t;
const suiteDe = (i, b) => { let r = 0, k = 1 / b; for (; i; i = Math.floor(i / b), k /= b) r += k * (i % b); return r; };

/** Un bruit qui se raccorde : la poussière, l'usure et les salissures le lisent toutes. */
function grainer() {
  const n = 256, d = new Uint8Array(n * n * 4), f = new Float32Array(n * n);
  let s = 7, bas = 9, haut = -9;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, l = (t) => t * t * (3 - 2 * t);
  for (const [k, a] of [[8, 0.5], [16, 0.3], [32, 0.2], [64, 0.14], [128, 0.1]]) {
    const m = Array.from({ length: k * k }, r), q = (x, y) => m[(y % k) * k + (x % k)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x / n) * k, Y = (y / n) * k, i = Math.floor(X), j = Math.floor(Y), u = l(X - i), w = l(Y - j);
      f[y * n + x] += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w);
    }
  }
  for (const x of f) { bas = Math.min(bas, x); haut = Math.max(haut, x); }
  f.forEach((x, i) => d.fill((255 * (x - bas)) / (haut - bas), i * 4, i * 4 + 4));
  const t = new T.DataTexture(d, n, n);
  Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return t;
}

export async function creerScene(canevas, modele, { ambiance = 'jour', reduit = false, place = [1, 1, 1], marges: departMarges = {}, progres = () => {}, surSurvol = () => {}, surChoix = () => {}, surLieu = () => {}, surRegard = () => {}, surPartage = () => {}, surSon = () => {}, mots = null, molette = true } = {}) {
  if (mots) nommer(mots);
  const POSTE = LIEU.poste, JOURNAL = LIEU.format, POIDS = LIEU.poids?.[ambiance] || 12e6;
  const moteur = new T.WebGLRenderer({ canvas: canevas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  moteur.outputColorSpace = T.LinearSRGBColorSpace; // le tirage s'occupe du passage à l'écran
  moteur.toneMapping = T.NoToneMapping;
  moteur.setClearColor(0x000000, 1);
  moteur.debug.checkShaderErrors = false;
  const tirage = new Tirage(moteur), v = (x) => ({ value: x });
  const commun = {
    uBits: v(new T.Vector2()), uMiroir: v(V(1, 1, 1)), uOeil: v(V(0, 0, 0)), uSoleil: v(V(0, 0, 0)), uVers: v(V(0, 1, 0)), uOmbre: v(null), uOmbreM: v(new T.Matrix4()), uOmbreK: v(1), uPorte: v(new T.Vector4()), uGraine: v(0),
    uCube: v(null), uCubeN: v(6), uEnv: v(1), uAmb: v(V(1, 1, 1)), uPic: v(new T.Vector2(1, 1)), uEnvLieu: v(V(...(LIEU.reflets || [0, 150, 0]))), uPieceA: v(V(0, 0, 0)), uPieceB: v(V(0, 0, 0)), uBrut: v(0), uGrain: v(null), uJeu: v(new T.Vector4(1, 1, 1, 1)),
    uSondes: v(null), uSx: v(V(0, 0, 0)), uSy: v(new T.Vector4(79, 92, 110, 134)), uSz: v(V(0, 0, 0)),
  };
  const salle = new Salle(moteur, commun, tirage);

  // ---------------------------------------------------------------- fichiers : demandés tout de suite, la salle se construit en attendant
  let octets = 0, suivi = true;
  const compter = (x) => { octets += x; if (suivi) progres(Math.min(octets, POIDS), POIDS); };
  const lettres = Promise.allSettled(POLICES.map((p) => document.fonts.load(p, 'Aé0ɖɛŋɔƒʋɣɩ')));
  const [ARR] = await Promise.all([recevoirJson('data/stops.json'), salle.charger(ambiance, compter, souffler, (J) => attendues(J, modele)), lettres]);
  suivi = false; reprise = performance.now();
  const { J } = salle;
  commun.uGrain.value = grainer();
  commun.uBits.value.set(J.bits[0], J.bits[1] - J.bits[0]);
  commun.uPieceA.value.set(J.piece[0], 0, J.piece[2]); commun.uPieceB.value.set(J.piece[1], J.piece[4], J.piece[3]);
  const { x: SX, z: SZ } = J.sondes, pas = (a) => (a.at(-1) - a[0]) / (a.length - 1);
  commun.uSx.value.set(SX[0], pas(SX), SX.length); commun.uSy.value.fromArray(J.sondes.y); commun.uSz.value.set(SZ[0], pas(SZ), SZ.length);
  // les couvertures que l'on voit dans la salle : à partir de laquelle le papier est glacé ; ou lesquelles, quand les magazines sont mêlés aux journaux. Le film d'une pochette brille aussi
  const DISQUES = new Map(modele.coins.flatMap((K) => K.donnees.filter((d) => d.quoi === 'disque')).map((d) => [d.f, d]));
  const cases = LIEU.planche ? LIEU.planche.colonnes * LIEU.planche.rangs : 0, unes = modele.periodiques.flatMap((P) => P.numeros).filter((n) => n.u >= 0);
  const brillent = new Set([...unes.filter((n) => n.titre.glace), ...DISQUES.values()].map((x) => x.u).filter((u) => u >= 0));
  salle.glace = Math.min(cases, ...brillent);
  if (unes.some((n) => n.u > salle.glace && !n.titre.glace)) salle.glaces = Array.from({ length: cases }, (_, u) => Number(brillent.has(u)));
  await souffler();
  salle.dresser((n) => {
    if (n.tete) return { tete: true, logo: vraie(emblemeDe(n.titre)?.f) }; // plusieurs numéros d'un titre, sans image publique : le haut d'une page, et des hachures
    const c = modele.cles.get(n.k)?.objet; if (!c) return { logo: vraie(logoDe(n.titre, Number(n.date.slice(0, 4)))) };
    const ou = vignette(c); return { c, image: ou && vraie(COUPURES), ou };
  }, (nom) => vraie(emblemeDe(nom)?.f || logoEn(nom)));
  await souffler();
  const monde = new T.Scene(), sol = salle.matieres.sol.uniforms;
  monde.add(salle.groupe);

  // ---------------------------------------------------------------- ce que l'on peut prendre : chaque objet dessiné mène à une notice
  const VIDES = new Map((J.notes || []).filter((n) => n.quoi === 'vide').map((n) => [`volume-${n.titre}-${n.an}${n.trim ? `-t${n.trim}` : ''}`, n]));
  /** De combien une chose glisse vers celui qui la regarde, et se lève. */
  const vers = (arret, l, y) => { const a = ARR[arret], d = [a.oeil[0] - a.vise[0], a.oeil[2] - a.vise[2]], k = l / Math.hypot(...d); return [d[0] * k, y, d[1] * k]; };
  const objets = J.objets.map((o, i) => {
    const m = modele.cles.get(o.k)?.objet || null, x = { i, o, objet: m, k: 0, vise: 0, v: 0, viseV: 0, present: true, vu: false };
    if (!m) { // un volume dont la collection n'a rien : il est à sa place, et se laisse là. Un disque mène à sa notice : debout dans son carton il se lève, couché il glisse vers soi
      const d = DISQUES.get(o.k); x.note = d || VIDES.get(o.k); x.geste = [0, 0, 0];
      if (d) { d.dessin = i; x.geste = o.dans ? [0, 1.4, 0] : vers(d.coin.id, 1.1, 0.5); }
      return x;
    }
    if (o.g === 'journal') { x.exemplaire = m.exemplaire; m.exemplaire.dessin = i; } else m.dessin = i;
    if (o.coin) m.coin = o.coin; // exposé loin de son pupitre
    if (o.g === 'volume') Object.assign(m, { H: o.H || m.H, D: o.D || m.D });
    // le geste de la main : un volume se tire vers soi, une chemise se soulève, un journal glisse hors de sa pile
    if (o.g === 'volume') { const [a, b] = versAllee(o.ry); x.geste = [2.2 * a, 0, 2.2 * b]; }
    else if (o.coin) x.geste = [Math.sin(o.ry) * 2, 0.5, Math.cos(o.ry) * 2]; // exposé presque debout, il avance vers soi
    else if (o.g === 'numero') x.geste = m.titre.rebord ? [Math.sin(o.ry) * 1.5, 2.2, Math.cos(o.ry) * 1.5] : [0, 2.8, 0]; // sur un présentoir, il passe par-dessus le rebord
    else if (m.exemplaire.tas.souleve) x.geste = [0, 2.6, 0];
    else x.geste = vers(o.tas, 3.2, 0.7);
    return x;
  });
  /** L'objet dessiné d'un arrêt ou d'une désignation, s'il y en a un. */
  const pieceDe = (e) => {
    const o = e?.objet;
    if (e?.type === 'coupure' || e?.type === 'tourner') return objets[(o.volume || o.exemplaire)?.dessin] || null;
    return ['volume', 'numero', 'papier'].includes(e?.type) ? objets[o.dessin] || null : null;
  };
  /** Un périodique n'a parfois qu'un numéro dessiné, sa couverture au pupitre : tous les autres en partent. */
  const pupitre = (e) => (e?.type === 'numero' ? objets[auPupitre(e.objet.titre.numeros, J.objets)?.dessin] || null : null);
  /** Tous les objets d'un ensemble : un titre, un tas, un périodique, ce qu'un coin expose. */
  const piecesDe = (c) => {
    if (c.type === 'coin') return objets.filter((x) => x.o.coin === c.objet.id);
    const l = c.type === 'titre' ? [...c.objet.volumes, ...c.objet.exemplaires] : c.type === 'tas' ? c.objet.exemplaires : c.type === 'periodique' ? c.objet.numeros : null;
    return (l ? l.map((x) => objets[x.dessin]) : [pieceDe(c) || pupitre(c)]).filter(Boolean);
  };

  // ---------------------------------------------------------------- la place du dessin
  let [large, haut, densite] = place, L = 1, H = 1, miroir = null, actuelleQ = 1, prises = 0, ombreAFaire = true;
  function tailler(q = 1) {
    const d = Math.min(densite, 2, Math.sqrt(2.8e6 / (large * haut))) * q, l = Math.max(1, Math.round(large * d)), h = Math.max(1, Math.round(haut * d));
    actuelleQ = q; prises = 0;
    if (miroir && l === L && h === H) return;
    [L, H] = [l, h];
    moteur.setPixelRatio(1); moteur.setSize(L, H, false);
    tirage.taille(L, H);
    miroir?.dispose();
    miroir = new T.WebGLRenderTarget(Math.max(1, Math.round(L / 2)), Math.max(1, Math.round(H / 2)), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    sol.uReflet.value = miroir.texture; sol.uEcran.value.set(L, H);
  }
  tailler();

  // ---------------------------------------------------------------- la table de lecture
  const table = creerTable(commun, salle, { demander: () => demander(), deplace: () => redresserVue() }), deposes = creerDeposes(table, { demander: () => demander(), refaire: () => installer(etat, { direct: true }) });
  monde.add(table.groupe);

  // ---------------------------------------------------------------- caméra
  const [X0, X1, Z0, Z1, HAUTEUR] = J.piece, portee = Math.max(1500, 1.2 * Math.hypot(X1 - X0, Z1 - Z0, HAUTEUR)); // d'un coin de la salle, on voit l'autre
  const camera = new T.PerspectiveCamera(50, 1, 3, portee), seconde = new T.PerspectiveCamera(50, 1, 3, portee); // la seconde n'ouvre l'œil que si l'on garde un document sous les yeux
  const oeil = { pos: V(0, 142, 285), cible: V(0, 118, -200), fov: 38, expo: 1, lit: 0 }, // lit : de 0, on regarde la salle, à 1, on lit de près
    regard = { lacet: 0, tangage: 0 };
  // ce que la fiche recouvre : la scène se cadre dans ce qui reste. tg, th : la largeur, ou la hauteur, laissée au document que l'on garde sous les yeux
  const vide = { g: 0, d: 0, h: 0, b: 0, tg: 0, th: 0 }, marges = { ...vide, ...departMarges }, but = { ...marges };
  const reste = (m) => [Math.max(80, large - m.g - m.d), Math.max(80, haut - m.h - m.b)];
  const pourtour = (m) => ({ g: m.g + m.tg, d: m.d, h: m.h + m.th, b: m.b }), libre = (m) => reste(pourtour(m)); // ce qui entoure la part de l'œil principal
  // la tête suit un peu la souris : ce léger décalage suffit à donner la profondeur
  const tete = { x: 0, y: 0, versX: 0, versY: 0 };
  // tour : tourner la tête (« tete »), marcher (« libre ») ou tourner autour d'un document (« orbite »)
  let A = ambianceDe(ambiance), demande = 0, sale = true, etat = { type: 'salle' }, tour = 'tete';
  const HAUT = V(0, 1, 0);
  /** Un champ de vision est réglé pour une image en 4/3 : si la place est plus étroite, il s'ouvre pour la garder entière. */
  function champ(degres) { const [l, h] = libre(but), k = Math.max(1, (4 / 3 / l) * h); return Math.min(76, (Math.atan(Math.tan((degres * Math.PI) / 360) * k) * 360) / Math.PI); }
  /** Où est l'œil et où il regarde, sans le léger mouvement de tête. */
  function regarder() {
    const d = oeil.cible.clone().sub(oeil.pos), r = d.length(), dr = new T.Vector3().crossVectors(d, HAUT).normalize();
    if (tour === 'orbite') { const w = d.negate().applyAxisAngle(dr, -regard.tangage).applyAxisAngle(HAUT, -regard.lacet); return { pos: oeil.cible.clone().add(w), dir: w.normalize().negate(), r }; }
    return { pos: oeil.pos.clone(), dir: d.applyAxisAngle(dr, regard.tangage).applyAxisAngle(HAUT, regard.lacet).normalize(), r };
  }

  /** Recule dans une direction donnée jusqu'à ce que tous les points tiennent dans l'image. Marges : [gauche, droite, haut, bas]. */
  function reculer(points, direction, fov, m, [l, ht]) {
    const d = direction.clone().normalize(), dr = new T.Vector3().crossVectors(d, V(0, 1, 0)).normalize(), h = new T.Vector3().crossVectors(dr, d);
    for (let f = fov; ; f += 3) {
      const ty = Math.tan((f * Math.PI) / 360), tx = (ty * l) / ht;
      const borne = (axe, t, m0, m1) => {
        const a = t * (1 - m1), b = t * (1 - m0);
        let R = -Infinity, G = Infinity;
        for (const p of points) { const x = p.dot(axe), z = p.dot(d); R = Math.max(R, x - a * z); G = Math.min(G, x + b * z); }
        return { a, b, R, G, z: (G - R) / (a + b) };
      };
      const X = borne(dr, tx, m[0], m[1]), Y = borne(h, ty, m[3], m[2]), z = Math.min(X.z, Y.z);
      const milieu = (q) => (q.R + q.a * z + q.G - q.b * z) / 2;
      const pos = new T.Vector3().addScaledVector(dr, milieu(X)).addScaledVector(h, milieu(Y)).addScaledVector(d, z);
      if (pos.y < J.piece[4] - 14 || f > 66) return { pos, cible: pos.clone().addScaledVector(d, points.reduce((s, p) => s + p.dot(d), 0) / points.length - z), fov: f };
    }
  }
  const aLaTable = (l) => l.map(([x, y, z]) => V(x + POSTE.x, y + POSTE.y, z + POSTE.z));
  const enMain = (e) => e.type === 'volume' || e.type === 'coupure' || e.type === 'numero';
  /** Assis à la table : avec un document en main, ou devant ceux que l'on a mis de côté. */
  const surTable = (e) => enMain(e) || e.type === 'table';
  /** Les places d'où l'on voit les volumes d'un titre : une grande série a plusieurs travées. */
  const travees = (t) => (t.travees ||= new Set(t.volumes.map((v) => J.objets[v.dessin]?.a).filter((a) => ARR[a])));
  /** L'arrêt d'où l'on regarde. Un titre éparpillé se cherche depuis l'entrée. */
  const arretDe = (e) => arretConnu(ARR[e.arret] ? e.arret : e.type === 'titre' ? (e.objet.range === 'vrac' ? 'salle' : `titre-${e.objet.id}`) : e.type === 'tas' ? e.objet.id : e.type === 'periodique' ? e.objet.arret : e.type === 'coin' ? e.objet.arret || e.objet.id : surTable(e) ? 'table' : 'salle');
  const arretConnu = (k) => (ARR[k] ? k : 'salle');

  // une une, ou la page d'un numéro en vrac, se regarde entière, puis de près ; de près, on la fait glisser comme une feuille sous la main
  const PRES = 2.1, LISIBLE = 0.046; // de près : combien de fois plus près ; et, au plus, combien de centimètres par pixel, au-delà de quoi un journal ne se lit plus (un téléphone tenu couché)
  let loupe = null; // { x, z } : le point de la page au milieu de l'image ; cm : centimètres par pixel ; touche : on l'a fait glisser ; cote : de combien vers le côté
  // Une page que l'on a fait glisser se retrouve là où on l'a laissée, tant que dure la visite : c'est le doigt que l'on garde sur la ligne en allant voir ailleurs
  const lectures = new Map();
  /** D'où se mesure une place dans une page : sur la table, du coin du document, qui peut avoir bougé depuis. */
  function coin(quoi) { if (!quoi.startsWith('table/')) return [0, 0]; const s = deposes.seul(quoi.slice(6)); return s && [s.bornes[0], s.bornes[2]]; }
  function retenir(l) { const o = l?.touche && coin(l.quoi); if (o) lectures.set(l.quoi, { ...l, x: l.x - o[0], z: l.z - o[1] }); }
  function reprendre(quoi) { const l = lectures.get(quoi), o = l && coin(quoi); return o ? { ...l, x: l.x + o[0], z: l.z + o[1] } : null; }
  /** Où l'on en est de cette page, si on la lit déjà ; sinon, où on l'avait laissée. */
  const lue = (quoi) => { if (loupe?.quoi === quoi) return loupe; retenir(loupe); return reprendre(quoi); };
  function vuePage(e, q) {
    const etroit = q[0] < q[1] * 1.05 && !e.pres, numero = e.type === 'numero', v = e.objet.volume, { l, h } = numero ? { l: e.objet.titre.l, h: e.objet.h } : v ? { l: 2 * v.D, h: v.H } : { l: JOURNAL.l * (e.suite ? 2 : 1), h: JOURNAL.h };
    // un volume ouvert se regarde d'un peu plus loin : on y voit aussi ses signets. Sur un téléphone, une seule de ses pages, celle de la coupure
    const cote = etroit && !numero ? coteDe(ouvertures(e.objet)[e.suite || 0].n) : '';
    if (v && !e.pres) { retenir(loupe); loupe = null; return reculer(aLaTable(table.pointsOuvert(v, cote)), V(0, -0.88, -0.47), 34, [0.05, 0.05, 0.06, 0.06], q); }
    // de près, deux pages ne se voient pas de plus loin qu'une seule
    const r = reculer(aLaTable(numero ? table.pointsNumero(e.objet) : v ? table.pointsPage(v) : table.pointsJournal(e.suite && !e.pres, cote)), V(0, -0.93, -0.37), 34, [0.03, 0.03, 0.04, 0.05], q);
    if (!e.pres) { retenir(loupe); loupe = null; return r; }
    const quoi = `${e.objet.f}/${e.suite || 0}`, [vue, l_] = approcher(lue(quoi), r, q, quoi, numero ? { x: 0, z: -h / 2, l } : pose.lieu(e.suite), [-l / 2, l / 2, -h / 2, h / 2], q, !numero && sansImage(e.objet) ? Infinity : 1);
    loupe = l_; return vue;
  }
  /** Ce que l'on a mis de côté : tout, ou un document de près, à la même échelle que si on l'avait en main. */
  function vueTable(e, q) {
    if (!e.pres || !deposes.seul(e.vise)) { retenir(loupe); loupe = null; return reculer(aLaTable(deposes.points()), V(0, -0.88, -0.47), 34, [0.05, 0.05, 0.06, 0.06], q); }
    const la = lue(`table/${e.vise}`), [vue, l] = vueDeposee(e.vise, la, q, la?.large === q[0] ? deposes.etendue() : null); // on glisse d'un document à l'autre ; mais si l'image a changé de largeur, celui que l'on lit la remplit d'abord
    loupe = l; return vue;
  }
  /** Un document de la table, de près, dans une image de la forme q. lu : où l'on en était. Son échelle est celle de l'image entière : partagée en deux, elle montre moins de la page, elle ne la montre pas plus petite.
   *  À côté d'un autre, une une se voit pourtant sur toute sa largeur, et l'on recule d'un quart au plus pour qu'une coupure y tienne sans avoir à glisser à chaque ligne. Une fiche de carton se lit toujours d'un bord à l'autre. */
  function vueDeposee(cle, lu, q, bornes = null) {
    const s = deposes.seul(cle), tout = [Math.max(80, large - but.g - but.d), Math.max(80, haut - but.b)];
    const recul = s.fiche ? Infinity : !temoin ? 1 : s.numero ? Infinity : q[0] < tout[0] ? 1.25 : 1;
    return approcher(lu, reculer(aLaTable(s.points), V(0, -0.93, -0.37), 34, [0.03, 0.03, 0.04, 0.05], tout), q, `table/${cle}`, s.lieu, bornes || s.bornes, tout, recul);
  }
  /** La vue r, PRES fois plus près. lu : où l'on en était de cette page, s'il y a lieu ; quoi : ce que l'on regarde ; de : où l'on commence { x, z, y, l } ; bornes : jusqu'où l'on peut glisser [gauche, droite, fond, avant].
   *  tout : la forme de l'image pour laquelle r est faite, quand q n'en est qu'une part ; recul : de combien on peut s'éloigner pour voir toute la largeur. Rend [la vue, où l'on en est]. */
  function approcher(lu, r, q, quoi, de, [x0, x1, z0, z1], tout = q, recul = 1) {
    const dir = r.cible.clone().sub(r.pos).normalize(), y = POSTE.y + (de.y ?? 0.4), biais = -dir.y;
    let d = (y - r.pos.y) / dir.y / PRES, cm = (2 * d * Math.tan((r.fov * Math.PI) / 360)) / tout[1]; // centimètres par pixel
    let k = Math.max(1, Math.min(recul, (de.l + 1.6) / q[0] / cm)); if (recul < Infinity) k = Math.min(k, LISIBLE / cm);
    d *= k; cm *= k;
    const w = (cm * q[0]) / 2, t = (cm * q[1]) / 2, la = lu?.quoi === quoi && lu.touche ? lu : {}; // w, t : la moitié de ce que l'on voit, en largeur et en hauteur
    const borner = (x, a, b, m) => (b - a + 1.6 < 2 * m ? (a + b) / 2 : Math.max(a - 0.8 + m, Math.min(b + 0.8 - m, x)));
    // on commence par le haut de la page, ou de la coupure ; trop large pour l'image, par sa gauche. À côté d'une autre, juste au-dessus du crochet, en tenant compte de la perspective : le bandeau dit déjà le titre et la date.
    // Une fois qu'on l'a fait glisser, si l'image change de hauteur, le haut de ce que l'on lisait ne bouge pas
    const l = { quoi, cm, biais, t, large: q[0], touche: la.touche, cote: la.cote, x: borner(la.x !== undefined && !la.gauche ? la.x : (de.l > 2 * w ? de.x - de.l / 2 - 0.8 + w : de.x), x0, x1, w), z: borner(la.z === undefined ? de.z - (temoin ? 0.5 : 1.2) + t / biais / (temoin ? 1 - (dir.z / dir.y) * (t / d) : 1) : la.z + (t - la.t) / biais, z0, z1, t / biais) };
    const cible = V(POSTE.x + l.x, y, POSTE.z + l.z);
    return [{ pos: cible.clone().addScaledVector(dir, -d), cible, fov: (Math.atan(t / d) * 360) / Math.PI }, l];
  }
  /** Fait glisser la page que l'on regarde de près, de tant de pixels. */
  function glisser(ax, ay) {
    if (!etat.pres || !loupe) return;
    terminer('camera'); loupe.touche = true;
    loupe.x -= ax * loupe.cm; loupe.z -= (ay * loupe.cm) / loupe.biais; loupe.cote = (loupe.cote || 0) + ax * loupe.cm;
    if (etat.type === 'table') { // d'un document à l'autre, sans relever la tête
      const d = deposes.sous(loupe.x, loupe.z);
      if (d && d.cle !== etat.vise) { retenir(loupe); loupe.quoi = `table/${d.cle}`; etat = { ...etat, vise: d.cle }; installer(etat); deposes.affiner(d.cle); surRegard(d); }
    }
    const w = vueDe(etat); oeil.pos.copy(w.pos); oeil.cible.copy(w.cible); oeil.lit += (w.lit - oeil.lit) * 0.15;
    demander();
  }
  /** Fait glisser celle que l'on garde sous les yeux. tenue : elle suit la main. */
  function glisserTemoin(ax, ay, tenue = false) {
    if (!temoin) return;
    terminer('camera');
    if (tenue) glissee = performance.now();
    const l = temoin.loupe; l.touche = true; l.x -= ax * l.cm; l.z -= (ay * l.cm) / l.biais;
    Object.assign(temoin, vueTemoin());
    demander();
  }

  const lireComme = (numero) => (numero ? 0.5 : 1); // une une en couleurs, avec ses visages, demande moins de contraste qu'un texte pâli

  let pose = null; // ce qui est sur la table : { cle, type, objet, ... }
  function vueDe(e) {
    const q = libre(but), cle = arretDe(e), expo = A.oeil[cle] || 1;
    if (enMain(e) || (e.type === 'table' && deposes.nombre)) {
      const bas = 0.06; // une marge se compte en part de la demi-hauteur
      let r;
      if (e.type === 'table') r = vueTable(e, q);
      else if (e.type !== 'volume') r = vuePage(e, q); // un numéro sans couverture se voit entier, comme les autres : c'est son sommaire qu'on lit, dans la fiche
      else r = reculer(aLaTable(table.pointsFerme(e.objet)), V(0, -0.80, -0.60), 34, [0.14, 0.14, 0.12, bas], q);
      const quoi = e.type === 'table' ? laTable.documents.find((d) => d.cle === e.vise)?.type : e.type;
      return { ...r, expo, lit: e.pres ? lireComme(quoi === 'numero') : 0 };
    }
    const a = (q[0] < q[1] && ARR[cle].debout) || ARR[cle]; // un téléphone tenu droit peut avoir sa propre place
    return { pos: V(...a.oeil), cible: V(...a.vise), fov: champ(a.champ), expo, lit: 0 };
  }

  function suivre(cible, r) {
    camera.lookAt(cible);
    if (!tete.x && !tete.y) return;
    camera.updateMatrixWorld();
    const m = camera.matrixWorld.elements, a = 0.024 * Math.min(r, 260);
    camera.position.x += (m[0] * tete.x + m[4] * tete.y * 0.6) * a; camera.position.y += (m[1] * tete.x + m[5] * tete.y * 0.6) * a; camera.position.z += (m[2] * tete.x + m[6] * tete.y * 0.6) * a;
    camera.lookAt(cible);
  }
  function placerCamera() {
    const [l, h] = libre(marges), { pos, dir, r } = regarder();
    camera.fov = oeil.fov;
    camera.position.copy(pos);
    suivre(tour === 'orbite' ? oeil.cible : pos.addScaledVector(dir, r), r);
    camera.setViewOffset(l, h, -marges.g - marges.tg, -marges.h - marges.th, large, haut);
    camera.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------- garder un document sous les yeux
  // L'image se partage : à gauche, ou en haut sur un écran étroit, le document que l'on garde ; à côté, les autres. Ce sont deux regards sur la même table.
  // L'œil principal, celui que tout le reste connaît, passe aux autres ; le second reste au-dessus du document gardé, que rien ne déplace.
  let temoin = null; // { cle, aPart, loupe, pos, cible, fov, lit, m } : aPart, les autres se sont étalés sans lui ; m, ce qui entoure sa part de l'image
  let coupe = 0, forme = null; // où passe le partage, tel que la page le sait ; la forme de l'image pour laquelle la table est étalée
  let glissee = -1e9; // quand on l'a fait glisser pour la dernière fois
  const couche = () => but.th > 0; // l'une au-dessus de l'autre, plutôt que côte à côte
  function vueTemoin() {
    const m = couche() ? { g: but.g, d: but.d, h: but.h, b: haut - but.th } : { g: but.g, d: large - but.g - but.tg, h: but.h, b: but.b };
    const [vue, l] = vueDeposee(temoin.cle, temoin.loupe, reste(m));
    temoin.loupe = l;
    return { ...vue, lit: lireComme(deposes.seul(temoin.cle).numero), m };
  }
  /** Mène le second œil de là où il était jusqu'à sa place : une fonction du temps, de 0 à 1. */
  function versLui(de) {
    const a = { ...de, m: { ...de.m } }, b = vueTemoin(), entre = (x, y, t) => x + (y - x) * t;
    return (t) => {
      temoin.pos = a.pos.clone().lerp(b.pos, t); temoin.cible = a.cible.clone().lerp(b.cible, t); temoin.fov = entre(a.fov, b.fov, t); temoin.lit = entre(a.lit, b.lit, t);
      temoin.m = Object.fromEntries(Object.keys(b.m).map((k) => [k, entre(a.m[k], b.m[k], t)]));
    };
  }
  /** Où passe le partage, en pixels depuis la gauche, ou depuis le haut. */
  const partage = () => { const [x, k] = couche() ? [marges.th, H / haut] : [marges.g + marges.tg, L / large]; return Math.max(0, Math.round(x * k)) / k; };
  /** Qui regarde quelle part de l'image. */
  function decouper() {
    const principal = { cam: camera, part: null, avant: () => commun.uOeil.value.copy(camera.position), developper: () => developper(oeil.lit, oeil.cible) };
    camera.layers.enableAll();
    if (!temoin) return [principal];
    const { pos, cible, fov, m } = temoin, [l, h] = reste(m), c = Math.round(partage() * (couche() ? H / haut : L / large));
    seconde.fov = fov; seconde.position.copy(pos); seconde.lookAt(cible); seconde.setViewOffset(l, h, -m.g, -m.h, large, haut); seconde.updateMatrixWorld(true);
    camera.layers.disable(COUCHES.temoin); seconde.layers.enableAll(); seconde.layers.disable(COUCHES.autres);
    principal.part = couche() ? [0, 0, L, H - c] : [c, 0, L - c, H];
    const second = { cam: seconde, part: couche() ? [0, H - c, L, c] : [0, 0, c, H], avant: () => commun.uOeil.value.copy(seconde.position), developper: () => developper(temoin.lit, temoin.cible) };
    return [second, principal].filter(({ part }) => part[2] > 0 && part[3] > 0);
  }
  // Ce que l'on quitte s'en va comme une feuille que l'on fait glisser : une photo de l'image, posée par-dessus. Dessous, tout a déjà changé
  const calque = Object.assign(document.createElement('canvas'), { className: 'calque', hidden: true });
  calque.setAttribute('aria-hidden', 'true'); canevas.after(calque);
  let depart = null;
  function rendreCalque() { depart?.cancel(); depart = null; calque.hidden = true; calque.width = calque.height = 0; }
  /** Emporte cette part de l'image, [x, y, largeur, hauteur], de tant de pixels vers la gauche ou vers le haut. */
  function emporter([x, y, l, h], de, ms = 620) {
    rendreCalque(); if (sale) prises = 0; dessiner();
    const k = L / large, q = H / haut, vers = couche() ? `translateY(${-de}px)` : `translateX(${-de}px)`;
    calque.width = Math.max(1, Math.round(l * k)); calque.height = Math.max(1, Math.round(h * q));
    calque.getContext('2d').drawImage(canevas, x * k, y * q, l * k, h * q, 0, 0, calque.width, calque.height);
    Object.assign(calque.style, { left: `${x}px`, top: `${y}px`, width: `${l}px`, height: `${h}px` }); calque.hidden = false;
    const a = depart = calque.animate([{ transform: 'none' }, { transform: vers }], { duration: ms, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    a.onfinish = () => { if (depart === a) rendreCalque(); };
  }
  /** L'œil principal est déjà arrivé : seule l'image change, sous celle que l'on emporte. */
  function arriver(w) { mouvements.delete('camera'); Object.assign(oeil, w); regard.lacet = regard.tangage = 0; tour = 'orbite'; Object.assign(marges, but); demander(); }
  /** L'image se partage, se rassemble, ou change de témoin (e.temoin, une clé). À appeler avant que rien d'autre ne bouge. Rend ce qui mène alors les yeux à leur place : une fonction (vue de l'œil principal, fin), comme « mener ». */
  function partager(e, direct = false) {
    const avant = temoin, L_ = e.type === 'table' ? e.objet.documents : [], cle = L_.length > 1 && L_.some((d) => d.cle === e.temoin) ? e.temoin : null;
    if (!avant && !cle) return mener;
    const vif = direct || reduit, x = partage(), lu = etat.type === 'table' && etat.pres ? etat.vise : null; // lu : ce que l'œil principal lisait
    if (avant && avant.cle !== cle) retenir(avant.loupe);
    if (!cle) { if (!vif) emporter(couche() ? [0, 0, large, x] : [0, 0, x, haut], x); temoin = null; return mener; }
    const aPart = !!avant?.aPart || !e.pres; // dès qu'on les revoit ensemble, les autres s'étalent sans lui
    if (avant?.cle === cle) { avant.aPart = aPart; return (w, fin) => mener(w, fin, { aussi: versLui(temoin) }); }
    if (avant) {
      // un relais : celui que l'on lisait à côté prend la place du témoin, et le suivant arrive derrière lui
      if (!vif && lu === cle) emporter([0, 0, large, haut], x);
      temoin = { cle, aPart, loupe: lu === cle ? loupe : reprendre(`table/${cle}`) };
      return (w, fin) => { terminer('deposes'); arriver(w); Object.assign(temoin, vueTemoin()); fin?.(); };
    }
    temoin = { cle, aPart, loupe: reprendre(`table/${cle}`) };
    const plein = () => (couche() ? haut : large), cote = () => (couche() ? ['th', 'h', 'b'] : ['tg', 'g', 'd']);
    if (lu === cle) {
      // on le lisait déjà : il fait de la place, et le voisin entre avec le partage
      temoin.loupe = { ...loupe, gauche: Math.abs(loupe.cote || 0) < 2 }; // à la même hauteur ; s'il n'y tient plus en largeur, par le début des lignes, à moins que l'on ne soit allé plus loin
      const de = { pos: oeil.pos.clone(), cible: oeil.cible.clone(), fov: oeil.fov, lit: oeil.lit, m: pourtour(marges) };
      return (w, fin) => { const [k, , b] = cote(), pas = plein() - but[k]; arriver(w); marges[k] += pas; marges[b] -= pas; mener(w, fin, { aussi: versLui(de), ms: 680 }); };
    }
    // sinon, c'est lui qui entre
    return (w, fin) => {
      const [k, a, b] = cote(), r = vueTemoin(), m = { ...r.m };
      Object.assign(temoin, r);
      mener(w, fin, { ms: 560, aussi() { const reste_ = but[k] - marges[k]; temoin.m = { ...m, [a]: m[a] - reste_, [b]: m[b] + reste_ }; } });
    };
  }

  // ---------------------------------------------------------------- mouvements
  const mouvements = new Map(); // un seul mouvement par chose
  let fige = reduit;
  function mouvoir(cle, ms, pasDe, fin = null, courbe = doux, retard = 0) {
    if (fige || !ms) { mouvements.delete(cle); pasDe(1); fin?.(); demander(); return; }
    mouvements.set(cle, { t0: undefined, ms, pas: pasDe, fin, courbe, retard });
    demander();
  }
  function avancer(maintenant) {
    for (const [cle, m] of mouvements) {
      // la première image montre le départ ; le temps ne compte qu'une fois cette image dessinée
      if (m.t0 === undefined) { m.t0 = null; m.pas(0); continue; }
      m.t0 ??= maintenant + m.retard;
      const t = Math.min(1, Math.max(0, (maintenant - m.t0) / m.ms));
      m.pas(m.courbe(t));
      if (t === 1) { if (mouvements.get(cle) === m) mouvements.delete(cle); m.fin?.(); }
    }
  }
  /** Mène tout de suite un mouvement à sa fin. */
  function terminer(cle) { const m = mouvements.get(cle); if (m) { mouvements.delete(cle); m.pas(1); m.fin?.(); } }

  /** Déplace un objet le long de son geste : k, l'ampleur ; vif, la clarté sous la main. */
  function tirer(x, k, vif, ms = 190, fin = null, retard = 0) {
    if (x.vise === k && x.viseV === vif && !fin) return;
    const k0 = x.k, v0 = x.v;
    x.vise = k; x.viseV = vif;
    mouvoir(x, ms, (t) => { x.k = k0 + (k - k0) * t; x.v = v0 + (vif - v0) * t; ranger(x); }, fin, sortie, retard);
  }
  function ranger(x) { salle.deplacer(x.i, x.geste[0] * x.k, x.geste[1] * x.k, x.geste[2] * x.k, x.present, x.v); ombreAFaire = true; }
  const enVue = new Set(); // les numéros d'un titre éparpillé, que l'on montre depuis l'entrée
  const repos = (x, ms) => tirer(x, enVue.has(x) ? 1.5 : x.vu ? 0.5 : 0, enVue.has(x) ? 0.75 : 0, ms);

  // ---------------------------------------------------------------- ce que l'on pose sur la table
  const cleDe = (e) => `${e.type}/${e.objet?.f || e.objet?.id || ''}`;
  let zones = []; // ce que l'on peut toucher sur la table : des boîtes
  function zonesDeTable() {
    zones = [];
    const enPlace = (c, donnees) => zones.push({ c: V(c.centre[0] + POSTE.x, c.centre[1] + POSTE.y, c.centre[2] + POSTE.z), h: V(...c.demi), ...donnees });
    if (surTable(etat)) for (const b of deposes.boites()) enPlace(b, b.document ? { type: 'depose', objet: b.document.objet, document: b.document } : { type: 'table', objet: laTable });
    if (!pose || etat.type === 'table') return;
    if (pose.type === 'numero') { for (const p of pose.pieces) if (Math.abs(p.n.rang - pose.objet.rang) < 2) enPlace({ centre: [p.arr.x, p.arr.y / 2 + 0.4, p.arr.z - 1.5], demi: [p.n.titre.l / 2 + 0.3, p.arr.y / 2 + 0.6, p.n.h / 2 + 1.8] }, { type: p.n === pose.objet ? 'une' : 'numero', objet: p.n }); return; }
    if (pose.corps) enPlace(pose.corps, { type: 'ouvrir', objet: pose.objet });
    if (pose.page) enPlace(pose.page(pose.suite), { type: 'une', objet: pose.objet });
    // sur les pages d'un volume : la coupure que l'on regarde, et les autres de la même page
    for (const q of pose.morceaux || []) enPlace(q, q.c === pose.objet ? { type: 'une', objet: q.c } : { type: 'coupure', objet: q.c });
    if (pose.pages) for (const [k, sens] of [['g', -1], ['d', 1]]) { const o = voisine(pose.objet, sens); if (o) enPlace(pose.pages[k], { type: 'tourner', objet: o, sens }); }
  }
  /** Une image est arrivée d'une autre forme que prévu : ce que l'on touche a changé de place, et ce que l'on lit de près aussi. */
  function redresserVue() { zonesDeTable(); if (pose && etat.pres && !loupe?.touche && !mouvements.has('camera')) Object.assign(oeil, vueDe(etat)); demander(); }
  /** Pose un document sur la table et renvoie le mouvement qui l'y amène. depuis : sa place, s'il y était déjà avec les autres. */
  function poser(e, depuis = null) {
    terminer('pose');
    const cle = cleDe(e), avant = pose;
    if (e.type === 'table') {
      if (!avant) return null;
      if (enTable(avant)) { debarrasser(); return null; } // il y reste, et rejoint sa place parmi les autres
      const { x, z } = table.pris.position; // ce que l'on avait en main repart du côté du lecteur
      return { ms: 420, courbe: egal, son: 'poser', fin: debarrasser, pas(t) {
        const s = t * t, y = 5 * Math.min(1, 3 * t);
        table.pris.position.set(x, y, z + 86 * s);
        for (const o of table.ombres) { o.position.y = (o.userData.y ?? 0.05) - y; o.material.uniforms.uForce.value = o.userData.force * (1 - t); }
      } };
    }
    if (avant?.cle === cle && (avant.suite || 0) === (e.suite || 0)) return null;
    if (avant?.cle === cle && avant.ouvrir) {
      // la même coupure : on ouvre le journal à la page où elle continue, ou on le replie
      const de = avant.suite;
      avant.suite = e.suite; zonesDeTable();
      if (!de || !e.suite) { avant.passer(e.suite); return { ms: 900, courbe: doux, pas: (t) => avant.ouvrir(e.suite ? t : 1 - t), son: 'page' }; }
      let passe = false; // d'une double page à la suivante, on le referme un instant
      return { ms: 1100, courbe: doux, pas(t) { if (t >= 0.5 && !passe) { passe = true; avant.passer(e.suite); } avant.ouvrir(Math.abs(1 - 2 * t)); }, son: 'page' };
    }
    zones = [];
    const chute = { ms: 420, courbe: sortie, pas(t) {
      const h = 9 * (1 - t);
      table.pris.position.y = h;
      for (const o of table.ombres) { o.position.y = (o.userData.y ?? 0.05) - h; o.material.uniforms.uForce.value = o.userData.force * t; }
    } };
    let m = chute, son = 'poser';
    if (e.type === 'numero') {
      const de = avant?.type === 'numero' && avant.objet.titre === e.objet.titre && Math.abs(avant.objet.rang - e.objet.rang) === 1 ? avant.objet.rang : null; // le voisin est déjà sur la table
      pose = { ...e, cle, ...table.numero(e.objet, de, depuis, !!avant?.cote) }; m = { ms: pose.ms, pas: pose.animer, fin: pose.finir, courbe: egal }; son = e.objet.titre.glace ? 'revue' : de === null ? 'journal' : 'page'; // quatre-vingts pages ne font pas le bruit de huit
    } else if (e.type === 'volume') {
      if (avant?.type === 'coupure' && avant.v === e.objet) {
        // on referme : la moitié gauche se rabat, puis le volume fermé prend sa place
        pose = { ...e, cle, v: e.objet };
        return { son: 'fermer', ms: 640, courbe: doux, pas: (t) => avant.ouverture(1 - t), fin() { pose = { ...e, cle, v: e.objet, ...table.volumeFerme(e.objet) }; zonesDeTable(); } };
      }
      pose = { ...e, cle, v: e.objet, ...table.volumeFerme(e.objet) };
    } else if (e.objet.exemplaire) {
      const c = e.objet, x = c.exemplaire, meme = avant?.type === 'coupure' && avant.e === x;
      pose = { ...e, cle, ...table.journal(x, c, depuis) };
      son = meme ? 'page' : 'journal';
      m = { ms: pose.ms, pas: pose.animer, fin: pose.finir, courbe: egal };
    } else {
      const c = e.objet, w = c.volume;
      if (avant?.type === 'coupure' && avant.v === w) { pose = { ...e, cle, ...table.feuilleter(avant, c, e.suite || 0) }; m = { ms: pose.ms, pas: pose.animer, fin: pose.finir, courbe: egal }; son = pose.feuilles ? 'page' : ''; } else {
        table.vider(); son = 'ouvrir';
        pose = { ...e, cle, ...table.volumeOuvert(w, c, e.suite || 0) };
        if (avant?.type === 'volume' && avant.v === w) m = { ms: 760, pas: pose.ouverture, courbe: doux };
      }
    }
    if (pose.ecarter && garde(e)) { pose.ecarter(1); pose.cote = 1; }
    zonesDeTable();
    return { ...m, son };
  }
  /** Un journal ou un numéro que l'on tient se décale quand on le met de côté, et revient devant soi quand on le reprend : on le soulève, on le glisse, on le repose. Faux s'il est déjà à sa place. */
  function ecarter(e) {
    const p = pose, de = p?.cote || 0, a = garde(e) ? 1 : 0;
    if (!p?.ecarter || de === a) return false;
    terminer('pose');
    p.cote = a;
    mouvoir('pose', 480, (t) => p.ecarter(de + (a - de) * doux(t), 1.5 * Math.sin(Math.PI * t)), zonesDeTable, egal);
    return true;
  }
  function debarrasser() { mouvements.delete('pose'); table.vider(); pose = null; zonesDeTable(); }

  // ---------------------------------------------------------------- ce que l'on a mis de côté
  let laTable = modele.table; // la sienne ; ou celle qu'un lien a donnée, tant que l'on consulte un de ses documents
  const gardes = new Set(); // les journaux et les numéros qui sont sur la table, et non plus à leur place dans la salle
  /** Le document de la table qui est aussi celui que l'on a en main : le même numéro, ou le même journal. Un volume n'y est jamais, seulement ses copies. */
  const enTable = (e) => (enMain(e) && laTable.documents.find((d) => (e.type === 'numero' ? d.objet === e.objet : e.objet.exemplaire && d.objet.exemplaire === e.objet.exemplaire))) || null;
  /** Ma table garde ce document-ci. */
  const garde = (e) => modele.table.documents.some((d) => d.objet === e.objet);
  function choisirTable(e) {
    laTable = e.type === 'table' ? e.objet : enMain(e) && laTable.documents.some((d) => d.objet === e.objet) ? laTable : modele.table;
    const l = new Set(laTable.documents.map((d) => (d.type === 'coupure' && d.objet.volume ? null : pieceDe(d))).filter(Boolean));
    for (const x of l) if (!gardes.has(x)) { gardes.add(x); if (x !== sorti) { mouvements.delete(x); x.present = false; ranger(x); } }
    for (const x of [...gardes]) if (!l.has(x)) { gardes.delete(x); if (x !== sorti) remettre(x); }
  }
  /** Un document retrouve sa place dans la salle. */
  function remettre(x) { mouvements.delete(x); x.present = true; x.k = 7; x.vise = null; repos(x, 460); }
  /** Étale ce que l'on a mis de côté, ou en fait une pile à droite de ce que l'on a en main. avant : ce que l'on tenait. direct : sans mouvement. */
  function installer(e, { avant = null, depuis = null, direct = false } = {}) {
    const deja = enTable(e), rendu = avant && enTable(avant), meme = (a, d) => a?.type === 'numero' && d.type === 'numero' && a.objet.titre === d.objet.titre;
    const bord = !enMain(e) ? null : e.type === 'numero' ? e.objet.titre.l * 1.5 + 3.9 : (!e.objet.exemplaire ? (e.objet.volume || e.objet).D : ouvertures(e.objet).length < 2 ? JOURNAL.l / 2 + 1 : 31) + (e.objet.exemplaire && garde(e) ? COTE.journal.x : 0);
    if (!forme || !temoin || temoin.aPart) forme = libre(but); // tant que l'on ne revoit pas la table, la partager n'y déplace rien
    const lues = [...new Set([loupe, temoin?.loupe])].filter(Boolean).map((l) => [l, coin(l.quoi)]);
    const m = deposes.disposer(laTable.documents, {
      bord, forme, temoin: temoin?.cle, aPart: temoin?.aPart, lu: e.type === 'table' && e.pres ? e.vise : null,
      masque: (d, copie) => !copie && (d === deja || meme(e, d)), // les numéros d'un même titre sont déjà dans les piles, autour de celui que l'on tient
      depuis: (d) => depuis || (d === rendu && pose?.ou?.()) || (meme(avant, d) && d.objet !== avant.objet ? { x: Math.sign(d.objet.rang - avant.objet.rang) * (d.objet.titre.l + 2.9), y: 1, z: 0 } : null),
    });
    for (const [l, o] of lues) { const n = o && coin(l.quoi); if (n) { l.x += n[0] - o[0]; l.z += n[1] - o[1]; } } // la page que l'on lit a pu changer de place : on la suit
    if (!m) mouvements.delete('deposes'); // chacun est déjà à sa place : ce qui allait l'en faire partir n'a plus lieu d'être
    else if (direct) { mouvements.delete('deposes'); m.pas(1); m.fin(); } else mouvoir('deposes', 640, m.pas, m.fin, egal);
    zonesDeTable();
    return m;
  }
  /** Une fois arrivé, on dessine en détail ce que l'on regarde : un document de près, ou quelques-uns quand l'image est assez fine pour le montrer. */
  function detailler() {
    if (etat.type !== 'table' || !deposes.nombre) return;
    if (temoin) deposes.affiner(temoin.cle);
    if (etat.pres) { deposes.affiner(etat.vise); return; }
    const fin = (libre(but)[1] * actuelleQ * Math.min(densite, 2)) / (2 * Math.tan((oeil.fov * Math.PI) / 360) * oeil.pos.distanceTo(oeil.cible)); // points par centimètre à l'écran
    if (fin > deposes.LOIN * 1.1 && deposes.nombre <= 3) for (const d of laTable.documents) deposes.affiner(d.cle);
  }
  /** Une fois la coupure arrivée, ses deux voisines se demandent d'avance : passer de l'une à l'autre n'attend plus. */
  function devancer(c) {
    if (navigator.connection?.saveData) return;
    const vue = (x) => (x.m.length ? morceau(x, x.m[0][0]) : null); // une fiche de carton n'attend rien
    let fait = false;
    const suivre = () => { if (fait || etat.objet !== c) return; fait = true; for (const sens of [1, -1]) { const x = voisine(c, sens); if (x) vraie(vue(x)); } };
    if (!vue(c) || vraie(vue(c), suivre)) suivre();
  }

  // ---------------------------------------------------------------- aller d'un arrêt à l'autre
  let sorti = null; // ce qui manque à sa place
  let retour = null; // d'où l'on a pris le document que l'on consulte : on y revient en le reposant
  const placeDe = (e) => { if (e.type === 'numero') return arretDe(modele.cles.get(e.objet.coin) || { type: 'periodique', objet: e.objet.titre }); if (e.objet.exemplaire) return arretConnu(e.objet.exemplaire.tas.id); const v = e.objet.volume || e.objet, a = J.objets[v.dessin]?.a; return arretConnu(ARR[a] ? a : `titre-${v.titre.id}`); };
  let designee = null; // la travée que l'on vient de montrer : la page ne connaît que le titre
  /** Mène l'œil jusqu'à une vue, par un chemin qui contourne les meubles. aussi(t) : ce qui bouge du même mouvement ; ms : sa durée, si le trajet ne la dit pas. */
  function mener(w, fin = null, { aussi = null, ms = 0 } = {}) {
    const de = { ...regarder(), fov: oeil.fov, expo: oeil.expo, lit: oeil.lit, m: { ...marges } }, vers = w.cible.clone().sub(w.pos), loin = vers.length();
    vers.normalize();
    const bouge = de.pos.distanceTo(w.pos) > 1 || de.dir.angleTo(vers) > 0.004 || Math.abs(de.fov - w.fov) > 0.5 || Object.keys(but).some((k) => Math.abs(but[k] - de.m[k]) > 0.5);
    const a = [de.pos.x, de.pos.z], b = [w.pos.x, w.pos.z], route = bouge && !fige ? parcours(marche.chemin(a, b, marche.haut, 14) || [a, b]) : null, dir = V(0, 0, 0), sens = V(0, 0, 0);
    // sur un long trajet, on regarde où l'on va, sauf si cela obligeait à faire deux fois demi-tour
    const devant = (t) => { const [x0, z0] = route.en(t - 0.02), [x1, z1] = route.en(t + 0.02); return sens.set(x1 - x0, 0, z1 - z0).normalize(); };
    const tourne = !surTable(etat) && route && route.total > 190 && [0.15, 0.5, 0.85].every((t) => devant(t).dot(de.dir) > -0.25 && sens.dot(vers) > -0.25);
    oeil.pos.copy(de.pos); oeil.cible.copy(de.pos).addScaledVector(de.dir, de.r); regard.lacet = regard.tangage = 0;
    tour = surTable(etat) ? 'orbite' : 'tete';
    const saut = V(0, 0, 0);
    // Pour lire, garder les yeux sur le document et éviter un deuxième tour de salle.
    const duree = surTable(etat) ? Math.min(850, 280 + (route?.total || 0)) : Math.min(1750, 440 + (route?.total || 0) * 1.5 + de.dir.angleTo(vers) * 160);
    mouvoir('camera', bouge ? ms || duree : 0, (t) => {
      if (t === 1 || !route) { oeil.pos.copy(w.pos); oeil.cible.copy(w.cible); } else {
        const [x, z] = route.en(t), k = tourne ? Math.max(0, 1 - Math.abs(t - 0.45) / 0.45) : 0;
        saut.set(x, de.pos.y + (w.pos.y - de.pos.y) * t, z);
        dir.copy(de.dir).lerp(vers, t);
        if (dir.lengthSq() < 0.05) dir.addScaledVector(HAUT.clone().cross(de.dir), 0.5); // regards opposés : on tourne par le côté
        dir.normalize();
        if (k > 0) dir.lerp(devant(t).setY(-0.12), k * k * (3 - 2 * k) * 0.8).normalize();
        oeil.pos.copy(saut); oeil.cible.copy(saut).addScaledVector(dir, de.r + (loin - de.r) * t);
      }
      oeil.fov = de.fov + (w.fov - de.fov) * t; oeil.expo = de.expo + (w.expo - de.expo) * t; oeil.lit = de.lit + (w.lit - de.lit) * t;
      for (const k in but) marges[k] = de.m[k] + (but[k] - de.m[k]) * t;
      aussi?.(t);
    }, fin);
  }
  /** On n'est plus à la table : ce que l'on tenait n'y est plus, ce que l'on a mis de côté s'y étale. */
  function liberer(tenu = null) { installer(etat, { avant: tenu }); if (pose) debarrasser(); }
  function aller(e, { saut = false, marges: m } = {}) {
    const avant = etat;
    if (e.type === 'titre' && !e.arret) { // devant la travée désignée, ou celle d'où vient le volume que l'on repose
      const a = designee?.objet === e.objet ? designee.arret : enMain(avant) && travees(e.objet).has(placeDe(avant)) ? placeDe(avant) : null;
      if (a) e = { ...e, arret: a };
    }
    designee = null;
    const x = pieceDe(e), vue = regarder(), va = partager(e, saut);
    survol(null);
    arreter();
    if (m) Object.assign(but, vide, m);
    // un document pris à portée de main se repose de l'endroit où l'on était ; pris dans la liste, on revient devant son meuble. De la table, on revient toujours d'où l'on venait
    if (surTable(e) && !surTable(avant)) {
      const d = x || pupitre(e), p = d?.o.p || d?.o.pose, q = d && ARR[placeDe(e)].vise, pres = p && Math.hypot((p.length === 3 && d.o.g !== 'journal' ? p[2] : p[1]) - vue.pos.z, p[0] - vue.pos.x, (q[1] - vue.pos.y) * 0.5) < PORTEE + 60;
      retour = pres || e.type === 'table' ? { ...vue, lieu: e.type === 'table' ? arretDe(avant) : placeDe(e), fov: oeil.fov, expo: oeil.expo, libre: tour === 'libre' } : null;
    }
    etat = e;
    choisirTable(e);
    fige = reduit || saut;
    const vus = enVue.size ? [...enVue] : [];
    enVue.clear();
    if (e.type === 'titre' && e.objet.range === 'vrac') for (const y of piecesDe(e)) enVue.add(y);
    for (const y of new Set([...vus, ...enVue])) if (y !== sorti && y !== x) repos(y, 420);
    // ce que l'on consulte quitte sa place ; il y revient quand on s'éloigne
    if (sorti && sorti !== x) { const w = sorti; sorti = null; if (!gardes.has(w)) remettre(w); if (!surTable(e)) surSon(gardes.has(w) ? 'poser' : 'ranger', w.o.g === 'volume' ? 1 : 0.5); }
    if (x && sorti !== x && gardes.has(x)) { sorti = x; x.vu = true; } // il est déjà sur la table
    if (x && sorti !== x) {
      sorti = x; x.vu = true;
      const partir = () => { if (sorti === x) { x.present = false; ranger(x); } };
      if (surTable(avant)) { mouvements.delete(x); partir(); } else { surSon(x.o.g === 'volume' ? 'tirer' : x.o.g === 'numero' && x.objet.titre.chemise ? 'chemise' : 'fouiller', 1); tirer(x, x.o.g === 'volume' ? 11 : 6, 0.6, 360, partir); }
    } else if (!x && pupitre(e) && !surTable(avant)) surSon('fouiller', 1); // pris sous sa couverture
    // sur la table : ce que l'on prend en main passe devant, le reste se range à côté ; en s'en allant, on ne touche à rien avant d'être loin
    const la = enMain(e) && enTable(e), deLa = la ? deposes.place(la.cle) : null, tenu = surTable(avant) && enMain(avant) ? avant : null;
    if (surTable(e) || !surTable(avant)) installer(e, { avant: tenu, direct: fige });
    if (surTable(e)) { const q = poser(e, deLa); if (q) { const attend = surTable(avant) ? 0 : 160; mouvoir('pose', q.ms, q.pas, q.fin, q.courbe, attend); if (q.son) setTimeout(surSon, q.son === 'poser' || (q.son === 'revue' && !surTable(avant)) ? attend + 260 : attend, q.son, 1); } }
    const ici = !surTable(e) && surTable(avant) && retour?.lieu === arretDe(e) ? retour : null;
    if (!surTable(e)) retour = null;
    va(ici ? { pos: ici.pos, cible: ici.pos.clone().addScaledVector(ici.dir, ici.r), fov: ici.fov, expo: ici.expo, lit: 0 } : vueDe(e), () => { if (!surTable(etat)) { liberer(tenu); demander(); } if (ici && !surTable(etat)) partir(); detailler(); }); // une fois loin de la table, on la débarrasse
    lieu = surTable(e) ? null : lieuDe(e);
    if (e.type === 'coupure') devancer(e.objet);
    fige = reduit;
    demander();
  }

  // ---------------------------------------------------------------- marcher
  const marche = salle.marche;
  marche.explorer(ARR.salle.oeil[0], ARR.salle.oeil[2]);
  const touches = new Set(); // avant, arriere, gauche, droite, tourneG, tourneD, haut, bas
  const allure = { f: 0, l: 0, r: 0, p: 0 }; // vitesses : devant, de côté (cm/s), rotation, inclinaison (rad/s)
  let route = null, elan = 0, redresse = false, foulee = 0, lieu = 'salle', candidat = 'salle', depuis = 0;
  const enMarche = () => Boolean(route || touches.size || elan || allure.f || allure.l || allure.r || allure.p);
  function arreter() { touches.clear(); route = null; elan = 0; allure.f = allure.l = allure.r = allure.p = 0; }
  /** Quitte un arrêt : le regard part d'où il est ; le corps se redresse en marchant. */
  function partir() {
    if (tour === 'libre' && !mouvements.has('camera')) return;
    const { pos, dir } = regarder(), h = Math.hypot(dir.x, dir.z) || 1;
    if (pose) liberer();
    mouvements.delete('camera'); Object.assign(marges, but);
    oeil.pos.copy(pos); oeil.cible.set(pos.x + (dir.x / h) * 200, pos.y, pos.z + (dir.z / h) * 200);
    regard.lacet = 0; regard.tangage = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));
    redresse = regard.tangage < -0.2; tour = 'libre';
  }
  /** L'œil s'habitue à la pénombre des travées : la clarté se règle d'après les arrêts voisins. */
  function clarteEn(x, z) { let s = 0, w = 0; for (const [k, a] of Object.entries(ARR)) { const p = 1 / ((a.oeil[0] - x) ** 2 + (a.oeil[2] - z) ** 2 + 900) ** 1.5; s += p * Math.max(0.75, A.oeil[k] || 1); w += p; } return s / w; } // sous la lampe, l'œil se ferme un peu ; pas au point d'éteindre la salle derrière soi
  function avancerCorps(dt) {
    const oui = (k) => (touches.has(k) ? 1 : 0), veut = { f: (oui('avant') - oui('arriere')) * 138, l: (oui('droite') - oui('gauche')) * 112, r: (oui('tourneG') - oui('tourneD')) * 1.55, p: (oui('haut') - oui('bas')) * 0.95 };
    if (!enMarche()) return false;
    if (surTable(etat)) { arreter(); return false; }
    const vite = 1 - Math.exp(-dt / 0.10);
    for (const k in veut) { allure[k] += (veut[k] - allure[k]) * vite; if (!veut[k] && Math.abs(allure[k]) < (k === 'f' || k === 'l' ? 1.5 : 0.015)) allure[k] = 0; }
    regard.lacet += allure.r * dt; regard.tangage = Math.max(-1.25, Math.min(1.1, regard.tangage + allure.p * dt));
    if (allure.p) redresse = false;
    const { dir } = regarder(), h = Math.hypot(dir.x, dir.z) || 1, fx = dir.x / h, fz = dir.z / h, saut = elan * (1 - Math.exp(-dt / 0.13));
    elan = Math.abs(elan - saut) < 0.4 ? 0 : elan - saut;
    let dx = fx * (allure.f * dt + saut) - fz * allure.l * dt, dz = fz * (allure.f * dt + saut) + fx * allure.l * dt;
    const p = { x: oeil.pos.x, z: oeil.pos.z };
    if (route) {
      if (veut.f || veut.l || elan) route = null; else {
        const reste = route.c.total - route.d;
        route.v = Math.min(route.v + 420 * dt, 172, 14 + Math.sqrt(2 * 230 * Math.max(0, reste)));
        route.d += route.v * dt;
        const [x, z] = route.c.en(route.d / Math.max(1, route.c.total));
        dx = x - p.x; dz = z - p.z;
        if (route.d >= route.c.total) route = null;
      }
    }
    const x0 = p.x, z0 = p.z;
    if (dx || dz) marche.avancer(p, dx, dz);
    const mx = p.x - x0, mz = p.z - z0, fait = Math.hypot(mx, mz), k = 1 - Math.exp(-fait / 34), dy = (DEBOUT - oeil.pos.y) * k;
    oeil.pos.x += mx; oeil.pos.z += mz; oeil.pos.y += dy; oeil.cible.x += mx; oeil.cible.z += mz; oeil.cible.y += dy;
    oeil.fov += (champ(CHAMP) - oeil.fov) * k; oeil.expo += (clarteEn(p.x, p.z) - oeil.expo) * (1 - Math.exp(-dt / 0.35)); oeil.lit *= Math.exp(-dt / 0.35);
    if (redresse) { regard.tangage += (-0.12 - regard.tangage) * k * 0.7; if (regard.tangage > -0.14) redresse = false; }
    foulee += fait; if (foulee > 64) { foulee = 0; surSon('pas', Math.min(1.2, 0.55 + fait / Math.max(dt, 1e-3) / 260)); }
    situer();
    return true;
  }
  const PAR_ARRET = new Map(modele.periodiques.map((P) => [P.arret, P]));
  // les meubles que la salle délimite elle-même : ce que l'on y trouve, et d'où on le regarde. Un chariot, une échelle ne mènent nulle part
  const ZONES = (J.zones || LIEU.zones || []).map((q) => ({ ...q, e: modele.cles.get(q.cle) || null }));
  const lieuDe = (e) => (ZONES.length && e.type === 'titre' && travees(e.objet).size ? `${arretDe(e)}|${e.objet.id}` : arretDe(e)); // deux titres se partagent parfois une travée
  const LIEUX = Object.entries(ARR).filter(([k]) => k !== 'salle' && k !== 'table').map(([k, a]) => ({ k, x: a.vise[0], z: a.vise[2], r: k.startsWith('titre-') ? 235 : 150, e: PAR_ARRET.has(k) ? { type: 'periodique', objet: PAR_ARRET.get(k) } : modele.cles.get(k) })).filter((p) => p.e && !(ZONES.length && p.k.startsWith('titre-')));
  for (const q of ZONES) if (q.e?.type === 'titre' && ARR[q.arret]) { // les tablettes d'un titre dans une travée : un seul lieu, dont le regard dit s'il est en haut ou en bas
    const k = `${q.arret}|${q.e.objet.id}`, v = (q.x[1] - q.x[0]) * (q.y[1] - q.y[0]); let p = LIEUX.find((l) => l.k === k);
    if (!p) LIEUX.push(p = { k, x: 0, y: 0, z: 0, v: 0, r: 235, e: { ...q.e, arret: q.arret } });
    for (const c of ['x', 'y', 'z']) p[c] = (p[c] * p.v + ((q[c][0] + q[c][1]) / 2) * v) / (p.v + v);
    p.v += v;
  }
  /** De quoi l'on est assez près, en marchant, pour que ce soit là que l'on est. */
  function situer(net = false) {
    const { pos, dir } = regarder(), h = Math.hypot(dir.x, dir.z) || 1;
    let mieux = null, force = 0;
    for (const p of LIEUX) {
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz), c = (dx * dir.x + dz * dir.z) / (d * h), s = c < 0.3 ? 0 : (1 - d / p.r) * (0.4 + 0.6 * c) + (p.k === lieu ? 0.08 : 0) - (p.y ? Math.abs(pos.y + (dir.y / h) * d - p.y) / 500 : 0);
      if (d < p.r && s > force) { force = s; mieux = p; }
    }
    const k = mieux?.k || 'salle', t = performance.now();
    if (k !== candidat) { candidat = k; depuis = t; }
    if (k === lieu || (!net && t - depuis < 260)) return;
    const avant = etat; lieu = k; etat = mieux ? { ...mieux.e } : { type: 'salle' };
    if (enVue.size) { const l = [...enVue]; enVue.clear(); for (const y of l) if (y !== sorti) repos(y, 420); }
    if (etat.type !== avant.type || etat.objet !== avant.objet) surLieu(etat); // d'une travée à l'autre d'un même titre, la fiche reste la sienne
  }
  /** Se rendre à pied en un point du sol ; vrai si l'on peut s'en approcher. */
  function marcherVers(x, z, rayon = 60) {
    const b = marche.proche(x, z, rayon);
    if (!b) return false;
    partir(); arreter();
    if (reduit) { oeil.cible.x += b[0] - oeil.pos.x; oeil.cible.z += b[1] - oeil.pos.z; oeil.cible.y += DEBOUT - oeil.pos.y; oeil.pos.set(b[0], DEBOUT, b[1]); oeil.fov = champ(CHAMP); oeil.expo = clarteEn(...b); if (redresse) regard.tangage = -0.12; redresse = false; situer(true); demander(); return true; }
    const a = [oeil.pos.x, oeil.pos.z], l = marche.chemin(a, b);
    if (!l) return false;
    route = { c: parcours(l), d: 0, v: 40 };
    montrer(b[0], b[1], 0.8);
    demander();
    return true;
  }
  // un anneau clair dit où l'on se rendra
  const repere = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { uK: { value: 0 }, uL: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec2 vU; uniform float uK, uL; void main() { float r = length( vU ), f = fwidth( r ) * 1.2; float a = smoothstep( 0.80 - f, 0.80 + f, r ) * ( 1.0 - smoothstep( 0.93 - f, 0.93 + f, r ) ) + 0.7 * ( 1.0 - smoothstep( 0.10 - f, 0.10 + f, r ) ); vec3 c = vec3( 1.0, 0.93, 0.80 ) * uL; gl_FragColor = vec4( c / ( 1.0 + uL ), min( a, 1.0 ) * uK ); }',
  }));
  repere.name = 'repere'; repere.rotation.x = -Math.PI / 2; repere.scale.setScalar(30); repere.visible = false; repere.renderOrder = 5;
  monde.add(repere);
  function montrer(x, z, k) { const u = repere.material.uniforms; repere.position.set(x, 0.5, z); repere.visible = true; u.uL.value = 1.6 / (A.expo * oeil.expo); u.uK.value = k; }
  function cacherRepere() { if (repere.visible && !route) { repere.visible = false; demander(); } }

  // ---------------------------------------------------------------- survol et choix
  let survole = null;
  /** Sur la table, le signet désigné se soulève et s'avance. Celui de la page ouverte reste clair. */
  function soulever(c, v) {
    const s = pose.signets, i = c.rang, de = s.leve[i];
    s.eclairer(i, v || (etat.type === 'coupure' && etat.objet === c) ? 1 : 0);
    mouvoir(`signet-${i}`, v ? 180 : 260, (t) => { if (pose?.signets === s) s.soulever(i, de + (v - de) * t); }, null, sortie);
  }
  /** Le numéro désigné, s'il est sur la table : celui que l'on regarde, ou le dessus d'une pile. */
  const surPile = (c) => (pose?.type === 'numero' && surTable(etat) && (c.type === 'une' || c.type === 'numero') ? pose.pieces.find((p) => p.n === c.objet) : null);
  const lever = (p, v, ms) => { const d = p.leve; mouvoir(p, ms, (t) => { p.leve = d + (v - d) * t; if (!mouvements.has('pose')) p.placer(); }, null, sortie); };
  /** Les documents de la table que l'on désigne : un seul, quand ils sont étalés devant soi ; tous, de loin ou à côté de ce que l'on tient. */
  const surLaTable = (c) => (c.type === 'table' ? deposes.tous() : etat.type === 'table' ? [deposes.objet(c.document?.cle || c.objet?.f)].filter(Boolean) : []);
  const leverTous = (c, v, ms) => { for (const p of surLaTable(c)) { const d = p.leve; mouvoir(p, ms, (t) => { p.leve = d + (v - d) * t; if (!mouvements.has('deposes')) p.placer(); }, null, sortie); } };
  /** cible : { type, objet, … } ou null. Rend visible ce qui est désigné, par la souris comme par la liste. */
  function survol(c) {
    if (c?.type === 'sol') { if (!route) { montrer(c.x, c.z, 0.62); demander(); } c = null; } else cacherRepere();
    if (survole && c && survole.type === c.type && survole.objet === c.objet && survole.arret === c.arret) return;
    if (!survole && !c) return;
    if (survole) {
      const p = surPile(survole);
      leverTous(survole, 0, 200);
      if (p) lever(p, 0, 170); else if (survole.type !== 'une' && etat.type !== 'table') {
        for (const x of piecesDe(survole)) if (x !== sorti) repos(x);
        const o = survole.objet;
        if (survole.type === 'coupure' && pose?.signets && pieceDe(survole) === sorti) soulever(o, 0);
      }
    }
    survole = c;
    if (c && c.type !== 'rien') {
      const p = surPile(c);
      if (!etat.pres) leverTous(c, c.type === 'table' ? 0.6 : c.type === 'depose' ? 1 : 2.4, 190); // désigné par la liste, sans pointeur dessus, il se soulève plus haut
      if (p) { if (!etat.pres) lever(p, 1, 180); } else if (c.type !== 'une' && etat.type !== 'table') {
        const l = piecesDe(c), seul = l.length < 2;
        for (const x of l) if (x !== sorti) tirer(x, seul ? 1 : 0.55, seul ? 0.7 : 0.45);
        if (c.type === 'coupure' && pose?.signets && l[0] === sorti) soulever(c.objet, 1);
      }
    }
    demander();
  }

  const rayon = new T.Ray();
  function tracer(x, y) {
    const r = canevas.getBoundingClientRect();
    rayon.origin.copy(camera.position);
    rayon.direction.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
  }
  // le meuble d'un périodique : ce qui entoure ses numéros
  const autour = ZONES.length ? [] : modele.periodiques.map((P) => { const p = P.numeros.filter((n) => n.dessin !== undefined && !n.coin).map((n) => J.objets[n.dessin].p), m = (i) => p.reduce((s, q) => s + q[i], 0) / p.length; return { P, cx: m(0), cz: m(2), bas: Math.max(...p.map((q) => q[1])) + 44 }; });
  /** Ce que veut dire un point touché dans la salle. À portée de main, on prend ; plus loin, on s'approche. */
  function reconnaitre(q) {
    const loin = q.d > PORTEE;
    if (q.objet >= 0) {
      const { o, objet: m, note } = objets[q.objet];
      if (note?.quoi === 'disque') return loin && etat.objet !== note.coin ? { type: 'coin', objet: note.coin } : { type: 'papier', objet: note };
      if (!m) { const t = note && modele.cles.get(`titre-${note.titre}`)?.objet; return !note ? { type: 'rien' } : loin && t && (etat.objet !== t || o.a !== arretDe(etat)) ? { type: 'titre', objet: t, ...(ARR[o.a] ? { arret: o.a } : {}) } : { type: 'papier', objet: note }; }
      if (o.g === 'volume') {
        if (loin && (etat.type !== 'titre' || etat.objet !== m.titre || (ARR[o.a] && o.a !== arretDe(etat)))) return { type: 'titre', objet: m.titre, ...(ARR[o.a] ? { arret: o.a } : {}) };
        if (q.m !== 'bleu') return { type: 'volume', objet: m };
        // chaque signet porte son rang dans les coordonnées de sa texture : une bande de trois centimètres chacun
        return { type: 'coupure', objet: modele.cles.get(o.signets[Math.floor(salle.forme.attributes.uv.getY(q.s) / 3 + 1e-3)])?.objet || m.coupures[0] };
      }
      if (o.g === 'numero') { // au pupitre de son titre, ou exposé dans un coin de la salle : de loin, c'est là que l'on va
        const ou = modele.cles.get(o.coin) || { type: 'periodique', objet: m.titre };
        return !loin || etat.objet === ou.objet ? { type: 'numero', objet: m } : { ...ou };
      }
      const { tas } = m.exemplaire;
      return !loin || (etat.type === 'tas' && etat.objet === tas) ? { type: 'coupure', objet: m.exemplaire.coupures[0] } : { type: 'tas', objet: tas };
    }
    for (const o of J.notes || []) if ((!loin || (LIEU.papiers && etat.objet?.id === LIEU.papiers[o.quoi])) && touche.fromArray(o.p).distanceTo(q.p) < o.r) return { type: 'papier', objet: o };
    const { x, y, z } = q.p, versSol = (r) => { const b = marche.proche(x, z, r); return b && Math.hypot(b[0] - oeil.pos.x, b[1] - oeil.pos.z) > 16 ? { type: 'sol', x: b[0], z: b[1] } : null; };
    if (q.m === 'mur') return y > HAUTEUR - 50 ? null : versSol(y < 1 ? 55 : 95);
    if (ZONES.length) { // le meuble devant lequel on est déjà ne mène nulle part ; une autre travée du même titre, si
      const q_ = zoneDe(ZONES, [x, y, z]), e = q_?.e;
      if (e) return etat.objet === e.objet && (e.type !== 'titre' || !ARR[q_.arret] || (q_.arret === arretDe(etat) && !loin)) ? { type: 'rien' } : { ...e, ...(ARR[q_.arret] ? { arret: q_.arret } : {}) };
      return (loin && versSol(95)) || { type: 'rien' };
    }
    if (LIEU.meubles && x < LIEU.meubles.x) for (const [cle, a, b] of LIEU.meubles.liste) if (z > a && z < b) { const t = modele.cles.get(cle).objet; return etat.objet === t && !loin ? { type: 'rien' } : { type: 'titre', objet: t }; }
    for (const { P, cx, cz, bas } of autour) if (Math.hypot(x - cx, z - cz) < 33 && y < bas) return etat.objet === P ? { type: 'rien' } : { type: 'periodique', objet: P };
    for (const K of modele.coins) { const q_ = K.zone; if (x > q_.x[0] && x < q_.x[1] && y > q_.y[0] && y < q_.y[1] && z > q_.z[0] && z < q_.z[1]) return etat.objet === K ? { type: 'rien' } : { type: 'coin', objet: K }; }
    for (const t of modele.tas) { const a = ARR[t.id].vise, d = Math.hypot(x - a[0], z - a[2]); if (d < 30 && y < a[1] + 26) return etat.objet === t ? { type: 'rien' } : { type: 'tas', objet: t }; }
    return (loin && versSol(95)) || { type: 'rien' };
  }
  const boite = new T.Box3(), touche = V(0, 0, 0), I = LIEU.interrupteur, LIBRE = LIEU.plateau;
  /** La distance d'une boîte { c : son milieu, h : sa demi-taille }, le long du rayon ; l'infini s'il passe à côté. */
  const jusqua = (z) => (rayon.intersectBox(boite.set(z.c.clone().sub(z.h), z.c.clone().add(z.h)), touche) ? touche.distanceTo(rayon.origin) : Infinity);
  /** De la salle, on désigne la table de lecture par sa place libre, ou par ce que l'on y a mis de côté. */
  function versTable({ d, p }) {
    if (Math.abs(p.y - POSTE.y) < 1.5 && p.x - POSTE.x > LIBRE.x[0] && p.x - POSTE.x < LIBRE.x[1] && Math.abs(p.z - POSTE.z) < LIBRE.z[1]) return true;
    return deposes.boites().some((b) => jusqua({ c: V(...b.centre).add(POSTE), h: V(...b.demi) }) < d);
  }
  function viser(x, y) {
    if (surTable(etat)) {
      // un signet est étroit : on regarde aussi juste à côté du pointeur
      let direct = null;
      for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 6], [0, -6]]) {
        tracer(x + dx, y + dy);
        const s = pose?.signets?.toucher(touche.copy(rayon.origin).sub(POSTE).sub(table.pris.position), rayon.direction);
        let mieux = null, d = Infinity;
        for (const z of zones) { const e = jusqua(z); if (e < d) { d = e; mieux = z; } }
        if (s && s.d < d + 1) return { type: 'coupure', objet: s.objet }; // ce qui dépasse du papier, pas ce qui y est pris
        if (mieux && !(dx || dy)) direct = { type: mieux.type, objet: mieux.objet, sens: mieux.sens, document: mieux.document };
      }
      return etat.pres && direct?.type === 'tourner' ? { type: 'une', objet: etat.objet } : direct; // de près, toucher le reste de la page la montre à nouveau en entier
    }
    tracer(x, y);
    const la = salle.toucher(rayon);
    if (I && la.p.z > I.z && Math.hypot(la.p.x - I.x, la.p.y - I.y) < I.r) return { type: 'lumiere' };
    if (versTable(la)) return { type: 'table', objet: modele.table };
    const c = reconnaitre(la);
    if (c?.type === 'volume') for (const [dx, dy] of [[5, 0], [-5, 0]]) { tracer(x + dx, y + dy); const q = salle.toucher(rayon); if (q.m === 'bleu' && q.objet >= 0) return reconnaitre(q); }
    return c;
  }

  /** Un doigt est plus large qu'un signet : autour de lui, le repère bleu le plus proche l'emporte. */
  function viserAuDoigt(x, y) {
    if (!surTable(etat)) for (const r of [0, 7, 14]) for (let i = 0; i < (r ? 8 : 1); i++) {
      tracer(x + r * Math.cos((i * Math.PI) / 4), y + r * Math.sin((i * Math.PI) / 4));
      const q = salle.toucher(rayon);
      if (q.m === 'bleu' && q.objet >= 0 && objets[q.objet].o.g !== 'volume') return reconnaitre(q);
    }
    return viser(x, y);
  }

  let appui = null, dernier = null;
  // un doigt fait glisser ; deux doigts qui s'écartent approchent la page, qui se rapprochent la rendent entière
  const doigts = new Map();
  let pince = 0;
  /** S'approche de ce que l'on a devant soi, ou s'en éloigne ; sur la table, du document qui est là. */
  function approcherDe(x, y) {
    if (etat.type !== 'table' || etat.pres) { surChoix({ type: 'une', objet: etat.objet }); return; }
    const c = viser(x, y); if (c?.type === 'depose') surChoix(c);
  }
  const ecart = () => { const [a, b] = [...doigts.values()]; return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); };
  const surMouvement = (e) => {
    if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pince) {
      const k = ecart() / pince;
      if (dePres(etat) && (etat.pres ? k < 0.84 : k > 1.19)) { const [a, b] = [...doigts.values()]; pince = ecart(); approcherDe((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      return;
    }
    if (appui) {
      if (e.pointerId !== appui.id) return;
      const dx = e.clientX - appui.x, dy = e.clientY - appui.y;
      if (!appui.glisse && Math.hypot(dx, dy) > 7) { appui.glisse = true; survol(null); surSurvol(null); canevas.style.cursor = 'grabbing'; }
      if (appui.glisse) {
        const k = (oeil.fov * Math.PI) / 180 / Math.max(300, haut), ax = e.clientX - appui.px, ay = e.clientY - appui.py;
        appui.px = e.clientX; appui.py = e.clientY;
        if (etat.pres) glisser(ax, ay); else if (tour === 'orbite') { regard.lacet = Math.max(-0.45, Math.min(0.45, regard.lacet + ax * 0.0028)); regard.tangage = Math.max(-0.22, Math.min(0.22, regard.tangage + ay * 0.0028)); } else {
          // le point saisi reste sous le doigt ; on peut faire un tour complet, mais pas se renverser
          const p = Math.asin(regarder().dir.y);
          regard.lacet += ax * k; regard.tangage += Math.max(-1.25 - p, Math.min(1.1 - p, ay * k)); redresse = false;
          if (tour === 'libre' || Math.abs(regard.lacet) > 0.5) { partir(); redresse = false; situer(); }
        }
        demander();
      }
      return;
    }
    if (e.pointerType === 'touch') return;
    dernier = e;
    if (!reduit && qualite === 1) {
      const r = canevas.getBoundingClientRect();
      tete.versX = ((e.clientX - r.left) / r.width) * 2 - 1; tete.versY = 1 - ((e.clientY - r.top) / r.height) * 2;
      demander();
    }
    if (surMouvement.attente) return;
    surMouvement.attente = requestAnimationFrame(() => {
      surMouvement.attente = 0;
      survoler();
    });
  };
  /** Ce qui est sous la souris, maintenant. */
  function survoler() {
    const p = central ? centre() : dernier && [dernier.clientX, dernier.clientY];
    if (!p || appui || mouvements.has('camera') || enMarche() || (central && surTable(etat))) return;
    const c = viser(...p), rien = !c || c.type === 'rien';
    survol(rien ? null : c); canevas.style.cursor = rien ? 'grab' : 'pointer';
    surSurvol(rien || c.type === 'sol' ? null : c, ...p);
  }
  // au clavier, on désigne ce qui est au centre de l'image
  let central = false;
  const centre = () => { const r = canevas.getBoundingClientRect(), [l, h] = libre(marges); return [r.left + marges.g + l / 2, r.top + marges.h + h / 2]; };
  function choisir(c) {
    surSurvol(null);
    if (c?.type === 'sol') { marcherVers(c.x, c.z); return; }
    if (!c) return;
    if (c.type === 'titre' && etat.type === 'titre' && c.objet === etat.objet && c.arret) { aller({ ...etat, arret: c.arret }); return; } // la page est déjà sur ce titre : seule la place change
    designee = c.arret ? c : null;
    surChoix(c);
  }
  const surAppui = (e) => {
    if (e.button) return;
    canevas.setPointerCapture(e.pointerId);
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    if (doigts.size > 1) { appui = null; pince = doigts.size === 2 ? ecart() : 0; return; }
    appui = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, glisse: false };
  };
  const surLacher = (e) => {
    doigts.delete(e.pointerId);
    if (doigts.size < 2) pince = 0;
    const a = appui; appui = null;
    if (!a || a.glisse || e.type === 'pointercancel') { canevas.style.cursor = 'grab'; if (a?.glisse && tour === 'libre') situer(true); return; }
    choisir((e.pointerType === 'touch' ? viserAuDoigt : viser)(e.clientX, e.clientY));
  };
  const surMolette = (e) => {
    if (e.ctrlKey) return; // Ctrl + molette reste au navigateur
    if (!molette && !etat.pres) return; // dans un bloc, la molette fait défiler la page autour, sauf quand on parcourt une page de près
    if (surTable(etat)) {
      // une page s'approche d'un cran de molette, puis défile
      if (!dePres(etat)) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 20 : 1;
      if (etat.pres) glisser(-e.deltaX * k, -e.deltaY * k); else if (e.deltaY < 0 && !mouvements.has('camera')) approcherDe(e.clientX, e.clientY);
      return;
    }
    e.preventDefault();
    if (reduit) return;
    partir(); route = null; survol(null); surSurvol(null);
    elan = Math.max(-150, Math.min(150, elan - Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 20 : 1))) * 0.5));
    demander();
  };
  const surSortie = () => { dernier = null; tete.versX = tete.versY = 0; demander(); if (!appui) { survol(null); surSurvol(null); } };
  canevas.addEventListener('pointermove', surMouvement);
  canevas.addEventListener('pointerdown', surAppui);
  canevas.addEventListener('pointerup', surLacher);
  canevas.addEventListener('pointercancel', surLacher);
  canevas.addEventListener('pointerleave', surSortie);
  canevas.addEventListener('wheel', surMolette, { passive: false });

  // ---------------------------------------------------------------- lumière du jour, lumière du soir
  const reflets = new T.PMREMGenerator(moteur);
  let env = null;
  let fondu = 1; // quand la lumière change, l'œil met un instant à s'y faire
  let demandee = '';
  async function mettreAmbiance(nom, vif = false) {
    demandee = nom;
    await salle.lire(nom);
    if (demandee !== nom) return; // une autre lumière a été demandée entre-temps
    const f = tirage.fin.uniforms;
    A = ambianceDe(nom);
    salle.eclairer(nom);
    commun.uAmb.value.set(...A.amb); commun.uPic.value.set(...A.pic); commun.uSoleil.value.set(...A.soleil); commun.uJeu.value.set(...A.jeu);
    f.forceHalo.value = A.halo; f.voile.value = A.voile; tirage.seuil = A.seuil;
    salle.matieres.dehors.uniforms.uCiel.value.set(...A.ciel); salle.allumer(A);
    salle.matieres.bleu.uniforms.uEmet.value = A.bleu; table.bleu.uniforms.uEmet.value = A.bleuTable;
    oeil.expo = tour === 'libre' ? clarteEn(oeil.pos.x, oeil.pos.z) : A.oeil[arretDe(etat)] || 1;
    // ce que renvoient les surfaces satinées : la salle elle-même, vue du milieu de l'allée
    salle.ombrer(camera); ombreAFaire = false;
    commun.uBrut.value = 1; commun.uCube.value = null; commun.uEnv.value = 0; table.groupe.visible = false; sol.uReflet.value = null; commun.uOeil.value.copy(commun.uEnvLieu.value);
    const neuf = reflets.fromScene(monde, 0, 2, portee - 100, { size: 128, position: commun.uEnvLieu.value.clone() });
    env?.dispose(); env = neuf;
    commun.uCube.value = env.texture; commun.uCubeN.value = env.texture.mipmaps.length - 1; commun.uEnv.value = 1; commun.uBrut.value = 0; table.groupe.visible = true; sol.uReflet.value = miroir.texture;
    if (!vif) mouvoir('fondu', 900, (t) => { fondu = 0.35 + 0.65 * t; }, null, sortie);
    demander();
  }

  // ---------------------------------------------------------------- dessin, seulement quand quelque chose change
  /** Règle le tirage pour un œil : lit, de 0 quand il regarde la salle, à 1 quand il lit de près ; ou, ce qu'il regarde.
   *  De près, il se fait à la lumière de la page : loin de la lampe comme juste dessous, elle se lit presque aussi bien que là où l'on tient un document en main. */
  function developper(lit, ou) {
    const { expo, courbe, blanc } = tirage.fin.uniforms, pres = { expo: 1, courbe: A.courbe, blanc: A.blanc, ...A.lire }, vers = (a, b) => a + (b - a) * lit;
    const fait = Math.min(1, lit * 2) * (Math.min(5, Math.max(0.35, (salle.clarteA(POSTE.x, POSTE.z) / salle.clarteA(ou.x, ou.z)) ** 0.9)) - 1);
    expo.value = A.expo * oeil.expo * fondu * vers(1, pres.expo) * (1 + fait);
    courbe.value.fromArray(A.courbe.map((x, i) => vers(x, pres.courbe[i]))); blanc.value.fromArray(A.blanc.map((x, i) => vers(x, pres.blanc[i])));
  }
  function dessiner() {
    placerCamera();
    const vues = decouper(), x = temoin ? partage() : 0;
    if (x !== coupe) { coupe = x; surPartage(x); }
    if (ombreAFaire) { salle.ombrer(camera); ombreAFaire = false; }
    commun.uGraine.value = prises;
    // chaque prise vise un peu à côté de la précédente : leur moyenne lisse les bords et les ombres
    if (prises) for (const { cam } of vues) { const e = cam.projectionMatrix.elements; e[8] += ((suiteDe(prises, 2) - 0.5) * 2) / L; e[9] += ((suiteDe(prises, 3) - 0.5) * 2) / H; }
    if (prises % 4 === 0 && !surTable(etat)) {
      // le sol ciré : la salle dessinée une seconde fois, à l'envers
      salle.groupe.scale.y = -1; salle.groupe.updateMatrixWorld(true); salle.sol.visible = table.groupe.visible = false; const anneau = repere.visible; repere.visible = false;
      commun.uMiroir.value.set(1, -1, 1); commun.uOeil.value.copy(camera.position).multiply(commun.uMiroir.value);
      moteur.setRenderTarget(miroir); moteur.clear(); moteur.render(monde, camera);
      salle.groupe.scale.y = 1; salle.groupe.updateMatrixWorld(true); salle.sol.visible = table.groupe.visible = true; repere.visible = anneau; commun.uMiroir.value.set(1, 1, 1);
    }
    tirage.rendre(monde, vues, prises);
    for (const { cam } of vues) cam.updateProjectionMatrix();
    prises++;
  }
  // si l'ordinateur peine pendant un mouvement, l'image perd en finesse ; elle la retrouve dès que tout s'arrête
  let qualite = 1, lentes = 0, precedente = 0, nettete = 0, suivait = false;
  function image(t) {
    demande = 0;
    const dt = t - precedente; precedente = t;
    const ex = tete.versX - tete.x, ey = tete.versY - tete.y, suit = Math.abs(ex) + Math.abs(ey) > 0.003, k = suit ? 1 - Math.exp(-(dt > 100 ? 16 : dt) / 170) : 1;
    tete.x += ex * k; tete.y += ey * k;
    if (suivait && !suit) requestAnimationFrame(survoler); // la tête s'arrête : ce qui est sous le pointeur a pu changer
    suivait = suit;
    const marchait = enMarche(), pieds = avancerCorps(Math.min(50, dt > 100 ? 16 : dt) / 1000);
    if (marchait && !enMarche()) { cacherRepere(); situer(true); requestAnimationFrame(survoler); }
    // seuls les grands mouvements comptent : un volume qui s'avance sous la souris ne brouille pas toute l'image
    const grand = pieds || mouvements.has('camera') || mouvements.has('pose') || suit || Boolean(appui?.glisse) || performance.now() - glissee < 120, bouge = grand || mouvements.size > 0 || sale;
    if (grand && dt < 400) lentes = Math.max(0, lentes + (dt > 34 ? 1 : -1)); else lentes = 0;
    if (lentes > 9 && qualite > 0.5) { qualite *= 0.75; lentes = 0; tete.versX = tete.versY = 0; } // et la tête ne suit plus la souris
    if (grand && actuelleQ !== qualite) tailler(qualite);
    if (bouge) prises = 0;
    sale = false;
    avancer(t);
    dessiner();
    clearTimeout(nettete);
    if (grand || mouvements.size || sale || enMarche()) planifier();
    else if (actuelleQ < 1) nettete = setTimeout(() => { tailler(1); planifier(); }, 160);
    else if (prises < PRISES) planifier();
  }
  function planifier() { demande ||= requestAnimationFrame(image); }
  function demander() { sale = true; planifier(); }

  function dimensionner(l, h, d, m) {
    large = Math.max(1, l); haut = Math.max(1, h); densite = d;
    if (m) Object.assign(but, vide, m);
    tailler();
    mouvements.delete('camera'); rendreCalque();
    Object.assign(marges, but);
    if (pose && !surTable(etat)) debarrasser();
    installer(etat, { direct: true });
    if (tour === 'libre') oeil.fov = champ(CHAMP); else Object.assign(oeil, vueDe(etat));
    if (temoin) Object.assign(temoin, vueTemoin());
    detailler();
    demander();
  }
  /** La fiche s'ouvre ou se ferme : on se recadre sans changer de place. e : où l'on est, si la page a changé d'avis sur le document à garder sous les yeux. */
  function recadrer(m, e = etat) {
    const va = partager(e);
    etat = e; Object.assign(but, vide, m);
    if (surTable(etat)) { installer(etat); va(vueDe(etat), detailler); } else {
      const de = { ...marges }, f0 = oeil.fov, f1 = tour === 'libre' ? champ(CHAMP) : vueDe(etat).fov;
      mouvoir('marges', 320, (t) => { for (const k in but) marges[k] = de[k] + (but[k] - de[k]) * t; if (!enMarche() && !mouvements.has('camera')) oeil.fov = f0 + (f1 - f0) * t; });
    }
  }

  // ---------------------------------------------------------------- derniers préparatifs
  // les programmes se compilent un à un, en arrière-plan ; la page n'attend jamais la carte graphique
  await souffler();
  choisirTable(etat); installer(etat, { direct: true }); // ce que l'on avait mis de côté lors d'une autre visite
  await souffler();
  const aCompiler = [], prevus = new Set();
  const prevoir = (o, matieres, s) => { const m = matieres.filter((x) => x && !prevus.has(x)); m.forEach((x) => prevus.add(x)); if (m.length) aCompiler.push([o, s, m]); };
  monde.add(table.amorce);
  monde.traverse((o) => { if (o.isMesh) prevoir(o, [].concat(o.material), monde); });
  prevoir(salle.portee, [salle.portee.material.find((m) => m.visible)]);
  for (const m of [reflets._ggxMaterial, reflets._integrationMaterial]) if (m && reflets._boxMesh) prevoir(reflets._boxMesh, [m]);
  for (const m of [tirage.ajoute, tirage.descend, tirage.monte, tirage.fin]) prevoir(tirage.quad, [m]);
  for (const [o, s, m] of aCompiler) { const avant = o.material; if (!s) o.material = m[0]; moteur.compile(o, camera, s); o.material = avant; await souffler(); }
  monde.remove(table.amorce);
  const { programs } = moteur.info, gl = moteur.getContext();
  while (!gl.isContextLost() && programs.some((p) => !p.isReady())) await new Promise((f) => setTimeout(f, 20));
  for (const p of programs) { p.getUniforms(); await souffler(); }
  for (const t of [...Object.values(salle.img), ...salle.planches.map((p) => p.texture)]) { moteur.initTexture(t); await souffler(); }
  Object.assign(oeil, vueDe(etat));
  placerCamera();
  await mettreAmbiance(ambiance, true);
  await souffler(0);
  return {
    tirage, deposes, aller, survol, viserAuDoigt, dimensionner, recadrer, demander, dessiner, mettreAmbiance, camera, oeil, moteur, mouvements, salle, objets, commun, viser, marche, marcherVers, arreter, regarder, glisser, glisserTemoin,
    /** L'index est revenu. Refaire les pages sur place, sans changer de document ni d'adresse. */
    reprendreImages() {
      reprendreCoupures();
      deposes.reprendreImages();
      if (etat.type === 'coupure' || etat.type === 'numero') { debarrasser(); aller(etat, { saut: true }); }
      else { detailler(); demander(); }
    },
    /** Tient ou relâche une commande de marche : avant, arriere, gauche, droite, tourneG, tourneD, haut, bas. Faux si l'on a un document en main. */
    marcher(nom, oui = true) {
      if (surTable(etat)) return false;
      if (!oui) { touches.delete(nom); return true; }
      if (reduit && !AXES[nom]) { partir(); regard.lacet += { tourneG: 1, tourneD: -1 }[nom] * (Math.PI / 6) || 0; regard.tangage = Math.max(-1.25, Math.min(1.1, regard.tangage + ({ haut: 1, bas: -1 }[nom] * 0.25 || 0))); redresse = false; situer(true); demander(); requestAnimationFrame(survoler); return true; }
      if (reduit) { const { dir } = regarder(), h = Math.hypot(dir.x, dir.z) || 1, [f, l] = AXES[nom], p = { x: oeil.pos.x, z: oeil.pos.z }; marche.avancer(p, ((dir.x * f - dir.z * l) / h) * 45, ((dir.z * f + dir.x * l) / h) * 45); return marcherVers(p.x, p.z, 30); }
      partir(); route = null; survol(null); touches.add(nom); demander();
      return true;
    },
    enMarche, centre,
    /** Ce que l'on a mis de côté vient de changer, ou son ordre. e : où l'on est, tel que la page le sait maintenant. */
    garnir(e, { marges: m } = {}) {
      const va = partager(e), tenu = etat; etat = e;
      if (m) Object.assign(but, vide, m);
      choisirTable(e);
      // la copie d'une coupure se détache de la page que l'on a sous les yeux
      const de = enMain(e) && e.objet.volume && pose?.lieu ? pose.lieu(e.suite || 0) : null, l = de && deposes.nombre < laTable.documents.length;
      const change = installer(e, { avant: tenu, depuis: de && { x: de.x, y: e.objet.volume.T * 0.7 + 1.2, z: Math.min(12, de.z + 14), r: 0 } });
      if (ecarter(e)) setTimeout(surSon, fige ? 0 : 300, 'poser', 0.7); else if (change) surSon(l ? 'page' : 'poser', 0.7);
      if (e.type === 'table') va(vueDe(e), detailler); else demander();
    },
    /** Désigne un document de la table, comme si la souris passait dessus. */
    designer(d) {
      const c = { type: 'depose', document: d, objet: d.objet }, b = deposes.boites().find((q) => q.document?.cle === d.cle);
      survol(c);
      if (!b) return;
      const r = canevas.getBoundingClientRect(), p = V(...b.centre).add(POSTE).project(camera);
      surSurvol(c, r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height);
    },
    viserAuCentre(oui) { if (central === oui) return; central = oui; if (oui) survoler(); else { survol(null); surSurvol(null); } },
    /** Prend ce qui est au centre, comme un clic. */
    prendre() { if (!mouvements.has('camera') && !enMarche()) choisir(viser(...centre())); },
    /** Vrai quand l'image a fini de s'affiner. */
    posee: () => !mouvements.size && !demande && !enMarche() && prises >= PRISES,
    /** Ce que l'on a déjà ouvert reste un peu sorti de sa place. */
    marquerVus(liste) { for (const e of liste) { const x = pieceDe(e); if (x) { x.vu = true; if (x !== sorti) repos(x); } } },
    oublier() { for (const x of objets) { x.vu = false; if (x !== sorti) repos(x); } },
    reduire(x) { reduit = x; fige = x; tete.versX = tete.versY = 0; },
  };
}
