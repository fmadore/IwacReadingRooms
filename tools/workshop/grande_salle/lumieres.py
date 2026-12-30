"""Ce qui éclaire la grande salle (voir ../lumieres.py). Les lampes sont celles de salle.json : leur rang y est le même que dans definition.js.

Le jour : six fenêtres hautes ; quatre ont des carreaux clairs, par où le soleil entre, et les deux du fond des carreaux dépolis ; les tubes des allées, du passage, des casiers et du comptoir restent allumés, ils sont loin des fenêtres.
Le soir : un tube par allée, un devant le meuble des périodiques, deux au fond, dont un fatigué, et la lampe de la table, penchée sur le registre. Près d'elle, les globes sont éteints : elle est seule. Au fond, la porte de l'autre salle est éclairée.
"""
import numpy as np

JOUR = {'allees': ((1.0, .95, .84), 6.4), 'vitres': ((.90, .95, 1.0), 1.75), 'ciel': ((.82, .93, 1.06), 2.3), 'lampe': ((1.0, .70, .38), 13), 'ecrans': ((.96, .98, 1.0), .5)}
SOIR = {'devant': ((.84, .98, 1.04), 3.2), 'allee': ((.88, .99, 1.0), 2.4), 'milieu': ((.92, .99, .97), 2.5), 'meuble': ((.92, .98, .96), 1.5), 'fond': ((.90, .98, .98), 3.2), 'fatigue': ((1.0, .90, .72), 1.6), 'globes': ((1.0, .74, .46), 1.75), 'lampe': ((1.0, .64, .33), 66), 'mur': ((1.0, .64, .32), 20), 'porte': ((1.0, .74, .46), .55), 'ecrans': ((.96, .98, .98), .55), 'rue': ((1.0, .72, .44), .03)}
ALLUMES = {'jour': {'allees': (0, 1, 2, 3, 5, 6, 9, 10)}, 'nuit': {'devant': (0, 2), 'allee': (5,), 'milieu': (1,), 'meuble': (7,), 'fond': (10,), 'fatigue': (9,)}}   # rangs des tubes
GLOBES = {12: 1.0, 13: 1.0, 16: .42}   # ceux qui restent allumés, et leur part : celui du bureau est baissé, l'écran suffit presque

def sources(q, J, seule=None):
    X1, HAUT, L = J['piece'][1], J['piece'][4], J['lampes']; dr = J['fenetres']['droite']
    R = lambda o, u, v, n, c, ciel=0: [*o, *u, *v, *n, *np.asarray(c, float), ciel]
    def tube(i, c):   # la réglette, vue de dessous
        x, y, z = L[i]['p']; long = L[i].get('sens') == 'z'; return [R((x - 3, y - 1.5, z - 61) if long else (x - 61, y - 1.5, z - 3), (6, 0, 0) if long else (122, 0, 0), (0, 0, 122) if long else (0, 0, 6), (0, -1, 0), c)]
    def globe(p, c, r=10.6):   # une boule : cinq faces d'un cube, le mur est derrière
        x, y, z = p; d = 2 * r; return [R((x - r, y - r - 2, z - r), (d, 0, 0), (0, 0, d), (0, -1, 0), c), R((x - r, y + r + 2, z - r), (d, 0, 0), (0, 0, d), (0, 1, 0), c), R((x - r - 2, y - r, z - r), (0, d, 0), (0, 0, d), (-1, 0, 0), c), R((x - r, y - r, z - r - 2), (d, 0, 0), (0, d, 0), (0, 0, -1), c), R((x - r, y - r, z + r + 2), (d, 0, 0), (0, d, 0), (0, 0, 1), c)]
    def tete(c, a=6.0):   # la bouche de l'abat-jour, tournée vers le registre
        l = L[genre('ampoule')[0]]; p, d = np.array(l['p'], float), np.array(l['vise'], float); u = np.cross(d, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); return [R(p + 9.5 * d - a * u - a * v, 2 * a * u, 2 * a * v, d, c)]
    def carreaux(l, c): (x, y, z), (a, h) = l['p'], l['taille']; return [R((x - a / 2, y - h / 2, z + 1), (a, 0, 0), (0, h, 0), (0, 0, 1), c)]
    genre = lambda g: [k for k, l in enumerate(L) if l['g'] == g]; lx, ly, lz = J['lampe']; claires = [z for z in ((a + b) / 2 for a, b, *_ in dr['baies']) if dr['z'][0] < z < dr['z'][1]]
    def ecran(l, c): a, h, n = l['ecran']; a, h, n = (np.array(v, float) for v in (a, h, n)); return [R(np.array(l['p']) + n * 1.0 - a / 2 - h / 2, a, h, n, c)]
    faire = {n: (lambda c, rangs=rangs: [s for i in rangs for s in tube(i, c)]) for groupes in ALLUMES.values() for n, rangs in groupes.items()} | {
             'globes': lambda c: [s for k, f in GLOBES.items() for s in globe(L[k]['p'], np.asarray(c) * f)], 'lampe': tete, 'mur': lambda c: [R((lx - 5 * .937, ly - 13.5, lz + 5 * .35), (10 * .937, 0, -10 * .35), (0, 4, 0), (-.35, 0, -.937), c)], 'porte': lambda c: [s for k in genre('porte') for s in carreaux(L[k], c)],
             'ecrans': lambda c: [s for k in genre('ecran') for s in ecran(L[k], c)], 'vitres': lambda c: [R((X1 - .3, L[k]['p'][1] - 33, L[k]['p'][2] - 58), (0, 0, 116), (0, 66, 0), (-1, 0, 0), c) for k in genre('vitre')],
             'ciel': lambda c: [R((X1 - .3, dr['y'][0], z - 58), (0, 0, 116), (0, dr['y'][1] - dr['y'][0], 0), (-1, 0, 0), c, 1) for z in claires]}
    faire['rue'] = lambda c: faire['ciel'](c) + faire['vitres'](np.asarray(c) * .8)
    if seule: return faire[seule](np.ones(3)), np.zeros(3)
    return [s for n, (c, k) in (JOUR if q == 'jour' else SOIR).items() for s in faire[n](np.array(c) * k)], np.array([1.0, .74, .48]) * 2.2 if q == 'jour' else np.zeros(3)

TABLES = ((165, -107.5, 405, -12.5, 76.0), (407.5, 146, 471.5, 378, 86.0), (341, -332, 463, -268, 75.2))   # la table de lecture, l'établi, le bureau de l'écran
SONDES = [178, 214, 250, 285, 320, 356, 392], [81, 92, 110, 134], [-104, -82, -60, -38, -16]
SOL, YEUX = 2, 8
