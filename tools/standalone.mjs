// A room as a page of its own, without Omeka and without the collection's site: to try it before an installation.
//   node tools/standalone.mjs <folder> [room] [language] [images]     then serve that folder with any static server
//
// The HTML is what the PHP template prints (tests/fixtures/), with other addresses; the engine is the module's.
// The images of the documents are not in the module. The straightened copies come from tools/workshop/local/<room>/net (local/net for
// the first room), which the workshop fills and Git ignores: they have their rights holders, so keep such a page private. Give their
// folder yourself when it is elsewhere, in another checkout for instance.
// A large room has thousands of images, and such a page has room for a few hundred files: it takes those it finds there, and says
// so for the others. Only this script knows that sentence. The module has all its images, and never needs it.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const [given, room = 'togo', lang = 'fr', elsewhere] = process.argv.slice(2);
if (!given) throw new Error('node tools/standalone.mjs <folder> [room] [language] [images]');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), asset = path.join(root, 'asset'), home = path.join(asset, 'rooms', room);
const folder = path.resolve(given), page = path.join(folder, 'index.html'), local = path.join(root, 'tools/workshop/local');
const other = lang === 'fr' ? 'en' : 'fr', MOST = { files: 512, bytes: 16 * 1024 ** 2 }; // what the usual host of such a page accepts
const NOT_HERE = { fr: ['Cette page d’essai n’a pas cette image.', 'La notice la montre.'], en: ['This trial page does not hold this image.', 'The record shows it.'] }[lang];

// Never write over something else: the folder is new, or already holds such a page.
const before = await fs.readFile(page, 'utf8').catch(() => null);
if (before === null ? (await fs.readdir(folder).catch(() => [])).length : !before.includes('"images":"copies"')) throw new Error(`${folder} is not empty, and holds something else`);
for (const f of ['js', 'css', 'fonts', 'data', 'img', 'logos', 'coupures', 'unes']) await fs.rm(path.join(folder, f), { recursive: true, force: true });

const copy = async (from, to = path.basename(from)) => { await fs.mkdir(path.dirname(path.join(folder, to)), { recursive: true }); await fs.copyFile(from, path.join(folder, to)); };
const copyAll = async (from, to, keep = () => true) => { for (const f of await fs.readdir(from, { recursive: true, withFileTypes: true })) { const g = path.relative(from, path.join(f.parentPath, f.name)).replaceAll('\\', '/'); if (f.isFile() && keep(g)) await copy(path.join(from, g), `${to}/${g}`); } };

// ---------------------------------------------------------------- the engine: no worker, since the images are straight already, and one language

await build({
  entryPoints: [path.join(asset, 'js/app.js')], outdir: path.join(folder, 'js'), chunkNames: '[name]-[hash]',
  external: ['*/net-ouvrier.js', `*/textes/${other}.js`],
  bundle: true, splitting: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', absWorkingDir: asset, logLevel: 'warning',
});

// ---------------------------------------------------------------- the room, and what the page is written with

await copyAll(path.join(asset, 'fonts'), 'fonts', (f) => f.endsWith('.woff2'));
for (const f of ['definition.js', `mots.${lang}.js`]) await copy(path.join(home, f));
// neither the summaries of the other language, nor where Omeka keeps the images
await copyAll(path.join(home, 'data'), 'data', (f) => !f.startsWith(`summaries.${other}`) && !f.startsWith('sources/'));
for (const d of ['img', 'logos']) await copyAll(path.join(home, d), d);

