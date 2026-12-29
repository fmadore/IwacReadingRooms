// Met au net les images de la collection à côté du fil principal, pour que la salle ne s'arrête pas pendant ce temps.
// Le même fichier sert d'ouvrier (Web Worker) et, là où il n'y en a pas, de module ordinaire : voir images.js.

import { nettoyer, couvrir } from './net.js';

const toile = (l, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(l, h); const c = document.createElement('canvas'); c.width = l; c.height = h; return c; };
/** Certains navigateurs brouillent la lecture d'une image pour ne pas être reconnus. Le calcul n'aurait alors aucun sens. */
let franc = null;
function lisible() {
  if (franc === null) { const x = toile(2, 2).getContext('2d', { willReadFrequently: true }); x.fillStyle = '#336699'; x.fillRect(0, 0, 2, 2); const d = x.getImageData(0, 0, 2, 2).data; franc = d[0] === 0x33 && d[1] === 0x66 && d[2] === 0x99 && d[12] === 0x33; }
  return franc;
}

/** recette : { r : la part à rogner [gauche, haut, droite, bas] } pour une coupure, { c, w, k, t, b } pour une couverture (net.js).
 *  retourne : tête en bas, comme la carte graphique le veut. Rend une ImageBitmap. */
export async function mettreAuNet(blob, recette, retourne = false) {
  if (!lisible()) throw new Error('Ce navigateur ne laisse pas lire les images.');
  const source = await createImageBitmap(blob), [g, haut, d, bas] = (recette.r || [0, 0, 0, 0]).map((p, i) => Math.round(p * (i % 2 ? source.height : source.width)));
  const l = source.width - g - d, h = source.height - haut - bas, x = toile(l, h).getContext('2d', { willReadFrequently: true });
  x.drawImage(source, -g, -haut);
  const im = { d: x.getImageData(0, 0, l, h).data, l, h };
  let net = im;
  if (recette.c) { const e = source.width / recette.w; net = couvrir(im, { ...recette, c: recette.c.map((p) => p.map((v) => v * e)) }); } else nettoyer(im); // les coins ont été relevés sur une image de w points de large
  source.close();
  return createImageBitmap(new ImageData(net.d, net.l, net.h), { imageOrientation: retourne ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = async ({ data: { n, blob, recette, retourne } }) => {
    try { const image = await mettreAuNet(blob, recette, retourne); globalThis.postMessage({ n, image }, [image]); } catch (e) { globalThis.postMessage({ n, erreur: String(e?.message || e) }); }
  };
}
