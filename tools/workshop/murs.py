"""L'histoire des murs : ce que l'eau, les mains et les dossiers de chaise y ont laissé. python murs.py [aperçu.png]   → salissures.webp et fissures.webp, dans le dossier img/ de la salle

salissures.webp : deux panneaux gris côte à côte, film sale | peinture partie ; un point vaut un centimètre.
fissures.webp : la distance à la fissure la plus proche, deux fois plus fine, pour que le trait ne se casse pas.
Chaque panneau suit le plan des murs de la page : gauche, droite, puis fond et entrée, puis plafond (voir MUR dans matieres.js).
La page y ajoute le grain fin : ici, les bords restent doux.
"""
import sys, os
import numpy as np
from PIL import Image
from chemins import IMG
X0, L = -222, 362
R = np.random.default_rng(71)

def bruit(h, l, t, k=4, ax=1.0, ay=1.0):
    """Bruit étalé de 0 à 1, à valeurs également réparties : « plus de 0,8 » couvre toujours un cinquième de la surface."""
    o = np.zeros((h, l)); a = 1.0
    for _ in range(k): q = R.random((int(h * ay / t) + 3, int(l * ax / t) + 3)).astype(np.float32); o += a * np.asarray(Image.fromarray(q).resize((l, h), Image.BICUBIC)); t = max(t / 2.1, 1.5); a *= .56
    return o.ravel().argsort().argsort().reshape(h, l) / (h * l)
doux = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
dans = lambda x, a, b, f: doux(a - f, a + f, x) * (1 - doux(b - f, b + f, x))

class Pan:
    """Un mur : x le long du mur, y depuis le sol (ou, au plafond, depuis la gauche)."""
    def __init__(s, h, l): s.h, s.l = h, l; s.y, s.x = np.mgrid[0:h, 0:l] + .5; s.film = .05 + .13 * bruit(h, l, 90, 4); s.parti = np.zeros((h, l)); s.d = np.full((2 * h, 2 * l), 99.0); s.dy, s.dx = (np.mgrid[0:2 * h, 0:2 * l] + .5) / 2
    def pose(s, a, m): s.film = 1 - (1 - s.film) * (1 - np.clip(a * m, 0, .96))
    def ecailler(s, part, t=26, k=5, ax=1.0, ay=1.0): n = bruit(s.h, s.l, t, k, ax, ay); s.parti = np.maximum(s.parti, np.clip(.5 + (np.clip(part, 0, .95) - 1.02 + n) * 2.6, 0, 1))
    def pied(s, a=.5, h=17):   # l'humidité et le balai
        n = bruit(1, s.l, 40, 4) + 0; s.pose(a, np.exp(-s.y / (h * (.5 + n))) * (.55 + .6 * bruit(s.h, s.l, 14, 3))); s.ecailler(.34 * np.exp(-s.y / (9 + 13 * n)), 17)
    def coulure(s, x, y, large, long, a=.5):
        """De l'eau descendue du haut : des filets inégaux, et un bord plus sombre là où elle a séché."""
        n = bruit(1, s.l, 11, 3)[0]; f = bruit(1, s.l, 4, 2)[0]; w = np.exp(-((s.x[0] - x) / (large * .5)) ** 4); bas = y - long * w * (.35 + .75 * n); b = np.where(w > .05, bas, 999)[None]
        m = (s.y > b) * (s.y < y + 2) * w[None] * (.35 + .65 * f[None]) * (.55 + .45 * np.clip((s.y - b) / max(long, 1), 0, 1)); s.pose(a, m); s.pose(a * .8, np.exp(-((s.y - b) / 1.8) ** 2) * w[None] * (s.y < y))
    def aureole(s, x, y, r, a=.4):
        n = bruit(s.h, s.l, 34, 4); d = np.hypot(s.x - x, (s.y - y) * 1.15) + (n - .5) * r * .75
        for k, q in ((1, 1), (.72, .7), (.46, .5)): s.pose(a * q, np.exp(-((d - r * k) / (r * .035 + .8)) ** 2)); s.pose(a * .28 * q, 1 - doux(r * k - 3, r * k, d))
        s.ecailler(.16 * (1 - doux(r * .4, r * .8, d)), 12, 4)
    def frotte(s, y, x0, x1, n, a=.45):   # dossiers de chaise, cartons qu'on pousse
        for _ in range(n): cx, cy, w, h = R.uniform(x0, x1), R.normal(y, 7), R.uniform(3, 17), R.uniform(.5, 1.3); p = R.normal(0, .12); s.pose(a * R.uniform(.4, 1), np.exp(-(((s.x - cx) / w) ** 4 + ((s.y - cy - p * (s.x - cx)) / h) ** 2)))
    def mains(s, x, y, r, a=.5): s.pose(a, np.exp(-(np.hypot(s.x - x, (s.y - y) * .8) / r) ** 2) * (.4 + .8 * bruit(s.h, s.l, 9, 3)))
    def souvenir(s, x, y, l, h, coins=(1, 1, 1, 1)):
        """Une affiche a longtemps été là : le mur est resté propre dessous, l'adhésif est resté dessus."""
        m = dans(s.x, x - l / 2, x + l / 2, .8) * dans(s.y, y - h / 2, y + h / 2, .8); s.pose(.17, (1 - m) * np.exp(-(np.maximum(np.maximum(abs(s.x - x) - l / 2, abs(s.y - y) - h / 2), 0) / 9) ** 1.4)); s.film *= 1 - .72 * m
        for c, (i, j) in zip(coins, ((-1, 1), (1, 1), (-1, -1), (1, -1))):
            if c: s.pose(.62, dans(s.x, x + i * l / 2 - 1.1, x + i * l / 2 + 1.1, .5) * dans(s.y, y + j * h / 2 - 2.6, y + j * h / 2 + 2.4, .5) * (.7 + .4 * bruit(s.h, s.l, 5, 2)))
    def clou(s, x, y): s.d = np.minimum(s.d, np.maximum(np.hypot(s.dx - x, s.dy - y) - .2, 0)); s.pose(.35, np.exp(-np.hypot(s.x - x, s.y - y) / 1.6))
    def fissure(s, pts, jeu=.16, fourche=.0):
        """Ligne brisée qui se casse en chemin."""
        p = [np.array(q, float) for q in pts]
        for _ in range(4):
            q = [p[0]]
            for a, b in zip(p, p[1:]): e = b - a; n = np.array([-e[1], e[0]]); q += [(a + b) / 2 + n * R.normal(0, jeu), b]
            p = q
        P = np.array(p)
        for a, b in zip(P, P[1:]):
            lo, hi = 2 * np.minimum(a, b) - 8, 2 * np.maximum(a, b) + 8; i0, i1, j0, j1 = max(0, int(lo[1])), min(2 * s.h, int(hi[1]) + 1), max(0, int(lo[0])), min(2 * s.l, int(hi[0]) + 1)
            if i1 <= i0 or j1 <= j0: continue
            x, y = s.dx[i0:i1, j0:j1], s.dy[i0:i1, j0:j1]; e = b - a; t = np.clip(((x - a[0]) * e[0] + (y - a[1]) * e[1]) / max(e @ e, 1e-6), 0, 1); s.d[i0:i1, j0:j1] = np.minimum(s.d[i0:i1, j0:j1], np.hypot(x - a[0] - t * e[0], y - a[1] - t * e[1]))
        if fourche and len(P) > 6: k = int(len(P) * .55); v = P[-1] - P[0]; s.fissure([P[k], P[k] + np.array([v[0] * .3 - v[1] * .28, v[1] * .3 + v[0] * .28]) * fourche], jeu)

