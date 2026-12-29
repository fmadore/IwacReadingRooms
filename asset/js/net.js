// Met au net une image de la collection : le papier est ramené au blanc, l'encre reste ce qu'elle est, une couverture est redressée.
// Rien n'est redessiné. Des calculs seulement, sans page ni réseau : le même fichier sert à la page, à l'ouvrier (net-ouvrier.js) et aux essais.
// Une image est { d, l, h } : d, quatre octets par point (rouge, vert, bleu, opacité).

const LUM = [0.3, 0.59, 0.11];
const borner = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mediane = (L) => { const t = Float64Array.from(L).sort(), n = t.length; return n ? (t[(n - 1) >> 1] + t[n >> 1]) / 2 : 0; };
/** Le rang p (de 0 à 1) d'une liste triée. */
const rang = (t, p) => { const x = p * (t.length - 1), i = Math.floor(x); return i + 1 < t.length ? t[i] + (t[i + 1] - t[i]) * (x - i) : t[i]; };

/** Résout A x = b pour plusieurs seconds membres, par élimination. A : n lignes de n nombres ; B : n lignes de m nombres. */
function resoudre(A, B) {
  const n = A.length, M = A.map((r, i) => [...r, ...B[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; if (f) for (let j = i; j < M[i].length; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map((r, i) => r.slice(n).map((x) => x / r[i]));
}
/** Une surface du troisième degré, en x et y de -1 à 1. */
const base = (x, y) => [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y];

/** Le papier, sans ce qui est imprimé : dans chaque carreau on lit la valeur du papier, puis une surface lisse passe par ces points et ignore les photographies.
 *  Rend dix nombres par couleur. Un morceau masqué en blanc pur n'est pas du papier : on lui prête la valeur des points clairs voisins. */
export function papier({ d, l, h }) {
  const p = Math.max(12, Math.floor(Math.max(l, h) / 22)), pas = Math.max(1, Math.floor(p / 24)), points = [], N = l * h; // dans une grande image, un point sur deux suffit
  const clair = (q) => d[q] >= 250 && d[q + 1] >= 250 && d[q + 2] >= 250, lum = (q) => d[q] * LUM[0] + d[q + 1] * LUM[1] + d[q + 2] * LUM[2];
  let n = 0, plein = null;
  for (let i = 0; i < N; i += 3) if (clair(i * 4)) n++;
  if (n * 3 >= 0.02 * N) {
    const V = new Float32Array(Math.ceil(N / 3)); let m = 0; for (let i = 0; i < N; i += 3) if (!clair(i * 4)) V[m++] = lum(i * 4);
    const seuil = rang(V.subarray(0, m).sort(), 0.7);
    plein = [0, 1, 2].map((k) => { const L = []; for (let i = 0; i < N; i += 3) if (!clair(i * 4) && lum(i * 4) >= seuil) L.push(d[i * 4 + k]); return mediane(L); });
  }
  const V = new Float32Array((Math.ceil(p / pas) + 1) ** 2), T = [0, 1, 2].map(() => new Float32Array(V.length)), vu = (q, k) => (plein && clair(q) ? plein[k] : d[q + k]);
  for (let y = 0; y < h - (p >> 1); y += p) for (let x = 0; x < l - (p >> 1); x += p) {
    let m = 0;
    for (let j = y; j < Math.min(h, y + p); j += pas) for (let i = x; i < Math.min(l, x + p); i += pas, m++) { const q = (j * l + i) * 4; V[m] = 0; for (let k = 0; k < 3; k++) V[m] += LUM[k] * (T[k][m] = vu(q, k)); }
    const s = rang(V.slice(0, m).sort(), 0.84), v = T.map((t) => { const L = []; for (let i = 0; i < m; i++) if (V[i] >= s) L.push(t[i]); return mediane(L); });
    points.push({ b: base((Math.min(x + p / 2, l) / l) * 2 - 1, (Math.min(y + p / 2, h) / h) * 2 - 1), v, w: 1 });
  }
  let C = null;
  for (let tour = 0; tour < 14; tour++) {
    const A = Array.from({ length: 10 }, () => new Array(10).fill(0)), B = Array.from({ length: 10 }, () => [0, 0, 0]);
    for (const { b, v, w } of points) { const w2 = w * w; for (let i = 0; i < 10; i++) { const f = w2 * b[i]; for (let j = 0; j < 10; j++) A[i][j] += f * b[j]; for (let k = 0; k < 3; k++) B[i][k] += f * v[k]; } }
    for (let i = 0; i < 10; i++) A[i][i] += 1e-9; // une image si petite que ses carreaux ne suffisent pas
    C = resoudre(A, B);
    const E = points.map(({ b, v }) => { let e = 0; for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < 10; i++) s += b[i] * C[i][k]; e += LUM[k] * (v[k] - s); } return e; });
    const s = Math.max(4, 1.48 * mediane(E.filter((_, i) => points[i].w > 0.3).map(Math.abs)));
    points.forEach((q, i) => { const e = E[i] / ((E[i] < 0 ? 1.2 : 3.5) * s); q.w = 1 / (1 + e ** 4); });
  }
  return [0, 1, 2].map((k) => C.map((r) => r[k]));
}

/** Rend un peu de nerf au trait : ce qui dépasse d'un flou léger, ajouté à l'image, une couleur à la fois. */
function raviver({ d, l, h }, sigma, force) {
  const r = Math.ceil(sigma * 2.6), K = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), S = K.reduce((a, b) => a + b, 0), k = Float32Array.from(K, (x) => x / S);
  const ligne = new Float32Array(l + 2 * r), t = new Float32Array(l * h), col = new Float32Array(l);
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0, q = y * l * 4 + c; x < l; x++, q += 4) ligne[x + r] = d[q];
      ligne.fill(ligne[r], 0, r); ligne.fill(ligne[l + r - 1], l + r);
      for (let x = 0, o = y * l; x < l; x++, o++) { let s = 0; for (let i = 0; i <= 2 * r; i++) s += k[i] * ligne[x + i]; t[o] = s; }
    }
    for (let y = 0; y < h; y++) {
      col.fill(0);
      for (let i = -r; i <= r; i++) { const o = borner(y + i, 0, h - 1) * l, w = k[i + r]; for (let x = 0; x < l; x++) col[x] += w * t[o + x]; }
      for (let x = 0, q = y * l * 4 + c; x < l; x++, q += 4) d[q] = borner(d[q] + (d[q] - col[x]) * force + 0.5, 0, 255);
    }
  }
}

