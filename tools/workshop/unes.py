"""Les vraies couvertures : on redresse la photographie de chaque une, on égalise sa lumière, on estompe le texte du cachet.

local/unes/              les images telles que le service IIIF de la collection les donne (1 100 px)
img/unes.webp            les vingt et une en petit, dans l'ordre de mesures/unes.json, pour la salle et pour la liste
local/recettes.json      les coins, la lumière et le cachet de chacune, avec ce que l'on rogne des coupures. make_sources.py --recipes les range
                         dans sources.json : quand on prend un numéro, le navigateur refait ce calcul sur l'image de la collection (asset/js/net.js)
local/net/               les couvertures redressées, pour les relire

Rien n'est retouché dans ce qui est imprimé. Le cachet dit où le numéro est conservé : la page ne nomme pas ce lieu, son texte est donc flouté.
usage : python unes.py [planche.png]"""
import io, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from chemins import IMG, LOCAL, MESURES, lire
Image.MAX_IMAGE_PIXELS = None
L, H = 1100, 1556
E = L / 800   # les rayons du cachet ont été mesurés sur une image de 800 px
# coins relevés à l'œil sur l'image de 1 100 px : haut gauche, haut droite, bas droite, bas gauche
COINS = {
    'iwac-issue-0001320': [(6, 9), (1090, 10), (1095, 1541), (25, 1542)], 'iwac-issue-0001319': [(8, 27), (1086, 6), (1077, 1488), (10, 1504)],
    'iwac-issue-0001318': [(3, 12), (1096, 4), (1087, 1526), (7, 1524)], 'iwac-issue-0001317': [(4, 5), (1096, 7), (1093, 1510), (26, 1509)],
    'iwac-issue-0001316': [(5, 17), (1088, 16), (1095, 1525), (27, 1528)], 'iwac-issue-0001315': [(5, 5), (1090, 5), (1094, 1501), (26, 1504)],
    'iwac-issue-0001494': [(4, 6), (803, 6), (802, 1112), (15, 1117)], 'iwac-issue-0001314': [(5, 6), (1089, 10), (1086, 1510), (10, 1512)],
    'iwac-issue-0001313': [(4, 12), (1086, 5), (1095, 1534), (14, 1545)], 'iwac-issue-0001493': [(4, 7), (1096, 10), (1095, 1545), (7, 1549)],
    'iwac-issue-0001492': [(4, 6), (1095, 6), (1093, 1513), (6, 1520)], 'iwac-issue-0001312': [(5, 11), (1088, 17), (1095, 1522), (14, 1537)],
    'iwac-issue-0001491': [(6, 13), (1095, 9), (1095, 1529), (5, 1519)], 'iwac-issue-0001490': [(5, 9), (1095, 10), (1092, 1520), (9, 1520)],
    'iwac-issue-0001489': [(5, 17), (1087, 5), (1094, 1481), (13, 1481)],
    'iwac-issue-0000191': [(6, 7), (1086, 6), (1094, 1550), (4, 1567)], 'iwac-issue-0000189': [(5, 7), (982, 10), (981, 1381), (8, 1377)],
    'iwac-issue-0000192': [(3, 4), (1077, 4), (1086, 1556), (10, 1540)], 'iwac-issue-0000190': [(14, 9), (887, 6), (880, 1220), (3, 1204)],
    'iwac-issue-0000188': [(7, 3), (1096, 3), (1072, 1533), (6, 1530)], 'iwac-issue-0000193': [(21, 10), (1077, 35), (1072, 1515), (14, 1532)],
}

def redresser(im, c):
    """Le quadrilatère c devient un rectangle L x H."""
    A, b = [], []
    for (X, Y), (x, y) in zip(((0, 0), (L, 0), (L, H), (0, H)), c):
        A += [[X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]]; b += [x, y]
    return im.transform((L, H), Image.PERSPECTIVE, np.linalg.solve(np.array(A, float), np.array(b, float)), Image.BICUBIC)

