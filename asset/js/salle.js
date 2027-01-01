// La salle : ses formes, sa lumière et ses matières, lues dans rooms/<salle>/data et img. Rien n'y est décidé ici, tout vient
// de l'atelier (tools/workshop). Ce fichier déplie les données, dresse les murs et sait dire ce que touche un rayon.

import * as T from '../lib/three-0.187.0.min.js';
import { adresse, recevoir, recevoirJson } from './adresses.js';
import { charger, matiere, matiereOmbre } from './matieres.js';
import { plancheTextes, plancheUnes } from './etiquettes.js';
import { dehors as dehorsDe, peindreCour } from './cour.js';
import { Marche } from './marche.js';
import { LIEU } from './lieu.js';
import { attendre } from './vrais.js';
import { baies, clartes, nombresDesMurs, OBJETS, percer } from './plan.js';

const V = (x, y, z) => new T.Vector3(x, y, z);

/** Les octets rangés dans une image grise. Les tableaux de la salle voyagent ainsi : une page partagée ne sert que des types de fichiers connus.
 *  L'image est lue à la main, sans passer par un canevas, où certains navigateurs changent des valeurs. */
async function deplier(b) {
  const o = new Uint8Array(await b.arrayBuffer()), v = new DataView(o.buffer), serre = [];
  let l = 0;
  for (let i = 8; i < o.length;) {
    const n = v.getUint32(i), quoi = String.fromCharCode(...o.subarray(i + 4, i + 8));
    if (quoi === 'IHDR') l = v.getUint32(i + 8);
    if (quoi === 'IDAT') serre.push(o.subarray(i + 8, i + 8 + n));
    i += n + 12;
  }
  const r = new Uint8Array(await new Response(new Blob(serre).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), h = r.length / (l + 1);
  if (!Number.isInteger(h)) throw new Error('Image de données illisible');
  for (let y = 0; y < h; y++) r.copyWithin(y * l, y * (l + 1) + 1, (y + 1) * (l + 1)); // chaque rangée commence par un octet de filtre, toujours nul
  return r.subarray(0, h * l);
}

/** Les colonnes d'un fichier : chaque valeur est écrite comme son écart avec la précédente, octets séparés. */
function colonnes(o, tableaux) {
  const r = {};
  let d = 0;
  for (const [nom, c, n, g, plie] of tableaux) {
    const a = plie ? new Int32Array(n) : new Uint8Array(n);
    let v = 0;
    if (!plie) for (let i = 0; i < n; i++) a[i] = v = (v + o[d + i]) & 255;
    else for (let i = 0; i < n; i++) { const q = o[d + i] | (o[d + n + i] << 8) | (g > 2 ? o[d + 2 * n + i] << 16 : 0); a[i] = v += (q >>> 1) ^ -(q & 1); }
    d += n * g;
    (r[nom] ||= [])[c] = a;
  }
  return r;
}

export class Salle {
  constructor(moteur, commun, tirage) {
    Object.assign(this, { moteur, commun, tirage, groupe: new T.Group(), lumieres: {}, matieres: {} });
    const { l, h } = OBJETS;
    this.depl = new Float32Array(l * h * 4).fill(1);
    for (let i = 0; i < l * h; i++) this.depl.fill(0, i * 4, i * 4 + 3);
    this.image = new T.DataTexture(this.depl, l, h, T.RGBAFormat, T.FloatType);
    this.image.needsUpdate = true;
    commun.uObjets = { value: this.image };
  }

  /** Demande tous les fichiers d'un coup. vraies(J) : les logos et les coupures que la salle montre. */
  async charger(ambiance, compter, souffler, vraies = () => []) {
    const plans = recevoirJson('data/salle.json', compter), attente = Promise.all([plans, recevoir(adresse('data/salle.png'), compter).then(deplier), this.lire(ambiance, compter)]), reels = plans.then((J) => attendre(vraies(J), compter));
    for (const q of [attente, reels]) q.catch(() => {}); // l'erreur se voit plus bas
    const regles = await recevoirJson('data/matieres.json', compter), noms = Object.keys(regles).filter((n) => regles[n].image); // chaque matière nomme son image : le bois d'une salle n'est pas celui d'une autre
    const img = this.img = Object.fromEntries(noms.map((n) => [n, charger(`${regles[n].image}.webp`, { compter })])), plat = { couleur: false, repete: false, retourne: false, gris: true, compter };
    if (LIEU.planche) img.unes = charger('unes.webp', { repete: false, compter }); // les vraies couvertures
    for (const n of ['salissures', 'fissures', 'contacts', ...(LIEU.chemin ? ['chemin'] : [])]) img[n] = charger(`${n}.webp`, plat);
    const gris = Object.fromEntries(noms.filter((n) => n !== 'imprime' || regles.imprime.plis).map((n) => [n, charger(`${regles[n].image}-r.webp`, { couleur: false, compter })]));
    const images = Promise.all([reels, ...[...Object.values(img), ...Object.values(gris)].map((t) => t.userData.recue)]);
    images.catch(() => {});
    const [J, octets] = await attente;
    Object.assign(this, { J, regles });
    await souffler();
    const c = colonnes(octets, J.tableaux);
    this.former(c);
    this.marche = new Marche(J.marche, c.marche[0], c.yeux[0]);
    await souffler();
    await images;
    this.surf = {};
    for (const [n, t] of Object.entries(gris)) { const q = regles[n]; this.surf[n] = this.tirage.surface(t, q.taille, q.relief * 2.2); t.dispose(); await souffler(); }
    this.surf.imprime ||= this.surf.papier; // un journal a ses plis (« plis » dans matieres.json), ou le grain du papier
  }

  /** Lumière d'une ambiance : par sommet, et en images pour le sol et les murs. */
  lire(nom, compter) {
    if (this.lumieres[nom]) return this.lumieres[nom].recue;
    const l = this.lumieres[nom] = {};
    const im = (f) => charger(f, { couleur: false, repete: false, bandes: false, retourne: false, compter });
    l.sol = im(`lumiere-sol-${nom}.webp`); l.murs = im(`lumiere-murs-${nom}.webp`);
    l.recue = Promise.all([recevoir(adresse(`data/lumiere-${nom}.png`), compter).then(deplier).then((o) => { l.octets = o; }), l.sol.userData.recue, l.murs.userData.recue]);
    l.recue.catch(() => { delete this.lumieres[nom]; }); // une panne de réseau n'empêche pas d'essayer à nouveau
    return l.recue;
  }

  former(c) {
    const { J } = this, n = J.nv, k = J.echelle, [ox, oy, oz] = J.origine;
    const pos = new Float32Array(n * 3), nor = new Int16Array(n * 4), uv = new Float32Array(n * 2), te = new Uint8Array(n * 4), ob = this.ob = new Uint16Array(n), idx = new Uint32Array(J.ni);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = ox + c.pos[0][i] * k; pos[i * 3 + 1] = oy + c.pos[1][i] * k; pos[i * 3 + 2] = oz + c.pos[2][i] * k;
      let x = c.nor[0][i] / 2047, y = c.nor[1][i] / 2047; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; }
      const l = 32767 / Math.hypot(x, y, z);
      nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l;
      uv[i * 2] = c.uv[0][i] * 0.02; uv[i * 2 + 1] = c.uv[1][i] * 0.02;
      te[i * 4] = c.teinte[0][i]; te[i * 4 + 1] = c.teinte[1][i]; te[i * 4 + 2] = c.teinte[2][i]; te[i * 4 + 3] = c.usure[0][i];
      ob[i] = c.objet[0][i];
    }
    for (let i = 0, haut = -1; i < J.ni; i++) { const v = haut + 1 - c.idx[0][i]; idx[i] = v; if (v > haut) haut = v; }
    const fait = new Uint8Array(n);
    for (const [m, d, q] of J.lots) if (m === 'texte' || m === 'une' || m === 'craie' || m === 'couverture') for (let i = d; i < d + q; i++) { const v = idx[i]; if (!fait[v]) { fait[v] = 1; uv[v * 2] *= 0.1; uv[v * 2 + 1] *= 0.1; } }
    const g = this.forme = new T.BufferGeometry(), A = T.BufferAttribute;
    g.setAttribute('position', new A(pos, 3)); g.setAttribute('normal', new A(nor, 4, true)); g.setAttribute('uv', new A(uv, 2)); g.setAttribute('teinte', new A(te, 4, true));
    g.setAttribute('lum', new A(new Uint8Array(n * 4), 4, true)); g.setAttribute('dirl', new A(new Uint8Array(n * 4), 4, true)); g.setIndex(new A(idx, 1));
    const [x0, x1, z0, z1, haut] = J.piece; g.boundingSphere = new T.Sphere(V((x0 + x1) / 2, haut / 2, (z0 + z1) / 2), 0.5 * Math.hypot(x1 - x0, haut, z1 - z0) + 200); // et ce que l'on voit dehors
    Object.assign(this, { pos, idx });
    this.ranger();
  }

  /** Prépare la recherche de ce que touche un rayon : des paquets de triangles, chacun avec sa boîte. */
  ranger() {
    const { pos, idx, J } = this, PAS = 96 * 3, b = [];
    for (const [m, d, q] of J.lots) {
      if (m === 'verre' || m === 'ruban' || m === 'ficelle' || m === 'craie') continue;
      for (let i = d; i < d + q; i += PAS) {
        const n = Math.min(PAS, d + q - i), a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (let j = i; j < i + n; j++) for (let k = 0; k < 3; k++) { const x = pos[idx[j] * 3 + k]; if (x < a[k]) a[k] = x; if (x > a[k + 3]) a[k + 3] = x; }
        b.push({ m, d: i, n, a });
      }
    }
    this.paquets = b;
    // la place de chaque objet à prendre
    this.boites = J.objets.map(() => new T.Box3());
    const v = V(0, 0, 0);
    for (let i = 0; i < this.ob.length; i++) { const o = this.ob[i]; if (o) this.boites[o - 1].expandByPoint(v.fromArray(pos, i * 3)); }
  }
  /** Premier point touché : { d, p, objet, m } ou null. objet : rang dans J.objets, ou -1. */
  toucher(rayon) {
    const { pos, idx, ob, depl } = this, o = rayon.origin, d = rayon.direction, ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z;
    let mieux = 1e9, qui = null;
    for (const p of this.paquets) {
      const a = p.a, m = 5; // les objets avancent de quelques centimètres
      const x0 = (a[0] - m - o.x) * ix, x1 = (a[3] + m - o.x) * ix, y0 = (a[1] - m - o.y) * iy, y1 = (a[4] + m - o.y) * iy, z0 = (a[2] - m - o.z) * iz, z1 = (a[5] + m - o.z) * iz;
      const e = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), s = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
      if (e > s || e > mieux) continue;
      for (let i = p.d; i < p.d + p.n; i += 3) {
        const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3, n = ob[idx[i]] * 4; if (depl[n + 3] < 0.5) continue;
        const ax = pos[A], ay = pos[A + 1], az = pos[A + 2], ux = pos[B] - ax, uy = pos[B + 1] - ay, uz = pos[B + 2] - az, vx = pos[C] - ax, vy = pos[C + 1] - ay, vz = pos[C + 2] - az;
        const px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
        const k = 1 / det, sx = o.x - ax - depl[n], sy = o.y - ay - depl[n + 1], sz = o.z - az - depl[n + 2], u = (sx * px + sy * py + sz * pz) * k; if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d.x * qx + d.y * qy + d.z * qz) * k; if (v < 0 || u + v > 1) continue;
        const t = (vx * qx + vy * qy + vz * qz) * k;
        if (t > 0.5 && t < mieux) { mieux = t; qui = { d: t, objet: n / 4 - 1, m: p.m, s: idx[i] }; }
      }
    }
    // le sol et les murs arrêtent aussi le regard
    const [x0, x1, z0, z1, h] = this.J.piece;
    const mur = Math.min(d.x > 0 ? (x1 - o.x) * ix : (x0 - o.x) * ix, d.y > 0 ? (h - o.y) * iy : -o.y * iy, d.z > 0 ? (z1 - o.z) * iz : (z0 - o.z) * iz);
    if (mur < mieux) { mieux = mur; qui = { d: mur, objet: -1, m: 'mur' }; }
    qui.p = o.clone().addScaledVector(d, mieux);
    return qui;
  }

  /** Où se trouve chaque une sur l'image qui les réunit : [gauche, bas, droite, haut], de 0 à 1. */
  casesUnes() {
    const { colonnes: C, rangs: R } = LIEU.planche, a = new Float32Array(C * R * 4), t = new T.DataTexture(a, C * R, 1, T.RGBAFormat, T.FloatType);
    for (let i = 0; i < C * R; i++) { const c = i % C, r = Math.floor(i / C); a.set([c / C, 1 - (r + 1) / R, (c + 1) / C, 1 - r / R], i * 4); }
    t.needsUpdate = true;
    return t;
  }

  /** Dresse les murs, le sol et les matières. vrais(n) : ce que l'on a vraiment de la première page d'un journal ; logo(nom en capitales) : celui d'un journal. */
  dresser(vrais, logo) {
    const { J, regles, commun, img, surf, forme } = this, texte = plancheTextes(J.textes, logo), enVrac = [];
    for (const o of J.objets) if (o.une !== undefined) enVrac[o.une] ||= o; // un journal sans « une » garde un papier imprimé, trop flou pour être lu ; ceux dont l'image n'est pas publique partagent la leur, titre par titre
    const unes = plancheUnes([...Array.from(enVrac, (o) => o || { tete: true, titre: '' }), ...(J.decor || [])], vrais);
    this.planches = [texte, unes];
    const POUSS = { acajou: 0.30, carton: 0.34, toile: 0.22, cuir: 0.24, marbre: 0.22, tranche: 0.12, imprime: 0.12, papier: 0.06, vinyle: 0.12, metal: 0.2 };
    const PENTE = { acajou: 1, sol: 1, mur: 1, carton: 1.2, toile: 0.9, cuir: 0.9, marbre: 1, tranche: 1.2, papier: 1.2, imprime: 1.2 };
    // ce qui éclaire : les tubes du plafond et l'ampoule de la lampe
    const [n0, n1, n2] = (LIEU.neons || [0, 0, 0]).map((z) => z.toFixed(1)), FIN = 'gl_FragColor = vec4( uBrut > 0.5 ? c : c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ), 1.0 );';
    // une salle qui a beaucoup de lampes les nomme (J.lampes) : le rang de chacune est dans sa texture, avec l'éclat de chaque point (un verre dépoli n'est pas clair partout), et « allumer » leur donne leur clarté
    this.lampes = J.lampes ? new T.ShaderMaterial({
      name: 'tube', side: T.DoubleSide, uniforms: { uLampes: { value: J.lampes.map(() => V(1, 1, 1)) }, uBrut: commun.uBrut },
      vertexShader: 'flat varying int vI; varying float vE; void main() { vI = int( uv.x + 0.5 ); vE = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform vec3 uLampes[ ${J.lampes.length} ]; uniform float uBrut; flat varying int vI; varying float vE; void main() { vec3 c = uLampes[ vI ] * vE; ${FIN} }`,
    }) : new T.ShaderMaterial({
      name: 'tube', uniforms: { uTube: { value: V(1, 1, 1) }, uAmpoule: { value: V(1, 1, 1) }, uAllume: { value: new T.Vector4(1, 1, 1, 1) }, uEteint: { value: V(1, 1, 1) }, uBrut: commun.uBrut }, // uAllume : quels néons, de la porte à la fenêtre ; uEteint : la clarté d'un tube éteint, qui ne fait que renvoyer celle de la pièce
      vertexShader: 'varying float vY; varying float vZ; void main() { vY = position.y; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform vec3 uTube, uEteint, uAmpoule; uniform vec4 uAllume; uniform float uBrut; varying float vY; varying float vZ; void main() { float a = vZ > ${n0} ? uAllume.x : vZ > ${n1} ? uAllume.y : vZ > ${n2} ? uAllume.z : uAllume.w; vec3 c = vY > 200.0 ? mix( uEteint, uTube, a ) : uAmpoule; ${FIN} }`,
    });
    const faire = (n) => {
      const q = { ...regles[n], poussiere: POUSS[n] || 0, pente: PENTE[n] };
      if (n === 'texte' || n === 'une') return matiere(commun, q, { nom: n, image: (n === 'texte' ? texte : unes).texture, defs: { TEXTES: '', PRISE: '', SANSUSURE: '' }, plus: { uCases: { value: (n === 'texte' ? texte : unes).cases } }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
      if (n === 'couverture') return matiere(commun, q, { nom: n, image: img.unes, defs: { TEXTES: '', COUVERTURE: this.glace, ...(this.glaces ? { GLACES: this.glaces.length } : {}), PRISE: '', SANSUSURE: '' }, plus: { uCases: { value: this.casesUnes() }, ...(this.glaces ? { uGlaces: { value: this.glaces } } : {}) } });
      if (n === 'craie') return matiere(commun, q, { nom: n, image: texte.texture, defs: { TEXTES: '', CRAIE: '', SANSUSURE: '' }, plus: { uCases: { value: texte.cases } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
      if (n === 'tube') return this.lampes;
      if (n === 'verre' || n === 'ruban') return matiere(commun, q, { nom: n, defs: { VERRE: '', SANSUSURE: '' }, transparent: true, depthWrite: false });
      if (n === 'bleu') return matiere(commun, q, { nom: n, defs: { PRISE: '', SANSUSURE: '' }, side: T.DoubleSide });
      return matiere(commun, q, { nom: n, image: img[n] || null, surface: surf[n] || null, defs: { PRISE: '', ...(q.image || n === 'metal' ? {} : { SANSUSURE: '' }), ...(q.image && n !== 'imprime' ? { VARIE: '' } : {}), ...(n === 'acajou' ? { FIL: '' } : {}), ...(n === 'vinyle' ? { GRENU: '' } : {}) } });
    };
    forme.clearGroups();
    const liste = J.lots.map(([n, d, c], i) => { forme.addGroup(d, c, i); return (this.matieres[n] = faire(n)); });
    const salle = this.maille = new T.Mesh(forme, liste);
    salle.frustumCulled = false;
    this.groupe.add(salle);
    const [x0, x1, z0, z1, h] = J.piece, { fond: f, droite: d } = J.fenetres, trousF = baies(f, 'x'), trousD = baies(d, 'z'), [aucun, plusieurs] = [[1e4, 1e4], trousD.length > 1]; // un mur peut être plein, ou percé de plusieurs fenêtres
    const appui = f ? f.y[0] : Math.min(h, ...trousD.map((t) => t[2])), M = LIEU.murs;
    const piece = { uPiece: { value: new T.Vector4(x0, x1 - x0, z0, z1 - z0) }, uFen: { value: new T.Vector4(...(f ? f.x : aucun), ...(d ? d.z : aucun)) }, uLum: { value: null } };
    const mur = this.matieres.pan = matiere(commun, { ...regles.mur }, {
      nom: 'pan', image: img.mur, surface: surf.mur, defs: { PAN: '', MUR: '', SANSUSURE: '', ...nombresDesMurs(J.piece, appui), ...(plusieurs ? { BAIES: trousD.length } : {}), ...(M ? { TEINTES: '' } : {}) },
      plus: { ...piece, uSale: { value: img.salissures }, uFente: { value: img.fissures }, ...(plusieurs ? { uBaies: { value: trousD.map(([a, b]) => new T.Vector2(a, b)) } } : {}), ...(M ? { uTeintes: { value: ['gauche', 'droite', 'fond', 'devant', 'plafond'].map((n) => V(...(M[n] || [1, 1, 1]))) } } : {}) },
    });
    const sol = this.matieres.sol = matiere(commun, { ...regles.sol }, { nom: 'sol', image: img.sol, surface: surf.sol, defs: { PAN: '', SOL: '', SANSUSURE: '', ...(img.chemin ? { CHEMIN: '' } : {}) }, plus: { ...piece, uLum: { value: null }, uReflet: { value: null }, uEcran: { value: new T.Vector2(1, 1) }, ...(img.chemin ? { uChemin: { value: img.chemin } } : {}) }, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 12 });
    const P = [], N = [], pan = (p, u, v, n) => { const q = [p, p.clone().add(u), p.clone().add(u).add(v), p.clone().add(v)], ok = u.clone().cross(v).dot(n) > 0; for (const i of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...q[i].toArray()); N.push(...n.toArray()); } };
    pan(V(x0, 0, z0), V(0, 0, z1 - z0), V(0, h, 0), V(1, 0, 0)); pan(V(x0, h, z0), V(x1 - x0, 0, 0), V(0, 0, z1 - z0), V(0, -1, 0));
    for (const [a, b, c, e] of percer(z0, z1, h, trousD)) pan(V(x1, c, a), V(0, 0, b - a), V(0, e - c, 0), V(-1, 0, 0));
    for (const [a, b, c, e] of percer(x0, x1, h, trousF)) pan(V(a, c, z0), V(b - a, 0, 0), V(0, e - c, 0), V(0, 0, 1));
    pan(V(x0, 0, z1), V(x1 - x0, 0, 0), V(0, h, 0), V(0, 0, -1));
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); gm.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); gm.setAttribute('uv', new T.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    this.murs = new T.Mesh(gm, mur);
    const gs = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    this.sol = new T.Mesh(gs, sol);
    // dehors : l'œil traverse la fenêtre et s'arrête au mur d'en face, si bien que la cour glisse derrière la grille quand on marche
    const { x: [cx0, cx1], y: [cy0, cy1], loin } = dehorsDe(), dehors = this.matieres.dehors = new T.ShaderMaterial({
      uniforms: { uCour: { value: peindreCour() }, uCiel: { value: new T.Vector3(1, 1, 1) }, uCadre: { value: new T.Vector4(cx0, 1 / (cx1 - cx0), cy0, 1 / (cy1 - cy0)) }, uMurs: { value: new T.Vector2(x1 + loin, z0 - loin) }, uBrut: commun.uBrut }, side: T.DoubleSide,
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform sampler2D uCour; uniform vec3 uCiel; uniform vec4 uCadre; uniform vec2 uMurs; uniform float uBrut; varying vec3 vP;
        void main() { vec3 d = vP - cameraPosition; vec2 q;
          if ( vP.z < ${z0.toFixed(1)} ) { vec3 m = cameraPosition + d * ( ( uMurs.y - cameraPosition.z ) / min( d.z, -0.001 ) ); q = m.xy; } else { vec3 m = cameraPosition + d * ( ( uMurs.x - cameraPosition.x ) / max( d.x, 0.001 ) ); q = vec2( m.z + 560.0, m.y ); }
          vec3 c = texture2D( uCour, vec2( ( q.x - uCadre.x ) * uCadre.y, ( q.y - uCadre.z ) * uCadre.w ) ).rgb * uCiel * ( 1.0 + 1.6 * smoothstep( 215.0, 300.0, q.y ) );
          gl_FragColor = vec4( uBrut > 0.5 ? c : c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ), 1.0 ); }`,
    });
    // sous ce qui est posé sur les deux tables, une ombre étroite : sans elle, les ciseaux et le crayon flottent
    const pose = new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -0.25, polygonOffsetUnits: -1, uniforms: { uCarte: { value: img.contacts } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform sampler2D uCarte; varying vec2 vUv; void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, texture2D( uCarte, vUv ).r * 0.78 ); }',
    });
    for (const [a, b, c, d, y, u0, v0, u1, v1] of J.contacts || []) {
      const g = new T.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2).translate((a + c) / 2, y + 0.015, (b + d) / 2), t = g.attributes.uv; // le premier sommet est au fond à gauche
      for (let i = 0; i < 4; i++) t.setXY(i, i % 2 ? u1 : u0, i < 2 ? v0 : v1);
      this.groupe.add(new T.Mesh(g, pose));
    }
    const Q = (cx, cy, cz, l, ht, ry) => new T.Mesh(new T.PlaneGeometry(l, ht).rotateY(ry).translate(cx, cy, cz), dehors);
    this.groupe.add(this.murs, this.sol);
    if (f) this.groupe.add(Q((f.x[0] + f.x[1]) / 2, (f.y[0] + f.y[1]) / 2, z0 - 34, Math.max(260, f.x[1] - f.x[0] + 130), Math.max(240, f.y[1] - f.y[0] + 90), 0));
    if (d) this.groupe.add(Q(x1 + 34, (d.y[0] + d.y[1]) / 2, (d.z[0] + d.z[1]) / 2, plusieurs ? d.z[1] - d.z[0] + 14 : Math.max(300, d.z[1] - d.z[0] + 140), plusieurs ? d.y[1] - d.y[0] + 60 : Math.max(240, d.y[1] - d.y[0] + 95), -Math.PI / 2));
    this.preparerOmbre();
  }

  // ---------------------------------------------------------------- le soleil
  /** L'image d'ombre ne couvre que ce que la fenêtre de droite laisse passer : chaque lame y tient sur des dizaines de points. */
  preparerOmbre() {
    const { J, commun } = this, s = new T.Vector3().fromArray(J.soleil).negate(), u = V(0, 1, 0).cross(s).normalize(), v = s.clone().cross(u), { y, z } = J.fenetres.droite || { y: [-1e4, -1e4], z: [-1e4, -1e4] }, x = J.piece[1]; // sans fenêtre à droite, le soleil n'entre pas
    let a = [1e9, 1e9], b = [-1e9, -1e9];
    for (const yy of y) for (const zz of z) { const p = V(x, yy, zz), q = [p.dot(u), p.dot(v)]; a = a.map((k, i) => Math.min(k, q[i])); b = b.map((k, i) => Math.max(k, q[i])); }
    const m = 5, l = Math.max(b[0] - a[0], b[1] - a[1]) + 2 * m, k = 1 / l, u0 = (a[0] + b[0]) / 2 - l / 2, v0 = (a[1] + b[1]) / 2 - l / 2;
    commun.uVers.value.copy(s); commun.uOmbreK.value = k; commun.uPorte.value.set(...y, ...z);
    commun.uOmbreM.value.set(u.x * k, u.y * k, u.z * k, -u0 * k, v.x * k, v.y * k, v.z * k, -v0 * k, s.x, s.y, s.z, 2000, 0, 0, 0, 1);
    this.ombre = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    commun.uOmbre.value = this.ombre.texture;
    const mo = matiereOmbre(commun), rien = new T.ShaderMaterial({ visible: false });
    this.portee = new T.Mesh(this.forme, J.lots.map(([n]) => (n === 'verre' || n === 'ruban' || n === 'craie' ? rien : mo)));
    this.portee.frustumCulled = false;
    this.sceneOmbre = new T.Scene().add(this.portee);
  }
  ombrer(cam) {
    if (!this.J.fenetres.droite) return;
    const g = this.moteur;
    g.setRenderTarget(this.ombre); g.clear(); g.render(this.sceneOmbre, cam); g.setRenderTarget(null);
  }

  /** Donne aux lampes que l'on voit la clarté d'une ambiance : une valeur par lampe, ou les trois néons et l'ampoule. */
  allumer(A) {
    const u = this.lampes.uniforms;
    if (this.J.lampes) { clartes(this.J.lampes, A).forEach((c, i) => u.uLampes.value[i].set(...c)); return; }
    u.uTube.value.set(...A.tube); u.uAmpoule.value.set(...A.ampoule); u.uAllume.value.set(...A.allume); u.uEteint.value.set(...A.eteint);
  }

  /** Pose la lumière d'une ambiance sur toute la salle. */
  eclairer(nom) {
    const l = this.lumieres[nom], n = this.J.nv, { lum, dirl } = this.forme.attributes;
    if (!l.lum) {
      const c = colonnes(l.octets, Array.from({ length: 6 }, (_, i) => ['l', i, n, 1, 0])).l, a = l.lum = new Uint8Array(n * 4), b = l.dir = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { a[i * 4] = c[0][i]; a[i * 4 + 1] = c[1][i]; a[i * 4 + 2] = c[2][i]; a[i * 4 + 3] = c[3][i]; b[i * 4] = c[4][i]; b[i * 4 + 1] = c[5][i]; b[i * 4 + 2] = this.ob[i] & 255; b[i * 4 + 3] = this.ob[i] >> 8; }
      l.octets = null;
      const s = this.J.sondes, q = s[nom], [X, Y, Z] = [s.x.length, s.y.length, s.z.length], t = new Float32Array(X * 6 * Y * Z * 4);
      for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let d = 0; d < 6; d++) { const i = (((x * Y + y) * Z + z) * 6 + d) * 3, j = ((y * Z + z) * X * 6 + x * 6 + d) * 4; t[j] = q[i]; t[j + 1] = q[i + 1]; t[j + 2] = q[i + 2]; t[j + 3] = 1; }
      l.sondes = new T.DataTexture(t, X * 6, Y * Z, T.RGBAFormat, T.FloatType); l.sondes.needsUpdate = true;
    }
    lum.array.set(l.lum); dirl.array.set(l.dir); lum.needsUpdate = dirl.needsUpdate = true;
    this.matieres.sol.uniforms.uLum.value = l.sol; this.matieres.pan.uniforms.uLum.value = l.murs; this.commun.uSondes.value = l.sondes;
  }

  /** La lumière que reçoit une feuille posée là, d'après les relevés qui éclairent la table : le calcul de « sonder » et de « serrer », dans matieres.js. */
  clarteA(x, z) {
    const { uSx, uSz, uSondes } = this.commun;
    if (!uSondes.value) return 1; // les relevés arrivent après la première image
    const { data, width } = uSondes.value.image, ou = (v, { x: de, y: pas, z: n }) => Math.min(Math.max((v - de) / pas, 0), n - 1.001);
    const gx = ou(x, uSx.value), gz = ou(z, uSz.value), i = Math.floor(gx), k = Math.floor(gz), s = gx - i, t = gz - k;
    const lire = (a, b) => { let c = 0; for (let d = 0; d < 6; d++) { const j = (b * width + a * 6 + d) * 4; c += (0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]) * (0.32 / 6 + (d === 1 ? 0.68 : 0)); } return c; };
    const y = (lire(i, k) * (1 - s) + lire(i + 1, k) * s) * (1 - t) + (lire(i, k + 1) * (1 - s) + lire(i + 1, k + 1) * s) * t;
    const { x: seuil, y: part } = this.commun.uPic.value;
    return y > seuil ? seuil + (y - seuil) * part : y;
  }

  /** Déplace un objet de quelques centimètres, ou le retire (present = false). vif : de 0 à 1, plus clair sous la main. */
  deplacer(i, x, y, z, present = true, vif = 0) {
    const k = (i + 1) * 4;
    this.depl[k] = x; this.depl[k + 1] = y; this.depl[k + 2] = z; this.depl[k + 3] = present ? 1 + Math.min(0.99, vif) : 0;
    this.image.needsUpdate = true;
  }
}
