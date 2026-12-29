"""Combien de colonnes prend une coupure de Togo-Presse.   python colonnes.py → mesures/colonnes.json : { morceau : [interligne, largeur, hauteur, pas des colonnes en interlignes] }

L'interligne : l'autocorrélation des lignes de texte, bande par bande. Le pas : les gouttières sont des bandes verticales sans encre entre deux colonnes.
togo_presse.py en tire une largeur en centimètres."""
import glob, os
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from chemins import DATA, LOCAL, lire
from coupures import mesurer

def periode(f):
    im = Image.open(f).convert('L'); a = np.asarray(im, float); H, L = a.shape
    a = a - np.asarray(im.resize((max(1, L // 24), max(1, H // 24)), Image.BOX).resize((L, H), Image.BICUBIC), float)   # sans les ombres
    votes = []
    for w in (34,):
        for x in range(0, L - w + 1, w // 2):
            for y in range(0, max(1, H - 110), 55):
                b = a[y:y + 110, x:x + w].mean(1); b = b - b.mean(); e = (b * b).mean()
                if e < 60: continue
                r = np.correlate(b, b, 'full')[len(b) - 1:] / (np.arange(len(b), 0, -1) * e)
                k = [q for q in range(4, 34) if r[q] > r[q - 1] and r[q] >= r[q + 1] and r[q] > .38]
                if not k: continue
                q = k[0]; d = (r[q - 1] - r[q + 1]) / (2 * (r[q - 1] - 2 * r[q] + r[q + 1]) + 1e-9)
                if 2 * q < len(r) and r[2 * q - 1:2 * q + 2].max() < .15: continue
                votes.append((q + d, r[q]))
    if len(votes) < 3: return None, len(votes)
    v = np.array(votes); h, b = np.histogram(v[:, 0], bins=np.arange(4, 34, .5), weights=v[:, 1]); h = np.convolve(h, [1, 1, 1], 'same'); m = b[h.argmax()] + .25
    s = v[np.abs(v[:, 0] - m) < .9]; return float(np.average(s[:, 0], weights=s[:, 1])), len(s)
def pas(f):
    im = Image.open(f).convert('L'); a = np.asarray(im, float); H, L = a.shape
    fond = np.asarray(im.resize((max(1, L // 16), max(1, H // 16)), Image.BOX).resize((L, H), Image.BICUBIC), float); e = (a < fond - 14).astype(float)
    G = []
    h = max(40, H // 14)
    for y in range(0, H - h + 1, h // 2):
        b = e[y:y + h].mean(0); b = np.convolve(b, np.ones(3) / 3, 'same'); texte = np.convolve(b > .10, np.ones(15) / 15, 'same') > .6
        vide = b < .035; x = 0; g = []
        while x < L:
            if vide[x]:
                x1 = x
                while x1 < L and vide[x1]: x1 += 1
                if 3 <= x1 - x <= 40 and x > 20 and x1 < L - 20 and texte[max(0, x - 10)] and texte[min(L - 1, x1 + 10)]: g.append((x + x1) / 2)
                x = x1
            else: x += 1
        G.append([0] + g + [L])
    D = [b - a for g in G for a, b in zip(g, g[1:]) if len(g) > 2]
    return os.path.basename(f)[:-4], D, L, H
def mesure(f): return periode(f)[0], pas(f)
if __name__ == '__main__':
    TP = {c['f'] for c in lire(DATA, 'clippings.json') if c['j'] == 'Togo-Presse'}; F = sorted(f for f in glob.glob(f'{LOCAL}/coupures/*.jpg') if os.path.basename(f)[:20] in TP); T = {}
    with ProcessPoolExecutor(6) as E: O = list(E.map(mesure, F, chunksize=16))
    for p, (b, D, L, H) in O:
        p = round(p, 2) if p else None; D = np.array(D); q = None
        if p and len(D):
            u = D / p; k = u[(u > 7) & (u < 24)]
            if len(k) >= 3: h, w = np.histogram(k, bins=np.arange(7, 24.5, .5)); h = np.convolve(h, [1, 1, 1], 'same'); m = w[h.argmax()] + .25; s = k[np.abs(k - m) < 1]; q = (float(np.median(s)), len(s), len(D))
        T[b] = [p, L, H, q]
    mesurer(T, 'colonnes.json'); print('mesurés', sum(bool(t[3]) for t in T.values()), 'sur', len(T))
