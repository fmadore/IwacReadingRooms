// La salle ouverte. Ce qui lui est propre (ses titres, ses meubles, ses textes) vient de rooms/<salle>/definition.js.
// Le moteur ne nomme aucune salle et aucun journal : tests/js/rooms.test.mjs y veille.

export let LIEU = null;
export function ouvrirLieu(definition) { LIEU = definition; }