/** Une coupure : l'encre la plus dense devient noire, le papier devient blanc. Change l'image sur place. */
export function nettoyer(im) {
  const { d, l, h } = im, C = papier(im), pli = new Uint8ClampedArray(256);
  for (let y = 0; y < h; y++) {
    const v = (y / h) * 2 - 1;
    for (let k = 0; k < 3; k++) {
      // la surface, le long d'une ligne, n'est plus qu'un polynôme en x
      const c = C[k], c0 = c[0] + c[2] * v + c[5] * v * v + c[9] * v * v * v, c1 = c[1] + c[4] * v + c[8] * v * v, c2 = c[3] + c[7] * v, c3 = c[6];
      for (let x = 0, q = y * l * 4 + k; x < l; x++, q += 4) { const u = (x / l) * 2 - 1; d[q] = borner((d[q] / Math.max(40, c0 + u * (c1 + u * (c2 + u * c3))) - 0.1) / 0.8) * 255; }
    }
  }
  raviver(im, 1.1, 0.4);
  for (let i = 0; i < 256; i++) pli[i] = (i / 255) ** 1.06 * 255;
  for (let i = 0; i < d.length; i += 4) { d[i] = pli[d[i]]; d[i + 1] = pli[d[i + 1]]; d[i + 2] = pli[d[i + 2]]; }
  return im;
}

// ---------------------------------------------------------------- les couvertures

/** Le quadrilatère c (haut gauche, haut droite, bas droite, bas gauche) devient un rectangle l × h. */
export function redresser({ d, l: L0, h: H0 }, c, l, h) {
  const A = [], B = [], r = new Uint8ClampedArray(l * h * 4);
  [[0, 0], [l, 0], [l, h], [0, h]].forEach(([X, Y], i) => { const [x, y] = c[i]; A.push([X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]); B.push([x], [y]); });
  const m = resoudre(A, B).map((x) => x[0]), kx = new Float64Array(4), ky = new Float64Array(4), cx = new Int32Array(4), cy = new Int32Array(4); // les seize points autour de celui que l'on cherche : leur poids, et leur place
  const cubique = (k, t) => { k[0] = ((-0.5 * t + 1) * t - 0.5) * t; k[1] = ((1.5 * t - 2.5) * t) * t + 1; k[2] = ((-1.5 * t + 2) * t + 0.5) * t; k[3] = ((0.5 * t - 0.5) * t) * t; };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < l; X++) {
    const a = X + 0.5, b = Y + 0.5, w = m[6] * a + m[7] * b + 1, x = (m[0] * a + m[1] * b + m[2]) / w - 0.5, y = (m[3] * a + m[4] * b + m[5]) / w - 0.5, i = Math.floor(x), j = Math.floor(y), q = (Y * l + X) * 4;
    cubique(kx, x - i); cubique(ky, y - j);
    for (let n = 0; n < 4; n++) { cx[n] = borner(i - 1 + n, 0, L0 - 1) * 4; cy[n] = borner(j - 1 + n, 0, H0 - 1) * L0 * 4; }
    for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let n = 0; n < 4; n++) { const o = cy[n] + k; s += ky[n] * (kx[0] * d[o + cx[0]] + kx[1] * d[o + cx[1]] + kx[2] * d[o + cx[2]] + kx[3] * d[o + cx[3]]); }
      r[q + k] = s;
    }
    r[q + 3] = 255;
  }
  return { d: r, l, h };
}

