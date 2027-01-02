// What the drawing works out before it draws: walls, windows, lamps, sheets of texts, what one points at. No browser is needed.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../../asset/js/plan.js';
import { openRoom, ROOMS } from './room.mjs';

const LARGE = [-480, 480, -760, 500, 320]; // a room of any other size
const area = (l) => l.reduce((n, [a, b, y0, y1]) => n + (b - a) * (y1 - y0), 0);

test('the plan of the walls follows the room', async () => {
  const { json } = await openRoom('togo'), { piece } = json('data/salle.json');
  assert.deepEqual(P.planDesMurs(piece), { p: 225, l: 90, h: 75, devant: 100, large: 225, hauteur: 315 });
  assert.deepEqual(P.planDesMurs(LARGE), { p: 315, l: 240, h: 80, devant: 250, large: 490, hauteur: 480 });
  // The numbers the first room was drawn with, to the last digit: they are written into the program of its walls.
  assert.deepEqual(P.nombresDesMurs(piece, 92), {
    PLAN_HAUT: '300.0', PLAN_MP: '1.0', PLAN_MH: '2.6', PLAN_ML: '2.3', PLAN_P: '1.0', PLAN_L: '0.4', PLAN_D: '100.0 / 225.0', PLAN_W: '90.0', PLAN_H1: '75.0', PLAN_H2: '150.0', PLAN_H3: '225.0', PLAN_H: '315.0',
    PLAN_CM: '900.0, 1260.0', COULE_A: '24.0', COULE_B: '90.0', COULE_C: '92.0', COULE_D: '97.0',
  });
  for (const [k, v] of Object.entries(P.nombresDesMurs(LARGE, 190))) for (const x of v.split(/[,/]/)) assert.match(x.trim(), /^\d+\.\d+$/, `${k}: a whole number is not a float in GLSL`);
});

test('a wall opens where its windows are, and nowhere else', () => {
  assert.deepEqual(P.percer(0, 900, 300), [[0, 900, 0, 300]], 'no window: one plain wall');
  const six = Array.from({ length: 6 }, (_, i) => [40 + i * 140, 140 + i * 140, 190, 260]);
  for (const holes of [[[340, 500, 98, 243]], six, [...six].reverse()]) {
    const wall = P.percer(0, 900, 300, holes);
    assert.equal(wall.length, 3 * holes.length + 1);
    assert.equal(area(wall), 900 * 300 - area(holes));
    for (const [a, b, y0, y1] of wall) for (const [c, d, z0, z1] of holes) assert.ok(b <= c || a >= d || y1 <= z0 || y0 >= z1, `${[a, b, y0, y1]} covers a window`);
  }
  assert.deepEqual(P.baies({ x: [1, 2], y: [3, 4] }, 'x'), [[1, 2, 3, 4]], 'a single window, as the first room writes it');
  assert.deepEqual(P.baies({ baies: six }, 'z'), six);
  assert.deepEqual(P.baies(null, 'x'), []);
});

test('each lamp has its own brightness, or that of its kind', () => {
  const light = { tube: [9, 9, 9], ampoule: [5, 3, 1], ciel: [2, 3, 4], eteint: [1, 1, 1] }, lamps = [{ g: 'tube' }, { g: 'tube' }, { g: 'globe' }];
  assert.deepEqual(P.clartes(lamps, light)[1], [9, 9, 9], 'on, unless told otherwise');
  assert.deepEqual(P.clartes(lamps, { ...light, allume: [1, 0, 0] }).map((c) => c[0]), [9, 1, 1]);
  assert.deepEqual(P.clartes(lamps, { ...light, allume: { tube: 0, globe: 1 } }).map((c) => c[0]), [1, 1, 1.5]);
  assert.deepEqual(P.clartes(lamps, { ...light, allume: { tube: 0.5 } })[0], [5, 5, 5]);
});

test('every text has its place on the sheet, however many there are', () => {
  const sizes = (count) => Array.from({ length: count }, (_, i) => ({ l: 40 + ((i * 97) % 460), h: 20 + ((i * 53) % 380) }));
  for (const count of [1, 45, 280, 900]) {
    const { L, H, tailles, places } = P.tenir(sizes(count), 2048);
    assert.ok(L <= 4096 && H <= 4096, `${count}: ${L} × ${H}`);
    const boxes = places.map(({ x, y }, i) => [x, x + tailles[i].l, y, y + tailles[i].h]);
    assert.equal(boxes.length, count);
    for (const [i, [a, b, c, d]] of boxes.entries()) {
      assert.ok(a >= 0 && c >= 0 && b <= L && d <= H, `${count}, ${i} runs off the sheet`);
      for (const [e, f, g, h] of boxes.slice(i + 1)) assert.ok(b <= e || a >= f || d <= g || c >= h, `${count}: two texts overlap`);
    }
    if (count <= 45) assert.deepEqual(tailles, sizes(count), 'nothing is made smaller without need');
  }
});

test('one points at the smallest thing under the finger', () => {
  const zones = [{ a: 'trolley', x: [0, 100], y: [0, 110], z: [0, 60] }, { a: 'newspaper', x: [20, 50], y: [90, 100], z: [10, 40] }, { a: 'wall', x: [-500, 500], y: [0, 300], z: [-10, 0] }];
  assert.equal(P.zoneDe(zones, [30, 95, 20]).a, 'newspaper');
  assert.equal(P.zoneDe(zones, [80, 95, 20]).a, 'trolley');
  assert.equal(P.zoneDe(zones, [80, 200, 30]), null);
});

