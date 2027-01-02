# IWAC Reading Rooms

An Omeka S module that opens the [Islam West Africa Collection](https://islam.zmo.de/) by way of a room rather than a search box.

![The room in Togo, in the evening: wooden cabinets of bound newspapers, a pile on a chair, a box of folders with blue tabs, a lamp lit at the back.](asset/rooms/togo/img/apercu-nuit-large.webp)

Readers walk through a 3D reading room, pull out a bound volume or lift a loose newspaper from a pile, and come across what the collection has kept there: press clippings about Islam and Muslims, and Islamic periodicals. What brings two documents together is a binding, a shelf or a fall, not a keyword.

There are two rooms, and one folder is enough to add another.

| Room | What it is | What it holds |
|---|---|---|
| `togo` | One place, drawn after photographs. The state press is bound; the private press is heaped in a box, on a chair, on the floor. | 329 press clippings and 21 issues of two Islamic periodicals |
| `grande-salle` | No place: a large room that exists in no city, and says so at its door. One side is in very good order, with 1,138 bound volumes from Côte d'Ivoire, Burkina Faso and Benin. At the back nothing is sorted. Between the two stand the Islamic periodicals. | 6,686 press clippings and 1,417 issues of 23 Islamic periodicals |

At the entrance to Grande Salle, follow the trolley to compare six newspapers on Tabaski in March 1999.
The comparison opens *Notre Voie* and *Sidwaya* together. The same route works without 3D and leaves
your own table untouched. A clipping without a public scan opens on a card. Where Omeka publishes the article text, readers can read it in the room or the list.

![The big room, by day: rows of cloth-bound volumes on steel shelving, a cabinet where periodicals show their covers, a trolley, a reading table under high windows, and crammed pigeonholes at the back.](asset/rooms/grande-salle/img/apercu-jour-large.webp)

## What it adds to a site

- **A page for each room.** It fills the window. Readers walk with the mouse, a finger or the keyboard, by day or in the evening, and every document has an address they can share.
- **A table to set documents aside.** Readers leave up to eight documents on the reading table while they look for others, then spread them out, sort them by date, or keep one in view on the left while the others go by on the right. They can take the list away with the address of each record. The browser remembers the table; its link shows it to someone else. Printed from *Without 3D*, it is a file ready for a class: each document with its image and the address of its record.
- **A page block, *IWAC Reading Room*.** It shows a picture of the room and two ways in: the room, which opens inside the page (on its own page from a phone), and the list.
- **The same visit as a list.** Everything in the room can be read without 3D: with a screen reader, on a slow connection, or on a machine that cannot draw it.

It speaks French on a French site and English on any other.

## Install

Omeka S 4.2 or later, PHP 8.4 or later. No other module is needed.

1. Take `IwacReadingRooms-X.Y.Z.zip` from the [releases](https://github.com/fmadore/IwacReadingRooms/releases). GitHub's own "Source code" archives have the wrong folder name and lack the built engine.
2. Unpack it in Omeka's `modules/` folder. The folder must be called `IwacReadingRooms`.
3. In the admin interface, open **Modules** and install *IWAC Reading Rooms*.

It has no settings, creates no table and stores nothing. Remove it, and the only trace is an empty place where a page held its block.

## Put a room in a page

In **Sites → your site → Pages**, open a page and add the block **IWAC Reading Room**. Choose the room; a heading and an introduction are optional. The picture, the counts and the two links come from the room itself.

A room also has an address of its own, whether or not a page shows it. Here for the room in Togo; the big room's ends in `grande-salle`:

| | |
|---|---|
| In English | `/s/{site}/reading-room/togo` |
| In French | `/s/{site}/salle-de-lecture/togo` |
| One document | add `#iwac-article-0012394`, the identifier in its record |
| Several, side by side on the table | add `#table=iwac-article-0012394,iwac-issue-0001494`, eight at most |
| Two of them, up close, one beside the other | add `&garde=` and the one to keep in view, then `&face=` and the one beside it |
| The list, without 3D | add `?list=1` |

With [IWAC-SEO](https://github.com/fmadore/IWAC-SEO), these addresses lose their `/s/` like all the others, and links to records use the identifier.

## What is real, what is assumed

The rule in every room: **what is printed and legible is in the collection; fine hatching stands for what it does not have; handwriting comes from the record.** Blue marks what the collection holds, and nothing else is blue except what is printed on the documents themselves.

- **Real:** the clippings, the covers, the mastheads, and every title, date, page and signature.
- **Assumed, in Togo:** that *Togo-Presse* is bound by quarter, where a clipping sat on its page, the size of the smaller newspapers, and the stand that displays *Le Pacific*.
- **Assumed, in the big room:** the room itself, which titles are bound, where each one stands, and the details of its disorder.
- Each room says all this itself, in its list.
- **Not there:** no generated image, no imitated text. The furniture was modelled and its light computed.
- **Not public:** about half of the big room's clippings have no public image. They keep their place, under a paler tab, and open on what the record says.
- **AI-written summaries** come from the records and carry the same mark as on the collection's site.

The room in Togo was drawn after photographs of a real library. It is not a portrait: it brings into one space what several photographs show. The big room borrows ways of keeping newspapers from photographs taken in several cities. The module names no library, and holds none of the photographs.

## Where the documents come from

The reader's browser asks the collection for each image when a document is opened, and cleans the paper on the spot. For each room the module itself holds only two contact sheets of thumbnails: what one sees of the covers and the loose newspapers from a distance.

So a file replaced in Omeka is replaced in the room, and a reader needs a connection to islam.zmo.de. Where the module runs on another Omeka, links lead to the collection's own site.

The clippings, covers and mastheads belong to their publishers and authors. Each record gives its rights statement. The module's licence does not cover them.

## Privacy

The module sets no tracking cookies. The browser remembers which documents the reader opened, which ones they set aside and whether they prefer the list. The only server the module contacts outside the host site is islam.zmo.de.

For a clipping with no scan, the room requests its public Omeka record without credentials. It checks the item number and identifier and shows only explicitly public `bibo:content` text. The opening lines appear on a card. **Read the text** opens a selectable transcription with its own scroll position. If the record has no public text, the card keeps its hatching.

The browser can reuse up to 40 MiB of versioned room files and public texts in IndexedDB. This cache excludes scans. A saved text can cover a network failure for 24 hours. An explicit refusal or missing record removes that copy. Opening the page itself still requires a connection. Under **Offline data** at the bottom of the list, **Clear cache** removes these files without clearing the table or the reading history. Browsers that block storage can still load the room online.

## Development

```bash
npm ci                 # the build and the browser tests
npm run build          # asset/dist/, which is not committed; without it the pages load asset/js as it is
npm run serve          # the rooms and the block at http://127.0.0.1:8140, without Omeka
npm run verify         # everything a change to the engine must pass
composer install       # PHPUnit, PHPStan and the coding standard
```

- [AGENTS.md](AGENTS.md): how the module is put together, and what must not break.
- [docs/ROOMS.md](docs/ROOMS.md): how to add a room.
- [CHANGELOG.md](CHANGELOG.md): what changed.

## Related repositories

[IWAC-theme](https://github.com/fmadore/IWAC-theme) (the design tokens the block and the page use), [IWAC-SEO](https://github.com/fmadore/IWAC-SEO), [IwacSearch](https://github.com/fmadore/IwacSearch), [IwacVisualizations](https://github.com/fmadore/IwacVisualizations).

## Licence and citation

GPL-3.0-or-later ([LICENSE](LICENSE)). [three.js](asset/lib/LICENSE-three.txt) is MIT; the fonts are under the SIL Open Font Licence, with their texts in [asset/fonts](asset/fonts). To cite the module, see [CITATION.cff](CITATION.cff).
