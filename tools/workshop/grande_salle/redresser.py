"""Redresser la photo d'un disque dans sa pochette : on retrouve le cercle du disque, puis on taille un carré autour de lui.
La pochette fait un peu plus de douze centimètres, le disque en fait exactement douze : c'est lui qui donne l'échelle, et la photo prise de biais redevient droite.
Ce que la photo coupe, ou qui n'est plus la pochette mais la table, prend la couleur de la pochette. Rien d'autre n'est retouché."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
COTE = 12.7   # la pochette, en centimètres

def ellipse(p, r, mini, essais=400, ecart=2.2):
    """L'ellipse qui passe par le plus de ces points. Un reflet, un pli de la pochette en éloignent toujours quelques-uns."""
    m, s = p.mean(0), p.std(); q = (p - m) / s; meilleur = None
    def par(q):   # conique ax² + bxy + cy² + dx + ey = 1
        x, y = q.T; c = np.linalg.lstsq(np.stack([x * x, x * y, y * y, x, y], 1), np.ones(len(q)), rcond=None)[0]; return c if 4 * c[0] * c[2] - c[1] ** 2 > 1e-6 else None
    def loin(c):   # la distance de chaque point, le long de son rayon
        C, A = centre(c); d = q - C; k = np.sqrt(np.maximum(np.einsum('ij,jk,ik->i', d, A, d), 1e-9)); return np.abs(1 - 1 / k) * np.linalg.norm(d, axis=1) * s
    def centre(c):
        M = np.array([[c[0], c[1] / 2], [c[1] / 2, c[2]]]); C = -np.linalg.solve(2 * M, c[3:]); return C, M / (1 + C @ M @ C)
    for _ in range(essais):
        c = par(q[r.permutation(len(q))[:6]])
        if c is None: continue
        w = np.linalg.eigvalsh(centre(c)[1])
        if w[0] <= 0 or w[0] / w[1] < .93 or s / np.sqrt(w[1]) < mini: continue   # les photos sont prises de près, presque d'aplomb : un disque y est grand, et presque rond
        n = int((loin(c) < ecart).sum())
        if meilleur is None or n > meilleur[0]: meilleur = (n, c)
    for _ in range(4): c = par(q[loin(meilleur[1]) < ecart]); meilleur = (int((loin(c) < ecart).sum()), c)
    C, A = centre(meilleur[1]); w, V = np.linalg.eigh(A); return C * s + m, (V * (s / np.sqrt(w))) @ V.T, meilleur[0] / len(p)   # le centre ; la matrice qui mène du cercle de rayon 1 à l'ellipse ; la part des points qui s'y tiennent

