// Builds asset/dist/: the engine in a few hashed files, instead of thirty that load one after the other.
//   npm run build
// asset/dist/ is not committed: the release workflow builds it. Without it the room's page loads asset/js as it is.
import { rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const asset = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../asset');
await rm(path.join(asset, 'dist'), { recursive: true, force: true });
const { metafile } = await build({
  // The worker keeps its name and its place beside the engine: asset/js/images.js looks for it there.
  entryPoints: { app: path.join(asset, 'js/app.js'), 'net-ouvrier': path.join(asset, 'js/net-ouvrier.js') },
  outdir: path.join(asset, 'dist'),
  entryNames: '[name]',
  chunkNames: '[name]-[hash]',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  // Accents and typographic spaces stay as written, rather than as escapes three times their size.
  charset: 'utf8',
  metafile: true,
  absWorkingDir: asset,
  logLevel: 'warning',
});

/** What a page loads before the room is drawn: the entry, and everything it imports without waiting. */
const kilobytes = async (file) => Math.round((await stat(path.join(asset, file))).size / 1024);
for (const [file, { imports }] of Object.entries(metafile.outputs)) {
  const later = imports.filter((i) => i.kind === 'dynamic-import').length;
  console.log(`${file.padEnd(34)} ${String(await kilobytes(file)).padStart(5)} KB${later ? `, then up to ${later} more files` : ''}`);
}
