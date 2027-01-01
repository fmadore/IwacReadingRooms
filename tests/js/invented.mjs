// A small invented room, written the way a large one is: tight data, volumes by the year, documents whose image is not public.
// Nothing here exists. The real rooms are read by room.mjs.

export const definition = () => ({
  parties: true, semaine: true, planche: { colonnes: 4, rangs: 2, l: 256, h: 362 },
  titres: [
    { id: 'gazette', nom: 'La Gazette', range: 'relie', unite: 'A', pays: 'Côte d\'Ivoire', public: true, suite: { id: 'courrier', an: 1973 } },
    { id: 'courrier', nom: 'Le Courrier', range: 'relie', pays: 'Côte d\'Ivoire', public: true },
    { id: 'eclair', nom: 'L\'Éclair', range: 'relie', pays: 'Burkina Faso' },
    { id: 'feuille', nom: 'La Feuille', range: 'vrac', pays: 'Benin' },
    { id: 'lumiere-pages', nom: 'La Lumière', range: 'vrac', pays: 'Côte d\'Ivoire' },
  ],
  tas: [{ id: 'vrac-etagere' }],
  periodiques: [
    { id: 'lumiere', nom: 'La Lumière', journal: true, pays: 'Côte d\'Ivoire', l: 29, h: 40 },
    { id: 'etoile', nom: 'L\'Étoile', pays: 'Burkina Faso', l: 21, h: 29.7 },
  ],
  coins: [{ id: 'coin-ecran', liste: 'ecran' }, { id: 'coin-disques', liste: 'dvd' }, { id: 'coin-vitrine' }, { id: 'coin-etabli' }, { id: 'coin-porte', salles: true }],
});

export const words = () => ({
  lieu: 'Une salle inventée', dessin: 'Une salle qui n’existe pas.', seuil: 'Tout ce qui est ici est inventé.', etat: 'Des données inventées.',
  vrai: ['Rien.'], suppose: ['Tout.'], reserve: 'Un essai.', manque: ['Tout le reste.'], deLaPresse: 'd’une presse inventée',
  pays: { Benin: 'Bénin' },
  tas: { 'vrac-etagere': { nom: 'La pile de l’étagère', court: 'Étagère', ou: 'sur l’étagère', ordre: 'du dessus vers le dessous', sens: ['au-dessus', 'en dessous'] } },
  coins: {
    'coin-ecran': { nom: 'L’écran' }, 'coin-disques': { nom: 'Les disques', cartel: ['Les disques', 'Deux disques.', ''], ouvrir: 'Voir les deux disques' }, 'coin-etabli': { nom: 'L’établi', mention: 'une presse et du fil' }, 'coin-porte': { nom: 'La porte', mention: 'vers les autres salles', html: '<p>Elle mène ailleurs.</p>', vers: { autre: { dit: 'Le même jour, à côté', invite: 'À côté, la même fête.', cle: 'iwac-article-9999999', quand: '3 mai 1990', titre: 'La même fête' } } },
    'coin-vitrine': { nom: 'La vitrine', mention: 'deux unes', titreProches: 'Les voici', proches: [{ cle: 'iwac-issue-0000001', quand: '1973', titre: 'L’une' }, { cle: 'iwac-article-0000101', quand: '1980', titre: 'L’autre' }, { cle: 'vrac-etagere', quand: 'À côté', titre: 'Une pile' }] },
  },
});

const day = (from, n) => new Date(Date.parse(from) + n * 86400000).toISOString().slice(0, 10);
/** id, number, date, language, title, authors, subjects, places, pages, image, who kept it */
export const clippings = () => ({
  langues: ['Français', 'Dendi'], auteurs: ['Awa N\'Diaye', 'K. K.'], sujets: ['Pèlerinage', 'Fête de l\'Aïd'], lieux: ['Abidjan', 'Parakou'], sources: ['Bibliothèque d\'essai', 'La Feuille'],
  titres: {
    gazette: [
      [11, 101, '1971-12-31', 0, 'Le dernier jour de l\'année', [0], [1], [0], [], 0, 0],
      [12, 102, '1971', 0, 'Sans mois', [], [], [], [], 0, -1],
      [13, 103, '1972-02-29', 0, 'Un jour de plus', [], [0], [0], [4], [[1, 20.5, 14.1]]],
    ],
    courrier: [
      [21, 201, '1973-03-31', 0, 'Fin mars', [1], [0], [0], [3], [[1, 12, 30]], 0],
      [22, 202, '1973-04-01', 0, 'Début avril', [], [0], [0], [], 1, 0],
      [23, 203, '1973-04-08', 0, 'Une semaine après', [], [0], [0], [], 0, 0],
      [24, 204, '1973-04-08', 0, 'Le même jour', [], [], [0], [], 0, 0],
    ],
    eclair: [[31, 301, '1973-04-03', 0, 'Deux jours plus tard', [], [0], [], [], 1, -1], [32, 302, '1973-04-07', 0, 'Six jours plus tard', [], [0], [], [], 1, -1], [33, 303, '1973-04-09', 0, 'Huit jours plus tard', [], [], [], [], 1, -1]],
    feuille: [[41, 401, '1973-03-28', 1, 'Yaasi kpaaru', [], [], [1], [], 0, 1]],
    'lumiere-pages': [[51, 501, '1973-04', 0, 'Une page', [], [], [], [], 0, -1], [52, 502, '1973-04-01', 0, 'Le même jour, ailleurs', [], [], [], [], 1, -1]],
  },
});
/** id, number, date, printed number, pages, who kept it, language, has a cover, place on the sheet, headline */
export const issues = () => ({
  langues: ['Français', 'Arabe'], sources: ['Awa N\'Diaye', 'Bibliothèque d\'essai'],
  titres: {
    lumiere: [...Array.from({ length: 60 }, (_, i) => [1000 + i, i + 1, day('1973-04-06', 7 * i), String(i + 1), 8, i % 3 ? 0 : 1, 0, 1, -1, i ? '' : 'L\'entraide d\'abord']), [1100, 99, '1973-04-06', '0', 4, 0, 0, 1, -1]],
    etoile: [[2002, 2, '1974-05/1974-06', '3|4', 16, -1, 0, 1, -1], [2001, 3, '1973', '', 12, 0, 1, 0, -1], [2003, 4, '1974-12-30/1975-01-07', '5', 16, 0, 0, 1, -1]],
  },
});
export const piles = () => ({ 'vrac-etagere': ['iwac-article-0000401', 'iwac-article-0000501', 'iwac-article-0000502'] });
export const corners = () => ({ ecran: [['Agence d\'essai', 'Burkina Faso', 1148, 2013, 2026], ['La Feuille', 'Benin', 12, 2015, 2015]], dvd: [[15850, 'iwac-video-0000001', 'Un sermon', '2009-06-13', 573, 'ha', 6], [15851, 'iwac-video-0000002', 'Un autre', '', 0, '', -1]] });