def trouver(im):
    """Où est le disque : son centre, la matrice du cercle à l'ellipse, et la couleur de la pochette."""
    a = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(1.6)), float); s = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1); h, l = s.shape
    v = np.sort(s.ravel()); k = np.linspace(v[int(.02 * len(v))], v[int(.98 * len(v))], 60); seuil = max(k, key=lambda t: (s > t).mean() * (s <= t).mean() * (s[s > t].mean() - s[s <= t].mean()) ** 2 if 0 < (s > t).mean() < 1 else 0)   # ce qui sépare le mieux le blanc de la couleur
    b = Image.fromarray(((s <= seuil) * 255).astype(np.uint8)).resize((l // 4, h // 4), Image.BOX).point(lambda v: 255 * (v > 127)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)); pale = np.asarray(Image.fromarray(((s <= seuil) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    for ronger in (1, 3, 5, 9, 13):   # ce qui est pâle, d'un seul tenant, autour du milieu de la photo : le disque. S'il touche la table par un bord de la pochette, on ronge jusqu'à les séparer
        q = b.filter(ImageFilter.MinFilter(ronger)) if ronger > 1 else b.copy(); taches = []
        for v in np.linspace(.3, .7, 7):
            for t in np.linspace(.25, .7, 7):
                c = int(t * q.width), int(v * q.height)
                if q.getpixel(c) == 255: ImageDraw.floodfill(q, c, 90 + len(taches)); taches.append(np.nonzero(np.asarray(q) == 90 + len(taches)))
        y, x = max(taches, key=lambda t: len(t[0])); large, long = np.ptp(x) + ronger, np.ptp(y) + ronger
        if .85 < large / long < 1.18 and large < q.width * 1.02: break
    cx, cy, P = (x.min() + x.max() + 1) * 2, (y.min() + y.max() + 1) * 2, []
    for w in np.linspace(0, 2 * np.pi, 361)[:-1]:   # le bord, vu du milieu : partout où la couleur commence et dure. Les filets imprimés en font autant, mais ils ne tiennent pas sur un cercle
        d = np.arange(130, int(np.hypot(h, l))); x, y = np.round(cx + d * np.cos(w)).astype(int), np.round(cy + d * np.sin(w)).astype(int); ok = (x >= 2) & (x < l - 2) & (y >= 2) & (y < h - 2); g = ~pale[y[ok], x[ok]]; g = np.convolve(g, np.ones(9), 'valid') > 7.5; j = np.nonzero(g & ~np.concatenate([[False], g[:-1]]))[0]; P += list(zip(x[ok][j], y[ok][j]))
    C, M, part = ellipse(np.array(P, float), np.random.default_rng(3), .36 * min(h, l)); y, x = np.mgrid[:h, :l]; d = np.linalg.norm(np.linalg.solve(M, np.stack([x.ravel() - C[0], y.ravel() - C[1]])), axis=0).reshape(h, l)
    z = (d > 1.03) & (d < 1.16) & (s > seuil); return C, M, np.median(np.asarray(im.convert('RGB'), float)[z], 0), part, seuil

def case(im, L=256, H=362):
    """La case de la planche : la pochette redressée, le blanc du disque ramené au blanc du papier ; dessous, sa matière, pour le rabat et le dos (kit/disques.py)."""
    C, M, teinte, part, seuil = trouver(im); s = COTE / 2 / 6.0; y, x = np.mgrid[:L, :L]; p = np.stack([(x.ravel() + .5) / L * 2 - 1, (y.ravel() + .5) / L * 2 - 1]) * s   # le disque a six centimètres de rayon
    w = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(float(np.linalg.svd(M)[1].mean() * 2 * s / L * .32))), float); q = C[:, None] + M @ p; h, l = w.shape[:2]; d = np.hypot(*p)
    i, j = np.floor(q[1] - .5).astype(int), np.floor(q[0] - .5).astype(int); f, g = (q[1] - .5 - i)[:, None], (q[0] - .5 - j)[:, None]; dans = (i >= 1) & (i < h - 2) & (j >= 1) & (j < l - 2); i, j = i.clip(0, h - 2), j.clip(0, l - 2); v = (w[i, j] * (1 - f) + w[i + 1, j] * f) * (1 - g) + (w[i, j + 1] * (1 - f) + w[i + 1, j + 1] * f) * g
    sat = (v.max(1) - v.min(1)) / np.maximum(v.max(1), 1); hors = (d > 1.012) & ~(dans & (sat > seuil * .8)); m = Image.fromarray((hors.reshape(L, L) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2)); m = np.asarray(m, float).reshape(-1, 1) / 255 * (d > 1.0)[:, None]
    blanc = np.percentile(v[(d < .93) & (d > .36)], 72, axis=0); k = np.array([238, 236, 231]) / blanc; v = v * k; teinte = np.minimum(teinte * k, 246); r = np.random.default_rng(int(teinte.sum()))
    def matiere(h):   # le non-tissé : des points soudés, serrés, et une couture au bord
        Y, X = np.mgrid[:h, :L]; pois = .5 + .5 * np.cos(X * 2 * np.pi / 3.1 + (Y // 3 % 2) * np.pi) * np.cos(Y * 2 * np.pi / 6); return teinte * (.93 + .10 * pois + r.normal(0, .012, (h, L)))[..., None]
    v = v * (1 - m) + matiere(L).reshape(-1, 3) * m; bas = matiere(H - L); X = np.arange(L); trait = .5 + .5 * np.sign(np.sin(X * 2 * np.pi / 5.2)); n = 4 + (H - L - 8) * .32   # le bord du rabat : des soudures en pointillé
    for y, a in ((n - 4, .22), (n - 3, .3), (n - 2, .22), (8, .12), (9, .12)): bas[int(y)] *= 1 + a * trait[:, None] - .06
    P = np.concatenate([v.reshape(L, L, 3), bas]); return Image.fromarray(np.clip(P, 0, 250).astype(np.uint8)), teinte

def rabat(im):
    """De quel côté la pochette dépasse le disque : là est son rabat. d, h, g ou b (kit/disques.py)."""
    C, M, teinte, part, seuil = trouver(im); a = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(1.6)), float); s = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1); h, l = s.shape; R = np.linalg.svd(M)[1].mean(); T = {}
    for nom, (dx, dy) in {'d': (1, 0), 'h': (0, -1), 'g': (-1, 0), 'b': (0, 1)}.items():
        n = 0
        for e in (-.5, -.3, .3, .5):   # à côté du milieu, où le film a une encoche
            t = np.arange(R * 1.0, R * 1.5); x, y = np.round(C[0] + dx * t + (e * R if dy else 0)).astype(int), np.round(C[1] + dy * t + (e * R if dx else 0)).astype(int); ok = (x >= 0) & (x < l) & (y >= 0) & (y < h); n += (s[y[ok], x[ok]] > seuil).sum()
        T[nom] = n / 4 / R * 6
    return max(T, key=T.get), {k: round(float(v), 1) for k, v in T.items()}

if __name__ == '__main__':
    import os, json, sys; sys.path.insert(0, '.')
    from chemins import MONTAGE
    D = os.path.join(MONTAGE, 'pochettes'); T = []; n = 0
    for f in sorted(os.listdir(D)): im = Image.open(os.path.join(D, f)).convert('RGB'); c, t = case(im); T.append(c); print(f, *rabat(im), t.round())
    S = Image.new('RGB', (11 * 260, 4 * 366), (30, 30, 30)); [S.paste(t, ((k % 11) * 260, k // 11 * 366)) for k, t in enumerate(T)]; S.save(sys.argv[1])
