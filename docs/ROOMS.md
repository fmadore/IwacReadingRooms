# Adding a room

A room is one folder, `asset/rooms/<id>/`. `RoomRegistry` finds it, the block offers it, the page serves it at
`/reading-room/<id>` and `/salle-de-lecture/<id>`, and each room links to the others. No PHP and no engine file names a
room.

There are two, and they are the two models to start from:

| | `togo` | `grande-salle` |
|---|---|---|
| What it is | one place, after photographs | no place: the documents of five countries, brought together |
| Size | 350 documents, 3.6 × 9 m | 8,222 documents, 9.6 × 12.6 m |
| What a visitor receives first | everything but the images | the lists; summaries, addresses of images and contents come title by title |
| Its scripts | at the root of [tools/workshop](../tools/workshop/README.md) | in `tools/workshop/grande_salle/`, with the furniture of the [kit](../tools/workshop/kit/README.md) |

Before the files, two decisions belong to the curator:

- **Which place.** A room is one place, or it says that it is none. A room made after photographs shows what they show,
  and two cities make two rooms. A room may also gather several countries, as the big one does. It then exists in no city:
  it says so at its door (`seuil`, in the words), and its list says what it assumes. A mixture must never pass for a place.
- **How things are kept there.** This is what a reader will come across. In Togo the state press is bound and the
  private press is loose. The big room sets a very orderly side against one where nothing is sorted. A room
  that borrows another's order without a reason is only a copy with other names.

## The folder

| File | What it is | Made by |
|---|---|---|
| `room.json` | what PHP reads: name, texts of the block, counts, the document used to learn how records are addressed | hand |
| `definition.js` | what the engine reads: titles, piles, periodicals, furniture, light. It imports nothing | hand |
| `mots.fr.js`, `mots.en.js` | the room's words, with the same keys | hand |
| `sources.json`, or `data/sources/<title>.json` | where the collection keeps the image of each document, and how to straighten it | `tools/make_sources.py`, or `images.py` |
| `data/clippings.json`, `data/issues.json` | the documents, from their public records | the workshop |
| `data/summaries.fr.json`, `data/summaries.en.json`, or `data/summaries.<language>/<title>.json` | their summaries | the workshop |
| `data/toc/<periodical>/<year>.json` | the contents of complete issues, in a large room | the workshop |
| `data/coins.json` | what a corner lists without paper: the press that is only online, recordings | the workshop |
| `data/stops.json` | where the camera stands at each stop | hand, or `monter.py` |
| `data/piles.json` | which clipping is in which pile, in order | the workshop |
| `data/salle.json`, `data/salle.png` | the geometry, and everything placed in it | the workshop |
| `data/lumiere-jour.png`, `data/lumiere-nuit.png` | the light on every vertex, by day and in the evening | `cuire.py`, `lumiere/` |
| `data/matieres.json` | how each material shines, and how large its picture is | hand |
| `img/*.webp` | the materials, the light on floor and walls (`lumiere-*`), the worn path (`chemin`, optional), the contact sheets of the covers (`unes`) and of the loose clippings (`coupures`), the waiting pictures (`apercu-*`) | the workshop; `tools/previews.mjs` |
| `logos/` | the mastheads the collection has. None is redrawn | the workshop |

`npm test` opens every room it finds and checks that these files agree: counts, weights, words in both languages, an image
for every document that says it has one, an object for every document and a document for every object.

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
- `summary` is what search engines and the page without JavaScript read. It must give both counts, written as the
  language writes them: “6,805”, « 6 805 » with a no-break space.
- `first` is any document of the room, with its Omeka number and its identifier: the module looks it up to learn how
  this Omeka writes the address of a record.

## `definition.js`

Both files are commented line by line; start from a copy. A room needs `id`, `titres` (an empty list, if it has only
complete issues), `poste`, `plateau`, `ambiances` and `poids`. The rest has a default, or is a thing your room may not have.

### What is in the room

- `titres`: every newspaper. `id`, `nom`, and `range`, how it is kept: `relie` (in volumes), `vrac` (loose, in piles) or
  `absent` (in the room, but the collection kept nothing from it).
  - `unite: 'A'`: one volume a year. Otherwise one a quarter.
  - `pays`, as in the records; `public: true` for the state press; `islamique: true` for pages of a periodical the room also
    has in complete issues. The list is arranged by these three.
  - `journal`: its name in the records, when it is written differently. Records use the straight apostrophe.
  - `suite`: the same newspaper under its next name, `'<id>'` or `{ id, an }` when clippings change name within the year `an`.
  - `droits`: the code of its statement at rightsstatements.org.
- `tas`: the piles, from the door to the back. `isole` marks one that holds a single issue and that only a walker finds.
  `souleve`: one lifts a newspaper out of it, as out of a box, instead of sliding it.
