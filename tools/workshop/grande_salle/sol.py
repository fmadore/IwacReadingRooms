"""Le chemin usé au sol.   SALLE=grande-salle python grande_salle/sol.py [aperçu.png]   (après cuire.py)   → img/chemin.webp

On ne le dessine pas : on fait marcher ceux qui travaillent ici. De la porte, et de la table de lecture, on va à chaque meuble par le plus court chemin, d'autant plus souvent
que l'on y trouve de documents. Là où tous passent, le ciment est poli ; dans les coins, il est mat.
"""
import heapq, os, sys
import numpy as np
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from chemins import DATA, IMG, MONTAGE, lire
LIBRE = np.load(os.path.join(MONTAGE, 'marche.npy')).astype(float); J, A = lire(MONTAGE, 'salle.json'), lire(DATA, 'stops.json'); X0, X1, Z0, Z1, _ = J['piece']; PAS, CORPS = 5, 20; nz, nx = LIBRE.shape
case = lambda p: (min(nz - 1, max(0, int((p[2] - Z0) / PAS))), min(nx - 1, max(0, int((p[0] - X0) / PAS))))
VOISINS = [(i, j, np.hypot(i, j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
def libre_pres(c):
    """La case où l'on se tient vraiment, si l'arrêt touche un meuble."""
    if LIBRE[c] >= CORPS: return c
    i, j = np.nonzero(LIBRE >= CORPS); k = np.argmin((i - c[0]) ** 2 + (j - c[1]) ** 2); return int(i[k]), int(j[k])
def marcher(depart):
    """De proche en proche : la distance de chaque case, et par où l'on y vient. On s'écarte des meubles quand la place le permet."""
    d = np.full(LIBRE.shape, np.inf); de = {}; d[depart] = 0; T = [(0.0, depart)]; cout = 1 + 2.2 * np.clip((46 - LIBRE) / 26, 0, 1) ** 2
    while T:
        v, c = heapq.heappop(T)
        if v > d[c]: continue
        for i, j, l in VOISINS:
            q = c[0] + i, c[1] + j
            if 0 <= q[0] < nz and 0 <= q[1] < nx and LIBRE[q] >= CORPS and v + l * cout[q] < d[q]: d[q] = v + l * cout[q]; de[q] = c; heapq.heappush(T, (d[q], q))
    return d, de
# combien de documents l'on vient voir de chaque arrêt : c'est ce qui y ramène
poids = {}
for o in J['objets']: poids[o.get('a') or ({'volume': 'titre-' + str(o.get('titre')), 'journal': o.get('tas')}.get(o['g']) or '')] = poids.get(o.get('a') or ({'volume': 'titre-' + str(o.get('titre')), 'journal': o.get('tas')}.get(o['g']) or ''), 0) + 1
C = np.zeros(LIBRE.shape)
for nom, part in (('salle', 1.0), ('table', .8)):
    d, de = marcher(libre_pres(case(A[nom]['oeil'])))
    for k, v in A.items():
        if k == nom or k.startswith('titre-'): continue
        w = part * (1 + np.sqrt(poids.get(k, 4))) * (.45 if k.startswith('pupitre-') else 1); c = libre_pres(case(v['oeil']))
        if not np.isfinite(d[c]): print('on ne va pas à', k); continue
        while c in de: C[c] += w; c = de[c]
def k(im, r):
    g = np.exp(-(np.arange(-int(3 * r) - 1, int(3 * r) + 2) / r) ** 2 / 2); g /= g.sum(); f = lambda v: np.convolve(v, g, 'same'); return np.apply_along_axis(f, 0, np.apply_along_axis(f, 1, im))
C = k(C, 2.2) + .7 * k(C, 5.5); C = np.sqrt(C / np.percentile(C[C > .02], 98.5)); C = np.clip(C, 0, 1) * np.clip((LIBRE - 4) / 14, 0, 1)
im = Image.fromarray((C * 255).astype(np.uint8)).resize((nx * 2, nz * 2), Image.BICUBIC); im.save(os.path.join(IMG, 'chemin.webp'), quality=80, method=6); print('chemin.webp', im.size, os.path.getsize(os.path.join(IMG, 'chemin.webp')) // 1024, 'Ko')
if len(sys.argv) > 1: q = np.stack([C * 255, C * 255, np.where(LIBRE < 6, 150, C * 255)], -1); Image.fromarray(q.astype(np.uint8)).resize((nx * 4, nz * 4), Image.NEAREST).save(sys.argv[1])
