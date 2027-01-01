// Les mots de la grande salle, en français. Mêmes clés que mots.en.js : tests/js/words.test.mjs le vérifie.
// Les textes notés « html » sont écrits ici, et entrent tels quels dans la page ; tout ce qui vient d'une notice est échappé par app.js.
// Ce que les notices écrivent, le moteur le dit déjà (textes/fr.js) : ici, seulement ce qui est propre à cette salle.

export default {
  lieu: 'Une grande salle pour cinq pays',
  /** Ce que la salle dit d'elle-même, d'emblée. */
  seuil: 'Cette salle n’existe dans aucune ville. Elle réunit des documents du Bénin, du Burkina Faso, de Côte d’Ivoire, du Niger et du Nigeria, et deux façons de les trouver : très bien rangés, ou pas du tout.',
  /** Texte court du premier cartel, pour laisser voir le chariot. */
  entree: 'Les signets bleus marquent les documents de la collection.',
  /** « 48 numéros à classer » */
  deLaPresse: 'à classer',
  /** Comment la page écrit le nom des pays, que les notices donnent sans accent ou avec une apostrophe droite. */
  pays: { 'Benin': 'Bénin', 'Côte d\'Ivoire': 'Côte d’Ivoire' },

  /** ou : « Un numéro posé sur la chaise » ; ordre : « les voici du dessus vers le dessous » ; sens : le voisin de chaque côté ; pas : sur les boutons ; dit : ce que la fiche dit de cette pile, quand la phrase de tous ne convient pas. */
  tas: {
    tous: { ordre: 'du dessus vers le dessous', sens: ['au-dessus', 'en dessous'], pas: ['du dessus', 'du dessous'] },
    'vrac-chariot': { nom: 'Un numéro au bas du chariot', court: 'Le bas du chariot', ou: 'sur la tablette basse du chariot, entre la porte et la table' },
    'vrac-meuble': {
      nom: 'Les piles sur le meuble des périodiques', court: 'Sur le meuble', ou: 'sur le meuble des périodiques', ordre: 'pile par pile, du fond de la salle vers l’entrée', sens: ['avant', 'après'], pas: ['d’avant', 'd’après'],
      dit: 'Des articles de Plume Libre, d’Alif et de L’Appel, qui ont chacun leur notice. La collection a aussi ces journaux en numéros complets : ils sont dans le meuble, sous leurs piles. Dans chaque pile, le plus récent est au-dessus.',
    },
    'vrac-comptoir': { nom: 'Le comptoir', court: 'Le comptoir', ou: 'sur le comptoir, au bout de la grande allée' },
    'vrac-sol': { nom: 'Un numéro par terre', court: 'Par terre', ou: 'par terre, à droite du comptoir' },
    'vrac-carton': {
      nom: 'Le carton de Fraternité', court: 'Le carton', ou: 'dans le carton de Fraternité', ordre: 'de l’avant vers le fond', sens: ['devant', 'derrière'], pas: ['de devant', 'de derrière'],
      dit: 'Fraternité est un journal du Bénin. Quelqu’un a commencé à en réunir les numéros ; huit autres attendent encore dans les casiers, contre le mur du fond.',
    },
    'vrac-liasses': { nom: 'Les liasses contre le mur', court: 'Les liasses', ou: 'sur les liasses ficelées, contre le mur de gauche' },
    'vrac-casiers-gauche': { nom: 'Les casiers de gauche', court: 'Casiers de gauche', ou: 'dans les casiers de gauche, au mur du fond', ordre: 'case par case, d’en bas à droite jusqu’en haut à gauche', sens: ['avant', 'après'], pas: ['d’avant', 'd’après'] },
    'vrac-casiers-milieu': { nom: 'Les casiers du milieu', court: 'Casiers du milieu', ou: 'dans les casiers du milieu, au mur du fond', ordre: 'case par case, d’en bas à droite jusqu’en haut à gauche', sens: ['avant', 'après'], pas: ['d’avant', 'd’après'] },
    'vrac-casiers-droite': { nom: 'Les casiers de droite', court: 'Casiers de droite', ou: 'dans les casiers de droite, au mur du fond', ordre: 'case par case, d’en bas à droite jusqu’en haut à gauche', sens: ['avant', 'après'], pas: ['d’avant', 'd’après'] },
    'vrac-chaise': { nom: 'La pile sur la chaise', court: 'La chaise', ou: 'sur la chaise, au fond à droite' },
    'vrac-copieur': { nom: 'Un numéro sur le photocopieur', court: 'Le photocopieur', ou: 'sur le photocopieur, au fond à droite' },
    'vrac-porte': { nom: 'Un numéro au pied de la porte vitrée', court: 'La porte vitrée', ou: 'au pied de la porte vitrée' },
  },

  /** note : ce que la fiche d'un périodique ajoute, quand il y a quelque chose à dire que les notices ne disent pas ensemble. */
  periodiques: {
    'islam-info': { note: 'Ses 695 numéros ne tiennent pas tous dans le meuble : les plus récents sont posés au-dessus.' },
    'an-nasr-vendredi': { note: 'Deux périodiques portent ce nom. Celui-ci paraît le vendredi ; l’autre, qui paraît tous les trois mois, est juste à côté.' },
    'an-nasr-trimestriel': { note: 'Deux périodiques portent ce nom. Celui-ci paraît tous les trois mois ; l’autre, qui paraît le vendredi, est juste à côté.' },
    'islam-hebdo': { note: 'Ce journal paraît en PDF, et le site n’en montre pas la couverture. Une feuille hachurée, sous son vrai titre, en tient la place.' },
    'al-maoulid-magazine': { note: 'L’édition en arabe est juste à côté.' },
    'al-maoulid-magazine-arabe': { note: 'L’édition en français est juste à côté.' },
  },

  /** Des endroits sans coupure. liste : ce qu'ils énumèrent vient de data/coins.json. proches : où aller ensuite. */
  coins: {
    ecran: {
      nom: 'L’écran : la presse en ligne', mention: '38 titres, sans papier',
      html: '<p>La collection a aussi des articles parus en ligne. La salle ne les imprime pas : ils n’ont pas de place sur une tablette. Les voici titre par titre.</p>',
      note: 'Certains de ces titres sont aussi sur les rayonnages, comme Sidwaya, Le Patriote ou La Nation. Ces chiffres ne comptent que les articles lus en ligne.',
      cartel: ['L’écran : la presse en ligne', '8 416 articles de 38 titres, sans papier. Le Sahel, du Niger, n’est ici qu’à l’écran.', ''], ouvrir: 'Voir les 38 titres',
      dessin: 'Un petit bureau sous les fenêtres, tourné vers la porte. Un écran allumé, un clavier, une souris et une chaise. À gauche, un carton plein de DVD, dans leurs pochettes de couleur.',
    },
    dvd: {
      nom: 'Les sermons sur DVD : le Nigeria', mention: 'des enregistrements, surtout en haoussa et en arabe',
      html: '<p>Des prêches et des leçons du cheikh Muhammad Auwal Albani Zaria, presque tous sur DVD. Du Nigeria, cette salle n’a que cela.</p><p>Chaque disque est dans sa pochette, telle qu’elle a été photographiée pour la collection.</p>',
      note: 'Ces enregistrements viennent d’Abdoulaye Sounaye. Un titre mène à la notice.',
      cartel: ['Les sermons sur DVD : le Nigeria', '45 enregistrements du cheikh Muhammad Auwal Albani Zaria, surtout en haoussa et en arabe.', ''], ouvrir: 'Voir les 45 disques',
      dessin: 'Sur le bureau, à gauche de l’écran, un carton coupé, marqué « Nigeria · DVD ». Il est plein de pochettes de plastique violettes, roses, bleues, vertes et jaunes ; dans chacune, un disque blanc au titre imprimé. Six autres sont étalées à côté. Devant, un disque est à moitié sorti de la sienne.',
    },
    chariot: {
      depart: 'Voir le chariot de la Tabaski', comparer: 'Comparer les six journaux', ouvrir: 'Voir les titres',
      nom: 'Le chariot', mention: 'six volumes du début de 1999',
      html: `<p>Six volumes de janvier à mars 1999, sortis de quatre rayonnages. Un étui de carton y tient leur place, et le registre ouvert sur la table les énumère.</p>
      <p>Quelqu’un suivait une fête. La Tabaski de 1999 n’a pas eu lieu le même jour partout : le samedi 27 mars en Côte d’Ivoire, le dimanche 28 au Burkina Faso, l’un et l’autre à Cotonou. Le lundi 29, cinq de ces journaux la racontent ; le sixième l’annonçait le vendredi.</p>
      <p>Tout en bas, un numéro de 2011 s’est égaré. Il n’a rien à voir.</p>`,
      titreProches: 'La même fête, dans six journaux',
      proches: [
        { cle: 'iwac-article-0008367', quand: '26 mars, Fraternité Matin (Côte d’Ivoire) : « demain »', titre: 'Tabaski : l’acte d’Abraham célébré demain' },
        { cle: 'iwac-article-0006997', quand: '29 mars, Notre Voie (Côte d’Ivoire) : « samedi »', titre: 'Aïd-el-kébir : la fête du mouton célébrée samedi' },
        { cle: 'iwac-article-0003878', quand: '29 mars, Sidwaya (Burkina Faso) : « hier dimanche »', titre: 'L’Aïd El Kébir célébrée à Ouagadougou : paix, foi et bonheur pour le peuple' },
        { cle: 'iwac-article-0002583', quand: '29 mars, L’Observateur Paalga (Burkina Faso) : « hier, 28 mars »', titre: 'Aïd El Kébir : on a prié pour la paix' },
        { cle: 'iwac-article-0004834', quand: '29 mars, Le Pays (Burkina Faso) : « le dimanche 28 mars »', titre: 'Tabaski : sous le signe de la paix' },
        { cle: 'iwac-article-0003303', quand: '29 mars, La Nation (Bénin) : « samedi et hier dimanche »', titre: 'La communauté musulmane a célébré samedi dernier dans l’allégresse la fête de la Tabaski' },
      ],
      cartel: ['Le chariot', 'Six journaux, trois pays.', 'Tabaski 1999, le samedi 27 ou le dimanche 28 mars ?'],
      dessin: 'Un chariot de métal, entre la porte et la table de lecture. Six volumes de toile y sont couchés, leur titre vers la porte, des signets bleus dans leurs tranches. Sur la tablette du bas, un journal plié.',
    },
    porte: {
      nom: 'La porte du fond', mention: 'vers les autres salles',
      html: '<p>Cette porte mène aux autres salles de lecture. Chacune a ses documents, et sa façon de les ranger.</p>',
      vers: { togo: { dit: 'La fête du chariot, dans la salle du Togo', invite: 'Elle mène aux autres salles de lecture. Au Togo, en 2011, la même fête est racontée le même jour en quatre langues.', cle: 'iwac-article-0012368', quand: '8 novembre 2011, Togo-Presse : le même jour en ewé, en kabyè, en français et en anglais', titre: 'Tabaski alo l’Aïd El-Kebir ɖuɖu: Gbedodoɖa gã va eme le Lome le dukplɔla Faure Essozimna Gnassingbé ƒe anyinɔnɔme', l: 'Ewé' } },
      cartel: ['La porte du fond', 'Elle mène aux autres salles de lecture.', ''], ouvrir: 'Voir les autres salles',
      dessin: 'Une porte de bois à petits carreaux dépolis, dans le mur vert d’eau. Un carton y est collé : « Autres salles ». À droite, une chaise rouge chargée de journaux.',
    },
    vitrine: {
      comparer: 'Comparer les quatre unes', ouvrir: 'Voir les titres',
      nom: 'Le présentoir', mention: 'un numéro par pays',
      html: '<p>Au bout du meuble, face à la porte : quatre unes de périodiques islamiques, de quatre pays. Trois parlent d’abord de la vie de tous les jours : la route, une inondation, la rentrée à l’université. La quatrième se souvient d’un cheikh.</p>',
      titreProches: 'Les quatre unes',
      proches: [
        { cle: 'iwac-issue-0001094', quand: '11 décembre 2013, Islam Info (Côte d’Ivoire)', titre: 'Accidents, rackets, corruption : Cheick Boikary Fofana interpelle l’État et les transporteurs' },
        { cle: 'iwac-issue-0000023', quand: 'septembre 2009, La Preuve (Burkina Faso)', titre: 'Inondations à Ouagadougou : une douloureuse épreuve en plein Ramadan' },
        { cle: 'iwac-issue-0000508', quand: 'octobre 2012, ASSALAM (Bénin)', titre: 'Université d’Abomey-Calavi : rentrée universitaire sans issue de secours !' },
        { cle: 'iwac-issue-0000197', quand: '8 mars 2009, Al Maoulid Magazine (Niger)', titre: 'Cinq ans déjà !' },
      ],
      note: 'Ces quatre unes ont été choisies pour la salle. Tous les autres numéros sont dans le meuble, titre par titre.',
      cartel: ['Le présentoir', 'Quatre pays, quatre périodiques.', 'Quels sujets font la une ?'],
      dessin: 'Au bout du meuble des périodiques, face à la porte, un présentoir de bois. Quatre numéros y sont debout, sur deux étages, leur couverture vers qui entre.',
    },
    etabli: {
      nom: 'L’établi de reliure', mention: 'là où les journaux deviennent des volumes',
      html: '<p>Une presse, du fil, de la toile et un pot de colle. Sur l’établi, un volume est cousu et attend sa couverture.</p><p>Relier, c’est garder ensemble ce qui a paru ensemble. Au bout de la rangée du Burkina Faso, contre le mur, des liasses attendent leur tour ; au fond de la salle, personne ne les a encore triées.</p>',
      note: 'Les journaux de l’établi ne sont pas dans la collection.',
      cartel: ['L’établi de reliure', 'Un volume cousu, une presse, de la toile. Rien ici n’est dans la collection.', ''],
      dessin: 'Un établi de bois sous les fenêtres. Une presse de fonte, un pot de colle, des rouleaux de toile de couleur, et un gros paquet de journaux déjà cousus.',
    },
  },

  /** Ce que montre le dessin, de l'entrée. */
  dessin: 'La salle, de l’entrée. À gauche, trois longues rangées de rayonnages d’acier, chargées de volumes de toile couchés les uns sur les autres : la Côte d’Ivoire, le Burkina Faso, le Bénin. Des signets bleus dépassent de leurs tranches. Au milieu, un meuble bas tourné vers la table, où s’alignent vingt-trois couvertures de périodiques islamiques ; à son bout, face à la porte, un présentoir en montre quatre autres. Devant, un chariot chargé de six volumes. À droite, sous des fenêtres hautes, un établi de reliure, une table de lecture et un écran. Au fond, devant un mur vert pâle, l’ordre s’arrête : un comptoir enseveli sous les journaux, des casiers bourrés, des liasses ficelées jusqu’au plafond, des cartons.',

  vrai: [
    'Les titres, les dates, les langues, les signatures, les mots-clés et les résumés : ce sont ceux des notices de la collection.',
    'Sur les documents, tout ce qui se lit. Ce qui est imprimé, c’est la coupure ou la couverture, numérisée ; ce qui est écrit à la main vient de la notice.',
    'Les logos et les couvertures : ce sont ceux que montre la collection. Une couverture garde ses proportions, et n’est jamais étirée.',
    'Les disques et leurs pochettes : ce sont leurs photographies. Une seule n’est pas en ligne ; à sa place, une pochette blanche et un disque hachuré.',
    'Qui a conservé chaque document. La fiche le dit, quand la notice le sait.',
    'Les deux ordres. La personne qui a réuni la collection a travaillé dans des salles très organisées, et dans d’autres qui ne l’étaient pas.',
    'Ce que montrent des photographies prises dans plusieurs salles de la région : les rayonnages d’acier sur rails, les volumes de toile couchés, leur titre écrit au marqueur sur le dos, les casiers bourrés de journaux pliés, les liasses ficelées jusqu’au plafond, les cartons coiffés de papier kraft, le comptoir, le photocopieur, les globes au mur et les fenêtres hautes.',
  ],
  suppose: [
    'La salle elle-même. Elle n’est le portrait d’aucun lieu et réunit en une pièce ce que montrent des photographies de plusieurs villes.',
    'Ce qui est sur papier. Une coupure est dans un volume ou dans une pile quand sa notice ne donne pas d’adresse en ligne. Mais pour 1 761 coupures parues depuis 2001, la notice ne donne pas non plus l’image, ni qui conserve le journal : certaines ont pu être lues en ligne.',
    'Ce qui n’est qu’à l’écran. FasoZine, APA News et l’Agence Bénin Presse y sont en entier, même quand la notice ne donne pas l’adresse : deux agences, et un magazine dont ces textes semblent venir de l’édition en ligne.',
    'Quels titres sont reliés, et lesquels ne le sont pas. Sont reliés ceux dont la collection a beaucoup de coupures : les quotidiens par trimestre, les hebdomadaires par année. Une photographie montre Fraternité Matin relié par quinzaine ; la salle n’y suffirait pas.',
    'Les volumes sans signet : entre la première et la dernière coupure d’un titre, la salle dessine aussi les trimestres dont la collection n’a rien.',
    'La couleur des toiles, l’écriture au marqueur et la place de chaque titre. Sur les photographies, certaines toiles sont bleues ; ici, le bleu est réservé à la collection.',
    'La place des coupures dans leur page, et le format des journaux : les notices de cette salle ne disent pas la page.',
    'Le logo collé sur les volumes. Pour un journal qui a duré, il ne sert qu’à partir de 2000 : avant, il était peut-être différent.',
    'Où attend chaque numéro qui n’est pas relié, l’ordre des piles, et les quatre numéros égarés loin d’elles.',
    'Le meuble des périodiques, et l’ordre de ses piles : par année, le plus récent au-dessus. Chaque titre y a la même largeur, qu’il ait un numéro ou 695. Les proportions des couvertures sont vraies, leur taille ne l’est pas.',
    'Le présentoir. Les quatre unes sont vraies ; c’est la salle qui les a choisies, et mises côte à côte.',
    'Le détail du désordre : une case qui déborde, des registres qui penchent, une pile que quelqu’un a commencé à classer, un carton où un titre se retrouve, un journal gardé sur un dossier de chaise. Ces gestes sont plausibles, mais inventés. Les fiches glissées dans les liasses aussi : elles nomment des titres que la collection n’a pas.',
    'Le chariot et le registre de la table. Personne n’a laissé ces six volumes là ; les coupures du 29 mars 1999, elles, existent.',
    'L’établi de reliure, l’écran, la table et sa lampe ; le carton des DVD, et l’ordre où on les y trouve.',
  ],
  reserve: 'La salle compte 1 138 volumes reliés, dont 209 sans aucune coupure dans la collection. Rien ne dit que tous existent.',
  /** Ce qui n'est pas dans cette salle. */
  manque: [
    'Le Togo, qui a sa propre salle.',
    'L’image de 3 210 coupures sur 6 686, et la couverture de 173 numéros sur 1 417 : elles ne sont pas publiques. Une fiche de carton, ou une feuille à leur nom, porte ce que dit la notice.',
    'Les pages intérieures des numéros complets. La notice les montre, quand elles sont publiques.',
    'Les autres documents, les photographies, les vidéos en ligne et les références bibliographiques de la collection.',
  ],
  /** De quand datent les notices, au pied de la liste. */
  etat: 'état du 29 décembre 2026',
};
