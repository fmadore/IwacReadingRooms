// Les mots de la page, en anglais. Mêmes clés que fr.js : tests/js/words.test.mjs le vérifie.

import { TRIMESTRES_EN, MOIS_EN, JOURS_EN } from './calendrier.en.js';

const nombre = (n) => n.toLocaleString('en-GB');
const n = (x, one, many = `${one}s`) => `${nombre(x)} ${x === 1 ? one : many}`;
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const IN_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const liste = new Intl.ListFormat('en-GB', { type: 'conjunction' });
const LANGUES = { Français: 'French', Anglais: 'English', Ewé: 'Ewe', Kabyè: 'Kabiye' };
const FACE = { coupure: 'clipping', page: 'page', une: 'front page', couverture: 'cover' };
const ENTIER = { coupure: 'both pages', page: 'the whole page', une: 'the whole front page', couverture: 'the whole cover' };

const dateCourte = (d) => (d.fin ? `${MOIS_EN[d.m - 1]}${d.fin.a === d.a ? '' : ` ${d.a}`} to ${MOIS_EN[d.fin.m - 1]}` : d.complete ? `${d.j} ${MOIS_EN[d.m - 1]}` : d.m ? MOIS_EN[d.m - 1] : 'month unknown');
const dateLongue = (d) => `${dateCourte(d)} ${(d.fin || d).a}`;
const jourSemaine = (d) => (d.complete ? JOURS_EN[new Date(d.t).getUTCDay()] : '');
const periode = (v) => `${TRIMESTRES_EN[v.trim - 1]} ${v.an}`;
const numeroDit = (x) => (x.n ? `no. ${x.n}` : dateLongue(x.date));

