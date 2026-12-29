// A room as a page of its own, without Omeka and without the collection's site: to try it before an installation.
//   node tools/standalone.mjs <folder> [room] [language]     then serve that folder with any static server
//
// The HTML is what the PHP template prints (tests/fixtures/), with other addresses; the engine is the module's.
// The images of the documents are not in the module. The straightened copies come from tools/workshop/local/net, which the
// workshop fills and Git ignores: they have their rights holders, so keep such a page private.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const [given, room = 'togo', lang = 'fr'] = process.argv.slice(2);
if (!given) throw new Error('node tools/standalone.mjs <folder> [room] [language]');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), asset = path.join(root, 'asset'), home = path.join(asset, 'rooms', room);
const folder = path.resolve(given), page = path.join(folder, 'index.html'), images = path.join(root, 'tools/workshop/local/net');
const other = lang === 'fr' ? 'en' : 'fr';

// Never write over something else: the folder is new, or already holds such a page.
const before = await fs.readFile(page, 'utf8').catch(() => null);
if (before === null ? (await fs.readdir(folder).catch(() => [])).length : !before.includes('"images":"copies"')) throw new Error(`${folder} is not empty, and holds something else`);
for (const f of ['js', 'css', 'fonts', 'data', 'img', 'logos', 'coupures', 'unes']) await fs.rm(path.join(folder, f), { recursive: true, force: true });

const copy = async (from, to = path.basename(from)) => { await fs.mkdir(path.dirname(path.join(folder, to)), { recursive: true }); await fs.copyFile(from, path.join(folder, to)); };
const copyAll = async (from, to, keep = () => true) => { for (const f of (await fs.readdir(from)).filter(keep)) await copy(path.join(from, f), `${to}/${f}`); };

// ---------------------------------------------------------------- the engine: no worker, since the images are straight already, and one language

await build({
  entryPoints: [path.join(asset, 'js/app.js')], outdir: path.join(folder, 'js'), chunkNames: '[name]-[hash]',
  external: ['*/net-ouvrier.js', `*/textes/${other}.js`],
  bundle: true, splitting: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', absWorkingDir: asset, logLevel: 'warning',
});

// ---------------------------------------------------------------- the room, and what the page is written with

await copyAll(path.join(asset, 'fonts'), 'fonts', (f) => f.endsWith('.woff2'));
for (const f of ['definition.js', `mots.${lang}.js`]) await copy(path.join(home, f));
await copyAll(path.join(home, 'data'), 'data', (f) => f !== `summaries.${other}.json`);
for (const d of ['img', 'logos']) await copyAll(path.join(home, d), d);
await copyAll(images, 'coupures', (f) => !f.startsWith('iwac-issue-'));
await copyAll(images, 'unes', (f) => f.startsWith('iwac-issue-'));

// One file for the licences: a page of this kind may not hold many files.
const licences = [path.join(asset, 'lib/LICENSE-three.txt'), ...(await fs.readdir(path.join(asset, 'fonts'))).filter((f) => f.startsWith('OFL')).map((f) => path.join(asset, 'fonts', f))];
await fs.writeFile(path.join(folder, 'licences.txt'), (await Promise.all(licences.map(async (f) => `${'='.repeat(20)} ${path.basename(f, '.txt')}\n\n${(await fs.readFile(f, 'utf8')).replaceAll('\r\n', '\n').trim()}\n`))).join('\n'));

// ---------------------------------------------------------------- the page

let html = await fs.readFile(path.join(root, 'tests/fixtures', `${room}.${lang}.html`), 'utf8');
const settings = JSON.parse(/id="settings">(.*?)<\/script>/.exec(html)[1]), site = settings.records.replace(/\/item\/$/, '');
html = html
  .replace(/(id="settings">).*?(<\/script>)/, (_, open, close) => open + JSON.stringify({ ...settings, assets: './', folder: './', version: '', images: 'copies', home: site, page: '', rooms: [] }) + close)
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

const files = (await fs.readdir(folder, { recursive: true, withFileTypes: true })).filter((f) => f.isFile());
console.log(folder, files.length, 'files,', files.filter((f) => f.parentPath.endsWith('coupures')).length, 'pieces of clippings,', files.filter((f) => f.parentPath.endsWith('unes')).length, 'covers');