- `periodiques`: titles the collection has in complete issues. `l`, `h`: a page, in centimetres. `arret`: the stop they are seen from. `journal: true`
  if it has a front page and not a cover. `glace`: glossy paper. `chemise`: issues lie in a folder. `rebord`: the stand has an edge the issue must pass over. `cachet`: a
  library's stamp was blurred on the covers. `sommaire: false`: the collection has no contents for it, and the page asks for none.
- `coins`: places with no document of their own, where one still stops. `liste`: the key of `data/coins.json` they list. `zone`: the box one points at, in a room
  whose geometry has no `zones`. `salles: true`: a door. Its panel leads to the other rooms; where there are none, it is only a door. In the words, `vers: { <room>: { dit, cle, quand, titre } }` adds a link straight to a document of another room; `npm test` checks that the other room holds it, under that title. An issue on show there, away from its stand, has `coin: '<id>'` in `data/salle.json`; its title's stand keeps the others.
- `papiers`: the notes left in the room, each with the title or the pile whose panel explains it. Togo has two. `dates`: three days, `[year, month, day]`,
  written on a note, each of which leads to its clipping. `ailleurs`: for a title, the years this room lacks but the collection has from elsewhere,
  `{ de, a, n }`, with their number. The list then links to them, where it would have said that there is nothing.
- `etiquettes`: the words of labels that were photographed, for the texts of the kind `a4-texte`.
- `logos`: the mastheads, by the title's name in the records: `{ f, l, h, page }`. `page` is the year from which it may stand on a volume's label
  and first page: a masthead of 2015 on a page of 1972 would be false.
- `planche`: the contact sheet of the covers, `{ colonnes, rangs, l, h }`.

### How the newspapers look

`page`, `format` and `journaux` decide what surrounds a clipping: columns, gutters, rules, frames. Only the hatching
depends on them, and `ORDINAIRE`, in `lieu.js`, has a default for each. The first manner in `journaux` serves for the titles that are not named.

### The room itself

- `poste`: where a document is read, in the middle of the reader's edge of the table.
- `plateau`: the free part of the reading table, where readers spread what they set aside. In centimetres, from `poste`:
  `x`, left to right; `z`, from the wall to the edge; `fond`, how far one can go sideways at the back,
  behind `devant`, when a lamp stands there; `bout`, where the table ends; `epais`, how thick is what lies between `x` and
  `bout`, a pencil in Togo. Leave room for eight documents: `npm test` spreads them and checks that no name is hidden.
- `interrupteur`: the switch, `{ x, y, z, r }`. `reflets`: the point from which satin surfaces take their reflection.
- `murs`: the paint of each wall, in linear light. `chemin: true`: the floor is worn by `img/chemin.webp`.
- `meubles` and `neons`: in a room of four ceiling lights at most, where each title's cupboard stands, and where one light ends and the next begins. A larger room
  writes `zones` and `lampes` in its geometry instead.
- `cour`: what one sees through a clear window. Leave it out when the windows only give light.
- `ambiances.jour` and `ambiances.nuit`: `allume`, what each lamp gives, from 0 to 1, in the order of `lampes` in `data/salle.json`; `oeil`, how far the eye opens
  at a stop. `tube`, `globe`, `ecran`, `vitre`, `ampoule`, `eteint` and `ciel` give the colour of each kind of lamp, and have defaults.
- `poids`: how many bytes a visitor waits for. Written by `tools/weights.mjs`, and counted again by `npm test`.

### A large room

- `parties: true`: summaries, contents and the addresses of the images come title by title, when a document is opened. The room opens
  with the lists alone.
- `semaine: true`: the panel of a document names what other titles published in the same week, in another country first.

## The words

`mots.fr.js` and `mots.en.js` have the same keys. `npm test` compares them, and refuses an empty text.

- `lieu`, `dessin` (the room in words, for a screen reader) and `seuil`, what the door says of a room that is no place.
- `tas.<id>`: `nom`, `ou` and `mention` say where a pile is; `dit`, what is particular to it. `tas.tous` serves for every pile of a room that has many.
- `periodiques.<id>`: where it stands, and `note` when two titles could be taken for one another. `periodiques.tous` serves for all of them.
- `coins.<id>`: `nom`, `mention`, `html`, `note`, and `proches`, documents to open from there. `mention` completes the corner's line in the list; when
  `proches` leads to documents, it alone says what one finds there, in the list and under the pointer. A corner with neither list nor document is said to
  have nothing from the collection. `cartel` is said beside the drawing; `dessin` is said to a screen reader.
- `pays`: how to write a country when the records write it otherwise.
- `vrai`, `suppose`, `manque`, `reserve`: what is true, what is assumed and what is missing. The list ends with them. They are not optional.

## `data/salle.json`

The workshop writes it. What the engine reads, for whoever writes another workshop, in centimetres:

