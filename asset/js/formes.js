// Petites formes bâties dans la page, au même format que celles de l'atelier : position, normale, uv en centimètres, teinte et usure.

import * as T from '../lib/three-0.187.0.min.js';

/** Un hasard qui se répète, à partir d'un nombre. */
export const alea = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BLANC = [1, 1, 1];
const coder = (c) => Math.sqrt(Math.max(0, c) / 4.2); // l'inverse de ce que lit la matière

export class Forme {
  constructor() { this.p = []; this.n = []; this.uv = []; this.t = []; this.i = []; }
  /** Une face convexe. s : [{ p, n, uv, c }], dans l'ordre inverse des aiguilles d'une montre ; c module la teinte. */
  face(s, teinte = BLANC, usure = 0) {
    const k = this.p.length / 3;
    for (const q of s) { this.p.push(...q.p); this.n.push(...q.n); this.uv.push(...q.uv); this.t.push(...teinte.map((x, j) => coder(x * (q.c ? q.c[j] : 1))), usure); }
    for (let j = 2; j < s.length; j++) this.i.push(k, k + j - 1, k + j);
  }
  finir() {
    const g = new T.BufferGeometry(), A = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('teinte', A(this.t, 4)); g.setIndex(this.i);
    return g;
  }
}
/** Donne à une forme de three la teinte qu'attendent nos matières. */
export function teindre(g, c = BLANC, usure = 0) {
  const n = g.attributes.position.count, a = new Float32Array(n * 4), t = [...c.map(coder), usure];
  for (let i = 0; i < n; i++) a.set(t, i * 4);
  g.setAttribute('teinte', new T.BufferAttribute(a, 4));
  return g;
}

/** Un objet de la salle, repris tel quel : { forme, matieres }, ramené à son propre repère (x le long du dos, y vers le haut, dos vers +z). */
export function extraire(salle, i, sauf = []) {
  const { J, idx, ob, forme } = salle, o = J.objets[i], num = i + 1, { position, normal, uv, teinte } = forme.attributes, c = Math.cos(o.ry), s = Math.sin(o.ry);
  const P = [], N = [], U = [], E = [], I = [], lots = [], places = new Map();
  for (const [m, d, n] of J.lots) {
    if (sauf.includes(m)) continue;
    const debut = I.length;
    for (let j = d; j < d + n; j++) {
      const v = idx[j];
      if (ob[v] !== num) continue;
      let k = places.get(v);
      if (k === undefined) {
        k = places.size; places.set(v, k);
        const x = position.getX(v) - o.p[0], y = position.getY(v) - o.p[1], z = position.getZ(v) - o.p[2], a = normal.getX(v), b = normal.getY(v), e = normal.getZ(v);
        P.push(x * c - z * s, y, x * s + z * c); N.push(a * c - e * s, b, a * s + e * c); U.push(uv.getX(v), uv.getY(v)); E.push(teinte.getX(v), teinte.getY(v), teinte.getZ(v), teinte.getW(v));
      }
      I.push(k);
    }
    if (I.length > debut) lots.push([m, debut, I.length - debut]);
  }
  const g = new T.BufferGeometry(), A = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
  g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('uv', A(U, 2)); g.setAttribute('teinte', A(E, 4)); g.setIndex(I);
  lots.forEach(([, d, n], k) => g.addGroup(d, n, k));
  return { forme: g, matieres: lots.map(([m]) => m) };
}
