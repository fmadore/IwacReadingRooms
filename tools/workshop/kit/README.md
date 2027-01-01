# The kit

Sixty components, in 124 shapes, to furnish a reading room: volumes and ledgers, newspapers and what people do with them, boxes, discs, shelving, pigeonholes, tables, lamps, a binding bench. They were made for the big room and belong to none: the next room starts from them. With them come the *newspapers*, laid one at a time, and the *gestures*: what someone did with those things, so that a room looks used and not arranged.

![Every component, with its size](planche.webp)

Blender is only the forge. Each object is modelled there once, by a script, then kept in `formes/` as a small table of points (1.8 MB for all of them). Placing one takes Python and nothing else, and the newspapers never need Blender, except the few that hang or fall.

```python
from kit.composantes import poser, sur_dos

S.mettre(poser('chariot', (112, 0, 238), ry=.22))                                   # as it is
S.mettre(poser('table-longue', (285, 0, -60), teinte={'acajou': (.86, .79, .74)}))   # its wood, darker
S.mettre(poser('volume-couche-3', (x, y, z), k=(1, .7, 1), teinte={'toile': c}))     # thinner, in another cloth
```

- **Axes, in every shape:** centimetres, x to the right, y up, z towards the visitor. The front faces +z. A shape stands on y = 0, unless `kit.json` says it is fixed to a wall or a ceiling (`ou`).
- `k` stretches, and mirrors when negative; `teinte` multiplies the colour, of everything or of one material; `matieres` replaces one material by another; `usure` keeps more or less of the rubbed edges.
- `sur_dos()` lays a label or a line of marker pen along the curved spine of a volume.
- `kit.json` lists them all: name in French and English, shapes, size, materials, and the script that makes each.

## Newspapers

They are most of what a visitor sees, so they get most of the care. A pile is not a block with a picture on its side: each newspaper exists, with its fold, its sheets, its age and its thickness. It is laid on what is already there, takes its shape, sags where nothing holds it, and presses flat those at the bottom. No two piles are alike: change the seed.

```python
from kit.journaux import Tas, liasse, pile

tas = Tas()                                    # what is already there: here, a bare floor
S.mettre(R.m(liasse(r, tas, 15, age=.7)))      # a month of one title, tied with string
S.mettre(R.m(pile(r, tas, 9, age=.2)))         # loose ones on top: tas knows how high, and where it dips
```

| | |
|---|---|
| `pile`, `pile_a_plat` | folded in half, the fold in front; unfolded, set down by the armful |
| `liasse` | tied crosswise, and squeezed where the string passes; some are still half wrapped in kraft paper |
| `boucles` | folded in four and pushed into a pigeonhole, two columns of loops: packets of one title and one age, a sheet of coloured card between some of them, and now and then a page spread on the shelf and hanging over its edge (`nappe`) |
| `eventail`, `ouvert`, `roule` | spread out to read the dates; left open; rolled in its wrapper, as the post brought it |
| `Pose` | one newspaper, for a document a visitor can pick up. `poser()` lays it, `au_bord()` says where a slip can come out, `montrer()` gives it its real cover. `plis=2` makes it a handful of two, their folds side by side |
| `Tas.sur(shape, …)` | lays them on anything: a chair seat, a photocopier, a trolley |

- **What is printed is hatching**: the place of headlines and photographs, columns, blocks of colour. Never letters, never anything that looks readable. `imprime.mjs` draws nine half-pages, a row for each period: black alone, then one or two inks, then all of them. `age` picks the row.
- **A title prints the same thing in the same place**, so its folds line up in a pile: a red band, a dark photograph. Give one `titre=serie(r)` to a whole pile; `pile` and `liasse` do it by themselves. Mix the seeds and the pile looks shuffled.
- **The edges are sheets**, not stripes: thick ones close up (`finesse` 3), nested bands further away, one per thickness of newspaper.
- `age` goes from 0 (this week) to 1 (independence). Paper yellows from its edges.
- `finesse` is 1 from afar, 2 at arm's length, 3 in the hand. A newspaper in a bundle keeps some 70 points once its neighbours have hidden the rest.
- `draperies.py` drops cloth in Blender for what no formula lays well: kraft paper thrown over a pile, a newspaper hung over a chair back or sliding off a shelf.
- Set `OPENBLAS_NUM_THREADS=1` before numpy loads. Each newspaper solves a small system, and one thread is forty times faster than all of them.

