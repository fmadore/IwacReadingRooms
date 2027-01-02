"""Vérifie les appuis des volumes après le montage, avant de cuire la lumière.
   SALLE=grande-salle python grande_salle/appuis.py
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from chemins import MONTAGE, lire
from geo import NUM
from monter import NIVEAUX


def ecarts(triangles, o):
    """Écart en cm entre le plat inférieur et la tôle à cinq endroits, à 12 cm de l'axe du volume."""
    x, y, z = o['p']
    c, s = np.cos(o['ry']), np.sin(o['ry'])
    a = triangles[:, 0]
    b, d = triangles[:, 1] - a, triangles[:, 2] - a
    det = b[:, 0] * d[:, 2] - b[:, 2] * d[:, 0]
    for t in (-18, -9, 0, 9, 18):
        dx, dz = x + t * c + 12 * s - a[:, 0], z - t * s + 12 * c - a[:, 2]
        # Intersection de la verticale avec le triangle, en coordonnées barycentriques.
        with np.errstate(divide='ignore', invalid='ignore'):
            u = (dx * d[:, 2] - dz * d[:, 0]) / det
            v = (dz * b[:, 0] - dx * b[:, 2]) / det
        ok = (u >= 0) & (v >= 0) & (u + v <= 1)
        if not ok.any():
            raise ValueError(f"{o['k']} : pas de tablette à {t} cm du milieu")
        haut = a[ok, 1] + u[ok] * b[ok, 1] + v[ok] * d[ok, 1]
        yield y + .02 - haut.max()  # dessous du plat dans kit/volumes.py, profil_dos


def verifier(dossier):
    with np.load(os.path.join(dossier, 'salle.npz')) as m:
        f = m['F'][m['M'] == NUM['metal']]
        dessus = m['P'][f[m['N'][f, 1].mean(1) > .75]]
    centre = dessus.mean(1)
    mesures = []
    for o in lire(dossier, 'salle.json')['objets']:
        if o['g'] != 'volume' or o['a'] == 'chariot':
            continue
        x, y, z = o['p']
        if min(abs(y - niveau) for niveau in NIVEAUX) > .5:
            continue  # seuls les volumes directement sur la tôle reposent à cette hauteur
        pres = (np.abs(centre[:, 1] - y) < 2) & (np.abs(centre[:, 0] - x) < 45) & (np.abs(centre[:, 2] - z) < 35)
        mm = 10 * np.array(list(ecarts(dessus[pres], o)))
        if np.max(np.abs(mm)) > 1.5:
            raise ValueError(f"{o['k']} : écarts de {mm.round(2)} mm")
        mesures.append(mm)
    if not mesures:
        raise ValueError('Aucun volume sur les tablettes')
    print(f'{len(mesures)} volumes sur les tablettes, écarts de {np.min(mesures):.2f} à {np.max(mesures):.2f} mm')


if __name__ == '__main__':
    verifier(MONTAGE)
