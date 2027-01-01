// Les coupures et les unes, telles que la collection les garde. Le module n'en contient aucune : il les demande à Omeka, puis les met au net ici.
// Deux tailles : « large », tout de suite ; puis, pour ce qui se lit de près, une image deux fois plus fine du service IIIF, quand on sait où la demander.
// Une troisième, « medium », toute petite, pour les listes d'une grande salle : des dizaines de couvertures d'un coup.
// Une page autonome (réglage images : « copies ») a déjà ses images nettes, dans le dossier de la salle.

import { reglages, adresse, recevoir } from './adresses.js';

let sources = { clippings: {}, covers: {} }, apporter = null; // sources.json : où Omeka garde chaque image, et ce qu'il faut en faire
/** parTitre : dans une grande salle, ce qui va chercher les sources du titre dont on demande une image (parties.js). */
export const declarerSources = (s, parTitre = null) => { sources = s; apporter = parTitre; };

/** L'identifiant du document dont c'est une image ; rien pour un fichier de la salle. */
export const documentDe = (f) => { const [, une, coupure] = /^(?:unes\/(.+)|coupures\/(.+)-\d+)$/.exec(f) || []; return une || coupure; };
const tenus = reglages.held && new Set(reglages.held);
/** Cette page n'a-t-elle pas emporté cette image ? */
export const absente = (f) => !!tenus && !!documentDe(f) && !tenus.has(documentDe(f));

/** « coupures/<identifiant>-<morceau> » ou « unes/<identifiant> » : ce qu'en dit sources.json ; rien pour un fichier de la salle. */
function origine(f) {
  if (reglages.images !== 'omeka') return null;
  if (f.startsWith('unes/')) return sources.covers[f.slice(5)] || null;
  const m = /^coupures\/(.+)-(\d+)$/.exec(f);
  return m ? sources.clippings[m[1]]?.[m[2]] || null : null;
}
/** Cette image existe-t-elle en plus fin ? */
export const aPlusFin = (f) => !!origine(f)?.m;
/** L'adresse de l'image, sans la mettre au net : pour un navigateur qui ne laisse pas lire une image. Vide pour une couverture qui a une recette : son cachet doit rester estompé. */
export function telleQuelle(f) {
  const o = origine(f);
  if (f.startsWith('unes/') && !o?.telle) return '';
  return o ? `${reglages.files}large/${o.h}.jpg` : reglages.images === 'omeka' ? '' : adresse(`${f}.webp`);
}

// ---------------------------------------------------------------- les ouvriers

// Un ouvrier nettoie une image à la fois. Une table pleine en demande huit d'un coup : on en engage alors d'autres, trois au plus.
const EQUIPE = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)), libres = [], file = [];
let engages = 0, sans = false; // sans : ce navigateur n'a pas pu en engager, la page fait le travail
const iciMeme = ({ image: [blob, recette, retourne], rendre, refuser }) => import('./net-ouvrier.js').then((m) => m.mettreAuNet(blob, recette, retourne)).then(rendre, refuser);
function engager() {
  const w = new Worker(new URL(`net-ouvrier.js?v=${reglages.version}`, import.meta.url), { type: 'module' });
  let tache = null;
  w.onmessage = ({ data: { image, erreur } }) => { const { rendre, refuser } = tache; tache = null; libres.push(o); if (image) rendre(image); else refuser(new Error(erreur)); distribuer(); };
  w.onerror = () => { sans = true; if (tache) file.push(tache); tache = null; distribuer(); }; // il n'a pas pu se charger
  const o = { donner(t) { tache = t; w.postMessage(t.image); } };
  engages++;
  return o;
}
function distribuer() {
  while (file.length) {
    let o = null;
    if (!sans) try { o = libres.pop() || (engages < EQUIPE ? engager() : null); if (!o) return; } catch { sans = true; }
    // la dernière demandée d'abord : c'est elle que l'on attend. Une image fine ne passe jamais avant une image que l'on n'a pas encore du tout
    const i = file.findLastIndex((x) => !x.fine), [t] = file.splice(i < 0 ? -1 : i, 1);
    if (sans) iciMeme(t); else o.donner(t);
  }
}
const mettreAuNet = (fine, ...image) => new Promise((rendre, refuser) => { file.push({ fine, image, rendre, refuser }); distribuer(); });

// ---------------------------------------------------------------- demander une image

/** Reçoit une image, prête à dessiner. fine : la plus détaillée ; petite : une vignette. retourne : tête en bas, pour la carte graphique. */
export async function lireImage(f, { fine = false, petite = false, retourne = false, compter } = {}) {
  const options = { imageOrientation: retourne ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (absente(f)) throw new Error(`Image restée dans la collection : ${f}`);
  let o = origine(f);
  if (!o && reglages.images === 'omeka' && documentDe(f)) { await apporter?.(f); o = origine(f); if (!o) throw new Error(`Image sans adresse : ${f}`); }
  if (!o) return createImageBitmap(await recevoir(adresse(/\.\w+$/.test(f) ? f : `${f}.webp`), compter), options);
  // « !l,h » : au plus cette taille. Demander une largeur fixe échoue (400) quand l'original est plus étroit.
  const iiif = `${reglages.iiif}${o.m}/full/!1600,1600/0/default.jpg`, large = `${reglages.files}${petite ? 'medium' : 'large'}/${o.h}.jpg`;
  const blob = await recevoir(fine ? iiif : large).catch((e) => { if (fine || !o.m) throw e; return recevoir(iiif); });
  return o.telle ? createImageBitmap(blob, options) : mettreAuNet(fine, blob, o, retourne);
}
