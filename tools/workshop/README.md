# The workshop

Everything that made the rooms, apart from their words: the furniture, the materials, the light, and the measurements of the documents. The code and its comments are in French, like the engine's.

Two rooms are made here. The Togo room came first, and its scripts are at the root of this folder. The big room, for the five other countries, has its own in `grande_salle/` and takes its furniture from [the kit](kit/README.md), whose components any other room can use.

Nothing here is needed to run the module or to change its engine. You need it to move a cupboard, relight the room, add documents, or start another room from this one.

## What each script does

| Script | Reads | Writes |
|---|---|---|
| **The documents** | | |
| `donnees.py` | the public dataset on Hugging Face, at a fixed revision | `local/*.parquet`: the records of the clippings and issues kept in one place |
| `pacific.py` | the collection's public records | `local/pacific.json`: *Le Pacific*, which that place does not keep |
| `construire.py` | those records, `mesures/` | `data/clippings.json`, `data/issues.json` |
| `resumes.py` | the public records | `data/summaries.fr.json`, `data/summaries.en.json` |
| `pages.py` | the same | `mesures/pages.json` |
| `telecharger.py` | `sources.json`, the collection's images | `local/coupures/`, `local/unes/` |
| `coupures.py` | the private press's clippings | `mesures/pieces.json`, `img/coupures.webp` |
| `colonnes.py`, then `togo_presse.py` | the *Togo-Presse* clippings | `mesures/colonnes.json`, `mesures/pieces-togo.json` |
| `unes.py` | the covers | `img/unes.webp`, `local/recettes.json` |
| `logos.py` | the mastheads given by the collection | `logos/` |
| **The room** | | |
| `matieres.py` | nothing: noise, strokes and formulas | the materials in `img/`, and their large versions in `local/mat/` |
| `imprime.mjs` | the engine's own hatching (`asset/js/hachures.js`) | `imprime-encre.png` and `journaux-encre.png`, the ink of a newspaper seen from afar, and of folded ones seen closer, for `matieres.py`. Run it again when the hatching changes. With `feuilles <room>`: the front pages whose image is not public, drawn by the engine as on the table, for `planches.py` |
| `murs.py`, with `pans.py` | nothing | `img/salissures.webp`, `img/fissures.webp` |
| `salle.py`, with `objets.py` and `geo.py` | `data/clippings.json`, `issues.json`, `stops.json` | `local/salle.npz`, `local/salle.json` |
| `lumiere/` (Rust) | what `cuire.py` hands it | the light on every point |
| `cuire.py` | `local/salle.*`, `local/mat/`, `data/stops.json`, `data/matieres.json` | `data/salle.{png,json}`, `data/piles.json`, `data/lumiere-*.png`, `img/lumiere-*.webp`, `img/contacts.webp` |
| `sondes.py` | `data/salle.json` | the same, where a light reading taken inside a book gets the light of its neighbours. `cuire.py` calls it |
| `rendre.py` | `local/salle.npz` | a picture of the room by Blender, to judge the furniture before the light is computed |

`chemins.py` says where things are, `reseau.py` how to ask the collection's site: one request at a time.

- `mesures/` holds what was read off the images, by eye or by a script. It is in Git.
- `local/` never is: digitised images and their straightened copies (`net/`, for `tools/standalone.mjs`), which have their rights holders, datasets, light being computed, and `local.json`, the only file that names the library: `{"source": "…"}`, as in the records' `dcterms:source`.

## The big room

`SALLE=grande-salle` goes before every command below, from this folder. What it shares with the Togo room (`matieres.py`, `cuire.py`, `sondes.py`, `pans.py`, `lumiere/`) reads that name.

| Script, in `grande_salle/` | Reads | Writes |
|---|---|---|
| `titres.py` | | what the room decides: which titles are bound, by quarter or by year, which are loose, which periodicals have a cover on show |
| `donnees.py` | the public dataset, at a fixed revision | `data/clippings.json`, `issues.json`, `coins.json`, `summaries.*`, `toc/` |
| `images.py` | the collection's public records and images | where each image is (`data/sources/`), `local/grande-salle/`, and the shape of each cover and clipping |
| `planches.py`, with `redresser.py` | those images, and the order `monter.py` gave them | `logos/`, `img/unes.webp` (the covers on the stands, in the rack and on top of each pile, then the discs), `img/coupures.webp`. The photograph of a disc is put straight around its circle |
| `murs.py` | | the walls, and what has marked them |
| `monter.py`, with `kit/` and `lumieres.py` | `data/`, `volumes.json`, `vracs.json` | the room put together, `data/stops.json` |
| `sol.py` | where one can walk, from `cuire.py --marche` | the path that feet have worn, `img/chemin.webp` |
| `essai.py` | the room, and the public images of some two hundred documents | `local/grande-salle/net/`, for `tools/standalone.mjs` |

