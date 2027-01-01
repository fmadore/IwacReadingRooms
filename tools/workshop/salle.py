"""La salle entière, assemblée d'après les données. python salle.py [dossier]   → salle.npz et salle.json, dans local/

Le hasard est tiré avec des graines fixes : deux exécutions donnent la même salle.
Ce qui est vrai : les titres, les dates, le nombre de signets. Ce qui est inventé : la place de chaque chose.
"""
import json, sys, os
import numpy as np
from objets import *

from chemins import DATA, LOCAL
lire = lambda n: json.load(open(os.path.join(DATA, n), encoding='utf-8'))
H = np.pi / 2

class Salle:
    def __init__(s): s.m, s.obj, s.txt, s.decor, s.notes, s.flanc = [], [], [], [], [], {-65: (-156, 0)}   # flanc : où est le côté de chaque meuble, pour y coller et y écrire
    def mettre(s, m, n=0): s.m.append(m.objet(n) if n else m); return m
    def objet(s, **k): s.obj.append(k); return len(s.obj)
    def texte(s, **k): s.txt.append(k); return len(s.txt) - 1

def ecrit(m, i): m = m.copie(); m.UV = np.stack([i + .002 + .996 * m.UV[:, 0], m.UV[:, 1]], 1); return m   # numéro du texte dans la partie entière de u
def alea(*k): return np.random.default_rng([20131, *k])

X0, X1, Z0, Z1, HAUT = -222, 140, -600, 300, 300
FEN = dict(fond=dict(x=(-85, 45), y=(92, 242)), droite=dict(z=(40, 200), y=(98, 243)))
SOLEIL = unit(np.array([-.70, -.52, -.49]))

def murs(S):
    r = alea(1); mur = (1, 1, 1); pl = couleur('#8b8a86')
    def pan(l, h, t, ry, trou=None, mat='mur', pas=9):   # panneau vertical, face vers +z, avec une ouverture éventuelle (x0, x1, y0, y1)
        q = [(-l / 2, l / 2, 0, h)] if not trou else [(-l / 2, trou[0], 0, h), (trou[1], l / 2, 0, h), (trou[0], trou[1], 0, trou[2]), (trou[0], trou[1], trou[3], h)]
        for a, b, c, d in q:
            if b - a < .1 or d - c < .1: continue
            f = lambda u, v: np.stack([a + u * (b - a), c + v * (d - c), 0 * u], 1); m = nappe(f, max(1, int((b - a) / pas)), max(1, int((d - c) / pas)), mat, l=1, h=1); m.UV = np.stack([m.P[:, 0], m.P[:, 1]], 1); S.mettre(m.tr(t, ry=ry), -1)
        if trou:   # l'épaisseur du mur dans l'ouverture
            a, b, c, d = trou; e = 14
            for m in (boite(b - a, .1, e, 0, 8, 'mur').tr(((a + b) / 2, c, -e / 2)), boite(b - a, .1, e, 0, 8, 'mur').tr(((a + b) / 2, d, -e / 2)), boite(.1, d - c, e, 0, 8, 'mur', 'y').tr((a, (c + d) / 2, -e / 2)), boite(.1, d - c, e, 0, 8, 'mur', 'y').tr((b, (c + d) / 2, -e / 2))): S.mettre(m.tr(t, ry=ry))
    cx, cz = (X0 + X1) / 2, (Z0 + Z1) / 2; L, P = X1 - X0, Z1 - Z0; f, d = FEN['fond'], FEN['droite']
    pan(L, HAUT, (cx, 0, Z0), 0, (f['x'][0] - cx, f['x'][1] - cx, *f['y'])); pan(L, HAUT, (cx, 0, Z1), np.pi)
    pan(P, HAUT, (X0, 0, cz), H); pan(P, HAUT, (X1, 0, cz), -H, (d['z'][0] - cz, d['z'][1] - cz, *d['y']))
    m = nappe(lambda u, v: np.stack([X0 + u * L, 0 * u + HAUT, Z0 + v * P], 1), 24, 60, 'mur', l=L, h=P); m.N[:] = [0, -1, 0]; S.mettre(orienter(m), -1)
    m = nappe(lambda u, v: np.stack([X0 + u * L, 0 * u, Z0 + v * P], 1), 45, 112, 'sol', l=L, h=P); m.N[:] = [0, 1, 0]; S.mettre(orienter(m), -1)
    for l, t, ry in ((L, (cx, 0, Z0), 0), (L, (cx, 0, Z1), np.pi), (P, (X0, 0, cz), H), (P, (X1, 0, cz), -H)): S.mettre(boite(l, 11, 1.2, .3, 9, 'mur', 'x', pl).tr((0, 5.5, .6)).tr(t, ry=ry))
    # fenêtres : lames, cadre, grille ; dehors, un plan lumineux
    for nom, l, h, t, ry in (('fond', f['x'][1] - f['x'][0], f['y'][1] - f['y'][0], ((f['x'][0] + f['x'][1]) / 2, f['y'][0], Z0 - 6), 0), ('droite', d['z'][1] - d['z'][0], d['y'][1] - d['y'][0], (X1 + 6, d['y'][0], (d['z'][0] + d['z'][1]) / 2), -H)):
        if nom == 'fond': r_ = alea(20); e, (a, b), g_ = 6.5, fenetre_bois(r_, l - 13, h - 13), grille_lobes(l, h)
        else: e, (a, b), g_ = 3, fenetre(r, l - 6, h - 6, 13, .62), grille(l, h, 21.6)
        S.mettre(a.tr((0, e, 0)).tr(t, ry=ry)); S.mettre(b.tr((0, e, 0)).tr(t, ry=ry)); S.mettre(g_.tr((0, 0, -8)).tr(t, ry=ry))
        m = nappe(lambda u, v: np.stack([(u - .5) * l * 1.5, (v - .1) * h * 1.3, 0 * u - 26], 1), 2, 2, 'dehors', l=1, h=1); S.mettre(m.tr(t, ry=ry))
    b = couleur('#5b4a3b'); y, z = 253, Z0 + 8.6; S.mettre(tube([[-99, y, z], [-7, y - .5, z], [84, y, z]], 1.1, 8, 'metal', b)); S.mettre(fusion([boite(1.6, 3.4, 9.4, .3, 9, 'metal', 'z', b).tr((x, y - 1.0, Z0 + 4.6)) for x in (-93, -7, 78)] + [tour([(0, -1.9), (1.5, -1.3), (2.0, 0), (1.5, 1.3), (0, 1.9)], 10, 'metal', b).tr((x, y, z)) for x in (-100, 85)]))
    n = S.texte(genre='tissu', lignes=[''])
    for m in rideau(r_, 27, 180): S.mettre(ecrit(m, n).tr((54, 72.4, z)))
    # électricité : gaine, prise, interrupteur, tubes au plafond
    g = couleur('#cfcabd'); S.mettre(tube([[X1 - 1, HAUT, -250], [X1 - 1, 150, -250], [X1 - 1, 146, -252], [X1 - 1, 146, -330], [X1 - 1, 142, -334], [X1 - 1, 36, -334]], .9, 6, 'metal', g)); S.mettre(prise().tr((X1, 32, -334), ry=-H)); S.mettre(tube([[60, HAUT, Z0 + 1], [60, 96, Z0 + 1], [62, 92, Z0 + 1.4], [70, 88, Z0 + 1.4]], .8, 6, 'metal', g))
    for z in (-60, -300, -520): a, b = tube_neon(); S.mettre(a.tr((-20, HAUT, z), ry=H)); S.mettre(b.tr((-20, HAUT, z), ry=H))
    S.mettre(climatiseur(r).tr((102, 26, Z0)))

def etiqueter(S, z, y, lignes, r, genre='a4', l=21, h=29.7, gondole=1.0, x=-95 + .12):
    i = S.texte(genre=genre, lignes=lignes); S.mettre(ecrit(feuille(r, l, h, gondole).tr((0, 0, 0), rz=r.normal(0, .018)).tr((x, y, z), ry=H), i))

def liasses(S, r, m, cx, cz, niveaux, haut=2, cols=3, vide=.1, fin=3, P=50, trous=()):
    """Remplit une bibliothèque de paquets ficelés, plus ou moins droits. trous : les places (tablette, colonne) vidées ; le bois y est resté plus clair."""
    for k, y in enumerate(niveaux):
        for c in range(cols):
            if (k, c) in trous:
                x = (c - (cols - 1) / 2) * (117 / cols); S.mettre(nappe(lambda u, v: np.stack([(u - .5) * 34, m.creux[k](x + (u - .5) * 34) + .05, (.5 - v) * 29], 1), 5, 2, 'acajou', (1.55, 1.6, 1.6), l=29, h=34).tr((cx + x, y, cz + P / 2 - 17.5), ry=.03)); continue
            if r.random() < vide: continue
            x = (c - (cols - 1) / 2) * (117 / cols) + r.normal(0, 1.2); h = 0; n = haut if r.random() > .2 else 1; dy = m.creux[k](x)
            if r.random() < .10:   # un paquet debout, qui penche
                q = liasse(r, 30, 26, r.uniform(9, 13), 5, fin, 3); a = r.choice([-1, 1]); S.mettre(q.tr((0, 0, 0), rz=a * (H - .12)).tr((cx + x + a * 5, y + dy + 14.6, cz + 5 + r.normal(0, 2)), ry=r.normal(0, .06))); continue
            for j in range(n):
                e = r.uniform(11, 17.5); 
                if h + e > 38: break
                q = liasse(r, r.uniform(29, 35), r.uniform(26, 30), e, int(r.integers(5, 7)), fin, 3, ficelle=r.random() < .85, desordre=r.uniform(.8, 2.2)); S.mettre(q.tr((cx + x + r.normal(0, .8), y + dy + h, cz + P / 2 - 17 + r.normal(0, 2.6)), ry=r.choice([0, np.pi]) + r.normal(0, .09))); h += e * .985
            if h < 31 and r.random() < .75:   # quelques feuilles jetées par-dessus
                q = journal(r, 28, 38, r.uniform(.5, 1.6), 4, 5, 1.4).teinter(jauni(r, .5)); S.mettre(q.tr((cx + x + r.normal(0, 3), y + dy + h + 1.0, cz + P / 2 - 19 + r.normal(0, 3)), ry=r.normal(0, .45)))
                if r.random() < .4: q = journal(r, 28, 38, r.uniform(.5, 2.2), 4, 5, 1.8).teinter(jauni(r, .5)); S.mettre(q.tr((cx + x + r.normal(0, 4), y + dy + h + 2.6, cz + P / 2 - 18 + r.normal(0, 3)), ry=r.normal(0, .7)))

