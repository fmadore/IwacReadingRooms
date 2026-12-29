// La salle du Togo : ce qui lui est propre, en données puis en mots. Le moteur (asset/js) n'en sait rien d'avance.
// Ce fichier se suffit à lui-même : il est chargé quand la salle s'ouvre, et n'importe rien. Voir docs/ROOMS.md.
//
// Ce qui se dessine dans la salle (étiquettes, dates, craie) reste dans la langue des journaux. Les mots de la page sont dans mots.fr.js et mots.en.js.

const cour = {
  // Ce que l'on voit par les fenêtres : une cour, un mur usé, du maïs. Peint en petit, donc flou : l'œil est réglé sur la salle.
  x: [-640, 640], y: [-190, 470], loin: 460, // ce que couvre la peinture, au pied du mur d'en face, et à quelle distance (centimètres)
  peindre(x, L, H, r) {
    const k = L / (cour.x[1] - cour.x[0]), X = (v) => (v - cour.x[0]) * k, Y = (v) => H - (v - cour.y[0]) * k;
    const tache = (cx, cy, a, b, t, o) => { x.save(); x.translate(cx, cy); x.scale(a, b); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${t},${o})`); g.addColorStop(1, `rgba(${t},0)`); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
    const haut = Y(228), pied = Y(0);
    // le ciel, et des feuillages derrière le mur
    x.fillStyle = '#eef3f4'; x.fillRect(0, 0, L, haut + 2);
    for (let i = 0; i < 70; i++) { const p = r(); tache(L * (0.52 + 0.48 * p), haut - r() * 74 * (0.35 + p), 16 + 26 * r(), 9 + 13 * r(), r() < 0.5 ? '122,142,98' : '92,116,78', 0.42); }
    // le mur d'enceinte : enduit blanchi, coulures, plaques tombées, une lézarde
    const g = x.createLinearGradient(0, haut, 0, pied); g.addColorStop(0, '#d9d6cb'); g.addColorStop(0.55, '#c3beb0'); g.addColorStop(1, '#8f897b');
    x.fillStyle = g; x.fillRect(0, haut, L, pied - haut); x.fillStyle = '#a8a294'; x.fillRect(0, haut, L, 3);
    for (let i = 0; i < 46; i++) tache(r() * L, haut + (pied - haut) * r(), 14 + 50 * r(), 8 + 26 * r(), r() < 0.55 ? '236,233,224' : '132,124,108', 0.30);
    for (let i = 0; i < 40; i++) tache(r() * L, haut + 6 + 34 * r(), 2 + 4 * r(), 18 + 44 * r(), '88,84,74', 0.34);
    x.strokeStyle = 'rgba(70,64,54,.75)'; x.lineWidth = 1.5; x.beginPath(); let px = L * 0.61; x.moveTo(px, haut); for (let y = haut; y < pied; y += 9) { px += (r() - 0.45) * 7; x.lineTo(px, y); } x.stroke();
    // le sol : sable clair, gravats au pied du mur
    const s = x.createLinearGradient(0, pied, 0, H); s.addColorStop(0, '#a3937a'); s.addColorStop(0.3, '#c9b797'); s.addColorStop(1, '#dccbab');
    x.fillStyle = s; x.fillRect(0, pied, L, H - pied);
    for (let i = 0; i < 260; i++) { const y = pied - 3 + 20 * r() * r(); x.fillStyle = ['#6f675a', '#d8d2c2', '#8d7f69', '#b4a68c'][Math.floor(r() * 4)]; x.globalAlpha = 0.7; x.fillRect(r() * L, y, 2 + 5 * r(), 1 + 2.4 * r()); } x.globalAlpha = 1;
    for (let i = 0; i < 26; i++) tache(r() * L, pied + (H - pied) * (0.15 + 0.85 * r()), 30 + 60 * r(), 5 + 9 * r(), r() < 0.5 ? '148,130,104' : '235,222,196', 0.35);
    // le maïs, à gauche
    const feuille = (bx, by, a, l, e, t) => { x.save(); x.translate(bx, by); x.rotate(a); x.fillStyle = t; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.35, -e - l * 0.16, l * 0.75, -e * 0.4 - l * 0.05, l, l * 0.24); x.bezierCurveTo(l * 0.7, l * 0.06, l * 0.35, e * 0.6 - l * 0.1, 0, 0); x.fill(); x.restore(); };
    const verts = ['#5f8240', '#7a9a52', '#93ad66', '#4d6c38', '#a7b478', '#b9a868'];
    for (let i = 0; i < 26; i++) {
      const bx = X(-470 + 400 * r()), pi = pied + 4 + 24 * r(), ht = (150 + 110 * r()) * k * 1.12;
      x.strokeStyle = '#6d8648'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(bx, pi); x.lineTo(bx + (r() - 0.5) * 10, pi - ht); x.stroke();
      for (let j = 0; j < 9; j++) { const d = j % 2 ? 1 : -1, y = pi - ht * (0.18 + 0.09 * j); x.save(); x.translate(bx, y); x.scale(d, 1); feuille(0, 0, -0.75 + 0.55 * r(), (24 + 26 * r()) * 0.95, 2.4 + 2.2 * r(), verts[Math.floor(r() * verts.length)]); x.restore(); }
    }
    for (let i = 0; i < 40; i++) tache(X(-420 + 420 * r()), pied + 12 + 34 * r(), 8 + 14 * r(), 4 + 7 * r(), r() < 0.6 ? '104,140,70' : '150,160,92', 0.55);
  },
};

export default {
  id: 'togo',

  // ---------------------------------------------------------------- ce qui s'y trouve

  /** range : « relie », en volumes par trimestre ; « vrac », quelques numéros mêlés ; « absent », un titre que la salle contient mais dont la collection n'a rien retenu.
   *  journal : son nom dans les notices, s'il s'écrit autrement. annees : relevé sur les étiquettes photographiées. droits : la déclaration de rightsstatements.org. */
  titres: [
    { id: 'togo-presse', nom: 'Togo-Presse', range: 'relie', droits: 'InC-EDU' },
    { id: 'la-lettre-de-tchaoudjo', nom: 'La Lettre de Tchaoudjo', range: 'vrac', droits: 'InC-RUU' },
    { id: 'forum-hebdo', nom: 'Forum Hebdo', range: 'vrac', droits: 'InC-RUU' },
    { id: 'l-eveil-du-peuple', nom: 'L’éveil du Peuple', journal: 'L\'éveil du Peuple', range: 'vrac', droits: 'InC-RUU' },
    { id: 'courrier-du-golfe', nom: 'Courrier du Golfe', range: 'vrac', droits: 'InC-RUU' },
    { id: 'atopani-express', nom: 'Atopani Express', range: 'vrac', droits: 'InC-RUU' },
    { id: 'le-democrate', nom: 'Le Démocrate', range: 'vrac', droits: 'InC-RUU' },
    { id: 'lexpress', nom: 'L’Express', range: 'absent', annees: '1963/70/71/72/73/74/75/76/77/78/79/80/86/99/2000/01/02/08' },
    { id: 'le-point', nom: 'Le Point', range: 'absent', annees: '1974/76/83/84/85/86/88/89/90/91/93/98/99/2000/01/02/03/05/07/08' },
  ],
  /** Où attend la presse en vrac, du plus proche au plus éloigné. isole : un seul numéro, que le dessin ne montre qu'à celui qui marche. souleve : on le tire vers le haut. */
  tas: [
    { id: 'vrac-carton', souleve: true }, { id: 'vrac-sol' }, { id: 'vrac-chaise' },
    { id: 'vrac-tri', isole: true }, { id: 'vrac-travee', isole: true }, { id: 'vrac-acier', isole: true },
  ],
  /** Les périodiques dont la collection garde des numéros entiers. l, h : une page, en centimètres. arret : d'où on les regarde (data/stops.json).
   *  journal : il a une une, et non une couverture. chemise : il se range dans des chemises. rebord : on le prend par-dessus un rebord. glace : son papier brille. cachet : estompé sur sa une (sources.json). */
  periodiques: [
    { id: 'carton', arret: 'rendez-vous', nom: 'Le Rendez-Vous', l: 29.7, h: 42, journal: true, chemise: true, cachet: true, droits: 'InC-EDU' },
    { id: 'presentoir', arret: 'le-pacific', nom: 'Le Pacific', l: 21, h: 29.7, rebord: true, glace: true, droits: 'InC-EDU' },
  ],
  /** Des endroits sans coupure, où l'on s'arrête quand même. zone : le meuble, en centimètres. */
  coins: [{ id: 'etagere', zone: { x: [44, 1e4], y: [8, 1e4], z: [-378, -318] } }],
  /** Les papiers qui se lisent dans la salle ; chacun ouvre la fiche de l'endroit où il est. */
  papiers: { lacune: 'togo-presse', dates: 'vrac-tri' },
  /** Les trois jours écrits sur la note de la table de tri. */
  dates: [[1970, 5, 5], [2011, 11, 8], [2015, 9, 28]],
  /** Ce que la collection a de ces titres pour les années absentes de cette salle. Compté dans le jeu de données public du 22 décembre 2026.
   *  Rien pour 2010, 2013 et 2014, d'où qu'elles viennent. */
  ailleurs: { 'togo-presse': [{ de: 1971, a: 1999, n: 444 }, { de: 2002, a: 2002, n: 48 }, { de: 2004, a: 2004, n: 64 }] },
  /** Les logos que montre la collection. page : à partir de quelle année il sert d'en-tête ; sur ce que la collection garde de 1970, tout est noir, le nom reste donc composé. */
  logos: {
    'Togo-Presse': { f: 'logos/togo-presse.webp', l: 924, h: 280, page: 2000 },
    'Le Rendez-Vous': { f: 'logos/le-rendez-vous.webp', l: 643, h: 252 },
    'Le Pacific': { f: 'logos/le-pacific.webp', l: 390, h: 390 },
  },
  /** Toutes les unes en petit, sur une seule image (img/unes.webp), dans l'ordre de issues.json. */
  planche: { colonnes: 8, rangs: 3, l: 256, h: 362 },

  // ---------------------------------------------------------------- comment sont faits les journaux

  /** Une page du journal relié, en centimètres. haut, bas : ce qui s'imprime ; une : sous le titre du journal, à la première page ; n colonnes au pas de « col », séparées par « g ». */
  page: { l: 29, marge: 1.5, haut: 2.7, une: 8.2, bas: 39.8, n: 6, col: 4.42, g: 0.5 },
  /** Une page de la presse en vrac : la taille est supposée. */
  format: { l: 29, h: 41 },
  /** La manière de chaque journal, inventée, mais tenue d'une page à l'autre. Celle du premier suit ses coupures : six colonnes, un interligne de 4,2 mm, des titres centrés.
   *  n : colonnes ; corps : du texte, en centimètres ; haut : titres en capitales ; centre : titres centrés ; filet : traits entre les colonnes ; cadre : part d'articles encadrés ; trait : un trait au-dessus de chaque article. */
  journaux: {
    'Togo-Presse': { n: 6, corps: 0.35, centre: true, cadre: 0.14, inter: 0.35, gouttiere: 0.5 },
    'La Lettre de Tchaoudjo': { n: 3, corps: 0.36, cadre: 0.3, gouttiere: 1.0 },
    'Forum Hebdo': { n: 5, corps: 0.31, haut: true, filet: 0.4, cadre: 0.22, inter: 0.8 },
    'L\'éveil du Peuple': { n: 4, corps: 0.33, haut: true, cadre: 0.18, trait: true },
    'Courrier du Golfe': { n: 4, corps: 0.33, centre: true, filet: 0.25, cadre: 0.1 },
    'Atopani Express': { n: 5, corps: 0.31, haut: true, cadre: 0.4, inter: 0.6 },
    'Le Démocrate': { n: 4, corps: 0.33, filet: 0.3, cadre: 0.14 },
  },
  /** Des étiquettes photographiées, avec leurs titres et leurs années : titre, années, titre, années… */
  etiquettes: {
    marches: ['L’Autre Afrique', '1998/99/01/02', 'Marchés tropicaux et méditerranéens', '1967/68/69/70/75/76/77/85/86/87/88/89/90/91/92/93/2007/08'],
    autre: ['Africa', '1961/62/63/65/66/67/68/69/70/71/72/73/74/75/76/77/78/80/81/82/83/84/85/86/87/88/89/90/93/94'],
  },

  // ---------------------------------------------------------------- la pièce : ce que le dessin doit en savoir

  /** Où se pose un document : le milieu du bord de la table, côté lecteur (centimètres). */
  poste: { x: 19, y: 76, z: -515 },
  /** La place libre sur la table, comptée depuis ce point : là où l'on étale ce que l'on met de côté. x : entre les volumes empilés, à gauche, et le crayon ; fond : entre les volumes et le pied de la lampe, tant que l'on n'a pas dépassé devant ;
   *  z : du mur au bord de la table. bout : où finit la table ; une pile peut y aller, posée sur le crayon (epais). */
  plateau: { x: [-46, 67], fond: [-46, 47], devant: -15, z: [-41, 41], bout: 82, epais: 0.8 },
  /** Les meubles que l'on désigne d'un clic : [titre, z du fond, z de l'avant], à gauche de l'allée. */
  meubles: { x: -90, liste: [['titre-togo-presse', -92, -36], ['titre-lexpress', -228, -170], ['titre-le-point', -364, -304]] },
  interrupteur: { x: -6, y: 118, z: 288, r: 9 },
  cour,
  /** D'où est pris ce que renvoient les surfaces satinées : le milieu de l'allée. */
  reflets: [10, 125, -40],
  /** Les quatre tubes du plafond, de la porte à la fenêtre : où passe la limite entre deux (z, en centimètres). */
  neons: [60, -180, -410],
  /** allume : quels tubes le sont ; oeil : de combien l'œil s'ouvre à chaque arrêt. Le reste vient du moteur (scene.js), et peut s'écrire ici aussi. */
  ambiances: {
    jour: { allume: [0, 0, 1, 0], oeil: { 'titre-togo-presse': 1.12, 'titre-lexpress': 1.42, 'titre-le-point': 1.52, 'vrac-chaise': 1.3, 'vrac-sol': 1.45, 'vrac-travee': 2.1, 'vrac-acier': 1.9, 'vrac-tri': 1.45, 'le-pacific': 1.9 } },
    nuit: { allume: [1, 0, 1, 0], oeil: { table: 0.32, 'titre-togo-presse': 1.5, 'rendez-vous': 1.12, 'titre-lexpress': 1.12, 'titre-le-point': 1.45, 'vrac-carton': 1.12, 'vrac-chaise': 1.15, 'vrac-sol': 1.12, 'vrac-tri': 1.15, 'vrac-travee': 2.0, 'vrac-acier': 1.9 } },
  },
  /** Ce qu'il faut recevoir pour dessiner, en octets : formes, lumière, matières, images. tests/js/rooms.test.mjs le recompte. */
  poids: { jour: 5630101, nuit: 5618747 },

};
