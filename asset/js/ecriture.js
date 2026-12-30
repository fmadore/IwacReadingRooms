// Écrire à la main : chaque signe est une suite de traits, tracée un peu différemment à chaque fois.
// Sert à la craie sur le bois, au feutre sur les cartons, au stylo sur les fiches.

// Un point par paire de chiffres : x de 0 à 9, y de 0 (ligne) à 9 (haut des capitales), a et b au-dessus. ~ : trait courbe ; _ : signe qui descend sous la ligne.
const TRAITS = {
  A: '00 39 60|13 53', B: '00 09|~09 59 66 45 04|~04 55 63 40 00', C: '~58 39 06 02 30 51', D: '00 09|~09 49 65 40 00', E: '59 09 00 50|05 45', F: '59 09 00|05 45', G: '~58 39 06 02 30 62|62 64 44', H: '09 00|69 60|05 65', I: '19 10',
  J: '~49 42 20 01', K: '09 00|59 04 60', L: '09 00 50', M: '00 09 34 69 60', N: '00 09 60 69', O: '~39 06 02 30 63 67 39', P: '00 09|~09 59 65 05', Q: '~39 06 02 30 63 67 39|42 70', R: '00 09|~09 59 65 05|25 60', S: '~58 29 07 25 53 40 01',
  T: '09 69|39 30', U: '~09 02 30 62 69', V: '09 30 69', W: '09 20 36 40 69', X: '09 60|69 00', Y: '09 35 69|35 30', Z: '09 69 00 60',
  0: '~39 06 02 30 63 67 39', 1: '16 39 30', 2: '~07 29 58 45 00|00 60', 3: '~08 39 57 25|~25 63 30 01', 4: '39 03 63|46 40', 5: '59 19 15|~15 56 52 20 01', 6: '~48 16 02 30 52 35 04', 7: '09 69 20|24 54', 8: '~35 08 39 58 35 03 30 63 35', 9: '~54 25 07 39 57 54|~57 52 30',
  '/': '00 4a', '-': '04 44', '.': '20 21', ',': '_24 23 12', '’': '19 17', '(': '~3a 16 13 3b', ')': '~1a 36 33 1b', '°': '~19 08 17 28 19', '?': '~07 29 58 45 33 32|30 31', '·': '24 25', '…': '00 01|20 21|40 41', '–': '04 54',
  a: '~46 26 03 10 30 44|46 40', b: '09 00|~04 26 45 42 20 01', c: '~45 26 03 10 41', d: '~46 26 03 10 30 44|49 40', e: '03 44|~44 26 03 10 41', f: '~39 28 20|05 35', g: '_~49 29 06 13 33 47|~49 41 20 01', h: '09 00|~04 26 44 40', i: '16 10|18 19', j: '_~29 23 11 01|2b 2c', k: '09 00|46 03 40', l: '19 10', m: '06 00|~04 16 24 20|~24 46 54 50', n: '06 00|~04 26 44 40', o: '~26 03 10 30 43 36 26', p: '_09 00|~08 29 47 34 04', r: '06 00|~04 26 35', s: '~35 16 14 32 20 01', t: '28 21 40|06 36', u: '~06 01 20 43|46 40', v: '06 20 46', w: '06 10 25 40 56', x: '06 40|46 00', y: '_09 24|49 10', q: '_~49 29 06 13 33 47|49 40', z: '06 46 00 40',
  Ç: '_~5b 3c 09 05 33 54|33 32 41 30', ç: '_~48 29 06 13 44|23 22 31 20',
};
const LARGE = { I: 2, 1: 4, '/': 4, '-': 4, '.': 3, ',': 3, '’': 2, '(': 3, ')': 3, '°': 3, '…': 5, '–': 5, i: 2, j: 3, l: 2, w: 6, f: 4, t: 4, r: 4, s: 4, W: 7, m: 6, ' ': 3 };
const largeur = (c) => LARGE[c] ?? (c === c.toLowerCase() && /[a-z]/.test(c) ? 5 : 6);
const ACCENTS = { É: 'E2a4b', È: 'E4a2b', Ê: 'E1a3b5a', À: 'A4a2b', é: 'e276b', è: 'e472b', à: 'a472b', ê: 'e172947', û: 'u172947', ô: 'o172947', ï: 'i', Ô: 'O1a3b5a', â: 'a172947', î: 'i172947', ë: 'e1819|4849' };
const chiffre = (c) => parseInt(c, 16);

/** Longueur d'une ligne, pour un corps donné (hauteur des capitales, en pixels). */
export const longueur = (texte, k) => ([...texte.replaceAll('\'', '’')].reduce((s, c) => s + largeur(ACCENTS[c]?.[0] ?? c) + 1.9, -1.9) / 9) * k;

/** Trace une ligne à partir de (px, y). k : hauteur des capitales. r : hasard. trait : épaisseur, en part de k. */
export function tracer(x, texte, px, y, k, r, { penche = 0.15, trait = 0.08, tremble = 1 } = {}) {
  const u = k / 9;
  x.lineCap = x.lineJoin = 'round';
  for (const signe of texte.replaceAll('\'', '’')) {
    const a = ACCENTS[signe], c = a?.[0] ?? signe, bas = TRAITS[c]?.[0] === '_' ? 3 : 0, d = TRAITS[c]?.replace('_', ''), j = () => (r() - 0.5) * 0.75 * tremble;
    if (d) {
      const t = (r() - 0.5) * 0.10 * tremble, e = 1 + (r() - 0.5) * 0.12 * tremble, dy = (r() - 0.5) * 0.9 * tremble;
      const place = (p) => { const X = (p[0] + p[1] * penche) * e, Y = p[1] * e + dy; return [px + (X * Math.cos(t) - Y * Math.sin(t)) * u, y - (Y * Math.cos(t) + X * Math.sin(t)) * u]; };
      const traits = a && a.length > 1 ? [...d.split('|'), ...a.slice(1).split('|').map((t) => t.match(/../g).join(' '))] : d.split('|');
      for (const s of traits) {
        const courbe = s[0] === '~', P = s.replace('~', '').split(' ').map((q) => place([chiffre(q[0]) + j(), chiffre(q[1]) - bas + j()]));
        if (courbe && s.slice(1, 3) === s.slice(-2)) P[P.length - 1] = [P[0][0] + j() * u, P[0][1] + j() * u];
        x.lineWidth = k * trait * (0.85 + 0.3 * r());
        x.beginPath(); x.moveTo(...P[0]);
        if (!courbe) for (const p of P.slice(1)) x.lineTo(...p);
        else for (let i = 0; i < P.length - 1; i++) { // passe par tous les points, sans angle
          const p0 = P[i - 1] ?? P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] ?? p2;
          x.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, ...p2);
        }
        x.stroke();
      }
    }
    px += (largeur(c) + 1.9 + (r() - 0.5) * 0.5 * tremble) * u;
  }
  return px;
}