COUL = {'cuir': ['#9a6a3c', '#8d5a34', '#a37a4a'], 'marbre': ['#5a3322', '#39291f', '#6f4129', '#4a3a2c', '#5e2f22'], 'toile': ['#66302b', '#3c4b3c', '#7d6c55', '#302e2b', '#70492f', '#565a40']}
def reliure(an, r):
    g = 'cuir' if an < 1990 else 'marbre' if an < 2010 else 'toile'; q = COUL[g]; return g, np.array(couleur(q[{'cuir': 0, 'marbre': an % 5, 'toile': (an * 5 + 1) % 6}[g]])) * r.uniform(.9, 1.1)

def fantome(S, de, a, pos, ry, y):
    """Une fiche glissée entre deux volumes, là où des années manquent : elle pend devant le dos du volume du dessous, et dit où elles sont."""
    r = alea(41, de); l, h, av = 8.4, 12.5, 2.3; m, b = fiche_pendue(r, l, h, av, biais=.05); lin = np.array(couleur('#e6dfca')); p = (16.6, y - pos[1] + .03, 15.2)
    n = S.texte(genre='fichette', lignes=['BERLIN', f'{de}–{a % 100:02d}'], l=l, h=h + 1.2, haut=round((1.2 + av + 1.6) * 5 / l, 2), papier='#e6dfca', encre='#26262e')
    S.mettre(ecrit(m, n).tr(p).tr(pos, ry=ry)); S.mettre(b.teinter(lin * .8).tr(p).tr(pos, ry=ry)); c = rot(ry) @ np.array([16.6, 0, 18.6]) + pos
    S.notes.append(dict(quoi='lacune', de=de, a=a, p=[round(float(c[0]), 1), round(float(y) - 6.5, 1), round(float(c[2]), 1)], r=8.5))

def togo_presse(S, coup):
    r = alea(2); m = meuble(r, fleche=.35); cx, cz = -156, -65; S.mettre(m.tr((cx, 0, cz))); niv = (8, 51, 94, 137, 180)
    vol = {}
    for c in coup:
        if c['j'] != 'Togo-Presse': continue
        a, mo, j = (list(map(int, c['d'].split('-'))) + [15])[:3]; t = (mo - 1) // 3 + 1; vol.setdefault((a, t), []).append((c['f'], ((mo - 1) % 3 * 30.4 + j - .5) / 91.3))
    cles = sorted(vol); rang = {180: [k for k in cles if k[0] < 2004], 137: [k for k in cles if 2004 <= k[0] <= 2007], 94: [k for k in cles if k[0] in (2008, 2009)], 51: [k for k in cles if 2010 <= k[0] <= 2013], 8: [k for k in cles if k[0] > 2013]}
    for y, ks in rang.items():
        n = (len(ks) + 1) // 2; k = niv.index(y)
        for p, pile in enumerate((ks[:n], ks[n:])):
            x = (-190.5, -133.5)[p]; h = m.creux[k](x - cx) * .8; avant = None
            for (a, t) in pile:   # le premier trimestre en bas de la pile
                if p == 0 and avant and a > avant[0] + 1: fantome(S, avant[0] + 1, a - 1, avant[1], avant[2], y + h)
                T = round(r.uniform(6.0, 7.2), 2); g, col = reliure(a, r); ry = float(np.clip(r.normal(0, .034), -.06, .06)); pos = np.array([x + r.normal(0, 1.5), y + h, cz + 25 - 2.9 - 16.6 + np.clip(r.normal(-.4, 1.5), -3.4, 2.2)])
                n_ = S.objet(g='volume', k=f'volume-togo-presse-{a}-t{t}', T=T, genre=g, teinte=[round(float(q), 4) for q in col], p=[round(float(q), 2) for q in pos], ry=round(float(ry), 4), signets=[f for f, _ in sorted(vol[a, t], key=lambda q: q[1])])
                livre = volume(r, 42, 31, T, g, col, cahiers=True)
                v = [livre, ecrit(etiquette_dos(livre, x0=-2, l=27, h=3.6), S.texte(genre='dos', lignes=['TOGO-PRESSE', f'{a}', f'{t}']))]
                for i, (f, u) in enumerate(sorted(vol[a, t], key=lambda q: q[1])):
                    ys = T - .5 - u * (T - 1.0); s = languette(r, r.uniform(1.6, 2.2), r.uniform(3.4, 5.0), r.uniform(.8, 1.15), bas=-(ys + h - m.creux[k](x - cx) * .8) + .05, rang=i); v.append(s.teinter(r.uniform(.82, 1.12)).tr((20.6, ys, r.uniform(-10, 11)), ry=r.normal(0, .05)))
                S.mettre(fusion(v).tr(pos, ry=ry), n_); h += T + .05; avant = (a, pos, ry)
            if y == 180 and p == 1: q = liasse(r, 31, 27, 10, 5, 4, 4); S.mettre(q.tr((x + 3, y + h, cz + 5), ry=.12))
    # au-dessus : cartons, ramettes et paquets sans nom
    for q, x, z, ry in ((carton(r, 44, 33, 27), -196, -66, .08), (liasse(r, 34, 28, 13, 6, 4, 4), -150, -62, -.1), (liasse(r, 33, 27, 11, 6, 4, 4), -149, -63, .16), (ramette(r), -117, -60, .22)): S.mettre(q.tr((x, 228.4 + (13 if q.P[:, 1].max() < 12.5 and x == -149 else 0), z), ry=ry))
    an = sorted({k[0] for k in cles}); etiqueter(S, -64.2, 168, ['TOGO-PRESSE', *an], r, 'a4-titre'); etiqueter(S, -66, 131, ['1970'], r, 'a4-date', 21, 14.8, 1.4); return cles

# lu sur les fiches que la bibliothèque a glissées dans ses piles ; le bleu, ici, est réservé à la collection
PAPIERS = {'jaune': '#e3cd74', 'rose': '#dba7ba', 'blanc': '#e1ddd2'}
def fiches(S, r, sort, t, ry, liste, bord=None):
    """liste : (couche, x, couleur, lignes), de bas en haut. bord : hauteur de la tablette, que les fiches du bas doivent enjamber."""
    mis = []
    for i, x, c, lignes in liste:
        p = sort(i, x); av = r.uniform(.2, .7)
        if bord is not None and p[1] < 10.5: av = max(av, 2.4 + r.uniform(0, .3))
        for q, a in mis:
            if abs(q[0] - x) < 5.9 and p[1] - q[1] < 10.5: av = max(av, a + .62)
        mis.append(((x, p[1]), av)); n = S.texte(genre='fichette', lignes=lignes, l=5.0, h=10.8, haut=round(1.75 + av, 2), papier=PAPIERS[c], encre='#1f3f39' if r.random() < .6 else '#26262e'); a, b = fiche_pendue(r, 5.0, 9.6, av, teinte=np.ones(3) * r.uniform(.9, 1.06)); lin = np.array(couleur(PAPIERS[c]))
        S.mettre(ecrit(a, n).tr(p).tr(t, ry=ry)); S.mettre(b.teinter(lin * .8).tr(p).tr(t, ry=ry))

