"""Les matières de la salle, calculées : couleur, relief, brillant. Chaque image se répète sans couture.

    python matieres.py [noms…]

Pour chaque matière : <nom>.webp (couleur) et <nom>-r.webp (gris : relief à gauche, rugosité à droite), dans le dossier img/ de la salle.
Les mêmes en grand et sans perte, pour le calcul de la lumière et pour Blender, vont dans local/mat/.
Rien n'est photographié ni généré : tout vient de bruits filtrés, de traits tirés au sort et de formules.
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

TAILLE_CM = {'acajou': (100, 200), 'sol': (320, 320), 'mur': (200, 200), 'carton': (60, 60), 'toile': (12.8, 12.8),
             'cuir': (16, 16), 'marbre': (18, 18), 'tranche': (40, 20), 'papier': (30, 30), 'imprime': (60, 60), 'journaux': (90, 90), 'feuillets': (40, 6), 'iroko': (100, 200)}

# ---------------------------------------------------------------- outils

def bruit(h, w, graine, k0=1, k1=1e9, beta=1.0, ex=1.0, ey=1.0, angle=0.0):
    """Bruit qui se répète. k0, k1 : bande de fréquences (cycles par image) ; ex, ey : étirement ; moyenne 0, écart-type 1."""
    g = np.random.default_rng(graine)
    F = np.fft.rfft2(g.standard_normal((h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h; kx = np.fft.rfftfreq(w)[None, :] * w
    if angle:
        c, s = np.cos(angle), np.sin(angle); kx, ky = kx * c + ky * s, -kx * s + ky * c
    k = np.sqrt((kx * ex) ** 2 + (ky * ey) ** 2)
    A = np.where(k > 0, np.maximum(k, 1e-6) ** -beta, 0) * np.exp(-(k / k1) ** 4) * (1 - np.exp(-(k / max(k0, 1e-6)) ** 4))
    b = np.fft.irfft2(F * A, (h, w))
    return ((b - b.mean()) / (b.std() + 1e-12)).astype(np.float32)

def lire(im, y, x):
    """Lecture bilinéaire, image répétée."""
    h, w = im.shape[:2]; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0); fy = (y - y0)
    if im.ndim == 3: fx = fx[..., None]; fy = fy[..., None]
    a = im[y0 % h, x0 % w]; b = im[y0 % h, (x0 + 1) % w]; c = im[(y0 + 1) % h, x0 % w]; d = im[(y0 + 1) % h, (x0 + 1) % w]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def gondole(im, dy, dx):
    h, w = im.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); return lire(im, Y + dy, X + dx)

def doux(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mel(a, b, t): return a + (np.asarray(b) - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a) != 2 else t)
def srgb(c): return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def lin(c): c = np.asarray(c, np.float32); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def ecran(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def rampe(v, arrets):
    """v de 0 à 1 → couleur sRGB, par points de passage [(t, '#rrggbb'), …]."""
    t = np.array([a for a, _ in arrets]); c = np.stack([srgb(x) for _, x in arrets])
    return np.stack([np.interp(v, t, c[:, i]) for i in range(3)], -1).astype(np.float32)
def flou(im, r):
    h, w = im.shape; ky = np.fft.fftfreq(h)[:, None]; kx = np.fft.rfftfreq(w)[None, :]
    ry, rx = (r, r) if np.isscalar(r) else r
    return np.fft.irfft2(np.fft.rfft2(im) * np.exp(-2 * np.pi ** 2 * ((kx * rx) ** 2 + (ky * ry) ** 2)), (h, w)).astype(np.float32)

def traits(h, w, liste, sur=2):
    """Trace des lignes brisées [(points, largeur, valeur)] sur une image répétée, avec un bord doux."""
    im = Image.new('L', (w * sur, h * sur), 0); d = ImageDraw.Draw(im)
    for pts, l, v in liste:
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        for ox in (-w, 0, w):
            if max(xs) + ox < -4 or min(xs) + ox > w + 4: continue
            for oy in (-h, 0, h):
                if max(ys) + oy < -4 or min(ys) + oy > h + 4: continue
                d.line([((x + ox) * sur, (y + oy) * sur) for x, y in pts], fill=int(v * 255), width=max(1, round(l * sur)), joint='curve')
    return np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255

def voronoi(h, w, ny, nx, graine, gigue=0.95, py=None, px=None):
    """Cellules qui se répètent : distance au premier et au second germe, numéro de cellule."""
    g = np.random.default_rng(graine); jy = g.random((ny, nx)); jx = g.random((ny, nx))
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    y = (Y + (0 if py is None else py)) / h * ny; x = (X + (0 if px is None else px)) / w * nx
    iy = np.floor(y).astype(int); ix = np.floor(x).astype(int)
    d1 = np.full((h, w), 9e9, np.float32); d2 = d1.copy(); n1 = np.zeros((h, w), int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cy = (iy + a) % ny; cx = (ix + b) % nx
            gy = iy + a + 0.5 + (jy[cy, cx] - 0.5) * gigue; gx = ix + b + 0.5 + (jx[cy, cx] - 0.5) * gigue
            d = (y - gy) ** 2 + (x - gx) ** 2; n = cy * nx + cx
            p = d < d1; d2 = np.where(p, d1, np.minimum(d2, d)); n1 = np.where(p, n, n1); d1 = np.where(p, d, d1)
    return np.sqrt(d1), np.sqrt(d2), n1

# ---------------------------------------------------------------- matières : rendent (couleur sRGB, relief 0..1, rugosité 0..1)

def acajou(ramp=[(0, '#1f0c08'), (0.26, '#3f1a11'), (0.44, '#64301f'), (0.58, '#80432c'), (0.76, '#a0603f'), (1, '#bd8058')], frotte='#b98a70'):
    """Contreplaqué teinté acajou et verni : fil vertical, pores, veines de croissance, griffures."""
    H, W = 2048, 1024
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    onde = bruit(H, W, 1, 1, 5, 1.2, ex=1.0, ey=2.6)           # le fil ondule un peu
    X2 = X + onde * 16
    # veines de croissance : bandes serrées puis larges, au bord net d'un seul côté
    chemin = X / W * 34 + bruit(H, W, 2, 1, 4, 1.0, ex=1.0, ey=1.9) * 2.1 + bruit(H, W, 22, 1, 10, 1.4, ex=1.0, ey=4) * 0.5
    chemin += 0  # reste périodique : 34 tours par image
    f = chemin - np.floor(chemin)
    veine = doux(0.0, 0.72, f) * (1 - doux(0.86, 1.0, f))
    force = 0.35 + 0.65 * doux(-0.7, 1.2, bruit(H, W, 3, 1, 6, 1.0, ey=3))
    fibre = bruit(H, W, 4, 12, 420, 0.55, ex=1.0, ey=26)
    fibre = gondole(fibre, 0, onde * 16)
    ruban = gondole(bruit(H, W, 5, 2, 26, 0.9, ex=1.0, ey=12), 0, onde * 16)  # reflets du fil contrarié
    # pores : petites fentes sombres dans le sens du fil
    g = np.random.default_rng(6); pores = np.zeros((H, W), np.float32)
    for lg, n, v in ((4, 52000, 0.55), (9, 34000, 0.8), (17, 11000, 1.0)):
        s = np.zeros((H, W), np.float32); np.add.at(s, (g.integers(0, H, n), g.integers(0, W, n)), g.random(n) * v)
        c = np.cumsum(np.vstack([s[-lg:], s]), 0); pores = np.maximum(pores, np.clip(c[lg:] - c[:-lg], 0, 1))
    pores = gondole(pores, 0, onde * 16) * (0.35 + 0.65 * doux(0.2, 0.9, veine))
    v = 0.50 + 0.17 * (veine - 0.5) * force + 0.075 * ruban + 0.055 * fibre + 0.05 * bruit(H, W, 7, 1, 5, 1.2, ey=2)
    v = v - 0.24 * pores
    c = rampe(np.clip(v, 0, 1), ramp)
    teinte = bruit(H, W, 8, 1, 6, 1.0, ey=2)[..., None] * np.array([0.012, -0.004, -0.010], np.float32)
    c = c + teinte
    # usage : griffures fines, claires, dans tous les sens ; quelques frottements
    L = []
    for _ in range(210):
        x, y = g.random() * W, g.random() * H; a = g.normal(np.pi / 2, 0.75); l = g.gamma(2.0, 26); k = g.normal(0, 0.12)
        pts = [(x + np.cos(a + k * t) * l * t, y + np.sin(a + k * t) * l * t) for t in np.linspace(0, 1, 6)]
        L.append((pts, 0.5 + g.random() * 0.6, 0.25 + g.random() * 0.6))
    gr = traits(H, W, L) * (0.5 + 0.5 * doux(-0.4, 0.8, bruit(H, W, 9, 30, 200, 0.4)))
    frot = doux(1.05, 2.2, bruit(H, W, 10, 2, 14, 1.1, ey=1.6)) * (0.55 + 0.45 * doux(-0.5, 1.2, bruit(H, W, 11, 60, 400, 0.3, ey=8)))
    c = mel(c, srgb(frotte), np.clip(gr * 0.42 + frot * 0.20, 0, 1))
    relief = 0.62 + 0.05 * fibre * 0.6 - 0.42 * pores - 0.22 * gr + 0.05 * (veine - 0.5) * force + 0.03 * bruit(H, W, 12, 6, 40, 0.8)
    # vernis : satiné, plus mat dans les pores et sur les frottements ; des traces de mains
    main = doux(0.4, 1.8, bruit(H, W, 13, 3, 24, 0.9))
    rug = 0.36 + 0.05 * bruit(H, W, 14, 4, 60, 0.7) + 0.24 * pores + 0.22 * frot + 0.18 * gr + 0.07 * main - 0.03 * ruban
    return c, relief, rug

def iroko():
    """Le même bois, d'une autre essence : brun doré, moins rouge. Il prend la place de l'acajou dans une salle qui le demande."""
    return acajou([(0, '#1d130a'), (0.26, '#3d2917'), (0.44, '#61452a'), (0.58, '#7d5c39'), (0.76, '#9b774d'), (1, '#b99a6b')], '#b39c7c')

ROUGE = ([(0, '#33201a'), (0.3, '#4e3027'), (0.5, '#664034'), (0.7, '#7d5242'), (1, '#9c725c')], [(0, '#4c3f37'), (0.5, '#80705f'), (1, '#a89985')], ('#23100c', '#8f6f5c'))
def sol(tons=ROUGE, d=0, joint=0.0, fentes=9):
    """Ciment ciré : talochage, passages usés, fissures, éclats, cire inégale. tons : la couche du dessus, celle qui affleure, puis les fissures et les éclats."""
    N = 2048; g = np.random.default_rng(31 + d)
    grand = bruit(N, N, 31 + d, 1, 7, 1.3); moyen = bruit(N, N, 32 + d, 4, 40, 1.1); fin = bruit(N, N, 33 + d, 40, 500, 0.6); grain = bruit(N, N, 34 + d, 300, 900, 0.1)
    # gestes de la taloche : grands arcs
    L = []
    for _ in range(420):
        cx, cy = g.random(2) * N; r = 90 + g.random() * 330; a0 = g.random() * 6.28; da = 0.5 + g.random() * 1.3
        L.append(([(cx + r * np.cos(a0 + da * t), cy + r * np.sin(a0 + da * t)) for t in np.linspace(0, 1, 18)], 1.0 + g.gamma(1.6, 2.2), 0.12 + g.random() * 0.30))
    arcs = flou(traits(N, N, L, 1), 1.1)
    # la couche rouge s'est usée par endroits : le ciment gris affleure
    usure = doux(0.35, 2.9, grand * 0.95 + moyen * 0.30 + fin * 0.10)
    # fissures : marches au hasard qui se ramifient
    F = []
    def fissure(x, y, a, l, larg, prof=0):
        pts = [(x, y)]; pas = 7
        for i in range(int(l / pas)):
            a += g.normal(0, 0.24); x += np.cos(a) * pas; y += np.sin(a) * pas; pts.append((x, y))
            if prof < 2 and g.random() < 0.022: fissure(x, y, a + g.choice([-1, 1]) * (0.5 + g.random() * 0.8), l * (0.25 + g.random() * 0.35), larg * 0.65, prof + 1)
        for i in range(0, len(pts) - 1, 5): F.append((pts[i:i + 6], max(0.5, larg * (0.6 + g.random() * 0.8)), 1.0))
    for _ in range(fentes): fissure(*(g.random(2) * N), g.random() * 6.28, 500 + g.random() * 1100, 1.15)
    fi = traits(N, N, F)
    bordF = np.clip(flou(fi, 3.2) * 5, 0, 1)
    # éclats et piqûres
    s = np.zeros((N, N), np.float32); n = 5200; np.add.at(s, (g.integers(0, N, n), g.integers(0, N, n)), g.gamma(1.2, 1.0, n))
    piq = np.clip(flou(s, 1.0) * 7, 0, 1); s2 = np.zeros((N, N), np.float32); n = 150
    np.add.at(s2, (g.integers(0, N, n), g.integers(0, N, n)), 1.0)
    ecl = doux(0.42, 0.62, np.clip(flou(s2, 5.0) * 160, 0, 1.4) * (0.72 + 0.28 * bruit(N, N, 35 + d, 60, 300, 0.4)))
    v = 0.5 + 0.06 * grand + 0.075 * moyen + 0.045 * fin + 0.03 * grain + 0.24 * (arcs - arcs.mean())
    rouge = rampe(np.clip(v, 0, 1), tons[0])
    gris = rampe(np.clip(0.5 + 0.13 * moyen + 0.10 * fin + 0.05 * grain, 0, 1), tons[1])
    c = mel(rouge, gris, usure * 0.70); c = c * 0.72 + c.mean((0, 1)) * 0.28
    tache = doux(1.0, 2.1, bruit(N, N, 36 + d, 2, 16, 1.2)); c = c * (1 - 0.16 * tache[..., None])
    c = mel(c, srgb(tons[2][0]), np.clip(fi * 0.86 + bordF * 0.12, 0, 1)); c = mel(c, srgb(tons[2][1]), ecl * 0.6); c = c * (1 - 0.40 * piq[..., None])
    relief = 0.62 + 0.05 * moyen + 0.018 * fin + 0.10 * (arcs - arcs.mean()) - 0.55 * fi - 0.25 * ecl - 0.18 * piq - 0.05 * usure
    # la cire brille là où l'on ne marche pas ; l'usure et les fissures sont mates
    cire = bruit(N, N, 37 + d, 2, 60, 1.0)
    rug = 0.50 + 0.06 * cire + 0.20 * usure + 0.04 * fin + 0.30 * fi + 0.28 * ecl + 0.08 * tache + 0.12 * (arcs - arcs.mean())
    if joint:   # le ciment coulé par dalles : un trait de scie à chaque bord de l'image
        t = np.minimum(np.arange(N), N - np.arange(N)).astype(np.float32); q = np.clip(1 - np.minimum(t[None] + flou(bruit(N, N, 38 + d, 3, 30, 1.0), 2) * .3, t[:, None]) / (1.6 * joint), 0, 1); b = np.clip(1 - np.minimum(t[None], t[:, None]) / 26, 0, 1) ** 2
        c = mel(c * (1 - .10 * b[..., None]), srgb(tons[2][0]), q * .82); relief = relief - .5 * q; rug = rug + .3 * q
    return c, relief, rug

def ciment():
    """Ciment gris lissé, par dalles de 3,20 m : la même main, un autre sol."""
    return sol(([(0, '#3a3a36'), (0.3, '#585852'), (0.5, '#706f67'), (0.7, '#8a887e'), (1, '#aba99d')], [(0, '#54524a'), (0.5, '#8d8a7e'), (1, '#b5b2a4')], ('#232320', '#a19d90')), 700, 1.0, 3)

def mur():
    """Enduit peint au rouleau, plusieurs couches."""
    N = 1024; g = np.random.default_rng(51)
    peau = bruit(N, N, 51, 70, 260, 0.35); vague = bruit(N, N, 52, 2, 14, 1.2); fin = bruit(N, N, 53, 180, 500, 0.2)
    L = []
    for _ in range(5):
        x, y = g.random(2) * N; a = g.random() * 6.28; pts = [(x, y)]
        for _ in range(60): a += g.normal(0, 0.3); x += np.cos(a) * 6; y += np.sin(a) * 6; pts.append((x, y))
        L.append((pts, 0.6, 0.8))
    fi = traits(N, N, L)
    s = np.zeros((N, N), np.float32); n = 9; np.add.at(s, (g.integers(0, N, n), g.integers(0, N, n)), 1.0)
    choc = doux(0.4, 0.6, np.clip(flou(s, 3.4) * 74, 0, 1.4) * (0.7 + 0.3 * bruit(N, N, 54, 60, 300, 0.4)))
    sale = doux(0.6, 2.4, bruit(N, N, 55, 2, 30, 1.2))
    v = 0.80 + 0.004 * vague + 0.008 * peau
    c = np.stack([v, v * 0.992, v * 0.972], -1); c = c * (1 - 0.010 * sale[..., None] * np.array([0.8, 1.0, 1.2])); c = mel(c, srgb('#8f877b'), np.clip(fi * 0.4 + choc * 0.4, 0, 1))
    relief = 0.55 + 0.085 * peau + 0.018 * vague - 0.35 * fi - 0.3 * choc + 0.02 * fin
    return c, relief, 0.62 + 0.04 * vague + 0.03 * peau + 0.18 * choc

def carton():
    """Carton ondulé kraft : cannelures devinées, fibres, frottements."""
    N = 1024; g = np.random.default_rng(61); Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
    can = np.sin(2 * np.pi * X / N * 86 + 0.5 * bruit(N, N, 61, 1, 5, 1.0))          # une cannelure tous les 7 mm
    fib = np.zeros((N, N), np.float32)
    for a in np.linspace(0, np.pi, 7)[:-1]: fib = fib + bruit(N, N, int(62 + a * 10), 40, 460, 0.35, ex=1.0, ey=9, angle=a)
    fib /= fib.std(); nu = bruit(N, N, 69, 2, 30, 1.2)
    L = [([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], 0.6, 0.3 + g.random() * 0.6) for x, y, a, l in zip(g.random(900) * N, g.random(900) * N, g.random(900) * 6.28, g.gamma(2, 5, 900))]
    brins = traits(N, N, L)
    v = 0.52 + 0.060 * fib + 0.018 * nu + 0.030 * can
    P = []   # plis et éraflures : droits, courts, dans le sens où l'on pousse les cartons
    for _ in range(70): x, y = g.random(2) * N; a = g.normal(0, 0.18) + (g.random() < 0.3) * 1.57; l = g.gamma(2.2, 34); P.append(([(x, y), (x + np.cos(a) * l * .5, y + np.sin(a) * l * .5 + g.normal(0, 2)), (x + np.cos(a) * l, y + np.sin(a) * l)], 0.7 + g.random() * 1.5, 0.3 + g.random() * 0.7))
    plis = traits(N, N, P)
    c = rampe(np.clip(v, 0, 1), [(0, '#6e4a2c'), (0.4, '#a1754b'), (0.6, '#b98c5f'), (1, '#dcb98f')])
    c = mel(c, srgb('#e0c39c'), brins * 0.35); frot = doux(1.3, 2.4, bruit(N, N, 70, 6, 60, 0.8, ex=1.0, ey=3.0)); c = mel(c, srgb('#d9bb93'), np.clip(frot * 0.35 + plis * 0.55, 0, 1))
    return c, 0.5 + 0.13 * can + 0.055 * fib + 0.012 * bruit(N, N, 71, 3, 20, 1.0) - 0.20 * plis, 0.82 + 0.03 * fib + 0.05 * frot

def toile():
    """Toile de reliure enduite : armure croisée, fils inégaux. Grise : la teinte vient du volume."""
    N = 512; Y, X = np.mgrid[0:N, 0:N].astype(np.float32); n = 86
    X2 = X + 1.1 * bruit(N, N, 81, 2, 22, 0.8, ey=2.5); Y2 = Y + 1.1 * bruit(N, N, 82, 2, 22, 0.8, ex=2.5)
    a, b = X2 / N * n, Y2 / N * n
    fx, fy = np.abs(np.sin(np.pi * a)), np.abs(np.sin(np.pi * b)); dessus = np.sin(np.pi * a) * np.sin(np.pi * b) > 0
    dessus = (np.floor(a) + np.floor(b)) % 2 < 0.5
    ht = np.where(dessus, fx ** 0.7 * (0.62 + 0.38 * fy), fy ** 0.7 * (0.62 + 0.38 * fx))
    gros = 0.10 * bruit(N, N, 83, 6, 120, 0.4, ey=10) + 0.10 * bruit(N, N, 84, 6, 120, 0.4, ex=10)
    use = doux(0.9, 2.2, bruit(N, N, 85, 2, 16, 1.0))
    v = 0.42 + 0.17 * ht + 0.06 * gros + 0.012 * bruit(N, N, 86, 8, 40, 0.8)   # rien de grand ici : l'image se répète tous les treize centimètres
    c = np.repeat(v[..., None], 3, -1).astype(np.float32)
    return c, np.clip(0.25 + 0.6 * ht + 0.4 * gros, 0, 1), 0.66 + 0.10 * (1 - ht)

def cuir():
    """Basane : grain fin, patine, griffures. Grise : la teinte vient du volume."""
    N = 512; g = np.random.default_rng(91)
    dy, dx = 3.5 * bruit(N, N, 91, 4, 40, 0.8), 3.5 * bruit(N, N, 92, 4, 40, 0.8)
    a, b, _ = voronoi(N, N, 84, 84, 93, 0.95, dy, dx); cel = doux(0.02, 0.34, b - a)
    pat = bruit(N, N, 94, 1, 10, 1.3); tach = bruit(N, N, 95, 6, 90, 0.9)
    L = [([(x, y), (x + np.cos(q) * l, y + np.sin(q) * l)], 0.7, 0.4 + g.random() * 0.5) for x, y, q, l in zip(g.random(60) * N, g.random(60) * N, g.normal(0, 0.5, 60), g.gamma(2, 14, 60))]
    gr = traits(N, N, L)
    v = 0.48 + 0.045 * pat + 0.032 * tach + 0.045 * (cel - 0.7) + 0.09 * gr
    c = np.repeat(v[..., None], 3, -1).astype(np.float32)
    return c, np.clip(0.45 + 0.28 * cel - 0.22 * gr + 0.03 * tach, 0, 1), 0.50 + 0.12 * (1 - cel) + 0.05 * pat + 0.15 * gr

def marbre():
    """Papier « caillouté » des plats : gouttes de couleur serrées, veines sombres entre elles."""
    N = 1024; g = np.random.default_rng(101)
    dy, dx = 7 * bruit(N, N, 101, 3, 30, 1.0) + 2.4 * bruit(N, N, 102, 30, 120, 0.6), 7 * bruit(N, N, 103, 3, 30, 1.0) + 2.4 * bruit(N, N, 104, 30, 120, 0.6)
    a, b, n = voronoi(N, N, 34, 34, 105, 1.0, dy, dx); a2, b2, n2 = voronoi(N, N, 74, 74, 106, 1.0, dy, dx)
    pal = np.stack([srgb(x) for x in ('#c9c4b7', '#b3aea2', '#8f8d86', '#6a6963', '#d8d2c2', '#a59277', '#7b7f78', '#44443f')]); poids = [0.22, 0.2, 0.16, 0.1, 0.12, 0.08, 0.07, 0.05]
    c = pal[g.choice(8, 34 * 34, p=poids)][n]; bord = doux(0.03, 0.13, b - a)
    petites = g.random(74 * 74)[n2] < 0.24; c2 = pal[g.choice(8, 74 * 74, p=[0.1, 0.1, 0.1, 0.2, 0.2, 0.1, 0.05, 0.15])][n2]; m2 = petites * doux(0.10, 0.22, b2 - a2)
    c = mel(np.broadcast_to(srgb('#2f2e2c'), c.shape), c, bord); c = mel(c, c2, m2 * 0.9)
    c = c * (1 + 0.05 * bruit(N, N, 107, 4, 200, 0.5)[..., None]); use = doux(0.9, 2.3, bruit(N, N, 108, 2, 20, 1.1)); c = mel(c, srgb('#c4b9a4'), use * 0.35)
    return c, 0.5 + 0.05 * bruit(N, N, 109, 60, 400, 0.4) + 0.05 * bord, 0.52 + 0.10 * use + 0.04 * bruit(N, N, 110, 3, 40, 0.9)

def tranche():
    """Bord des journaux empilés : un cahier par millimètre, presque droit. Chacun avance ou recule à sa façon, sinon les lignes courent d'un bout à l'autre et l'on croit voir du bois. U suit les feuilles."""
    H, W = 1024, 1024; g = np.random.default_rng(121); Y, X = np.mgrid[0:H, 0:W]
    y = Y + 1.7 * bruit(H, W, 121, 1, 5, 1.2, ex=1.0, ey=0.8) + 0.5 * bruit(H, W, 122, 4, 40, 0.8, ey=0.5)
    # épaisseurs tirées au sort, refermées sur elles-mêmes
    e = g.gamma(3.2, 1.75, 400); e = e[np.cumsum(e) < H]; e = e * H / e.sum(); b = np.concatenate([[0], np.cumsum(e)]); n = len(e)
    i = np.clip(np.searchsorted(b, y % H, 'right') - 1, 0, n - 1); t = ((y % H) - b[i]) / e[i]
    def fil(k0, k1, beta):   # un bruit par cahier, le long de son bord
        k = np.fft.rfftfreq(W) * W; f = np.fft.rfft(g.standard_normal((n, W)), axis=1) * np.where(k > 0, np.maximum(k, 1e-6) ** -beta, 0) * np.exp(-(k / k1) ** 4) * (1 - np.exp(-(k / k0) ** 4)); q = np.fft.irfft(f, W, axis=1); return (q / q.std(1, keepdims=True))[i, X]
    clair = g.normal(0, 1, n)[i]; recul = g.random(n)[i]; jeu = (g.random(n) < 0.10)[i]; avance = fil(1.5, 22, 0.6); bord = fil(40, 420, 0.3)
    arr = np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1))                             # le pli de chaque cahier est rond
    loc = bruit(H, W, 123, 2, 60, 0.7, ex=1.0, ey=0.4)
    fente = ((1 - doux(0.0, 0.20, t)) * (0.42 + 0.58 * jeu) + (1 - doux(0, 0.14, 1 - t)) * 0.38) * np.clip(0.75 - 0.30 * avance, 0.25, 1.3)   # l'ombre se creuse là où le cahier rentre
    v = 0.665 + 0.045 * clair + 0.045 * avance + 0.022 * bord + 0.025 * loc + 0.09 * (arr - 0.7) - 0.46 * fente - 0.05 * recul
    c = rampe(np.clip(v, 0, 1), [(0, '#1f1b17'), (0.22, '#514940'), (0.42, '#8a806f'), (0.60, '#b5ab97'), (0.78, '#d3cab7'), (1, '#ece6d8')])
    dech = doux(1.7, 2.7, bruit(H, W, 125, 10, 90, 0.5, ex=1.0, ey=1.8)); c = mel(c, srgb('#ded5c2'), dech * 0.35) * np.array([0.94, 0.905, 0.845], np.float32)
    return c, np.clip(0.26 + 0.50 * arr * (1 - 0.4 * recul) + 0.09 * avance - 0.35 * fente + 0.02 * bord, 0, 1), 0.88 + 0.03 * loc