export default {
  nombre, majuscule, liste: (l) => liste.format(l),
  /** Un nombre ne se sépare pas de ce qu'il compte. */
  espacer: (t) => t.replace(/(\d|no\.|p\.) (?=[\p{L}\d])/gu, '$1\u00a0'),

  dateCourte, dateLongue, jourSemaine, periode, nomVolume: (v) => `${v.titre.nom}, ${periode(v)}`, numeroDit, nomNumero: (x) => `${x.titre.nom}, ${numeroDit(x)}`,
  dateEntiere: (d) => (d.complete ? `${jourSemaine(d)} ${dateLongue(d)}` : `${majuscule(dateLongue(d))}, day not given`),
  jourDuVolume: (d) => (d.complete ? `${jourSemaine(d)} ${dateCourte(d)}` : `${dateCourte(d)}, day not given`),
  trimestres: ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'],
  mois: MOIS_EN,
  langue: (l) => LANGUES[l] || l,
  enLangue: (l) => `in ${LANGUES[l] || l}`,

  coupures: (x) => n(x, 'clipping'), numeros: (x) => n(x, 'issue'), complets: (x) => n(x, 'complete issue'), volumes: (x) => n(x, 'volume'), relies: (x) => n(x, 'bound volume'), articles: (x) => n(x, 'article'), pages: (x) => n(x, 'page'),
  aucuneCoupure: 'no clipping',
  etendue: (volumes, de, a) => `${n(volumes, 'volume')}, ${de} to ${a}`,
  deA: (de, a) => `${de} to ${a}`, annees: (de, a) => `${de}–${a}`,

  nomPage: 'In the Stacks',
  boutons: { liste: 'List', fiche: 'Details', fermer: 'Close', sans3d: 'Without 3D', avec3d: 'With 3D', jour: 'See it by day', soir: 'See it at night', son: 'Sound', reposer: 'Put back', lire: 'Read the details', notice: 'Open the record', numero: 'Read the issue', sommaire: 'Contents', effacer: 'Clear the list', agrandir: 'Enlarge',
    decote: 'Set aside', retirer: 'Take off the table', laisser: 'Leave on the table', versTable: 'Back to the table', quitter: 'Leave the table', touteLaTable: 'The whole table', garder: 'Keep in view', garderCelui: ['Keep this one', 'Keep'], finir: 'End the comparison', voirAutres: (x) => (x > 1 ? [`See the other ${x}`, `The other ${x}`] : ['See all of it', 'All of it']), prendre: 'Pick it up', dansVolume: 'See it in the volume', voirListe: 'See the list', parDate: 'Sort by date', parTrouvaille: 'In the order found', parLien: 'In the link’s order', emporter: 'Copy or share', copier: 'Copy the list', copierLien: 'Copy the link', vider: 'Put everything back', reprendre: 'Take them out again', adopter: 'Put them on my table' },
  noms: { dessin: 'The room in three dimensions.', salle: 'The room, drawn', fiche: 'The list', ou: 'Where you are', deplacer: 'Move around', tourneG: 'Turn left', tourneD: 'Turn right', avant: 'Move forward', arriere: 'Move back', fermer: 'Close', site: 'Back to the Islam West Africa Collection' },
  attente: 'Drawing the room…', arriveListe: 'The list is on its way…',
  recu: (a, b) => { const mb = (x) => (x / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 1, minimumFractionDigits: 1 }); return `${mb(a)} MB of ${mb(b)}`; },
  suite: (p) => `Continued on page ${p}`, retour: (p) => (p === 1 ? 'Back to the front page' : `Back to page ${p}`), pageDite: (p) => `Page ${p}.`,
  voirDePres: (f) => `See the ${FACE[f]} up close`, voirEntier: (f) => `See ${ENTIER[f]}`, entier: (f) => majuscule(ENTIER[f]),
  cote: (quoi, sens, pas) => (quoi === 'journal' ? ['Newspaper ', pas[sens], ''] : ['', sens ? 'Next' : 'Previous', { signet: ' slip', volume: ' volume', numero: ' issue', document: ' document' }[quoi]]),
  clavier: 'Moving with the keyboard',
  clavierTexte: ['Standing: up and down arrows to move forward and back, left and right to turn; A and D (or Q and D) to step sideways; Shift with up or down to raise or lower your eyes; Enter to take what is in the centre of the image.', 'With a document in hand: left and right arrows to go to its neighbour, Enter to see a front page or a clipping up close, then the arrows to move across it, Escape to go back.', 'At your table: left and right arrows to choose a document, Enter to see it up close, Escape to leave. If you keep one in view, Tab goes from one to the other, and the arrows move across the one you are on.'],
  autresSalles: 'Other rooms',
  pied: (lien, etat) => `Public data from the ${lien}, ${etat}, licensed CC BY-NC-SA 4.0; front pages, clippings and logos remain in copyright.`,
  collection: 'Islam West Africa Collection',
  nouvelOnglet: 'new tab',

  glisser: 'Drag to move across the page.', glisserDeux: 'Drag either one to move across it.',
  sansRepere: 'No blue marker here: not in the collection.',
  lumiereChange: 'The light is changing…', lumiereRate: 'The light could not be changed. Try again in a moment.',
  sonRate: 'This browser could not play the sound.',
  listeRate: 'The list could not be loaded. Reload the page to try again.', dessinAttend: 'The drawing is waiting for the list.',
  dessinRate: 'This browser cannot draw the room. The list contains everything.',
  dessinCoupe: 'The drawing has stopped. The list is still complete; reload the page to get the room back.',
  allee: 'The aisle.',

  salle: 'The room',
  chapo: (coupures, numeros, periodiques) => `A blue slip or tab marks what is in the Islam West Africa Collection: ${n(coupures, 'clipping')} about Islam and Muslims, and ${n(numeros, 'complete issue')} of ${periodiques > 1 ? `${IN_WORDS[periodiques] || periodiques} Islamic periodicals` : 'an Islamic periodical'}. The rest is not.`,
  onYTrouve: (l) => `They hold ${l}.`,
  vraiSuppose: 'What is real, what is assumed', vrai: 'Real', suppose: 'Assumed', manque: 'What is not in this room',
  parcours: (x) => `Your visit: ${n(x, 'document')} opened`,

  table: {
    nom: 'Your table', nomVenue: 'A shared table', nomVide: 'Your table is empty',
    compteur: ['On the table: ', 'Table: '], compteurDit: (x) => `On the table: ${n(x, 'document')} set aside`,
    misDeCote: (x) => `${n(x, 'document')} set aside`, rien: 'Nothing set aside yet',
    intro: (x, parDate, de, a) => `${n(x, 'document')} set aside${x > 1 ? (parDate ? `, by date, ${de === a ? `all from ${de}` : `from ${de} to\u00a0${a}`}` : ', in the order you found them') : ''}.`,
    introVenue: (x) => `${n(x, 'document')} set aside, received through a link. Your own table has not changed.`,
    vide: 'Open a clipping or an issue, then choose ‘Set aside’: it will stay here while you look for others.',
    geste: (doigt) => `${doigt ? 'Tap' : 'Click'} a document to see it up close.`,
    memoire: (x) => `This browser remembers your table, and nothing else does. It holds ${IN_WORDS[x] || x} documents.`, lien: 'Its link shows it to someone else, or to you on another device.',
    communs: (mots) => `Keywords that several clippings share: ${mots}.`,
    trouve: (ou) => `Found ${ou}`, dansVolume: (periode) => `in the volume for ${periode}`,
    delai: (j) => { const a = Math.abs(j), sens = j < 0 ? 'earlier' : 'later'; return !a ? 'The same day' : a < 60 ? `${n(a, 'day')} ${sens}` : `About ${a < 700 ? n(Math.round(a / 30.44), 'month') : n(Math.round(a / 365.25), 'year')} ${sens}`; }, suite: 'The rest is on its own page.',
    retirer: 'Take off', retirerDit: (titre) => `Take off ‘${titre}’`,
    garderDit: (titre) => `Keep ‘${titre}’ in view`, autres: (x) => (x > 1 ? `The other ${x} documents` : 'The other document'), lui: 'The document you are keeping in view', montrerLui: 'Show this document',
    garde: (lui, autre) => `Kept in view: ${lui}. Beside it: ${autre}.`, epingle: (lui) => `You are keeping in view: ${lui}.`, plusGarde: 'It is back with the others.',
    mis: (x) => `Set aside. On the table: ${x}.`, retire: 'Taken off the table.', rangee: 'Everything is back in its place.', pleine: (x) => `The table is full: it holds ${IN_WORDS[x] || x} documents. Take one off first.`,
    adoptes: (x, restent) => `${x ? `${n(x, 'document')} added to your table.` : 'Your table is full.'}${restent ? ` There is no room left for ${restent > 1 ? `the other ${restent}` : 'one more'}.` : ''}`,
    copiee: 'List copied.', lienCopie: 'Link copied. It shows this table to whoever opens it.', lienDeux: 'Link copied. It shows this table, and these two documents side by side.', aCopier: 'This browser would not copy. Here is the text, ready to take.',
    citer: (titre, journal, numero, date, page) => [`‘${titre}’`, journal, numero, date, page && `p. ${page}`].filter(Boolean).join(', '),
    titreCopie: (x) => `In the Stacks: ${n(x, 'document')}`, ligneLien: (url) => `The table: ${url}`,
  },

  titreAbsent: 'The collection has taken no article from it. These years are here because the room contains them.',
  anneesLues: (l) => `Years read from the label: ${l}.`,
  titreVrac: (k, coupures, isoles) => `${n(k, 'issue')}, ${n(coupures, 'clipping')} in the collection. ${k > 1 ? (isoles ? 'These issues are not bound, and each has strayed on its own.' : 'These issues are not bound: they are mixed in with other titles.') : 'This issue is not bound, and it has strayed far from the others.'}`,
  titreRelie: (volumes, coupures, de, a) => `${n(volumes, 'bound volume')}, ${n(coupures, 'clipping')} in the collection, from ${de} to ${a}.`,
  tableau: 'One blue mark per clipping, at its date within the quarter. An empty cell: no clipping in the collection.', annee: 'Year',
  lacune: (x, origine) => `No clipping from here. The collection has ${nombre(x)}, ${origine}.`, lesVoir: 'See them', lacuneVide: 'No clipping in the collection.', entreAnnees: 'to',
  autresTitres: 'Other titles in the room',
  range: (r, coupures) => (r === 'absent' ? 'Not in the collection' : `${r === 'relie' ? 'Bound' : 'Loose'}, ${n(coupures, 'clipping')}`),

  isole: (ou, presse) => `An issue ${presse}, lying ${ou}. Nothing says why it is there. In the drawing, you have to walk over to see it.`,
  enTas: (k, titres, ordre, presse) => `${n(k, 'issue')} ${presse}${titres > 1 ? `, ${titres} titles mixed together` : ''}. The collection has only a few issues of each of these newspapers. Nothing puts them in order: here they are ${ordre}.`,
  joursSans: (x) => `${n(x, 'day')} without a clipping in the collection`,
  dansCeVolume: (k) => `${k > 1 ? `${nombre(k)} clippings in this volume.` : 'A single clipping in this volume.'} Between the slips lies everything the newspaper published that the collection did not take.`,
  pourquoiEnsemble: 'Why are these clippings together?', pourquoiEnsembleTexte: 'Because they appeared in the same quarter, in the same newspaper. It is the bookbinder who brings them together, not a subject or a keyword.',
  memeMeuble: 'On the same cabinet', volumePrecedent: 'Previous volume', volumeSuivant: 'Next volume',

  dejaOuverte: 'already opened', dejaOuvert: 'already opened',
  journal: 'Newspaper', signature: 'Byline', langueTitre: 'Language', pageTitre: (k) => (k > 1 ? 'Pages' : 'Page'), rangement: 'Kept',
  signetSur: (i, k) => `slip ${i} of ${k}`,
  tableVrac: 'On the table, everything that can be read is real: if printed, it is the digitised clipping; if handwritten, it is what the record says. The hatching stands for the rest of the newspaper.',
  tableVolume: (logo, page) => `On the table, the clipping is the real one, digitised${logo ? ', and the logo is the newspaper’s own' : ''}. ${page ? 'The date and the page come from the record; its place on the page is assumed.' : 'The date comes from the record, which does not give the page.'} The hatching stands for what the collection does not have.`,
  premiereCoupure: 'The clipping is real; its place on the page is assumed. Hatching stands for what the collection does not have.',
  coupureAttendue: { arrive: ['The clipping is on its way…'], ratee: ['The clipping could not be fetched.', 'Its record shows it.'] },
  altCoupure: (t) => `The digitised clipping. Title: ‘${t}’.`,
  legende: (page, derniere) => `${page ? `Page ${page}, digitised clipping.` : 'Digitised clipping.'}${derniere ? ' The record shows it as it was digitised.' : ''}`,
  resumeIA: 'AI-generated summary', resumeAutreLangue: 'This summary exists only in French.', sansResume: 'No summary for this clipping.',
  memeNumero: 'In the same issue', memeJour: 'The same day, in the same newspaper', aLaUne: 'front page', aLaPage: (p) => `page ${p}`,
  juste: 'Right beside it', leMemeJour: 'The same day', plusTot: (j, d) => `${n(j, 'day')} earlier, ${d}`, plusTard: (j, d) => `${n(j, 'day')} later, ${d}`, sensDe: (s, t) => `${majuscule(s)}: ${t}`,
  motsCles: 'Subjects in the record', sansMotCle: (vrac) => `No subject in the record: a subject filter leaves this clipping out, while the ${vrac ? 'pile' : 'volume'} keeps it in its place.`, lieux: 'Places',
  droitsCoupure: (code, lien) => `The clipping remains in copyright, ${{ 'InC-RUU': 'rights-holders unlocatable or unidentifiable', 'InC-EDU': 'educational use permitted' }[code]} (${lien}).`,

  numeroEntier: 'Here the collection keeps the whole issue, not clippings.', aussi: 'Also in the room',
  altUne: (f, du, numero, date, une) => `The ${FACE[f]} ${du}, ${numero}${date ? `, ${date}` : ''}. Main headline: ‘${une}’.`,
  accroche: (f) => (f === 'une' ? 'On the front page' : 'On the cover'), sommaire: (k) => `Contents: ${n(k, 'article')}`, sommaireIA: 'AI-generated listing and summaries', sommaireLangue: 'The listing and its summaries are in French.',
  pagesCourt: (l) => `p. ${l}`, memePile: 'In the same pile', numeroVoisin: (sens, numero, date) => `${sens < 0 ? 'Previous' : 'Next'} issue, ${numero ? `no. ${numero}, ` : ''}${date}`,
  droitsNumero: (f, cachet, code, lien) => `${f === 'une' ? 'The front page is the original, digitised and then straightened' : 'The cover is the original, digitised and then straightened'}${cachet ? '; the wording of the stamp has been blurred' : ''}. It remains in copyright, ${{ 'InC-RUU': 'rights-holders unlocatable or unidentifiable', 'InC-EDU': 'educational use permitted' }[code]} (${lien}).`,

  cartels: {
    entree: (coupures, numeros, doigt, petit) => (petit ? ['Follow the blue markers', 'Blue marks what is in the collection.', 'Drag to look around. Tap the floor or a newspaper to move closer.']
      : ['Follow the blue markers', `A blue slip or tab marks what is in the collection: ${n(coupures, 'clipping')} and ${n(numeros, 'complete issue')}.`, `${doigt ? 'Tap' : 'Click'} the floor to walk, or a cabinet or a pile to move closer to it. Drag to look around.`]),
    relie: (volumes, coupures, de, a) => [`${n(volumes, 'bound volume')}, ${n(coupures, 'clipping')} in blue, from ${de} to ${a}.`, 'Pull out a volume, or open it at a slip.'],
    absent: (de, a) => `From ${de} to ${a}. The collection has taken no article from it.`,
    vrac: (k) => `${n(k, 'issue')}, ${k > 1 ? 'lifted from their piles' : 'lifted from its pile'}.`,
    isole: 'Take it.', tas: (k, presse) => [`${n(k, 'issue')} ${presse}, titles mixed together.`, 'Take one.'],
    volume: (k, doigt) => `${n(k, 'clipping')}. ${doigt ? 'Tap' : 'Click'} a slip to open the volume at that date.`,
    numero: (date, pages, articles) => `${date ? `${majuscule(date)}. ` : ''}${n(pages, 'page')}, ${n(articles, 'article')} listed.`,
    approcher: (f, doigt) => `${doigt ? 'Tap' : 'Click'} the ${FACE[f]} to see it up close.`,
  },

  bulles: {
    relie: (volumes, coupures) => `${n(volumes, 'volume')}, ${n(coupures, 'clipping')}`, hors: 'not in the collection', tas: (k, presse) => `${n(k, 'issue')} ${presse}`, periodique: (k, genre) => `${n(k, 'complete issue')} ${genre}`,
    ouvrir: ['Open the volume', 'at the first slip'], interrupteur: 'The light switch', versJour: 'see the room by day', versNuit: 'see the room at night', signetPrecedent: 'Previous slip', signetSuivant: 'Next slip',
  },

  dessin: {
    relie: (nom) => `The volumes of ${nom} on their cabinet, lying on top of one another. Blue slips stick out from their edges.`,
    absent: (nom) => `The ${nom} cabinet, without a single blue slip.`, vrac: (nom) => `The room. The issues of ${nom} stick out of their pile.`,
    isole: (lieu, titre, date) => `${lieu}: ${titre}, ${date}. A blue slip sticks out of it.`, tas: (lieu, k) => `${lieu}: folded newspapers, in disorder. A blue slip sticks out of ${k} of them.`,
    volume: (nom, k) => `The volume ${nom}, lying closed on the table. ${n(k, 'blue slip sticks', 'blue slips stick')} out of its edge.`,
    journal: (titre, date, ouvert) => `${titre}, ${date}, ${ouvert ? 'open' : 'folded'} on the table`, volumeOuvert: (nom, date) => `The volume ${nom}, open at ${date}`,
    coupure: (ou, page, suite, autres) => `${ou}${page ? `, ${page === 1 ? 'front page' : `page ${page}`}` : ''}. The digitised clipping ${suite ? 'continues' : 'is'} between two blue brackets.${autres ? ` ${autres > 1 ? `${autres} other clippings` : 'Another clipping'} from the same day can also be seen.` : ''}`,
    numero: (nom, une, avant, apres) => `${nom}, lying closed on the table, a blue slip at its head. Main headline: ‘${une}’.${avant ? ' On the left, the pile of earlier issues.' : ''}${apres ? ' On the right, the pile of later ones.' : ''}`,
    table: (l) => `The reading table, seen from above. ${l.length > 1 ? 'Side by side on it' : 'On it'}: ${l.join('; ')}.`, tableVide: 'The reading table, with nothing set aside.',
    aLaTable: 'Left and right arrows: choose a document. Enter: see it up close. Escape: leave the table.', dePresTable: 'Seen up close. Arrows: move across the table. Enter or Escape: see all of it again.',
    dePres: 'Seen up close. Arrows: move across the page. Enter or Escape: see all of it again.',
    aCote: (lui) => `Beside it, you are keeping in view: ${lui}.`, luiPres: 'Seen up close. Arrows: move across the document. Enter or Escape: see the others together.', lesAutres: 'Left and right arrows: choose a document. Enter: see it up close. Escape: end the comparison.',
    temoin: (lui) => `The document you are keeping in view: ${lui}. Arrows: move across it.`,
    enMain: (f) => `Left and right arrows: its neighbour. ${f ? `Enter: see the ${FACE[f]} up close. ` : ''}Escape: put back.`,
    debout: 'Arrows: walk and turn. Enter: take what is in the centre. The list, further up, contains the same things.',
  },
};
