"""Les composantes, prêtes à poser. Rien ici n'a besoin de Blender : les formes ont été façonnées une fois (volumes.py, papiers.py, meubles.py, materiel.py) et gardées dans formes/.

    from kit.composantes import poser, dos, sur_dos
    m = poser('volume-couche-3', (x, y, z), ry=.02, k=(1, T / 3.8, 1), teinte=(.2, .5, .4))   → une Maille (geo.py), à mettre dans la salle

Repère de toutes les formes, en centimètres : x à droite, y en haut, z vers le visiteur ; posées sur y = 0, sauf ce qui pend ou se fixe (kit.json le dit).
"""
import json, os, sys
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(ICI))
from geo import Maille, rot, unit, F32

_lues = {}
KIT = json.load(open(os.path.join(ICI, 'kit.json'), encoding='utf-8')) if os.path.exists(os.path.join(ICI, 'kit.json')) else {}

def forme(nom):
    """La forme telle qu'elle a été façonnée. Elle est partagée : ne pas la changer, mais la copier (poser le fait)."""
    if nom not in _lues:
        z = np.load(os.path.join(ICI, 'formes', nom + '.npz')); m = Maille(z['P'] / 200., unit(z['N'] / 127.), z['UV'] / 50., z['F'], z['M'], z['T'] / 60., z['U'] / 200.); m.taille = tuple(float(x) for x in z['taille']); _lues[nom] = m
    return _lues[nom]

def poser(nom, t=(0, 0, 0), ry=0.0, rx=0.0, rz=0.0, k=(1, 1, 1), teinte=None, matieres=None, usure=1.0):
    """Une forme, étirée (k, négatif : en miroir), tournée puis déplacée. teinte : une couleur, ou { matière : couleur }. matieres : { matière : celle qui la remplace }. usure : ce que l'on garde de ses arêtes frottées."""
    m = (forme(nom) if isinstance(nom, str) else nom).copie(); k = np.broadcast_to(np.asarray(k, F32), 3); m.P = m.P * k; m.N = unit(m.N / k)
    if np.prod(k) < 0: m.F = m.F[:, ::-1].copy()
    if usure != 1: m.U = m.U * usure
    if teinte is not None:
        from geo import NUM
        for nom_, c in (teinte.items() if isinstance(teinte, dict) else ((None, teinte),)):
            v = slice(None) if nom_ is None else np.unique(m.F[m.M == NUM[nom_]]); m.T[v] = m.T[v] * np.asarray(c, F32)
    if matieres:
        from geo import NUM
        for a, b in matieres.items(): m.M[m.M == NUM[a]] = NUM[b]
    R = rot(ry, rx, rz).astype(F32); m.P = m.P @ R.T + np.asarray(t, F32); m.N = m.N @ R.T; return m

# ---------------------------------------------------------------- écrire sur un dos de toile

def garder(nom, m, taille):
    """Une maille → une forme de formes/, écrite comme celles de Blender (forge.garder) : les nombres sont courts, un demi-dixième de millimètre pour les places."""
    v, i = np.unique(m.F, return_inverse=True); uv = m.UV[v] - np.floor(m.UV[v].min(0) / 180) * 180
    np.savez_compressed(os.path.join(ICI, 'formes', nom + '.npz'), P=np.round(m.P[v] * 200).astype(np.int32), N=np.round(m.N[v] * 127).astype(np.int8), UV=np.round(uv * 50).astype(np.int16 if np.abs(uv).max() < 650 else np.int32), F=i.reshape(-1, 3).astype(np.uint16 if len(v) < 65536 else np.uint32), M=m.M.astype(np.uint8), T=np.round(np.clip(m.T[v], 0, 4) * 60).astype(np.uint8), U=np.round(np.clip(m.U[v], 0, 1) * 200).astype(np.uint8), taille=np.asarray(taille, float))
    d = np.ptp(m.P[v], 0); print(f"{nom:22} {len(v):6} sommets {len(m.F):6} faces   {' × '.join(f'{a:.1f}' for a in d)} cm")

