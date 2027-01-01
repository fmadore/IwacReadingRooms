// Les mots de la grande salle, en anglais. Mêmes clés que mots.fr.js : tests/js/words.test.mjs le vérifie.

export default {
  lieu: 'One large room for five countries',
  seuil: 'This room exists in no city. It brings together documents from Benin, Burkina Faso, Côte d’Ivoire, Niger and Nigeria, and two ways of finding them: in very good order, or in none.',
  entree: 'Blue slips mark documents in the collection.',
  deLaPresse: 'yet to be sorted',
  pays: { 'Benin': 'Benin', 'Côte d\'Ivoire': 'Côte d’Ivoire' },

  tas: {
    tous: { ordre: 'from top to bottom', sens: ['above', 'below'], pas: ['above', 'below'] },
    'vrac-chariot': { nom: 'An issue at the bottom of the trolley', court: 'Under the trolley', ou: 'on the lower shelf of the trolley, between the door and the table' },
    'vrac-meuble': {
      nom: 'The piles on the periodicals cabinet', court: 'On the cabinet', ou: 'on the periodicals cabinet', ordre: 'pile by pile, from the back of the room to the entrance', sens: ['before', 'after'], pas: ['before', 'after'],
      dit: 'Articles from Plume Libre, Alif and L’Appel, each with its own record. The collection also has complete issues of these newspapers: they are in the cabinet, below their piles. In each pile, the most recent is on top.',
    },
    'vrac-comptoir': { nom: 'The counter', court: 'The counter', ou: 'on the counter, at the end of the main aisle' },
    'vrac-sol': { nom: 'An issue on the floor', court: 'On the floor', ou: 'on the floor, to the right of the counter' },
    'vrac-carton': {
      nom: 'The Fraternité box', court: 'The box', ou: 'in the Fraternité box', ordre: 'from front to back', sens: ['in front', 'behind'], pas: ['in front', 'behind'],
      dit: 'Fraternité is a newspaper from Benin. Someone has started to bring its issues together; eight others are still waiting in the pigeonholes, against the back wall.',
    },
    'vrac-liasses': { nom: 'The bundles against the wall', court: 'The bundles', ou: 'on the tied bundles, against the left-hand wall' },
    'vrac-casiers-gauche': { nom: 'The left-hand pigeonholes', court: 'Left-hand pigeonholes', ou: 'in the left-hand pigeonholes, on the back wall', ordre: 'one pigeonhole at a time, from bottom right to top left', sens: ['before', 'after'], pas: ['before', 'after'] },
    'vrac-casiers-milieu': { nom: 'The middle pigeonholes', court: 'Middle pigeonholes', ou: 'in the middle pigeonholes, on the back wall', ordre: 'one pigeonhole at a time, from bottom right to top left', sens: ['before', 'after'], pas: ['before', 'after'] },
    'vrac-casiers-droite': { nom: 'The right-hand pigeonholes', court: 'Right-hand pigeonholes', ou: 'in the right-hand pigeonholes, on the back wall', ordre: 'one pigeonhole at a time, from bottom right to top left', sens: ['before', 'after'], pas: ['before', 'after'] },
    'vrac-chaise': { nom: 'The pile on the chair', court: 'The chair', ou: 'on the chair, at the back on the right' },
    'vrac-copieur': { nom: 'An issue on the photocopier', court: 'The photocopier', ou: 'on the photocopier, at the back on the right' },
    'vrac-porte': { nom: 'An issue at the foot of the glass door', court: 'The glass door', ou: 'at the foot of the glass door' },
  },

  periodiques: {
    'islam-info': { note: 'Its 695 issues do not all fit in the cabinet: the most recent are piled on top.' },
    'an-nasr-vendredi': { note: 'Two periodicals share this name. This one comes out on Fridays; the other, which comes out every three months, is right beside it.' },
    'an-nasr-trimestriel': { note: 'Two periodicals share this name. This one comes out every three months; the other, which comes out on Fridays, is right beside it.' },
    'islam-hebdo': { note: 'This newspaper is published as a PDF, and the site does not show its cover. A hatched sheet, under its real masthead, stands in for it.' },
    'al-maoulid-magazine': { note: 'The Arabic edition is right beside it.' },
    'al-maoulid-magazine-arabe': { note: 'The French edition is right beside it.' },
  },

  coins: {
    ecran: {
      nom: 'The screen: the online press', mention: '38 titles, no paper',
      html: '<p>The collection also has articles published online. The room does not print them: they have no place on a shelf. Here they are, title by title.</p>',
      note: 'Some of these titles are on the shelves too, such as Sidwaya, Le Patriote and La Nation. These figures count only the articles read online.',
      cartel: ['The screen: the online press', '8,416 articles from 38 titles, no paper. Le Sahel, from Niger, is here on screen only.', ''], ouvrir: 'See the 38 titles',
      dessin: 'A small desk under the windows, facing the door, with a lit screen, a keyboard, a mouse and a chair. On the left, a box full of DVDs in their coloured sleeves.',
    },
    dvd: {
      nom: 'Sermons on DVD: Nigeria', mention: 'recordings, mostly in Hausa and Arabic',
      html: '<p>Sermons and lessons by Sheikh Muhammad Auwal Albani Zaria, almost all on DVD. This is all the room has from Nigeria.</p><p>Each disc is in its sleeve, as it was photographed for the collection.</p>',
      note: 'These recordings come from Abdoulaye Sounaye. Each title leads to its record.',
      cartel: ['Sermons on DVD: Nigeria', '45 recordings of Sheikh Muhammad Auwal Albani Zaria, mostly in Hausa and Arabic.', ''], ouvrir: 'See the 45 discs',
      dessin: 'On the desk, to the left of the screen, a cut-down cardboard box marked “Nigeria · DVD”. It is full of purple, pink, blue, green and yellow plastic sleeves; in each, a white disc with a printed title. Six more are spread out beside it. In front, a disc is half out of its sleeve.',
    },
    chariot: {
      depart: 'Explore the Tabaski trolley', comparer: 'Compare the six newspapers', ouvrir: 'See the titles',
      nom: 'The trolley', mention: 'six volumes from early 1999',
      html: `<p>Six volumes from January to March 1999, taken from four stacks. A card sleeve keeps each one’s place, and the register open on the table lists them.</p>
      <p>Someone was following a feast. Tabaski, in 1999, was not kept on the same day everywhere: Saturday 27 March in Côte d’Ivoire, Sunday 28 in Burkina Faso, one and the other in Cotonou. On Monday 29, five of these newspapers reported it; the sixth had announced it on the Friday.</p>
      <p>At the very bottom, an issue from 2011 has gone astray. It has nothing to do with it.</p>`,
      titreProches: 'The same feast, in six newspapers',
      proches: [
        { cle: 'iwac-article-0008367', quand: '26 March, Fraternité Matin (Côte d’Ivoire): “demain”, tomorrow', titre: 'Tabaski : l’acte d’Abraham célébré demain' },
        { cle: 'iwac-article-0006997', quand: '29 March, Notre Voie (Côte d’Ivoire): “samedi”, Saturday', titre: 'Aïd-el-kébir : la fête du mouton célébrée samedi' },
        { cle: 'iwac-article-0003878', quand: '29 March, Sidwaya (Burkina Faso): “hier dimanche”, yesterday, Sunday', titre: 'L’Aïd El Kébir célébrée à Ouagadougou : paix, foi et bonheur pour le peuple' },
        { cle: 'iwac-article-0002583', quand: '29 March, L’Observateur Paalga (Burkina Faso): “hier, 28 mars”, yesterday, 28 March', titre: 'Aïd El Kébir : on a prié pour la paix' },
        { cle: 'iwac-article-0004834', quand: '29 March, Le Pays (Burkina Faso): “le dimanche 28 mars”, Sunday 28 March', titre: 'Tabaski : sous le signe de la paix' },
        { cle: 'iwac-article-0003303', quand: '29 March, La Nation (Benin): “samedi et hier dimanche”, Saturday and yesterday, Sunday', titre: 'La communauté musulmane a célébré samedi dernier dans l’allégresse la fête de la Tabaski' },
      ],
      cartel: ['The trolley', 'Six newspapers, three countries.', 'Was Tabaski on Saturday 27 or Sunday 28 March 1999?'],
      dessin: 'A metal trolley between the door and the reading table. Six cloth-bound volumes lie on it, their titles towards the door, with blue slips between their pages. On the lower shelf, a folded newspaper.',
    },
    porte: {
      nom: 'The back door', mention: 'to the other rooms',
      html: '<p>This door leads to the other reading rooms. Each has its own documents, and its own way of keeping them.</p>',
      vers: { togo: { dit: 'The feast on the trolley, in the Togo room', invite: 'It leads to the other reading rooms. In Togo, in 2011, the same feast is reported on one day in four languages.', cle: 'iwac-article-0012368', quand: '8 November 2011, Togo-Presse: on one day, in Ewe, Kabiye, French and English', titre: 'Tabaski alo l’Aïd El-Kebir ɖuɖu: Gbedodoɖa gã va eme le Lome le dukplɔla Faure Essozimna Gnassingbé ƒe anyinɔnɔme', l: 'Ewé' } },
      cartel: ['The back door', 'It leads to the other reading rooms.', ''], ouvrir: 'See the other rooms',
      dessin: 'A wooden door with small frosted panes, in the pale green wall. A card on it reads “Autres salles”, other rooms. On the right, a red chair stacked with newspapers.',
    },
    vitrine: {
      nom: 'The display rack', mention: 'one issue per country',
      html: '<p>At the end of the cabinet, facing the door: four front pages of Islamic periodicals, from four countries. Three are first about everyday life: the roads, a flood, the start of the university year. The fourth remembers a sheikh.</p>',
      titreProches: 'The four front pages',
      proches: [
        { cle: 'iwac-issue-0001094', quand: '11 December 2013, Islam Info (Côte d’Ivoire)', titre: 'Accidents, rackets, corruption : Cheick Boikary Fofana interpelle l’État et les transporteurs' },
        { cle: 'iwac-issue-0000023', quand: 'September 2009, La Preuve (Burkina Faso)', titre: 'Inondations à Ouagadougou : une douloureuse épreuve en plein Ramadan' },
        { cle: 'iwac-issue-0000508', quand: 'October 2012, ASSALAM (Benin)', titre: 'Université d’Abomey-Calavi : rentrée universitaire sans issue de secours !' },
        { cle: 'iwac-issue-0000197', quand: '8 March 2009, Al Maoulid Magazine (Niger)', titre: 'Cinq ans déjà !' },
      ],
      note: 'These four front pages were chosen for the room. All the other issues are in the cabinet, title by title.',
      cartel: ['The display rack', 'Four front pages, from four countries: the roads, a flood, the start of term, a remembrance.', 'Take one.'],
      dessin: 'At the end of the periodicals cabinet, facing the door, a wooden display rack. Four issues stand on its two levels, their covers towards whoever comes in.',
    },
    etabli: {
      nom: 'The binding bench', mention: 'where newspapers become volumes',
      html: '<p>A press, thread, cloth and a pot of glue. On the bench, a volume has been sewn and is waiting for its cover.</p><p>To bind is to keep together what came out together. At the end of the Burkina Faso row, against the wall, bundles are waiting their turn; at the back of the room, no one has sorted them yet.</p>',
      note: 'The newspapers on the bench are not in the collection.',
      cartel: ['The binding bench', 'A sewn volume, a press, some cloth. Nothing here is in the collection.', ''],
      dessin: 'A wooden bench under the windows. A cast-iron press, a pot of glue, rolls of coloured cloth, and a thick block of newspapers already sewn together.',
    },
  },

  dessin: 'The room, from the entrance. On the left, three long rows of steel shelving, loaded with cloth-bound volumes lying one on top of another: Côte d’Ivoire, Burkina Faso, Benin. Blue slips stick out from between their pages. In the middle, a low cabinet turned towards the table, where the covers of twenty-three Islamic periodicals stand in line; at its end, facing the door, a display rack shows four more. In front, a trolley loaded with six volumes. On the right, under high windows, a binding bench, a reading table and a screen. At the back, in front of a pale green wall, order stops: a counter buried in newspapers, crammed pigeonholes, tied bundles stacked to the ceiling, boxes.',

  vrai: [
    'Titles, dates, languages, bylines, keywords and summaries: they are those of the collection’s records.',
    'On the documents, everything that can be read. What is printed is the scanned clipping or cover; what is handwritten comes from the record.',
    'The mastheads and covers: they are those the collection shows. A cover keeps its proportions and is never stretched.',
    'The discs and their sleeves: these are their photographs. Only one is not online; in its place, a white sleeve and a hatched disc.',
    'Who has kept each document. The panel says so, when the record knows.',
    'The two orders. The person who built the collection worked in rooms that were very well organised, and in others that were not.',
    'What photographs taken in several rooms of the region show: steel shelving on rails, cloth-bound volumes lying flat with their titles in marker pen on the spine, pigeonholes crammed with folded newspapers, bundles tied and stacked to the ceiling, boxes topped with kraft paper, the counter, the photocopier, the globe lamps on the wall and the high windows.',
  ],
  suppose: [
    'The room itself. It is no place’s portrait, and brings into one room what photographs of several cities show.',
    'What is on paper. A clipping is in a volume or a pile when its record gives no online address. But for 1,761 clippings published since 2001, the record does not give the image either, or say who keeps the newspaper: some may have been read online.',
    'What is only on the screen. FasoZine, APA News and Agence Bénin Presse are there in full, even when the record gives no address: two agencies, and a magazine whose texts seem to come from its online edition.',
    'Which titles are bound and which are not. Those with many clippings in the collection are bound: daily papers by quarter, weeklies by year. One photograph shows Fraternité Matin bound by the fortnight; the room would not be large enough.',
    'The volumes without a slip: between a title’s first and last clipping, the room also draws the quarters for which the collection has nothing.',
    'The colour of the cloth, the marker-pen lettering and where each title stands. In the photographs some of the cloth is blue; here, blue is kept for the collection.',
    'Where clippings sit on their page, and the size of the newspapers: the records in this room do not give the page.',
    'The masthead pasted on the volumes. For a long-lived newspaper it is used only from 2000: before that, it may have been different.',
    'Where each unbound issue is waiting, the order of the piles, and the four issues that have strayed from them.',
    'The periodicals cabinet and the order of its piles: by year, the most recent on top. Every title has the same width there, whether it has one issue or 695. The proportions of the covers are true; their size is not.',
    'The display rack. The four front pages are real; it is the room that chose them and set them side by side.',
    'The details of the disorder: an overflowing pigeonhole, leaning ledgers, a pile that someone has started to sort, a box where one title comes together, a newspaper left over the back of a chair. These gestures are plausible, but invented. So are the slips tucked into the bundles: they name titles that the collection does not have.',
    'The trolley and the register on the table. No one left those six volumes there; the clippings from 29 March 1999 do exist.',
    'The binding bench, the screen, the table and its lamp; the box of DVDs, and the order in which one finds them.',
  ],
  reserve: 'The room has 1,138 bound volumes, 209 of them without any clipping in the collection. Nothing says that all of them exist.',
  manque: [
    'Togo, which has its own room.',
    'The image of 3,210 clippings out of 6,686, and the cover of 173 issues out of 1,417: they are not public. A card, or a sheet with their name on it, carries what the record says.',
    'The inside pages of the complete issues. The record shows them, when they are public.',
    'The collection’s other documents, photographs, online videos and bibliographic references.',
  ],
  etat: 'as of 29 December 2026',
};
