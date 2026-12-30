"""Le catalogue des composantes : ce que chacune est, ses mesures, ses matières, qui la façonne.   python kit/catalogue.py [--verifier]

Écrit kit.json à partir de la table ci-dessous et des formes elles-mêmes. Une forme sans ligne ici, ou une ligne sans forme, arrête tout : le catalogue ne peut pas prendre de retard.
"""
import glob, json, os, re, sys
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ICI, os.path.dirname(ICI)]
from geo import NUM
MATIERE = {i: n for n, i in NUM.items()}

# famille : (script, en français, in English, où elle se pose si ce n'est pas par terre ou sur une tablette)
SOL, MUR = '', 'mur'
TABLE = {
 'volumes.py': {
  'volume-couche': ('Volume relié de toile, couché', 'Cloth-bound volume, lying flat', SOL),
  'registre-debout': ('Registre debout', 'Ledger, standing', SOL)},
 'journaux.py': {
  'journal-plie': ('Journal plié en deux', 'Newspaper, folded in half', SOL),
  'journal-plat': ('Journal à sa taille', 'Newspaper, unfolded', SOL),
  'journal-ouvert': ('Journal resté ouvert', 'Newspaper, left open', SOL),
  'journal-roule': ('Journal roulé, sous sa bande', 'Newspaper, rolled in its wrapper', SOL),
  'pile': ('Pile de journaux pliés', 'Pile of folded newspapers', SOL),
  'pile-plate': ('Pile de journaux à leur taille', 'Pile of unfolded newspapers', SOL),
  'liasse': ('Liasse ficelée', 'Bundle, tied with string', SOL),
  'liasse-kraft': ('Liasse encore à moitié emballée', 'Bundle, still half wrapped', SOL),
  'casier-plein': ('Ce que contient un casier : des journaux pliés en quatre', 'What a pigeonhole holds: newspapers folded in four', SOL),
  'eventail': ('Journaux étalés, pour lire leurs dates', 'Newspapers spread out to read their dates', SOL)},
 'draperies.py': {
  'kraft-drape': ('Kraft jeté sur une pile de journaux pliés', 'Kraft paper thrown over folded newspapers', 'pile'),
  'kraft-nappe': ('Kraft jeté sur des journaux à leur taille', 'Kraft paper thrown over unfolded newspapers', 'pile'),
  'kraft-langue': ('Kraft pris sous une pile, qui pend', 'Kraft paper caught under a pile, hanging', 'bord'),
  'journal-pendu': ('Journal à cheval sur un dossier', 'Newspaper hung over a chair back', 'dossier'),
  'journal-verse': ('Journal qui pend d’une tablette', 'Newspaper hanging off a shelf', 'bord')},
 'papiers.py': {
  'carton-ouvert': ('Carton ouvert', 'Open box', SOL),
  'carton-ferme': ('Carton fermé', 'Closed box', SOL),
  'kraft-froisse': ('Papier kraft froissé', 'Crumpled kraft paper', SOL),
  'feuilles': ('Feuilles éparses', 'Loose sheets', SOL)},
 'meubles.py': {
  'travee': ('Travée de rayonnage en acier', 'Steel shelving bay', SOL),
  'travee-montant': ('Montant entre deux travées', 'Upright between two bays', SOL),
  'travee-joue': ('Joue de rangée, où se colle l’affiche', 'End panel of a row, where the sign goes', SOL),
  'casiers': ('Mur de casiers en bois (4 ou 5 cases de large)', 'Wooden pigeonholes (4 or 5 wide)', SOL),
  'periodiques': ('Meuble à périodiques (3 ou 4 titres)', 'Periodicals cabinet (3 or 4 titles)', SOL),
  'table-longue': ('Table de lecture', 'Reading table', SOL),
  'chaise-lattes': ('Chaise de bois à lattes', 'Slatted wooden chair', SOL),
  'chaise-tissu': ('Chaise de bureau à coussins', 'Padded office chair', SOL),
  'chaise-pliante': ('Chaise pliante', 'Folding chair', SOL),
  'comptoir': ('Comptoir de prêt', 'Issue desk', SOL),
  'chariot': ('Chariot de bibliothèque', 'Library trolley', SOL),
  'presentoir': ('Présentoir mural, pour quatre magazines', 'Wall rack for four magazines', MUR),
  'escabeau': ('Escabeau', 'Step stool', SOL),
  'bureau': ('Petit bureau', 'Small desk', SOL),
  'porte-vitree': ('Porte vitrée', 'Glass door', SOL),
  'fenetre-haute-ouverte': ('Fenêtre haute, entrouverte', 'High window, ajar', MUR),
  'fenetre-haute-fermee': ('Fenêtre haute, fermée', 'High window, closed', MUR)},
 'materiel.py': {
  'fantome': ('Fantôme : l’étui qui garde la place d’un volume sorti', 'Shelf dummy: the sleeve that keeps a volume’s place', SOL), 'ficelle-defaite': ('Ficelle défaite', 'String, untied', SOL),
  'ecran': ('Écran', 'Monitor', SOL), 'clavier': ('Clavier', 'Keyboard', SOL), 'souris': ('Souris', 'Mouse', SOL), 'portable': ('Ordinateur portable', 'Laptop', SOL),
  'photocopieur': ('Photocopieur', 'Photocopier', SOL),
  'globe': ('Globe', 'Globe lamp', MUR), 'reglette': ('Tube au plafond', 'Ceiling tube', 'plafond'),
  'extincteur': ('Extincteur', 'Fire extinguisher', MUR),
  'registre-ouvert': ('Registre ouvert, où l’on écrit', 'Open register, to write in', SOL), 'corbeille': ('Corbeille', 'Waste bin', SOL), 'multiprise': ('Multiprise', 'Power strip', SOL)},
 'disques.py': {
  'pochette': ('Pochette de disque, en plastique, à rabat', 'Plastic disc sleeve, with its flap', SOL), 'disque': ('Disque, où l’on imprime ou écrit un titre', 'Disc, to print or write a title on', SOL), 'bac-a-disques': ('Carton coupé, où l’on feuillette des disques', 'Cut-down box, to flick through discs', SOL)},
 'reliure.py': {
  'etabli': ('Établi', 'Workbench', SOL), 'rouleau': ('Rouleau de toile', 'Roll of cloth', SOL), 'presse': ('Presse à relier', 'Bookbinding press', SOL), 'pot-de-colle': ('Pot de colle et pinceau', 'Glue pot and brush', SOL),
  'plats': ('Plats de carton', 'Cover boards', SOL), 'corps-cousu': ('Volume cousu, sans couverture', 'Sewn volume, without a cover', SOL)}}