FEUILLES = (2.0, 6.0, (3, 4, 6, 8))   # en centimètres : ce que prennent les bandes, sur la hauteur de l'image ; et combien de feuilles montre chacune (comme FEUILLES dans kit/journaux.py)
def feuillets():
    """Le bord des feuilles d'un journal, de près : des cahiers de deux ou trois millimètres, chacun fait de feuilles qui s'ouvrent et se referment. U suit les feuilles.
    Une salle où les journaux sont faits un par un (kit/journaux.py) le met à la place du papier marbré : « marbre » dans matieres.json, avec "image": "feuillets".
    Le tiers du haut (FEUILLES) est à part : le bout d'un journal plié, du dehors vers le creux du pli, en quatre bandes de plus en plus fournies. De loin, c'est là que l'on voit que c'est du papier."""
    H, W = 512, 1024; g = np.random.default_rng(151); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); e = np.maximum(g.gamma(3.0, 7.5, 80), 9); e = e[np.cumsum(e) < H]; e = e * H / e.sum(); n = len(e); b = np.concatenate([[0], np.cumsum(e)])[:-1]
    def lignes(m, k0, k1, beta):
        k = np.fft.rfftfreq(W) * W; f = np.fft.rfft(g.standard_normal((m, W)), axis=1) * np.where(k > 0, np.maximum(k, 1e-6) ** -beta, 0) * np.exp(-(k / k1) ** 4) * (1 - np.exp(-(k / k0) ** 4)); q = np.fft.irfft(f, W, axis=1); return (q / q.std(1, keepdims=True)).astype(np.float32)
    B = b[:, None] + lignes(n, .7, 8, 1.2) * np.minimum(e, 26)[:, None] * .13; x = np.broadcast_to(np.arange(W), (H, W)); rang = np.zeros((H, W), int); t = np.zeros((H, W), np.float32); ep = np.ones((H, W), np.float32)
    for i in range(n):
        bas, haut = B[i], B[(i + 1) % n] + (H if i == n - 1 else 0)
        for d in (-H, 0, H): m = (Y + d >= bas) & (Y + d < haut); rang[m] = i; t[m] = ((Y + d - bas) / np.maximum(haut - bas, 1))[m]; ep[m] = np.broadcast_to(haut - bas, (H, W))[m]
    lu = lambda q: q[rang, x]; tire = lambda f: f(g)[rang]; clair = tire(lambda g: g.normal(0, 1, n)); avance = lu(lignes(n, 1, 14, .9)); fil = np.zeros((H, W), np.float32); m = np.maximum(3, np.round(e / 3.9)).astype(int)
    for j in range(16):   # les feuilles d'un cahier : des traits fins et inégaux, jamais au même endroit
        o = (j + 1) / (m + 1) + g.normal(0, .02, n); ou = o[:, None] + lignes(n, 1, 24, .9) * .016; la = np.clip(lignes(n, 2, 40, .6) * .45 + .45, .05, 1.5); a = np.abs(t - lu(ou)) * ep; fil = np.maximum(fil, (1 - doux(0, 1, a / (.7 + .9 * lu(la)))) * np.clip(lu(la), .12, 1) * (j < m)[rang])
    beant = lu(np.clip(1.0 + .9 * lignes(n, 1, 16, .8) + g.gamma(1.0, 1.0, n)[:, None], .3, 5)); d0 = t * ep; noir = np.clip((1 - doux(.2, 1.2, d0 / beant)) * np.clip(beant / 2.2, .3, 1) + (1 - doux(0, 1, d0 / 5)) * .22 + (1 - doux(0, 1, (1 - t) * ep / 4)) * .16, 0, 1)
    dent = bruit(H, W, 152, 60, 500, .2, ex=1.0, ey=3.0)   # la machine a coupé en dents de scie
    v, creux = .80 + .045 * clair + .03 * avance - .20 * fil + .018 * dent, .62 + .06 * avance + .05 * clair - .30 * fil - .50 * noir; haut, k = H * FEUILLES[0] / FEUILLES[1], len(FEUILLES[2]); bande = haut / k
    for b, m in enumerate(FEUILLES[2]):   # une couture sombre au dehors, m feuilles qui bâillent plus ou moins, et le noir du pli au fond
        y0, y1 = round(b * bande), round((b + 1) * bande); t = (Y[y0:y1] - b * bande) / bande; ou = (np.arange(1, m) + g.normal(0, .16, m - 1)) / m; ouvre = lignes(m - 1, 1, 22, .8); V, O, D = np.full(t.shape, .84), np.full(t.shape, .66), np.zeros(t.shape)
        rang_ = np.searchsorted(ou, t[:, 0]); V += g.normal(0, .05, m)[rang_][:, None]; O += .07 * np.sin(np.pi * np.clip((t - np.r_[0, ou][rang_][:, None]) * m, 0, 1))
        for o_, w in zip(ou, ouvre): d = np.abs(t - o_ - .012 * w[None]) * bande; l_ = np.clip(1.0 + .75 * w, .30, 2.6)[None]; D = np.maximum(D, (1 - doux(.35, 1.0, d / l_)) * np.clip(.42 + .30 * w, .12, .92)[None])
        D = np.maximum(D, (1 - doux(0, 2.6, t * bande)) * .55); D = np.maximum(D, doux(.86, 1.0, t) * .85); v[y0:y1], creux[y0:y1], noir[y0:y1] = V, O - .42 * D, D
    c = rampe(np.clip(v, 0, 1), [(0, '#1d1815'), (.25, '#5a5146'), (.5, '#9a917f'), (.7, '#c4bca9'), (.85, '#dcd6c6'), (1, '#f0ece1')]); return c * (1 - noir * .74)[..., None], np.clip(creux, 0, 1), .90 + .02 * clair