def autres(S):
    N = (8, 51, 94, 137, 180)
    for i, (z, lab, vide) in enumerate(((-200, [('a4-titre', 'lexpress', 170, -199, 1.0)], .06), (-335, [('a4-titre', 'le-point', 168, -334, 1.2)], .08), (-470, [('a4-texte', 'marches', 172, -469, .8), ('a4-texte', 'autre', 137, -471, 1.4)], .16))):
        r = alea(3, i); m = meuble(r, pas=9, fleche=.9); cx = -156 + r.normal(0, .6); a = r.normal(0, .004); S.flanc[z] = (cx, a); S.mettre(m.tr((cx, 0, z), ry=a)); liasses(S, r, m, cx, z, N, vide=vide, fin=3 if i == 0 else 2, trous=[[(2, 2)], [(3, 1)], []][i])
        for g, k, y, zz, go in lab: etiqueter(S, zz, y, [k], r, g, gondole=go, x=cx + 61 + .15)
        x = -205
        while x < -108:   # sur le dessus
            q = [carton(r, r.uniform(38, 46), r.uniform(29, 35), r.uniform(22, 31), pas=9), liasse(r, 33, 28, r.uniform(11, 16), 5, 3, 3), ramette(r), carton(r, 40, 31, 26, pas=9)][r.integers(4)]; l = q.P[:, 0].max() - q.P[:, 0].min(); S.mettre(q.tr((x + l / 2, 228.4, z + r.normal(2, 2)), ry=r.normal(0, .1)))
            if r.random() < .35 and q.P[:, 1].max() < 32: S.mettre(liasse(r, 32, 27, r.uniform(9, 13), 5, 3, 3).tr((x + l / 2, 228.4 + q.P[:, 1].max() - .6, z + 1), ry=r.normal(0, .25)))
            x += l + r.uniform(1, 9)
    # rayonnage d'acier, à droite
    r = alea(4); m = cornieres(r); cx, cz = 93.6, -353; S.mettre(m.tr((cx, 0, cz)))
    creme = ['#caa679', '#c39a6b', '#d2b28a', '#b98f68']   # demi-reliures à dos clair, toiles vertes et mauves à pièce de titre rose : vues sur place
    for y, piles in ((154, ('cccm', 'vccc')), (10, ('vccvc', 'cmccc'))):
        for x, suite in zip((-22.4, 21.6), piles):
            h = 0
            for g in suite:
                T = r.uniform(5.9, 7.6); L = r.uniform(39, 41.5)
                teinte = creme[r.integers(4)] if g == 'c' else {'v': '#2c4736', 'm': '#6d5c64'}[g]
                t = np.array(couleur(teinte)) * r.uniform(.88 if g == 'c' else .9, 1.1)
                livre = volume(r, L, 30, T, 'marbre' if g == 'c' else 'toile', t)
                piece = piece_titre(livre, -L * .27, 5.4, t * .62, 'cuir', .9) if g == 'c' else piece_titre(livre, -L * .30, 5.0)
                S.mettre(fusion([livre, piece]).tr((cx + x + r.normal(0, .9), y + .6 + h, cz + 5.4 + r.normal(0, .9)), ry=r.normal(0, .028))); h += T + .03
    for y, x, l, h, n, liste in ((106, -22.5, 35, 34, 10, [(0, -12.6, 'jaune', ['N. ECHO', '2001']), (0, 3.4, 'jaune', ['N. ECHO', '2000']), (1, -6.4, 'jaune', ['N. ECHO', '1999']), (2, .8, 'jaune', ['N. ECHO', '1997']), (3, -13.4, 'rose', ['L’AURORE', '2000']), (5, -3.4, 'jaune', ['MOTION', '1994']), (6, 5.6, 'blanc', ['COMBAT', 'DU PEUPLE', '2001'])]),
                                 (106, 21.4, 34, 19, 6, [(0, -9.0, 'jaune', ['CARREFOUR', '2001']), (0, 6.8, 'jaune', ['CARREFOUR', '1998']), (1, -3.2, 'jaune', ['CARREFOUR', '1996']), (2, 1.9, 'jaune', ['CARREFOUR', '1997']), (3, -8.4, 'rose', ['CARREFOUR', '1992', 'à 1995'])]),
                                 (58, -21.8, 35, 24, 7, [(1, 8.8, 'jaune', ['REPORTER', '2001']), (2, -6.6, 'blanc', ['1999']), (4, -11.4, 'rose', ['REGARD', '2001']), (4, .9, 'rose', ['REGARD', '2000'])]), (58, 21.8, 34, 29, 8, [])):
        m, sort = pile_presse(r, l, 30, h, n); t = (cx + x, y + .5, cz + 5.2); S.mettre(m.tr(t)); fiches(S, r, sort, t, 0, liste, y)
        if h < 22: S.mettre(journal(r, 28, 38, 1.2, 5, 6, 1.8).teinter(jauni(r, .7)).tr((t[0] + 1, y + h + .6, t[2]), ry=.3))
    S.mettre(liasse(r, 34, 28, 14, 6, 3, 3).tr((cx - 20, 202.6, cz), ry=.1)); S.mettre(carton(r, 42, 32, 28, pas=9).tr((cx + 22, 202.6, cz), ry=-.08)); S.mettre(liasse(r, 33, 27, 12, 6, 3, 3).tr((cx - 21, 216.4, cz), ry=-.2))

def desordre(S):
    """Ce qui traîne : paquets en attente au fond des travées et le long des murs, feuilles tombées de leur pile. L'allée, elle, est dégagée : on y passe."""
    r = alea(9); B = lambda h, n=6: liasse(r, r.uniform(31, 36), r.uniform(26, 30), h, n, 4, 4, ficelle=r.random() < .8, desordre=r.uniform(1, 2.4))
    for (x, z, n, a) in ((-203, 6, 4, H), (-204, 40, 3, H), (-172, 92, 2, .5), (-201, -112, 4, H), (-200, -151, 2, H), (-201, -247, 3, H), (-201, -388, 4, H), (-199, -424, 2, H), (118, -20, 2, H), (113, 82, 3, H), (116, 118, 4, H), (30, -548, 2, .2), (-30, -556, 2, 1.2)):   # au pied des murs, au fond des travées
        h = 0; pose = (lambda m: m) if (x, z) == (118, -20) else S.mettre   # là se tient maintenant le présentoir
        for i in range(n): e = r.uniform(10, 16); pose(B(e, 5).tr((x + r.normal(0, 1.1 + .5 * i), h, z + r.normal(0, 1.1 + .5 * i)), ry=a + r.normal(0, .12) + r.choice([0, np.pi]))); h += e * .985
        if r.random() < .6: pose(journal(r, 28, 39, r.uniform(.6, 1.8), 5, 6, 1.6).teinter(jauni(r, .5)).tr((x + r.normal(0, 2), h + 1.1, z + r.normal(0, 2)), ry=a + r.normal(0, .5)))
    S.mettre(carton(r, 41, 31, 28).tr((-172, 0, 52), ry=.22)); S.mettre(B(12).tr((-173, 28.3, 51), ry=.5))
    S.mettre(panneaux(alea(22)).tr((X0 + .4, 0, 88), ry=H))
    pose = lambda m: S.mettre(m.tr((0, 0, 0), rx=-.16).tr((-211, 0, 146), ry=H + .05)); pose(carton_a_dessin(r)); pose(ecrit(nappe(lambda u, v: np.stack([5 + (u - .5) * 25, 38 + (v - .5) * 9.5 + .5 * (u - .5), 1.22 + .22 * u ** 4 * v ** 3], 1), 5, 3, 'texte', l=1, h=1), S.texte(genre='bout', lignes=['AFFICHES'], l=25, h=9.5, papier='#e9e4d6')))   # un carton à dessin appuyé contre le mur
    rel = Relief(-160, -500, 300, 720, 1.0, 0)   # feuilles et journaux tombés : chacun près de la pile qu'il a quittée
    for x, z, a, l, h, e in ((-34, -34, .5, 29, 41, .6), (-31, -236, 1.3, 29, 41, .7), (-150, -262, .3, 29, 41, .5), (-128, -279, 1.35, 29, 41, .9), (-152, -404, 1.8, 29, 41, .6),
                             (82, 98, -.6, 29, 41, .5), (-126, 178, .9, 29, 41, .5), (-46, -470, .4, 29, 41, .5), (62, -452, -.5, 21, 29.7, .06)):
        S.mettre(draper(r, rel, x, z, a + r.normal(0, .12), l, h, e, 5, 7, raide=.8, cornes=r.choice([0, 1.2, 2.4]), froisse=.3, mat='imprime' if h > 30 else 'papier').teinter(jauni(r, .55 if h > 30 else .12)))

def froisse(S):
    """Au fond de la dernière travée, sous la fenêtre : des journaux jetés en tas, deux volumes par-dessus."""
    r = alea(21); x, z = -121, -560; rel = Relief(x - 50, z - 40, 100, 76, .8, 0)
    for q in (liasse(r, 33, 28, 13, 5, 4, 4, ficelle=False, desordre=2.6).tr((x - 9, 0, z - 9), ry=.5), liasse(r, 32, 27, 9, 4, 4, 4, ficelle=False, desordre=3.0).tr((x + 11, 0, z + 4), ry=-.4)): S.mettre(q); rel.poser(q)
    for i in range(11): S.mettre(draper(r, rel, x + r.normal(0, 13), z + r.normal(0, 8), r.uniform(0, 3.1), 29, 41, r.uniform(.6, 1.1), 7, 9, raide=.45, cornes=r.choice([0, 2.4, 4.6]), froisse=.75).teinter(jauni(r, .75)))
    for dx, dz, ry, rx, rz, T, t in ((8, 3, .8, .16, -.10, 4.4, '#4b463f'), (-16, -4, 2.3, -.12, .15, 3.6, '#3a2a22')):
        q = np.meshgrid(np.linspace(-13, 13, 6), np.linspace(-9, 9, 6)); h = rel.lire(x + dx + q[0], z + dz + q[1]).max() - 1.2; m = volume(r, 36, 27, T, 'marbre', couleur(t), fin=False).tr((0, 0, 0), rx=rx, rz=rz).tr((x + dx, h, z + dz), ry=ry); S.mettre(m); rel.poser(m)

