// Après planches.py. La liste ne doit pas télécharger les pochettes de disques pour une seule une.
// On découpe les cases publiques de la planche livrée, sans accès à la collection ou aux fichiers de travail.
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { openRoom } from '../../../tests/js/room.mjs';
import { sansImage } from '../../../asset/js/modele.js';

const { model, definition: { planche }, file } = await openRoom('grande-salle');
const cases = model.numeros.filter((x) => x.u >= 0 && !sansImage(x)).map(({ f, u }) => ({ f, u }));
const source = await fs.readFile(file('img/unes.webp'), 'base64');
const navigateur = await chromium.launch();
try {
  const page = await navigateur.newPage();
  const images = await page.evaluate(async ({ source, cases, planche: { colonnes, rangs, l, h } }) => {
    const une = new Image();
    une.src = 'data:image/webp;base64,' + source;
    await une.decode();
    if (une.width !== colonnes * l || une.height !== rangs * h) throw new Error('Dimensions de la planche');
    const toile = document.createElement('canvas'), ctx = toile.getContext('2d');
    toile.width = 192;
    toile.height = Math.round(h * toile.width / l);
    ctx.imageSmoothingQuality = 'high';
    return cases.map(({ f, u }) => {
      if (!Number.isInteger(u) || u >= rangs * colonnes) throw new Error(f);
      ctx.drawImage(une, u % colonnes * l, Math.floor(u / colonnes) * h, l, h, 0, 0, toile.width, toile.height);
      return [f, toile.toDataURL('image/webp', 0.74).split(',')[1]];
    });
  }, { source, cases, planche });
  await fs.mkdir(file(planche.vignettes), { recursive: true });
  for (const [f, image] of images) await fs.writeFile(file(`${planche.vignettes}/${f}.webp`), image, 'base64');
  console.log(images.length, 'vignettes');
} finally {
  await navigateur.close();
}
