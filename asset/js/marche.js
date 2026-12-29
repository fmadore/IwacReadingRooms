// Marcher dans la salle : ne rien traverser, glisser le long des meubles, trouver un chemin jusqu'à un point du sol.
// L'atelier donne, pour chaque case de 5 cm, la distance au premier obstacle : une fois au ras du sol, une fois à hauteur des yeux.

export class Marche {
  constructor({ x, z, pas, nx, nz, corps }, bas, haut) {
    Object.assign(this, { x, z, pas, nx, nz, corps, bas, haut });
    this.atteint = null; // les cases que l'on peut rejoindre à pied
  }

  /** Distance au premier obstacle en un point, lissée entre les cases. */
  place(x, z, carte = this.bas) {
    const { nx, nz, pas } = this, u = (x - this.x) / pas - 0.5, w = (z - this.z) / pas - 0.5, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j;
    const q = (k, l) => (k < 0 || l < 0 || k >= nx || l >= nz ? 0 : carte[l * nx + k]);
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  }
  /** Direction qui éloigne de l'obstacle le plus proche. */
  fuite(x, z) {
    const e = 4, a = this.place(x + e, z) - this.place(x - e, z), b = this.place(x, z + e) - this.place(x, z - e), l = Math.hypot(a, b);
    return l > 1e-3 ? [a / l, b / l] : [0, 0];
  }

  /** Fait avancer p ({ x, z }) de (dx, dz). Contre un meuble, le pas se change en glissade. `ecart` : de combien on peut être repoussé. */
  avancer(p, dx, dz, ecart = 6) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4));
    for (let k = 0; k < n; k++) {
      let x = p.x + dx / n, z = p.z + dz / n;
      const avant = this.place(p.x, p.z);
      for (let t = 0; t < 3; t++) {
        const d = this.place(x, z);
        if (d >= this.corps) break;
        const [a, b] = this.fuite(x, z), r = Math.min(this.corps - d, ecart / n);
        x += a * r; z += b * r;
      }
      // on n'entre jamais plus avant dans un obstacle ; en sortir est toujours permis
      const d = this.place(x, z);
      if (d < this.corps - 3 && d <= avant) return;
      p.x = x; p.z = z;
    }
  }

  case(x, z) { return [Math.max(0, Math.min(this.nx - 1, Math.floor((x - this.x) / this.pas))), Math.max(0, Math.min(this.nz - 1, Math.floor((z - this.z) / this.pas)))]; }
  centre(i) { return [this.x + ((i % this.nx) + 0.5) * this.pas, this.z + (Math.floor(i / this.nx) + 0.5) * this.pas]; }

  /** À appeler une fois, depuis un endroit où l'on tient debout. */
  explorer(x, z) {
    const { nx, nz, bas, corps } = this, m = this.atteint = new Uint8Array(nx * nz), [i, j] = this.case(x, z), pile = [j * nx + i];
    m[pile[0]] = 1;
    while (pile.length) {
      const c = pile.pop(), a = c % nx;
      for (const v of [a ? c - 1 : -1, a < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (v >= 0 && v < nx * nz && !m[v] && bas[v] >= corps) { m[v] = 1; pile.push(v); }
    }
  }
  /** La case libre la plus proche d'un point du sol, à moins de `rayon` centimètres, ou null. */
  proche(x, z, rayon = 45) {
    const { nx, nz, pas } = this, [i, j] = this.case(x, z), r = Math.ceil(rayon / pas);
    let mieux = null, d = rayon;
    for (let b = Math.max(0, j - r); b <= Math.min(nz - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(nx - 1, i + r); a++) {
      const c = b * nx + a;
      if (!this.atteint[c]) continue;
      const [X, Z] = this.centre(c), e = Math.hypot(X - x, Z - z);
      if (e < d) { d = e; mieux = [X, Z]; }
    }
    // un point libre est pris tel quel : le repère suit la main sans sauter de case en case
    return mieux && this.atteint[j * nx + i] && this.place(x, z) >= this.corps ? [x, z] : mieux;
  }

  /** Vrai si l'on va tout droit de a à b sans rien heurter. */
  degage([x0, z0], [x1, z1], carte = this.bas, corps = this.corps) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (this.pas * 0.6));
    for (let k = 1; k < n; k++) if (this.place(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n, carte) < corps - 1) return false;
    return true;
  }
  /** Le plus court chemin, en ligne brisée. `carte` : ce qui gêne, au ras du sol pour marcher, à hauteur des yeux pour un travelling. */
  chemin(de, vers, carte = this.bas, corps = this.corps) {
    if (this.degage(de, vers, carte, corps)) return [de, vers];
    const { nx, nz, pas } = this, N = nx * nz, cout = new Float32Array(N).fill(Infinity), pre = new Int32Array(N).fill(-1), tas = [];
    const [ai, aj] = this.case(...de), [bi, bj] = this.case(...vers), A = aj * nx + ai, B = bj * nx + bi, reste = (c) => Math.hypot((c % nx) - bi, Math.floor(c / nx) - bj);
    const monter = (e) => { let i = tas.length; tas.push(e); while (i && tas[(i - 1) >> 1][0] > e[0]) { tas[i] = tas[(i - 1) >> 1]; i = (i - 1) >> 1; } tas[i] = e; };
    const tirer = () => { const r = tas[0], e = tas.pop(); if (tas.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= tas.length) break; if (k + 1 < tas.length && tas[k + 1][0] < tas[k][0]) k++; if (tas[k][0] >= e[0]) break; tas[i] = tas[k]; i = k; } tas[i] = e; } return r; };
    cout[A] = 0; monter([reste(A), A]);
    while (tas.length) {
      const [, c] = tirer();
      if (c === B) break;
      const i = c % nx, j = Math.floor(c / nx);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if ((!a && !b) || i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz) continue;
        const v = c + b * nx + a, d = carte[v];
        if (d < corps && v !== B && carte[c] >= corps) continue; // si l'on part d'un endroit gêné, on a le droit d'en sortir
        const k = cout[c] + Math.hypot(a, b) * (1 + 0.5 * Math.max(0, 1 - (d - corps) / 25));
        if (k < cout[v]) { cout[v] = k; pre[v] = c; monter([k + reste(v), v]); }
      }
    }
    if (pre[B] < 0) return null;
    const points = [vers];
    for (let c = pre[B]; c >= 0 && c !== A; c = pre[c]) points.push(this.centre(c));
    points.push(de); points.reverse();
    // on garde seulement les tournants nécessaires
    const court = [points[0]];
    for (let i = 0; i < points.length - 1;) { let k = points.length - 1; while (k > i + 1 && !this.degage(points[i], points[k], carte, corps)) k--; court.push(points[k]); i = k; }
    return pas && court;
  }
}

/** Une ligne brisée adoucie, que l'on parcourt de 0 à 1 à vitesse égale. */
export function parcours(points) {
  let l = points;
  for (let t = 0; t < 3 && l.length > 2; t++) {
    const s = [l[0]];
    for (let i = 0; i < l.length - 1; i++) { const [a, b] = l[i], [c, d] = l[i + 1]; if (i) s.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25]); if (i < l.length - 2) s.push([a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); }
    s.push(l.at(-1)); l = s;
  }
  const cumul = [0];
  for (let i = 1; i < l.length; i++) cumul.push(cumul[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  const total = cumul.at(-1);
  return { total, en(t) { const d = Math.min(1, Math.max(0, t)) * total; let i = 1; while (i < l.length - 1 && cumul[i] < d) i++; const k = (d - cumul[i - 1]) / Math.max(1e-6, cumul[i] - cumul[i - 1]); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; } };
}