def reserve(S):
    """Le mur de droite : cartons empilés, ramettes, paquets posés là en attendant."""
    r = alea(5); C = lambda *a, **k: carton(r, *a, **k)
    for q, p, ry in ((C(46, 35, 34), (114, 0, -292), .05), (C(44, 34, 31), (115, 34, -291), -.09), (ramette(r), (112, 65, -288), .3), (C(48, 36, 36), (113, 0, -240), -.06), (C(45, 34, 33), (111, 36, -241), .12), (C(42, 32, 28), (114, 69, -239), -.05),
                     (C(46, 36, 32), (112, 0, -186), .1), (C(43, 33, 30, rabats=(3.5, 3.9, 4.0, 2.4)), (113, 32, -187), -.12), (liasse(r, 35, 29, 15, 7, 4, 4), (114, 0, -141), H + .1), (liasse(r, 34, 28, 14, 7, 4, 4), (113, 14.8, -140), H - .16), (liasse(r, 33, 28, 12, 6, 4, 4), (115, 28.5, -142), H + .3),
                     (ramette(r), (124, 0, -101), .12), (liasse(r, 34, 28, 13, 6, 4, 4), (120, 0, -58), H - .2), (liasse(r, 33, 27, 11, 6, 4, 4), (119, 12.8, -57), H + .14)):
        if -60 < p[2] < -50: continue   # ces deux paquets ont laissé la place au présentoir
        S.mettre(q.tr(p, ry=ry + H if q.P[:, 0].max() > 17.6 and ry < 1 and ry > -1 else ry))
    livre = volume(alea(23), 42, 31, 8.4, 'marbre', couleur('#5d3b26'))
    S.mettre(fusion([livre, piece_titre(livre, -11, 5.8, '#7e2424')]).tr((112, 97.4, -240), ry=-H + .2))   # un gros volume laissé sur les cartons
    rel = Relief(80, -225, 70, 80, sol=52)   # journaux jetés dans le carton ouvert
    for _ in range(4): S.mettre(draper(r, rel, 113 + r.normal(0, 3), -187 + r.normal(0, 3), r.uniform(-.6, .6), 28, 38, 1.0, 5, 6).teinter(jauni(r, .7)))
    # le long des meubles : paquets par terre
    for q, p, ry in ((liasse(r, 34, 28, 14, 7, 4, 4), (-79, 0, -326), H + .08), (liasse(r, 33, 27, 12, 6, 4, 4), (-80, 13.6, -325), H - .13), (volume(r, 40, 29, 5.8, 'toile', couleur('#70492f')), (-79, 25.6, -326), H - .3), (C(40, 31, 27), (-77, 0, -462), H + .1), (liasse(r, 32, 27, 12, 6, 4, 4), (-78, 27.2, -461), H - .1)): S.mettre(q.tr(p, ry=ry))

def une(m, i):
    """La première page d'un numéro : l'image n° i sur la face du dessus."""
    n = m.n_dessus; uv = m.UV.copy(); uv[:n, 0] = i + .002 + .996 * m.UV[:n, 0] / m.UV[:n, 0].max(); uv[:n, 1] = 1 - m.UV[:n, 1] / m.UV[:n, 1].max(); m.UV = uv; return m

def signet_libre(r, m, avant, apres, oeil, tours=40, rang_chaise=None):
    """Le signet d'un journal posé à plat. On l'a glissé là où il se voit : parmi quelques places tirées au sort, celle que l'on distingue le mieux en arrivant.
    avant : ce qu'il y avait sous le journal ; apres : la pile finie, qui peut cacher le signet."""
    g = m.P[:m.n_dessus].reshape(m.nu, m.nv, 3); mieux = (-1, None)
    # Sur la chaise les numéros du haut débordent. Les signets du bas doivent dépasser davantage.
    courbe = rang_chaise is not None
    depasse = 2.5 if courbe and rang_chaise < 4 else 0
    k = np.arange(0, 46, .5 if courbe else 1.5)[:, None, None]
    for _ in range(tours):
        bord = r.integers(0, 4); u = r.uniform(.14, .86)
        if bord < 2: q = int(np.clip(round(u * (m.nv - 1)), 1, m.nv - 2)); a, b, t = (g[0, q], g[1, q], g[0, q + 1] - g[0, q - 1]) if bord == 0 else (g[-1, q], g[-2, q], g[-1, q + 1] - g[-1, q - 1])
        else: q = int(np.clip(round(u * (m.nu - 1)), 1, m.nu - 2)); a, b, t = (g[q, 0], g[q, 1], g[q + 1, 0] - g[q - 1, 0]) if bord == 2 else (g[q, -1], g[q, -2], g[q + 1, -1] - g[q - 1, -1])
        d = (a - b) / np.linalg.norm(a - b); n = np.cross(t / np.linalg.norm(t), d); n = n if n[1] > 0 else -n
        # Au bord du siège, suivre la pente du pli pour que le signet ne traverse pas la une.
        a = a - (n * m.ep * .62 if courbe else [0, m.ep * .55, 0])
        s = languette(r, r.uniform(2.0, 2.4), r.uniform(4.6, 6.8) + depasse, r.uniform(.25, .8)); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = d, n, np.cross(d, n), a; s = s.mat4(M)
        dehors = (s.P - a) @ d > .3; s.P[dehors, 1] = np.maximum(s.P[dehors, 1], avant.lire(s.P[dehors, 0], s.P[dehors, 2]) + .12)
        T = s.P[s.F]; c = T.mean(1); aire = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]) / 2; v = oeil - c; v /= np.linalg.norm(v, axis=1, keepdims=True); L = c + v * k   # le chemin du regard, jusqu'au signet
        libre = (L[..., 1] > apres.lire(L[..., 0], L[..., 2]) - .15).all(0) & ((c - a) @ d > .2); note = (np.abs((aire * v).sum(1)) * libre).sum() * r.uniform(.75, 1)
        if note > mieux[0]: mieux = (note, s)
    apres.poser(mieux[1]); return mieux[1]

def signet_plat(r, m, u, avant, long=(4.6, 6.0), leve=.2):
    """Le signet d'un numéro posé à plat : il sort de la tête, un peu relevé, puis retombe sur ce qu'il y a dessous."""
    g = m.P[:m.n_dessus].reshape(m.nu, m.nv, 3); q = int(np.clip(round(u * (m.nu - 1)), 1, m.nu - 2)); a, b, t = g[q, 0], g[q, 1], g[q + 1, 0] - g[q - 1, 0]; d = (a - b) / np.linalg.norm(a - b); n = np.cross(t / np.linalg.norm(t), d); n = n if n[1] > 0 else -n; a = a - [0, m.ep * .55, 0]; d, n = d * np.cos(leve) + n * np.sin(leve), n * np.cos(leve) - d * np.sin(leve)
    s = languette(r, 2.1, r.uniform(*long), r.uniform(.6, .9)); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = d, n, np.cross(d, n), a; s = s.mat4(M); dehors = (s.P - a) @ d > .3; s.P[dehors, 1] = np.maximum(s.P[dehors, 1], avant.lire(s.P[dehors, 0], s.P[dehors, 2]) + .12); return s

def signet_haut(r, m, u, sens, long=(4.4, 6.2)):
    """Un signet qui dépasse de la tête d'un journal debout : il monte, puis se courbe. sens : vers l'avant ou vers l'arrière."""
    g = m.P[:m.n_dessus].reshape(m.nu, m.nv, 3); i = int(np.clip(round(u * (m.nu - 1)), 1, m.nu - 2)); a, b = g[i, 0], g[i, 1]; d = (a - b) / np.linalg.norm(a - b); t = g[i + 1, 0] - g[i - 1, 0]; t /= np.linalg.norm(t); n = np.cross(t, d); n = n * np.sign(n[2] + 1e-9) * -sens; t = np.cross(d, n)
    s = languette(r, 2.1, r.uniform(*long), r.uniform(.9, 1.5)); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = d, n, t, a - np.sign(n[2] * -sens + 1e-9) * 0; return s.mat4(M)

