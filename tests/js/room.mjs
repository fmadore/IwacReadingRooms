// Opens a room without a browser, as asset/js/app.js does: for the tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ouvrirLieu } from '../../asset/js/lieu.js';
import { construire } from '../../asset/js/modele.js';

export const asset = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../asset');
export const ROOMS = fs.readdirSync(path.join(asset, 'rooms'));

export async function openRoom(id, lang = 'fr') {
  const folder = path.join(asset, 'rooms', id), file = (f) => path.join(folder, f);
  const json = (f) => JSON.parse(fs.readFileSync(file(f), 'utf8'));
  const module = async (f) => (await import(pathToFileURL(file(f)))).default;
  const [definition, words] = await Promise.all([module('definition.js'), module(`mots.${lang}.js`)]);
  ouvrirLieu(definition);
  const model = construire(definition, words, { coupures: json('data/clippings.json'), numeros: json('data/issues.json'), piles: json('data/piles.json'), resumes: json(`data/summaries.${lang}.json`) });
  return { id, file, json, definition, words, model, card: json('room.json'), sources: json('sources.json') };
}
