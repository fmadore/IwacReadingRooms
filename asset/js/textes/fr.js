// Les mots de la page, en français. Mêmes clés que en.js : tests/js/words.test.mjs le vérifie.
// Ce qui est propre à une salle est dans rooms/<salle>/mots.fr.js. Une fonction reçoit des nombres, des dates lues ou du texte déjà échappé.

import { MOIS, espacer, dateCourte, dateLongue, jourSemaine, periode, nomVolume, numeroDit, nomNumero } from '../modele.js';

const nombre = (n) => n.toLocaleString('fr-FR');
const n = (x, un, plusieurs = `${un}s`) => `${nombre(x)} ${x > 1 ? plusieurs : un}`;
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const EN_LETTRES = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const liste = new Intl.ListFormat('fr', { type: 'conjunction' });
const LANGUES = { Français: 'français', Anglais: 'anglais', Ewé: 'ewé', Kabyè: 'kabyè', Dendi: 'dendi', Arabe: 'arabe' };
const FACE = { coupure: 'la coupure', page: 'la page', une: 'la une', couverture: 'la couverture', fiche: 'la fiche' };
const ENTIER = { coupure: 'les deux pages', page: 'toute la page', une: 'toute la une', couverture: 'toute la couverture', fiche: 'l’ensemble' };
const DROITS = { 'InC-RUU': 'titulaires introuvables ou non identifiés', 'InC-EDU': 'utilisation à des fins pédagogiques autorisée' };
/** « , utilisation … (InC-EDU) » ; rien quand la salle ne dit pas lesquels. */
const droits = (code, lien) => (code ? `, ${DROITS[code]} (${lien})` : '');

