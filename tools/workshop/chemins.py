"""Où sont les choses. La salle que l'on travaille est asset/rooms/togo ; la variable SALLE en désigne une autre, ou un dossier complet.

mesures/  ce que l'on a relevé à la main ou sur les images : dans Git
local/    ce qui n'y va jamais : images numérisées, jeux de données, lumière en cours de calcul, et local.json, le seul fichier qui nomme
          le lieu : {"source": "ce que porte dcterms:source dans les notices"}
"""
import json, os
ICI = os.path.dirname(os.path.abspath(__file__))
SALLE = os.path.normpath(os.path.join(ICI, '..', '..', 'asset', 'rooms', os.environ.get('SALLE', 'togo')))
DATA, IMG, LOGOS = (os.path.join(SALLE, d) for d in ('data', 'img', 'logos'))
MESURES, LOCAL = os.path.join(ICI, 'mesures'), os.path.join(ICI, 'local')
def lire(*p): return json.load(open(os.path.join(*p), encoding='utf-8'))
def lignes(rows, *p): open(os.path.join(*p), 'w', encoding='utf-8', newline='\n').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