def eclairer(a):
    """La photographie est plus sombre d'un bord à l'autre : on ramène le papier à un même blanc. Une surface du second degré, donc rien ne change de près."""
    lum = a.min(2); n = 33; P = []
    for i in range(0, H - n, n):
        for j in range(0, L - n, n):
            q = lum[i:i + n, j:j + n]; h = np.percentile(q, 85)
            if h > .5 and q.std() < .06: P.append((j + n / 2, i + n / 2, h))
    P = np.array(P); u, v, h = P[:, 0] / L - .5, P[:, 1] / H - .5, P[:, 2]; M = lambda u, v: np.stack([1 + 0 * u, u, v, u * u, u * v, v * v], -1)
    w = np.ones(len(h))
    for _ in range(12): k = np.linalg.lstsq(M(u, v) * w[:, None], h * w, rcond=None)[0]; e = h - M(u, v) @ k; w = np.where(e > -.015, 1, .12)   # le papier est ce qu'il y a de plus clair
    V, U = np.mgrid[0:H, 0:L]; f = M(U / L - .5, V / H - .5) @ k
    return np.clip(a * (.90 / np.clip(f, .45, 1.1))[..., None], 0, 1), k

def cachet(a):
    """Le cachet bleu : son centre, ou None. On cherche l'anneau dans l'encre bleue du haut de la page. Rayons à 800 px : texte de 38 à 53."""
    haut = int(H * .27); q = a[:haut]; r, g, b = q[..., 0], q[..., 1], q[..., 2]; encre = ((b - r) > .10) & (b > .35) & (g > r - .02) & ((b - r) < .6); e = encre.astype(np.float32); N = 256 * 2; F = np.zeros((1024, 2048), np.float32); F[:haut, :L] = e
    R = round(60 * E); y, x = np.mgrid[-R:R + 1, -R:R + 1]; d = np.hypot(x, y) / E; t = ((d > 40) & (d < 56)).astype(np.float32); t = t / t.sum() - (d < 60) / (d < 60).sum() * .35; T = np.zeros_like(F); T[:2 * R + 1, :2 * R + 1] = t
    c = np.fft.irfft2(np.fft.rfft2(F) * np.conj(np.fft.rfft2(T)), F.shape)[:haut, :L]; i = np.unravel_index(c.argmax(), c.shape); return (i[1] + R, i[0] + R, float(c.max()))

def flou(q, m, s):
    """Moyenne gaussienne des pixels retenus par m : ce qui est à côté (un titre rouge, un cadre) ne déteint pas."""
    n = int(3 * s); k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); f = lambda x: np.apply_along_axis(np.convolve, 0, np.apply_along_axis(np.convolve, 1, x, k, 'same'), k, 'same')
    p = f(m.astype(np.float32)) + 1e-6; return np.stack([f(q[..., i] * m) / p for i in range(3)], -1)

def estomper(a, c):
    """L'anneau du cachet garde sa place et sa couleur ; les lettres s'y fondent."""
    x, y = c; R = round(66 * E); y0, x0 = max(0, y - R), max(0, x - R); q = a[y0:y + R, x0:x + R].copy(); V, U = np.mgrid[y0:y0 + q.shape[0], x0:x0 + q.shape[1]]; d = np.hypot(U - x, V - y) / E
    r, g, b = q[..., 0], q[..., 1], q[..., 2]; bleu = (b - r > .035) & (b > g - .02) & (b > .55); papier = q.min(2) > .72; f = flou(q, bleu | papier, 5.5 * E)
    p = np.clip((b - r - .02) / .05, 0, 1) * (b > g - .02) * np.clip((b - .5) / .1, 0, 1); n = 1   # l'encre bleue sur le papier nu ; ni les titres, ni le cadre, ni la calligraphie
    v = np.maximum.reduce([np.roll(p, (i, j), (0, 1)) for i in (-n, 0, n) for j in (-n, 0, n)]); p = np.where(q.min(2) > .62, v, p)
    p = p * np.clip((d - 32) / 4, 0, 1) * np.clip((62 - d) / 4, 0, 1); a = a.copy(); a[y0:y + R, x0:x + R] = q + (f - q) * p[..., None]; return a
