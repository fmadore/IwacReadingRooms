# AGENTS.md

Instructions for coding agents, and people, working in this repository. The README is for site
administrators; this file covers what you need to change the code without breaking it.

## Project

An Omeka S module for the **Islam West Africa Collection** (IWAC; in French, *Collection Islam Afrique de
l'Ouest*), a francophone digital collection at ZMO Berlin. It shows a walkable 3D reading room where the
collection's documents are found by coming across them. Each room has a page and a page block; the same visit
exists as a list.

| Path | What |
|---|---|
| `Module.php`, `config/`, `src/`, `view/` | the Omeka side: two routes, one controller, one page block, no table, no setting |
| `asset/js/` | the engine: plain ES modules, in French, with three.js |
| `asset/css/` | `room.css` for the page, `block.css` for the block |
| `asset/rooms/<id>/` | a room: its definition, words, data, light, materials. Everything the engine must not know |
| `asset/lib/` | three.js, a bundle of the classes the engine uses. `tools/three.mjs` makes it |
| `asset/dist/` | built by `npm run build`, not committed |
| `scripts/` | the build, the translation catalogue, the test pages, the check against the theme's tokens |
| `tokens.json`, `scripts/theme-token-guard.cjs` | the values and the rules of IWAC-theme: copies, never edited here |
| `tests/` | `php/`, `js/`, `browser/`, `omeka/` (a real Omeka), `phpstan/`, `fixtures/` |
| `tools/` | what makes a room: `make_sources.py`, `previews.mjs`, `weights.mjs`, `standalone.mjs` (a page to try without Omeka), and the [workshop](tools/workshop/README.md) for its furniture, materials, light and documents. Never shipped |

## Rules of the rooms

These come from the curator. A change that breaks one is a bug, however good it looks.

- **Blue means "in the collection".** Nothing else is blue, except what is printed on a real document and the
  page's own links and buttons.
- **Printed and legible = in the collection. Fine hatching = what it lacks. Handwriting = from the record.**
  Never print imitated text, and never let a hatched area look readable.
- **No generated image.** Objects are modelled, materials painted by a script, light computed. The look is a very
  realistic game, not a fake photograph.
- **Real covers and mastheads, or none.** Never redraw a logo.
- **Disorder has reasons.** The state press is bound, the private press is loose. No decorative stain or crack.
- **Neither exoticism nor misery.** Wear, labels and work in progress; no golden dust, no music.
- **A room is one place, or says that it is none.** The Togo room comes from one place. The big room gathers five countries because
  the curator asked for it: it says at its door that it exists in no city, and its list says what it assumes. Never let a
  mixture pass for a place, and never call one "African".
- **The page names no library.** Neither do the sources: a name goes in a git-ignored `local.json`.
- IWAC is a **collection**, never an "archive". The pages say « vous ».
- A summary written by AI carries the EU label (`#ia`), in both languages, as on the collection's site.

What a room assumes is written in its list, under `vrai` and `suppose` in `mots.*.js`. Assume something new, and
you add a line there.

## Commands

```bash
npm ci                 # once
npm run lint           # ESLint, then the page block against the theme's tokens
npm test               # rooms, words, page layout, cleaning, the theme's colours (node:test)
npm run build          # asset/dist/
npm run test:browser   # Playwright, on the built engine: Chromium, Firefox, WebKit
npm run test:theme     # Playwright, on the block in a real Omeka with IWAC-theme: see Tests
npm run verify         # all of the above but test:theme, in order
npm run serve          # the pages without Omeka
npm run fixtures       # re-render tests/fixtures/ after a change in view/ or src/
npm run strings        # template.pot, and fr.mo from fr.po
composer install && composer test && composer lint && composer analyse
```

| You changed | Run | Commit too |
|---|---|---|
| `view/` or `src/` | `npm run fixtures`, `composer test`, `composer lint`, `composer analyse`, `tests/omeka/render.php` | `tests/fixtures/` |
| the page block: `block.css`, `block.js`, its template | `npm run lint`, `npm run test:theme` | |
| a string in PHP | translate it in `language/fr.po`, then `npm run strings` | `language/` |
| `asset/js/` or `asset/css/` | `npm run verify` | |
| a file of a room | `node tools/weights.mjs <room>`, `npm test` | |
| anything a visitor or an administrator can see | | a line in `CHANGELOG.md` |

PHPStan reads the real Omeka: set `OMEKA_PATH` to an unpacked release (`.github/scripts/fetch-omeka.sh` fetches the
one CI uses into `.integration/`). `tests/omeka/render.php` installs the module in a disposable Omeka with an empty
database, puts the block on a French and an English site and asks for their pages; its header says how. It is the
only test in which Omeka itself decides whether a visitor may see a page. It then tries the module beside IWAC-SEO
(`.github/scripts/fetch-iwac-seo.sh`; move its version when IWAC-SEO is released), and deactivates, upgrades, uninstalls
and reinstalls it, one process per step (`step.php`).

## The Omeka side

- **Two routes, children of core's `site`:** `reading-room/:room` and `salle-de-lecture/:room`. IWAC-SEO replaces the
  `site` route to drop `/s/`; the children follow. Never build an address by hand: `RoomPage::url()`.
- **The page is terminal.** `show.phtml` prints the whole document, without the theme's layout.
- **How a record is addressed is learnt, not configured.** `RoomPage::records()` looks up the document named in
  `room.json` (`first`): if this Omeka holds it, links use the current site's own addresses, by identifier or by
  number; if not, they lead to the collection's site.
- **The block works under any theme.** Its colours are IWAC-theme tokens with their light value as a fallback. Its
  links are styled with `:any-link` behind the block's class, because a theme's `a:link` outranks a single class:
  Omeka's default theme printed the button's label dark red on blue.
- **In IWAC-theme, the block is one more section of the page.** Its title is headed as the theme heads its own, and
  `block--self-ruled` lets the theme drop the second rule; its text fills the width; its focus is the theme's outline. The
  theme's `docs/DESIGN-SYSTEM.md` has the rules, `tokens.json` the values. `room.css` has the same colours under French
  names, because the room is printed without the theme: `tests/js/theme.test.mjs` compares them.
- **When the theme changes a token,** `.github/workflows/theme-contract.yml` fails on the following Monday. Copy the
  two files again from a checkout of IWAC-theme (`tokens.json`, and `scripts/lib/theme-token-guard.cjs` into
  `scripts/`), then run `npm run lint` and `npm test`.
- Settings reach the engine as a JSON island, `#settings`. `asset/js/adresses.js` documents each key.
- The block takes its site from `$view->currentSite()`.

## The engine

**`app.js` never imports three.js, even through another file.** The list must work without it. On the list's side:
`modele`, `lieu`, `adresses`, `images`, `net`, `net-ouvrier`, `miseenpage`, `fiches`, `decote`, `squelette`, `textes/*`. On the
drawing's side, loaded by `import('./scene.js')`: all the others.

**The engine names no room and no newspaper.** A test reads its sources for them. What is particular to a room goes in
its folder.

The code and its comments are in French. The words that matter:

| French | In the engine |
|---|---|
| `lieu`, `LIEU` | the open room's definition |
| `arret` | a stop: where the camera stands to look at something (`data/stops.json`) |
| `coupure`, `numero` | a press clipping; a complete issue of a periodical |
| `relie`, `vrac`, `absent` | the three ways a title is kept: in volumes, loose in piles, or in the room but not in the collection |
| `tas` | a pile of loose newspapers |
| `une`, `planche` | a front page or cover; the contact sheet of all of them |
| `morceau`, `piece` | one scanned image of a clipping (a clipping may run over several pages) |
| `signet` | the blue slip that marks a clipping in a volume |
| `cartel` | the label at the bottom left of the drawing |
| `fiche` | the side panel; without the drawing, the whole page |
| `poste` | where a document is laid to be read: the edge of the table |
| `pres`, `dePres` | a document seen close up |
| `decote`, `mettre de côté` | setting a document aside; `table` is both the stop and what lies on it |
| `venue` | a table received through a link: shown, never changed |
| `cote`, `ecarter` | the newspaper or issue in hand slides a little to the side when it is set aside (`COTE` in `table.js`) |
| `deposes`, `etaler`, `empiler` | the documents lying on the table; spread out, or in a pile beside the one in hand |
| `plateau` | the free part of the table |
| `temoin`, « garder sous les yeux » | the document kept in view on the left (above, on a narrow screen) while the others go by |
| `partage`, `couche` | the picture in two halves, and where the line between them passes; one above the other |
| `loupe`, `lectures` | the place on the page being read; the places left on the others |
| `vrais`, `figurees`, `hachures` | what comes from the collection as it is; the pages drawn around it; the hatching |
| `net`, `mettre au net` | cleaning an image: even paper, dark ink, a straight cover |
| `ambiance`, `jour`, `nuit` | the light: day, evening |

- **What is set aside has one owner, `decote.js`.** The counter, the list and the drawing all read
  `modele.table.documents`, in the order shown. The address names them (`#table=a,b`), so copying it shares the table; a
  shared table never touches the reader's own.
- **On the table, a loose newspaper or an issue is the thing itself; a clipping from a volume is a photocopy**
  (`feuilleDe` in `figurees.js`), because the volume goes back to its shelf. `etalage.js` decides where each one lies: only
  numbers, tested without a browser. It never hides a document's name and date, and `lever` brings the one being read to the top.
- **Two documents side by side are two views of one table, not two scenes.** `decouper()` in `scene.js` lists who looks at which
  part of the canvas; `COUCHES` in `deposes.js` hides the kept document from one eye and the others from the other. Nothing
  moves the kept document: the others spread out without it. The page (`#lui`, `#autre`) draws the bands and the line, and
  follows the drawing through `surPartage`; `app.js` owns `temoin`, and `partage()` says whether it shows.
- **A reader never loses their line.** A page slid by hand is found again where it was left (`lectures`), measured from its own
  corner, because it may have moved on the table meanwhile. What changes the shape of the picture keeps the top of what was read.
- **A link can name the two** (`&garde=a&face=b`, `tableVenue` in `decote.js`). It shows them once: coming back to that address does not
  start the comparison again.
- **An image comes from the collection when a document is opened.** `images.js` asks Omeka for its "large" file, then
  the IIIF service for a finer one when the reader looks closely; if the first fails, the second takes its place. A worker
  (`net-ouvrier.js`) cleans it: one image at a time each, three workers at most, the last request first, but never a finer
  image before one that is still missing. The list asks for its finer images one after the other: the site makes them on
  demand. While an image is on its way, the page says so in blue between its brackets; if it does not come, the page says
  that too. Ask IIIF for `!1600,1600` (at most this size): a fixed width answers 400 when the original is narrower.
- **On paper, only the list remains** (`@media print` in `room.css`): no drawing, no button, and `.adresse` names each
  record, since a link leads nowhere there. A new control in the list needs a place in that rule, and what folds on screen prints whole.
- **In the list, the documents come first.** What copies or shares a table is folded into one button, and what empties it is
  at the very end, far from the others.
- **A script that asks islam.zmo.de for many images or records does it one request at a time.** The site closes the
  connection on a client in a hurry. `tools/make_sources.py` shows how.
- **Every material needs its own `customProgramCacheKey`.** Without one, three.js gives two materials the same
  program: the floor lost its reflection and the pages burnt out.
- **Brightness is set stop by stop**, in `ambiances` in the room's `definition.js` (`oeil`). `table` is a stop like the
  others: the evening lamp is strong, and a page under it would burn.
- **Reading up close has its own light** (`lire` in `AMBIANCES`, `scene.js`; `oeil.lit` says how far the eye has got used to it):
  more contrast, and less yellow in the evening. Set it on the palest newspaper, then check a cover: covers take half of it,
  for the faces in their photographs. `clarteA` in `salle.js` tells the eye how bright it is where the page lies, and must
  repeat what `sonder` does in `matieres.js`: `pic` holds back the lamp there, which gives up to nine times the light of the middle of the table.
- **A weight in `definition.js` is a byte count**, used by the progress bar. `npm test` recounts it.
- Storage: `iwac-reading-rooms-<room>-parcours` (documents opened), `iwac-reading-rooms-<room>-table` (documents set
  aside: `{ documents: [identifiers], ordre: 'trouvaille' | 'date' }`) and `iwac-reading-rooms-liste` (list preferred).
  The page also reads the theme's `iwac-theme-preference`.

## Reference photographs

Keep the original photographs under `tools/workshop/local/photos/`. This folder is ignored by Git and
excluded from the module. Check with `git check-ignore` before adding new studies. Keep sources from
different places separate. The photographs inform the Togo room only. Grande Salle is an explicitly
imagined setting for documents from five countries.

## Checking paper and furniture in Blender

Blender is available for offline modelling checks. Use the workshop's Cycles renderer to inspect a fold, contact
shadow or clearance before spending time on the two light bakes. The scripts in `tools/workshop/` remain the
source of the meshes. Work in centimetres, with `y` up and `z` towards the visitor. `rendre.py` converts to
Blender's axes and metres. For a change to an existing object, use the same camera and light before and after.

From `tools/workshop/`, use Python 3.12 or later with NumPy and Pillow. Run `matieres.py` once for `local/mat/`.
Use a fresh output directory for each trial. On Windows check `Get-Command blender.exe` and the machine-wide
installations under `$env:ProgramFiles\Blender Foundation`. Set `$env:BLENDER` to the full path of the executable
if it is outside PATH. Keep portable installation paths out of the repository.

```powershell
$blender = if ($env:BLENDER) { $env:BLENDER } else { (Get-Command blender.exe).Source }
$python = (Get-Command python.exe).Source  # Choose the interpreter with NumPy and Pillow.
& $python salle.py local/essai
if ($LASTEXITCODE) { throw 'Room assembly failed' }
& $blender -b --factory-startup -noaudio --python-exit-code 1 -P rendre.py -- local/essai/salle.npz local/mat local/essai/vues papier.json
```

On macOS use the same Blender arguments with `/Applications/Blender.app/Contents/MacOS/Blender`.
`papier.json` frames the chair, an edge seen nearly side-on and the open carton. Its two soft lights are for
inspection. The browser adds the document images, lettering and actual room lighting. Blank covers in Cycles
are expected. Check for floating sheets, intersecting folds, exposed seams and buried slips. Keep real text on
the top surface and leave the backs and edges free of type. Give fine detail its own seed so it cannot change
the next document or its place in a pile.

Keep trial files under ignored `local/` and remove them when finished. `salle.py local/essai` isolates the preview
mesh only. `cuire.py` reads `local/salle.npz` and `local/salle.json` and writes the room selected by `SALLE`.
Run `python -m unittest test_papier` in the workshop to check seams, normals, repeatability and cover UVs.
After changing geometry, bake both lights from the same mesh and refresh weights and previews. Check picking,
movement and reading in the browser in both lights. At the chair and carton stops, try each of the seven and
eight marked issues respectively. See the [workshop guide](tools/workshop/README.md).

## Tests

- `tests/omeka/theme.spec.mjs` looks at the block in a browser, in IWAC-theme and in the theme Omeka ships: its colours
  and sizes, the site's switch between light and dark, the masthead, the page's width.
  `.github/scripts/fetch-iwac-theme.sh` fetches the theme (move its version when the theme is released).
  `npm run test:theme` installs an Omeka in an empty database, like `render.php`; to run it again and again, keep the
  sites up with `php tests/omeka/render.php --serve` and set `OMEKA_URL=http://127.0.0.1:8098`.
- `tests/browser/` opens the pages in `tests/fixtures/`, printed by the real templates, with the **built** engine. No
  test calls islam.zmo.de: the images are drawn on the spot.
- `@drawing` needs WebGL and `@axe` runs in Chromium only. A drawing test on a machine without a graphics card is slow,
  not broken.
- Look at a change in both lights, on a wide screen, in a small window (about 800 × 600) and on a phone.

## Releases

The version is in `config/module.ini`, `package.json` (and its lock), `CITATION.cff` and the newest section of
`CHANGELOG.md`. `.github/scripts/check-version.sh` fails when they differ. To release: set them, commit, then
`git tag vX.Y.Z && git push origin vX.Y.Z`. The workflow runs all of CI on the tag, builds `asset/dist/`, checks the zip
and publishes it. Pushing to `main` deploys nothing. Run the release workflow by hand to rehearse.

- Every dependency is a development dependency. Never declare `laminas/*` or `psr/*` in `composer.json`: Omeka
  provides them, and a second copy takes the site down.
- A development-only file needs an `export-ignore` line in `.gitattributes`.
- Actions are pinned by commit, with the release in a comment. Dependabot proposes the next one.
- Commit messages: imperative, short, no attribution lines.
