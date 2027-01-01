// Les mots de la salle du Togo, en français. Mêmes clés que mots.en.js : tests/js/words.test.mjs le vérifie.
// Les textes notés « html » sont écrits ici, et entrent tels quels dans la page ; tout ce qui vient d'une notice est échappé par app.js.

export default {
  lieu: 'Une salle de lecture au Togo',
  /** Les quatre façons d'être rangé, telles que la liste les nomme. */
  rayons: { relie: 'Relié : la presse d’État', vrac: 'Pêle-mêle : la presse privée', entier: 'En entier : les périodiques islamiques', absent: 'Hors collection' },
  /** « 8 numéros de la presse privée » */
  deLaPresse: 'de la presse privée',
  /** « La collection en a 444, venues d'une bibliothèque de Berlin. » */
  origineAilleurs: 'venues d’une bibliothèque de Berlin',

  /** ou : « Un numéro posé sur la chaise » ; ordre : « les voici de l'avant vers le fond » ; sens : le voisin de chaque côté ; pas : sur les boutons. */
  tas: {
    'vrac-carton': { nom: 'Le carton au pied du meuble', court: 'Le carton', ou: 'dans le carton, au pied du meuble', ordre: 'de l’avant vers le fond', sens: ['devant', 'derrière'], pas: ['de devant', 'de derrière'] },
    'vrac-sol': { nom: 'La pile tombée par terre', court: 'La pile par terre', ou: 'par terre, dans la pile tombée', ordre: 'du dessus vers le dessous', sens: ['au-dessus', 'en dessous'], pas: ['du dessus', 'du dessous'] },
    'vrac-chaise': { nom: 'La pile sur la chaise', court: 'La chaise', ou: 'sur la chaise', ordre: 'du dessus vers le dessous', sens: ['au-dessus', 'en dessous'], pas: ['du dessus', 'du dessous'] },
    'vrac-tri': { nom: 'Un numéro sur la table de tri', court: 'La table de tri', ou: 'sur la table de tri, près de la porte' },
    'vrac-travee': { nom: 'Un numéro au fond d’une travée', court: 'Le fond de la travée', ou: 'au fond de la deuxième travée, sur des paquets' },
    'vrac-acier': { nom: 'Un numéro derrière le rayonnage d’acier', court: 'Derrière le rayonnage', ou: 'derrière le rayonnage d’acier, sur des paquets' },
  },

  /** lieu : l'endroit ; ou : dans une phrase ; mention : à côté du nom, dans la liste ; genre : « d'un périodique islamique » ; du : « la une du Rendez-Vous » ;
   *  cartel : [titre, ce que c'est, ce que l'on peut faire] ; dessin : ce que montre l'image ; intro, note : la fiche. */
  periodiques: {
    carton: {
      lieu: 'Le carton « Doubles »', ou: 'dans le carton marqué « Doubles »', mention: 'un carton marqué « Doubles », 2013', genre: 'd’un périodique islamique', du: 'du Rendez-Vous',
      intro: (n, debut, fin) => `${n} numéros complets d’un périodique islamique, du ${debut} au ${fin}.`,
      note: 'Les numéros 185, 198 et 199 ne sont pas dans la collection. Elle n’a pas non plus de coupure de la presse togolaise pour 2013 : ces quinze numéros sont les seuls périodiques togolais qu’elle garde de cette année-là.',
      cartel: ['Le Rendez-Vous, 2013', (n) => `${n} numéros complets d’un périodique islamique, dans un carton marqué « Doubles ».`, 'Prenez une chemise, ou un journal déjà sorti.'],
      dessin: 'Un carton ouvert, vu de près. Dix chemises à onglet bleu, numérotées, avec le haut de leur une. Cinq journaux en sont sortis : trois dépliés au fond du carton, deux posés sur le paquet d’à côté, un signet bleu à chacun.',
    },
    presentoir: {
      lieu: 'Le présentoir', ou: 'sur le présentoir, près du carton « Doubles »', mention: 'un présentoir, de 2015 à 2018', genre: 'd’un magazine islamique', du: 'du Pacific',
      intro: (n) => `${n} numéros complets d’un magazine islamique, d’avril 2015 à septembre 2018.`,
      note: 'Les numéros 3 à 5 et 8 à 10 ne sont pas dans la collection, et celui d’août 2018 ne porte pas de numéro. Ces magazines viennent d’une collection personnelle, pas de la bibliothèque où ont été trouvés les journaux de cette salle ; le présentoir est imaginé.',
      cartel: ['Le Pacific, de 2015 à 2018', (n) => `${n} numéros complets d’un magazine islamique, venus d’une collection personnelle. Le présentoir est imaginé.`, 'Prenez-en un.'],
      dessin: 'Un présentoir de bois, à trois tablettes. Six magazines s’y appuient, la une vers vous, un signet bleu à chacun.',
    },
  },

  /** Des endroits sans coupure. fiches : ce qu'on y lit ; proches : où aller ensuite. */
  coins: {
    etagere: {
      nom: 'L’étagère aux fiches', mention: 'des journaux de 1992 à 2001',
      html: `<p>Ces journaux ne sont pas reliés. Dans les piles, quelqu’un a glissé des fiches de couleur, avec un titre et une année : de quoi s’y retrouver sans catalogue.</p>
      <p>Dans cette salle, la collection fait de même avec ses signets bleus. Elle n’a aucune coupure des titres de cette étagère.</p>`,
      titreFiches: 'Ce qu’on lit sur les fiches',
      fiches: [['Carrefour', '1992 à 1995, 1996, 1997, 1998, 2001'], ['Combat du Peuple', '2001'], ['L’Aurore', '2000'], ['Motion', '1994'], ['N. Echo', '1997, 1999, 2000, 2001'], ['Regard', '2000, 2001'], ['Reporter', '2001']],
      note: 'Titres et années lus sur des photographies, tels qu’ils sont écrits. D’autres fiches attendent sur la table de tri, près de la porte.',
      titreProches: 'Tout près',
      proches: [{ cle: 'vrac-acier', quand: 'Derrière cette étagère', titre: 'Un numéro d’Atopani Express' }, { cle: 'vrac-tri', quand: 'Sur la table de tri', titre: 'Un numéro du Démocrate' }],
      cartel: ['L’étagère aux fiches', 'Des journaux en piles, triés par des fiches jaunes, roses et blanches. Aucune n’est bleue : la collection n’en a rien retenu.', ''],
      dessin: 'Une étagère d’acier chargée de journaux en piles. Des fiches jaunes, roses et blanches en pendent, avec des titres et des années écrits à la main.',
    },
  },

  /** Les papiers qui se lisent. bulle : ce que dit le pointeur ; dessin : ajouté à la description de l'endroit. */
  papiers: {
    lacune: { bulle: ({ de, a }) => [`Une fiche : Berlin, ${de}–${a}`, 'là où les volumes s’interrompent'], dessin: 'Sur la tablette du haut, entre deux volumes, pend une fiche : Berlin, 1971–99.' },
    dates: {
      bulle: () => ['Une note', 'trois dates écrites à la main'], dessin: 'À côté, une note porte trois dates.',
      titre: 'Une note, à côté', html: (dates) => `Trois dates écrites à la main, sans un mot : ${dates}. Rien ne dit qui les a notées, ni pourquoi.`,
    },
  },

  /** Des notes attachées à un titre relié. */
  notes: {
    'togo-presse': {
      titre: 'Pourquoi les traits se déplacent d’une année à l’autre',
      html: `<p>Quatre coupures de cette salle sur dix datent du mois de Ramadan, de la fin du jeûne ou des jours de la Tabaski. Ces fêtes suivent le calendrier lunaire : elles avancent d’environ onze jours par an.</p>
        <p>Autour de la Tabaski, les coupures sont en décembre en 2008, en novembre en 2011, en septembre en 2015 et en 2016.</p>`,
    },
  },

  /** Pourquoi une coupure n'a pas de résumé ici. */
  sansResume: { 'iwac-article-0012391': 'Pas de résumé ici : celui de la notice décrit un autre article. Il est à corriger dans la collection.' },

  /** Ce que montre le dessin, de l'entrée. */
  dessin: 'La salle. À gauche, des meubles de bois chargés de volumes reliés et de paquets ficelés. Au pied du premier, un carton de journaux ; plus loin, une pile sur une chaise et une autre tombée par terre. À droite, un carton ouvert, plein de chemises à onglet bleu, d’où dépassent des unes de journaux ; derrière lui, un présentoir de bois où s’appuient six magazines ; plus loin, une étagère d’acier où des fiches de couleur dépassent des piles. Au fond, une table de lecture sous une fenêtre à lames. Derrière vous, la porte et une table de tri.',

  vrai: [
    'Les titres, les dates, les numéros de page, les langues, les signatures, les mots-clés et les résumés : ce sont ceux des notices de la collection.',
    'Sur les journaux, tout ce qui se lit. Ce qui est imprimé, c’est la coupure ; la date et le numéro de page en haut des pages de Togo-Presse, et ce qui est écrit à la main, viennent de la notice.',
    'La page où l’on trouve chaque coupure. Quand Togo-Presse en a plusieurs le même jour, on les voit ensemble.',
    'Les coupures, les unes du Rendez-Vous et les couvertures du Pacific : ce sont les images de la collection, redressées et nettoyées. Sur les unes du Rendez-Vous, le texte du cachet qui dit où elles sont conservées a été estompé ; la notice montre l’original.',
    'Le logo de Togo-Presse, qui est celui que montre la collection.',
    'Le rangement : la presse d’État reliée, la presse privée pêle-mêle. C’est ainsi que les a trouvées la personne qui a réuni la collection.',
    'Ce que montrent des photographies prises sur place : l’enfilade de meubles, les étiquettes collées, les paquets ficelés, les volumes reliés, les cartons, dont l’un marqué « Doubles », les fenêtres à lames, leurs grilles, le rideau et la cour, la relieuse, la tour de volumes et l’étagère aux fiches. Les titres et les années des étiquettes et des fiches y ont été lus, sauf pour Togo-Presse : son étiquette donne les années présentes dans la collection.',
  ],
  suppose: [
    'La courbure des dos et le décalage des cahiers à l’intérieur des volumes reliés.',
    'La salle elle-même, qui n’est le portrait d’aucun lieu et réunit en une pièce ce que montrent plusieurs photographies.',
    'La place des coupures dans leur page, et le format des journaux. La taille des coupures de Togo-Presse est calculée d’après leurs colonnes : le journal en a six par page. Les hachures tiennent la place de ce que la collection n’a pas.',
    'La presse privée pliée à la page de la coupure, et les bandes de papier qui portent le nom et la date.',
    'L’épaisseur des journaux dans le carton et sur la chaise, et la façon dont les feuillets débordent de la pile.',
    'Le logo de Togo-Presse sur tous les volumes à partir de 2000. Sur ceux de 1970, le nom est composé : ce logo-là était peut-être différent.',
    'Togo-Presse relié par trimestre, la place et la couleur des volumes, et les trois journaux d’avril 2017 qui attendent d’être reliés.',
    'Les endroits où attend la presse privée, l’ordre des piles et les trois numéros perdus loin d’elles.',
    'Les chemises à onglet bleu du Rendez-Vous et les cinq numéros qui en sont sortis ; le présentoir du Pacific et les vieilles revues posées dessus.',
    'La place des étiquettes et de ce qui est écrit à la craie, et la couleur des fiches. Sur les photographies, certaines sont bleues ; ici, le bleu est réservé à la collection.',
    'L’état des murs, l’entrée, la porte, les classeurs et leurs lettres, la table de tri et la note posée dessus, la table de lecture et sa lampe.',
    'Les photocopies posées sur votre table quand vous mettez de côté une coupure de Togo-Presse : le volume, lui, retourne à sa place.',
    'La fiche « Berlin » entre les volumes de 1970 et de 2000. Les coupures de ces années-là, elles, sont bien dans la collection.',
  ],
  reserve: 'Un trimestre de Togo-Presse sans aucune coupure n’est pas dessiné. Il existe peut-être.',
  /** Ce qui n'est pas dans cette salle. */
  manque: [
    'Pour le Togo, la collection compte 1 613 coupures et 84 numéros de périodiques islamiques. Cette salle n’en montre que la part réunie dans une même bibliothèque, au Togo, et les six numéros du Pacific, qui viennent d’une collection personnelle.',
    'Les autres coupures viennent de la Bibliothèque d’État de Berlin (981), de la Wayback Machine (299) et de la Bibliothèque du Congrès (4). Les 63 autres numéros viennent d’une collection personnelle. La notice de chaque document dit d’où il vient.',
  ],
  /** De quand datent les notices, au pied de la liste. */
  etat: 'état du 22 décembre 2026',
};