def vrac(S, coup):
    """La presse privée : vingt-six numéros. Les titres dont il ne reste qu'un ou deux numéros se sont perdus dans la salle ; les autres sont mêlés en trois tas."""
    num = {}
    for c in coup:
        if c['j'] != 'Togo-Presse': num.setdefault((c['j'], c['d']), []).append(c['f'])
    r = alea(6); combien = {}
    for t, _ in num: combien[t] = combien.get(t, 0) + 1
    seuls = sorted((k for k in num if combien[k[0]] < 3), key=lambda k: k[1]); cles = sorted(k for k in num if k not in seuls); r.shuffle(cles); lots = {'vrac-carton': cles[:8], 'vrac-chaise': cles[8:15], 'vrac-sol': cles[15:], 'vrac-travee': [seuls[0]], 'vrac-acier': [seuls[1]], 'vrac-tri': [seuls[2]]}; I = {}; assert len(seuls) == 3 and len(lots['vrac-sol']) == 8
    # les deux numéros dont la collection a la une passent devant, ou dessus : ce sont les seules vraies premières pages des tas
    for tas, d in (('vrac-carton', '1995-09-22'), ('vrac-chaise', '1993-08-13')): l = lots[tas]; i = next(i for i, k in enumerate(l) if k[1] == d); l[i], l[-1] = l[-1], l[i]
    arrets = lire('stops.json')
    def numero(m, cle, tas, rang, avant=None, apres=None):
        i = len(I); I[cle] = i; f = num[cle]; n = S.objet(g='journal', k=f[0], tas=tas, rang=rang, une=i, titre=cle[0], date=cle[1], pose=[round(float(q), 3) for q in m.pose]); m.M[m.M == NUM['imprime']] = NUM['une']; m = une(m, i); p = [m]
        for a in range(len(f)):
            if tas == 'vrac-carton':
                u = np.clip((.22, .72, .45)[(rang + a) % 3] + r.uniform(-.1, .1), .1, .9)
                p.append(signet_haut(r, m, u, 1 if (rang + a) % 3 else -1))
            else:
                p.append(signet_libre(r, m, avant, apres, np.array(arrets[tas]['oeil'], float),
                                      rang_chaise=rang if tas == 'vrac-chaise' else None))
        S.mettre(fusion(p), n)
    # 1. le carton ouvert, au pied du meuble : numéros debout, qui débordent
    cx, cz, ry = -66, -62, .16; q = carton(r, 45, 34, 29, rabats=(4.62, 3.6, 3.95, 3.3), vecu=1.3); S.mettre(q.tr((cx, 0, cz), ry=ry)); c, s = np.cos(ry), np.sin(ry)
    ordre = [None, 0, 1, None, 2, 3, 4, None, 5, 6, None, 7]; gx, gy = np.linspace(-26, 26, 53), np.linspace(0, 54, 55); GX, GY = np.meshgrid(gx, gy, indexing='ij'); face = np.full(GX.shape, -15.6) - np.clip(GY - 29, 0, 99) * .22; pied = -14.6   # face : jusqu'où avance ce qui est déjà rangé ; au-dessus du carton, plus rien ne retient
    appui = lambda x, y: (lambda i, j: (lambda a, b, u, v: (face[a, b] * (1 - v) + face[a, b + 1] * v) * (1 - u) + (face[a + 1, b] * (1 - v) + face[a + 1, b + 1] * v) * u)(i.astype(int), j.astype(int), i - i.astype(int), j - j.astype(int)))(np.clip(x + 26, 0, 51.999), np.clip(y, 0, 53.999))
    for i, k in enumerate(ordre):
        e = r.uniform(.7, 1.3); pied = max(pied + r.uniform(1.5, 2.7), face[10:43, 1:6].max() + e); lx = r.normal(0, 3.0); rz = r.normal(0, .045); y0 = 1.2 + 5.2 * (1 - i / 11) * r.uniform(.5, 1) + r.uniform(0, 1.0); U, V = np.meshgrid(np.linspace(-14.5, 14.5, 9), np.linspace(41, 0, 14), indexing='ij'); w = onde(r, .35, 16)
        x = lx + U * np.cos(rz) - V * np.sin(rz); s1 = -.05
        for _ in range(4): c1 = 1 / np.hypot(1, s1); y = y0 + (V * np.cos(rz) + U * np.sin(rz)) * c1; m_ = V > 7; s1 = max(((appui(x, y) + e * .6 - pied) / np.maximum(V * c1, 1e-3))[m_].max(), -.55)
        flop = r.uniform(0, 2.6) * np.clip((V - 26) / 15, 0, 1) ** 2; zz = pied + s1 * V * c1 + r.uniform(.3, 1.3) * np.sin(np.pi * V / 41) - flop + w(np.stack([x, y, 0 * x], -1))
        bas_ = appui(x, y) + e * .6 + .08; zz = np.maximum(zz, bas_)
        for _ in range(14): q_ = np.pad(zz, 1, mode='edge'); zz = np.maximum(zz * .4 + .15 * (q_[2:, 1:-1] + q_[:-2, 1:-1] + q_[1:-1, 2:] + q_[1:-1, :-2]), bas_)
        # ce journal devient le nouvel appui
        dx, dy = GX - lx, (GY - y0) / c1; UU, VV = dx * np.cos(rz) + dy * np.sin(rz), -dx * np.sin(rz) + dy * np.cos(rz); dedans = (np.abs(UU) < 15) & (VV > -1) & (VV < 41.6); a_, b_ = np.clip((UU + 14.5) / 29 * 8, 0, 7.999), np.clip((41 - VV) / 41 * 13, 0, 12.999); ia, ib = a_.astype(int), b_.astype(int); fa, fb = a_ - ia, b_ - ib
        ici = (zz[ia, ib] * (1 - fb) + zz[ia, ib + 1] * fb) * (1 - fa) + (zz[ia + 1, ib] * (1 - fb) + zz[ia + 1, ib + 1] * fb) * fa + e * .55; face = np.where(dedans, np.maximum(face, ici), face)
        P = np.stack([cx + x * c + zz * s, y, cz - x * s + zz * c], -1); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
        if N[..., 0].mean() * s + N[..., 2].mean() * c < 0: N = -N
        m = coque(P, N, 29, 41, e, feuillets=alea(6, 1, i)); m.nu, m.nv, m.ep = 9, 14, e; m.pose = (cx + lx * c + pied * s, cz - lx * s + pied * c, ry); m.T *= np.array(jauni(r, .45), F32)
        if k is None: S.mettre(m)
        else: numero(m, lots['vrac-carton'][k], 'vrac-carton', k)
    # 2. la chaise : une pile qui s'affaisse
    cx, cz, ry = -66, -206, 1.12
    siege = S.mettre(chaise(r).tr((cx, 0, cz), ry=ry))
    # L'assise se creuse au milieu. Le dossier, lui aussi en vinyle, ne porte pas la pile.
    assise = (siege.M == NUM['vinyle']) & (siege.P[siege.F, 1].max(1) < 55)
    rel = Relief(cx - 45, cz - 45, 90, 90, .8, 24)
    rel.poser(siege, faces=assise)
    c, s = np.cos(ry), np.sin(ry)
    k = 0; attente = []
    for i in range(12):
        avant = rel.copie(); g_ = max(0, i - 6)
        dx, dz = r.normal(0, 1.6) + (-1.1, 1.5)[i % 2] * g_ * .8, 1.0 + r.normal(0, 1.2) + 2.5 * g_
        angle = ry + r.normal(0, .09) + (.07, -.05)[i % 2] * g_
        # Le poids des numéros du dessus serre les plis du bas. Les derniers débordent du siège.
        ep = r.uniform(.7, 1.5) * (.68 + .32 * i / 11)
        m = draper(r, rel, cx + dx * c + dz * s, cz - dx * s + dz * c, angle, 29, 41, ep, 7, 10,
                   raide=.72 - .05 * g_, cornes=r.choice([0, 0, 1.6]), feuillets=alea(6, 2, i))
        m.nu, m.nv, m.ep = 8, 11, ep
        m.T *= np.array(jauni(r, .5), F32)
        if i in (0, 1, 3, 5, 9): S.mettre(m)
        else: attente.append((m, lots['vrac-chaise'][k], 'vrac-chaise', k, avant)); k += 1
    for a in attente: numero(*a, rel)
    # 3. par terre : le paquet s'est défait et la pile a glissé vers l'allée
    cx, cz = 80, -112; rel = Relief(cx - 80, cz - 60, 140, 120, .8, 0)
    for a in list(S.m):   # ce qui est déjà contre le mur retient la pile
        if a.lo[0] > 60 and a.hi[1] < 60 and a.hi[2] > cz - 60 and a.lo[2] < cz + 60: rel.poser(a)
    q = liasse(r, 34, 28, 9, 5, 4, 4, ficelle=False, desordre=2.4).tr((cx + 8, 0, cz - 3), ry=.35); S.mettre(q); rel.poser(q); q = liasse(r, 33, 28, 7, 4, 4, 4, ficelle=False, desordre=2.8).tr((cx + 6, 9.0, cz - 1), ry=.12); S.mettre(q); rel.poser(q); k = 0; attente = []
    for i in range(16):
        avant = rel.copie(); t = i / 15; g = 1 - t; dx = 6 - 34 * g ** 1.3 + r.normal(0, 3.0); dz = 4 + r.normal(0, 7) + 12 * g * np.sin(i * 2.4); m = draper(r, rel, cx + dx, cz + dz, r.normal(-.15, .42) + (0 if r.random() < .8 else 1.4), 29, 41, r.uniform(.7, 1.4), 7, 10, raide=.62, cornes=r.choice([0, 0, 1.8, 2.6])); m.nu, m.nv, m.ep = 8, 11, .9; m.T *= np.array(jauni(r, .5), F32)
        if i in (1, 3, 4, 6, 9, 11, 13, 14): S.mettre(m)
        else: attente.append((m, lots['vrac-sol'][k], 'vrac-sol', k, avant)); k += 1
    for a in attente: numero(*a, rel)
    f = [[-4, .25, 20], [6, .2, 26], [16, .2, 22], [27, .2, 30], [38, .2, 24]]; S.mettre(tube(np.array(f) + [cx - 10, 0, cz - 2], .17, 4, 'ficelle', couleur('#cdb98f')))   # la ficelle tombée
    # 4. trois numéros isolés, que l'on ne trouve qu'en marchant : au fond de la deuxième travée, derrière le rayonnage d'acier, sur la table de tri
    for tas, x, z, a, pile in (('vrac-travee', -198, -287, H + .22, 3), ('vrac-acier', 113, -414, -H + .28, 2)):
        rel = Relief(x - 30, z - 30, 60, 60, .8, 0); h = 0
        for i in range(pile): e = r.uniform(10, 14); q = liasse(r, r.uniform(32, 35), r.uniform(27, 30), e, 5, 4, 4, desordre=1.4).tr((x + r.normal(0, 1), h, z + r.normal(0, 1)), ry=H + r.normal(0, .1)); S.mettre(q); h += e * .985
        rel.poser(q); avant = rel.copie(); m = draper(r, rel, x + (5 if tas == 'vrac-travee' else -5) + r.normal(0, .6), z + r.normal(0, 1), a, 29, 41, 1.1, 7, 10, raide=.7, cornes=1.6); m.nu, m.nv, m.ep = 8, 11, .9; m.T *= np.array(jauni(r, .4), F32); numero(m, lots[tas][0], tas, 0, avant, rel)
    rel = Relief(-215, 160, 90, 130, .8, 74); avant = rel.copie(); m = draper(r, rel, -156, 180, H + .16, 29, 41, 1.2, 7, 10, raide=.8, cornes=1.4); m.nu, m.nv, m.ep = 8, 11, .9; m.T *= np.array(jauni(r, .4), F32); numero(m, lots['vrac-tri'][0], 'vrac-tri', 0, avant, rel)
    return {k: [num[c][0] for c in v] for k, v in lots.items()}

