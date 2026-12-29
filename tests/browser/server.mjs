// Serves the module as Omeka would, without Omeka: its pages come from tests/fixtures, which the PHP templates printed.
//   node tests/browser/server.mjs [port]   then http://127.0.0.1:8140/s/westafrica/reading-room/togo
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const ASSETS = '/modules/IwacReadingRooms/asset/';
const fixture = (name) => fs.readFileSync(path.join(root, 'tests/fixtures', name), 'utf8');

/** A site page that holds the block: the theme is reduced to its light and dark switch, which the block and the room both follow. */
const sitePage = (lang) => `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>A site page</title>
<link rel="stylesheet" href="${ASSETS}css/block.css"><script src="${ASSETS}js/block.js" defer></script>
<style>body{margin:0;font:17px/1.5 system-ui;background:light-dark(#fdfcfb,#110c08);color:light-dark(#13161c,#e7e4df)}body[data-theme=dark]{color-scheme:dark;--surface:#110c08;--ink:#e7e4df;--ink-strong:#f7f5f1;--ink-light:#b5b0aa;--border-strong:#534c44;--primary:#7aa2ff;--ink-on-primary:#0f0a05}main{max-width:1100px;margin:auto;padding:2rem 1rem}</style></head>
<body><script>document.body.dataset.theme = localStorage.getItem('iwac-theme-preference') || 'light';</script>
<main><h1>A site page</h1><p>Some text above the block.</p><div class="block block-iwacReadingRoom">${fixture(`togo.${lang}.block.html`)}</div><p id="after">Some text below it.</p></main></body></html>`;

/** built: serve the engine as npm run build made it, not its sources. */
export function serve({ port = 0, built = false } = {}) {
  const server = http.createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://localhost');
    const send = (body, type) => { response.writeHead(200, { 'content-type': TYPES[type] || 'application/octet-stream', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store' }); response.end(body); };
    const room = /^\/s\/(afrique_ouest\/salle-de-lecture|westafrica\/reading-room)\/([a-z0-9-]+)$/.exec(pathname), page = /^\/s\/(afrique_ouest|westafrica)(\/page\/room)?$/.exec(pathname);
    try {
      if (room) {
        const page = fixture(`${room[2]}.${room[1].startsWith('a') ? 'fr' : 'en'}${searchParams.has('embed') ? '.embed' : ''}.html`);
        const html = searchParams.has('list') ? page.replace('"list":false', '"list":true') : page; // as RoomController does
        return send(built ? html.replace('/asset/js/app.js', '/asset/dist/app.js') : html, 'html');
      }
      if (page) return send(sitePage(page[1] === 'afrique_ouest' ? 'fr' : 'en'), 'html');
      const file = pathname.startsWith(ASSETS) ? path.join(root, 'asset', decodeURIComponent(pathname.slice(ASSETS.length))) : '';
      if (file.startsWith(path.join(root, 'asset')) && fs.statSync(file).isFile()) return send(fs.readFileSync(file), file.split('.').pop());
    } catch { /* absent: 404 below */ }
    response.writeHead(404); response.end();
  });
  return new Promise((done) => { server.listen(port, '127.0.0.1', () => done({ server, base: `http://127.0.0.1:${server.address().port}` })); });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { base } = await serve({ port: Number(process.argv[2]) || 8140, built: process.argv.includes('--built') });
  console.log(`${base}/s/afrique_ouest/salle-de-lecture/togo\n${base}/s/westafrica/reading-room/togo\n${base}/s/westafrica/page/room`);
}
