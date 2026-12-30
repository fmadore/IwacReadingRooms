"""Appareils, lampes et petites choses. blender -b --factory-startup -P materiel.py [-- noms…]. Origine : là où l'objet se pose ; le devant regarde +z.
Ce qui éclaire porte la matière « tube » : l'assemblage lui donne son numéro de lampe."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piece import *
GRIS, NOIRCI = '#b9b6ab', '#232426'

def ecran():
    """Un écran de bureau, son pied. La dalle (« tube ») fait 47 × 29, un peu penchée en arrière ; l'assemblage y pose le texte."""
    p = Piece('metal', lin(NOIRCI), 101); a = -.09
    p.tour([(0, 0), (12.5, 0), (12.5, .8), (11.5, 1.5), (3, 2.0), (0, 2.0)], (0, 0, -3), 22, 'vinyle', (3, 3, 3)); p.boite(5, 16, 2.4, (0, 9, -5), b=.4, pas=0); q = Piece('metal', lin(NOIRCI), 102)
    q.boite(50.6, 33.4, 2.6, (0, 16.7, -1.2), b=.5, pas=17); q.boite(30, 20, 3.4, (0, 15, -3.6), b=1.2, pas=0)
    for l, h, x, y in ((50.6, 1.6, 0, 32.6), (50.6, 2.8, 0, 1.4), (1.6, 33.4, -24.5, 16.7), (1.6, 33.4, 24.5, 16.7)): q.boite(l, h, 1.0, (x, y, .4), 'vinyle', teinte=(3.4, 3.4, 3.4), b=.25, pas=17)
    q.plaque([(-23.7, 2.8, .2), (23.7, 2.8, .2), (23.7, 31.8, .2), (-23.7, 31.8, .2)], 'tube', (1 / q.teinte), [(0, 0)] * 4); p.l += [tourner(t, rx=a, d=(0, 13.5, -2)) for t in q.l]; p.garder('ecran', (50.6, 47, 25))

def clavier():
    """Un clavier entier, 45 × 15,5 : les lettres claires, les autres touches grises, des creux sombres entre elles."""
    p = Piece('metal', lin('#c9c6ba'), 103); p.boite(45, 1.6, 15.5, (0, 1.1, 0), b=.5, pas=15, rx=.06); u, x0 = 1.9, -21.4; haut = lambda z: 1.93 - .06 * z; CLAIR, GRIS_ = np.array([1.12, 1.12, 1.10]), np.array([.50, .50, .51])
    def fond(x, z, l, h): p.plaque([(x, haut(z + h) + .03, z + h), (x + l, haut(z + h) + .03, z + h), (x + l, haut(z) + .03, z), (x, haut(z) + .03, z)], 'metal', (.16, .16, .16))
    def touche(x, z, l, h, t):
        a, b, y = .09, .30, .62; B = [(x + a, z + h - a), (x + l - a, z + h - a), (x + l - a, z + a), (x + a, z + a)]; H_ = [(x + b, z + h - b), (x + l - b, z + h - b), (x + l - b, z + b * .7), (x + b, z + b * .7)]; b_ = [(X, haut(Z) + .04, Z) for X, Z in B]; h_ = [(X, haut(Z) + y, Z) for X, Z in H_]; p.plaque(h_, 'metal', t, use=.35)
        for i in (0, 1, 3): j = (i + 1) % 4; p.plaque([b_[i], b_[j], h_[j], h_[i]], 'metal', t * .72)
    # les fonctions, puis cinq rangs de quinze unités ; à droite, les flèches et le pavé des chiffres
    fond(x0, -6.5, 15 * u, 1.45); [touche(x0 + k * u, -6.5, u, 1.45, GRIS_ if k in (0, 5.0, 6.0, 7.0, 8.0) else CLAIR) for k in (0, 2, 3, 4, 5, 6.5, 7.5, 8.5, 9.5, 11, 12, 13, 14)]
    for r, larges in enumerate(([1] * 13 + [2], [1.5] + [1] * 12 + [1.5], [1.75] + [1] * 11 + [2.25], [2.25] + [1] * 10 + [2.75], [1.25] * 3 + [6.25] + [1.25] * 4)):
        x, z = x0, -4.5 + r * u; fond(x, z, 15 * u, u)
        for l in larges: touche(x, z, l * u, u, CLAIR if l in (1, 6.25) else GRIS_); x += l * u
    X = x0 + 15 * u + .45; fond(X, -4.5, 3 * u, 2 * u); [touche(X + c * u, -4.5 + r * u, u, u, GRIS_) for c in range(3) for r in range(2)]; fond(X, -4.5 + 4 * u, 3 * u, u); fond(X + u, -4.5 + 3 * u, u, u); [touche(X + c * u, -4.5 + 4 * u, u, u, GRIS_) for c in range(3)]; touche(X + u, -4.5 + 3 * u, u, u, GRIS_)
    X += 3 * u + .45; fond(X, -4.5, 4 * u, 5 * u); [touche(X + c * u, -4.5 + r * u, u, u, GRIS_ if r == 0 or c == 3 else CLAIR) for c in range(4) for r in range(5) if not (c == 3 and r == 4)]
    p.garder('clavier', (45, 2.6, 15.5))

