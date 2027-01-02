"""Les meubles. blender -b --factory-startup -P meubles.py [-- noms…]. Origine : au sol, au milieu ; le devant regarde +z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piece import *
ACIER, SOMBRE = '#5b6165', '#2c2f31'
BOIS, NOIR, CLAIR = (1.0, .98, .95), (.50, .47, .45), (1.42, 1.36, 1.22)      # le même bois, plus ou moins foncé
PAS_X, NIVEAUX, HT = 100., [12 + 36 * i for i in range(6)], 232.             # la travée : largeur, dessus des tablettes, hauteur

def tablette(p, y, sens, r):
    """Une seule tôle pliée : plateau, arrondi du nez et retour sous la tablette.
    Les deux piles reposent à la même hauteur que dans ranger() ; la flèche reste faible sous le plat rigide.
    """
    # Profondeur, hauteur, angle de la normale depuis la verticale, teinte et frottement.
    profil = [
        (.8, 0, 0, .84, 0), (19, 0, 0, .92, 0), (31, 0, 0, .92, .05),
        (33.95, 0, 0, 1, .32), (34.17, -.08, 39, 1.08, .68),
        (34.28, -.28, 90, 1, .34), (34.28, -3.12, 90, .91, .16),
        (34.17, -3.32, 142, .88, .53), (33.95, -3.4, 180, .78, .24),
        (33.45, -3.4, 180, .78, 0), (33.45, -3.4, 270, .78, 0), (33.45, -.42, 270, .9, 0), (33.45, -.42, 180, 1, 0),
        (18, -.42, 180, 1, 0), (.8, -.42, 180, 1, 0),
    ]
    xs = [-49.4, -47, -38, -23, -6, 0, 6, 23, 38, 47, 49.4]
    # Les appuis se font près des quarts de portée. Les bords remontent seulement après la pile.
    fleche = r.uniform(.25, .31)
    couleur = p.teinte * r.uniform(.94, 1.06)
    P, N, UV, T, U, F = [], [], [], [], [], []
    for i, x in enumerate(xs):
        a = min(1., (49.4 - abs(x)) / 3)
        for j, (z, dy, angle, ton, usure) in enumerate(profil):
            h = y - fleche * a + dy
            P.append((x, h, sens * z))
            N.append((0, math.cos(math.radians(angle)), sens * math.sin(math.radians(angle))))
            UV.append((x + 50, y + z - dy))
            T.append(couleur * ton * (.72 + .28 * a))
            U.append(usure)
            if i and j and profil[j - 1][:2] != (z, dy):
                k = len(P) - 1
                b = k - len(profil)
                F.extend(((b - 1, b, k), (b - 1, k, k - 1)))
    faces = np.array(F)
    p.mettre(dict(P=np.array(P), N=np.array(N), UV=np.array(UV), T=np.array(T), U=np.array(U),
                  F=faces if sens > 0 else faces[:, ::-1], M=np.full(len(F), NUM['metal'])))

def travee(i):
    """Une travée d'acier à deux faces, six tablettes de chaque côté, 100 × 70 × 232 cm. Son montant de gauche seulement : la voisine, ou « montant », ferme à droite."""
    p = Piece('metal', lin(ACIER) / 1, 11 + i); r = np.random.default_rng(50 + i); montant(p, -PAS_X / 2)
    for y in NIVEAUX + [HT - 2]:
        for s in (-1, 1): tablette(p, y, s, r)
    p.boite(PAS_X - 1, HT - 14, .3, (0, HT / 2 + 5, 0), teinte=(.82, .82, .82), fil='y', b=0, pas=36)
    for s in (-1, 1): p.boite(PAS_X, 7.5, 1.2, (0, 4.6, s * 31), teinte=(.6, .6, .6), fil='x', b=.2, pas=25)
    p.vivre(.12); p.garder(f'travee-{i + 1}', (PAS_X, HT, 70))

