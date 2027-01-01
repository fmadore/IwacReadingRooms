"""Un disque, sa pochette de plastique souple et le bac où on les feuillette. Rien ici n'a besoin de Blender.   python kit/disques.py  écrit les modèles prêts à poser

    from kit.disques import pochette, disque, bac, feuilleter, tuiles

Une pochette est couchée, sa face vers le haut, le bas du texte vers +z ; le disque y tient au milieu, le rabat dépasse d'un côté.
u : la case de la planche des couvertures où est la photo d'une vraie pochette (la photo, carrée, en haut de la case ; dessous, la matière de la pochette, pour son rabat et son dos). Sans photo, la pochette est unie et le disque blanc.
"""
import os, sys; ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ICI, os.path.dirname(ICI)]
import numpy as np
from geo import *
COTE, RABAT, E = 12.7, 1.7, .2   # la pochette, son rabat, et l'épaisseur au milieu : le disque en fait un peu plus de la moitié
LIGNES = 362; PHOTO = 256        # une case fait 256 points de large ; la photo en prend 256 de haut, sur 362
BORDS = {'d': 0.0, 'h': np.pi / 2, 'g': np.pi, 'b': -np.pi / 2}   # de quel côté dépasse le rabat : à droite, en haut, à gauche, en bas
lisse = lambda t: (t := np.clip(t, 0, 1)) * t * (3 - 2 * t)

def sur_photo(u, x, z): return np.stack([u + .002 + .996 * np.clip(x / COTE + .5, 0, 1), 1 - PHOTO / LIGNES * np.clip(z / COTE + .5, .004, .996)], 1)
def sur_matiere(u, s, t): return np.stack([u + .004 + .992 * np.clip(s, 0, 1), 1 - (PHOTO + 4 + (LIGNES - PHOTO - 8) * np.clip(t, 0, 1)) / LIGNES], 1)   # s : le long du rabat ; t : 0 contre la pochette, 0,3 au bord du rabat, au-delà le dos

def pochette(u=None, cote='d', teinte=(.46, .17, .30), plein=True, fin=2, galbe=0.0):
    """Une pochette et son disque ; plein=False : le disque en est sorti, et l'on ne voit plus que sa matière. fin : 2 pour celles que l'on voit, 1 pour celles dont on ne voit que le haut. galbe : de combien le plastique se courbe, debout."""
    nx, nz = ((8, 10), (1, 3))[fin == 1]; ep = E if plein else .05; demi = COTE / 2
    haut = lambda x, z: .03 + ep * lisse((demi - np.maximum(np.abs(x), np.abs(z))) / .25) * (.42 + .58 * lisse((6.25 - np.hypot(x, z)) / .5) if plein else 1)
    courbe = lambda P: np.stack([P[:, 0], P[:, 1] + galbe * (1 - (P[:, 2] / demi) ** 2), P[:, 2]], 1)
    x, z = (g.ravel() for g in np.meshgrid(np.linspace(-demi, demi, nx + 1), np.linspace(-demi, demi, nz + 1), indexing='ij')); d = .15; N = unit(np.stack([haut(x - d, z) - haut(x + d, z), np.full(len(x), 2 * d) * 1.6, haut(x, z - d) - haut(x, z + d)], 1))
    y = haut(x, z) if fin == 2 else np.where(np.abs(z) > demi - .01, .06, ep * .8); q = [Maille(np.stack([x, y, z], 1), N, np.stack([x, z], 1) if u is None else sur_photo(u, x, z) if plein else sur_matiere(u, x / COTE + .5, .4 + .58 * (z / COTE + .5)), quads(nx, nz), 'couverture' if u is not None else 'toile', (1, 1, 1) if u is not None else teinte)]
    # le rabat : une bande soudée au bord, ses deux coins arrondis, pliée derrière ; elle est un peu plus épaisse au milieu
    t = np.linspace(-demi, demi, (3, 9)[fin == 2]); a = np.maximum(np.abs(t) - (demi - .7), 0); fuite = .7 - np.sqrt(np.maximum(.49 - a ** 2, 0)); L = np.stack([np.full(len(t), demi - .02), demi + (RABAT - fuite) * .5, demi + RABAT - fuite]); Y = np.stack([np.full(len(t), .05), np.full(len(t), .15), np.full(len(t), .03)])
    P = np.stack([L, Y, np.broadcast_to(t, L.shape)], -1).reshape(-1, 3); N = np.repeat([[-.12, 1, 0], [0, 1, 0], [.5, 1, 0]], len(t), 0); s = np.tile(t / COTE + .5, 3); w = np.repeat([.02, .16, .32], len(t)); q.append(Maille(P, unit(N), sur_matiere(u, s, w) if u is not None else P[:, [0, 2]], quads(2, len(t) - 1), q[0].M[0] * np.ones(4 * (len(t) - 1), int), q[0].T[0]))
    dos = lambda P, U, F: q.append(Maille(P, [(0, -1, 0)] * len(P), sur_matiere(u, U[:, 0], U[:, 1]) if u is not None else U * 12, F, q[0].M[0] * np.ones(len(F), int), q[0].T[0] * .82))
    dos(np.array([(demi, 0, -demi + .6), (demi + RABAT, 0, -demi + .6), (demi + RABAT, 0, demi - .6), (demi, 0, demi - .6)]), np.array([(0, .4), (1, .4), (1, .98), (0, .98)]), [[0, 1, 2], [0, 2, 3]])
    a = BORDS[cote]; R = rot(a).astype(F32)
    for m in q[1:]: m.P, m.N = m.P @ R.T, m.N @ R.T
    x, z = (g.ravel() for g in np.meshgrid([-demi, demi], np.linspace(-demi, demi, nz + 1), indexing='ij')); dos(np.stack([x, 0 * x, z], 1), np.stack([x / COTE + .5, .4 + .58 * (z / COTE + .5)], 1), quads(1, nz))   # son dos se courbe avec elle
    if u is None and plein: q.append(disque().tr((0, E - .1, 0)))
    m = orienter(fusion(q)); m.P = courbe(m.P).astype(F32); return m