def souris():
    """Une souris, ses deux boutons vers -z et sa molette : le fil part de (0, 1, -5,4)."""
    p = Piece('metal', lin('#c9c6ba'), 104); g = lambda a, k: np.sign(a) * np.abs(a) ** k
    def peau(D): D = np.asarray(D, float); X, Y, Z = D.T; return np.stack([3.05 * g(X, .84) * (1 - .07 * Z), np.maximum(2.7 * g(Y, .86) * (1 + .10 * Z) + .55, 0), 5.5 * g(Z, .86)], 1)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=1); o = de_bm('s', bm); deformer(o, lambda P: peau(P[:, [0, 2, 1]] * [1, 1, -1])); [setattr(q, 'use_smooth', True) for q in o.data.polygons]; p.mettre(tableau(o, 'metal', teinte=p.teinte))
    def rainure(A, large, sens):   # un trait en creux : une bande sombre qui suit la coque
        A = np.array(A, float); A = np.stack([A[:, 0], np.sqrt(np.maximum(0, 1 - (A ** 2).sum(1))), A[:, 1]], 1); C = peau(A) + [0, .02, 0]; e = np.array(sens, float) * large / 2
        for i in range(len(C) - 1): p.plaque([C[i] - e, C[i] + e, C[i + 1] + e, C[i + 1] - e], 'vinyle', (1.2, 1.2, 1.2))
    z = np.linspace(-.06, -.93, 9); rainure([(0, t) for t in z], .13, (1, 0, 0)); x = np.linspace(-.93, .93, 15); rainure([(t, -.06) for t in x], .13, (0, 0, -1))
    p.tour([(0, -.32), (.86, -.32), (.95, -.2), (.95, .2), (.86, .32), (0, .32)], (0, 2.62, -2.7), 14, 'vinyle', (2.2, 2.2, 2.2), rz=math.pi / 2); p.garder('souris', (6.2, 3.8, 11))

def portable():
    """Un ordinateur portable ouvert, 34 × 24."""
    p = Piece('metal', lin('#3a3b3d'), 105); p.boite(34, 1.6, 24, (0, .9, 0), b=.4, pas=12); p.boite(29, .2, 10.5, (0, 1.75, -3.4), 'vinyle', teinte=(1.6, 1.6, 1.6), b=0, pas=0); p.boite(9, .1, 5.5, (0, 1.74, 7), 'vinyle', teinte=(5, 5, 5), b=0, pas=0)
    q = Piece('metal', lin('#3a3b3d'), 106); q.boite(34, 22.5, .9, (0, 11.4, -.5), b=.35, pas=12); q.plaque([(-15.6, 1.8, .02), (15.6, 1.8, .02), (15.6, 21, .02), (-15.6, 21, .02)], 'tube', 1 / q.teinte, [(0, 0)] * 4); p.l += [tourner(t, rx=-.30, d=(0, 1.5, -11.6)) for t in q.l]; p.garder('portable', (34, 24, 31))

