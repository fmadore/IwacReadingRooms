// Les coupures et les unes, telles que la collection les garde. Le module n'en contient aucune : il les demande à Omeka, puis les met au net ici.
// Deux tailles : « large », tout de suite ; puis, pour ce qui se lit de près, une image deux fois plus fine du service IIIF.
// Une page autonome (réglage images : « copies ») a déjà ses images nettes, dans le dossier de la salle.

import { reglages, adresse, recevoir } from './adresses.js';

let sources = { clippings: {}, covers: {} }; // sources.json : où Omeka garde chaque image, et ce qu'il faut en faire
export const declarerSources = (s) => { sources = s; };

/** « coupures/<identifiant>-<morceau> » ou « unes/<identifiant> » : ce qu'en dit sources.json ; rien pour un fichier de la salle. */
function origine(f) {
  if (reglages.images !== 'omeka') return null;
  if (f.startsWith('unes/')) return sources.covers[f.slice(5)] || null;
  const m = /^coupures\/(.+)-(\d+)$/.exec(f);
  return m ? sources.clippings[m[1]]?.[m[2]] || null : null;
}
/** Cette image existe-t-elle en plus fin ? */
export const aPlusFin = (f) => !!origine(f);
/** L'adresse de l'image, sans la mettre au net : pour un navigateur qui ne laisse pas lire une image. Vide pour une couverture, dont le cachet doit rester estompé. */
export const telleQuelle = (f) => (f.startsWith('unes/') ? '' : origine(f) ? `${reglages.files}large/${origine(f).h}.jpg` : adresse(`${f}.webp`));

// ---------------------------------------------------------------- l'ouvrier

let ouvrier = null, appels = 0; const attente = new Map();
function engager() {
  if (ouvrier !== null) return ouvrier;
  try {
    ouvrier = new Worker(new URL(`net-ouvrier.js?v=${reglages.version}`, import.meta.url), { type: 'module' });
    ouvrier.onmessage = ({ data: { n, image, erreur } }) => { const a = attente.get(n); attente.delete(n); if (a) { if (image) a.rendre(image); else a.refuser(new Error(erreur)); } };
    ouvrier.onerror = () => { ouvrier = false; for (const a of attente.values()) a.ici(); attente.clear(); }; // il n'a pas pu se charger : la page fait le travail
  } catch { ouvrier = false; }
  return ouvrier;
}
const iciMeme = (blob, recette, retourne) => import('./net-ouvrier.js').then((m) => m.mettreAuNet(blob, recette, retourne));
const mettreAuNet = (blob, recette, retourne) => (engager() ? new Promise((rendre, refuser) => {
  attente.set(++appels, { rendre, refuser, ici: () => iciMeme(blob, recette, retourne).then(rendre, refuser) });
  ouvrier.postMessage({ n: appels, blob, recette, retourne });
}) : iciMeme(blob, recette, retourne));

// ---------------------------------------------------------------- demander une image

/** Reçoit une image, prête à dessiner. fine : la plus détaillée. retourne : tête en bas, pour la carte graphique. */
export async function lireImage(f, { fine = false, retourne = false, compter } = {}) {
  const o = origine(f), options = { imageOrientation: retourne ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (!o) return createImageBitmap(await recevoir(adresse(/\.\w+$/.test(f) ? f : `${f}.webp`), compter), options);
  // « !l,h » : au plus cette taille. Demander une largeur fixe échoue (400) quand l'original est plus étroit.
  const iiif = `${reglages.iiif}${o.m}/full/!1600,1600/0/default.jpg`, large = `${reglages.files}large/${o.h}.jpg`;
  const blob = await recevoir(fine ? iiif : large).catch((e) => { if (fine) throw e; return recevoir(iiif); });
  return mettreAuNet(blob, o, retourne);
}
