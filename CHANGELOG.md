# Changelog

All notable changes to IWAC Reading Rooms. Versions follow [semantic versioning](https://semver.org/); dates are ISO 8601.

## 0.3.0 — 2027-01-02

### Added

- Open a public transcription in the room or list when a press clipping has no public scan. The card shows the opening lines. The reader keeps the scroll position while the room stays open.
- Start reading from the table or compare two documents directly. The camera reaches the table sooner.
- Reuse versioned room files and previously read public texts in a 40 MiB browser cache. Clear it separately from the table and reading history.
- Grande Salle’s three cabinets now frame the outer stacks on phones. Tightly folded newspapers sit inside the dividers and cast deeper shadows along their inner edges.

## 0.2.0 — 2027-01-02

### Added

- Grande Salle’s bound newspapers sit closer to the folded steel shelves. The cloth varies from spine to spine and the shelf edges catch the light in both modes. The drawing loads about 135 KB less.
- Browse the four front pages on Grande Salle’s display rack in the list and the 3D panel. In list mode each public cover on the stands, rack or piles has its own small preview. Opening one no longer downloads the full sheet of covers and disc sleeves.
- In Grande Salle, compare the four covers on the display rack. The table opens *Islam Info* beside *La Preuve* and keeps *ASSALAM* and *Al Maoulid Magazine* within reach.
- Follow the trolley from the entrance of Grande Salle to compare six newspapers on Tabaski in March 1999. Both the list and the drawing open *Notre Voie* alongside *Sidwaya*. The selection leaves the reader’s own table intact.
- **A second, larger room for the other countries.** *The big room* holds the press of Côte d'Ivoire, Burkina Faso and Benin, and the Islamic periodicals of four countries: 6,686 press clippings and 1,417 issues. One half is in order: 1,138 bound volumes on three rows of steel shelving, state press and major private press first. The other half is not: 195 loose issues in pigeonholes, on tied bundles, in a box, on a counter and on a chair. The room says at its door that it exists in no city.
- **Newspapers laid one at a time.** No pile in the big room is a block with a picture on its side. Each newspaper has its own fold, sheets, age and thickness; it rests on the one below, takes its shape, and sags where a shelf ends. Bundles tied with string rise to the ceiling, pigeonholes are packed with newspapers folded in four, someone was sorting on the counter, a sheet of kraft paper keeps the dust off a pile, and one box holds what nobody ever unrolled. No two piles are alike.
- **Twenty-three Islamic periodicals, each on its own front.** The real cover of one issue leans on the stand of each title, in its own proportions; the others are in the pile below, under the cover of the most recent one, and in the list, year by year. An issue whose cover is not public keeps its real masthead, its number and its date; hatching holds the place of the headlines and photographs. The list says who kept them. At the end of the cabinet, facing the door, a display rack shows four more front pages, one per country.
- **What has no paper stays on a screen.** 8,416 articles published online are counted on the screen of a desk, by title; 45 recordings from Nigeria are beside it on their discs, in a box to flick through. Each disc is the photograph the collection has of it, in its own coloured sleeve, and leads to its record.
- **A clipping whose image is not public still has its place.** A paler tab marks it in its volume, and the volume opens at its date on what the record says: title, date, page, signature, summary.
- **A door between the rooms.** The glass door at the back of the big room leads to the other rooms, and straight to a day in 2011 when *Togo-Presse* told of the trolley's feast in four languages. In the evening, someone is still there: the door glows.
- **The same week, elsewhere.** A dated clipping or issue names what the other newspapers of the room printed within the same week.
- **A kit of parts for the next rooms.** Sixty objects (bound volumes, newspapers in every state, boxes, disc sleeves, shelving, pigeonholes, chairs, a trolley, a binding press…), each with its size and its variants, and twenty *gestures*: the leaning ledger, the overflowing pigeonhole, the pile someone counted by tens, the card sleeve that keeps the place of a volume taken out. All are listed in `tools/workshop/kit/README.md`. A room places them; it never copies them.

### Changed

- The Grande Salle catalogue goes to the bay with the most marked volumes of each newspaper. Portrait views focus on one stack or a filled pigeonhole. The trolley and display rack are easier to read in both lights.
- **Loose newspapers in the Togo room.** The papers on the chair settle into the seat and bend over its edge. In the pile and the open carton, the folds are rounded and the loose edges separate into layers.
- Togo’s bound volumes have curved page edges and offset sections. Spine labels follow the raised bands of the binding. The light on the volumes and the open carton has been adjusted in the two views.
- The trolley has a clearer view of both rows of bindings. Evening exposure now follows the trolley and the three Al Maoulid stands. The loading estimate and the four opening images reflect the finished room.
- **A clipping that runs over several pages says so on its button:** *See the rest, page 3*, then *Back to page 1*. It used to read *Continued on page 3*, which looked like a caption.
- The engine takes rooms of any size: thousands of clippings, hundreds of loose issues, several rows of shelving, windows on one side, up to forty lamps. The room in Togo works as before.
- **No page imitates words any more, not even from afar.** Around a clipping, the rest of the page is drawn in even slanted hatching: its columns, rules and frames, but nothing that could pass for a line of print. The newsprint in the piles and pigeonholes follows the same rule, in both rooms.
- **Blue slips are easier to see in the evening**, in both rooms.
- **An issue taken from its pile lies among real newspapers.** The ones before and after it, on each side, now have their folds, their sheets and the edge of their own cover; they were drawn as plain blocks. In both rooms.

### Fixed

- **Finding the papers on the chair.** Longer slips on the lower newspapers let readers reach an issue that was hidden below the others.
- A missing summary or contents list can be retried from the record. In Togo a broken image or summary index no longer blocks the list. Both rooms ignore unusable reading history.
- An issue taken from its pile showed its own cover, but the ones just before and after it stayed hatched. They now show theirs too.
- In French, a title that had no space before its question or exclamation mark now gets one, so that the mark never starts a line. Titles in other languages are left as they are.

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
