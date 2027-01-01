"""Volumes reliés de toile : couchés (huit façons d'avoir servi) et debout (cinq). blender -b --factory-startup -P volumes.py

Couché : dos vers +z, y de 0 à T, tranches de tête et de pied en ±x. L'arrière (la gouttière) et le dessous ne sont pas faits : une tablette les cache toujours.
Une forme fine porte les plis, les coins cassés et la toile détendue ; la forme légère s'y pose et en garde les normales.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.join(ICI, 'formes')
H, D, T = 42., 31., 3.8   # longueur, largeur, épaisseur de référence : l'assemblage étire l'épaisseur

def profil_dos(ronde, creux, t=T, n=5):
    """Le contour vu de côté, du plat de dessus au plat de dessous : [(z, y)]."""
    c = [(D / 2 - 2.2, t - .02), (D / 2 - 1.15, t - .05), (D / 2 - .75, t - .05 - creux)]
    for i in range(n): a = math.pi * i / (n - 1); c.append((D / 2 - .35 + ronde * math.sin(a) ** .75, t / 2 + (t / 2 - .12) * math.cos(a)))
    return c + [(D / 2 - .75, .05 + creux), (D / 2 - 1.15, .05), (D / 2 - 3.2, .02)]

def volume(i, rng):
    vider(); ronde, creux = rng.uniform(.25, .75), rng.uniform(.10, .26); C = profil_dos(ronde, creux); C = [(-D / 2 + .3, T), (-D * .16, T)] + C; g = float(i) + 1.7
    penche = [.3, .9, -.9, .4, -.4, 1.5, -.6, .1][i % 8]; gonfle = [.1, .5, .3, .9, .3, .6, .2, .8][i % 8]; tors = [.004, .010, -.012, .020, -.008, .016, .003, -.022][i % 8]; coin = [0, 1, 2, 0, 3, 1, 4, 2][i % 8]
    biais = [.03, -.09, .12, -.05, .16, -.13, .05, .1][i % 8]; mou = [.10, .22, .30, .16, .26, .20, .12, .34][i % 8]   # plus épais d'un bout que de l'autre ; le dos qui ondule
    def usage(P):
        P = P.copy(); x, y, z = P.T; v = y / T
        z += penche * (v - .5) * 1.1                                                     # le dos a glissé : il n'est plus d'équerre
        y += gonfle * np.clip((x / (H / 2)) ** 2 * .4 - (z / D) * .5, -.4, .7) * v        # les pages ont gonflé, les plats s'ouvrent vers l'arrière
        y += tors * x * z * .12 * v + biais * (x / (H / 2)) * v * 2.2 - mou * np.cos(x / H * 5.2 + g) * v * np.clip((z + 4) / D, 0, 1)
        z += mou * .8 * np.sin(x / H * 4.1 + g * 2) * np.clip((z - D / 2 + 4) / 4, 0, 1)
        d = bruit(np.stack([x, y * 2, z], 1), 9, g); y += d[:, 1] * .24 * v; z += d[:, 2] * .22 * np.clip((z - D / 2 + 3) / 2, 0, 1)
        f = bruit(np.stack([x, y * 1.5, z], 1), 2.6, g + 9); z += f[:, 2] * .085 * np.clip((z - D / 2 + 2) / 1.5, 0, 1); y += f[:, 1] * .04 * v
        bout = np.clip((np.abs(x) - (H / 2 - 1.1)) / 1.1, 0, 1); dos = np.clip((z - D / 2 + .9) / .8, 0, 1); z -= bout ** 1.5 * dos * .42; y += (T / 2 - y) * bout ** 2 * dos * .22   # les coiffes s'écrasent
        if coin:                                                                         # un coin cassé, à force de tirer le volume par là
            s = 1 if coin % 2 else -1; q = np.clip(1 - np.hypot((x - s * H / 2) / 5.5, (z - D / 2) / 4.5), 0, 1) * (v > .55); y -= q * .55; x -= s * q * .5; z -= q * .55
        return np.stack([x, y, z], 1)
    n = len(C); def_x = lambda m: [-H / 2 + H * k / m for k in range(m + 1)]
    def case(xs, nom):
        P = [(x, y, z) for x in xs for z, y in C]; F = [(a * n + b, a * n + b + 1, (a + 1) * n + b + 1, (a + 1) * n + b) for a in range(len(xs) - 1) for b in range(n - 1)]; return objet(nom, P, F)
    fine = case(def_x(40), 'fine'); modif(fine, 'SUBSURF', levels=2, render_levels=2, subdivision_type='SIMPLE'); figer(fine); modif(fine, 'SMOOTH', factor=.5, iterations=3); figer(fine); deformer(fine, usage)
    xs = [-H / 2, -H / 2 + 1.0, -H / 6, H / 6, H / 2 - 1.0, H / 2]; leg = case(xs, 'legere'); deformer(leg, usage); copier_normales(leg, fine)
    P0 = np.array([(x, y, z) for x in xs for z, y in C]); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(C), axis=0).T))]); us = np.clip((np.abs(P0[:, 0]) - (H / 2 - .9)) / .9, 0, 1) * np.where(P0[:, 2] > D / 2 - 1, 1, .7)
    us = np.maximum(us, np.where(np.isin(np.arange(len(P0)) % n, [5, 9]), .55, 0)); attribut(leg, 'usure', us)
    sale = 1 - .16 * np.clip((np.abs(P0[:, 0]) - H * .3) / (H * .2), 0, 1) * (P0[:, 2] > D / 2 - 1); attribut(leg, 'teinte', np.repeat(sale[:, None], 3, 1))
    attribut(leg, 'trame', np.stack([np.tile(s, len(xs)), P0[:, 0], 0 * P0[:, 0]], 1)); o = [tableau(leg, 'toile', uv='trame')]
    # les chants des plats et le bloc des pages, à chaque bout : en retrait de 3 mm
    for sx in (-1, 1):
        x = sx * H / 2; e = .34; bord = lambda y0, y1, dx, z0, z1, nz: ([(x - sx * dx, y, z0 + (z1 - z0) * k / nz) for y in (y0, y1) for k in range(nz + 1)], [(k, k + 1, nz + 2 + k, nz + 1 + k) if sx < 0 else (k, nz + 1 + k, nz + 2 + k, k + 1) for k in range(nz)])
        for y0, y1 in ((T - e, T), (0, e)):
            q = objet('chant', *bord(y0, y1, 0, -D / 2 + .3, D / 2 - .5, 2)); q.data.shade_flat(); deformer(q, usage); o.append(tableau(q, 'toile', fil='z', usure=1.0 if y0 else .6))
        P, F = bord(e, T - e, .32, -D / 2 + .5, D / 2 - .7, 3); q = objet('pages', P, F); q.data.shade_flat(); deformer(q, usage); o.append(tableau(q, 'tranche', fil='y'))
    # la gouttière, du côté opposé au dos : on la voit quand le volume est sorti de son rayonnage
    for y0, y1, nom, mat in ((e, T - e, 'pages', 'tranche'), (T - e, T, 'chant', 'toile'), (0, e, 'chant', 'toile')):
        q = objet(nom, [(x, y, -D / 2 + .3) for y in (y0, y1) for x in xs], [(k, 6 + k, 7 + k, k + 1) for k in range(5)]); q.data.shade_flat(); deformer(q, usage); o.append(tableau(q, mat, fil='y') if mat == 'tranche' else tableau(q, mat, fil='x', usure=.7))
    return garder(f'volume-couche-{i + 1}', o, SORTIE, taille=(H, T, D))

def registre(i, rng):
    """Un registre debout : dos vers +z, y de 0 à HR, une étiquette blanche se colle au dos (à l'assemblage)."""
    HR, DR, TR = 36., 26., 5.2; vider(); g = i + 40.3; ronde = rng.uniform(.0, .5); C = [(-TR / 2 + .06, -DR / 2 + 1), (-TR / 2, DR / 2 - 1.4), (-TR / 2 + .16, DR / 2 - .7)]
    for k in range(5): a = math.pi * k / 4; C.append((-math.cos(a) * (TR / 2 - .05), DR / 2 - .4 + ronde * math.sin(a) ** .8))
    C += [(TR / 2 - .16, DR / 2 - .7), (TR / 2, DR / 2 - 1.4), (TR / 2 - .06, -DR / 2 + 1)]; n = len(C); ys = [0, .8, HR * .34, HR * .68, HR - .8, HR]; bas = rng.uniform(-.5, .5)
    def usage(P):
        x, y, z = P.copy().T; d = bruit(np.stack([x * 2, y, z], 1), 11, g); x += d[:, 0] * .12; z += d[:, 2] * .16 * np.clip((z - DR / 2 + 3) / 2, 0, 1); b = np.clip((np.abs(y - HR / 2) - (HR / 2 - 1)) / 1, 0, 1) * np.clip((z - DR / 2 + 1) / .8, 0, 1); z -= b * .4; x += bas * (y / HR - .5) * .3
        return np.stack([x, y, z], 1)
    def case(ys, nom): return objet(nom, [(x, y, z) for y in ys for x, z in C], [(a * n + b, a * n + b + 1, (a + 1) * n + b + 1, (a + 1) * n + b) for a in range(len(ys) - 1) for b in range(n - 1)])
    fine = case([HR * k / 40 for k in range(41)], 'fine'); modif(fine, 'SUBSURF', levels=2, render_levels=2, subdivision_type='SIMPLE'); figer(fine); modif(fine, 'SMOOTH', factor=.5, iterations=3); figer(fine); deformer(fine, usage)
    leg = case(ys, 'legere'); P0 = points(leg); attribut(leg, 'usure', np.clip((np.abs(P0[:, 1] - HR / 2) - (HR / 2 - .9)) / .9, 0, 1)); deformer(leg, usage); copier_normales(leg, fine); o = [tableau(leg, 'toile', fil='y')]
    q = objet('haut', [(x, HR, z) for x in (-TR / 2, -TR / 2 + .3, TR / 2 - .3, TR / 2) for z in (-DR / 2 + 1, DR / 2 - .6)], [(0, 1, 3, 2), (4, 5, 7, 6)]); q.data.shade_flat(); deformer(q, usage); o.append(tableau(q, 'toile', fil='z', usure=1.))
    q = objet('pages', [(x, HR - .5, z) for x in (-TR / 2 + .3, TR / 2 - .3) for z in (-DR / 2 + 1, 0, DR / 2 - .8)], [(0, 1, 4, 3), (1, 2, 5, 4)]); q.data.shade_flat(); deformer(q, usage); o.append(tableau(q, 'tranche', fil='x'))
    return garder(f'registre-debout-{i + 1}', o, SORTIE, taille=(TR, HR, DR))

if __name__ == '__main__':
    for i in range(8): volume(i, np.random.default_rng(100 + i))
    for i in range(5): registre(i, np.random.default_rng(200 + i))
