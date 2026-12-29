// Writes `poids` in a room's definition.js: how many bytes a visit loads, by day and in the evening, for the progress bar.
//   node tools/weights.mjs togo
// npm test recounts them the same way and fails when they are wrong.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const room = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../asset/rooms', process.argv[2] ?? 'togo'), file = path.join(room, 'definition.js');
const { default: definition } = await import(pathToFileURL(file)), size = (f) => fs.statSync(path.join(room, f)).size;
const images = fs.readdirSync(path.join(room, 'img')).filter((f) => !f.startsWith('apercu-')).map((f) => `img/${f}`), logos = Object.values(definition.logos).filter((l) => l.page).map((l) => l.f);
const weigh = (light, other) => ['data/salle.json', 'data/salle.png', 'data/matieres.json', `data/lumiere-${light}.png`, ...images.filter((f) => !f.endsWith(`-${other}.webp`)), ...logos].reduce((n, f) => n + size(f), 0);
const found = /poids: \{ jour: \d+, nuit: \d+ \}/, now = `poids: { jour: ${weigh('jour', 'nuit')}, nuit: ${weigh('nuit', 'jour')} }`, source = fs.readFileSync(file, 'utf8');
if (!found.test(source)) throw new Error(`${file} has no « poids: { jour: 0, nuit: 0 } »`);
fs.writeFileSync(file, source.replace(found, now));
console.log(source.match(found)[0], '→', now);
