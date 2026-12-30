"""Un mur et son histoire : ce que l'eau, les mains, les dossiers de chaise et les affiches y ont laissé. Chaque salle dit où (murs.py, grande_salle/murs.py).

    from pans import *
    semer(71); M = Pan(300, 900)      # un mur de 3 m sur 9, un point par centimètre
    M.pied(.5); M.coulure(118, 300, 74, 150); M.fissure([(26, 300), (18, 236), (30, 206)])
    ranger(dict(gauche=M, …), dossier)     → salissures.webp, fissures.webp

Rien ici n'est un décor : une trace a une cause, et la salle la dit en commentaire.
"""
import os
import numpy as np
from PIL import Image
R = np.random.default_rng(71)
def semer(graine):
    """Repart du même hasard : une salle peinte deux fois est la même."""
    global R; R = np.random.default_rng(graine)
def hasard(*t): return R.random(t)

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

def ranger(M, dossier, sale=1, fente=2, qualite=(82, 88)):
    """Range les cinq pans comme le fait la page (« Plan des murs », matieres.js) et les écrit. M : gauche, droite, fond, devant, plafond (celui-ci couché : la profondeur en largeur).
    sale, fente : points par centimètre de chaque image. Le trait d'une fissure veut plus de finesse qu'une tache. Rend les deux images, à leur pleine taille."""
    h, p, l = M['gauche'].h, M['gauche'].l, M['fond'].l; H, W = 3 * h + l, max(p, 2 * l + 40); T = {'film': np.zeros((H, W)), 'parti': np.zeros((H, W)), 'd': np.full((2 * H, 2 * W), 99.0)}
    for m, i, j in ((M['gauche'], 0, 0), (M['droite'], h, 0), (M['fond'], 2 * h, 0), (M['devant'], 2 * h, l + 40), (M['plafond'], 3 * h, 0)):
        for k in T: e = 2 if k == 'd' else 1; T[k][e * i:e * (i + m.h), e * j:e * (j + m.l)] = getattr(m, k)
    trait = np.clip(1 - T['d'] / 3, 0, 1)
    for nom, S, q, e, n in (('salissures', np.hstack([T['film'], T['parti']]), qualite[0], sale, 1), ('fissures', trait, qualite[1], fente, 2)):
        im = Image.fromarray((np.clip(S, 0, 1) * 255 + .5).astype(np.uint8)); f = os.path.join(dossier, nom + '.webp')
        if e != n: im = im.resize((round(im.width * e / n), round(im.height * e / n)), Image.LANCZOS)
        im.convert('RGB').save(f, quality=q, method=6); print(nom, im.size, os.path.getsize(f) // 1024, 'Ko')
    return T, trait
def apercu(T, trait, f):
    """Les pans, à plat, comme la page les verra à peu près."""
    H, W = T['film'].shape; c = np.ones((H, W, 3)) * [.80, .79, .75]; c *= 1 - T['film'][..., None] * np.array([.42, .47, .55]); e = doux(.46, .54, T['parti'] + (hasard(H, W) - .5) * .06)[..., None]; c = c * (1 - e) + e * np.array([.60, .57, .49]); c *= 1 - .6 * doux(.80, .95, trait[::2, ::2])[..., None]; Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f)