def montant(p, x):
    """Quatre cornières percées, reliées en haut et en bas."""
    for s in (-1, 1):
        for z in (34.3, 2.2):
            p.boite(3.6, HT, .35, (x, HT / 2, s * z), fil='y', b=.08, pas=36, use=1.)
            if z > 30:
                for k in range(26): p.plaque([(x - .35 + a, 6 + k * 8.8 + b, s * (z + .24)) for a, b in (((0, 0), (.7, 0), (.7, 1.9), (0, 1.9)) if s > 0 else ((.7, 0), (0, 0), (0, 1.9), (.7, 1.9)))], 'metal', (.10, .10, .10))
        p.boite(.35, HT, 3.4, (x - 1.7, HT / 2, s * 32.6), fil='y', b=.08, pas=36, use=.9)
    for y in (3, HT - 1.5): p.boite(3.4, 3, 68, (x, y, 0), fil='z', b=.15, pas=24)

def montant_seul(): p = Piece('metal', lin(ACIER), 17); montant(p, 0); p.garder('travee-montant', (4, HT, 70))

def joue():
    """Le panneau qui ferme une rangée côté allée : une tôle pliée, un porte-carton. Il regarde +z, large de 72."""
    p = Piece('metal', lin(ACIER), 19); p.boite(72, HT + 4, 1.0, (0, HT / 2 + 2, 0), fil='y', b=.3, pas=18, use=.9)
    for s in (-1, 1): p.boite(4.5, HT + 4, 3.4, (s * 34.2, HT / 2 + 2, .4), fil='y', b=.5, pas=36, seg=1, use=1.)
    for y in (2.4, HT + 2): p.boite(66, 4.6, 3.2, (0, y, .4), fil='x', b=.5, pas=22)
    for a, b, l, h in ((0, 176.6, 31, .9), (0, 129.4, 31, .9), (-15.3, 153, .9, 48), (15.3, 153, .9, 48)): p.boite(l, h, 1.0, (a, b, 1.0), teinte=(1.9, 1.9, 1.9), b=.2, pas=0)
    p.garder('travee-joue', (72, HT + 4, 4))

def casiers(n):
    """Un mur de casiers de bois sombre : n colonnes, six rangs, 31 × 35 cm chacun, 34 de profondeur."""
    p = Piece('acajou', NOIR, 23 + n); L = n * 32.6 + 1.6
    for r in range(7): p.boite(L, 1.7, 33, (0, 8 + r * 36.4, 0), fil='x', b=.22, pas=16.3, f=lambda P, r=r: P + np.stack([0 * P[:, 0], -.35 * np.sin(P[:, 0] / 32.6 * math.pi + r) ** 2, 0 * P[:, 0]], 1))
    for c in range(n + 1): p.boite(1.6, 6 * 36.4 + 9.6, 33.6, (-L / 2 + .8 + c * 32.6, 114, .2), fil='y', b=.22, pas=18.2)
    p.boite(L, 6.5, 1.8, (0, 3.6, 13), fil='x', b=.2, pas=30, teinte=(.8, .8, .8)); p.boite(L, 6 * 36.4, .4, (0, 117, -16.5), fil='y', b=0, pas=32.6, teinte=(.62, .62, .62))
    for c in range(n):   # un panneau par case : ses sommets sont dans la case, pas dans l'épaisseur des cloisons, où la lumière n'entre pas
        for r in range(6): p.boite(30.2, 33.9, .3, (-L / 2 + 17.1 + c * 32.6, 26.2 + r * 36.4, -16.05), 'carton', fil='y', b=0, pas=11, teinte='#d9d0c4')
    p.boite(L + 2.4, 2.2, 35.5, (0, 228.4, .8), fil='x', b=.4, pas=30)
    p.vivre(.25, 60); p.garder(f'casiers-{n}', (L, 230, 34))