z = lambda v: v + 600; x = lambda v: (v - X0) * 360 / L
G, D, F, E, P = Pan(300, 900), Pan(300, 900), Pan(300, 360), Pan(300, 360), Pan(360, 900)
# à gauche : l'eau est venue du plafond, une affiche est partie
G.pied(.55); G.coulure(z(118), 300, 74, 150, .50); G.coulure(z(-24), 300, 40, 78, .34); G.coulure(z(-275), 300, 90, 120, .45); G.coulure(z(-560), 300, 70, 140, .45); G.souvenir(z(62), 176, 44, 62, (1, 1, 0, 1)); G.souvenir(z(208), 168, 30, 42, (1, 0, 1, 1)); G.frotte(84, z(20), z(290), 34); G.frotte(52, z(-20), z(150), 16); G.ecailler(.30 * dans(G.y, 8, 62, 14) * (dans(G.x, z(-160), z(-95), 14) + dans(G.x, z(-300), z(-232), 14) + dans(G.x, z(-440), z(-366), 14)) + .12 * dans(G.y, 262, 300, 14) * dans(G.x, z(84), z(150), 16), 22)
G.fissure([(z(26), 300), (z(18), 236), (z(30), 206)], .2, .8); G.fissure([(z(150), 210), (z(196), 243), (z(262), 251), (z(300), 266)], .12, .7); G.fissure([(z(-10), 128), (z(24), 104), (z(66), 96)], .2); [G.clou(z(a), b) for a, b in ((92, 214), (96, 212), (30, 221), (190, 230), (244, 190), (141, 178))]
# à droite : sous la fenêtre, la peinture n'a pas tenu
D.pied(.60); D.ecailler(.44 * dans(D.x, z(28), z(214), 16) * dans(D.y, 6, 95, 9) * (.65 + .35 * D.y / 95), 30, 5, 1, 1.25); D.pose(.36, dans(D.x, z(18), z(226), 24) * dans(D.y, 0, 97, 16) * bruit(300, 900, 26, 5)); D.coulure(z(-84), 300, 46, 170, .42); D.coulure(z(-470), 300, 120, 120, .48); D.coulure(z(256), 300, 46, 110, .36); D.frotte(88, z(-300), z(-20), 30); D.frotte(60, z(-150), z(30), 18); D.ecailler(.16 * dans(D.x, z(-130), z(-40), 20) * dans(D.y, 0, 60, 18), 20)
D.fissure([(z(40), 98), (z(8), 66), (z(-6), 28)], .16, .9); D.fissure([(z(40), 243), (z(14), 276), (z(6), 300)], .15); D.fissure([(z(200), 98), (z(222), 60), (z(219), 12)], .16, .6); D.fissure([(z(-420), 300), (z(-396), 232), (z(-410), 190)], .16); D.mains(z(-334), 40, 14, .45); D.souvenir(z(-38), 186, 30, 42, (1, 1, 1, 0)); [D.clou(z(a), b) for a, b in ((-38, 212), (-150, 196), (-118, 203), (262, 205))]
# au fond : la fenêtre a pleuré, le climatiseur aussi
F.pied(.60); F.ecailler(.36 * dans(F.x, x(-96), x(56), 12) * dans(F.y, 10, 90, 10) + .28 * dans(F.x, x(62), x(140), 10) * dans(F.y, 8, 26, 8), 24, 5, 1, 1.3); F.pose(.32, dans(F.x, x(-104), x(64), 18) * dans(F.y, 0, 92, 14) * bruit(300, 360, 24, 5)); F.pose(.4, dans(F.x, x(66), x(138), 7) * dans(F.y, 14, 72, 7) * bruit(300, 360, 12, 4)); F.coulure(x(-190), 300, 60, 150, .42); F.coulure(x(96), 300, 46, 90, .3)
F.fissure([(x(45), 242), (x(70), 274), (x(78), 300)], .15, .8); F.fissure([(x(-85), 92), (x(-112), 60), (x(-108), 20)], .16); F.mains(x(-96), 128, 15, .35); [F.clou(x(a), b) for a, b in ((84, 206), (-130, 214))]
# à l'entrée : la main cherche l'interrupteur, le calendrier n'a pas été remplacé
E.pied(.55); E.mains(x(-6), 116, 17, .75); E.mains(x(8), 104, 10, .5); E.mains(x(133), 108, 12, .5); E.souvenir(x(-72), 218, 34, 46); E.coulure(x(-170), 300, 80, 130, .42); E.frotte(82, x(-220), x(-120), 18); E.fissure([(x(12), 214), (x(-4), 250), (x(6), 300)], .16, .7); E.fissure([(x(128), 215), (x(137), 262)], .14); [E.clou(x(a), b) for a, b in ((-72, 243), (-150, 200))]; E.ecailler(.10 * dans(E.y, 190, 260, 20) * dans(E.x, x(-215), x(-160), 14), 18)
# au plafond : trois fuites, et la fente entre deux dalles
P.film *= .7
for a, b, r in ((x(74), z(96), 40), (x(-128), z(-262), 52), (x(-40), z(-452), 34), (x(-176), z(120), 30), (x(104), z(-240), 26)): P.aureole(b, a, r, .42)
P.fissure([(z(-151), 0), (z(-148), 130), (z(-153), 250), (z(-150), 360)], .02); P.fissure([(z(96), x(74)), (z(150), x(20)), (z(171), x(-60))], .14, .6); P.fissure([(z(-262), x(-128)), (z(-330), x(-70))], .15)
for b in (180, -60, -300, -520): P.pose(.30, np.exp(-(((P.x - z(b)) / 66) ** 6 + ((P.y - x(-20)) / 9) ** 2)))   # la poussière que chauffent les tubes

