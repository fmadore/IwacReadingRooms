# Changelog

All notable changes to IWAC Reading Rooms. Versions follow [semantic versioning](https://semver.org/); dates are ISO 8601.

## Unreleased

### Changed

- **Loose newspapers in the Togo room.** The papers on the chair settle into the seat and bend over its edge. In the pile and the open carton, the folds are rounded and the loose edges separate into layers.

### Fixed

- **Finding the papers on the chair.** Longer slips on the lower newspapers let readers reach an issue that was hidden below the others.

## 0.1.1 — 2026-12-30

### Fixed

- **A complete issue can be read up close.** In 0.1.0, a click on the front page of an issue of *Le Rendez-Vous* or *Le Pacific* turned the drawing black, and it stayed black until the page was loaded again.
- **The block keeps to the site's theme.** Its title is headed like the other sections of the page, where it was larger than all of them, and its introduction fills the width. Opened in the page, the room no longer stays partly under the site's masthead, and it follows a change between light and dark even while it is loading.

## 0.1.0 — 2026-12-30

The first version: one room, its page and its block. Omeka S 4.2 or later, PHP 8.4 or later.

### Added

- **A reading room in Togo.** A 3D room to walk through, by day or in the evening. *Togo-Presse* stands in volumes bound by quarter; the private press is heaped in a box, on a chair and on the floor; two Islamic periodicals, *Le Rendez-Vous* and *Le Pacific*, are there in complete issues. It opens 329 press clippings and 21 issues of the collection, each with its summary and a link to its record.
- **The clippings themselves.** Volumes and loose issues open at the digitised clipping, at its size on the page. The reader's browser takes each image from the collection and cleans the paper, up to three at a time; the module itself holds only thumbnails. What the collection does not have is hatched, never imitated. While an image is on its way, or if it does not come, the page says so in its place.
- **Light made for reading.** The eye gets used to the light, as it does over a real page: in the evening ink stands out about a third more and the lamp yellows the paper less; by day the gain is smaller. Covers get half of that, so that their colours and faces stay as printed. It depends on where the page lies: one in the shade is brightened, one under the lamp is not burnt.
- **A table to set documents aside.** *Set aside*, on a clipping or an issue, leaves it on the reading table while the reader goes and finds others: a newspaper or an issue in hand slides a little to the side, a clipping from a bound volume leaves a photocopy. The table holds eight documents, side by side: one can compare them, look at each up close and slide to the next, sort them by date, see which keywords several of them share, and copy the list with the address of each record. The browser remembers the table; *Copy the link* shows it to someone else without changing their own. It works in the room, in the list and in the block.
- **A document kept in view while the others go by.** On the table, *Keep in view* leaves one page on the left, and the others pass beside it: another clipping from the same newspaper, the answer printed a week later, the cover of an issue. The band above each one gives its title and date, and how much time lies between the two. Each page stays where the reader left it, so that no line is lost when looking away. *Keep this one* hands the place over to the page just found. On a telephone the two are one above the other; held sideways, they get the height of the screen. In the list, the kept document stays in place while the others scroll, and folds away on a small screen. *Copy the link* then leads to the same two documents.
- **The list prints.** On paper, the page is the list alone, without its buttons, and each record is named by its address. Printed from *Without 3D*, a table comes out with the image of each document: a file ready for a class.
- **A page per room**, filling the window: `/s/{site}/reading-room/togo` in English, `/s/{site}/salle-de-lecture/togo` in French. Its address follows the visitor, so any document in the room can be linked to.
- **A page block, *IWAC Reading Room*.** It shows a picture of the room and two ways in: the room, opened inside the page (or on its own page from a phone), and the same documents as a list.
- **The visit without 3D.** Everything in the room is also a plain list, for a screen reader, a slow connection or a machine without a graphics card.
- **Several rooms in one installation.** A room is one folder under `asset/rooms/`; adding one changes no PHP. See `docs/ROOMS.md`.