def faces(m, t, **tour):
    """La face avant et la face arrière d'une pièce, par cases d'un demi-centimètre, dans le repère du meuble : x de -26 à 26, y de 0 à 60."""
    q = m.tr(t, **tour); n = 14; b = np.array([(i, k, n - i - k) for i in range(n + 1) for k in range(n + 1 - i)], F32) / n; p = np.einsum('bk,fkc->fbc', b, q.P[q.F]).reshape(-1, 3)
    ix, iy = np.clip(((p[:, 0] + 26) * 2).astype(int), 0, 103) + 1, np.clip((p[:, 1] * 2).astype(int), 0, 119) + 1; av, ar = np.full((106, 122), -np.inf), np.full((106, 122), np.inf); np.maximum.at(av, (ix, iy), p[:, 2]); np.minimum.at(ar, (ix, iy), p[:, 2])
    v = ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)); return np.max([np.roll(av, d, (0, 1)) for d in v], 0), np.min([np.roll(ar, d, (0, 1)) for d in v], 0)

class File:
    """Des papiers debout, l'un derrière l'autre : chacun recule jusqu'à toucher ceux qui le précèdent, sans les traverser."""
    def __init__(s, z): s.fond = np.full((106, 122), z)
    def poser(s, m, x, y, jeu, **tour):
        av, ar = faces(m, (x, y, 0), **tour); z = float(np.min((s.fond - av)[np.isfinite(av)])) - jeu; s.fond = np.minimum(s.fond, ar + z); return z

def rendez_vous(S, numeros):
    """Le carton « Doubles ». Dix numéros dans leur chemise à onglet bleu ; les trois derniers ont été remis debout au fond, dépliés : leur une dépasse.
    Deux autres sont sortis, et attendent pliés sur le paquet d'à côté : on voit le haut de leur une."""
    sortis = [u for u in numeros if u['n'] in ('187', '194')]; numeros = [u for u in numeros if u not in sortis]
    r = alea(7); cx, cz = 61, 47; dessous = carton(r, 50, 38, 33, vecu=1.0); ry = -.44; L, P, h0 = 46, 36, 33.2; ici_ = len(S.m); S.mettre(carton(r, L, P, 21, rabats=(4.66, 3.55, 3.75, 3.98), vecu=1.2).tr((cx, h0, cz), ry=ry)); i = S.texte(genre='carton', lignes=['DOUBLES'])
    f = ecrit(etiquette_collee(dessous, 26, 8, -1, 16), i); S.mettre(dessous.tr((cx + 1, 0, cz), ry=-.30)); S.mettre(f.tr((cx + 1, 0, cz), ry=-.30)); c, s = np.cos(ry), np.sin(ry); n = len(numeros) - 3
    bord = []; file = File(16.6); lieu = lambda x, y, z: (cx + x * c + z * s, h0 + y, cz - x * s + z * c); note = lambda u, p, a, **q: S.objet(g='numero', k=u['f'], n=u['n'], p=[round(float(x), 2) for x in p], ry=round(ry, 3), rx=round(float(a), 4), **q)
    for q, u in enumerate(numeros[:n]):   # du premier plan vers le fond ; on vient de les feuilleter : ils s'écartent à deux endroits
        lean = (.15 - .02 * q if q < 4 else .015 if q < 7 else -.13 - .012 * (q - 7)) + r.normal(0, .025); lx = r.normal(0, 2.2); rz = r.normal(0, .06 if q in (3, 8) else .025); y = .8 + .13 * q + (r.uniform(3.5, 6.5) if q == n - 1 else r.uniform(0, .9))   # la dernière a été remontée
        on = np.clip((-10.9, .1, 10.9)[q % 3] + .7 * r.normal(0, .4) - .75 * lx, -11.4, 11.4); m, g = chemise(r, 33, 24.5, r.uniform(.45, .8), on, r.uniform(0, .5), True)   # l'onglet reste dans sa colonne, même si la chemise a glissé
        z = file.poser(m.tr((0, 0, 0), rz=rz), lx, y, r.uniform(.02, .3) + (2.3 if q in (4, 7) else 0), rx=lean); p = lieu(lx, y, z); bord.append(round(z, 1))
        k_ = m.M[m.F[:, 0] * 0 + np.arange(len(m.F))] == NUM['couverture']; v_ = np.unique(m.F[k_]); m.UV[v_, 0] = u['u'] + .002 + .996 * m.UV[v_, 0]; m = m.teinter(r.uniform(.82, 1.12)); e = nappe(lambda a, b: g(.5 + (a - .5) * .62, .2 + b * .58) + np.array([0, 0, .07]), 2, 1, 'texte', l=1, h=1)
        S.mettre(fusion([m, ecrit(e, S.texte(genre='onglet', lignes=[u['n']]))]).tr((0, 0, 0), rz=rz).tr(p, ry=ry, rx=lean), note(u, p, lean))
    for u, (dx, dy, a0, a1, tors, rz, us, le) in zip(numeros[n:], ((-7.0, 0, .14, .64, -.22, .055, .22, 5.0), (7.5, .8, .17, .84, .17, -.065, .80, 5.4), (.5, 2.4, .22, 1.18, -.02, .02, .60, 5.6))):   # au fond, les trois journaux dépliés : la tête retombe en arrière, comme tout journal que rien ne tient
        P_ = deplie(r, a0, a1, tors); c_, s_ = np.cos(rz), np.sin(rz); P_ = np.stack([P_[..., 0] * c_ - P_[..., 1] * s_, P_[..., 0] * s_ + P_[..., 1] * c_ + abs(s_) * 14.8, P_[..., 2]], -1); N_ = unit(np.cross(np.gradient(P_, axis=1), np.gradient(P_, axis=0)))
        j = coque(P_, N_, 29.7, 42, .5, 'couverture'); j.nu, j.nv, j.ep = *P_.shape[:2], .5; b = signet_haut(r, j, us, 1, (le - .3, le + .3)); z = file.poser(j, dx, .9 + dy, .1); p = lieu(dx, .9 + dy, z); bord.append(round(z, 1)); S.mettre(fusion([une(j, u['u']), b]).tr(p, ry=ry), note(u, p, -a0, us=us))
    # sur le paquet : l'un en travers de l'autre. Le haut de la page est vers le mur, car on les a posés en étant devant le carton
    rel = Relief(74, 38, 66, 88, .8, 0)
    for a in S.m:
        if 86 < a.lo[0] < 105 and 58 < a.lo[2] < 72 and a.hi[1] < 60 and a.hi[0] < 138: rel.poser(a)   # la pile d'à côté est plus haute : ils n'y touchent pas
    for u, (x, z, a, us, corne, leve) in zip(sortis[::-1], ((112.5, 80.8, -1.50, .74, .9, .34), (108.5, 74.0, -1.08, .30, 1.5, .66))):   # le 194 dessous, le 187 dessus
        avant = rel.copie(); m = draper(r, rel, x, z, a, 29.7, 21, .9, 9, 8, raide=.84, mat='couverture', cornes=corne); m.nu, m.nv, m.ep = 10, 9, .9; b = signet_plat(r, m, us, avant, leve=leve); rel.poser(b); m = une(m, u['u']); m.UV[:m.n_dessus, 1] = .5 + .5 * m.UV[:m.n_dessus, 1]
        S.mettre(fusion([m, b]), S.objet(g='numero', k=u['f'], n=u['n'], p=[x, round(float(m.P[:, 1].mean()), 2), z], ry=round(a, 3), rx=-1.5708, us=us))
    print('sortis du carton :', [u['n'] for u in sortis], 'bas', round(float(m.P[:, 1].min()), 1), 'haut', round(float(m.P[:, 1].max()), 1), 'x', round(float(m.P[:, 0].min()), 1), round(float(m.P[:, 0].max()), 1), 'rabat', [np.round(q, 1).tolist() for q in (S.m[ici_].lo, S.m[ici_].hi)])
    print('carton « Doubles » : au plus près du fond', round(float(file.fond[1:-1, 1:42].min()), 1), 'pour', -P / 2, bord)

