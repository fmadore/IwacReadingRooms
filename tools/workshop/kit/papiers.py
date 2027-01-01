"""Cartons, kraft froissé, feuilles : ce qui n'est pas relié et ne se plie pas en deux. blender -b --factory-startup -P papiers.py

carton-ouvert, carton-ferme, kraft-froisse, feuilles. Les journaux et leurs piles sont dans journaux.py, ce qui pend dans draperies.py.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.join(ICI, 'formes')

def retourner(t, centre):
    """Tourne vers le dehors les faces qui regardent le dedans."""
    P, F = t['P'], t['F']; g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); m = P[F].mean(1) - centre
    if ((g * m).sum(1)).mean() < 0: t['F'] = F[:, ::-1]; t['N'] = -t['N']
    return t

def chant(G, n, ep):
    """L'épaisseur d'un rabat, vue par ses trois bords libres. G : ses points en grille (en large, en long) ; n : vers où il épaissit."""
    c, m = (np.concatenate([q[0], q[1:-1, -1], q[-1, ::-1]]) for q in (G, n)); d = np.concatenate([G[0] - G[1], G[1:-1, -1] - G[1:-1, -2], (G[-1] - G[-2])[::-1]]); d /= np.linalg.norm(d, axis=1, keepdims=True); k = len(c); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); i = np.arange(k - 1)
    P = np.concatenate([c, c + m * ep]); F = np.concatenate([np.stack([i, i + 1, i + k + 1], 1), np.stack([i, i + k + 1, i + k], 1)]); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = np.where(((g * np.concatenate([d, d])[F[:, 0]]).sum(1) < 0)[:, None], F[:, ::-1], F)
    return dict(P=P, N=np.concatenate([d, d]), UV=np.stack([np.r_[s, s], np.r_[0 * s, 0 * s + ep]], 1), F=F, M=np.full(len(F), NUM['carton']), T=np.full((2 * k, 3), .82), U=np.full(2 * k, .55))

def carton(i, rng):
    """Ouvert : 44 × 26 × 34 cm, quatre rabats fatigués. Le fond est vide : on y met ce qu'on veut."""
    vider(); l, h, p, g = [44, 50, 40][i], [26, 30, 24][i], [34, 36, 30][i], i + 41.3; o = []; ep = .45; ouvre = [(2.2, 2.5, 1.9, 2.75), (2.6, 1.7, 2.3, 2.1), (1.8, 2.4, 2.8, 2.5)][i]
    def fatigue(P): d = bruit(P, 14, g); e = bruit(P, 4.5, g + 2); v = np.clip(P[:, 1] / h, 0, 1.2); return P + d * np.array([1.1, .5, 1.1]) * (.25 + v[:, None]) + e * .18
    def feuille(f0, nu, nv, ext, fil='y', libre=False):
        nv += 1; serre = lambda v: v * nv / (nv - 1) * .95 if v < 1 - 1.01 / nv else .95 + (v - 1 + 1 / nv) * nv * .05; f = lambda u, v: f0(u, serre(v))
        for s in (1, -1):
            haut = grille(lambda u, v: f0(u, v), nu * 5, nv * 5, 'fin'); deformer(haut, fatigue); b = grille(lambda u, v: f(u, v), nu, nv, 'f'); deformer(b, fatigue); copier_normales(b, haut); P = points(b); attribut(b, 'usure', np.array([max(.55 * (min(u, 1 - u) < .01), (v > .99) * 1.) for u in np.linspace(0, 1, nu + 1) for v in np.linspace(0, 1, nv + 1)]) * .85)
            t = tableau(b, 'carton', fil=fil, uv0=(g * 9 + ext[0], g * 5 + ext[1])); n = n0 = t['N'].mean(0); vers = np.sign((n * np.array(ext[2:])).sum()) or 1
            if vers * s < 0: t['F'] = t['F'][:, ::-1]; t['N'] = -t['N']; t['P'] += t['N'] * 0
            else: t['P'] = t['P'] + t['N'] * ep
            o.append(t)
        if libre: G = P.reshape(nu + 1, nv + 1, 3); m = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); m /= np.linalg.norm(m, axis=2, keepdims=True); o.append(chant(G, m * np.sign((m * n0).sum()), ep))
    a, b = l / 2, p / 2; feuille(lambda u, v: (-a + l * u, h * v, b), 5, 3, (0, 0, 0, 0, 1), 'x'); feuille(lambda u, v: (-a + l * u, h * v, -b), 4, 2, (3, 9, 0, 0, -1), 'x'); feuille(lambda u, v: (-a, h * v, -b + p * u), 4, 3, (7, 2, -1, 0, 0), 'z'); feuille(lambda u, v: (a, h * v, -b + p * u), 4, 3, (1, 5, 1, 0, 0), 'z')
    for k, (dx, dz, L) in enumerate(((0, 1, p / 2), (0, -1, p / 2), (-1, 0, p / 2), (1, 0, p / 2))):
        w = ouvre[k]; r = L * .92; courbe = rng.uniform(-.5, .7); f = lambda u, v, dx=dx, dz=dz, w=w, r=r, courbe=courbe: ((-a + l * u if dz else dx * (a + r * v * math.sin(w + courbe * v))), h + r * v * math.cos(w + courbe * v), (-b + p * u if dx else dz * (b + r * v * math.sin(w + courbe * v)))); feuille(f, 4, 3, (k * 6, 13, 0, 1, 0), 'x' if dz else 'z', True)
    garder(f'carton-ouvert-{i + 1}', o, SORTIE, taille=(l, h, p))