def periodiques(n, graine=0):
    """Le meuble des périodiques : n façades de 24 cm. En haut un pupitre où la couverture s'appuie, dessous deux niches où sont les numéros, derrière un dos de panneaux. 64 de profondeur, 124 de haut."""
    p = Piece('acajou', CLAIR, 31 + n + graine); L = n * 24.; W = L + .02
    p.boite(W, 7, 56, (0, 3.6, -1.5), teinte=(.5, .5, .5), fil='x', b=.2, pas=24, use=.5)
    for y in (9, 42.4, 75.8): p.boite(W, 1.8, 61, (0, y, 0), fil='x', b=.22, pas=12)
    for c in range(n + 1):
        x = -L / 2 + c * 24.
        if c in (0, n): p.boite(1.0, 68, 61, (x + (.5 if c == 0 else -.5), 42.4, 0), fil='y', b=.2, pas=17); continue
        p.boite(1.5, 66, 60, (x, 42.4, -.4), fil='y', b=.2, pas=17)
    # le pupitre : 60 degrés, un rebord de laiton terni, une baguette entre deux façades
    a = math.radians(60); u, v = np.array([0, math.sin(a), -math.cos(a)]), np.array([0, math.cos(a), math.sin(a)]); pied = np.array([0, 78.4, 28.])
    p.boite(W, 46.5, 1.6, tuple(pied + u * 23.2 - v * .8), fil='x', b=.2, pas=12, rx=-(math.pi / 2 - a)); p.boite(W, 1.1, 3.4, tuple(pied + u * .5 + v * 1.3), mat='metal', teinte='#7d6a44', fil='x', b=.25, pas=12, rx=-(math.pi / 2 - a), use=1.); p.boite(W, 2.4, .5, tuple(pied + u * 1.4 + v * 2.9), mat='metal', teinte='#7d6a44', fil='x', b=.2, pas=12, rx=-(math.pi / 2 - a), use=1.)
    for c in range(1, n): p.boite(.9, 45, .8, tuple(pied + np.array([-L / 2 + c * 24., 0, 0]) + u * 23.4 + v * .3), fil='y', b=.2, pas=15, rx=-(math.pi / 2 - a))
    p.boite(W, 2.2, 38, (0, 120.4, -13), fil='x', b=.45, pas=12); p.boite(W, 3.2, 2.2, (0, 77.6, 31), fil='x', b=.6, pas=12, use=1.)
    p.boite(W, 112, 1.2, (0, 63, -30), fil='y', b=0, pas=16, teinte=(.86, .86, .86))
    for y in (13, 66, 114.5): p.boite(W, 9, 1.6, (0, y, -31), fil='x', b=.35, pas=24)
    for c in range(0, n + 1, 2): p.boite(7, 110, 1.6, (min(max(-L / 2 + c * 24., -L / 2 + 3.5), L / 2 - 3.5), 63, -31.1), fil='y', b=.35, pas=22)
    for s in (-1, 1): p.plaque([(s * L / 2, 77, 30.6), (s * L / 2, 77, -29), (s * L / 2, 119.6, -29), (s * L / 2, 119.6, 3.5)][::s], 'acajou')
    p.garder(f'periodiques-{n}' + (f'-{graine}' if graine else ''), (L, 121.5, 64))

def table():
    """La longue table de lecture : 240 × 95 × 76. Cinq planches, des bords mangés, des pieds carrés, une traverse où l'on pose les pieds."""
    p = Piece('acajou', (1.22, 1.15, 1.04), 41); r = np.random.default_rng(41)
    for k in range(5): z = (k - 2) * 19.05; dy = r.uniform(-.12, .12); p.boite(240 + r.uniform(-.5, .5), 4.2, 18.9, (r.uniform(-.3, .3), 73.9 + dy, z), fil='x', b=.35, pas=9.5, f=lambda P, k=k: P + np.stack([0 * P[:, 0], -.35 * (1 - (P[:, 0] / 120) ** 2) + .10 * np.sin(P[:, 0] / 31 + k), 0 * P[:, 0]], 1))
    for s in (-1, 1): p.boite(208, 9.5, 2.4, (0, 66.8, s * 38), fil='x', b=.3, pas=20); p.boite(2.4, 9.5, 74, (s * 104, 66.8, 0), fil='z', b=.3, pas=20)
    for a in (-1, 1):
        for b in (-1, 1): p.boite(8.2, 71.6, 8.2, (a * 104, 35.8, b * 38), fil='y', b=.6, pas=14, use=1.)
        p.boite(5, 5, 70, (a * 104, 17, 0), fil='z', b=.5, pas=20)
    p.boite(206, 5, 6, (0, 17, 0), fil='x', b=.8, pas=20, use=1.); p.vivre(.14, 40); p.garder('table-longue', (240, 76, 95))