def filer(a, c, bandes):
    """Là où le cachet tombe sur un cadre fait de traits parallèles, on floute dans le sens des traits : le cadre reste, les lettres s'y perdent. bandes : (x0, y0, x1, y1, 'v' ou 'h')."""
    a = a.copy(); s = 13 * E; n = int(3 * s); k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for x0, y0, x1, y1, sens in bandes:
        q = a[y0:y1, x0:x1]; V, U = np.mgrid[y0:y1, x0:x1]; d = np.hypot(U - c[0], V - c[1]) / E; axe = 0 if sens == 'v' else 1; m = [(0, 0)] * 3; m[axe] = (n, n)
        f = np.apply_along_axis(np.convolve, axe, np.pad(q, m, 'reflect'), k, 'valid'); p = np.clip((d - 34) / 3, 0, 1) * np.clip((62 - d) / 3, 0, 1) * np.clip(np.minimum(U - x0, x1 - 1 - U) / 2, 0, 1) * np.clip(np.minimum(V - y0, y1 - 1 - V) / 2, 0, 1)
        a[y0:y1, x0:x1] = q + (f - q) * p[..., None]
    return a
CACHETS = {'iwac-issue-0001312': (138, 164)}   # celui-ci tombe sur le cadre et sur le titre : relevé à l'œil
CADRES = {'iwac-issue-0001312': [(84, 94, 236, 118, 'h'), (58, 108, 107, 246, 'v')]}

if __name__ == '__main__':
    N = lire(MESURES, 'unes.json'); vues, recettes = [], {}; os.makedirs(f'{LOCAL}/net', exist_ok=True); IDS = {f: s['m'] for f, s in lire(IMG, '..', 'sources.json')['covers'].items()}
    for s in N:
        im = Image.open(f"{LOCAL}/unes/{s['f']}.jpg").convert('RGB'); a = np.asarray(redresser(im, COINS[s['f']]), np.float32) / 255; c = None; av = a; q = recettes[s['f']] = {'m': IDS.get(s['f']), 'w': im.width, 'c': [list(x) for x in COINS[s['f']]]}
        if s['j'] == 'Le Rendez-Vous': a, k = eclairer(a); av = a; c = CACHETS.get(s['f']) or cachet(a)[:2]; q |= {'k': [round(float(x), 5) for x in k], 't': [int(x) for x in c]} | ({'b': [list(b) for b in CADRES[s['f']]]} if s['f'] in CADRES else {}); a = filer(estomper(a, (int(c[0]), int(c[1]))), c, CADRES.get(s['f'], []))
        im = Image.fromarray((a * 255 + .5).astype(np.uint8)); p = f"{LOCAL}/net/{s['f']}.webp"; im.save(p, 'WEBP', quality=66, method=6); vues.append((s, im, c, av)); print(s['j'], s['n'], os.path.getsize(p) // 1024, 'Ko')
    # la planche : huit par rang, dans l'ordre de mesures/unes.json
    l, h = 256, 362; P = Image.new('RGB', (8 * l, 3 * h), (214, 208, 194))
    for i, (s, im, c, av) in enumerate(vues): P.paste(im.resize((l, h), Image.LANCZOS), ((i % 8) * l, (i // 8) * h))
    P.save(f'{IMG}/unes.webp', 'WEBP', quality=72, method=6); print('planche', P.size, os.path.getsize(f'{IMG}/unes.webp') // 1024, 'Ko')
    from coupures import LARGEUR
    from togo_presse import ROGNE
    rogne = {f'iwac-article-{int(c.split("-")[0]):07d}-{c.split("-")[1]}': list(r) for c, r in ROGNE.items()} | {f'iwac-article-{n}-{k}': r for (n, k), (_, *r) in LARGEUR.items() if any(r)}
    json.dump({'crops': rogne, 'covers': recettes}, open(f'{LOCAL}/recettes.json', 'w', encoding='utf-8', newline='\n'), indent=1)
    if len(sys.argv) > 1:   # contrôle : chaque cachet, avant et après, agrandi trois fois
        V = [v for v in vues if v[2]]; Q = Image.new('RGB', (8 * 250, 4 * 250), 'white')
        for i, (s, im, c, av) in enumerate(V):
            for k, src in enumerate((Image.fromarray((av * 255).astype(np.uint8)), Image.open(f"{LOCAL}/net/{s['f']}.webp"))):
                r = round(62 * E); z = src.crop((c[0] - r, c[1] - r, c[0] + r, c[1] + r)).resize((246, 246), Image.BICUBIC); Q.paste(z, ((i % 8) * 250, (i // 8 * 2 + k) * 250))
        Q.save(sys.argv[1])