- `piece`: `[left, right, back, front, height]`. `fenetres`: `fond` and `droite`, each `null`, a single opening `{ x | z, y }`,
  or `{ baies: [[from, to, bottom, top], …] }`.
- `objets`: what one can pick up. 4,096 at most (`OBJETS` in `plan.js`).
  - `{ g: 'volume', k, T, H?, D?, genre, teinte, p, ry, a, signets }`: `k` is its key, `volume-<title>-<year>[-t<quarter>]`; `T`, `H`, `D`, thickness, height and depth;
    `a`, the stop it is seen from; `signets`, its clippings, in the order of the slips.
  - `{ g: 'journal', k, tas, rang, titre, date, pose, une?, tete? }`: a loose issue. `une` is its front-page model. `tete`: only the top of a page is drawn, because
    several issues share it or because it has no public image.
  - `{ g: 'numero', k, n, p, ry, rx, coin? }`: a complete issue, on its stand, or in the corner that shows it.
- `zones`: `{ cle, arret?, x, y, z }`, the boxes one points at from afar: a shelf of a title, a pile, a corner. The smallest that contains the point wins.
- `lampes`: `{ g, p, sens }`, in the order of `allume`. `g`: `tube`, `globe`, `ecran`, `vitre`, `ampoule`, or a kind of the room's own, such as `porte`, whose colour the
  definition gives. The light of each is baked separately and added up in `lumiere-*.png`. What shines carries the rank of its lamp in the first texture
  coordinate, and in the second how bright each point is: frosted glass is not bright all over.
- `textes`: what is written in the room, `{ genre, lignes, l?, h? }`, drawn by `etiquettes.js` in the page's language, which also knows the usual size of each kind:
  volume spines (`dos`, `marqueur`), labels (`etiquette`, `bout`, `tiroir`, `fichette`), signs (`pancarte`), a register, a slip, a screen (`ecran`). A `bout` with `logo`
  prints the masthead.
- `notes`: `{ quoi: 'vide', titre, an, trim?, p, r }`, a volume the collection has nothing from. It stands in its place, and says so when one points at it.
- `sondes`: the light above the table, at four heights (`y`), where documents are read.
- `marche`: where one can walk, on a grid of `pas` centimetres.

### The documents

`data/clippings.json` is `{ langues, auteurs, sujets, lieux, sources, titres }`. The first five are lists, and a clipping gives ranks in them. `titres.<id>` lists its
clippings: `[number, identifier, date, language, title, [authors], [subjects], [places], [pages], image, source]`. `image` is `0` when it is not public,
`1` when it is and nobody measured it, or its pieces, `[[rank, width, height, x?, y?], …]` in centimetres. The number in the identifier is enough: 7804 stands for `iwac-article-0007804`.

`data/issues.json` is `{ langues, sources, titres }`, and an issue is `[number, identifier, date, issue, pages, source, language, cover, rank, headline, height]`: `cover` is `0`
when it is not public; `rank` is its place on the contact sheet, or `-1`; `height`, in centimetres, when its page is not of the usual shape.

The Togo room, written first, gives whole records instead. The engine reads both.

## A document without a public image

A clipping whose record is public and whose image is not has a paler slip. It opens on a card, which carries what the record says.
Never put a made-up clipping there. For all of *Fraternité Matin*, these cards are what a reader sees.

## What the engine still assumes

- **Three ways of keeping things** (`relie`, `vrac`, `absent`), in `modele.js`, `fiches.js` and `scene.js`, and complete issues on a stand. A card index or a
  folder of leaflets is a new gesture to write.
- **A volume is a quarter or a year.** Another binding is a change in `modele.js`.
- **One table where documents are read**, with one free part.
- **Windows at the back and on the right**, and a door at the front. The plan of walls and floor follows the size of the room (`plan.js`).
- **Two lights**, day and evening.

Move what you need into `definition.js` rather than testing for a room in the engine: a test refuses the name of a room or
of a newspaper there.

## Order of work

1. The documents: which records, from public metadata only. Check the counts with the curator.
2. The plan on paper: what is where, and why. Name the assumptions; they go in `mots.*.js` under `suppose`.
3. The geometry with a quick light, and pictures of it. Correct this before anything else: every later step depends on it.
4. The final light, for day and evening together.
5. The words, in French first. Then the addresses of the images, the waiting pictures (`node tools/previews.mjs <id>`) and the weights
   (`node tools/weights.mjs <id>`).
6. `npm run fixtures`, which prints the room's pages, then `npm run verify`, then pictures in both lights at three sizes.
7. Readers. `node tools/standalone.mjs <folder> <id> <fr|en>` makes a page they can try before the module is installed. It holds copies of
   the documents' images, so it stays private. A large room takes the copies it finds in `tools/workshop/local/<id>/net/` and
   says so for the others: 247 files without images, and the usual host takes 512.