def disque(u=None, n=36):
    """Un disque de douze centimètres, sa face imprimée vers le haut : la photographie, jusqu'au trou. Sans elle, il est blanc, et l'anneau du milieu gris."""
    w = np.arange(n + 1) / n * 2 * np.pi; c, s = np.cos(w), np.sin(w); q = []
    def anneau(r0, r1, y0, y1, mat, t, nr=1, N=(0, 1, 0)):
        r = np.linspace(r0, r1, nr + 1); y = np.linspace(y0, y1, nr + 1); P = np.stack([(r[:, None] * c), np.broadcast_to(y[:, None], (nr + 1, n + 1)), (r[:, None] * s)], -1).reshape(-1, 3); n_ = np.array(N, float); N = np.stack([np.tile(c, nr + 1) * n_[0], np.full(len(P), n_[1]), np.tile(s, nr + 1) * n_[0]], 1)
        q.append(Maille(P, unit(N), sur_photo(u, P[:, 0], P[:, 2]) if mat == 'couverture' else P[:, [0, 2]], quads(nr, n), mat, t))
    anneau(.75, .75, 0, .12, 'metal', (.5, .5, .52), N=(-1, 0, 0)); anneau(.75, 5.88, .125, .125, 'couverture', (1, 1, 1), 4) if u is not None else (anneau(.75, 1.9, .12, .12, 'metal', (.62, .63, .66)), anneau(1.9, 5.88, .125, .125, 'papier', (1, 1, 1), 3)); anneau(5.88, 6.0, .125, .1, 'metal', (.75, .76, .8), N=(.5, 1, 0)); anneau(6.0, 6.0, .1, 0, 'metal', (.62, .63, .68), N=(1, 0, 0))
    return orienter(fusion(q))