def chaise_lattes(i):
    """Chaise de bois à lattes."""
    p = Piece('acajou', [(1.25, 1.12, .98), (.95, .92, .9)][i], 43 + i); r = np.random.default_rng(43 + i)
    for k in range(5): p.boite(41, 1.7, 7.4, (0, 45 - .35 * math.cos((k - 2) * .8), -17 + k * 8.4), fil='x', b=.45, pas=14, use=1., f=lambda P: P - np.stack([0 * P[:, 0], .5 * np.exp(-(P[:, 0] / 13) ** 2), 0 * P[:, 0]], 1))
    for s in (-1, 1):
        p.boite(3.8, 44, 3.8, (s * 19.5, 22, 18.5), fil='y', b=.4, pas=15, use=1.); p.boite(3.8, 90, 3.6, (s * 19.5, 45, -21), fil='y', b=.4, pas=15, use=1., f=lambda P: P - np.stack([0 * P[:, 0], 0 * P[:, 0], np.clip(P[:, 1], 0, 99) ** 1.5 * .030], 1))
        p.boite(2.4, 5, 36, (s * 19.5, 41.5, -1), fil='z', b=.35, pas=18); p.boite(2.2, 3.4, 36, (s * 19.5, 18, -1), fil='z', b=.35, pas=18)
    for y in (57, 66.5, 76, 85.5): p.boite(39, 6.2, 1.6, (0, y, -21 - max(0, y - 45) ** 1.5 * .030 + .4), fil='x', b=.4, pas=13, rx=-.12, use=1., f=lambda P: P - np.stack([0 * P[:, 0], 0 * P[:, 0], 1.6 * (1 - (P[:, 0] / 19.5) ** 2)], 1))
    p.boite(36, 5, 2, (0, 41.5, 17.5), fil='x', b=.35, pas=18); p.boite(36, 3, 2, (0, 24, -20.5), fil='x', b=.35, pas=18)
    b = r.uniform(-.8, .8); p.deformer(lambda P: P + np.stack([P[:, 1] / 90 * b, 0 * P[:, 0], 0 * P[:, 0]], 1)); p.garder(f'chaise-lattes-{i + 1}', (43, 90, 46))

def chaise_tissu(i):
    """Chaise de bureau empilable, tissu fatigué."""
    p = Piece('metal', lin('#2e2f31'), 47 + i); t = ['#7c3b36', '#5d5a55'][i]
    for s in (-1, 1): p.tuyau([(s * 20, .5, 21), (s * 20.5, 22, 20.5), (s * 21, 41, 20), (s * 21, 43.5, 17), (s * 21, 44, 0), (s * 21, 44, -17), (s * 21, 47, -21), (s * 21, 62, -23.5), (s * 21, 83, -27)], 1.1, 7); p.tuyau([(s * 21, 43, -12), (s * 21.5, 22, -20), (s * 21.5, .5, -26)], 1.1, 7); p.tour([(0, 0), (1.5, 0), (1.5, 1.8), (1.1, 2.2)], (s * 20, 0, 21), 8, 'vinyle', (2, 2, 2)); p.tour([(0, 0), (1.5, 0), (1.5, 1.8), (1.1, 2.2)], (s * 21.5, 0, -26), 8, 'vinyle', (2, 2, 2))
    p.tuyau([(x, 22, 20.5) for x in (-19.6, -17, -6, 6, 17, 19.6)], .9, 6); c = lin(t) / .8; p.l.append(None); p.l.pop(); T = p.teinte; p.teinte = np.ones(3); p.coussin(44, 5.5, 43, (0, 47, 0), 'toile', c, 2.4, 1.4); p.coussin(42, 5, 34, (0, 71, -24.2), 'toile', c, 2.2, .7, rx=math.pi / 2 - .16); p.teinte = T; p.garder(f'chaise-tissu-{i + 1}', (46, 88, 52))