`disques.py` does the same for recordings: a disc is its own photograph, in its sleeve, put straight by `grande_salle/redresser.py`; without a photograph, it is hatched.

## Gestures

An object placed on its own looks new, and one repeated looks copied. `gestes.py` keeps what people do with these things. Each gesture has a reason, and none is a decoration: a shelf leans because someone took the last ledger.

```python
from kit import gestes

S.mettre(R.m(gestes.pencher(r, 31).tr((x, y, 0))))        # r: a seeded generator; the same seed makes the same gesture
```

| Gesture | What someone did |
|---|---|
| `ranger`, `serie` | left ledgers standing; had a whole set bound on the same day, in the same cloth |
| `pencher` | took one at the end of the row, and the others leaned into the gap |
| `coucher` | laid ledgers flat, because there was no room left to stand them |
| `empiler` | set issues down one by one, each a little behind the last: they can be counted |
| `par_paquets` | put bulletins down one year after another: each lot has slipped a little |
| `croiser` | counted them: every ten are turned a quarter, so as not to count again |
| `deborder` | kept filling the same pigeonhole while the next one is empty |
| `forcer` | turned a bundle that was too wide, then pushed it in |
| `glisser` | slipped a single newspaper upright beside the ledgers, not to lose it |
| `denouer` | untied a bundle to take one out, and left the string on top |
| `couvrir_de_kraft` | threw a sheet of kraft paper over a pile, against the dust |
| `rouler`, `planter` | never opened what came by post: rolled in their wrappers, lying in a heap or standing in a box |
| `eparpiller` | put issues down in passing, one after another |
| `commencer` | began to sort: one small square pile, in date order, among all the others |
| `dresser` | began to bring one title together: its issues stand in a box, each slumped against the last, with a gap where someone looked |
| `sortir`, `devant` | took a volume out: a card sleeve keeps its place, and the room writes on it where it went |

Those that pile newspapers take a `tas`: `tablette()` gives that of a shelf with its edge, `carton()` that of an open box. `commencer`, `dresser` and `eparpiller` give places instead of shapes, for documents a visitor can pick up. Mix the gestures with a lot of the ordinary (`pile`, `boucles`, `ranger`): what is ordinary makes the rest visible, and no gesture works twice side by side. In `grande_salle/monter.py`, `CASES` writes a whole wall of pigeonholes this way, one letter each, and `garnir` a shelf.

## Rules

- **No component is blue.** Blue means "in the collection", and the room decides where it goes.
- **Nothing readable is modelled**, and nothing that pretends to be. Text is laid by the room, from the records.
- **Wear has a cause**, and is only on the edges hands and shelves reach.
- **Keep them light.** A volume has some 120 points and a whole shelving bay 5,000: a fine shape carries the folds and gives its shading to a light one. The faces nobody can see are dropped later, by `cuire.py`.
- Several shapes of one thing, never one repeated: `volume-couche-1` to `-8` have each been used differently.

## Adding one

1. Write its function in the script of its family, with `forge.py` (meshes, materials, wear) and `piece.py` (boards, tubes, turned parts, cushions, and `vivre()`, because nothing is quite straight), and add it to `FAIRE`.
2. `blender -b --factory-startup -noaudio -P kit/meubles.py -- its-name`. Newspapers and discs take Python alone: `python kit/journaux.py`, `python kit/disques.py`.
3. Give it a line in `catalogue.py`, then `python kit/catalogue.py`. It stops at a shape without a description, or the other way round.
4. `BLENDER=/path/to/blender python kit/feuille.py` prints the sheet above again. `planche.py` shows any arrangement, close up.

## What else a room can reuse

| | |
|---|---|
| `../pans.py` | a wall and its history: damp, hands, chair backs, tape, cracks along what holds them |
| `../matieres.py`, `../imprime.mjs` | the materials: cloth, wood, card, paper, the edges of sheets, painted metal, floor; and what is printed on a newspaper |
| `../cuire.py`, `../lumiere/` | what can be seen, what the light does, where one can walk. The room's lamps are in its own `lumieres.py` |
| in the engine | `parties` (the panel by parts), the plan of the room, piles (`tas`), corners (`coins`), and the lettering: `marqueur`, `etiquette`, `pancarte`, `registre`, `bout` |

A third room would need its own `titres.py` (what is bound, what is loose), `monter.py` (where things stand), `lumieres.py`, `murs.py`, a `definition.js` and its words. `grande_salle/` is the example to copy.