def anneau(r0, r1, y, mat, t): P = np.stack([np.concatenate([r * np.cos(w) for r in (r0, r1)]), np.full(2 * n + 2, y), np.concatenate([r * np.sin(w) for r in (r0, r1)])], 1); i = np.arange(n); a, b, c, d = i, i + 1, i + n + 1, i + n + 2; F = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, c], 1)]); p.mettre(dict(P=P, N=np.tile([0., 1, 0], (len(P), 1)), UV=np.clip(np.stack([P[:, 0] / 12 + .5, .5 - P[:, 2] / 12], 1), .002, .998), F=F, M=np.full(len(F), NUM[mat]), T=np.tile(t, (len(P), 1)), U=np.zeros(len(P))))
    anneau(.75, 2.0, .12, 'metal', np.array([.55, .56, .58])); anneau(2.0, 5.85, .12, 'texte', np.ones(3)); anneau(5.85, 6.0, .12, 'metal', np.array([.62, .63, .66])); p.tour([(5.96, 0), (6, .03), (6, .12)], (0, 0, 0), n, 'metal', use=0, vif=60); p.garder('disque', (12, .2, 12))

def photocopieur():
    """Un photocopieur de bureau, plus tout jeune : 62 × 62 × 112. Le couvercle bâille sur un journal ; la vitre est en haut, à y = 97."""
    p = Piece('metal', lin(GRIS), 109); D = lin('#5b5c5e')
    p.boite(60, 52, 58, (0, 30, 0), b=1.2, pas=14); p.boite(62, 34, 60, (0, 76, 0), b=1.4, pas=14); p.boite(58, 3.4, 54, (0, 95, -1), teinte=D / p.teinte, b=.6, pas=14)
    for k in range(2): p.boite(56, 20, 1.6, (0, 18 + k * 23, 29.6), b=.6, pas=14); p.boite(18, 3, 1.2, (0, 24.6 + k * 23, 30.6), teinte=D / p.teinte, b=.3, pas=0)
    p.boite(40, 5, 12, (-6, 85.5, 33), b=1.0, pas=14, rx=.35); p.boite(12, 5.6, .5, (-14, 88.4, 36.3), 'vinyle', teinte=(4, 6, 5), b=.1, pas=0, rx=-1.2); [p.boite(1.7, .5, 1.7, (-3 + (k % 3) * 2.6, 88.6 - (k // 3) * .9, 34 + (k // 3) * 2.4), teinte=(.45, .45, .45), b=.15, pas=0, rx=.35) for k in range(9)]; p.boite(3, .5, 2.4, (9, 87.6, 36.4), teinte=lin('#3f7a4c') / p.teinte, b=.2, pas=0, rx=.35)
    p.boite(30, 1.2, 22, (-43, 66, 2), b=.4, pas=11, rz=-.35); p.boite(4, 10, 44, (-31, 72, 0), teinte=D / p.teinte, b=.4, pas=14)
    p.plaque([(-24, 96.9, 23), (24, 96.9, 23), (24, 96.9, -23), (-24, 96.9, -23)], 'vinyle', (5, 6, 6)); q = Piece('metal', lin(GRIS), 110); q.boite(60, 5, 54, (0, 2.5, 27), b=1.4, pas=14); q.boite(54, .8, 48, (0, -.4, 27), teinte=(1.35, 1.35, 1.35), b=.2, pas=14); q.boite(22, 6, 30, (-14, 7, 24), b=1.6, pas=11); p.l += [tourner(t, rx=-.42, d=(0, 97.6, -28.5)) for t in q.l]
    for a in (-1, 1):
        for b in (-1, 1): p.tour([(0, -1), (2.4, -1), (2.7, 0), (2.4, 1), (0, 1)], (a * 25, 2.6, b * 23), 10, 'vinyle', (2, 2, 2), rz=math.pi / 2)
    p.garder('photocopieur', (62, 121, 62))

def globe():
    """Une boule de verre sur une patère de fonte : elle s'accroche au mur, qui est à z = 0. Le centre de la boule est à z = 21."""
    p = Piece('metal', lin('#3a3a38'), 111); p.tour([(0, 0), (6.4, 0), (6.6, .7), (5.2, 1.5), (2.2, 2.2), (1.6, 3.4), (0, 3.4)], (0, -17, 0), 16, rx=math.pi / 2); p.tuyau([(0, -17, 2), (0, -17.4, 9), (0, -17.6, 15), (0, -16.8, 19.4), (0, -14.6, 21)], 1.0, 8); p.tour([(0, -14.8), (3.2, -14.6), (5.4, -13.4), (6.2, -11.6), (6.2, -10.4), (0, -10.4)], (0, 0, 21), 16)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=12.4); o = de_bm('g', bm); deformer(o, lambda P: P[:, [0, 2, 1]] * [1, 1, -1] if False else np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) + np.array([0, 0, 21])); t = tableau(o, 'tube', teinte=(1, 1, 1)); t['UV'] = t['UV'] * 0; p.mettre(t); p.garder('globe', (25, 32, 34))

def reglette(L=124):
    """Un tube nu sous sa réglette, le plafond est à y = 0."""
    p = Piece('metal', lin('#d6d3c8'), 113); p.boite(L, 4.6, 6.4, (0, -2.3, 0), fil='x', b=.5, pas=31, use=.4)
    for s in (-1, 1): p.boite(2.2, 5.0, 3.4, (s * (L / 2 - 1.4), -6.4, 0), b=.4, pas=0)
    p.tuyau([(-L / 2 + 2.4, -7.6, 0), (-L / 4, -7.6, 0), (0, -7.6, 0), (L / 4, -7.6, 0), (L / 2 - 2.4, -7.6, 0)], 1.35, 8, 'tube', 1 / p.teinte); p.l[-1]['UV'] *= 0; p.garder('reglette', (L, 9, 6.4))

def extincteur():
    """Accroché au mur (z = 0), le fond à y = 0."""
    p = Piece('metal', lin('#a3261d'), 115); p.tour([(0, .4), (6, 0), (7.4, 1), (7.6, 3), (7.6, 36), (7.2, 39.4), (5, 42.4), (2.4, 43.6), (2.2, 46), (0, 46)], (0, 0, 9.4), 18, vif=50); p.boite(3.4, 3, 6, (0, 47.4, 10), 'metal', teinte=lin('#2a2a2a') / p.teinte, b=.4, pas=0); p.boite(2, .8, 11, (0, 51, 12.6), teinte=lin('#2a2a2a') / p.teinte, b=.2, pas=0, rx=-.25); p.boite(2, .8, 10, (0, 48.6, 13), teinte=lin('#2a2a2a') / p.teinte, b=.2, pas=0)
    p.tuyau([(2, 47, 10), (8, 47, 11), (10.4, 42, 11.5), (10.2, 30, 11), (9.6, 18, 11), (9.4, 12, 11)], 1.0, 7, 'vinyle', (3 / p.teinte)); p.boite(9, 13, .3, (0, 24, 17.1), 'papier', teinte=1 / p.teinte, b=0, pas=0, f=lambda P: P - np.stack([0 * P[:, 0], 0 * P[:, 0], P[:, 0] ** 2 / 15], 1)); p.boite(4, 9, 2, (0, 30, 1), teinte=lin('#777777') / p.teinte, b=.3, pas=0); p.garder('extincteur', (20, 53, 19))

def registre_ouvert():
    """Un grand registre ouvert : 58 × 40, deux pages bombées. Les pages (« texte ») vont de x = -27 à -1 et de 1 à 27 ; l'assemblage leur donne leur case."""
    p = Piece('toile', lin('#3a2420') * 1.4, 119); p.boite(59, .7, 41, (0, .35, 0), 'toile', 'z', None, .25, 10, use=1.)
    for s in (-1, 1):
        h = 2.6 if s < 0 else 1.9; y = lambda u: .7 + h * (1 - (1 - min(u * 5, 1)) ** 2) * (1 - .12 * u) - .15 * u; o = grille(lambda u, v: (s * (.4 + 27.4 * u), y(u), 19.4 - 38.8 * v), 10, 3); t = tableau(o, 'texte', fil='z'); q = np.stack([(t['P'][:, 0] - (.4 if s > 0 else -27.8)) / 27.4, (19.4 - t['P'][:, 2]) / 38.8], 1); t['UV'] = np.clip(q, .002, .998) + np.array([0 if s < 0 else 1, 0]); t = retourne(t); p.mettre(t)
        for z in (-19.4, 19.4): o = objet('t', [(s * (.4 + 27.4 * k / 6), yy, z) for k in range(7) for yy in (.7, y(k / 6))], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)[::(1 if (s > 0) == (z < 0) else -1)] for k in range(6)]); o.data.shade_flat(); p.mettre(tableau(o, 'tranche', fil='x'))
        o = objet('t', [(s * 27.8, yy, z) for z in (-19.4, 0, 19.4) for yy in (.7, y(1))], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)[::(1 if s < 0 else -1)] for k in range(2)]); o.data.shade_flat(); p.mettre(tableau(o, 'tranche', fil='z'))
    p.garder('registre-ouvert', (59, 3.6, 41))
