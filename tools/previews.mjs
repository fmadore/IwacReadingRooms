// Photographs a room for the pictures shown while it loads, and by the block: img/apercu-{jour,nuit}[-large].webp.
//   node tools/previews.mjs togo [folder]
// Do it after any change of light, furniture or place of the camera at the entrance. It opens the room in Chromium with the
// graphics card; without one (SwiftShader) it takes minutes. The weights in definition.js do not count these pictures.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { serve } from '../tests/browser/server.mjs';

const [room = 'togo', folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../asset/rooms', room, 'img')] = process.argv.slice(2);
// A telephone held upright, then the wide picture. The block shows the second one sharp; the first is only seen blurred.
const SHAPES = { '': { width: 550, height: 1244, scale: 2, to: 550 }, '-large': { width: 1600, height: 872, scale: 1.5, to: 1600 } };
const { server, base } = await serve(), browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
for (const [light, colorScheme] of [['jour', 'light'], ['nuit', 'dark']]) {
  for (const [suffix, { width, height, scale, to }] of Object.entries(SHAPES)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme });
    await page.goto(`${base}/s/westafrica/reading-room/${room}`);
    await page.waitForFunction(() => document.getElementById('app').dataset.dessin, null, { timeout: 240_000 });
    await page.addStyleTag({ content: '.astuce, .bas, .attente, .bulle, .pas { display: none !important }' });
    await page.waitForTimeout(3500); // the first shadows, and the end of the fade
    const shot = await page.locator('.salle').screenshot({ timeout: 60_000 });
    const picture = await page.evaluate(async ({ png, to: w }) => {
      const im = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), c = new OffscreenCanvas(w, Math.round((w * im.height) / im.width)), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      return { size: [c.width, c.height], bytes: [...new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.72 })).arrayBuffer())] };
    }, { png: shot.toString('base64'), to });
    fs.writeFileSync(path.join(folder, `apercu-${light}${suffix}.webp`), Buffer.from(picture.bytes));
    console.log(light + suffix, picture.size.join(' × '), Math.round(picture.bytes.length / 1024), 'KB');
    await page.close();
  }
}
await browser.close(); server.closeAllConnections(); server.close();