def bac(l=15.8, p=27.0, haut=11.0, bas=5.6, teinte=(1, 1, 1), graine=4):
    """Un carton coupé à la main pour qu'on y feuillette : haut derrière, bas devant. Ses parois ont leur épaisseur, et leur tranche se voit."""
    r = np.random.default_rng(graine); e = .32; o = onde(r, .16, 5); q = []
    def paroi(f, nu, nv, L, H): q.append(nappe(f, nu, nv, 'carton', teinte, L, H, epais=e, uv0=tuple(r.uniform(0, 40, 2)), usure=.15))
    fuite = lambda u: haut + (bas - haut) * lisse((u - .12) / .80)   # le bord des côtés descend vers l'avant
    paroi(lambda u, v: np.stack([(u - .5) * l, 0 * u + e / 2, (v - .5) * p], 1), 1, 2, l, p)
    for s in (-1, 1): paroi(lambda u, v: np.stack([0 * u + s * (l / 2 - .02) + s * .35 * v * np.sin(np.pi * u), .1 + v * (fuite(u) + o(np.stack([u * 27, 0 * u + s, 0 * u], 1))), (u - .5) * p], 1), 7, 3, p, haut)
    paroi(lambda u, v: np.stack([(u - .5) * (l - .3), .1 + v * (haut + o(np.stack([u * 14, 0 * u + 5, 0 * u], 1))), 0 * u - p / 2 - .3 * v * np.sin(np.pi * u)], 1), 4, 2, l, haut)
    paroi(lambda u, v: np.stack([(u - .5) * (l - .3), .1 + v * (bas - .7 * np.sin(np.pi * u) ** 2 + o(np.stack([u * 14, 0 * u + 9, 0 * u], 1))), 0 * u + p / 2 + .35 * v * np.sin(np.pi * u)], 1), 6, 2, l, bas); return fusion(q)

def debout(m, y, z, penche, x=0.0, tourne=0.0, cote='h'):
    """Dresse une pochette, sa face vers +z. y, z : le pied ; penche : vers l'arrière, en radians ; cote : son rabat. Avec lui, elle reste au milieu ; s'il est en bas, elle se tient dessus."""
    bas = COTE / 2 + (RABAT if cote == 'b' else 0); x += {'d': -RABAT / 2, 'g': RABAT / 2}.get(cote, 0); return m.tr((0, 0, 0), rx=np.pi / 2).tr((0, bas, 0)).tr((x, y, z), rx=-penche, ry=tourne)

def feuilleter(r, n, devant=7, p=27.0, sol=.4, mur=5.6):
    """Où est chacune des n pochettes d'un bac que l'on vient de feuilleter, de l'avant vers le fond : (pied, inclinaison, écart de côté). Les premières ont basculé vers soi, contre le bord ; les autres s'appuient au fond. Entre les deux, une face se voit en entier."""
    f = p / 2 - .3; D, z, a = [], f - 2.5, None
    for k in range(devant): a = -np.arcsin((f + .1 - z - .30 * k) / (mur - sol)) if k == 0 else a + r.uniform(-.004, .022); D.append((z, a)); z -= r.uniform(.24, .42)
    pied, tete = z - 2.4, z - 4.6
    for k in range(n - devant): D.append((pied, np.arcsin(np.clip((pied - tete) / COTE, -.5, .5)))); pied -= r.uniform(.26, .56); tete -= r.uniform(.28, .56)
    fond = -p / 2 + .5; exces = max(0, fond - (D[-1][0] - COTE * np.sin(D[-1][1]) * .8)); return [(z + (exces if k >= devant else 0), a, float(r.normal(0, .22))) for k, (z, a) in enumerate(D)]

def tuiles(n, pas=3.9, e=E + .03):
    """Où est chacune des n pochettes étalées comme des tuiles, la dernière au-dessus et vers soi : (avance, hauteur du milieu, inclinaison). Chacune touche la table par son bord avant et repose sur la précédente."""
    a = np.arctan(e / pas); return [(0, 0, 0)] + [(k * pas, COTE / 2 * np.sin(a), a) for k in range(1, n)]

def modeles():
    from composantes import garder
    from geo import couleur
    for k, (c, h, plein) in enumerate((('#7d4fb0', 'd', True), ('#d58bb4', 'h', True), ('#2aa7b8', 'd', False)), 1): garder(f'pochette-{k}', pochette(None, h, couleur(c), plein), (14.4, .2, 12.7))
    garder('disque', disque(), (12, .12, 12)); garder('bac-a-disques', bac(), (16.4, 11.2, 27.6))
if __name__ == '__main__': modeles()
