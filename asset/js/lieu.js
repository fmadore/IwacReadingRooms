// La salle ouverte. Ce qui lui est propre (ses titres, ses meubles, ses textes) vient de rooms/<salle>/definition.js.
// Le moteur ne nomme aucune salle et aucun journal : tests/js/rooms.test.mjs y veille.

/** Ce qu'une salle peut taire : comment est fait un journal ordinaire, en centimètres (docs/ROOMS.md). */
const ORDINAIRE = {
  page: { l: 29, marge: 1.5, haut: 2.7, une: 8.2, bas: 39.8, n: 6, col: 4.42, g: 0.5 },
  format: { l: 29, h: 41 },
  journaux: { '': { n: 5, cadre: 0.14, gouttiere: 0.5 } },
};

export let LIEU = null;
export function ouvrirLieu(definition) { LIEU = { ...ORDINAIRE, ...definition }; }