def pacific(S, numeros):
    """Le présentoir : six numéros d'un magazine, face au visiteur, et de vieilles revues par-dessus. Le meuble est inventé ; les couvertures sont vraies. On s'en est servi : rien n'y est tout à fait droit."""
    r = alea(24); x0, z0, ry = 108, -36, -.70; S.mettre(presentoir(r).tr((x0, 0, z0), ry=ry)); monde = lambda m: m.tr((x0, 0, z0), ry=ry); R = rot(ry); devant = {}
    #          tablette, place, épaisseur, pied, tête, penché, corne, place et longueur du signet
    for n, (rang, x, e, pied, tete, pen, corne, us, le) in zip(numeros, ((2, -11.4, .60, 1.7, .8, .030, .6, .72, 4.4), (2, 10.2, .48, 2.6, 2.6, -.055, 6.2, .50, 4.2), (1, -8.6, .60, 1.4, 1.1, -.020, .5, .40, 4.0), (1, 7.4, .75, 1.9, .4, .070, 1.0, .80, 4.2), (0, -9.4, .36, 3.6, 7.6, .100, 1.5, .78, 4.4), (0, 9.2, .52, 2.4, 1.2, -.165, .4, .66, 4.6))):
        P = revue(r, e, pied, tete, pen, corne); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); av, ar = faces(coque(P, N, 21, 29.7, e, 'couverture'), (x, 0, 0)); k = np.isfinite(ar) & np.isfinite(devant.get(rang, av * np.nan)); recul = max(0, float(np.max(devant[rang][k] - ar[k])) + .12) if k.any() else 0; devant[rang] = av
        P[..., 0] += x; P[..., 1] += PRES['rangs'][rang]; P[..., 2] += recul; P = au_pupitre(P); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
        m = coque(P, N, 21, 29.7, e, 'couverture'); m.nu, m.nv, m.ep = *P.shape[:2], e; b = signet_haut(r, m, us, 1, (le - .2, le + .2)); g = R @ P.mean((0, 1)) + [x0, 0, z0]
        S.mettre(monde(fusion([une(m, n['u']), b])), S.objet(g='numero', k=n['f'], n=n['n'], p=[round(float(x), 2) for x in g], ry=round(ry, 3), rx=round(-PRES['pente'], 4), us=us)); print('présentoir :', n['f'], 'avancé de', round(recul, 2))
    y = PRES['haut']; tons = ['#b9a27a', '#9c5a44', '#7d8a68', '#d3c9b4']   # des revues d'autrefois, sous couverture unie
    for i in range(4): e = r.uniform(.5, 1.3); q = journal(r, r.uniform(16.5, 18.5), r.uniform(22, 25), e, 3, 5, .5, 'papier'); k = q.M == NUM['papier']; S.mettre(monde(q.teinter(couleur(tons[i]) / np.float32(.62)).tr((-11.5 + r.normal(0, .8), y + e / 2, -14.4 + r.normal(0, .9)), ry=H + r.normal(0, .08) + (.30 if i == 3 else 0)))); y += e + .06
    i = S.texte(genre='bout', lignes=['REVUES'], l=20, h=9, papier='#e6dfcb'); f = lambda u, v: np.stack([(u - .5) * 20, v * 9, -v * 2.6], 1); S.mettre(monde(fusion([ecrit(nappe(f, 4, 2, 'texte', l=1, h=1), i), nappe(lambda u, v: f(1 - u, v) - [0, 0, .06], 4, 2, 'papier'), nappe(lambda u, v: np.stack([(.5 - u) * 20, v * 9, -5.6 + v * 2.95], 1), 4, 2, 'papier'), nappe(lambda u, v: np.stack([(u - .5) * 20, v * 9 - .04, -5.54 + v * 2.95], 1), 4, 2, 'papier')]).tr((13.0, PRES['haut'] + .02, -9.4), ry=.13)))

def entree(S):
    """Derrière le visiteur : la porte, deux classeurs, et la table où l'on trie ce qui vient d'arriver. Tout est inventé."""
    r = alea(10); B = lambda h, n=6, **k: liasse(r, r.uniform(31, 36), r.uniform(26, 30), h, n, 4, 4, desordre=r.uniform(1, 2.4), **k); g = couleur('#cfcabd')
    S.mettre(porte(r).tr((70, 0, Z1 - .2), ry=np.pi)); S.mettre(prise().tr((-6, 118, Z1), ry=np.pi))
    S.mettre(boite(31, 43, 9, .8, 8, 'metal', 'y', g, usure=.7).tr((-20, 196, Z1 - 4.6))); S.mettre(boite(27, 38, .8, .3, 8, 'metal', 'y', A(g) * .94, usure=.9).tr((-20, 196, Z1 - 9.2))); S.mettre(tube([[-20, 217, Z1 - 1.4], [-20, HAUT, Z1 - 1.4]], .9, 6, 'metal', g)); S.mettre(tube([[-6, 122, Z1 - 1.2], [-6, 168, Z1 - 1.2], [-9, 172, Z1 - 1.2], [-9, 176, Z1 - 1.6]], .7, 6, 'metal', g))
    tir = lambda *l: S.texte(genre='tiroir', lignes=list(l))   # trois tiroirs disent encore quelque chose
    for x, t, ry, noms in ((-52, '#8d9184', .02, [(tir('A – D'), .02), None, (tir('L – R', 'barre'), -.03), None]), (-100, '#97948a', -.03, [None, (tir('S – Z'), .16), None, None])): S.mettre(classeur(r, t=t, noms=noms).tr((x, 0, Z1 - 33.5), ry=np.pi + ry))
    for q, p, ry in ((carton(r, 43, 33, 26), (-53, 133, 268), .1), (B(12), (-101, 133, 270), H - .1), (B(9, 5), (-100, 145, 269), H + .2), (B(13), (-143, 0, 281), .1), (B(12), (-142, 13, 280), -.14), (B(10, 5), (-144, 25, 281), .2)): S.mettre(q.tr(p, ry=np.pi + ry))
    tx, tz, th = -174, 226, 74; S.mettre(table(r, 122, 78, th, 2).tr((tx, 0, tz), ry=H)); S.mettre(chaise(r).tr((tx + 66, 0, tz - 8), ry=-H + .35))
    for q, p, ry in ((B(14, 6, ficelle=False), (-191, th, 185), H + .06), (relieuse(r), (-189, th, 265.5), H - .05), (peigne(r), (-152, th, 267), 1.36), (peigne(r), (-155.5, th, 268), 1.5), (peigne(r), (-153.6, th + 1.55, 267), 1.62), (carton(r, 44, 34, 30), (-186, 0, 200), H - .1), (B(13), (-176, 0, 244), H + .2), (B(12), (-177, 13, 243), H), (ramette(r), (-150, 0, 270), .3)): S.mettre(q.tr(p, ry=ry))
    q = alea(24); m, sort = pile_presse(q, 34, 29, 21, 7); t = (-191, th, 221); S.mettre(m.tr(t, ry=H - .03)); fiches(S, q, sort, t, H - .03, [(1, 2.0, 'jaune', ['L’ÉVEIL', 'DU PEUPLE']), (2, -4.0, 'jaune', ['TINGO-', 'TINGO', '2001']), (4, 1.2, 'blanc', ['TINGO-', 'TINGO', '1998'])], th); S.mettre(journal(q, 28, 38, 1.0, 5, 6, 1.6).teinter(jauni(q, .7)).tr((-190, th + 21.8, 221), ry=H + .2))
    # trois Togo-Presse que personne n'a encore reliés : ils attendent à côté de la relieuse, le haut de la page vers le mur. Leur une suit celles des numéros en vrac
    q = alea(31); rel = Relief(-222, 150, 72, 72, .8, th); [rel.poser(a) for a in S.m if a.lo[1] > th - 1 and a.hi[0] < -170 and 160 < a.lo[2] and a.hi[2] < 205 and a.hi[1] < th + 20]; n0 = sum(o['g'] == 'journal' for o in S.obj)
    for k, (d, x, z, a, corne) in enumerate((('2017-04-03', -190.5, 184.5, 1.86, 0), ('2017-04-04', -189.0, 186.0, 2.16, 1.2), ('2017-04-05', -190.0, 184.0, 1.98, 1.8))):
        m = draper(q, rel, x, z, a, 29, 41, 1.0, 7, 10, raide=.8, cornes=corne); m.T *= np.array(jauni(q, .12), F32); m.M[m.M == NUM['imprime']] = NUM['une']; S.mettre(une(m, n0 + k)); S.decor.append(dict(titre='Togo-Presse', date=d))
    # devant la chaise, la place d'un journal est vide ; autour, de quoi trier
    S.mettre(pelote(r).tr((-142, th, 246))); S.mettre(ciseaux().tr((-150, th, 236), ry=2.5)); S.mettre(crayon(16, '#c8982e').tr((-147, th, 206), ry=1.2))
    n = nappe(lambda u, v: np.stack([(u - .5) * 9, (v - .5) * 12.5, .25 * u * u + .06 + 1.5 * np.clip((u + (1 - v) * .8 - 1.22) / .58, 0, 1) ** 1.8 + .5 * np.clip((1 - u + v * .7 - 1.3) / .4, 0, 1) ** 2], 1), 8, 9, 'texte', l=1, h=1); S.mettre(ecrit(n.tr((0, 0, 0), rx=-H).tr((-160, th, 207), ry=H + .3), S.texte(genre='note', lignes=['5-5-70', '8-11-11', '28-9-15']))); S.notes.append(dict(quoi='dates', p=[-160, th, 207], r=9))   # trois vraies dates de Togo-Presse
    w = np.linspace(.4, 5.6, 14); S.mettre(tube(np.stack([-136 + 3.4 * np.cos(w) + .5 * np.sin(3 * w), 0 * w + th + .12, 226 + 2.7 * np.sin(w) + .4 * np.cos(2 * w)], 1), .1, 4, 'ficelle', couleur('#8d5a3a')))   # un élastique cassé
    a, b = tube_neon(); S.mettre(a.tr((-20, HAUT, 180), ry=H)); S.mettre(b.tr((-20, HAUT, 180), ry=H))

