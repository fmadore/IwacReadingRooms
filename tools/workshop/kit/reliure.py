"""De quoi relier : un établi, des rouleaux de toile, une presse, de la colle, des plats de carton.   blender -b --factory-startup -noaudio -P reliure.py [-- noms]

Les rouleaux sont blancs : la salle leur donne les couleurs qu'elle a mises sur les dos. C'est ce qui explique les lots.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from piece import *

def rouleau(i, r0, r1, long=104, n=14):
    """Un coupon de toile roulé sur son tube, couché le long de x, posé sur y = 0. Le bord libre fait une marche."""
    r = np.random.default_rng(300 + i); p = Piece('toile', (1, 1, 1), 300 + i); w = np.linspace(0, 2 * np.pi, n + 1); R = np.linspace(r1, r1 + .45, n + 1); xs = np.array([-.5, -.485, -.2, .15, .485, .5]) * long; k = r.normal(0, .16, (6, n + 1)); k[:, -1] = k[:, 0]; k[1:5] += r.normal(0, .08, (4, 1))
    y, z = (R[None] + k) * np.cos(w + 1.9), (R[None] + k) * np.sin(w + 1.9); P = np.stack([np.broadcast_to(xs[:, None], y.shape) + r.normal(0, .25, (1, n + 1)) * (np.abs(xs[:, None]) > long * .45), y, z], -1); N = np.stack([0 * y, np.broadcast_to(np.cos(w + 1.9), y.shape), np.broadcast_to(np.sin(w + 1.9), y.shape)], -1); uv = np.stack([np.broadcast_to(w * r1, y.shape), np.broadcast_to(xs[:, None], y.shape)], -1); F = []
    for a in range(5):
        for b in range(n): q = n + 1; F += [(a * q + b, (a + 1) * q + b, (a + 1) * q + b + 1), (a * q + b, (a + 1) * q + b + 1, a * q + b + 1)]
    P, N, F = P.reshape(-1, 3), N.reshape(-1, 3), np.array(F); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F[:, ::-1] if (g * N[F[:, 0]]).sum() < 0 else F; U = np.where(np.abs(P[:, 0]) > long * .49, .9, .12); p.l.append(dict(P=P, N=N, UV=uv.reshape(-1, 2), F=F, M=np.full(len(F), NUM['toile']), T=np.ones((len(P), 3)), U=U))
    for s in (-1, 1):   # les bouts : la toile en spirale, puis le tube de carton
        c = (R + 0) * 1; A = np.stack([np.full(n + 1, s * long * .497), c * np.cos(w + 1.9), c * np.sin(w + 1.9)], 1); B = np.stack([np.full(n + 1, s * (long * .497 - .5)), r0 * np.cos(w + 1.9), r0 * np.sin(w + 1.9)], 1); D = np.stack([np.full(n + 1, s * (long * .497 - 5)), r0 * .9 * np.cos(w + 1.9), r0 * .9 * np.sin(w + 1.9)], 1)
        for X, Y, mat, t in ((A, B, 'toile', .62), (B, D, 'carton', .35)):
            P = np.concatenate([X, Y]); F = np.concatenate([[(b, b + 1, n + 2 + b), (b, n + 2 + b, n + 1 + b)] for b in range(n)]); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]).sum(0); N = np.tile([s, 0, 0], (len(P), 1)).astype(float); F = F[:, ::-1] if g[0] * s < 0 else F; p.l.append(dict(P=P, N=N, UV=P[:, 1:3].copy(), F=F, M=np.full(len(F), NUM[mat]), T=np.full((len(P), 3), t), U=np.zeros(len(P))))
    p.deformer(lambda P: P + np.stack([0 * P[:, 0], r1 + .2 - .000028 * r1 * (P[:, 0]) ** 2 * (i % 2), 0 * P[:, 0]], 1)); p.garder(f'rouleau-{i}', (long, 2 * r1 + .4, 2 * r1 + .4))

def presse():
    """Une presse à percussion de relieur : fonte noire, une vis, deux boules. Le plateau est à 13 cm : un volume tient dessous."""
    p = Piece('metal', lin('#24241f') * 1.4, 311); [p.tour([(0, 0), (2.4, 0), (2, 2.2), (0, 2.2)], (x, 0, z), 10) for x in (-15, 15) for z in (-11, 11)]; p.boite(38, 3.2, 30, (0, 3.6, 0), b=.9, pas=0, seg=2); p.boite(33, 2.2, 26, (0, 14.2, 0), b=.7, pas=0, seg=2)
    for x in (-17, 17): p.tuyau([(x, 4, 0), (x, 35, 0)], 1.7, 8); p.tour([(0, 0), (2.8, 0), (2.8, 2), (1.6, 3), (0, 3)], (x, 38.4, 0), 6)
    p.boite(42, 5, 7, (0, 36, 0), b=1.3, pas=10, seg=2, f=lambda P: P + np.stack([0 * P[:, 0], 1.6 * np.clip(1 - (P[:, 0] / 12) ** 2, 0, 1), 0 * P[:, 0]], 1)); p.tuyau([(0, 15, 0), (0, 47, 0)], 1.6, 8, teinte=lin('#9b9a94') / p.teinte); p.tour([(0, 0), (3.4, 0), (3.4, 2.2), (2.2, 3.4), (0, 3.4)], (0, 15.2, 0), 12); p.tuyau([(-25, 48, 8), (0, 48, 0), (25, 48, -8)], 1.15, 7)
    for s in (-1, 1): p.tour([(0, -2.9), (1.9, -2.2), (2.9, 0), (1.9, 2.2), (0, 2.9)], (s * 25.5, 48, -s * 8.2), 10, teinte=lin('#3b3a34') / p.teinte, vif=80)
    p.garder('presse', (56, 51, 30))

def pot():
    p = Piece('metal', lin('#d9d6cb'), 313); p.tour([(0, .2), (6.2, .2), (6.7, 1), (6.7, 11), (7.2, 11.7), (6.5, 12.1), (6.3, 10.6)], (0, 0, 0), 16, vif=50); p.tour([(6.3, 9.4), (0, 9.6)], (0, 0, 0), 16, 'papier', (1.05 / p.teinte)); p.tuyau([(1, 9.2, 0), (6.6, 17, 1.2), (11.5, 24.8, 2.2)], .75, 6, 'acajou', (1.3, 1.2, 1.1) / p.teinte); p.boite(3.4, 5, 1.6, (.2, 8.6, 0), 'papier', teinte=lin('#8b7a58') / p.teinte, b=.3, pas=0, rz=-.7); p.garder('pot-de-colle', (19, 26, 14))

def plats():
    """Des plats de carton gris, coupés, qui attendent leur toile."""
    p = Piece('carton', (.62, .72, .88), 315); r = np.random.default_rng(315)
    for k in range(9): p.boite(43.5, .32, 32, (r.normal(0, .7), .2 + k * .36, r.normal(0, .7)), fil='x', b=.06, pas=0, ry=r.normal(0, .02), teinte=np.array([1, 1, 1]) * r.uniform(.86, 1.08))
    p.garder('plats', (45, 3.5, 33))

def corps():
    """Le corps d'un volume, cousu sur trois rubans, avant ses plats : on voit les cahiers. Le dos vers +z."""
    p = Piece('tranche', (1, .97, .9), 317); r = np.random.default_rng(317); y = 0
    for k in range(9): e = r.uniform(.40, .56); p.boite(41 + r.normal(0, .2), e, 29.5, (r.normal(0, .15), y + e / 2, r.normal(0, .15)), fil='x', b=.16, pas=0, teinte=np.array([1, .98, .93]) * r.uniform(.86, 1.1)); y += e
    p.boite(41, .06, 29.4, (0, y + .03, 0), 'papier', b=0, pas=0)
    for x in (-13, 0, 13): p.boite(2.2, y - .04, .2, (x, y / 2 + .13, 14.95), 'papier', teinte=(.86, .80, .66), b=0, pas=1.1); [p.boite(2.2, .1, 5.5, (x, h, 12.3), 'papier', teinte=(.86, .80, .66), b=0, pas=0) for h in (y + .12,)]
    p.garder('corps-cousu', (41, y, 30))

