// La grande salle : ce qui lui est propre, en données puis en mots. Le moteur (asset/js) n'en sait rien d'avance.
// Elle n'existe dans aucune ville. Elle réunit les documents de cinq pays et deux façons de les garder : très bien rangés, ou pas rangés du tout.
// Ce fichier se suffit à lui-même : il est chargé quand la salle s'ouvre, et n'importe rien. Voir docs/ROOMS.md.
//
// Les documents sont dans data/, écrits par tools/workshop/grande_salle/donnees.py ; leur place, par monter.py. Les identifiants sont ceux de titres.py.

const CI = 'Côte d\'Ivoire', BF = 'Burkina Faso', BJ = 'Benin', NE = 'Niger'; // comme dans les notices ; mots.*.js dit comment les écrire

export default {
  id: 'grande-salle',

  // ---------------------------------------------------------------- ce qui s'y trouve

  /** range : « relie », en volumes ; « vrac », quelques numéros mêlés à d'autres titres. unite : « A », un volume par an ; sinon, un par trimestre.
   *  journal : son nom dans les notices, quand il s'écrit autrement. public : la presse d'État. islamique : des pages d'un périodique dont la salle a aussi des numéros entiers.
   *  suite : le même journal, sous le nom qu'il a pris ensuite ; an, quand les coupures passent de l'un à l'autre la même année. droits : la déclaration de rightsstatements.org, quand elle précise. */
  titres: [
    { id: 'fraternite-matin', nom: 'Fraternité Matin', range: 'relie', pays: CI, public: true },
    { id: 'fraternite-hebdo', nom: 'Fraternité Hebdo', range: 'relie', unite: 'A', pays: CI, public: true },
    { id: 'ivoire-dimanche', nom: 'Ivoire Dimanche', range: 'relie', unite: 'A', pays: CI, public: true },
    { id: 'le-jour', nom: 'Le Jour', range: 'relie', pays: CI, suite: { id: 'le-jour-plus', an: 2003 }, droits: 'InC-EDU' },
    { id: 'le-jour-plus', nom: 'Le Jour Plus', range: 'relie', pays: CI, droits: 'InC-EDU' },
    { id: 'le-patriote', nom: 'Le Patriote', range: 'relie', pays: CI, droits: 'InC-EDU' },
    { id: 'la-voie', nom: 'La Voie', range: 'relie', pays: CI, suite: 'notre-voie', droits: 'InC-EDU' },
    { id: 'notre-voie', nom: 'Notre Voie', range: 'relie', pays: CI, droits: 'InC-EDU' },
    { id: 'nord-sud', nom: 'Nord-Sud', range: 'vrac', pays: CI },
    { id: 'le-temps', nom: 'Le Temps', range: 'vrac', pays: CI },
    { id: 'l-alternative', nom: 'L’Alternative', journal: 'L\'Alternative', range: 'vrac', pays: CI },
    { id: 'le-nouvel-horizon', nom: 'Le Nouvel Horizon', range: 'vrac', pays: CI, droits: 'InC-EDU' },
    { id: 'l-inter', nom: 'L’Inter', journal: 'L\'Inter', range: 'vrac', pays: CI },
    { id: 'notre-temps', nom: 'Notre Temps', range: 'vrac', pays: CI, droits: 'InC-RUU' },
    { id: 'plume-libre-pages', nom: 'Plume Libre', range: 'vrac', pays: CI, islamique: true, droits: 'InC-EDU' },
    { id: 'alif-pages', nom: 'Alif', range: 'vrac', pays: CI, islamique: true, droits: 'InC-RUU' },

    { id: 'carrefour-africain', nom: 'Carrefour africain', range: 'relie', unite: 'A', pays: BF, public: true, droits: 'InC-EDU' },
    { id: 'sidwaya', nom: 'Sidwaya', range: 'relie', pays: BF, public: true, droits: 'InC-EDU' },
    { id: 'l-observateur', nom: 'L’Observateur', journal: 'L\'Observateur', range: 'relie', pays: BF, suite: 'l-observateur-paalga', droits: 'InC-EDU' },
    { id: 'l-observateur-paalga', nom: 'L’Observateur Paalga', journal: 'L\'Observateur Paalga', range: 'relie', pays: BF, droits: 'InC-EDU' },
    { id: 'le-pays', nom: 'Le Pays', range: 'relie', pays: BF, droits: 'InC-EDU' },
    { id: 'l-evenement', nom: 'L’Evénement', journal: 'L\'Evénement', range: 'vrac', pays: BF },
    { id: 'san-finna', nom: 'San Finna', range: 'vrac', pays: BF, droits: 'InC-RUU' },
    { id: 'mutations', nom: 'Mutations', range: 'vrac', pays: BF, droits: 'InC-EDU' },
    { id: 'l-appel-pages', nom: 'L’Appel', journal: 'L\'Appel', range: 'vrac', pays: BF, islamique: true, droits: 'InC-EDU' },

    { id: 'daho-express', nom: 'Daho-Express', range: 'relie', pays: BJ, public: true, suite: { id: 'ehuzu', an: 1975 }, droits: 'InC-EDU' },
    { id: 'ehuzu', nom: 'Ehuzu', range: 'relie', pays: BJ, public: true, suite: { id: 'la-nation', an: 1990 }, droits: 'InC-EDU' },
    { id: 'la-nation', nom: 'La Nation', range: 'relie', pays: BJ, public: true, droits: 'InC-EDU' },
    { id: 'fraternite', nom: 'Fraternité', range: 'vrac', pays: BJ },
  ],
  /** Où attend ce qui n'est pas rangé, de l'entrée vers le fond. isole : un seul numéro, que le dessin ne montre qu'à celui qui marche. souleve : on le tire vers le haut. */
  tas: [
    { id: 'vrac-chariot', isole: true }, { id: 'vrac-meuble' }, { id: 'vrac-comptoir' }, { id: 'vrac-sol', isole: true }, { id: 'vrac-carton', souleve: true }, { id: 'vrac-liasses' },
    { id: 'vrac-casiers-gauche' }, { id: 'vrac-casiers-milieu' }, { id: 'vrac-casiers-droite' }, { id: 'vrac-chaise' }, { id: 'vrac-copieur', isole: true }, { id: 'vrac-porte', isole: true },
  ],
  /** Le meuble des périodiques, de l'entrée vers le fond : des numéros entiers, une façade de même largeur pour chaque titre. l, h : une page, en centimètres ; les proportions sont
   *  la médiane de leurs couvertures, la taille est supposée. arret : d'où on les regarde (data/stops.json). journal : il a une une, et non une couverture. */
  periodiques: [
    { id: 'islam-info', arret: 'pupitre-islam-info', nom: 'Islam Info', l: 27, h: 35.5, journal: true, pays: CI, droits: 'InC-EDU' },
    { id: 'al-azan', arret: 'pupitre-al-azan', nom: 'Al-Azan', l: 20.7, h: 29.7, pays: CI, droits: 'InC-EDU' },
    { id: 'plume-libre', arret: 'pupitre-plume-libre', nom: 'Plume Libre', l: 27, h: 35.6, journal: true, pays: CI, droits: 'InC-EDU' },
    { id: 'al-minbar', arret: 'pupitre-al-minbar', nom: 'Al Minbar', l: 21, h: 29.7, pays: CI, droits: 'InC-EDU' },
    { id: 'alif', arret: 'pupitre-alif', nom: 'Alif', l: 27, h: 36.1, journal: true, pays: CI, droits: 'InC-RUU' },
    { id: 'ajmci-infos', arret: 'pupitre-ajmci-infos', nom: 'AJMCI Infos', l: 21, h: 29.7, pays: CI, droits: 'InC-EDU' },
    { id: 'al-muwassat-info', arret: 'pupitre-al-muwassat-info', nom: 'Al Muwassat Info', l: 21, h: 29.7, pays: CI, droits: 'InC-EDU' },
    { id: 'allahou-akbar', arret: 'pupitre-allahou-akbar', nom: 'Allahou Akbar', l: 21, h: 29.7, pays: CI, droits: 'InC-RUU' },
    { id: 'bulletin-du-cni', arret: 'pupitre-bulletin-du-cni', nom: 'Bulletin d’information du CNI', l: 21, h: 29.7, pays: CI, droits: 'InC-RUU' },
    { id: 'les-echos-de-l-aeemci', arret: 'pupitre-les-echos-de-l-aeemci', nom: 'Les Échos de l’AEEMCI', l: 21, h: 29.7, pays: CI, droits: 'InC-EDU' },
    { id: 'an-nasr-vendredi', arret: 'pupitre-an-nasr-vendredi', nom: 'An-Nasr Vendredi', l: 20.4, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'an-nasr-trimestriel', arret: 'pupitre-an-nasr-trimestriel', nom: 'An-Nasr Trimestriel', l: 21, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'l-appel', arret: 'pupitre-l-appel', nom: 'L’Appel', l: 20.6, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'la-preuve', arret: 'pupitre-la-preuve', nom: 'La Preuve', l: 21, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'le-vrai-visage-de-l-islam', arret: 'pupitre-le-vrai-visage-de-l-islam', nom: 'Le vrai visage de l’islam', l: 21, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'le-cerfiste', arret: 'pupitre-le-cerfiste', nom: 'Le CERFIste', l: 22.4, h: 28.9, pays: BF, droits: 'InC-EDU' },
    { id: 'al-mawadda', arret: 'pupitre-al-mawadda', nom: 'Al Mawadda', l: 21, h: 29.7, pays: BF, droits: 'InC-RUU' },
    { id: 'l-autre-regard', arret: 'pupitre-l-autre-regard', nom: 'L’Autre Regard', l: 21, h: 29.7, pays: BF, droits: 'InC-EDU' },
    { id: 'islam-hebdo', arret: 'pupitre-islam-hebdo', nom: 'Islam Hebdo', l: 21, h: 29.7, pays: BJ },
    { id: 'assalam', arret: 'pupitre-assalam', nom: 'ASSALAM', l: 21.5, h: 29.7, pays: BJ, droits: 'InC-EDU' },
    { id: 'al-maoulid-info', arret: 'pupitre-al-maoulid-info', nom: 'Al Maoulid Info', l: 19.9, h: 29.7, pays: NE, droits: 'InC-RUU' },
    { id: 'al-maoulid-magazine', arret: 'pupitre-al-maoulid-magazine', nom: 'Al Maoulid Magazine', l: 20.7, h: 29.7, pays: NE, droits: 'InC-RUU' },
    { id: 'al-maoulid-magazine-arabe', arret: 'pupitre-al-maoulid-magazine-arabe', nom: 'Al Maoulid Magazine (arabe)', l: 20.2, h: 29.7, pays: NE, droits: 'InC-RUU' },
  ],
  /** Des endroits sans coupure, où l'on s'arrête quand même. liste : ce qu'ils énumèrent (data/coins.json) : la presse en ligne à l'écran, les enregistrements sur leurs disques. La vitrine expose des numéros loin de leur pupitre (coin, dans data/salle.json). */
  coins: [{ id: 'vitrine', comparaison: ['iwac-issue-0001094', 'iwac-issue-0000023'] }, { id: 'chariot', comparaison: ['iwac-article-0006997', 'iwac-article-0003878'] }, { id: 'ecran', liste: 'ecran' }, { id: 'dvd', liste: 'dvd' }, { id: 'etabli' }, { id: 'porte', salles: true }],
  /** Les logos que montre la collection, par le nom du titre dans les notices. page : à partir de quelle année il sert sur l'étiquette et la première page d'un volume.
   *  Un titre qui a peu duré garde le sien ; pour les autres, il ne sert qu'à partir de 2000. Aucun pour Ehuzu : le sien porte la date d'un numéro. */
  logos: {
    'Fraternité Matin': { f: 'logos/fraternite-matin.webp', l: 460, h: 173, page: 2000 },
    'Fraternité Hebdo': { f: 'logos/fraternite-hebdo.webp', l: 460, h: 148, page: 1970 },
    'Ivoire Dimanche': { f: 'logos/ivoire-dimanche.webp', l: 460, h: 303, page: 1975 },
    'Le Jour': { f: 'logos/le-jour.webp', l: 460, h: 150, page: 1994 },
    'Le Jour Plus': { f: 'logos/le-jour-plus.webp', l: 274, h: 86, page: 2003 },
    'Le Patriote': { f: 'logos/le-patriote.webp', l: 326, h: 98, page: 2000 },
    'La Voie': { f: 'logos/la-voie.webp', l: 460, h: 177, page: 1991 },
    'Notre Voie': { f: 'logos/notre-voie.webp', l: 230, h: 126, page: 1999 },
    'Sidwaya': { f: 'logos/sidwaya.webp', l: 460, h: 143, page: 2000 },
    'L\'Observateur': { f: 'logos/l-observateur.webp', l: 460, h: 151, page: 1979 },
    'L\'Observateur Paalga': { f: 'logos/l-observateur-paalga.webp', l: 448, h: 98, page: 2000 },
    'Le Pays': { f: 'logos/le-pays.webp', l: 370, h: 123, page: 2000 },
    'Daho-Express': { f: 'logos/daho-express.webp', l: 460, h: 138, page: 1970 },
    'Ehuzu': { f: 'logos/ehuzu.webp', l: 460, h: 192 },
    'La Nation': { f: 'logos/la-nation.webp', l: 366, h: 130, page: 2000 },
    'Nord-Sud': { f: 'logos/nord-sud.webp', l: 199, h: 60 },
    'Le Temps': { f: 'logos/le-temps.webp', l: 375, h: 127 },
    'L\'Alternative': { f: 'logos/l-alternative.webp', l: 460, h: 173 },
    'Le Nouvel Horizon': { f: 'logos/le-nouvel-horizon.webp', l: 460, h: 266 },
    'L\'Inter': { f: 'logos/l-inter.webp', l: 237, h: 100 },
    'Notre Temps': { f: 'logos/notre-temps.webp', l: 460, h: 180 },
    'L\'Evénement': { f: 'logos/l-evenement.webp', l: 375, h: 112 },
    'San Finna': { f: 'logos/san-finna.webp', l: 216, h: 216 },
    'Mutations': { f: 'logos/mutations.webp', l: 460, h: 160 },
    'Fraternité': { f: 'logos/fraternite.webp', l: 300, h: 64 },
    'Islam Info': { f: 'logos/islam-info.webp', l: 460, h: 88 },
    'Al-Azan': { f: 'logos/al-azan.webp', l: 460, h: 94 },
    'Plume Libre': { f: 'logos/plume-libre.webp', l: 460, h: 130 },
    'Al Minbar': { f: 'logos/al-minbar.webp', l: 460, h: 164 },
    'Alif': { f: 'logos/alif.webp', l: 460, h: 160 },
    'AJMCI Infos': { f: 'logos/ajmci-infos.webp', l: 460, h: 116 },
    'Al Muwassat Info': { f: 'logos/al-muwassat-info.webp', l: 460, h: 73 },
    'Allahou Akbar': { f: 'logos/allahou-akbar.webp', l: 460, h: 156 },
    'Bulletin d\'information du CNI': { f: 'logos/bulletin-du-cni.webp', l: 460, h: 73 },
    'Les Échos de l\'AEEMCI': { f: 'logos/les-echos-de-l-aeemci.webp', l: 460, h: 86 },
    'An-Nasr Vendredi': { f: 'logos/an-nasr-vendredi.webp', l: 460, h: 116 },
    'An-Nasr Trimestriel': { f: 'logos/an-nasr-trimestriel.webp', l: 460, h: 177 },
    'L\'Appel': { f: 'logos/l-appel.webp', l: 460, h: 125 },
    'La Preuve': { f: 'logos/la-preuve.webp', l: 460, h: 84 },
    'Le vrai visage de l\'islam': { f: 'logos/le-vrai-visage-de-l-islam.webp', l: 460, h: 121 },
    'Le CERFIste': { f: 'logos/le-cerfiste.webp', l: 460, h: 94 },
    'Al Mawadda': { f: 'logos/al-mawadda.webp', l: 460, h: 256 },
    'L\'Autre Regard': { f: 'logos/l-autre-regard.webp', l: 460, h: 119 },
    'Islam Hebdo': { f: 'logos/islam-hebdo.webp', l: 460, h: 109 },
    'ASSALAM': { f: 'logos/assalam.webp', l: 460, h: 146 },
    'Al Maoulid Info': { f: 'logos/al-maoulid-info.webp', l: 460, h: 125 },
    'Al Maoulid Magazine': { f: 'logos/al-maoulid-magazine.webp', l: 460, h: 199 },
    'Al Maoulid Magazine (arabe)': { f: 'logos/al-maoulid-magazine-arabe.webp', l: 460, h: 149 },
  },
  /** Les couvertures que l'on voit, au pupitre de chaque titre puis dans la vitrine, sur une seule image (img/unes.webp) : le rang est en neuvième position dans issues.json. À leur suite, les pochettes des enregistrements : leur rang est le dernier nombre de chacun, dans coins.json. */
  planche: { colonnes: 9, rangs: 10, l: 256, h: 362, vignettes: 'img/vignettes' },
  /** Trop de documents pour tout donner d'avance : les résumés, l'adresse des images et les sommaires viennent titre par titre. */
  parties: true,
  /** La fiche d'un document cite ce que d'autres titres ont publié la même semaine, d'abord dans un autre pays. */
  semaine: true,

  // ---------------------------------------------------------------- comment sont faits les journaux

  /** La manière de chaque journal, inventée, mais tenue d'une page à l'autre ; elle ne règle que les hachures. Le premier sert à tous ceux qui ne sont pas nommés.
   *  n : colonnes ; gouttiere : ce qui les sépare, en centimètres ; filet : des traits entre elles ; cadre : part d'articles encadrés ; trait : un trait plus gras au-dessus de chaque article. */
  journaux: {
    'Fraternité Matin': { n: 5, cadre: 0.16, gouttiere: 0.5 },
    'Ivoire Dimanche': { n: 3, cadre: 0.24, gouttiere: 0.8 },
    'Fraternité Hebdo': { n: 4, cadre: 0.2, gouttiere: 0.6 },
    'Le Jour Plus': { n: 5, cadre: 0.3 },
    'Le Patriote': { n: 5, cadre: 0.34 },
    'La Voie': { n: 5, filet: true, cadre: 0.2 },
    'Notre Voie': { n: 5, cadre: 0.28 },
    'Carrefour africain': { n: 3, filet: true, cadre: 0.08 },
    'Sidwaya': { n: 5, cadre: 0.18 },
    'L\'Observateur': { n: 4, filet: true, cadre: 0.1 },
    'L\'Observateur Paalga': { n: 5, cadre: 0.22, trait: true },
    'Le Pays': { n: 5, filet: true, cadre: 0.2 },
    'Daho-Express': { n: 6, filet: true, cadre: 0.08 },
    'Ehuzu': { n: 6, filet: true, cadre: 0.1 },
    'La Nation': { n: 5, cadre: 0.18 },
    'L\'Evénement': { n: 4, cadre: 0.26 },
    'Plume Libre': { n: 4, cadre: 0.3, trait: true },
    'Alif': { n: 4, cadre: 0.36 },
    'L\'Appel': { n: 2, cadre: 0.3, gouttiere: 0.9 },
  },

  // ---------------------------------------------------------------- la pièce : ce que le dessin doit en savoir

  /** Où se pose un document : le milieu du bord de la table, côté lecteur (centimètres). */
  poste: { x: 285, y: 76, z: -60 },
  /** La place libre sur la table, comptée depuis ce point : là où l'on étale ce que l'on met de côté. x : entre le registre ouvert, à gauche, et le bout de la table ; fond : à droite du pied de la lampe,
   *  tant que l'on n'a pas dépassé devant ; z : du fond au bord. bout : où finit la table ; epais : ce qui traîne entre x et bout (rien, ici). */
  plateau: { x: [-55, 108], fond: [-30, 108], devant: -15, z: [-44, 44], bout: 118, epais: 0 },
  interrupteur: { x: -22, y: 112, z: 498, r: 9 },
  /** D'où est pris ce que renvoient les surfaces satinées : le milieu de la salle. */
  reflets: [110, 135, 40],
  /** La peinture des murs, en clarté linéaire (1 : le blanc de tous). Le fond est d'un vert d'eau passé, comme dans monter.py ; jamais de bleu. */
  murs: { fond: [0.60, 0.86, 0.74] },
  /** Le sol s'est usé là où l'on passe : le chemin est peint d'après les plus courts trajets entre les meubles (img/chemin.webp, grande_salle/sol.py). */
  chemin: true,
  /** allume : ce que donne chaque lampe, de 0 à 1, dans l'ordre de data/salle.json : douze tubes au plafond, cinq globes au mur, deux fenêtres dépolies, la lampe de la table, l'écran du bureau, les carreaux de la porte du fond. Il répète grande_salle/lumieres.py.
   *  porte : la clarté de ces carreaux. halo, seuil : le soir, une seule chose doit luire, la lampe.
   *  oeil : de combien l'œil s'ouvre à chaque arrêt. Le reste vient du moteur (scene.js), et peut s'écrire ici aussi. */
  ambiances: {
    jour: { allume: [1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], porte: [0.135, 0.14, 0.13], oeil: { vitrine: 1.24, 'titre-carrefour-africain': 1.21, 'titre-daho-express': 1.22, 'titre-ehuzu': 1.38, 'titre-ivoire-dimanche': 1.06, 'titre-l-observateur-paalga': 1.28, 'titre-la-nation': 1.6, 'titre-la-voie': 1.95, 'titre-le-pays': 1.73, 'titre-sidwaya': 1.8, 'vrac-carton': 1.06, 'vrac-casiers-droite': 1.09, 'vrac-casiers-gauche': 1.59, 'vrac-casiers-milieu': 1.7, 'vrac-chaise': 1.34, 'vrac-copieur': 1.09, 'vrac-porte': 1.96, 'vrac-sol': 1.04 } },
    nuit: { allume: [1, 0.8, 1, 0, 0, 1, 0, 1, 0, 0.5, 1, 0, 1, 1, 0, 0, 0.42, 0, 0, 1, 1, 1], porte: [0.11, 0.075, 0.045], halo: 0.06, seuil: 1.6, oeil: { chariot: 1.39, 'titre-fraternite-matin': 1.33, 'pupitre-al-maoulid-info': 1.07, 'pupitre-al-maoulid-magazine-arabe': 1.1, 'pupitre-al-maoulid-magazine': 1.08, table: 0.32, 'titre-carrefour-africain': 1.26, 'titre-daho-express': 1.26, 'titre-ehuzu': 1.57, 'titre-ivoire-dimanche': 1.21, 'titre-l-observateur-paalga': 1.74, 'titre-l-observateur': 1.07, 'titre-la-nation': 1.91, 'titre-la-voie': 2.45, 'titre-le-patriote': 1.08, 'titre-le-pays': 2.3, 'titre-sidwaya': 2.26, vitrine: 2.15, 'vrac-carton': 1.17, 'vrac-casiers-droite': 1.33, 'vrac-casiers-gauche': 2.3, 'vrac-casiers-milieu': 2.3, 'vrac-chaise': 1.74, 'vrac-comptoir': 1.28, 'vrac-copieur': 1.18, 'vrac-liasses': 2.3, 'vrac-porte': 2.3, 'vrac-sol': 1.21 } },
  },
  /** Ce qu'il faut recevoir pour dessiner, en octets : formes, lumière, matières, images. tests/js/rooms.test.mjs le recompte. */
  poids: { jour: 12848767, nuit: 12690394 },
};
