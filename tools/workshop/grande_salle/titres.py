"""Ce que contient la grande salle, titre par titre. Tout le reste (documents, volumes, dates) vient du jeu de données public (donnees.py).

RELIES : (identifiant, nom dans les notices, pays, reliure, presse publique ?). reliure : T = un volume par trimestre, A = un par an.
La reliure est supposée : les quotidiens par trimestre, les hebdomadaires par an.
SUITES : le même journal sous un autre nom. VRACS : les titres dont la collection n'a que quelques numéros. PERIODIQUES : ceux dont elle garde des numéros entiers.
EN_LIGNE : ceux dont aucun texte ne vient d'un journal imprimé, même quand la notice n'en donne pas l'adresse.
"""
CI, BF, BJ, NE = "Côte d'Ivoire", "Burkina Faso", "Benin", "Niger"

RELIES = [
    ("fraternite-matin", "Fraternité Matin", CI, "T", True), ("fraternite-hebdo", "Fraternité Hebdo", CI, "A", True), ("ivoire-dimanche", "Ivoire Dimanche", CI, "A", True),
    ("le-jour", "Le Jour", CI, "T", False), ("le-jour-plus", "Le Jour Plus", CI, "T", False), ("le-patriote", "Le Patriote", CI, "T", False),
    ("la-voie", "La Voie", CI, "T", False), ("notre-voie", "Notre Voie", CI, "T", False),
    ("carrefour-africain", "Carrefour africain", BF, "A", True), ("sidwaya", "Sidwaya", BF, "T", True),
    ("l-observateur", "L'Observateur", BF, "T", False), ("l-observateur-paalga", "L'Observateur Paalga", BF, "T", False), ("le-pays", "Le Pays", BF, "T", False),
    ("daho-express", "Daho-Express", BJ, "T", True), ("ehuzu", "Ehuzu", BJ, "T", True), ("la-nation", "La Nation", BJ, "T", True),
]
SUITES = {"le-jour": "le-jour-plus", "la-voie": "notre-voie", "l-observateur": "l-observateur-paalga", "daho-express": "ehuzu", "ehuzu": "la-nation"}

# (identifiant, nom dans les notices, pays, islamique ?)
VRACS = [
    ("nord-sud", "Nord-Sud", CI, False), ("le-temps", "Le Temps", CI, False), ("l-alternative", "L'Alternative", CI, False), ("le-nouvel-horizon", "Le Nouvel Horizon", CI, False),
    ("l-inter", "L'Inter", CI, False), ("notre-temps", "Notre Temps", CI, False),
    ("l-evenement", "L'Evénement", BF, False), ("san-finna", "San Finna", BF, False), ("mutations", "Mutations", BF, False),
    ("fraternite", "Fraternité", BJ, False),
    ("plume-libre-pages", "Plume Libre", CI, True), ("alif-pages", "Alif", CI, True), ("l-appel-pages", "L'Appel", BF, True),
]

# Deux agences, et FasoZine : un magazine qui paraissait tous les deux mois, quand ces textes se suivent à un ou deux jours. Ils viennent de son édition en ligne, ouverte en 2008.
EN_LIGNE = {"FasoZine", "APA News", "Agence Bénin Presse"}

# (identifiant, nom dans les notices, pays, largeur, hauteur en cm, journal ?). La taille est supposée ; les proportions sont la médiane de leurs couvertures (images.py, couvertures).
PERIODIQUES = [
    ("islam-info", "Islam Info", CI, 27, 35.5, True), ("plume-libre", "Plume Libre", CI, 27, 35.6, True), ("alif", "Alif", CI, 27, 36.1, True), ("al-azan", "Al-Azan", CI, 20.7, 29.7, False),
    ("al-minbar", "Al Minbar", CI, 21, 29.7, False), ("ajmci-infos", "AJMCI Infos", CI, 21, 29.7, False), ("al-muwassat-info", "Al Muwassat Info", CI, 21, 29.7, False),
    ("allahou-akbar", "Allahou Akbar", CI, 21, 29.7, False), ("bulletin-du-cni", "Bulletin d'information du CNI", CI, 21, 29.7, False), ("les-echos-de-l-aeemci", "Les Échos de l'AEEMCI", CI, 21, 29.7, False),
    ("an-nasr-vendredi", "An-Nasr Vendredi", BF, 20.4, 29.7, False), ("an-nasr-trimestriel", "An-Nasr Trimestriel", BF, 21, 29.7, False), ("l-appel", "L'Appel", BF, 20.6, 29.7, False),
    ("la-preuve", "La Preuve", BF, 21, 29.7, False), ("le-vrai-visage-de-l-islam", "Le vrai visage de l'islam", BF, 21, 29.7, False), ("le-cerfiste", "Le CERFIste", BF, 22.4, 28.9, False),
    ("al-mawadda", "Al Mawadda", BF, 21, 29.7, False), ("l-autre-regard", "L'Autre Regard", BF, 21, 29.7, False),
    ("islam-hebdo", "Islam Hebdo", BJ, 21, 29.7, False), ("assalam", "ASSALAM", BJ, 21.5, 29.7, False),
    ("al-maoulid-info", "Al Maoulid Info", NE, 19.9, 29.7, False), ("al-maoulid-magazine", "Al Maoulid Magazine", NE, 20.7, 29.7, False), ("al-maoulid-magazine-arabe", "Al Maoulid Magazine (arabe)", NE, 20.2, 29.7, False),
]