def papier():
    """Papier journal jauni, sans rien d'écrit."""
    N = 512; f = bruit(N, N, 141, 30, 250, 0.5); v = 0.80 + 0.016 * f + 0.004 * bruit(N, N, 142, 2, 14, 1.1)
    c = np.stack([v * 1.02, v * 0.985, v * 0.90], -1)
    return c, 0.5 + 0.07 * f + 0.010 * bruit(N, N, 143, 3, 14, 1.0), 0.86 + 0.02 * f

def imprime():
    """L'intérieur d'un journal, vu de loin. Des hachures, comme partout où la collection n'a rien ; imprime.mjs en a tracé l'encre (imprime-encre.png) avec le code des pages de la table."""
    N = 1024; e = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'imprime-encre.png')).convert('L'), np.float32) / 255
    p, r, ru = papier(); p = np.tile(p, (2, 2, 1)); r = np.tile(r, (2, 2)); ru = np.tile(ru, (2, 2))
    jaune = bruit(N, N, 162, 1, 8, 1.2); p = p * (1 - 0.05 * np.clip(jaune, 0, 3)[..., None] * np.array([0.6, 1.0, 1.7]))
    return mel(p, srgb('#2b2824'), (1 - e) * 0.92), r, ru

def journaux():
    """Ce que montre un journal plié : neuf demi-pages en hachures, avec la place des gros titres, des photographies et des aplats de couleur ; un rang par époque. L'encre vient de imprime.mjs (journaux-encre.png)."""
    H, W = 1536, 1536; e = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'journaux-encre.png')).convert('RGB'), np.float32) / 255
    p, _, _ = papier(); p = np.tile(p, (3, 3, 1)); ru = np.ones((H, W), np.float32) * .86; use = .80 + .20 * doux(-1.6, .8, bruit(H, W, 171, 50, 500, .3)) - .05 * bruit(H, W, 172, 2, 20, 1.0)   # l'encre d'un quotidien ne couvre jamais tout à fait
    # il a servi : on l'a plié une fois de plus, dans l'autre sens, et l'encre est partie sur cette arête ; ailleurs, des plis de hasard, et un papier qui n'est plus plat
    g = np.random.default_rng(173); Y, X = np.mgrid[0:H, 0:W].astype(np.float32) * 90 / W; tremble = bruit(H, W, 174, 3, 40, 1.0) * .035; r = .5 + .055 * bruit(H, W, 175, 5, 22, 1.2) + .03 * bruit(H, W, 176, 20, 90, .8); frotte = np.zeros((H, W), np.float32)
    for i in range(9):
        x0, y0 = 30 * (i % 3), 30 * (i // 3); d = X - (x0 + 15 + g.normal(0, .25)) - tremble; ici = (Y >= y0) & (Y < y0 + 30); force = (1.0, .5, .8, .35, 1.0, .65, .45, .9, .6)[i]; r += ici * force * .24 * np.exp(-np.abs(d) / .55) * (1 if i % 2 else -1); frotte = np.maximum(frotte, ici * force * np.exp(-(d / .085) ** 2) * (.45 + .55 * doux(-.8, .9, bruit(H, W, 180 + i, 20, 200, .5))))
        for _ in range(5):   # un coin que l'on a corné, un pli pris dans une pile
            cx, cy, a, long = x0 + g.uniform(3, 27), y0 + g.uniform(3, 27), g.uniform(0, np.pi), g.uniform(3, 9); u, v = (X - cx) * np.cos(a) + (Y - cy) * np.sin(a), -(X - cx) * np.sin(a) + (Y - cy) * np.cos(a) - tremble * 2; k = np.exp(-(u / long) ** 4); s = g.choice([-1, 1]) * g.uniform(.05, .13); r += s * k * np.exp(-np.abs(v) / .5); frotte = np.maximum(frotte, k * abs(s) * 3.0 * np.exp(-(v / .06) ** 2))
    couvre = (1 - e) * .90 * np.clip(use, 0, 1)[..., None] * (1 - .62 * np.clip(frotte, 0, 1))[..., None]; return p * (1 - couvre) + srgb('#1d1a18') * couvre * .35 - .035 * np.clip(frotte, 0, 1)[..., None], np.clip(r, 0, 1), ru

FAIRE = dict(acajou=acajou, sol=sol, ciment=ciment, mur=mur, carton=carton, toile=toile, cuir=cuir, marbre=marbre, tranche=tranche, papier=papier, imprime=imprime, journaux=journaux, feuillets=feuillets, iroko=iroko)
# côté de sortie : couleur, relief, et qualité de chacun (0 : pas de fichier de relief)
SORTIE = {'acajou': ((1024, 2048), (512, 1024), 82, 80), 'sol': ((1536, 1536), (1024, 1024), 76, 74), 'ciment': ((1536, 1536), (1024, 1024), 76, 74), 'mur': ((512, 512), (512, 512), 80, 76), 'carton': ((768, 768), (512, 512), 80, 78), 'toile': ((512, 512), (384, 384), 80, 80),
          'cuir': ((512, 512), (384, 384), 80, 80), 'marbre': ((768, 768), (256, 256), 78, 76), 'tranche': ((1024, 1024), (512, 512), 78, 80), 'papier': ((256, 256), (256, 256), 80, 78), 'imprime': ((1024, 1024), (0, 0), 78, 0), 'journaux': ((1536, 1536), (768, 768), 68, 72), 'feuillets': ((1024, 512), (512, 256), 78, 80), 'iroko': ((1024, 2048), (512, 1024), 82, 80)}

if __name__ == '__main__':
    from chemins import IMG, LOCAL, DATA
    sortie = os.path.join(LOCAL, 'mat'); os.makedirs(sortie, exist_ok=True); total = 0
    os.makedirs(IMG, exist_ok=True); regles = os.path.join(DATA, 'matieres.json'); utiles = {r['image'] for r in json.load(open(regles, encoding='utf-8')).values() if r['image']} if os.path.exists(regles) else FAIRE   # une salle n'a que les images dont elle se sert
    for nom in sys.argv[1:] or [n for n in FAIRE if n in utiles]:
        c, r, q = FAIRE[nom](); tc, tr, qc, qr = SORTIE[nom]; g = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
        ic = g(c); ic.save(f'{sortie}/{nom}.png'); g(r).save(f'{sortie}/{nom}-h.png'); g(q).save(f'{sortie}/{nom}-q.png'); ic.resize(tc, Image.LANCZOS).save(f'{IMG}/{nom}.webp', quality=qc, method=6); o = os.path.getsize(f'{IMG}/{nom}.webp'); o2 = 0
        if qr:   # relief et rugosité côte à côte, en gris
            im = Image.new('L', (tr[0] * 2, tr[1])); im.paste(g(r).resize(tr, Image.LANCZOS), (0, 0)); im.paste(g(q).resize(tr, Image.LANCZOS), (tr[0], 0)); im.save(f'{IMG}/{nom}-r.webp', quality=qr, method=6); o2 = os.path.getsize(f'{IMG}/{nom}-r.webp')
        total += o + o2; print(f"{nom:9s} couleur {o//1024:4d} Ko  relief {o2//1024:4d} Ko  moyenne {c.mean((0,1)).round(3)}", flush=True)
    print('total', total // 1024, 'Ko')
