# Adding a room

A room is one folder, `asset/rooms/<id>/`. `RoomRegistry` finds it, the block offers it, the page serves it at
`/reading-room/<id>` and `/salle-de-lecture/<id>`, and each room links to the others. No PHP and no engine file names a
room.

Before the files, two decisions belong to the curator:

- **Which place.** One room shows one place, seen in photographs. Two cities make two rooms.
- **How things are kept there.** This is what a reader will come across. In Togo the state press is bound and the
  private press is loose. Another place will have its own order: folders, a card index, a table under a window. A room
  that borrows Togo's order without a reason is only a copy with other names.

## The folder

| File | What it is | Made by |
|---|---|---|
| `room.json` | what PHP reads: name, texts of the block, counts, the document used to learn how records are addressed | hand |
| `definition.js` | what the engine reads: titles, piles, periodicals, furniture, light. It imports nothing | hand |
| `mots.fr.js`, `mots.en.js` | the room's words, with the same keys | hand |
| `sources.json` | where the collection keeps the image of each document, and how to straighten it | `tools/make_sources.py` |
| `data/clippings.json`, `data/issues.json` | the documents, from their public records | `construire.py` |
| `data/summaries.fr.json`, `data/summaries.en.json` | their summaries, by identifier | `resumes.py` |
| `data/stops.json` | where the camera stands at each stop | hand |
| `data/piles.json` | which clipping is in which pile | `salle.py`, `cuire.py` |
| `data/salle.json`, `data/salle.png` | the geometry, and everything placed in it | `salle.py`, `cuire.py` |
| `data/lumiere-jour.png`, `data/lumiere-nuit.png` | the light on every vertex, by day and in the evening | `cuire.py`, `lumiere/` |
| `data/matieres.json` | how each material shines, and how large its picture is | hand |
| `img/*.webp` | the materials, the light on floor and walls, the two contact sheets; `apercu-*`, the waiting pictures | the workshop; `tools/previews.mjs` |
| `logos/` | the mastheads the collection has. None is redrawn | `logos.py` |

The scripts are in [tools/workshop](../tools/workshop/README.md). They made the Togo room and still say so: start a second room from a copy
of `salle.py`.

`npm test` opens every room it finds and checks that these files agree: counts, weights, words in both languages, an image
for every document, an object for every document and a document for every object.

## `room.json`

```json
{
  "id": "togo",
  "title": { "fr": "Dans les rayonnages", "en": "In the Stacks" },
  "place": { "fr": "Une salle de lecture au Togo", "en": "A reading room in Togo" },
  "teaser": { "fr": "…", "en": "…" },
  "summary": { "fr": "…", "en": "…" },
  "documents": { "clippings": 329, "issues": 21 },
  "first": { "id": 67404, "identifier": "iwac-article-0008748" },
  "megabytes": 7
}
```

- `place` names the room everywhere, and must be the same as `lieu` in `mots.*.js`.
- `teaser` is what the block says first, in a sentence or two. Name something one can go and find, not what the room is for.
- `summary` is what search engines and the page without JavaScript read. It must give both counts.
- `first` is any document of the room, with its Omeka number and its identifier: the module looks it up to learn how
  this Omeka writes the address of a record.

## `definition.js`

Togo's file is commented line by line; start from a copy. The parts that decide most:

- `titres`: every newspaper in the room, with `range`: `relie` (in volumes, by quarter), `vrac` (loose, in piles) or
  `absent` (in the room, but the collection kept nothing from it).
- `tas`: the piles. `isole` marks one that holds a single issue and that only a walker finds.
- `periodiques`: titles the collection has in complete issues.
- `page`, `format`, `journaux`: how the newspapers look around a clipping. Only the hatching depends on them.
- `plateau`: the free part of the reading table, where readers spread what they set aside. In centimetres, from the point where
  a document is read: `x`, left to right; `z`, from the wall to the edge; `fond`, how far one can go sideways at the back,
  behind `devant`, when a lamp stands there; `bout`, where the table ends; `epais`, how thick is what lies between `x` and
  `bout`, a pencil in Togo. Leave room for eight documents: `npm test` spreads them and checks that no name is hidden.
- `ambiances`: which lamps are lit, and how far the eye opens at each stop.

## What the engine still assumes

It was written for one room, then separated from it. A second room will meet these first:

- **The three ways of keeping things** (`relie`, `vrac`, `absent`) are in `modele.js`, `fiches.js` and `scene.js`. A card index or a
  folder of leaflets is a new gesture to write.
- **The walls share one picture**, sized for a room 9 m deep, with walls 3 m high and 3.6 m between them (`plan()` in
  `matieres.js`, 900 × 1260 cm). Another size changes both the shader and the script that computes the light.
- **The worn path on the floor** follows Togo's aisle (`matieres.js`).
- **The light above the table** is sampled at four heights, 79 to 134 cm (`YS` in `matieres.js`). They follow the table
  documents are read on.
- **Volumes are quarters.** Another binding is a change in `modele.js`.

Move what you need into `definition.js` rather than testing for a room in the engine: a test refuses the name of a room or
of a newspaper there.

## Order of work

1. The documents: which records, from public metadata only. Check the counts with the curator.
2. The plan on paper: what is where, and why. Name the assumptions; they go in `mots.*.js` under `suppose`.
3. The geometry with a quick light, and pictures of it. Correct this before anything else: every later step depends on it.
4. The final light, for day and evening together.
5. The words, in French first. Then `sources.json`, the waiting pictures (`tools/previews.mjs`), the weights (`tools/weights.mjs`).
6. `npm run verify`, then pictures in both lights at three sizes, then readers: `tools/standalone.mjs` makes a page they can try before
   the module is installed. It holds copies of the documents' images, so it stays private.