def retourne(t):
    if t['N'][:, 1].mean() < 0: t['F'] = t['F'][:, ::-1]; t['N'] = -t['N']
    return t

def corbeille():
    p = Piece('metal', lin('#4b4d4c'), 123); p.tour([(0, .3), (11, .3), (11.4, 1), (14.4, 30), (15, 30.6), (14.2, 31), (13.6, 30), (10.8, 1.4), (0, 1.4)], (0, 0, 0), 20); p.garder('corbeille', (30, 31, 30))

def prise():
    """Une multiprise au bout de son fil : le fil court au sol vers -x."""
    p = Piece('metal', lin('#d8d5ca'), 125); p.boite(26, 3.6, 5.4, (0, 1.9, 0), fil='x', b=.6, pas=0); [p.tour([(0, 0), (1.9, 0), (1.8, .3), (1.6, -.6), (0, -.6)], (-8 + k * 5.4, 3.75, 0), 12, 'vinyle', (3, 3, 3)) for k in range(4)]; p.tuyau([(-13, 1.6, 0), (-20, .7, 1), (-34, .5, 5), (-52, .5, 3), (-70, .5, -6), (-92, .5, -7)], .45, 5, 'vinyle', (2, 2, 2)); p.garder('multiprise', (26, 4, 6))