/** La photographie est plus sombre d'un bord à l'autre : on ramène le papier à un même blanc. k : une surface du second degré, donc rien ne change de près. */
export function eclairer({ d, l, h }, k) {
  for (let y = 0; y < h; y++) { const v = y / h - 0.5; for (let x = 0; x < l; x++) { const u = x / l - 0.5, f = 0.9 / borner(k[0] + k[1] * u + k[2] * v + k[3] * u * u + k[4] * u * v + k[5] * v * v, 0.45, 1.1), q = (y * l + x) * 4; d[q] *= f; d[q + 1] *= f; d[q + 2] *= f; } }
}

/** Un flou en deux passes sur un tableau l × h ; hors du tableau, zéro. */
function flouter(t, l, h, sigma) {
  const r = Math.floor(3 * sigma), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), a = new Float32Array(l * h), b = new Float32Array(l * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let s = 0; for (let i = Math.max(-r, -x); i <= Math.min(r, l - 1 - x); i++) s += k[i + r] * t[y * l + x + i]; a[y * l + x] = s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let s = 0; for (let i = Math.max(-r, -y); i <= Math.min(r, h - 1 - y); i++) s += k[i + r] * a[(y + i) * l + x]; b[y * l + x] = s; }
  return b;
}
const E = 1100 / 800; // les rayons du cachet ont été mesurés sur une image de 800 points de large

/** Le cachet dit où le numéro est conservé, et la page ne nomme pas ce lieu : son anneau garde sa place et sa couleur, les lettres s'y fondent. */
export function estomper({ d, l, h }, [cx, cy]) {
  const R = Math.round(66 * E), x0 = Math.max(0, cx - R), y0 = Math.max(0, cy - R), w = Math.min(l, cx + R) - x0, t = Math.min(h, cy + R) - y0, N = w * t, q = new Float32Array(N * 3), masque = new Float32Array(N), p = new Float32Array(N), clair = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const o = ((y0 + Math.floor(i / w)) * l + x0 + (i % w)) * 4, r = (q[i * 3] = d[o] / 255), g = (q[i * 3 + 1] = d[o + 1] / 255), b = (q[i * 3 + 2] = d[o + 2] / 255);
    clair[i] = Math.min(r, g, b);
    masque[i] = (b - r > 0.035 && b > g - 0.02 && b > 0.55) || clair[i] > 0.72 ? 1 : 0;
    p[i] = b > g - 0.02 ? borner((b - r - 0.02) / 0.05) * borner((b - 0.5) / 0.1) : 0; // l'encre bleue sur le papier nu ; ni les titres, ni le cadre
  }
  const poids = flouter(masque, w, t, 5.5 * E), F = [0, 1, 2].map((k) => flouter(masque.map((m, i) => m * q[i * 3 + k]), w, t, 5.5 * E));
  for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = Math.hypot(x + x0 - cx, y + y0 - cy) / E; let f = p[i];
    if (clair[i] > 0.62) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) f = Math.max(f, p[borner(y + a, 0, t - 1) * w + borner(x + b, 0, w - 1)]);
    f *= borner((r - 32) / 4) * borner((62 - r) / 4);
    if (f) for (let k = 0; k < 3; k++) d[((y0 + y) * l + x0 + x) * 4 + k] = (q[i * 3 + k] + (F[k][i] / (poids[i] + 1e-6) - q[i * 3 + k]) * f) * 255 + 0.5;
  }
}
/** Là où le cachet tombe sur un cadre fait de traits parallèles, on floute dans le sens des traits. bandes : [x0, y0, x1, y1, 'v' ou 'h']. */
export function filer({ d, l }, [cx, cy], bandes) {
  const s = 13 * E, n = Math.floor(3 * s), k = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * s * s))), S = k.reduce((a, b) => a + b, 0);
  for (const [x0, y0, x1, y1, sens] of bandes) {
    const w = x1 - x0, t = y1 - y0, v = sens === 'v', q = new Float32Array(w * t * 3), miroir = (i, m) => { const c = 2 * (m - 1), a = ((i % c) + c) % c; return a < m ? a : c - a; };
    for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) q[(y * w + x) * 3 + c] = d[((y0 + y) * l + x0 + x) * 4 + c];
    for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) {
      const r = Math.hypot(x + x0 - cx, y + y0 - cy) / E, f = borner((r - 34) / 3) * borner((62 - r) / 3) * borner(Math.min(x, w - 1 - x) / 2) * borner(Math.min(y, t - 1 - y) / 2);
      if (f) for (let c = 0; c < 3; c++) { let m = 0; for (let i = -n; i <= n; i++) m += k[i + n] * q[((v ? miroir(y + i, t) : y) * w + (v ? x : miroir(x + i, w))) * 3 + c]; const a = q[(y * w + x) * 3 + c]; d[((y0 + y) * l + x0 + x) * 4 + c] = a + (m / S - a) * f + 0.5; }
    }
  }
}

/** Une couverture de l × h points. recette : { c : ses quatre coins, k : sa lumière, t : le centre du cachet, b : ses bandes }. */
export function couvrir(im, { c, k, t, b }, l = 1100, h = 1556) {
  const r = redresser(im, c, l, h);
  if (k) eclairer(r, k);
  if (t) { estomper(r, t); if (b) filer(r, t, b); }
  return r;
}