def carton_ferme(i, rng):
    vider(); l, h, p, g = [43, 48, 38][i], [27, 32, 24][i], [32, 36, 29][i], i + 51.9; b = bloc(l, h, p, .5, 1, 9); deformer(b, lambda P: P + np.array([0, h / 2, 0])); fin = bloc(l, h, p, .5, 1, 2.5); deformer(fin, lambda P: P + np.array([0, h / 2, 0]))
    def f(P): d = bruit(P, 13, g); e = bruit(P, 5, g + 3); v = P[:, 1:2] / h; c = (np.clip(1 - np.linalg.norm((P - np.array([l / 2, h, p / 2])) / np.array([11, 8, 10]), axis=1), 0, 1) * [2.6, .6, 3.4][i])[:, None]; m = np.clip(1 - np.abs(P[:, :1]) / l * 2, 0, 1) * np.clip(1 - np.abs(P[:, 2:]) / p * 2, 0, 1); return P + d * np.array([.9, .4, .9]) + e * .2 - c * np.array([1, .7, 1]) - np.concatenate([0 * m, m * v ** 4 * [1.6, .7, 2.2][i], 0 * m], 1)
    deformer(b, f); deformer(fin, f); copier_normales(b, fin); t = tableau(b, 'carton', fil='x', uv0=(g * 9, g * 5)); t['U'] = convexite(t['P'], t['N'], t['F']) * .8; o = [t]
    r = grille(lambda u, v: ((u - .5) * l * 1.01, h + .30, (v - .5) * 5), 10, 2); deformer(r, lambda P: f(P)); o.append(tableau(r, 'ruban', fil='x', teinte=(1.5, 1.5, 1.4))); garder(f'carton-ferme-{i + 1}', [retourner(o[0], np.array([0, h / 2, 0])), retourner(o[1], np.array([0, h / 2, 0]))], SORTIE, taille=(l, h, p))

def kraft(i, rng):
    """Une feuille d'emballage roulée en boule lâche, puis oubliée."""
    vider(); g = i + 61.7; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); o = de_bm('kraft', bm)
    def f(P): d = bruit(P * 14, 9, g, 4); e = bruit(P * 14, 3.6, g + 2, 3); r = 1 + d[:, :1] * .55 + np.abs(e[:, 1:2]) * .4; return P * r * np.array([19, 13, 16]) + e * 2.2
    deformer(o, f); fin = o.copy(); fin.data = o.data.copy(); bpy.context.collection.objects.link(fin); modif(o, 'DECIMATE', ratio=.05); figer(o); bas = np.percentile(points(o)[:, 1], 5); pose = lambda P: np.maximum(P - np.array([0, bas, 0]), np.array([-1e9, .05, -1e9])); deformer(o, pose); deformer(fin, pose); o.data.shade_smooth(); copier_normales(o, fin); t = tableau(o, 'carton', fil='z', teinte=(1.12, 1.06, 1.0)); t['U'] = convexite(t['P'], t['N'], t['F']) * .7; garder(f'kraft-froisse-{i + 1}', t, SORTIE, taille=(38, 26, 32))

def feuilles(i, rng):
    """Des bulletins agrafés, format A4 : une petite pile qui s'étale."""
    vider(); g = i + 71.3; o = []; n = [7, 4][i]; y = 0
    for k in range(n):
        e = rng.uniform(.25, .6); a, dx, dz = rng.normal(0, .10), rng.normal(0, 1.1), rng.normal(0, 1.1); q = grille(lambda u, v: ((u - .5) * 21, 0, (.5 - v) * 29.7), 3, 3); c = rng.uniform(-.5, .5)
        h0 = y; deformer(q, lambda P: np.stack([P[:, 0], h0 + e + bruit(P, 13, g + k)[:, 1] * .22 + c * (P[:, 0] / 21) ** 2 + .15, P[:, 2]], 1) @ np.array(Matrix.Rotation(a, 3, 'Y')).T + np.array([dx, 0, dz])); t = tableau(q, 'papier', fil='z', teinte=(rng.uniform(.92, 1.05),) * 3); o.append(t)
        b = np.array([[-10.5, -14.85], [10.5, -14.85], [10.5, 14.85], [-10.5, 14.85], [-10.5, -14.85]]); w = objet('c', [(x, h0 + e * s + .12, z) for x, z in b for s in (0, 1)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(4)]); w.data.shade_flat(); deformer(w, lambda P: P @ np.array(Matrix.Rotation(a, 3, 'Y')).T + np.array([dx, 0, dz])); o.append(retourner(tableau(w, 'tranche', fil='x'), np.array([dx, h0 + e / 2, dz]))); y += e
    garder(f'feuilles-{i + 1}', o, SORTIE, taille=(21, y, 29.7))

if __name__ == '__main__':
    for f, n, g in ((carton, 3, 380), (carton_ferme, 3, 400), (kraft, 2, 420), (feuilles, 2, 440)):
        for i in range(n): f(i, np.random.default_rng(g + i))