def chaise_pliante():
    p = Piece('metal', lin('#8a8d8c'), 53)
    for s in (-1, 1): p.tuyau([(s * 19, .5, 20), (s * 19, 40, -4), (s * 19, 60, -16), (s * 19, 82, -21)], 1.0, 6); p.tuyau([(s * 16.5, .5, -20), (s * 16.5, 22, -2), (s * 16.5, 43, 17)], 1.0, 6)
    for y, z in ((3, 18.6), (3, -18)): p.tuyau([(-18, y, z), (18, y, z)], .8, 6)
    p.teinte = np.ones(3); p.boite(38, 1.4, 34, (0, 44, 1), 'acajou', 'x', (1.5, 1.4, 1.3), .5, 12, use=1.); p.boite(38, 17, 1.2, (0, 72, -18.4), 'acajou', 'x', (1.5, 1.4, 1.3), .5, 12, rx=-.22, use=1.); p.garder('chaise-pliante', (40, 82, 42))

def comptoir():
    """Une longueur de comptoir sombre : 130 × 60 × 100."""
    p = Piece('acajou', (.62, .56, .52), 59); p.boite(130, 3.6, 62, (0, 98.2, 0), fil='x', b=.6, pas=11, use=1., f=lambda P: P - np.stack([0 * P[:, 0], .3 * (1 - (P[:, 0] / 65) ** 2), 0 * P[:, 0]], 1)); p.boite(130, 88, 2, (0, 52.4, 27), fil='y', b=0, pas=16); p.boite(130, 88, 2, (0, 52.4, -27), fil='y', b=0, pas=22); p.boite(130, 8, 48, (0, 4, 0), fil='x', b=0, pas=26, teinte=(.5, .5, .5))
    for x in (-64, 0, 64): p.boite(5, 84, 1.4, (min(max(x, -62.4), 62.4), 53, 28.4), fil='y', b=.4, pas=21, use=1.)
    for y in (13, 92): p.boite(130, 6, 1.4, (0, y, 28.4), fil='x', b=.4, pas=21, use=1.)
    for s in (-1, 1): p.boite(2, 88, 55, (s * 64, 52.4, 0), fil='y', b=.3, pas=18)
    p.vivre(.2, 40); p.garder('comptoir', (130, 100, 62))

def chariot():
    """Un chariot de bibliothèque : trois plateaux, quatre roulettes, une peinture qui a cogné partout."""
    p = Piece('metal', lin('#a59b84'), 61)
    for y in (17, 52, 87): p.boite(92, 1, 46, (0, y, 0), fil='x', b=.3, pas=12); [p.boite(92, 3.2, .8, (0, y + 1.2, s * 23), fil='x', b=.25, pas=23, use=1.) for s in (-1, 1)]; [p.boite(.8, 3.2, 46, (s * 46, y + 1.2, 0), fil='z', b=.25, pas=23, use=1.) for s in (-1, 1)]
    for a in (-1, 1):
        for b in (-1, 1): p.boite(3, 80, 3, (a * 45.4, 50, b * 22.4), fil='y', b=.4, pas=20, use=1.); p.tour([(0, -1.6), (4.6, -1.6), (5.2, -1), (5.2, 1), (4.6, 1.6), (0, 1.6)], (a * 41, 5.2, b * 20), 14, 'vinyle', (2.4, 2.4, 2.4), rx=math.pi / 2); p.boite(4.6, 6.5, 5.6, (a * 41, 9.4, b * 20), teinte=(.4, .4, .4), b=.3, pas=0)
        p.tuyau([(a * 45.4, 89, -22.4), (a * 47, 97, -21), (a * 49, 100, -12), (a * 49, 100, 12), (a * 47, 97, 21), (a * 45.4, 89, 22.4)], 1.1, 7)
    p.garder('chariot', (98, 101, 48))

