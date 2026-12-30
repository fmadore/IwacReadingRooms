"""Ce qui éclaire la salle du Togo, et ce que cuire.py doit savoir d'elle. Une autre salle a le sien, dans son dossier (grande_salle/lumieres.py).

sources(quand, J, seule) rend ce qui rayonne, une ligne par rectangle : [coin, côté, côté, normale, clarté (r, v, b), 1 si c'est le ciel], et la force du soleil.
"""
import numpy as np
# le soir : le néon de l'entrée, froid et un peu ingrat, un autre derrière soi ; ceux du fond sont éteints, et la lampe de la table devient le but. Dehors, une lueur de rue.
SOIR = {'entree': ((.80, .97, 1.08), 3.5), 'porte': ((.84, .98, 1.06), 1.8), 'travees': ((.86, .99, 1.02), 2.6), 'lampe': ((1.0, .62, .31), 86), 'mur': ((1.0, .64, .32), 37), 'rue': ((1.0, .70, .40), .03)}
def sources(q, J, seule=None):
    X0, X1, Z0, Z1, HAUT = J['piece']; fo, dr = J['fenetres']['fond'], J['fenetres']['droite']
    R = lambda o, u, v, n, l, c: [*o, *u, *v, *n, *l, c]; fen = lambda k, c=((.80, .93, 1.08), (.84, .93, 1.03)): [R((fo['x'][0], fo['y'][0], Z0 + .3), (fo['x'][1] - fo['x'][0], 0, 0), (0, fo['y'][1] - fo['y'][0], 0), (0, 0, 1), np.array(c[0]) * k, 1), R((X1 - .3, dr['y'][0], dr['z'][0]), (0, 0, dr['z'][1] - dr['z'][0]), (0, dr['y'][1] - dr['y'][0], 0), (-1, 0, 0), np.array(c[1]) * k, 1)]
    lx, ly, lz = J['lampe']; lampe = lambda k, c=(1.0, .70, .38): [R((lx - 6, ly - 9.5, lz - 6), (12, 0, 0), (0, 0, 12), (0, -1, 0), np.array(c) * k, 0)]   # la lampe reste allumée en plein jour : la table est dans l'ombre de la fenêtre
    neon = lambda z, k, c=(1.0, .93, .78): [R((-23, HAUT - 9.2, z - 61), (6, 0, 0), (0, 0, 122), (0, -1, 0), np.array(c) * k, 0)]
    mur = lambda k, c: [R((lx - 5 * .835, ly - 13.5, lz + 5 * .55), (10 * .835, 0, -10 * .55), (0, 4, 0), (-.55, 0, -.835), np.array(c) * k, 0)]   # ce que l'ampoule envoie de côté, sous le bord de l'abat-jour : le mur et la fenêtre
    if q == 'jour': return fen(.70) + neon(-300, 4.2) + lampe(15), np.array([1.0, .73, .46]) * 2.1   # le jour, seul le néon des travées reste allumé : elles ne voient pas la fenêtre
    faire = {'entree': lambda c, k: neon(-60, k, c), 'porte': lambda c, k: neon(180, k, c), 'travees': lambda c, k: neon(-300, k, c), 'lampe': lambda c, k: lampe(k, c), 'mur': lambda c, k: mur(k, c), 'rue': lambda c, k: fen(k, (c, c))}
    if seule: return faire[seule]((1, 1, 1), 1), np.zeros(3)
    return [x for n, (c, k) in SOIR.items() for x in faire[n](c, k)], np.zeros(3)

TABLES = ((-212.7, 165.3, -135.3, 286.7, 74.0), (-72.7, -556.7, 102.7, -473.3, 76.0))   # les plateaux où l'on dessine l'ombre étroite de ce qui les touche : x0, z0, x1, z1, y
SONDES = [-70, -30, 10, 50, 92], [79, 92, 110, 134], [-556, -532, -508, -484, -458]   # où l'on relève la lumière au-dessus de la table de lecture : x, y, z
SOL, YEUX = 1, 5   # un point de lumière tous les… centimètres au sol ; un point de vue toutes les… cases de 5 cm