T = {'film': np.zeros((1260, 900)), 'parti': np.zeros((1260, 900)), 'd': np.full((2520, 1800), 99.0)}
for m, i, j in ((G, 0, 0), (D, 300, 0), (F, 600, 0), (E, 600, 400), (P, 900, 0)):
    for k in T: e = 2 if k == 'd' else 1; T[k][e * i:e * (i + m.h), e * j:e * (j + m.l)] = getattr(m, k)
trait = np.clip(1 - T['d'] / 3, 0, 1)
for nom, S, q in (('salissures', np.hstack([T['film'], T['parti']]), 82), ('fissures', trait, 88)): f = os.path.join(IMG, nom + '.webp'); Image.fromarray((np.clip(S, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(f, quality=q, method=6); print(nom, S.shape, os.path.getsize(f) // 1024, 'Ko')
if len(sys.argv) > 1:
    c = np.ones((1260, 900, 3)) * [.80, .79, .75]; c *= 1 - T['film'][..., None] * np.array([.42, .47, .55]); e = doux(.46, .54, T['parti'] + (R.random((1260, 900)) - .5) * .06)[..., None]; c = c * (1 - e) + e * np.array([.60, .57, .49]); c *= 1 - .6 * doux(.80, .95, trait[::2, ::2])[..., None]; Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)[::1]).save(sys.argv[1])