// The documents that have an image, and those whose image is at hand. A clipping in several pieces is taken whole or not at all.
const [clippings, issues] = await Promise.all(['clippings', 'issues'].map(async (f) => JSON.parse(await fs.readFile(path.join(home, 'data', `${f}.json`), 'utf8'))));
const { default: definition } = await import(new URL(`../asset/rooms/${room}/definition.js`, import.meta.url));
const { construire, sansImage } = await import('../asset/js/modele.js'), { ouvrirLieu } = await import('../asset/js/lieu.js');
ouvrirLieu(definition);
const words = (await import(new URL(`../asset/rooms/${room}/mots.${lang}.js`, import.meta.url))).default, read = async (f) => JSON.parse(await fs.readFile(path.join(home, 'data', f), 'utf8').catch(() => 'null')) ?? undefined;
const model = construire(definition, words, { coupures: clippings, numeros: issues, piles: await read('piles.json'), listes: await read('coins.json'), resumes: definition.parties ? undefined : await read(`summaries.${lang}.json`) });
const own = path.join(local, room), images = elsewhere ? path.resolve(elsewhere) : path.join(await fs.stat(own).then(() => own, () => local), 'net'), there = new Set(await fs.readdir(images).catch(() => []));
const held = [];
let missing = 0;
for (const x of [...model.coupures, ...model.numeros]) {
  if (sansImage(x)) continue;
  const files = x.m ? x.m.map(([k]) => `${x.f}-${k}.webp`) : [`${x.f}.webp`];
  if (!files.every((f) => there.has(f))) { missing++; continue; }
  for (const f of files) await copy(path.join(images, f), `${x.m ? 'coupures' : 'unes'}/${f}`);
  held.push(x.f);
}

// One file for the licences: a page of this kind may not hold many files.
const licences = [path.join(asset, 'lib/LICENSE-three.txt'), ...(await fs.readdir(path.join(asset, 'fonts'))).filter((f) => f.startsWith('OFL')).map((f) => path.join(asset, 'fonts', f))];
await fs.writeFile(path.join(folder, 'licences.txt'), (await Promise.all(licences.map(async (f) => `${'='.repeat(20)} ${path.basename(f, '.txt')}\n\n${(await fs.readFile(f, 'utf8')).replaceAll('\r\n', '\n').trim()}\n`))).join('\n'));

// ---------------------------------------------------------------- the page

let html = await fs.readFile(path.join(root, 'tests/fixtures', `${room}.${lang}.html`), 'utf8');
const settings = JSON.parse(/id="settings">(.*?)<\/script>/.exec(html)[1]), site = settings.records.replace(/\/item\/$/, '');
html = html
  .replace(/(id="settings">).*?(<\/script>)/, (_, open, close) => open + JSON.stringify({ ...settings, assets: './', folder: './', version: '', images: 'copies', home: site, page: '', rooms: [], ...(missing ? { held, missing: NOT_HERE } : {}) }) + close)
  .replace(/^<(?:link rel="(?:canonical|alternate)"|meta property="og|meta name="twitter).*\n/gm, '') // nobody should find this page, nor take it for the room's address
  .replaceAll(`href="${settings.home}"`, `href="${site}"`)
  .replace(new RegExp(`/modules/IwacReadingRooms/asset/(?:rooms/${room}/)?([^"?]+)(?:\\?v=[^"]*)?`, 'g'), '$1');
const left = /\/modules\/|example\.org/.exec(html);
if (left) throw new Error(`the page still points at « ${html.slice(left.index, left.index + 80)} »`);
// The waiting pictures are custom properties, and a relative address in one is read from the stylesheet that uses it: write them there.
const [block, pictures] = /<style>\n(\.apercu \{[^}]*\}\n)<\/style>\n/.exec(html);
await fs.mkdir(path.join(folder, 'css'));
await fs.writeFile(path.join(folder, 'css/room.css'), `${await fs.readFile(path.join(asset, 'css/room.css'), 'utf8')}\n${pictures.replaceAll('url("img/', 'url("../img/')}`);
await fs.writeFile(page, html.replace(block, ''));

const files = await Promise.all((await fs.readdir(folder, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map(async (f) => ({ f: path.join(f.parentPath, f.name), size: (await fs.stat(path.join(f.parentPath, f.name))).size })));
const pieces = files.filter(({ f }) => /[\\/](coupures|unes)[\\/]/.test(f)).length, large = files.filter(({ size }) => size > MOST.bytes);
console.log(`${folder}: ${files.length} files, ${pieces} of them images of ${held.length} documents${missing ? ` (${missing} documents without theirs)` : ''}; ${(files.reduce((s, { size }) => s + size, 0) / 1024 ** 2).toFixed(1)} MB`);
if (files.length > MOST.files) console.warn(`Too many files for the usual host: ${MOST.files} at most.`);
for (const { f, size } of large) console.warn(`${f} is too large for the usual host: ${(size / 1024 ** 2).toFixed(1)} MB.`);
