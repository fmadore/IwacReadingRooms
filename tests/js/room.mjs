// Opens a room without a browser, as asset/js/app.js does: for the tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ouvrirLieu } from '../../asset/js/lieu.js';
import { construire } from '../../asset/js/modele.js';

export const asset = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../asset');
export const ROOMS = fs.readdirSync(path.join(asset, 'rooms')).filter((id) => fs.existsSync(path.join(asset, 'rooms', id, 'room.json'))); // as PHP does: a folder without its card is not a room yet

export async function openRoom(id, lang = 'fr') {
  const folder = path.join(asset, 'rooms', id), file = (f) => path.join(folder, f);
  const json = (f) => JSON.parse(fs.readFileSync(file(f), 'utf8')), has = (f) => fs.existsSync(file(f));
  const module = async (f) => (await import(pathToFileURL(file(f)))).default;
  const [definition, words] = await Promise.all([module('definition.js'), module(`mots.${lang}.js`)]);
  ouvrirLieu(definition);
  // a large room gives its summaries, its images and its contents title by title (definition.parties): nothing of them is read at opening
  const model = construire(definition, words, { coupures: json('data/clippings.json'), numeros: json('data/issues.json'), piles: has('data/piles.json') ? json('data/piles.json') : {}, listes: has('data/coins.json') ? json('data/coins.json') : {}, resumes: definition.parties ? undefined : json(`data/summaries.${lang}.json`) });
  return { id, file, json, has, definition, words, model, card: json('room.json'), sources: definition.parties ? null : json('sources.json') };
}
