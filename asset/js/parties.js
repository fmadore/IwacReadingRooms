// Ce qu'une grande salle ne donne qu'à la demande, titre par titre : les résumés, l'adresse des images, les sommaires (definition.parties).
// Rien de cela n'est chargé à l'ouverture. Un fichier qui manque n'est pas une erreur : ce titre n'a rien de tel.
// Une panne du réseau, elle, s'oublie : la prochaine fois, on redemande.

import { LIEU } from './lieu.js';
import { reglages, recevoirJson } from './adresses.js';
import { documentDe } from './images.js';
import { numeroDans, resumer, detailler } from './modele.js';

const demandes = new Map(); // fichier → ce qu'il donne
function partie(f) {
  if (!demandes.has(f)) demandes.set(f, recevoirJson(f).catch((e) => { if (e.statut === 404) return {}; demandes.delete(f); throw e; }));
  return demandes.get(f);
}

/** Range dans le modèle ce qui manque encore à un document : le résumé d'une coupure, le sommaire d'un numéro. Rend faux s'il n'a pas pu venir. */
export async function completer(x) {
  if (!LIEU.parties) return true;
  try {
    if (x.m) { if (x.r === undefined) resumer(x, (await partie(`data/summaries.${reglages.lang}/${x.titre.id}.json`))[numeroDans(x.f)]); }
    else if (!x.toc) detailler(x, x.titre.sommaire === false ? [] : (await partie(`data/toc/${x.titre.id}/${x.date.a}.json`))[numeroDans(x.f)] || []); // la salle dit quels périodiques n'en ont aucun : on ne demande rien
    return true;
  } catch (e) { console.warn(e); return false; }
}

/** Où Omeka garde les images, titre par titre : [ce que lit images.js, ce qui le remplit pour une image donnée]. */
export function sourcesParTitre(modele) {
  const sources = { clippings: {}, covers: {} };
  return [sources, async (f) => {
    const de = documentDe(f), x = modele.cles.get(de).objet;
    const s = (await partie(`data/sources/${x.titre.id}.json`))[numeroDans(x.f)];
    if (!s) return;
    if (!x.m) sources.covers[de] = typeof s === 'string' ? { h: s, telle: true } : s; // telle : sans recette, une couverture se montre comme la collection la garde
    else sources.clippings[de] = typeof s === 'string' ? { 1: { h: s } } : s;
  }];
}