export default {
  nombre, majuscule, liste: (l) => liste.format(l),
  espacer,

  // les dates et les noms
  dateCourte, dateLongue, jourSemaine, periode, nomVolume, numeroDit, nomNumero,
  /** « Lundi 28 septembre 2015 », ou « Juillet 1996, jour non précisé » ; « Février à mars 1993 » pour un bimestriel. */
  dateEntiere: (d) => (d.complete ? majuscule(`${jourSemaine(d)} ${dateLongue(d)}`) : `${majuscule(dateLongue(d))}${d.fin ? '' : d.m ? ', jour non précisé' : ', mois non précisé'}`),
  jourDuVolume: (d) => (d.complete ? `${jourSemaine(d)} ${dateCourte(d)}` : d.m ? `${dateCourte(d)}${d.fin ? '' : ', jour non précisé'}` : 'mois non précisé'),
  trimestres: ['janv.–mars', 'avr.–juin', 'juil.–sept.', 'oct.–déc.'], anneeEntiere: 'janvier à décembre',
  mois: MOIS,
  langue: (l) => LANGUES[l] || l.toLowerCase(),
  enLangue: (l) => `en ${LANGUES[l] || l.toLowerCase()}`,
  /** Devant une voyelle, « de » s'élide. */
  de: (nom) => (/^[aeiouyhéèêëàâîïôûœ]/i.test(nom) ? `d’${nom}` : `de ${nom}`),

  // compter
  coupures: (x) => n(x, 'coupure'), numeros: (x) => n(x, 'numéro'), complets: (x) => n(x, 'numéro complet', 'numéros complets'), volumes: (x) => n(x, 'volume'), relies: (x) => n(x, 'volume relié', 'volumes reliés'), articles: (x) => n(x, 'article'), enregistrements: (x) => n(x, 'enregistrement'), pages: (x) => n(x, 'page'),
  aucuneCoupure: 'aucune coupure',
  etendue: (volumes, de, a) => `${n(volumes, 'volume')}, de ${de} à ${a}`,
  deA: (de, a) => `de ${de} à ${a}`, annees: (de, a) => `${de}-${a}`,

  // la page et ses commandes
  nomPage: 'Dans les rayonnages',
  lecture: {
    lire: 'Lire le texte', agrandir: 'Agrandir', premier: 'Lire', comparer: 'Comparer', retour: 'Retour', fiche: 'Agrandir la fiche',
    origine: 'Transcription publique', note: 'Transcription publique de la collection. Le scan n’est pas public.',
    attente: 'Recherche du texte…', erreur: 'Texte inaccessible. Réessayer', retrouver: 'Reprendre la lecture',
    cache: 'Données hors ligne', vider: 'Vider le cache', vide: 'Cache vidé.', refus: 'Stockage indisponible.',
    aide: 'Ce navigateur conserve jusqu’à 40 Mo pour les salles et les textes publics consultés. En cas de coupure, un texte reste disponible pendant 24 h. Le chargement initial de la page nécessite une connexion. Vider le cache préserve votre table et votre parcours.',
  },
  boutons: { liste: 'Liste', fiche: 'Fiche', fermer: 'Fermer', sans3d: 'Sans la 3D', avec3d: 'Avec la 3D', jour: 'Voir de jour', soir: 'Voir le soir', son: 'Son', reposer: 'Reposer', lire: 'Lire la fiche', notice: 'Ouvrir la notice', numero: 'Lire le numéro', sommaire: 'Sommaire', effacer: 'Effacer le parcours', agrandir: 'Agrandir',
    decote: 'Mettre de côté', retirer: 'Retirer de la table', laisser: 'Laisser sur la table', versTable: 'Retour à la table', quitter: 'Quitter la table', touteLaTable: 'Toute la table', garder: 'Garder sous les yeux', garderCelui: ['Garder celui-ci', 'Garder'], finir: 'Finir la comparaison', voirAutres: (x) => (x > 1 ? [`Voir les ${x} autres`, `Les ${x} autres`] : ['Voir en entier', 'En entier']), prendre: 'Prendre en main', dansVolume: 'Voir dans le volume', voirListe: 'Voir la liste', parDate: 'Ranger par date', parTrouvaille: 'Ordre des trouvailles', parLien: 'Ordre du lien', emporter: 'Copier ou partager', copier: 'Copier la liste', copierLien: 'Copier le lien', vider: 'Tout remettre en place', reprendre: 'Les reprendre', adopter: 'Les mettre sur ma table' },
  noms: { dessin: 'La salle en trois dimensions.', salle: 'La salle, dessinée', fiche: 'La liste', ou: 'Où vous êtes', deplacer: 'Se déplacer', tourneG: 'Tourner à gauche', tourneD: 'Tourner à droite', avant: 'Avancer', arriere: 'Reculer', fermer: 'Fermer', site: 'Retour à la Collection Islam Afrique de l’Ouest' },
  attente: 'La salle se dessine…', arriveListe: 'La liste arrive…',
  recu: (a, b) => { const mo = (x) => (x / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }); return `${mo(a)} Mo sur ${mo(b)}`; },
  suite: (p, i, k) => (p ? `Voir la suite, page ${p}` : k > 2 ? `Voir la suite (${i} sur ${k})` : 'Voir la suite'), retour: (p) => (p === 1 ? 'Revenir à la une' : p ? `Revenir à la page ${p}` : 'Revenir au début'), pageDite: (p, i, k) => (p ? `Page ${p}.` : `Image ${i} sur ${k}.`),
  voirDePres: (f) => `Voir ${FACE[f]} de près`, voirEntier: (f) => `Voir ${ENTIER[f]}`, entier: (f) => majuscule(ENTIER[f]),
  /** Les deux boutons du voisin : [avant le mot, le mot, après]. Sur un petit écran, seul le mot reste. pas : « de devant », pour un journal d'une pile. */
  cote: (quoi, sens, pas) => (quoi === 'journal' ? ['Journal ', pas[sens], ''] : [{ signet: 'Signet ', volume: 'Volume ', numero: 'Numéro ', document: 'Document ' }[quoi], sens ? 'suivant' : 'précédent', '']),
  clavier: 'Se déplacer au clavier',
  clavierTexte: ['Debout : flèches haut et bas pour avancer et reculer, gauche et droite pour tourner ; Q et D (ou A et D) pour faire un pas de côté ; Maj avec haut ou bas pour lever ou baisser les yeux ; Entrée pour prendre ce qui est au centre de l’image.', 'Un document en main : flèches gauche et droite pour passer au voisin, Entrée pour voir de près une une ou une coupure, puis les flèches pour la parcourir, Échap pour revenir en arrière.', 'Sur votre table : flèches gauche et droite pour choisir un document, Entrée pour le voir de près, Échap pour la quitter. Si vous en gardez un sous les yeux, Tab passe de l’un à l’autre, et les flèches parcourent celui où vous êtes.'],
  autresSalles: 'Autres salles',
  pied: (lien, etat) => `Données publiques de la ${lien}, ${etat}, licence CC BY-NC-SA 4.0 ; les unes, les coupures et les logos restent sous droit d’auteur.`,
  collection: 'Collection Islam Afrique de l’Ouest',
  nouvelOnglet: 'nouvel onglet',

  // des mots brefs en haut de l'image, et ce qui n'a pas marché
  glisser: 'Glissez pour parcourir la page.', glisserDeux: 'Glissez l’un ou l’autre pour le parcourir.',
  sansRepere: 'Aucun repère bleu ici : hors collection.',
  lumiereChange: 'La lumière change…', lumiereRate: 'La lumière n’a pas pu changer. Réessayez dans un instant.',
  sonRate: 'Ce navigateur n’a pas pu ouvrir le son.',
  listeRate: 'La liste n’a pas pu être chargée. Rechargez la page pour réessayer.', dessinAttend: 'Le dessin attend la liste.',
  indisponible: { images: 'L’image est momentanément indisponible. Vous pouvez toujours ouvrir la notice.', resumes: 'Les résumés sont momentanément indisponibles.' },
  relancer: 'Réessayer',
  reessayer: { images: 'Recharger les images', resumes: 'Recharger les résumés' },
  repris: { images: 'L’index des images est de nouveau disponible.', resumes: 'Les résumés sont de nouveau disponibles.' },
  chargementComplement: 'Nouvelle tentative…',
  dessinRate: 'Ce navigateur ne peut pas dessiner la salle. La liste contient tout.',
  dessinCoupe: 'Le dessin s’est interrompu. La liste reste entière ; rechargez la page pour retrouver la salle.',
  allee: 'L’allée.',

  // la liste de la salle
  salle: 'La salle',
  chapo: (coupures, numeros, periodiques) => `Un signet ou un onglet bleu marque ce qui est dans la Collection Islam Afrique de l’Ouest : ${n(coupures, 'coupure')} sur l’islam et les musulmans, et ${n(numeros, 'numéro complet', 'numéros complets')} ${periodiques > 1 ? `de ${EN_LETTRES[periodiques] || periodiques} périodiques islamiques` : 'd’un périodique islamique'}. Le reste n’y est pas.`,
  chapoPale: 'Un bleu plus pâle : l’image n’est pas publique, et la salle n’en montre que la notice.',
  presse: { publique: 'Presse publique', privee: 'Grande presse privée', petits: 'Petits titres', islamique: 'Périodiques islamiques', absente: 'Hors collection', piles: 'Les piles de la salle' },
  onYTrouve: (l) => `On y trouve ${l}.`,
  vraiSuppose: 'Ce qui est vrai, ce qui est supposé', vrai: 'Vrai', suppose: 'Supposé', manque: 'Ce qui n’est pas dans cette salle',
  parcours: (x) => `Votre parcours : ${n(x, 'document ouvert', 'documents ouverts')}`,

  // la table de lecture : ce que l'on y a mis de côté, ou ce que quelqu'un d'autre partage par un lien
  table: {
    nom: 'Votre table', nomVenue: 'Une table partagée', nomVide: 'Votre table est vide',
    compteur: ['Sur la table : ', 'Table : '], compteurDit: (x) => `Sur la table : ${n(x, 'document mis de côté', 'documents mis de côté')}`,
    misDeCote: (x) => n(x, 'document mis de côté', 'documents mis de côté'), rien: 'Rien de côté pour l’instant',
    intro: (x, parDate, de, a) => `${n(x, 'document mis de côté', 'documents mis de côté')}${x > 1 ? (parDate ? `, par date, ${de === a ? `tous de ${de}` : `de ${de} à\u00a0${a}`}` : ', dans l’ordre où vous les avez trouvés') : ''}.`,
    introVenue: (x) => `${n(x, 'document mis de côté, reçu', 'documents mis de côté, reçus')} par un lien. Votre table à vous n’a pas changé.`,
    vide: 'Ouvrez une coupure ou un numéro, puis choisissez « Mettre de côté » : il restera ici pendant que vous en cherchez d’autres.',
    geste: (doigt) => `${doigt ? 'Touchez' : 'Cliquez sur'} un document pour le voir de près.`,
    memoire: (x) => `Ce navigateur retient votre table, et lui seul. Elle tient ${EN_LETTRES[x] || x} documents.`, lien: 'Son lien la montre à quelqu’un d’autre, ou à vous sur un autre appareil.',
    communs: (mots) => `Mots-clés communs à plusieurs coupures : ${mots}.`,
    trouve: (ou) => `Trouvé ${ou}`, dansVolume: (periode) => `dans le volume de ${periode}`,
    delai: (j) => { const a = Math.abs(j), sens = j < 0 ? 'plus tôt' : 'plus tard'; return !a ? 'Le même jour' : a < 60 ? `${n(a, 'jour')} ${sens}` : `Environ ${a < 700 ? `${Math.round(a / 30.44)} mois` : `${Math.round(a / 365.25)} ans`} ${sens}`; }, suite: 'La suite est dans sa fiche.',
    retirer: 'Retirer', retirerDit: (titre) => `Retirer « ${titre} »`,
    // un document gardé sous les yeux, pendant que l'on regarde les autres
    garderDit: (titre) => `Garder « ${titre} » sous les yeux`, autres: (x) => (x > 1 ? `Les ${x} autres documents` : 'L’autre document'), lui: 'Le document que vous gardez sous les yeux', montrerLui: 'Montrer ce document',
    garde: (lui, autre) => `Gardé sous les yeux : ${lui}. À côté : ${autre}.`, epingle: (lui) => `Vous gardez sous les yeux : ${lui}.`, plusGarde: 'Il a rejoint les autres.',
    mis: (x) => `Mis de côté. Sur la table : ${x}.`, retire: 'Retiré de la table.', rangee: 'Tout est remis en place.', pleine: (x) => `La table est pleine : elle tient ${EN_LETTRES[x] || x} documents. Retirez-en un d’abord.`,
    adoptes: (x, restent) => `${x ? `${n(x, 'document ajouté', 'documents ajoutés')} à votre table.` : 'Votre table est pleine.'}${restent ? ` Il n’y a plus de place pour ${restent > 1 ? `les ${restent} autres` : 'un autre'}.` : ''}`,
    copiee: 'Liste copiée.', lienCopie: 'Lien copié. Il montre cette table à qui l’ouvre.', lienDeux: 'Lien copié. Il montre cette table, et ces deux documents côte à côte.', aCopier: 'Ce navigateur n’a pas voulu copier. Voici le texte, prêt à prendre.',
    /** Une ligne de la liste copiée. numero : « n° 184 », pour un numéro entier. */
    citer: (titre, journal, numero, date, page) => [titre && `« ${titre.replace(/«\s*/g, '“').replace(/\s*»/g, '”')} »`, journal, numero, date, page && `p. ${page}`].filter(Boolean).join(', '),
    titreCopie: (x) => `Dans les rayonnages : ${n(x, 'document')}`, ligneLien: (url) => `La table : ${url}`,
  },

  // un titre
  titreAbsent: 'La collection n’en a retenu aucun article. Ces années sont là parce que la salle les contient.',
  anneesLues: (l) => `Années lues sur l’étiquette : ${l}.`,
  titreVrac: (k, coupures, isoles) => `${n(k, 'numéro')}, ${n(coupures, 'coupure')} dans la collection. ${k > 1 ? (isoles ? 'Ces numéros ne sont pas reliés, et chacun s’est perdu de son côté.' : 'Ces numéros ne sont pas reliés : ils sont mêlés à d’autres titres.') : 'Ce numéro n’est pas relié, et il s’est perdu loin des autres.'}`,
  titreRelie: (volumes, coupures, de, a) => `${n(volumes, 'volume relié', 'volumes reliés')}, ${n(coupures, 'coupure')} dans la collection, de ${de} à ${a}.`,
  tableau: (annee, pale) => `Un trait bleu par coupure, à sa date dans ${annee ? 'l’année' : 'le trimestre'}.${pale ? ' Plus pâle : l’image n’est pas publique.' : ''}${annee ? '' : ' Une case vide : aucune coupure dans la collection.'}`, annee: 'Année',
  devient: (titre, an) => `Devient ${titre}${an ? ` en ${an}` : ''}.`, etait: (titre) => `Fait suite à ${titre}.`,
  titreSansImage: 'Ses images ne sont pas publiques : chaque signet mène à une fiche de carton, qui porte ce que dit la notice.',
  lacune: (x, origine) => `Aucune coupure d’ici. La collection en a ${nombre(x)}, ${origine}.`, lesVoir: 'Les voir', lacuneVide: 'Aucune coupure dans la collection.', entreAnnees: 'à',
  autresTitres: 'Autres titres de la salle',
  range: (r, coupures) => (r === 'absent' ? 'Hors collection' : `${r === 'relie' ? 'Relié' : 'Pêle-mêle'}, ${n(coupures, 'coupure')}`),

  // une pile, un volume
  isole: (ou, presse) => `Un numéro ${presse}, posé ${ou}. Rien ne dit pourquoi il est là. Dans le dessin, il faut marcher jusque-là pour le voir.`,
  /** dit : ce qu'une salle écrit d'une pile à la place des deux dernières phrases, quand elles y seraient fausses. */
  enTas: (k, titres, ordre, presse, dit) => `${n(k, 'numéro')} ${presse}${titres > 1 ? `, ${titres} titres mêlés` : ''}. ${dit || `La collection n’a que quelques numéros de chacun de ces journaux. Rien ne les classe : les voici ${ordre}.`}`,
  joursSans: (x) => `${n(x, 'jour')} sans coupure dans la collection`,
  dansCeVolume: (k) => `${k > 1 ? `${nombre(k)} coupures dans ce volume.` : 'Une seule coupure dans ce volume.'} Entre les signets se trouve tout ce que le journal a publié et que la collection n’a pas retenu.`,
  pourquoiEnsemble: 'Pourquoi ces coupures sont-elles ensemble ?', pourquoiEnsembleTexte: (annee) => `Parce qu’elles ont paru ${annee ? 'la même année' : 'le même trimestre'}, dans le même journal. C’est le relieur qui les rapproche, pas un sujet ni un mot-clé.`,
  memeMeuble: 'Sur le même meuble', volumePrecedent: 'Volume précédent', volumeSuivant: 'Volume suivant',

  // une coupure
  dejaOuverte: 'déjà ouverte', dejaOuvert: 'déjà ouvert', noticeSeule: 'sans scan',
  journal: 'Journal', pays: 'Pays', gardien: 'Conservé par', signature: 'Signature', langueTitre: 'Langue', pageTitre: (k) => (k > 1 ? 'Pages' : 'Page'), rangement: 'Rangement',
  signetSur: (i, k) => `signet ${i} sur ${k}`,
  tableVrac: 'Sur la table, tout ce qui se lit est vrai : imprimé, c’est la coupure, numérisée ; écrit à la main, c’est ce que dit la notice. Les hachures tiennent la place du reste du journal.',
  tableVolume: (logo, page, taille) => `Sur la table, la coupure est la vraie, numérisée${logo ? ', et le logo est celui du journal' : ''}. ${page ? 'La date et la page viennent de la notice ; sa place dans la page est supposée.' : 'La date vient de la notice, qui ne dit pas la page.'}${taille ? ' Sa taille aussi est supposée.' : ''} Les hachures tiennent la place de ce que la collection n’a pas.`,
  premiereCoupure: 'La coupure est la vraie ; sa place dans la page est supposée. Les hachures remplacent ce que la collection n’a pas.',
  tableFiche: (volume) => `Sur la table, ${volume ? 'le volume est ouvert à cette date' : 'le journal est replié'}, et une fiche de carton porte ce que dit la notice. Les hachures tiennent la place du journal, que la salle ne peut pas montrer.`,
  premiereFiche: 'L’image de cette coupure n’est pas publique. La fiche de carton porte ce que dit la notice ; les hachures remplacent le journal.',
  pasPublique: 'L’image n’est pas publique.', couverturePasPublique: 'Sa couverture n’est pas publique.',
  coupureAttendue: { arrive: ['La coupure arrive…'], ratee: ['La coupure n’a pas pu arriver.', 'Sa notice la montre.'] },
  /** Ce que porte la fiche de carton qui tient lieu, sur la table, d'une image qui n'est pas publique. */
  carton: { absente: 'L’image n’est pas publique', couverture: 'La couverture n’est pas publique', page: (p) => `${p.length > 1 ? 'Pages' : 'Page'} ${p.join(', ')}`, gardien: (s) => `Conservé par : ${s}` },
  altCoupure: (t) => `La coupure, numérisée. Titre : « ${t} ».`,
  legende: (page, derniere) => `${page ? `Page ${page}, coupure numérisée.` : 'Coupure numérisée.'}${derniere ? ' La notice la montre telle qu’elle a été numérisée.' : ''}`,
  resumeIA: 'Résumé généré par IA', resumeAutreLangue: '', sansResume: 'Pas de résumé pour cette coupure.', resumeArrive: 'Le résumé arrive…', resumeRate: 'Le résumé n’a pas pu être chargé. La notice le donne.',
  memeNumero: 'Dans le même numéro', memeJour: 'Le même jour, dans le même journal', aLaUne: 'à la une', aLaPage: (p) => `page ${p}`,
  juste: 'Juste à côté', leMemeJour: 'Le même jour', plusTot: (j, d) => `${n(j, 'jour')} plus tôt, ${d}`, plusTard: (j, d) => `${n(j, 'jour')} plus tard, ${d}`, sensDe: (s, t) => `${majuscule(s)} : ${t}`,
  motsCles: 'Mots-clés de la notice', sansMotCle: (vrac) => `Aucun mot-clé dans la notice : un filtre par sujet laisse cette coupure de côté, ${vrac ? 'la pile' : 'le volume'} la garde à sa place.`, lieux: 'Lieux',
  droitsCoupure: (code, lien) => `La coupure reste sous droit d’auteur${droits(code, lien)}.`,
  /** Ce que d'autres titres ont publié à la même date. quand : « 2 jours plus tard, Bénin, … » */
  semaine: 'La même semaine, ailleurs', semaineNote: 'D’autres titres de la salle, à sept jours près. Ce qui manque ici ne dit rien de ce qui a paru.', semaineQuand: (delai, pays, journal) => [delai, pays, journal].filter(Boolean).join(', '),

  // un numéro entier
  numeroEntier: 'Ici la collection garde tout le numéro, pas des coupures.', aussi: 'Aussi dans la salle',
  altUne: (f, du, numero, date, une) => `${majuscule(FACE[f])} ${du}, ${numero}${date ? `, ${date}` : ''}.${une ? ` Titre principal : « ${une} ».` : ''}`,
  accroche: (f) => (f === 'une' ? 'À la une' : 'En couverture'), sommaire: (k) => `Sommaire : ${n(k, 'article')}`, sommaireTitre: 'Sommaire', sommaireIA: (resumes) => (resumes ? 'Relevé et résumés générés par IA' : 'Relevé généré par IA'), sommaireLangue: () => '',
  sommaireNotice: 'Les résumés sont dans la notice.', sansSommaire: 'Pas de sommaire pour ce numéro.', sommaireArrive: 'Le sommaire arrive…', sommaireRate: 'Le sommaire n’a pas pu être chargé. La notice le donne.',
  periodique: (k, de, a) => `${n(k, 'numéro complet', 'numéros complets')}, ${de === a ? `${k > 1 ? 'tous ' : ''}de ${de}` : `de ${de} à ${a}`}.`, gardiens: (k, l) => `${k > 1 ? 'Conservés' : 'Conservé'} par ${l}.`, enArabe: 'En arabe.', parAnnee: 'Les numéros, par année', trouvePeriodique: 'au meuble des périodiques',
  pagesCourt: (l) => `p. ${l}`, memePile: 'Dans la même pile', numeroVoisin: (sens, numero, date) => [`Numéro ${sens < 0 ? 'précédent' : 'suivant'}`, numero && `n° ${numero}`, date].filter(Boolean).join(', '),
  /** redressee : la salle l'a mise au net ; sinon, elle est telle que la collection la montre. */
  droitsNumero: (f, redressee, cachet, code, lien) => `${f === 'une' ? 'La première page' : 'La couverture'} est l’originale, ${redressee ? 'numérisée puis redressée' : 'telle que la collection la montre'}${cachet ? ' ; le texte du cachet y est estompé' : ''}. Elle reste sous droit d’auteur${droits(code, lien)}.`,

  // un coin qui liste ce que la collection a, et que le papier n'a pas
  sansDate: 'sans date', dure: (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`),

  /** Le cartel posé sur l'image quand la fiche est fermée : [titre, ce que c'est, ce que l'on peut faire]. doigt : l'écran est tactile. */
  cartels: {
    /** plus : ce que la salle a encore, ailleurs que sur le papier. */
    entree: (coupures, numeros, doigt, petit, plus) => (petit ? ['Suivez les repères bleus', 'Le bleu marque ce qui est dans la collection.', 'Glissez pour regarder autour. Touchez le sol ou un journal pour avancer.']
      : ['Suivez les repères bleus', `Le bleu marque ce qui est dans la collection : ${n(coupures, 'coupure')} et ${n(numeros, 'numéro complet', 'numéros complets')}${plus ? `, sur papier. ${plus}` : '.'}`, `${doigt ? 'Touchez' : 'Cliquez sur'} le sol pour marcher, ${doigt ? '' : 'sur '}un meuble ou une pile pour vous en approcher. Glissez pour regarder autour.`]),
    relie: (volumes, coupures, de, a) => [`${n(volumes, 'volume relié', 'volumes reliés')}, ${n(coupures, 'coupure')} en bleu, de ${de} à ${a}.`, 'Tirez un volume, ou ouvrez-le à un signet.'],
    absent: (de, a) => `De ${de} à ${a}. La collection n’en a retenu aucun article.`,
    vrac: (k) => `${n(k, 'numéro')}, ${k > 1 ? 'soulevés de leurs piles' : 'soulevé de sa pile'}.`,
    isole: 'Prenez-le.', tas: (k, titres, presse) => [`${n(k, 'numéro')} ${presse}${titres > 1 ? ', titres mêlés' : ''}.`, 'Prenez-en un.'],
    volume: (k, doigt) => `${n(k, 'coupure')}. ${doigt ? 'Touchez' : 'Cliquez sur'} un signet pour ouvrir le volume à cette date.`,
    numero: (date, pages, articles) => `${date ? `${majuscule(date)}. ` : ''}${n(pages, 'page')}${articles ? `, ${n(articles, 'article')} au sommaire` : ''}.`,
    periodique: (k, parAnnee) => (k < 2 ? 'Prenez-le.' : `Prenez-en un, ou ${parAnnee ? 'choisissez une année' : 'choisissez-le'} dans la liste.`),
    approcher: (f, doigt) => `${doigt ? 'Touchez' : 'Cliquez sur'} ${FACE[f]} pour la voir de près.`,
  },

  /** Ce que dit le pointeur : [quoi, et encore]. */
  bulles: {
    relie: (volumes, coupures) => `${n(volumes, 'volume')}, ${n(coupures, 'coupure')}`, hors: 'hors collection', tas: (k, presse) => `${n(k, 'numéro')} ${presse}`, periodique: (k, genre) => `${n(k, 'numéro complet', 'numéros complets')}${genre ? ` ${genre}` : ''}`,
    ouvrir: ['Ouvrir le volume', 'au premier signet'], vide: 'la collection n’en a rien', interrupteur: 'L’interrupteur', versJour: 'voir la salle de jour', versNuit: 'voir la salle le soir', signetPrecedent: 'Signet précédent', signetSuivant: 'Signet suivant',
  },

  /** Ce que montre le dessin, en mots, pour qui ne le voit pas, et ce que l'on peut y faire. */
  dessin: {
    relie: (nom) => `Les volumes de ${nom} sur leur meuble, couchés les uns sur les autres. Des signets bleus dépassent des tranches.`,
    absent: (nom) => `Le meuble de ${nom}, sans aucun signet bleu.`, vrac: (nom) => `La salle. Les numéros de ${nom} dépassent de leur pile.`,
    isole: (lieu, titre, date) => `${lieu} : ${titre}, ${date}. Un signet bleu en dépasse.`, tas: (lieu, k) => `${lieu} : des journaux pliés, en désordre. Un signet bleu dépasse de ${k} d’entre eux.`,
    volume: (nom, k) => `Le volume ${nom}, posé fermé sur la table. ${n(k, 'signet bleu dépasse', 'signets bleus dépassent')} de sa tranche.`,
    journal: (titre, date, ouvert) => `${titre}, ${date}, ${ouvert ? 'ouvert' : 'plié'} sur la table`, volumeOuvert: (nom, date) => `Le volume ${nom}, ouvert au ${date}`,
    coupure: (ou, page, suite, autres) => `${ou}${page ? `, ${page === 1 ? 'à la une' : `à la page ${page}`}` : ''}. ${suite ? 'La suite de la coupure, numérisée, est' : 'La coupure, numérisée, est'} entre deux crochets bleus.${autres ? ` On y voit aussi ${autres > 1 ? `${autres} autres coupures` : 'une autre coupure'} du même jour.` : ''}`,
    /** Une coupure dont l'image n'est pas publique. */
    fiche: (ou, page) => `${ou}${page ? `, ${page === 1 ? 'à la une' : `à la page ${page}`}` : ''}. Le papier n’est que hachures. Une fiche de carton, posée dessus un peu de biais, porte la notice.`,
    periodique: (nom, k) => `Les numéros ${/^[aeiouyhéèêëàâîïôûœ]/i.test(nom) ? `d’${nom}` : `de ${nom}`} dans leur meuble : ${k > 1 ? `une couverture de face, et ${nombre(k)} numéros derrière elle` : 'un seul numéro, de face'}.`,
    numero: (nom, une, avant, apres, image = true) => `${nom}, fermé, posé sur la table, un signet bleu à la tête.${image ? '' : ' Une feuille hachurée porte son nom.'}${une ? ` Titre principal : « ${une} ».` : ''}${avant ? ' À gauche, la pile des numéros d’avant.' : ''}${apres ? ' À droite, celle des numéros d’après.' : ''}`,
    table: (l) => `La table de lecture, vue d’en haut. ${l.length > 1 ? 'Y sont posés, côte à côte' : 'Y est posé'} : ${l.join(' ; ')}.`, tableVide: 'La table de lecture, sans rien de mis de côté.',
    aLaTable: 'Flèches gauche et droite : choisir un document. Entrée : le voir de près. Échap : quitter la table.', dePresTable: 'Vue de près. Flèches : parcourir la table. Entrée ou Échap : la revoir en entier.',
    dePres: 'Vue de près. Flèches : parcourir la page. Entrée ou Échap : la revoir en entier.',
    aCote: (lui) => `À côté, vous gardez sous les yeux : ${lui}.`, luiPres: 'Vue de près. Flèches : parcourir le document. Entrée ou Échap : voir les autres ensemble.', lesAutres: 'Flèches gauche et droite : choisir un document. Entrée : le voir de près. Échap : finir la comparaison.',
    temoin: (lui) => `Le document que vous gardez sous les yeux : ${lui}. Flèches : le parcourir.`,
    enMain: (f) => `Flèches gauche et droite : le voisin. ${f ? `Entrée : voir ${FACE[f]} de près. ` : ''}Échap : reposer.`,
    debout: 'Flèches : marcher et tourner. Entrée : prendre ce qui est au centre. La liste, plus haut, contient la même chose.',
  },
};
