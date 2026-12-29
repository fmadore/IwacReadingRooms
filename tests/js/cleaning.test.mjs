// Cleaning a scan (asset/js/net.js): the paper goes to white, the ink stays, a cover is straightened.
import assert from 'node:assert/strict';
import test from 'node:test';
import { couvrir, nettoyer } from '../../asset/js/net.js';

/** An image from a function of the point: { d, l, h }, four bytes a point. */
function picture(l, h, colour) {
  const d = new Uint8ClampedArray(l * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) d.set([...colour(x, y), 255], (y * l + x) * 4);
  return { d, l, h };
}
const at = (im, x, y) => [...im.d.subarray((y * im.l + x) * 4, (y * im.l + x) * 4 + 3)];
const mean = (c) => (c[0] + c[1] + c[2]) / 3;

test('yellowed, unevenly lit paper becomes an even white, and the text stays dark', () => {
  const text = (x, y) => y % 12 < 4 && x % 9 < 6 && x > 20 && x < 300; // lines of « words », with paper around them
  const im = picture(330, 420, (x, y) => { const light = 1 - 0.28 * (x / 330) - 0.12 * (y / 420); return text(x, y) ? [58 * light, 50 * light, 44 * light] : [226 * light, 208 * light, 172 * light]; });
  const dark = mean(at(im, 318, 400)), bright = mean(at(im, 6, 6));
  assert.ok(bright - dark > 50, 'the scan is uneven to start with');
  nettoyer(im);
  const paper = [[6, 6], [318, 400], [6, 400], [318, 6], [150, 212]].map(([x, y]) => at(im, x, y));
  for (const p of paper) { assert.ok(mean(p) > 225, `paper: ${p}`); assert.ok(Math.max(...p) - Math.min(...p) < 24, `no longer yellow: ${p}`); }
  assert.ok(Math.max(...paper.map(mean)) - Math.min(...paper.map(mean)) < 14, 'even from corner to corner');
  assert.ok(mean(at(im, 111, 206)) < 110, `ink: ${at(im, 111, 206)}`);
});

test('a photograph is not mistaken for dirty paper', () => {
  const im = picture(320, 320, (x, y) => (x > 90 && x < 230 && y > 90 && y < 230 ? [96, 92, 88] : [222, 206, 176]));
  nettoyer(im);
  assert.ok(mean(at(im, 160, 160)) < 150, `the grey stays grey: ${at(im, 160, 160)}`);
  assert.ok(mean(at(im, 20, 20)) > 225);
});

test('a cover photographed askew comes out straight, at the size asked for', () => {
  // A red page with a blue corner mark, leaning in a grey picture.
  const c = [[40, 30], [250, 44], [262, 350], [26, 338]]; // its corners, clockwise from the top left
  const inside = (x, y) => c.every(([ax, ay], i) => { const [bx, by] = c[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
  const im = picture(300, 380, (x, y) => (inside(x, y) ? (x < 90 && y < 90 ? [40, 60, 190] : [205, 60, 50]) : [128, 128, 128]));
  const out = couvrir(im, { c }, 220, 310);
  assert.deepEqual([out.l, out.h], [220, 310]);
  const blue = at(out, 14, 14), red = [at(out, 200, 20), at(out, 200, 290), at(out, 20, 290)];
  assert.ok(blue[2] > blue[0], `the mark is in the top left corner: ${blue}`);
  for (const r of red) assert.ok(r[0] > r[1] + 60 && r[0] > r[2] + 60, `red to the edges, no grey: ${r}`);
});