def escabeau():
    p = Piece('metal', lin('#6b2f28'), 67)
    for k in range(3): p.boite(44, 1.2, 19, (0, 20.5 * (k + 1), 20 - k * 18), fil='x', b=.35, pas=11, use=1.); p.boite(40, .3, 15, (0, 20.5 * (k + 1) + .7, 20 - k * 18), 'vinyle', 'x', (3, 3, 3), .1, 14)
    for s in (-1, 1): p.tuyau([(s * 21, .5, 32), (s * 21, 21, 27), (s * 21, 41, 9), (s * 21, 61, -9)], 1.2, 6); p.tuyau([(s * 21, .5, -30), (s * 21, 30, -22), (s * 21, 61, -14)], 1.2, 6); p.tuyau([(s * 21, 20, 20), (s * 21, 20, -24)], .9, 6)
    p.garder('escabeau', (46, 62, 64))

def bureau():
    """Un petit bureau de bois peint, tiroirs à droite : 120 × 62 × 75."""
    p = Piece('acajou', (1.0, .9, .8), 71); p.boite(122, 3, 64, (0, 73.6, 0), fil='x', b=.5, pas=12, use=1.)
    for s in (-1, 1): p.boite(2.4, 71, 58, (s * 57, 36, 0), fil='y', b=.3, pas=18)
    p.boite(2, 60, 56, (18, 42, 0), fil='y', b=.3, pas=20); p.boite(112, 44, 1.6, (0, 49, -26), fil='x', b=.2, pas=22)
    for k in range(3): p.boite(36, 17.6, 2, (37.6, 61 - k * 19, 28.6), fil='x', b=.5, pas=18, use=1.); p.tour([(0, 0), (1.5, .2), (1.6, 1.4), (.8, 2.4), (.8, 3)], (37.6, 61 - k * 19, 31.8), 10, 'metal', (.9, .85, .7), rx=-math.pi / 2)
    p.vivre(.15); p.garder('bureau', (122, 75, 64))

def porte_vitree(i):
    """Une porte à petits carreaux et son dormant : 106 × 216. Elle regarde +z ; le verre est à part, « verre »."""
    p = Piece('acajou', [(1.3, 1.22, 1.1), (.8, .76, .72)][i], 73 + i)
    for s in (-1, 1): p.boite(6.5, 217, 14, (s * 51, 108.5, 0), fil='y', b=.5, pas=27, use=.9)
    p.boite(108, 6.5, 14, (0, 214.6, 0), fil='x', b=.5, pas=27); L = []
    q = Piece('acajou', [(1.35, 1.27, 1.15), (.85, .8, .76)][i], 79 + i)
    for s in (-1, 1): q.boite(11, 208, 4, (s * 41.6, 105, 0), fil='y', b=.45, pas=26, use=1.)
    for y, h in ((8, 16), (84, 12), (203.5, 11)): q.boite(73, h, 4, (0, y + (0 if h != 16 else 1), 0), fil='x', b=.45, pas=18, use=1.)
    q.boite(74, 62, 1.8, (0, 47, 0), fil='y', b=.2, pas=17); q.boite(56, 48, 3, (0, 47, 0), fil='y', b=1.1, pas=28)
    for y in (121, 157): q.boite(73, 3, 3, (0, y + 1, 0), fil='x', b=.35, pas=18)
    q.boite(3, 108, 3, (0, 144, 0), fil='y', b=.35, pas=18); q.plaque([(-37, 89, .2), (37, 89, .2), (37, 199, .2), (-37, 199, .2)], 'verre'); q.plaque([(37, 89, -.2), (-37, 89, -.2), (-37, 199, -.2), (37, 199, -.2)], 'verre')
    for s in (-1, 1): q.tuyau([(38, 104, s * 2), (38, 104, s * 5.6), (34, 104, s * 6.2), (27, 103.6, s * 6.2)], .8, 7, 'metal', '#8b8578'); q.boite(4, 17, .5, (38.4, 101, s * 2.2), 'metal', 'y', '#8b8578', .15, 0)
    p.l += q.l; p.garder(f'porte-vitree-{i + 1}', (108, 217, 14))

