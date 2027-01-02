// Ce que l'on a mis de côté, tel qu'on le voit sur la table. Un journal ou un numéro y est lui-même : il a quitté sa place dans la salle.
// Un volume relié, non : il retourne à la sienne, et l'on garde une copie de la coupure sur une feuille volante ; ou sa fiche, si son image n'est pas publique.
// etalage.js dit où chacun se pose ; ce fichier les fabrique, les déplace et les affine. Repère du poste de lecture, comme dans table.js.

import * as T from '../lib/three-0.187.0.min.js';
import { LIEU } from './lieu.js';
import { transcription } from './transcriptions.js';
import { morceau, uneDe, sansImage, emblemeDe, mesurer } from './modele.js';
import { alea } from './formes.js';
import { toile, texture } from './etiquettes.js';
import { pageEnVrac, placeCoupure, feuilleDe, feuilleCopiee, FICHE, ficheCarton, placeFiche, pageEtFiche } from './figurees.js';
import { surFeuille } from './table.js';
import { attendreImage } from './matieres.js';
import { vraie } from './vrais.js';
import { lireImage, aPlusFin } from './images.js';
import { etaler, empiler, lever } from './etalage.js';

const LOIN = 20, PRES = 40, NETS = 3; // points par centimètre : posé, et regardé de près ; combien restent prêts dans le détail
/** À qui se montre un document, quand l'image se partage : le témoin à l'un des deux yeux, les autres à l'autre (scene.js, « decouper »). La salle se montre aux deux. */
export const COUCHES = { temoin: 1, autres: 2 };
const doux = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** refaire : appelée quand une image arrive d'une autre forme que prévu ; la feuille qui la portait est à refaire. */
export function creerDeposes(table, { demander = () => {}, refaire = () => {} } = {}) {
  const groupe = new T.Group(), objets = new Map(), JOURNAL = LIEU.format; // objets : clé → ce qui représente ce document
  table.groupe.add(groupe);
  let affines = []; // les derniers que l'on a regardés de près

  // ---------------------------------------------------------------- fabriquer
  /** Le signet d'un journal dépasse au bas de la page, là où il est quand on le tient. */
  const signetDe = (c, P) => (n, y, sous) => {
    const x = Math.max(1.4 - JOURNAL.l / 2, Math.min(JOURNAL.l / 2 - 1.4, P.x + P.l / 2 - JOURNAL.l / 2)), Z = JOURNAL.h / 2;
    return { x, y: y + 0.62, z: Z - 1.9, long: 5.6 + alea(Number(c.id)) * 0.8, eventail: (alea(Number(c.id) * 7.3) - 0.5) * 0.2, sol: (X, z) => (z < Z ? 0.5 : sous) };
  };
  function habiller(p, carte) { const u = p.dessus.material.uniforms.uCarte; if (u.value !== carte) { u.value = carte; demander(); } }

  /** Un numéro entier : sa vraie une. La petite est déjà dans la salle ; la nette arrive, puis la fine si on la regarde de près. Si elle n'est pas publique, il garde la feuille composée que table.js lui a faite. */
  function numero(n) {
    const p = table.fascicule(n, groupe), petite = p.dessus.material.uniforms.uCarte.value, une = attendreImage({ repete: false }), f = uneDe(n), sans = sansImage(n);
    const poser = (i) => { if (p.jete) { i.close?.(); return; } const avant = une.image; une.image = surFeuille(i, n.titre.l, n.h); une.needsUpdate = true; avant?.close?.(); if (p.dessus.material.uniforms.uCarte.value === petite) { petite.dispose(); habiller(p, une); } demander(); };
    let nette = null, fine = null;
    const demanderNette = () => (nette ||= lireImage(f, { retourne: true }).then(poser).catch(() => { nette = null; }));
    if (!sans) demanderNette();
    return Object.assign(p, {
      l: n.titre.l, h: n.h, e: n.titre.glace ? (n.p || 32) * 0.0094 : 0.3, coupure: null, bas: 0, haut: 1.4,
      affiner() { if (sans) return; demanderNette(); if (!fine && aPlusFin(f)) fine = nette.then(() => lireImage(f, { fine: true, retourne: true })).then(poser).catch(() => { fine = null; }); },
      emousser() {}, liberer() { une.dispose(); une.image?.close?.(); },
    });
  }
  /** Une coupure : le journal plié à sa page, ou la feuille où l'on a recopié celle d'un volume. Sans image publique : le même journal, sa fiche dessus ; ou la fiche seule. */
  function coupure(c, copie) {
    const sans = sansImage(c), F = !copie ? { l: JOURNAL.l, h: JOURNAL.h, coupure: sans ? placeFiche(c, JOURNAL.l, JOURNAL.h) : placeCoupure(c) } : sans ? { ...FICHE, coupure: { x: 0, y: 0, ...FICHE } } : feuilleDe(c);
    const vue = !sans ? morceau(c, 1) : copie ? null : emblemeDe(c.j)?.f, dessin = copie ? feuilleCopiee : pageEnVrac;
    const [t, x] = toile(Math.round(F.l * LOIN), Math.round(F.h * LOIN));
    x.fillStyle = copie ? '#e8e5dc' : '#d9d0ba'; x.fillRect(0, 0, t.width, t.height);
    const p = table.fascicule({ id: c.id, p: 8, titre: { l: F.l, h: F.h }, toile: [t, x], feuille: copie, raide: copie && sans, signet: copie ? null : signetDe(c, F.coupure) }, groupe), loin = p.dessus.material.uniforms.uCarte.value;
    let pres = null, texte = '';
    const tracer = (x, t, i) => {
      if (!sans) dessin(x, t.width, t.height, c, i, null, vue);
      else if (copie) ficheCarton(x, t.width, t.height, c, texte);
      else pageEtFiche(x, t.width, t.height, c, i, texte);
    };
    const peindre = () => {
      if (p.jete) return;
      const i = vraie(vue, peindre);
      if (i && !sans && mesurer(c, 1, i.width, i.height)) { jeter(p); refaire(); return; }
      tracer(x, t, i); loin.needsUpdate = true; demander();
    };
    return Object.assign(p, {
      l: F.l, h: F.h, e: copie ? 0.02 : 0.3, coupure: F.coupure, bas: copie ? 0 : 3.4, haut: 0, peindre,
      affiner() {
        if (pres) return;
        const [tp, xp] = toile(Math.round(F.l * PRES), Math.round(F.h * PRES)), carte = pres = texture(tp);
        const repeindre = () => { if (pres !== carte) return; tracer(xp, tp, vraie(vue, repeindre, { fine: true })); carte.needsUpdate = true; demander(); };
        repeindre(); habiller(p, carte);
        if (sans && !texte) transcription(c)?.then((lu) => {
          if (lu && !p.jete) { texte = lu; peindre(); repeindre(); }
        });
      },
      emousser() { if (pres) { const vieux = pres; pres = null; habiller(p, loin); vieux.dispose(); } },
      liberer() { pres = null; loin.dispose(); },
    });
  }
  function jeter(p) {
    p.jete = true; affines = affines.filter((x) => x !== p);
    p.liberer(); p.g.traverse((o) => { if (o.isMesh) table.jeter(o); }); p.g.removeFromParent();
    if (objets.get(p.cle) === p) objets.delete(p.cle);
  }

  // un dessin par image : à plusieurs d'un coup, la table ne se fige pas
  const aPeindre = []; let tour = 0;
  function peindreUn() { tour = 0; const p = aPeindre.shift(); if (p && !p.jete) p.peindre(); if (aPeindre.length) tour = requestAnimationFrame(peindreUn); }
  const peindreBientot = (p) => { aPeindre.push(p); tour ||= requestAnimationFrame(peindreUn); };

  // ---------------------------------------------------------------- disposer
  const place = (p) => ({ x: p.x, y: p.y, z: p.z, r: p.tour || 0, force: p.force, tasse: p.tasse });
  function montrerA(p) { const n = p.temoin ? COUCHES.temoin : COUCHES.autres; if (p.couche !== n) { p.couche = n; p.g.traverse((o) => o.layers.set(n)); } }
  let mode = 'etale';
  /** Ce qui doit être sur la table, et comment. documents : dans l'ordre. forme : [largeur, hauteur] de l'image, si on les étale ; bord : jusqu'où va le document que l'on a en main, s'ils font une pile à côté.
   *  masque(d, copie) : ceux qui ne se montrent pas, parce qu'on les a déjà sous les yeux. depuis(d) : d'où vient un document que l'on ne voyait pas sur la table.
   *  temoin : la clé de celui que l'on garde sous les yeux ; aPart : il reste où il est, et les autres se passent de lui. lu : la clé de celui que l'on lit de près, qui passe par-dessus les autres.
   *  Rend le mouvement qui y mène { bouge, pas, fin }, ou null si rien ne change. */
  function disposer(documents, { forme, bord = null, masque = () => false, depuis = () => null, temoin = null, aPart = false, lu = null }) {
    const pris = new Set(), veut = new Map();
    for (const d of documents) {
      const ex = d.objet.exemplaire, copie = d.type === 'coupure' && (!ex || pris.has(ex)); // deux coupures d'un même journal : la seconde est une copie
      if (ex) pris.add(ex);
      let p = objets.get(d.cle);
      if (p && p.copie !== copie) { jeter(p); p = null; }
      if (!p) { p = Object.assign(d.type === 'numero' ? numero(d.objet) : coupure(d.objet, copie), { cle: d.cle, id: Number(d.objet.id), copie, neuf: true, la: false }); p.g.visible = false; objets.set(d.cle, p); if (p.peindre) peindreBientot(p); }
      p.d = d; p.temoin = d.cle === temoin; veut.set(d.cle, p); montrerA(p);
    }
    const tous = [...veut.values()].filter((p) => !masque(p.d, p.copie)), lui = aPart ? tous.find((p) => p.temoin) : null, vus = tous.filter((p) => p !== lui);
    if (lui && !lui.la) { const v = { ...etaler(tous, LIEU.plateau, forme)[tous.indexOf(lui)], force: 1 }; Object.assign(lui, { la: true, neuf: false, vers: v }); lui.g.visible = true; lui.placer(v.x, v.y, v.z, v.r, 1, v.tasse); }
    const places = bord === null ? etaler(vus, LIEU.plateau, forme) : empiler(vus, LIEU.plateau, bord), M = [];
    mode = bord === null ? 'etale' : 'pile';
    const i = vus.findIndex((p) => p.cle === lu); if (i >= 0 && mode === 'etale') lever(vus, places, i);
    vus.forEach((p, i) => {
      const v = { ...places[i], force: 1 };
      const de = p.la ? place(p) : { r: 0, force: 1, tasse: 0, ...(depuis(p.d) || (p.neuf ? { x: v.x, y: v.y + 12, z: v.z + 7, r: v.r + 0.06, force: 0 } : { x: 0, y: 0, z: 0 })) }; // il arrive, ou il revient de la main
      Object.assign(p, { la: true, neuf: false, vers: v }); p.g.visible = true;
      if (['x', 'y', 'z', 'r', 'force', 'tasse'].every((k) => Math.abs(de[k] - v[k]) < 1e-3)) p.placer(v.x, v.y, v.z, v.r, 1, v.tasse); else M.push({ p, de, v, dessus: ['x', 'z', 'r', 'force'].every((k) => Math.abs(de[k] - v[k]) < 1e-3) });
    });
    for (const p of objets.values()) if (!vus.includes(p) && p !== lui) {
      const parti = !veut.has(p.cle);
      if (parti && p.la) { const de = place(p); M.push({ p, de, v: { ...de, y: de.y + 5, z: 82, force: 0 }, fin: jeter }); } else if (parti) jeter(p);
      if (!parti) { p.la = p.neuf = false; p.g.visible = false; } // on l'a en main
    }
    if (!M.length) return null;
    return {
      pas(t) {
        M.forEach(({ p, de, v, dessus }, i) => {
          const t0 = M.length > 1 ? (0.28 * i) / (M.length - 1) : 0, s = doux((t - t0) / 0.72), k = (a) => de[a] + (v[a] - de[a]) * s; // l'un après l'autre
          p.placer(k('x'), dessus ? (t < 0.5 ? de.y : v.y) : k('y'), k('z'), k('r'), k('force'), k('tasse'), Math.sin(Math.PI * s) * Math.min(4.5, 0.09 * Math.hypot(v.x - de.x, v.z - de.z)));
        });
      },
      fin() { for (const { p, fin } of M) fin?.(p); },
    };
  }

  const vus = () => [...objets.values()].filter((p) => p.la && !p.temoin); // le témoin a son œil à lui : pour l'autre, il n'est pas sur la table
  /** Ce qu'occupe un document posé, signet compris : [gauche, droite, fond, avant, hauteur]. */
  const cadre = (p, m = 0) => [p.vers.x - p.l / 2 - m, p.vers.x + p.l / 2 + m, p.vers.z - p.h / 2 - p.haut - m, p.vers.z + p.h / 2 + p.bas + m, p.vers.y + p.e];
  const autour = (l) => l.reduce((a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4])], [1e9, -1e9, 1e9, -1e9, 0]);
  const coins = ([x0, x1, z0, z1, y]) => [[x0, y, z0], [x1, y, z0], [x0, 0, z1], [x1, 0, z1]];
  const boite = ([x0, x1, z0, z1, y], y0 = 0) => ({ centre: [(x0 + x1) / 2, (y0 + y) / 2 + 0.3, (z0 + z1) / 2], demi: [(x1 - x0) / 2, (y - y0) / 2 + 0.4, (z1 - z0) / 2] });

  return {
    groupe, disposer,
    reprendreImages() { for (const p of objets.values()) { p.emousser(); if (p.peindre) peindreBientot(p); } },
    get nombre() { return vus().length; },
    a: (cle) => !!objets.get(cle)?.la,
    /** Le document posé, pour le lever sous la main : { leve, placer }. */
    objet: (cle) => (objets.get(cle)?.la ? objets.get(cle) : null),
    tous: vus,
    /** Où il est en ce moment, s'il est sur la table à la vue de tous : c'est de là qu'on le prend. */
    place: (cle) => { const p = objets.get(cle); return p?.la ? place(p) : null; },
    /** Tout ce qui est étalé, pour le cadrer. */
    points: () => coins(autour(vus().map((p) => cadre(p, 0.6)))),
    etendue: () => autour(vus().map((p) => cadre(p))),
    /** Un seul, comme si on l'avait en main : ce qu'il faut voir, où commencer à le lire, et jusqu'où il va. */
    seul(cle) {
      const p = objets.get(cle); if (!p?.la) return null;
      const { x, z, y } = p.vers, q = p.coupure;
      return { points: coins([x - p.l / 2 - 0.6, x + p.l / 2 + 0.6, z - p.h / 2 - 0.6, z + p.h / 2 + 0.6, y + p.e]), numero: !q, fiche: !!q && sansImage(p.d.objet), bornes: [x - p.l / 2, x + p.l / 2, z - p.h / 2, z + p.h / 2],
        lieu: q ? { x: x - p.l / 2 + q.x + q.l / 2, z: z - p.h / 2 + q.y, l: q.l, y: y + p.e } : { x, z: z - p.h / 2, l: p.l, y: y + p.e } };
    },
    /** Des boîtes à toucher : une par document étalé, ou une pour toute la pile. */
    boites: () => (mode === 'etale' ? vus().map((p) => ({ ...boite(cadre(p), p.vers.y), document: p.d })) : vus().length ? [{ ...boite(autour(vus().map((p) => cadre(p)))), document: null }] : []),
    /** Le document qui est sous ce point de la table. */
    sous(x, z) { let q = null; for (const p of vus()) if (Math.abs(x - p.vers.x) < p.l / 2 && Math.abs(z - p.vers.z) < p.h / 2 && (!q || p.vers.y > q.vers.y)) q = p; return q?.d || null; },
    /** Dessine un document dans le détail ; les derniers regardés le restent, et le témoin toujours. */
    affiner(cle) {
      const p = objets.get(cle); if (!p?.la) return;
      affines = [p, ...affines.filter((x) => x !== p)];
      const trop = affines.filter((x) => !x.temoin).slice(NETS); affines = affines.filter((x) => !trop.includes(x)); for (const x of trop) x.emousser();
      p.affiner();
    },
    LOIN,
  };
}
