// Les signets d'un document posé sur la table : des languettes de papier bleu prises entre les pages.
// Chacune retombe sous son poids, se pose sur la table et y jette son ombre ; la date de la coupure y est notée à la main.

import * as T from '../lib/three-0.187.0.min.js';
import { alea } from './formes.js';
import { matiere } from './matieres.js';
import { toile, texture, tirage } from './etiquettes.js';
import { tracer, longueur } from './ecriture.js';
import { MOIS_BREFS as MOIS, sansImage } from './modele.js';

const LARGE = 1.16, LONG = 6.6; // largeur d'une languette, et longueur dessinée sur l'image, en centimètres
export const PRIS = 1.2; // ce que le papier tient d'une languette, sauf mention contraire
const NL = 12, NW = 4, RANGS = NL + 1, COLS = NW + 1, NB = RANGS * COLS;
const ECART = 2.6; // d'aussi loin, un voisin s'écarte de la languette que l'on désigne (centimètres)
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const coder = (c) => Math.sqrt(Math.max(0, c) / 4.2); // l'inverse de ce que lit la matière

const CL = 72, CH = 344; // une languette sur l'image, en pixels
const PALE = [3.9, 2.55, 1.32]; // de combien pâlit le bleu d'un signet qui mène à une fiche : le même écart que dans la salle (tools/workshop)

/** Ce qu'une main écrit sur un signet, ligne par ligne : le jour, le mois, et la page quand plusieurs coupures tombent le même jour. Rien pour un numéro complet : sa date est imprimée sur la une. */
const noter = ({ date: d, nk, p }) => (d.m ? [...(d.j ? [String(d.j)] : []), MOIS[d.m - 1], ...(nk > 1 && p?.[0] ? [`p. ${p[0]}`] : [])] : []);

/** Huit languettes vierges, côte à côte. En blanc : la couleur vient de la matière. */
function vierges() {
  const l = CL, h = CH, [c, x] = toile(l * 8, h), r = tirage(1960);
  for (let i = 0; i < 8; i++) {
    x.save(); x.translate(i * l, 0); x.beginPath(); x.rect(0, 0, l, h); x.clip();
    x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, l, h);
    // la pâte du papier : des fibres, quelques points
    for (let k = 0; k < 150; k++) { const a = r() * Math.PI, d = 3 + r() * 9, X = r() * l, Y = r() * h; x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.07)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); x.stroke(); }
    // coupées aux ciseaux, puis manipulées : le bord et le bout s'éclaircissent
    for (const [a, b, d, e] of [[0, 0, 7, 0], [l, 0, l - 7, 0], [0, h, 0, h - 16]]) { const g = x.createLinearGradient(a, b, d, e); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.35, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, l, h); }
    const g = x.createLinearGradient(0, h, 0, h - 120); g.addColorStop(0, 'rgba(40,30,20,.12)'); g.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = g; x.fillRect(0, 0, l, h);
    x.restore();
  }
  return c;
}
/** Les languettes d'un document sur une image, huit par rang, avec leurs dates. */
function planche(papier, notes) {
  const [c, x] = toile(CL * 8, CH * Math.ceil(notes.length / 8));
  notes.forEach((lignes, i) => {
    const r = tirage(1960 + i * 31);
    x.save(); x.translate((i % 8) * CL, Math.floor(i / 8) * CH); x.beginPath(); x.rect(0, 0, CL, CH); x.clip();
    x.drawImage(papier, ((i * 3) % 8) * CL, 0, CL, CH, 0, 0, CL, CH); x.strokeStyle = 'rgba(16,18,34,.94)';
    let y = CH - 17 - r() * 9;
    for (const t of [...lignes].reverse()) { // à droite : le voisin de gauche passe souvent par-dessus
      const jour = /^\d/.test(t), k = jour ? (t.length > 1 ? 35 : 41) : Math.min(23, (23 * 59) / longueur(t, 23));
      tracer(x, t, CL - longueur(t, k) - 6 - r() * 3, y, k, r, { trait: jour ? 0.105 : 0.125, penche: 0.12 });
      y -= k + 11;
    }
    x.restore();
  });
  return texture(c);
}

