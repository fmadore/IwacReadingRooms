// Les mots de la salle du Togo, en anglais. Mêmes clés que mots.fr.js : tests/js/words.test.mjs le vérifie.

export default {
  lieu: 'A reading room in Togo',
  rayons: { relie: 'Bound: the state press', vrac: 'Loose: the private press', entier: 'Complete: Islamic periodicals', absent: 'Not in the collection' },
  deLaPresse: 'from the private press',
  origineAilleurs: 'from a library in Berlin',

  tas: {
    'vrac-carton': { nom: 'The box at the foot of the cabinet', court: 'The box', ou: 'in the box at the foot of the cabinet', ordre: 'from front to back', sens: ['in front', 'behind'], pas: ['in front', 'behind'] },
    'vrac-sol': { nom: 'The pile that fell on the floor', court: 'The pile on the floor', ou: 'on the floor, in the fallen pile', ordre: 'from top to bottom', sens: ['above', 'below'], pas: ['above', 'below'] },
    'vrac-chaise': { nom: 'The pile on the chair', court: 'The chair', ou: 'on the chair', ordre: 'from top to bottom', sens: ['above', 'below'], pas: ['above', 'below'] },
    'vrac-tri': { nom: 'An issue on the sorting table', court: 'The sorting table', ou: 'on the sorting table, near the door' },
    'vrac-travee': { nom: 'An issue at the end of a bay', court: 'The end of the bay', ou: 'at the end of the second bay, on some bundles' },
    'vrac-acier': { nom: 'An issue behind the steel shelving', court: 'Behind the shelving', ou: 'behind the steel shelving, on some bundles' },
  },

  periodiques: {
    carton: {
      lieu: 'The ‘Doubles’ box', ou: 'in the box marked ‘Doubles’', mention: 'a box marked ‘Doubles’ (duplicates), 2013', genre: 'of an Islamic periodical', du: 'of Le Rendez-Vous',
      intro: (n, debut, fin) => `${n} complete issues of an Islamic periodical, from ${debut} to ${fin}.`,
      note: 'Issues 185, 198 and 199 are not in the collection. Nor does it have any clipping from the Togolese press for 2013: these fifteen issues are the only Togolese periodicals it holds from that year.',
      cartel: ['Le Rendez-Vous, 2013', (n) => `${n} complete issues of an Islamic periodical, in a box marked ‘Doubles’ (duplicates).`, 'Take a folder, or a newspaper that is already out.'],
      dessin: 'An open box, seen from close up. Ten numbered folders with blue tabs, each showing the top of its front page. Five newspapers are out of their folders: three unfolded at the back of the box, two on the bundle beside it, each with a blue slip.',
    },
    presentoir: {
      lieu: 'The display stand', ou: 'on the display stand, near the ‘Doubles’ box', mention: 'a display stand, 2015 to 2018', genre: 'of an Islamic magazine', du: 'of Le Pacific',
      intro: (n) => `${n} complete issues of an Islamic magazine, from April 2015 to September 2018.`,
      note: 'Issues 3 to 5 and 8 to 10 are not in the collection, and the one from August 2018 carries no number. These magazines come from a personal collection, not from the library where the newspapers in this room were found; the display stand is imagined.',
      cartel: ['Le Pacific, 2015 to 2018', (n) => `${n} complete issues of an Islamic magazine, from a personal collection. The display stand is imagined.`, 'Take one.'],
      dessin: 'A wooden display stand with three ledges. Six magazines lean on it, covers facing you, each with a blue slip.',
    },
  },

  coins: {
    etagere: {
      nom: 'The shelf with paper slips', mention: 'newspapers from 1992 to 2001',
      html: `<p>These newspapers are not bound. Someone has tucked coloured slips into the piles, each with a title and a year: a way of finding things without a catalogue.</p>
      <p>In this room, the collection does the same with its blue slips. It has no clipping from the titles on this shelf.</p>`,
      titreFiches: 'What the slips say',
      fiches: [['Carrefour', '1992 to 1995, 1996, 1997, 1998, 2001'], ['Combat du Peuple', '2001'], ['L’Aurore', '2000'], ['Motion', '1994'], ['N. Echo', '1997, 1999, 2000, 2001'], ['Regard', '2000, 2001'], ['Reporter', '2001']],
      note: 'Titles and years read from photographs, as they are written. More slips are waiting on the sorting table, near the door.',
      titreProches: 'Close by',
      proches: [{ cle: 'vrac-acier', quand: 'Behind this shelf', titre: 'An issue of Atopani Express' }, { cle: 'vrac-tri', quand: 'On the sorting table', titre: 'An issue of Le Démocrate' }],
      cartel: ['The shelf with paper slips', 'Piles of newspapers, sorted with yellow, pink and white slips. None is blue: the collection has taken nothing from them.', ''],
      dessin: 'A steel shelf loaded with piles of newspapers. Yellow, pink and white slips hang from them, with handwritten titles and years.',
    },
  },

  papiers: {
    lacune: { bulle: ({ de, a }) => [`A card: Berlin, ${de}–${a}`, 'where the volumes break off'], dessin: 'On the top shelf, a card hangs between two volumes: Berlin, 1971–99.' },
    dates: {
      bulle: () => ['A note', 'three handwritten dates'], dessin: 'Beside it, a note bears three dates.',
      titre: 'A note beside it', html: (dates) => `Three handwritten dates, without a word: ${dates}. Nothing says who wrote them down, or why.`,
    },
  },

  notes: {
    'togo-presse': {
      titre: 'Why the marks shift from one year to the next',
      html: `<p>Four in ten of the clippings in this room date from the month of Ramadan, the end of the fast or the days around Tabaski (Eid al-Adha). These feasts follow the lunar calendar: they come about eleven days earlier each year.</p>
        <p>Around Tabaski, the clippings fall in December in 2008, in November in 2011, and in September in 2015 and 2016.</p>`,
    },
  },

  sansResume: { 'iwac-article-0012391': 'No summary here: the one in the record describes another article. It has yet to be corrected in the collection.' },

  dessin: 'The room. On the left, wooden cabinets loaded with bound volumes and string-tied bundles. At the foot of the first, a box of newspapers; further on, a pile on a chair and another that has fallen on the floor. On the right, an open box full of folders with blue tabs, with newspaper front pages sticking out; behind it, a wooden display stand with six magazines; further on, a steel shelf where coloured slips stick out of the piles. At the back, a reading table under a louvred window. Behind you, the door and a sorting table.',

  vrai: [
    'The titles, dates, page numbers, languages, bylines, subjects and summaries: they are those of the collection’s records.',
    'On the newspapers, everything that can be read. What is printed is the clipping; the date and page number at the top of the Togo-Presse pages, and whatever is handwritten, come from the record.',
    'The page on which each clipping is found. When Togo-Presse has several on the same day, you see them together.',
    'The clippings, the front pages of Le Rendez-Vous and the covers of Le Pacific: they are the collection’s own images, straightened and cleaned. On the front pages of Le Rendez-Vous, the wording of the stamp that says where they are kept has been blurred; the record shows the original.',
    'The Togo-Presse logo, which is the one the collection displays.',
    'The way things are kept: the state press bound, the private press loose. That is how the person who put the collection together found them.',
    'What photographs taken on site show: the row of cabinets, the labels stuck on them, the string-tied bundles, the bound volumes, the boxes, one of them marked ‘Doubles’, the louvred windows, their grilles, the curtain and the courtyard, the binding press, the tower of volumes and the shelf with paper slips. The titles and years on the labels and slips were read from them, except for Togo-Presse: its label gives the years present in the collection.',
  ],
  suppose: [
    'The curve of the spines and the offset of the sections inside each bound volume.',
    'The room itself, which is not a portrait of any one place and brings together in a single space what several photographs show.',
    'Where the clippings sit on their page, and the size of the newspapers. The size of the Togo-Presse clippings is worked out from their columns: the newspaper has six per page. The hatching stands for what the collection does not have.',
    'The private press folded at the page of the clipping, and the paper bands bearing the name and the date.',
    'The thickness of the newspapers in the box and on the chair, and the way the sheets hang over the edge of the pile.',
    'The Togo-Presse logo on every volume from 2000 onwards. On those from 1970 the name is typeset: the logo may have been different then.',
    'Togo-Presse bound by quarter, the place and colour of the volumes, and the three newspapers from April 2017 waiting to be bound.',
    'The places where the private press is waiting, the order of the piles and the three issues lost far from them.',
    'The folders with blue tabs for Le Rendez-Vous and the five issues taken out of them; the display stand for Le Pacific and the old magazines lying on top.',
    'The position of the labels and chalk marks, and the colour of the slips. In the photographs, some are blue; here, blue is kept for the collection.',
    'The state of the walls, the entrance, the door, the filing drawers and their letters, the sorting table and the note on it, the reading table and its lamp.',
    'The photocopies on your table when you set aside a Togo-Presse clipping: the volume itself goes back to its place.',
    'The ‘Berlin’ card between the volumes from 1970 and 2000. The clippings from those years, however, really are in the collection.',
  ],
  reserve: 'A quarter of Togo-Presse without any clipping is not drawn. It may well exist.',
  manque: [
    'For Togo, the collection holds 1,613 clippings and 84 issues of Islamic periodicals. This room shows only the part gathered in one library, in Togo, and the six issues of Le Pacific, which come from a personal collection.',
    'The other clippings come from the Berlin State Library (981), the Wayback Machine (299) and the Library of Congress (4). The 63 other issues come from a personal collection. Each document’s record says where it comes from.',
  ],
  etat: 'as of 22 December 2026',
};