ANS = {'obs': '1973/74/77/78/79/80/81/83/87/88/89/98/99/2000/01/02/03/04/05/07/08', 'ocde': '1964/65/66/67/68/69/70/71/72/73/74/75/76/78/79/84', 'court': '1998/99/2000/01/02', 'atop': '1976/78/79/80/81/82/83/84/85/86/87/88/89/90/92/93', 'cham': '1924/32/68/69/70/74/75/76/77/78/79/80/81/82/83/84/85/86/87/88/89/90'}
def vecu(S):
    """Ce qui s'est écrit et collé au fil des années. Titres et années des étiquettes : lus sur les photographies de la bibliothèque."""
    r = alea(12)
    def flanc(m, z, y, dz): cx, a = S.flanc[z]; S.mettre(m.tr((0, 0, 0), ry=H).tr((61 + .12, y, dz)).tr((cx, 0, z), ry=a))
    def fiche(z, y, l, h, lignes, dz=0, go=1.0): i = S.texte(genre='fiche', lignes=lignes, l=l, h=h); flanc(ecrit(feuille(r, l, h, go).tr((0, 0, 0), rz=r.normal(0, .02)), i), z, y, dz)
    def craie(z, y, l, h, lignes, force=1.0, dz=0): i = S.texte(genre='craie', lignes=lignes, l=l, h=h, force=force); flanc(ecrit(nappe(lambda u, v: np.stack([(u - .5) * l, (v - .5) * h, 0 * u], 1), 6, 4, 'craie', l=1, h=1).tr((0, 0, 0), rz=r.normal(0, .015)), i), z, y, dz)
    # le premier classement, à la craie : les mêmes années que sur l'étiquette, puis on a imprimé, collé, recollé par-dessus
    craie(-65, 203, 43, 10, ['TOGO-PRESSE'], .75); craie(-65, 99, 44, 33, ['1970/2000/01', '03/05/06/07', '08/09/11/12'], .9); fiche(-65, 64, 24, 13.5, ['Rapport / Bilan', '1971-73/93/95/96/97/98'], 2, 1.3)
    craie(-200, 203, 38, 11, ['EXPRESS'], .85); fiche(-200, 135, 26, 20.5, ['Nouvel Observateur', ANS['obs'], 'L’Observateur de l’OCDE', ANS['ocde']], -1, 1.1); craie(-200, 100, 44, 31, ['63/70/71/72', '73/74/75/76', '77/78/79/80'], .8); fiche(-200, 62, 22, 12.5, ['ATOP (suite)', ANS['atop']], 3, .8)
    craie(-335, 201, 34, 11, ['LE POINT'], .7); fiche(-335, 132, 25, 18, ['Africa International', ANS['court'], 'Continental…', ANS['court']], 1.5, 1.6); craie(-335, 97, 44, 33, ['74/76/83/84', '85/86/88/89', '90/91/93/98'], .95)
    fiche(-470, 101, 23, 18.5, ['Bulletin mensuel Chambres de commerce', ANS['cham']], -2, 1.0); craie(-470, 68, 42, 22, ['24/32/68/69', '70/74/75'], .8)
    def sous(x, y, z): return min((m for m in S.m if (m.lo - .1 <= (x, y, z)).all() and (m.hi + .1 >= (x, y, z)).all() and (m.M == NUM['carton']).any()), key=lambda m: np.prod(m.hi - m.lo))
    # sur deux cartons, ce qu'il y a dedans
    c = sous(-196, 240, -66); S.mettre(ecrit(etiquette_collee(c, 23, 13, -197, 241.5), S.texte(genre='bout', lignes=['FORUM DE', 'LA SEMAINE'], l=23, h=13, papier='#e9e4d6')))
    c = sous(113, 18, -240).tr((0, 0, 0), ry=H); S.mettre(ecrit(etiquette_collee(c, 29, 19, -240, 14), S.texte(genre='liste', lignes=['La Voix de l’Union Africaine', 'Info-Sud', 'Arcanes', 'Symphonie', 'La Lanterne', 'La Cause de la Nation'], l=29, h=19)).tr((0, 0, 0), ry=-H))
    # des fiches de papier jaune, posées sur ce qui attend
    for x, z, a, l, h, lignes in ((-171, 95, 1.05, 14, 9.5, ['93-94']), (-177.5, 189, 1.75, 14, 10, ['À RELIER', 'AVRIL 2017']), (15 - 66, -515 - 20, .25, 15, 10.5, ['1989-90', '2001'])):
        rel = Relief(x - 26, z - 26, 52, 52, .8, 0)
        for m in S.m:
            if m.hi[0] > x - 22 and m.lo[0] < x + 22 and m.hi[2] > z - 22 and m.lo[2] < z + 22 and m.hi[1] < 135 and not (m.M == NUM['mur']).any(): rel.poser(m)
        m = draper(r, rel, x, z, a, l, h, .06, 6, 6, raide=.8, cornes=.8, mat='texte'); m.nu, m.nv = 7, 7; m.ep = .06; S.mettre(une(m, S.texte(genre='bout', lignes=lignes, l=l, h=h, papier='#e2cb72')))

def tour_(S, x, y, z):
    """Neuf volumes empilés tête-bêche, pour que la tour reste droite ; des journaux posés dessus."""
    r = alea(25); t = ['#6b4027', '#4d3020', '#7a4b2c', '#5a3524']
    for i in range(9):
        T = r.uniform(4.3, 6.0); q = np.array(couleur(t[r.integers(4)])) * r.uniform(.85, 1.15); S.mettre(volume(r, r.uniform(39.5, 42), r.uniform(29.5, 31), T, 'marbre', q, fin=i % 2 == 0).tr((x + r.normal(0, .9), y, z + r.normal(0, .8)), ry=(H if i % 2 == 0 else -H) + r.normal(0, .045))); y += T + .04
    rel = Relief(x - 34, z - 34, 68, 68, .8, y - 9); S.m and rel.poser(boite(30, 1, 41, .1, 30).tr((x, y - .5, z)))
    for i in range(4): S.mettre(draper(r, rel, x + r.normal(0, 2.4), z + r.normal(0, 2.4), r.normal(0, .22), 28, 40, r.uniform(.7, 1.6), 7, 9, raide=.72, cornes=r.choice([0, 1.8])).teinter(jauni(r, .75)))

def lecture(S):
    r = alea(8); tx, tz = 15, -515; S.mettre(table(r).tr((tx, 0, tz))); S.mettre(chaise(r, True).tr((tx - 8, 0, tz + 74), ry=np.pi + .22)); a, b, d = lampe(); ry = 2.55; S.mettre(a.tr((tx + 64, 76, tz - 26), ry=ry)); p = np.array([tx + 64, 76, tz - 26]) + rot(ry) @ d
    S.mettre(b.tr((0, -10.5, 0)).tr((0, 0, 0), rz=.42).tr(p, ry=ry)); S.mettre(volume(r, 40, 29, 5.6, 'cuir', couleur('#7a5230')).tr((tx - 65, 76, tz + 22), ry=.10)); S.mettre(volume(r, 38, 28, 4.8, 'toile', couleur('#4c5a49')).tr((tx - 65, 81.6, tz + 21), ry=-.07)); tour_(S, tx - 67, 76, tz - 20)
    S.mettre(crayon().tr((tx + 75, 76, tz + 27), ry=.6)); return [round(float(x), 2) for x in p]

def construire():
    S = Salle(); coup, num = lire('clippings.json'), lire('issues.json'); murs(S); togo_presse(S, coup); autres(S); reserve(S); desordre(S); froisse(S); tas = vrac(S, coup); rendez_vous(S, [x for x in num if x['j'] == 'Le Rendez-Vous']); pacific(S, [x for x in num if x['j'] == 'Le Pacific']); lampe_ = lecture(S); entree(S); vecu(S); m = fusion(S.m)
    return m, dict(objets=S.obj, decor=S.decor, notes=S.notes, textes=S.txt, tas=tas, lampe=lampe_, soleil=[round(float(x), 5) for x in SOLEIL], piece=[X0, X1, Z0, Z1, HAUT], fenetres=FEN)

if __name__ == '__main__':
    import time; t = time.time(); d = sys.argv[1] if len(sys.argv) > 1 else LOCAL; os.makedirs(d, exist_ok=True); m, j = construire(); np.savez(d + '/salle.npz', **{k: getattr(m, k) for k in ('P', 'N', 'UV', 'F', 'M', 'T', 'U', 'O')}); json.dump(j, open(d + '/salle.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(m.P), 'sommets', len(m.F), 'faces', len(j['objets']), 'objets', len(j['textes']), 'textes', round(time.time() - t, 1), 's  nan', int(np.isnan(m.P).any(1).sum() + np.isnan(m.N).any(1).sum())); print({MATIERES[i]: int((m.M == i).sum()) for i in np.unique(m.M)})