/** Prépare la matière des signets, puis fabrique ceux d'un document. */
export function creerSignets(commun, regle, papier) {
  const languettes = vierges(), uEmet = { value: 0 };
  const jeu = (image, rangs) => ({ image, rangs, bleu: matiere(commun, { ...regle, taille: [1, 1], pente: 0.55 }, { nom: 'table-bleu', image, surface: papier, sonde: true, side: T.DoubleSide, defs: { SANSSOLEIL: '', SANSUSURE: '', FEUILLE: '', PAPIERS: '', PRISE: '', MOYENNE: '0.55' }, plus: { uEmet, uPapier: { value: new T.Vector2((8 * LARGE) / 30, (rangs * LONG) / 30) } } }) });
  const blanc = jeu(texture(languettes), 1), jeux = new Map(); // un jeu par document : les trois derniers restent prêts
  function jeuDe(liste) {
    const notes = liste.map(noter); if (!notes.some((q) => q.length)) return blanc;
    const j = jeux.get(liste) || jeu(planche(languettes, notes), Math.ceil(notes.length / 8));
    jeux.delete(liste); jeux.set(liste, j);
    if (jeux.size > 3) { const [cle, vieux] = jeux.entries().next().value; jeux.delete(cle); vieux.image.dispose(); vieux.bleu.dispose(); }
    return j;
  }
  const mOmbre = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uForce: { value: 1 } },
    vertexShader: 'attribute vec3 bord; varying vec3 vB; void main() { vB = bord; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec3 vB; uniform float uForce; void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, vB.z * uForce * ( 1.0 - smoothstep( 1.0 - vB.y, 1.0, abs( vB.x ) ) ) ); }',
  });

  /** liste : les coupures. place(c) → { x, y, z, long, sol, pris, dessus } ; sol(x, z) : hauteur de ce qui est dessous. Tous les signets d'un document sont dessinés d'un coup. */
  function faire(liste, place) {
    const { bleu, rangs } = jeuDe(liste), n = liste.length, P = new Float32Array(n * NB * 3), N = new Float32Array(n * NB * 3), U = new Float32Array(n * NB * 2), C = new Float32Array(n * NB * 4), E = new Float32Array(n * NB), I = [];
    const OP = new Float32Array(n * NB * 3), OB = new Float32Array(n * NB * 3), g = new T.BufferGeometry(), go = new T.BufferGeometry(), A = (a, k) => new T.BufferAttribute(a, k);
    // ceux du même jour, serrés l'un sur l'autre, prennent le même pli : sinon ils se traversent
    const main = liste.map((c) => { const h = [1, 2, 3, 4, 5, 6, 7].map((k) => alea(Number((k === 2 || k === 3 ? (c.memeJour?.[0] ?? c) : c).id) * 1.37 + k * 17.3)); return { biais: (h[0] - 0.5) * (c.nk > 2 ? 0.15 : 0.07), tombe: 0.57 + 0.015 * h[1], tord: (h[2] - 0.5) * (c.nk > 1 ? 0.03 : 0.12), coupe: (h[3] - 0.5) * 0.46, large: 0.90 + 0.2 * h[4], ton: 0.86 + 0.3 * h[5], pali: h[6] * 0.35 }; });
    liste.forEach((c, i) => {
      const col = i % 8, rang = Math.floor(i / 8) % rangs, m = main[i], pale = sansImage(c.n || c), t = [1 + 0.35 * m.pali, 1 + 0.12 * m.pali, 1 - 0.1 * m.pali].map((x, a) => coder(x * m.ton * (pale ? PALE[a] : 1)));
      for (let a = 0; a < NB; a++) { C.set(t, (i * NB + a) * 4); U[(i * NB + a) * 2] = (col + 0.04 + 0.92 * ((a % COLS) / NW)) / 8; }
      m.rang = rang; m.col = col;
      for (let a = 0; a < NL; a++) for (let b = 0; b < NW; b++) { const k = i * NB + a * COLS + b; I.push(k, k + COLS, k + COLS + 1, k, k + COLS + 1, k + 1); }
    });
    for (const [nom, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['teinte', C, 4], ['etat', E, 1]]) g.setAttribute(nom, A(a, k));
    go.setAttribute('position', A(OP, 3)); go.setAttribute('bord', A(OB, 3)); g.setIndex(I); go.setIndex(I);
    const ins = new T.Mesh(g, bleu), om = new T.Mesh(go, mOmbre.clone()), groupe = new T.Group();
    ins.frustumCulled = om.frustumCulled = false; om.renderOrder = 2; groupe.add(om, ins);
    const places = liste.map(place), leve = new Float32Array(n), ecart = new Float32Array(n), dernier = places.map((p) => p), R = new Float32Array(P.length); // R : les signets au repos ; ce que l'on vise ne bouge pas sous le pointeur
    /** De combien le signet j s'écarte, sur le côté, quand i est levé : assez pour que l'on lise sa date. Ceux du même endroit s'écartent dans l'ordre. */
    const pousser = (i, j) => { const a = dernier[i], b = dernier[j], d = b.x - a.x, l = Math.abs(d); return l < ECART && Math.abs(b.z - a.z) < 6 ? (l > 0.05 ? Math.sign(d) : Math.sign(j - i)) * 0.62 * (ECART - l) : 0; };

    function placer(i, s) {
      dernier[i] = s;
      const m = main[i], r = s.roulis || 0, cr = Math.cos(r), sr = Math.sin(r), dos = cr < -0.01 ? 1 : 0;
      // retourné avec sa page, il se lit aussi au dos
      if (dos !== (m.dos || 0)) { m.dos = dos; for (let a = 0; a < NB; a++) { const b = a % COLS; U[(i * NB + a) * 2] = (m.col + 0.04 + 0.92 * ((dos ? NW - b : b) / NW)) / 8; } }
      const l = leve[i], long = s.long + 1.7 * l, dl = long / NL, lacet = m.biais + (s.eventail || 0), cl = Math.cos(lacet), sl = Math.sin(lacet), plat = Math.abs(sr) < 0.5, poids = cr * cr, sous = n > 1 && !s.dessus ? (s.verso ? n - 1 - i : i) / (n - 1) : 0, tombe = m.tombe + 0.16 * sous; // celui du dessus retombe moins : ils ne se croisent pas
      const sol = (x, z) => (plat && s.sol ? s.sol(x, z) + 0.08 + (s.dessus ? n + 2 : s.verso ? i : n - i) * 0.011 : -99); // la page du dessus porte le signet du dessus
      let x = s.x + ecart[i], y = s.y, z = s.z, th;
      for (let a = 0; a < RANGS; a++) {
        const u = a / NL, dehors = Math.min(1, Math.max(0, (u * long - (s.pris ?? PRIS)) / 4.8)); // la partie prise dans le papier ne plie pas ; long ou court, un signet suit la même courbe que son voisin
        let pente = (0.05 - tombe * (1 - (1 - dehors) ** 2.4)) * poids + l * 0.62 * doux(0.1, 0.75, u);
        const bas = sol(x, z);
        // arrivée sur la table, la languette s'y couche
        if (y + Math.sin(pente) * dl < bas) { pente = Math.max(pente, Math.asin(Math.max(-0.9, Math.min(0.9, (bas - y) / dl)))); }
        th = a ? pente : pente;
        if (a) { x += Math.cos(th) * sl * dl; y = Math.max(y + Math.sin(th) * dl, bas); z += Math.cos(th) * cl * dl; }
        const T_ = [Math.cos(th) * sl, Math.sin(th), Math.cos(th) * cl], W0 = [cr * cl, sr, -cr * sl];
        let nx = T_[1] * W0[2] - T_[2] * W0[1], ny = T_[2] * W0[0] - T_[0] * W0[2], nz = T_[0] * W0[1] - T_[1] * W0[0]; const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
        const h = Math.max(0, y - (bas > -9 ? bas : y - 3)), tw = m.tord * u * doux(0, 0.8, h), ct = Math.cos(tw), st = Math.sin(tw), W = [W0[0] * ct + nx * st, W0[1] * ct + ny * st, W0[2] * ct + nz * st], M = [nx * ct - W0[0] * st, ny * ct - W0[1] * st, nz * ct - W0[2] * st];
        for (let b = 0; b < COLS; b++) {
          const q = b / NW - 0.5, w = q * LARGE * m.large, tuile = (dos ? -0.012 : 0.012) * (1 - 4 * q * q), biais = a === NL ? q * m.coupe : 0, k = (i * NB + a * COLS + b) * 3, inc = 0.4 * q * 0.5;
          const X = x + W[0] * w + M[0] * tuile + T_[0] * biais, Y = y + W[1] * w + M[1] * tuile + T_[1] * biais, Z = z + W[2] * w + M[2] * tuile + T_[2] * biais;
          P[k] = X; P[k + 1] = Y; P[k + 2] = Z; N[k] = 0.55 * (M[0] + W[0] * inc); N[k + 1] = M[1] + W[1] * inc; N[k + 2] = 0.55 * (M[2] + W[2] * inc); // un papier si mince laisse passer un peu de lumière : son pli ne fait pas une barre noire
          U[(i * NB + a * COLS + b) * 2 + 1] = 1 - (m.rang + 0.01 + 0.98 * Math.max(0, 1 - (long - u * long - biais) / LONG)) / rangs;
          // l'ombre : la même languette, rabattue sur ce qui est dessous, d'autant plus floue qu'elle en est loin
          const flou = 0.10 + h * 0.42, dw = (LARGE / 2 + flou) * 2, bz = z + h * 0.42 + (a === NL ? flou * 0.6 : 0), bx = x + q * dw * cl - h * 0.10, by = plat && s.sol ? s.sol(bx, bz) + 0.04 : -50;
          OP[k] = bx; OP[k + 1] = by; OP[k + 2] = bz; OB[k] = q * 2; OB[k + 1] = Math.min(0.98, (2 * flou) / (LARGE / 2 + flou)); OB[k + 2] = plat && s.sol ? (0.62 / (1 + h * 1.15)) * doux(0, 0.22, u) * (a === NL ? 0.0 : 1) : 0;
        }
      }
      if (!l && !ecart[i]) R.set(P.subarray(i * NB * 3, (i + 1) * NB * 3), i * NB * 3);
      for (const at of [g.attributes.position, g.attributes.normal, g.attributes.uv, go.attributes.position, go.attributes.bord]) at.needsUpdate = true;
    }
    liste.forEach((c, i) => placer(i, places[i]));
    return {
      groupe, ins, ombre: om, places, placer, leve,
      /** Le signet que touche un rayon (o : départ, d : direction, sur la table) : { objet, d } ou null. */
      toucher(o, d) {
        let mieux = 1e9, qui = -1;
        for (let k = 0; k < I.length; k += 3) {
          const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ax = R[a], ay = R[a + 1], az = R[a + 2], ux = R[b] - ax, uy = R[b + 1] - ay, uz = R[b + 2] - az, vx = R[c] - ax, vy = R[c + 1] - ay, vz = R[c + 2] - az;
          const px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
          const f = 1 / det, sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue;
          const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d.x * qx + d.y * qy + d.z * qz) * f; if (v < 0 || u + v > 1) continue;
          const t = (vx * qx + vy * qy + vz * qz) * f; if (t > 0 && t < mieux) { mieux = t; qui = Math.floor(I[k] / NB); }
        }
        return qui < 0 ? null : { objet: liste[qui], d: mieux };
      },
      /** v : de 0 à 1. Le signet désigné se soulève et s'avance ; ses voisins lui font de la place. */
      soulever(i, v) {
        leve[i] = v;
        for (let j = 0; j < n; j++) {
          if (j === i || !pousser(i, j)) continue;
          let e = 0; for (let q = 0; q < n; q++) if (leve[q] && q !== j) e += leve[q] * pousser(q, j);
          ecart[j] = e; placer(j, dernier[j]);
        }
        placer(i, dernier[i]);
      },
      eclairer(i, v) { E.fill(v, i * NB, (i + 1) * NB); g.attributes.etat.needsUpdate = true; },
    };
  }
  return { bleu: blanc.bleu, mOmbre, faire };
}