def fenetre_haute(ouverte):
    """Une fenêtre haute, d'acier : 128 × 75, trois carreaux dépolis. Elle regarde +z. ouverte : le carreau du milieu bascule vers le dedans."""
    p = Piece('metal', lin('#d5d2c6'), 83 + ouverte); L, H = 128., 75.
    for s in (-1, 1): p.boite(4, H, 7, (s * (L / 2 - 2), 0, 0), fil='y', b=.4, pas=25, use=1.); p.boite(L, 4, 7, (0, s * (H / 2 - 2), 0), fil='x', b=.4, pas=21, use=1.)
    for x in (-21, 21): p.boite(2.6, H - 6, 5, (x, 0, 0), fil='y', b=.3, pas=23, use=1.)
    for k, x in enumerate((-41.5, 0, 41.5)):
        a = -.62 if ouverte and k == 1 else 0; q = Piece.__new__(Piece); q.l, q.mat, q.teinte, q.g, q.k = [], 'metal', p.teinte, 87 + k, 0; w, h = (39 if k == 1 else 38), 66.
        for s in (-1, 1): q.boite(2.2, h, 2.6, (s * (w / 2 - 1.1), h / 2, 0), fil='y', b=.25, pas=22, use=1.); q.boite(w, 2.2, 2.6, (0, h / 2 + s * (h / 2 - 1.1), 0), fil='x', b=.25, pas=20, use=1.)
        g = 3
        for i in range(g):
            for j in range(g): X, Y = (-w / 2 + 2 + (w - 4) * i / g, 2 + (h - 4) * j / g), ((w - 4) / g, (h - 4) / g); q.plaque([(X[0], X[1], .1), (X[0] + Y[0], X[1], .1), (X[0] + Y[0], X[1] + Y[1], .1), (X[0], X[1] + Y[1], .1)], 'dehors', (1 / p.teinte) * .8)
        p.l += [tourner(t, rx=-a, d=(x, -h / 2, 1.2)) for t in q.l]
    if ouverte: p.tuyau([(14, 27, 13.5), (15, 30, 6), (16, 33, 1)], .35, 5); p.plaque([(-19.5, -33, -2.8), (19.5, -33, -2.8), (19.5, 33, -2.8), (-19.5, 33, -2.8)], 'dehors', (1 / p.teinte) * 1.3)
    p.garder('fenetre-haute-' + ('ouverte' if ouverte else 'fermee'), (L, H, 7))

def presentoir():
    """Un présentoir mural : deux tablettes étroites, quatre magazines A4 debout. Le mur est en z = 0 ; un magazine s'appuie au fond et pose sur la tablette (y = 3,2 et 36,2)."""
    p = Piece('acajou', CLAIR, 71); L, H = 58, 72   # deux de front, dont un journal de 27 × 35,5
    for s in (-1, 1): p.boite(1.6, H, 3.0, (s * (L / 2 - .8), H / 2, 1.5), fil='y', b=.25, pas=17, use=1.)
    for y in (0, 33): p.boite(L - 3.2, 1.4, 5.0, (0, y + 2.5, 2.5), fil='x', b=.2, pas=12, use=.8); p.boite(L, 3.4, .9, (0, y + 2.9, 5.2), fil='x', b=.22, pas=12, use=1.); p.boite(L - 3.2, 4.4, .8, (0, y + 27.5, .5), fil='x', b=.15, pas=16)
    p.vivre(.08, 40); p.garder('presentoir', (L, H, 5.7))

FAIRE = dict(presentoir=presentoir, travee=lambda: [travee(i) for i in range(3)], montant=montant_seul, joue=joue, casiers=lambda: [casiers(n) for n in (4, 5)], periodiques=lambda: [periodiques(4), periodiques(4, 1), periodiques(3)], table=table, chaises=lambda: [chaise_lattes(0), chaise_lattes(1), chaise_tissu(0), chaise_tissu(1), chaise_pliante()], comptoir=comptoir, chariot=chariot, escabeau=escabeau, bureau=bureau, portes=lambda: [porte_vitree(0), porte_vitree(1)], fenetres=lambda: [fenetre_haute(0), fenetre_haute(1)])
if __name__ == '__main__':
    for n in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else FAIRE): FAIRE[n]()
