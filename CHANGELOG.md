# Changelog

All notable changes to IWAC Reading Rooms. Versions follow [semantic versioning](https://semver.org/); dates are ISO 8601.

## 0.1.0 — 2026-12-29

The first version: one room, its page and its block. Omeka S 4.2 or later, PHP 8.4 or later.

### Added

- **A reading room in Togo.** A 3D room to walk through, by day or in the evening. *Togo-Presse* stands in volumes bound by quarter; the private press is heaped in a box, on a chair and on the floor; two Islamic periodicals, *Le Rendez-Vous* and *Le Pacific*, are there in complete issues. It opens 329 press clippings and 21 issues of the collection, each with its summary and a link to its record.
- **The clippings themselves.** Volumes and loose issues open at the digitised clipping, at its size on the page. The reader's browser takes each image from the collection and cleans the paper; the module itself holds only thumbnails. What the collection does not have is hatched, never imitated. While an image is on its way, or if it does not come, the page says so in its place.
- **A page per room**, filling the window: `/s/{site}/reading-room/togo` in English, `/s/{site}/salle-de-lecture/togo` in French. Its address follows the visitor, so any document in the room can be linked to.
- **A page block, *IWAC Reading Room*.** It shows a picture of the room and two ways in: the room, opened inside the page (or on its own page from a phone), and the same documents as a list.
- **The visit without 3D.** Everything in the room is also a plain list, for a screen reader, a slow connection or a machine without a graphics card.
- **Several rooms in one installation.** A room is one folder under `asset/rooms/`; adding one changes no PHP. See `docs/ROOMS.md`.