def etabli():
    """Un établi de bois, une tablette basse à 22 cm. Plateau à 86 cm."""
    p = Piece('acajou', (.86, .82, .78), 319)
    for z in (-22.5, -7.5, 7.5, 22.5): p.boite(232, 4.6, 14.8, (0, 83.7, z), fil='x', b=.35, pas=22, use=.95)
    for x in (-106, 106):
        for z in (-25, 25): p.boite(7.5, 81.4, 7.5, (x, 40.7, z), fil='y', b=.4, pas=20)
        p.boite(5, 9, 43, (x, 74, 0), fil='z', b=.3, pas=0); p.boite(5, 7, 43, (x, 17.5, 0), fil='z', b=.3, pas=0)
    for z in (-25, 25): p.boite(205, 9, 4, (0, 76.4, z), fil='x', b=.3, pas=26)
    for z in (-19, 0, 19): p.boite(222, 2.2, 18.6, (0, 21.9, z), fil='x', b=.25, pas=26)
    p.vivre(.15); p.garder('etabli', (232, 86, 60))

FAIRE = dict(rouleaux=lambda: [rouleau(1, 1.7, 4.6), rouleau(2, 1.7, 5.8), rouleau(3, 1.7, 3.4)], presse=presse, pot=pot, plats=plats, corps=corps, etabli=etabli)
if __name__ == '__main__':
    for n in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else FAIRE): FAIRE[n]()
