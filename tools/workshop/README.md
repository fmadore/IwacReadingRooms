# The workshop

Everything that made the Togo room, apart from its words: the furniture, the materials, the light, and the measurements of the documents. The code and its comments are in French, like the engine's.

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
| `murs.py` | nothing | `img/salissures.webp`, `img/fissures.webp` |
| `salle.py`, with `objets.py` and `geo.py` | `data/clippings.json`, `issues.json`, `stops.json` | `local/salle.npz`, `local/salle.json` |
| `lumiere/` (Rust) | what `cuire.py` hands it | the light on every point |
| `cuire.py` | `local/salle.*`, `local/mat/`, `data/stops.json`, `data/matieres.json` | `data/salle.{png,json}`, `data/piles.json`, `data/lumiere-*.png`, `img/lumiere-*.webp`, `img/contacts.webp` |
| `sondes.py` | `data/salle.json` | the same, where a light reading taken inside a book gets the light of its neighbours. `cuire.py` calls it |
| `rendre.py` | `local/salle.npz` | a picture of the room by Blender, to judge the furniture before the light is computed |

`chemins.py` says where things are, `reseau.py` how to ask the collection's site: one request at a time.

- `mesures/` holds what was read off the images, by eye or by a script. It is in Git.
- `local/` never is: digitised images and their straightened copies (`net/`, for `tools/standalone.mjs`), which have their rights holders, datasets, light being computed, and `local.json`, the only file that names the library: `{"source": "…"}`, as in the records' `dcterms:source`.

## Set up

Python 3.12 or later with `numpy` and `pillow`; `pandas`, `pyarrow` and `huggingface_hub` too for `donnees.py` and `construire.py`. Rust, for the light. Blender only for `rendre.py`.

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