test('a volume comes straight out of its shelf, whichever way the shelf looks', () => {
  assert.deepEqual([0, 0.05, -0.05, Math.PI / 2, -Math.PI / 2 + 0.03, Math.PI].map((r) => P.versAllee(r).map((x) => x + 0)), [[0, 1], [0, 1], [0, 1], [1, 0], [-1, 0], [0, -1]]);
  const [x, z] = P.versAllee(0.6);
  assert.ok(Math.abs(Math.hypot(x, z) - 1) < 1e-9 && x > 0.5, 'one left at an angle on a table comes out at that angle');
});

test('the issues that are not drawn come from the stand of their title, not from a showcase', () => {
  const objects = [{ coin: 'showcase' }, {}, {}], title = [{ n: '1' }, { n: '2', dessin: 0 }, { n: '3', dessin: 1 }, { n: '4', dessin: 2 }];
  assert.equal(P.auPupitre(title, objects).n, '3');
  assert.equal(P.auPupitre(title.slice(0, 2), objects), undefined, 'on show, but nowhere on a stand');
});

for (const id of ROOMS) {
  test(`${id}: its plan can be drawn`, async () => {
    const { json, definition } = await openRoom(id), J = json('data/salle.json'), [x0, x1, z0, z1, high] = J.piece;
    assert.ok(J.objets.length <= P.OBJETS.l * P.OBJETS.h, 'one point of a picture for each object');
    for (const [k, axis, a, b] of [['fond', 'x', x0, x1], ['droite', 'z', z0, z1]]) for (const [c, d, y0, y1] of P.baies(J.fenetres[k], axis)) assert.ok(a < c && c < d && d < b && y0 > 0 && y0 < y1 && y1 < high, `${k}: a window outside its wall`);
    const stops = json('data/stops.json'), places = Object.keys(stops);
    for (const light of Object.values(definition.ambiances)) {
      if (Array.isArray(light.allume)) assert.equal(light.allume.length, J.lampes?.length ?? 4, 'allume: one value a lamp; without a list, three tubes and a bulb');
      for (const place of Object.keys(light.oeil || {})) assert.ok(places.includes(place), `oeil: ${place} is not a stop`);
    }
    for (const z of J.zones || []) for (const q of ['x', 'y', 'z']) assert.ok(z[q][0] < z[q][1], JSON.stringify(z));
    for (const { arret } of [...(J.zones || []), ...definition.periodiques, ...(definition.coins || [])]) if (arret) assert.ok(places.includes(arret), `${arret}: nobody can stand there`);
    for (const { a } of J.objets) if (a) assert.ok(places.includes(a), `${a}: an object seen from nowhere`);
    for (const { k, coin } of J.objets) if (coin) assert.ok(places.includes(coin) && definition.coins.some((c) => c.id === coin), `${k} is on show in ${coin}, which is no corner of this room`);
    for (const { oeil, vise, champ, debout } of Object.values(stops)) for (const s of [{ oeil, vise, champ }, ...(debout ? [debout] : [])]) {
      assert.ok(s.oeil.length === 3 && s.vise.length === 3 && s.champ > 10 && s.champ < 90);
      assert.ok(s.oeil[0] > x0 && s.oeil[0] < x1 && s.oeil[2] > z0 && s.oeil[2] < z1 && s.oeil[1] > 0 && s.oeil[1] < high, `an eye outside the room: ${s.oeil}`);
    }
  });
}

test('grande-salle: catalogue views face the bay with the most marked volumes of each title', async () => {
  const { model, json } = await openRoom('grande-salle');
  const stops = json('data/stops.json'), { objets, zones } = json('data/salle.json');
  const bays = new Set(zones.map((z) => z.arret).filter(Boolean));
  const shelved = new Map(objets.filter((o) => o.g === 'volume' && bays.has(o.a)).map((o) => [o.k, o]));
  for (const t of model.titres.filter((title) => title.volumes.length)) {
    const books = t.volumes.map((v) => shelved.get(v.id)).filter((v) => v?.signets.length);
    const byBay = Object.values(Object.groupBy(books, (v) => v.a));
    const most = Math.max(...byBay.map((l) => l.length));
    const main = stops[`titre-${t.id}`];
    for (const view of [main, main.debout]) {
      // Allow half a bay in landscape, half a stack in portrait, and one shelf vertically.
      const [x, y, z] = view.vise;
      assert.ok(byBay.some((l) => l.length === most && l.some(({ p: [a, b, c] }) => (
        Math.abs(x - a) < (view === main ? 32 : 12) && Math.abs(y - b) < 40 && Math.abs(z - c) < 22
      ))), `${t.nom} at ${view.vise}`);
    }
  }
});

test('grande-salle: both ends of each cabinet of loose issues fit in the frame', async () => {
  const { json } = await openRoom('grande-salle');
  const stops = json('data/stops.json'), { objets } = json('data/salle.json');
  const cabinets = Object.keys(stops).filter((key) => key.startsWith('vrac-casiers-'));
  assert.equal(cabinets.length, 3);
  for (const key of cabinets) {
    const issues = objets.filter((o) => o.tas === key);
    assert.ok(issues.length);
    for (const [width, height] of [[800, 600], [390, 844], [320, 740]]) {
      const { oeil, vise, champ } = width < height ? stops[key].debout : stops[key];
      assert.equal(oeil[0], vise[0], 'the camera faces the cabinet squarely');
      // Use the narrowest horizontal field at eye level, allowing for the 76° cap in scene.js.
      const aspect = width / height;
      const slope = Math.min(Math.tan(38 * Math.PI / 180), Math.tan(champ * Math.PI / 360) * Math.max(1, 4 / 3 / aspect));
      for (const { k, pose: [x, z] } of issues) {
        const halfWidth = (oeil[2] - z - 11) * slope * aspect;
        assert.ok(Math.abs(x - oeil[0]) + 14.5 < halfWidth, `${key} at ${width} px cuts off ${k}`);
      }
    }
  }
});
