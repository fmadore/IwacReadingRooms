// Où se posent les documents mis de côté : étalés quand on les regarde, en pile quand on en a un autre en main.
// Des nombres seulement, en centimètres depuis le milieu du poste de lecture : x vers la droite, z vers le lecteur, y vers le haut.
// La place libre sur la table vient de la salle (LIEU.plateau) : une lampe ou des volumes en prennent parfois un bout.

/** Un hasard qui se répète : le même document se pose toujours de la même façon. */
const alea = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x) - 0.5; };
const JEU = 2.4; // entre deux documents, quand il y a la place

/** Un rang, de gauche à droite, devant le lecteur autant que possible. Trop serrés, ils se chevauchent, chacun par-dessus celui de gauche. */
function rang(docs, [a, b], z) {
  const somme = docs.reduce((s, d) => s + d.l, 0), jeu = docs.length > 1 ? Math.min(JEU, (b - a - somme) / (docs.length - 1)) : 0, large = somme + jeu * (docs.length - 1);
  let x = Math.max(a, Math.min(b - large, -large / 2));
  return {
    large, montre: Math.min(1, ...docs.slice(0, -1).map((d) => (d.l + Math.min(0, jeu - 0.8)) / d.l)), // montre : ce que l'on voit du plus caché ; posés un peu de travers, ils se touchent avant de se recouvrir
    places: docs.map((d, i) => {
      const p = { x: x + d.l / 2, z: z(d) + alea(d.id * 3.1) * 1.1, r: alea(d.id * 7.7) * 0.045, y: jeu < 0.6 ? i * 0.4 : 0, tasse: jeu < 0.6 && i < docs.length - 1 ? 2.8 : 0 };
      x += d.l + jeu;
      return p;
    }),
  };
}

/** docs : [{ l, h, id }], dans l'ordre. plateau : la place libre (LIEU.plateau). vue : la forme de l'image, [largeur, hauteur].
 *  Un rang, ou deux : ce qui montre le plus grand le document que l'on voit le moins bien. Rend une place par document : { x, z, r, y, tasse } ; tasse, de 0 à 3 : ce qui est dessous s'aplatit, sinon ses coins traverseraient. */
export function etaler(docs, plateau, [largeur, hauteur]) {
  if (!docs.length) return [];
  const [z0, z1] = plateau.z, n = docs.length, haut = (l) => Math.max(...l.map((d) => d.h));
  const un = () => { const h = haut(docs), q = rang(docs, plateau.x, () => Math.max(z0 + h / 2, plateau.devant + h / 2 + 0.6)); return { ...q, prof: h, egal: 1 }; };
  // le rang du fond se lit d'abord : k documents, entre les volumes et la lampe
  const deux = (k) => {
    const fond = docs.slice(0, k), devant = docs.slice(k), H = haut(fond) + haut(devant), jeu = Math.min(JEU, z1 - z0 - H - 2), milieu = (z0 + z1 - 2) / 2;
    const zf = milieu - (H + jeu) / 2 + haut(fond) / 2, zd = Math.max(milieu + (H + jeu) / 2 - haut(devant) / 2, plateau.devant + haut(devant) / 2 + 0.6);
    const F = rang(fond, plateau.fond, () => zf), D = rang(devant, plateau.x, () => zd);
    // serrés, ceux de devant passent par-dessus : ils cachent le bas des autres, jamais le nom ni la date, qui sont en haut
    if (jeu < 1.6) { const dessus = Math.max(...F.places.map((p) => p.y)) + 0.5; for (const p of D.places) p.y += dessus; for (const p of F.places) p.tasse = 2.8; }
    return { large: Math.max(F.large, D.large), montre: Math.min(F.montre * (1 + Math.min(0, jeu) / haut(fond)), D.montre), prof: H + jeu, egal: 1 - 0.04 * Math.abs(k - n / 2), places: [...F.places, ...D.places] };
  };
  const essais = [un(), ...[0, -1, 1].map((e) => Math.floor(n / 2) + e).filter((k) => k > 0 && k < n).map(deux)];
  const note = (q) => Math.min(largeur / (q.large + 6), hauteur / (q.prof + 9)) * q.montre ** 1.5 * q.egal; // à quelle taille, et surtout combien on en voit : le nom et la date ne se cachent jamais ; à peu près pareil, deux rangs égaux
  return essais.reduce((a, b) => (note(b) > note(a) ? b : a)).places;
}

/** Celui que l'on lit, le i-ème, passe par-dessus les voisins qui le cachent. Change ces places. */
export function lever(docs, places, i) {
  const a = places[i], d = docs[i], sur = places.flatMap((b, j) => (j !== i && b.y >= a.y && Math.abs(b.x - a.x) < (d.l + docs[j].l) / 2 && Math.abs(b.z - a.z) < (d.h + docs[j].h) / 2 ? [j] : []));
  if (!sur.length) return;
  a.y = Math.max(...sur.map((j) => places[j].y + (docs[j].e || 0))) + 0.9; a.tasse = 0;
  for (const j of sur) places[j].tasse = 2.8;
}

/** En pile, à droite du document que l'on a en main. bord : jusqu'où va ce document. Le dernier est dessus. */
export function empiler(docs, plateau, bord) {
  const large = Math.max(0, ...docs.map((d) => d.l)), long = Math.max(0, ...docs.map((d) => d.h)), x = Math.min(plateau.bout - large / 2, bord + 3 + large / 2), z = Math.max(6, plateau.devant + long / 2 + 2.4);
  let y = x + large / 2 > plateau.x[1] ? plateau.epais : 0; // tout au bout, elle se pose sur ce qui traîne
  return docs.map((d, i) => {
    const p = { x: x + alea(d.id * 5.3) * 3.4, z: z + alea(d.id * 2.9) * 3.4, r: alea(d.id * 9.1) * 0.13, y, tasse: i < docs.length - 1 ? 2.8 : 0.2 };
    y += d.e + 0.16;
    return p;
  });
}