def fantome():
    """Le « fantôme » des bibliothèques : ce qui garde la place d'un volume sorti. Ici un étui de carton fort, vide, à la mesure d'un volume couché ; on l'étire à son épaisseur. Le devant (z = 15,4), nu, reçoit une ligne écrite."""
    p = Piece('carton', (1.12, 1.10, 1.06), 131); L, H, D = 39.5, 3.8, 28.5; z = 1.1
    p.boite(L, .28, D, (0, .14, z), fil='x', b=.06, pas=13, use=.9); p.boite(L, .28, D, (0, H - .14, z), fil='x', b=.06, pas=13, use=.9, f=lambda P: P - np.stack([0 * P[:, 0], .30 * (1 - (P[:, 0] / L * 2) ** 2) * np.clip(.5 - P[:, 2] / D, 0, 1), 0 * P[:, 0]], 1))
    p.boite(L, H - .1, .28, (0, H / 2, z + D / 2 - .1), fil='x', b=.06, pas=13, use=1.); p.garder('fantome', (L, H, D))

def ficelle_defaite():
    """Une ficelle que l'on a dénouée et laissée là, à plat. Où elle se croise, elle passe par-dessus."""
    c = np.array([(-22, 10), (-16, 13), (-7, 9), (2, -3), (9, -12), (17, -11), (18.5, -1), (10, 7), (-2, 3.5), (-11, -8), (-19, -12), (-24, -5), (-17, 1.5), (-4, 6), (8, 13.5), (19, 11), (25, 14)], float); t = np.linspace(0, len(c) - 1.001, 74); i = t.astype(int); s = (t - i)[:, None]; q = lambda k: c[np.clip(i + k, 0, len(c) - 1)]
    C = .5 * (2 * q(0) + (q(1) - q(-1)) * s + (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2)) * s ** 2 + (3 * q(0) - q(-1) - 3 * q(1) + q(2)) * s ** 3); d = np.hypot(*(C[:, None] - C[None]).transpose(2, 0, 1)); n = np.arange(len(C)); haut = np.array([np.exp(-(d[k][n < k - 6] / 1.3) ** 2).max(initial=0) for k in n]) * .55
    p = Piece('ficelle', (.76, .72, .62), 133); p.tuyau(np.stack([C[:, 0], .24 + haut, C[:, 1]], 1), .24, 4, 'ficelle'); p.garder('ficelle-defaite', (49, 1, 27))

FAIRE = dict(fantome=fantome, ficelle=ficelle_defaite, ecran=ecran, clavier=clavier, souris=souris, portable=portable, photocopieur=photocopieur, globe=globe, reglette=reglette, extincteur=extincteur, registre=registre_ouvert, corbeille=corbeille, prise=prise)
if __name__ == '__main__':
    for n in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else FAIRE): FAIRE[n]()