```bash
export SALLE=grande-salle
python grande_salle/donnees.py          # the documents; then images.py, for where each image is and what shape it has
python matieres.py && python grande_salle/murs.py
python grande_salle/monter.py           # under a minute: each newspaper is laid on the one below
python grande_salle/appuis.py           # five points under each bottom volume, within 1.5 mm of the shelf
python grande_salle/images.py unes vrac  # the covers and loose clippings it chose to show, when they are new
node imprime.mjs feuilles grande-salle  # the front pages whose image is not public
python grande_salle/planches.py         # covers, disc sleeves and loose clippings, in the order monter.py gave them
node grande_salle/vignettes.mjs         # individual public covers for the list, from img/unes.webp alone (Playwright Chromium)
python cuire.py --marche                # where one can walk, and how far each stop stands from what blocks the way
python grande_salle/sol.py              # the worn path
python cuire.py --voir                  # what can be seen from anywhere one can stand, and what the room will weigh
python cuire.py jour nuit --essai       # a coarse light, in five minutes
python cuire.py jour nuit               # the real one
node ../weights.mjs grande-salle && node ../previews.mjs grande-salle
```

With `SALLE=grande-salle`, run `python grande_salle/monter.py --cadrages` from this folder to
reframe the bound titles, pigeonholes, trolley and display rack using the existing geometry.
It reads the baked `data/salle.json` and the existing stops, then writes only `data/stops.json`.
Run the full assembly and lighting steps above when the furniture or its contents move.

## Set up

Python 3.12 or later with `numpy` and `pillow`; `pandas`, `pyarrow` and `huggingface_hub` too for `donnees.py` and `construire.py`. Rust, for the light. Blender only to shape a component of the [kit](kit/README.md), or for `rendre.py`; placing one takes Python alone.

```bash
cd tools/workshop
(cd lumiere && cargo build --release)
```

By default the scripts write in `asset/rooms/togo`. To try something without touching it, copy that folder and give its full path: `SALLE=/path/to/copy python salle.py`.

## Changing the room

```bash
python matieres.py                      # once: cuire.py needs local/mat/
python salle.py                         # under a minute
python cuire.py jour nuit --essai       # a coarse light, in two minutes: look at the room with npm run serve
python cuire.py jour nuit               # the real one, about a quarter of an hour for each
node ../weights.mjs togo
node ../previews.mjs togo
npm test
```

- **Chance has fixed seeds**: the same scripts give the same room, to the byte.
- `cuire.py nuit` computes the evening alone and keeps the day, as long as the furniture has not moved. It refuses otherwise.
- `cuire.py nuit --par-source` computes each lamp apart, in white. Their colours and strengths (`SOIR`) can then be tuned with `--relire`, which only mixes them again.
- `--relire` rewrites the page's files from the light already in `local/`.
- After any change, open every stop in both lights. `oeil`, in `definition.js`, sets how far the eye opens at each.

## Adding or replacing documents

1. Name the place in `local/local.json`, set the revision (`SHA`) in `donnees.py`, and run it. `pacific.py` adds *Le Pacific*.
2. Give each new cover its line in `mesures/unes.json` (its order on the contact sheet) and in `mesures/titres.json` (its largest headline).
3. `construire.py`, which lists the clippings still to measure; `pages.py`; then, from the root, `python tools/make_sources.py togo`: where the collection keeps each image.
4. `telecharger.py`, then `coupures.py`, `colonnes.py`, `togo_presse.py` and `unes.py`. New clippings need a line in `LARGEUR` or `VU`, and new covers their four corners in `COINS`: these are read by eye.
5. `construire.py pages`, `resumes.py`, then `make_sources.py togo --recipes tools/workshop/local/recettes.json`.
6. The room again, from `salle.py`: a new document needs its object.

Never print a document from memory. A width, a page or a headline is measured on the image or read in the record; what cannot be is assumed, and the room says so (`suppose`, in `mots.*.js`).

## State

On 29 December 2026 these scripts were moved here and run on a copy of the room, with Python 3.12, numpy 2.5 and Pillow 12.3. All gave back the module's own files. Three were not run again: `donnees.py`, `rendre.py` and the light calculator, whose last results `cuire.py` read.