_dos = {}
def dos(nom):
    """La surface du dos d'un volume, lue sur sa toile : pour s (le long du contour, 0 en haut du dos, 1 en bas) et x, le point et sa normale."""
    if nom not in _dos:
        from geo import NUM
        m = forme(nom); v = np.unique(m.F[m.M == NUM['toile']]); uv = m.UV[v]; P, N = m.P[v], m.N[v]; k = (np.abs(uv[:, 1] - P[:, 0]) < 1.2) & (P[:, 2] > 9); uv, P, N = uv[k], P[k], N[k]
        xs = regrouper(uv[:, 1], .3); ss = regrouper(uv[:, 0], .06); G = np.full((len(xs), len(ss), 6), np.nan)
        for (s, x), p, n in zip(uv, P, N): G[np.argmin(np.abs(xs - x)), np.argmin(np.abs(ss - s))] = [*p, *n]
        ok = ~np.isnan(G).any((0, 2)); ss, G = ss[ok], G[:, ok]; assert len(ss) == 11, nom; haut, bas = 3, 7   # volumes.py : trois points sur le plat, cinq sur l'arrondi, trois dessous
        _dos[nom] = (xs, ss, G, ss[haut], ss[bas])
    return _dos[nom]
def regrouper(v, e):
    r = []
    for x in np.sort(v):
        if not r or x - r[-1][-1] > e: r.append([x])
        else: r[-1].append(x)
    return np.array([np.mean(q) for q in r])

def sur_dos(nom, x0, x1, s0, s1, mat='craie', sort=.06, penche=0.0):
    """Un rectangle posé sur le dos d'un volume couché : x0…x1 le long du dos, s0…s1 de haut en bas (0…1). Ses coins de texture vont de 0 à 1 ; à mettre avec le volume, avant de l'étirer.
    Il se plie où la toile se plie, et nulle part ailleurs : un rectangle plat passe dessous là où le dos s'arrondit, et le titre est rogné."""
    from geo import quads, orienter, fusion
    xs, ss, G, a, b = dos(nom); caler = lambda x, v, k: float(v[np.argmin(np.abs(v - x))]) if np.abs(v - x).min() < k else x   # un bord tombé tout près d'un pli s'y range
    x0, x1 = caler(x0, xs, .6), caler(x1, xs, .6); m = (x0 + x1) / 2; vrille = np.linalg.norm((G[:-1, :-1] - G[1:, :-1] + G[1:, 1:] - G[:-1, 1:])[..., :3], axis=-1); morceaux = []
    def bord(s, x): c = a + s * (b - a); d = caler(c, ss, .2); return np.full(2, d) if d != c else c + penche * (x - m) * (b - a)
    X = [x0, *(float(q) for q in xs if x0 + .5 < q < x1 - .5), x1]
    for x in (np.array(q) for q in zip(X[:-1], X[1:])):   # entre deux plis du dos, travée par travée
        i = int(np.clip(np.searchsorted(xs, x.mean()) - 1, 0, len(xs) - 2)); u = np.clip((x - xs[i]) / (xs[i + 1] - xs[i]), 0, 1); haut, bas = bord(s0, x), bord(s1, x)
        lignes = [np.full(2, q) for q in ss] + [ss[j] + u * (ss[j + 1] - ss[j]) for j in range(len(ss) - 1) if vrille[i, j] > .3]   # les plis de la toile, et la diagonale de chaque carreau vrillé
        W = np.stack([haut, *sorted((w for w in lignes if (w >= haut - 1e-6).all() and (w <= bas + 1e-6).all() and (w - haut).max() > .05 and (bas - w).max() > .05), key=lambda w: w.sum()), bas], 1); U = np.repeat(u[:, None], W.shape[1], 1)
        j = np.clip(np.searchsorted(ss, W, 'right') - 1, 0, len(ss) - 2); v = np.clip((W - ss[j]) / (ss[j + 1] - ss[j]), 0, 1)[..., None]; U = U[..., None]; A, B, C, D = G[i, j], G[i + 1, j], G[i + 1, j + 1], G[i, j + 1]
        Q = np.where(U >= v, A + U * (B - A) + v * (C - B), A + v * (D - A) + U * (C - D)); N = unit(Q[..., 3:])   # les deux triangles de la toile
        UV = np.stack([np.repeat((x[:, None] - x0) / (x1 - x0), W.shape[1], 1), (bas[:, None] - W) / (bas - haut)[:, None]], -1); morceaux.append(orienter(Maille(Q[..., :3] + N * sort, N, UV, quads(1, W.shape[1] - 1), mat)))
    return fusion(morceaux)
