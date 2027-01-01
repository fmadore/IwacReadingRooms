# IWAC Reading Rooms roadmap

**Recommendation** — Polish the Togo room before building another. Protect access to the records first. Then
work on the few places where a reader chooses what to open. A useful visual test is whether a newcomer
can find a loose newspaper, recognise a blue slip in either light and explain why some pages are hatched.

![Togo by day, with sunlight across the first cabinet and open carton](../asset/rooms/togo/img/apercu-jour-large.webp)

*The strongest composition is already here. The sun picks out an open carton, the chair interrupts the row of
cabinets, and the window gives the aisle depth. By [evening](../asset/rooms/togo/img/apercu-nuit-large.webp)
the reading lamp becomes the destination.*

## Current state

**Audited** — Clean `main` at `ab50e1d`, level with origin. [Release 0.1.1](https://github.com/fmadore/IwacReadingRooms/releases/tag/v0.1.1)
shipped on 30 December 2026. This is a focused review of the visitor experience, assets, lighting, room data
and Omeka integration. The priorities and effort estimates below are proposals.

The module is ready for a reader pilot. Administrators can add a page block or link to a room in French or English.
There is one room. It contains **329 clippings** (302 from *Togo-Presse*, 27 from the private press) and **21 issues**
(15 of *Le Rendez-Vous*, six of *Le Pacific*). The room shows covers and contents for issues. The full issue opens
through its collection record. The list, eight-place table, sharing, print, date sorting and two-document comparison
already work. Preserve them through the visual changes.

| Order | Work | Indicative effort | Decision to move on |
|---|---|---|---|
| 1 | Keep the list available after partial failures | 1–2 days | A missing optional file or invalid history no longer blocks records |
| 2 | Clear the first view and establish visual checks | 2–3 days | Readers can open a marked object at all three sizes |
| 3 | Refine one cabinet, the chair and the two boxes, then rebake both lights | 4–7 days | Matched views show clearer choices without a reading or loading regression |
| 4 | Pilot one teaching table and improve comparison links | 1–3 days | The same two articles lead in both modes and languages |
| 5 | Test another place with one bay | Scope after curator review | Provenance, a different filing practice and a working list are established |

Effort assumes one developer familiar with the workshop. Curatorial review, user sessions and a new room’s
document preparation are separate. The teaching table can be tried immediately with the link below.

## 1 · Keep the visit open

### Separate essential data from optional files

**Checked** — In the built French `?list=1` fixture, blocking either `summaries.fr.json` or `sources.json` alone
reduced the 18 links in `#contenu` to zero. Both requests share the same startup failure path as the document
catalogue in [app.js](../asset/js/app.js#L695). Reloading keeps failing while that file is unavailable.

- Keep clippings, issues and pile membership required. Let missing summaries use the existing empty map in
  [modele.js](../asset/js/modele.js#L86). Distinguish a temporary outage from a record with no summary.
- With no image index, retain titles, dates, table and record links. Offer a retry next to the affected image.
  Explicitly skip unavailable scans in Omeka mode. An empty map alone would send
  [images.js](../asset/js/images.js#L51) looking for local WebPs that only the standalone edition carries.
- Add FR/EN browser cases for each failed request, including a direct document link and a shared table.
  Recovery must retain the current document and the reader’s own table. **Risk** is medium because the
  drawing, list and standalone edition share image handling.

### Validate saved history before reading it

**Checked** — With a fresh browser profile, storing `{}` under the room’s `-parcours` key left zero links in
the English list, even after reloading. The same value under `-table` left all 18 links intact. This is an edge
case involving valid JSON with an unexpected shape. Normal visits write an array.

Guard [the history read](../asset/js/app.js#L700) with `Array.isArray` as
[the table already does](../asset/js/decote.js#L48). Keep only valid clipping and issue keys. Ignore malformed
history without clearing anything else. Add a reload test with a valid saved table. **Effort** is under an hour
and risk is low.

## 2 · Make the first action easier to see

**Checked** — At 800 × 600 the French welcome panel hides most of the sunlit carton and the movement buttons
sit over the magazine stand. At 390 × 844 with touch, the arrows overlap the front of the folder box and most
of the stand is out of frame. The welcome panel already disappears on exploration
([app.js](../asset/js/app.js#L107)). These are first-view problems. No reader study has measured their impact yet.

1. Test the short touch introduction on short landscape screens. Keep the counts in the list and block.
   Try “Suivez les repères bleus. Cliquez sur une pile pour vous en approcher.” Keep the full movement instructions available.
2. Adjust the opening camera and control positions together in
   [stops.json](../asset/rooms/togo/data/stops.json#L2) and [room.css](../asset/css/room.css#L117).
   Preserve the touch target sizes, a patch of walkable floor and two visibly different choices, one bound and one loose.
   Test the actual hit areas. The engine already gives fingers extra tolerance around slips
   ([scene.js](../asset/js/scene.js#L814)).
3. Let readers identify a target by shape and name as well as colour. Test a folded tab silhouette against
   a sunlit page and a dark shelf, with the same descriptive name in the list. Keep the room free of floating pins.
   In the phone layout, make the route to the lighting switch and “Sans la 3D” clear from the list panel.

**Acceptance** — Capture the entrance before any input, then open a volume, a loose newspaper and an issue
by touch, pointer and keyboard or list. Include both languages, reduced motion and a saved table. Ask five
first-time readers to find a loose paper without pointing to the chair. Aim for four finding one unaided within
30 seconds and explaining what blue means. Record the first mistaken tap, with consent and without site tracking.

## 3 · Give the paper more weight and tune the light

### What the photographs suggest

All 22 supplied photographs were reviewed privately. The September 2021 groups most closely match details
already described in [the room’s account of its sources](../asset/rooms/togo/mots.en.js#L70). Visual resemblance
alone cannot verify a location. Confirm each group with the curator before modelling new objects. Keep the
originals, location details and any identifying labels out of the repository.

| Reference group | What to look at | Proposed change |
|---|---|---|
| 1 September 2021, two views | Broad window light catches the page edges. Overhanging sheets fan out, with tight shadows underneath. | Use the chair as a small prototype. Increase the difference between supported folds and free corners. Keep the centre of the reading table usable. |
| 10 September 2021, two views | The cabinet ends carry layers of labels and chalk. Recessed bundles, protruding boards and boxes break up the aisle. | Vary depth and edge profiles in one bay. Make the label paper lift slightly at a handled corner and let the wood show a narrow polished edge. |
| 2019, 2022 and 2024 groups | Ordered binders, horizontal stacks of bright bindings, storage aisles, desks and sorting areas suggest several distinct ways to find material. | Keep these groups separate for future room studies. Do not copy the vivid blue bindings, office equipment or shelf arrangement into Togo based on resemblance. |

### Build one convincing bay

**Checked** — The front cabinet has two stacks per shelf and tightly grouped spine labels. There is already
seeded variation in thickness, placement and rotation in [salle.py](../tools/workshop/salle.py#L89).
In 0.1.1 the upper sheets on the chair curved, but several edges looked like a single thick board.

- **Volumes.** Preserve shelf order and real labels. Test offsets in the page block relative to the boards,
  a slight bow in a heavily loaded binding and different highlights on cloth, paper and wood.
  Check the 1970 gap card and every blue slip after changing [volume](../tools/workshop/objets.py#L325).
- **Chair and carton · first pass complete.** The [three layers](../tools/workshop/objets.py#L213) join at
  the fold. The [chair stack](../tools/workshop/salle.py#L267) follows the seat, with thinner lower issues
  and more flexible upper ones. Longer slips expose a previously hidden issue. All seven chair issues and
  eight in the carton opened by mouse at 1280 × 800 and simulated touch at 390 × 844. Two rear slips still
  sit close together. Check how readily a new reader can distinguish them on a physical phone.
- **Folders and boxes.** Keep the real covers in the “Doubles” box. Try a shallow crease at a flap hinge and
  subtle variation in folder height, preserving the visibility of the tabs. Review a close-up and the entry view
  before repeating the technique elsewhere. Keep a clear aisle and space to arrange eight documents.

Model changes come before final lighting. Record new assumptions in both `mots.fr.js` and `mots.en.js`.
Keep the existing distinction between confirmed details and imagined furniture. No generated textures, invented
print, decorative damage, additional music or blue props. Use the existing scripts and real mastheads.

### Relight the places where a choice is made

**Checked** — The current day view gives the grille a crisp shadow and the open carton a much brighter top than
the surrounding wood. Its pale paper bands lose distinction against the sun. In the evening the lamp gives
the aisle a destination, while slips on the lower cabinet are hard to separate from the recess at entrance
distance. These are visual judgements from paired captures, not measured display contrast failures.

| View | First experiment | Keep if |
|---|---|---|
| Day, entrance and `vrac-carton` | Compare the current bake with slightly softer direct sun and more diffuse window light. Test a lower exposure at the carton stop separately. | The paper bands and tab edges separate in sun and shadow. The grille still reads across the floor. |
| Evening, entrance and `titre-togo-presse` | Isolate the entrance tube from the table lamp. Try a little more reflected light on front edges, then check the shelf stop’s existing exposure. | Labels separate from the bindings, the recess stays dark and the eye still travels to the table. |
| At the table, both lights | Check pale newsprint, the curved inner column of a bound clipping, a face on a cover and a split comparison. | Ink, photographs and blue brackets stay distinct. Hatching reads as missing material at every zoom. The reader keeps their line through resizing. |

Use [the bake sources](../tools/workshop/cuire.py#L26), [per-stop exposures](../asset/rooms/togo/definition.js#L125)
and [reading adaptation](../asset/js/scene.js#L17) separately. Keep the direct sun in the bake and runtime
consistent. Preserve the matching light calculations in [salle.js](../asset/js/salle.js#L272) and
[matieres.js](../asset/js/matieres.js#L58). Use the [workshop](../tools/workshop/README.md) trial bake first,
then isolate evening sources with `--par-source`. Recompute both lights after moving geometry. Refresh the
byte weights and phone and wide previews before release.

### Set a budget for the detail

**0.1.1 baseline** — In a cold local Chromium visit to the built French fixtures, the 3D entrance loaded 55 resources
totalling **7,293,613 bytes** against **872,142 bytes** for 18 in list mode. These are summed Resource Timing
`encodedBodySize` values before opening a record, excluding the HTML, on the fixture server without HTTP
compression. They do not predict production speed. The progress bar counts a smaller set of room files,
**5,630,244 bytes by day** and **5,618,890 in the evening**.

**After the paper pass** — The same visit loaded **7,360,662 bytes** for the entrance and **876,785 bytes**
for the list, with unchanged request counts. The room weights rose to 5,692,650 by day and 5,681,151 at night.
Daylight data (1,492,223 bytes) and geometry (1,309,080 bytes) together account for about 38% of the full
entrance. Both are [packed numerical data](../asset/js/salle.js#L15). Lossy image optimisation would corrupt them.
Prioritise silhouettes near the camera and reuse materials elsewhere.

- Provisional budgets for the same fixture are **7.5 MB for entry** and **0.9 MB for the list**, decimal.
  Investigate any increase. Keep the list free of three.js and fetch full scans only when needed.
- Before adding geometry, measure time to first useful frame, walking frame times and memory after opening
  eight documents on a physical mid-range phone and a laptop. Repeat with the same device, browser, light
  and route. Investigate a median slowdown over 10% across five runs. The current engine already scales
  resolution during motion and sharpens when still.
- Add a repeatable capture tool alongside [previews.mjs](../tools/previews.mjs). Include UI overlays in the
  review images. The [drawing tests](../tests/browser/room.spec.mjs#L304) catch blank frames by file size.
  They cannot tell whether a label is obscured or the lamp has washed out a page. Keep human review for these.

## 4 · Turn one issue into a teaching table

**Start with a question.** How did one edition of *Togo-Presse* cover the same day across languages?
On 28 September 2015 the room has seven clippings, four in French and one each in English, Ewé and Kabyè.
The last two share page 20. Compare the headlines and page placement, then look at pages 3, 11 and 16.
Do not assume the articles are translations.

Append this fragment to the room URL, or after `?list=1` for the list. It works with the released module.

```text
#table=iwac-article-0012367,iwac-article-0012394,iwac-article-0008568,iwac-article-0008567,iwac-article-0008569,iwac-article-0008573,iwac-article-0008574&garde=iwac-article-0012367&face=iwac-article-0012394
```

**Checked** — Both language fixtures opened this as seven shared documents, with `0012367` kept in view and
`0012394` first among the other six. A second ordering revealed a difference. When the requested partner was
last in the URL, the list showed `0008567` first, although `face` still named `0012394`.
[The list](../asset/js/fiches.js#L244) preserves the order of the other documents.
[The drawing](../asset/js/app.js#L265) explicitly opens the named partner. The [existing test](../tests/browser/room.spec.mjs#L164)
checks the copied address and count without checking which partner appears first.

**Next change** — On first opening a shared comparison in the list, bring the named partner into view and
announce it. Keep the table order for copying, sorting and printing. Test a partner in last place, an invalid
partner, ending the comparison, and Back. Leave the reader’s own table untouched. **Risk** is medium because
the same link can be opened in either mode and should start the comparison just once.

### Features to test after the pilot

| Reader need | Smallest useful addition | Effort and acceptance |
|---|---|---|
| A teacher wants to start at a chosen pair | Add an optional starting table to the [Omeka block](../src/Site/BlockLayout/ReadingRoom.php#L90). Store validated IDs for the selected room. Use [RoomPage](../src/Room/RoomPage.php#L34) for the page and the existing shared-table format for the fragment. | 2–4 days. Both block links, the embedded view and the phone handoff agree. Blank or stale selections open the normal entrance. Test both themes and IWAC-SEO. |
| A reader wants to know why a page looks incomplete | Offer a short “What am I looking at?” disclosure next to the clipping, derived from the [existing explanation](../asset/js/fiches.js#L113). Distinguish the scanned clipping, inferred placement and hatched gaps. | 1 day. Works in both languages and the list. No repeated wall of text, and AI labels stay attached to their summaries. |
| A reader wants to check a curved column or follow a continuation | Offer a direct route from close-up to the existing flat scans in the list and back to the same line. Start with `iwac-article-0008747`. Of 329 clippings, 76 have more than one scanned piece. | 2–3 days. Preserve position, companion and table across the switch. Show every piece in order. Never substitute unverified OCR. |
| A researcher wants to cite the table | Add a structured download under the existing copy/share disclosure, using record identifiers, dates, titles, pages where known and resolved record links. | 1–2 days. Verify accents, missing authors, order and links with and without IWAC-SEO. Keep scans and generated summaries out of the export. |

## 5 · Decide whether a second room earns its place

Choose one confirmed location and one practice that changes how readers encounter documents. A promising
study is the difference between selecting a dated folder from upright binders and lifting a paper from a pile.
Confirm the location, holdings, rights and filing practice first. Prototype one bay with a small set of real
records, a matching list and one complete journey from object to record and back.

The [room guide](ROOMS.md#what-the-engine-still-assumes) already flags quarterly bindings, the wall light map,
aisle wear and table sampling heights. Move only the assumptions the pilot actually breaks into the room
definition and the corresponding workshop inputs. Keep room names out of the engine. Require tests for both
rooms, links between them, independent saved tables and an unchanged Togo comparison before expanding the bay.

## Release checklist

- Run `npm run verify`. After changing room assets, run `node tools/weights.mjs togo` and regenerate
  previews before verification. Review every stop in both lights. Recheck the entrance, table and comparison
  at 1280 × 800, 800 × 600 and 390 × 844 plus a real phone in landscape.
- Keep the list, print and no-WebGL route usable with keyboard and a screen reader. Check French and English,
  reduced motion, a failed image, an eight-document table, and a shared link opened over a saved table.
- For Omeka changes, regenerate fixtures and translations as applicable. Run PHP tests, coding checks,
  PHPStan, the disposable Omeka rendering test and both theme checks. Record visitor-visible changes in the changelog.

## Evidence and limits

**Checks run** — Local ESLint, theme token guard, 31 JavaScript tests, build, 19 PHP tests (105 assertions)
and PHP coding checks passed. The first browser run passed 58 of 59. WebKit timed out reading the canvas
width in the image-worker test. It passed three isolated retries. All 59 passed in a full single-worker rerun.
The [release commit’s CI](https://github.com/fmadore/IwacReadingRooms/actions/runs/52726347067) passed all ten
jobs, including Omeka S 4.2.1 and 4.3.0, PHP 8.4 and 8.5, PHPStan and IWAC-theme. No open issues were listed.

**Standards read** — Repository instructions, README, change log, room and workshop guides, Omeka S module
patterns, IWAC data conventions, static site and Python pipeline review checklists.

**Not covered** — No live deployment, production IIIF availability, new light bake, physical device performance
or assistive technology session was tested. Real Omeka installation and theme checks are reported from CI.
The visual review used local Chromium fixtures, touch emulation and cached workshop copies for document
close-ups. The browser suite substitutes images and runs WebGL drawing tests in Chromium only.