# Les faces qui regardent le milieu de l'objet, et c'est voulu. Toute autre serait à l'envers : Blender la montre quand même, le moteur non.
# Une feuille, un journal ou un kraft n'ont pas de milieu : on compare alors leurs faces à leurs normales.
VOULU = {('portable', 'tube'), ('pot-de-colle', 'papier'), ('fenetre-haute-ouverte', 'dehors')}
def envers(nom, z):
    P, F, M = z['P'] / 200., z['F'].astype(int), z['M']; g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); e = np.ptp(P, 0); d = (((z['N'][F] / 127.).mean(1) if e[1] < .14 * max(e[0], e[2]) or nom.startswith(('kraft-', 'journal-')) else P[F].mean(1) - (P.min(0) + P.max(0)) / 2) * g).sum(1); a = np.linalg.norm(g, axis=1)
    return [MATIERE[int(m)] for m in np.unique(M) if (k := M == m).any() and a[k].sum() > 1 and -d[k & (d < 0)].sum() > .6 * np.abs(d[k]).sum() and (nom, MATIERE[int(m)]) not in VOULU]

def catalogue():
    formes = {os.path.basename(f)[:-4]: f for f in glob.glob(os.path.join(ICI, 'formes', '*.npz'))}; prises, K = set(), {}
    for script, L in TABLE.items():
        for nom, (fr, en, ou) in L.items():
            V = sorted(n for n in formes if re.fullmatch(re.escape(nom) + r'(-\d+)*', n)); assert V, f'{nom} : aucune forme'; prises |= set(V); B, S, M = [], [], set()
            for n in V:
                z = np.load(formes[n]); assert not envers(n, z), f'{n} : à l’envers, {envers(n, z)}'; P = z['P'] / 200; B.append(P.max(0) - P.min(0)); S.append(len(P)); M |= {MATIERE[int(i)] for i in np.unique(z['M'])}
            B = np.array(B); K[nom] = dict(fr=fr, en=en, script=script, formes=V, cm=[round(float(x), 1) for x in B.max(0)], sommets=max(S), matieres=sorted(M), **({'ou': ou} if ou else {}))
    assert prises == set(formes), f'sans description : {sorted(set(formes) - prises)}'; return K

if __name__ == '__main__':
    K = catalogue(); f = os.path.join(ICI, 'kit.json'); t = '{\n' + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(v, ensure_ascii=False)}' for n, v in K.items()) + '\n}\n'
    if '--verifier' in sys.argv: assert open(f, encoding='utf-8', newline='').read() == t, 'kit.json est en retard : python kit/catalogue.py'
    else: open(f, 'w', encoding='utf-8', newline='\n').write(t)
    print(len(K), 'composantes,', sum(len(v['formes']) for v in K.values()), 'formes,', sum(os.path.getsize(os.path.join(ICI, 'formes', n + '.npz')) for v in K.values() for n in v['formes']) // 1024, 'Ko')
