// Ce que l'on met de côté : les documents qui restent sur la table de lecture pendant que l'on va en chercher d'autres.
// Rien n'est dessiné ici. La liste et le dessin lisent le même ordre (modele.table.documents) ; ce navigateur le retient, et lui seul.

/** Ce que la table tient sans que les documents se cachent les uns les autres. */
export const PLACES = 8;

const page = (d) => d.objet.p?.[0] || 99;
/** Par date ; le même jour, journal par journal, dans l'ordre des pages. */
const avant = (a, b) => a.objet.date.t - b.objet.date.t || a.objet.titre.nom.localeCompare(b.objet.titre.nom) || page(a) - page(b);
export const ordonner = (documents, parDate) => (parDate ? [...documents].sort(avant) : documents);

/** Les documents que nomme une liste de clés : sans doublon ni inconnu, et pas plus que la table n'en tient. */
export const nommes = (modele, cles) => [...new Set(cles)].map((cle) => ({ cle, ...modele.cles.get(cle) })).filter((d) => d.type === 'coupure' || d.type === 'numero').slice(0, PLACES);

/** La table de quelqu'un d'autre, telle qu'un lien la donne (« table=…,… ») ; rien si le lien ne nomme aucun document de la salle.
 *  Il peut en montrer deux côte à côte (« &garde=…&face=… ») : deux, leurs clés, d'abord celui que l'on garde sous les yeux. */
export function tableVenue(modele, cle) {
  const q = new URLSearchParams(cle), trouves = nommes(modele, (q.get('table') || '').split(',')), cles = trouves.map((d) => d.cle), lui = q.get('garde');
  const face = [q.get('face'), ...cles].find((x) => x !== lui && cles.includes(x));
  return trouves.length ? { id: 'table', trouves, documents: trouves, parDate: false, venue: true, deux: cles.includes(lui) && face ? [lui, face] : null } : null;
}
/** Ce que dit l'adresse d'une table : les documents, dans l'ordre où on les voit ; et les deux que l'on a côte à côte, s'il y en a. */
export const adresseDe = (table, [lui, face] = []) => (table.documents.length ? `table=${table.documents.map((d) => d.cle).join(',')}${lui ? `&garde=${lui}` : ''}${lui && face ? `&face=${face}` : ''}` : 'table');

/** Les mots-clés que partagent les notices de plusieurs coupures, le plus partagé d'abord : [mot, combien de coupures]. */
export function motsCommuns(documents) {
  const n = new Map();
  for (const { objet } of documents) for (const mot of new Set(objet.s || [])) n.set(mot, (n.get(mot) || 0) + 1);
  return [...n].filter(([, k]) => k > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
}

/** garde : { lire(), ecrire(x) }, la mémoire du navigateur. */
export function creerDecote(modele, garde) {
  const { table } = modele, cles = () => table.trouves.map((d) => d.cle);
  function mettre(liste, parDate = table.parDate) {
    Object.assign(table, { trouves: nommes(modele, liste), parDate });
    table.documents = ordonner(table.trouves, parDate);
  }
  function changer(liste, parDate) { mettre(liste, parDate); garde.ecrire({ documents: cles(), ordre: table.parDate ? 'date' : 'trouvaille' }); }
  return {
    get nombre() { return table.trouves.length; },
    get plein() { return table.trouves.length >= PLACES; },
    get cles() { return cles(); },
    a: (cle) => table.trouves.some((d) => d.cle === cle),
    /** Les mêmes documents, dans n'importe quel ordre. */
    meme: (documents) => documents.length === table.trouves.length && documents.every((d) => table.trouves.some((x) => x.cle === d.cle)),
    /** Reprend ce que ce navigateur a retenu : à l'ouverture, ou quand un autre onglet vient de le changer. */
    relire() { const x = garde.lire(); mettre(Array.isArray(x?.documents) ? x.documents : [], x?.ordre === 'date'); },
    /** Met des documents de côté, tant qu'il y a de la place. Rend le nombre de ceux qui ont été ajoutés. */
    ajouter(...liste) { const n = table.trouves.length; changer([...cles(), ...liste]); return table.trouves.length - n; },
    retirer(cle) { changer(cles().filter((x) => x !== cle)); },
    vider() { changer([]); },
    /** Par date, ou dans l'ordre où on les a trouvés. */
    trier(parDate) { changer(cles(), parDate); },
  };
}
