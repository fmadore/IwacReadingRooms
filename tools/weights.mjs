// Writes `poids` in a room's definition.js: how many bytes a visit loads, by day and in the evening, for the progress bar.
//   node tools/weights.mjs togo
// npm test counts them again with `loaded`, and fails when they are wrong.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirLieu } from '../asset/js/lieu.js';
import { attendues } from '../asset/js/modele.js';
import { openRoom } from '../tests/js/room.mjs';

/** The files of a room that its drawing waits for, in one light: its shape, its materials, its light, and the real pictures printed on what it shows. asset/js/salle.js asks for the same ones. */
export function loaded({ definition, model, json }, light) {
  ouvrirLieu(definition); // the last room opened may be another one
  const materials = Object.entries(json('data/matieres.json')).filter(([, m]) => m.image);
  const pictures = [
    ...materials.flatMap(([name, m]) => (name === 'imprime' && !m.plis ? [m.image] : [m.image, `${m.image}-r`])), 'salissures', 'fissures', 'contacts', `lumiere-sol-${light}`, `lumiere-murs-${light}`,
    ...(definition.planche ? ['unes'] : []), ...(definition.chemin ? ['chemin'] : []),
  ];
  return [...new Set(['data/salle.json', 'data/salle.png', 'data/matieres.json', `data/lumiere-${light}.png`, ...pictures.map((f) => `img/${f}.webp`), ...attendues(json('data/salle.json'), model)])];
}
export const weigh = (room, files) => files.reduce((n, f) => n + fs.statSync(room.file(f)).size, 0);

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const room = await openRoom(process.argv[2] ?? 'togo'), file = room.file('definition.js'), source = fs.readFileSync(file, 'utf8');
  const found = /poids: \{ jour: \d+, nuit: \d+ \}/, now = `poids: { jour: ${weigh(room, loaded(room, 'jour'))}, nuit: ${weigh(room, loaded(room, 'nuit'))} }`;
  if (!found.test(source)) throw new Error(`${file} has no « poids: { jour: 0, nuit: 0 } »`);
  fs.writeFileSync(file, source.replace(found, now));
  console.log(source.match(found)[0], '→', now);
}
