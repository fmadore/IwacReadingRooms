"""Les relevés de lumière au-dessus de la table (« sondes » de salle.json).

Une sonde tombée à l'intérieur d'un livre ne reçoit rien ; laissée à zéro, elle assombrit les papiers posés à côté.
cuire.py la fait passer par ici ; pour une salle déjà cuite :  python tools/workshop/sondes.py asset/rooms/togo/data/salle.json
"""
import json, sys
import numpy as np


def deterrer(s, forme):
    """s : les relevés, à plat ; forme : combien en x, en y et en z. Une sonde enfouie prend la moyenne de ses voisines de même hauteur."""
    a = np.array(s, float).reshape(*forme, 6, 3); vide = (a == 0).all((3, 4)); b = a.copy()
    for x, y, z in np.argwhere(vide):
        v = [a[i, y, k] for i, k in ((x - 1, z), (x + 1, z), (x, z - 1), (x, z + 1)) if 0 <= i < forme[0] and 0 <= k < forme[2] and not vide[i, y, k]]
        assert v, f'sonde {x} {y} {z} : ses voisines sont enfouies aussi'
        b[x, y, z] = np.mean(v, 0)
    return [round(float(x), 5) for x in b.ravel()], int(vide.sum())


if __name__ == '__main__':
    f = sys.argv[1]; texte = open(f, encoding='utf-8', newline='').read(); J = json.loads(texte)
    ecrire = lambda: json.dumps(J, ensure_ascii=False, separators=(',', ':'))
    assert ecrire() == texte.rstrip('\n'), 'ce fichier ne se réécrit pas à l’identique'
    S = J['sondes']; forme = [len(S[k]) for k in 'xyz']
    for q in ('jour', 'nuit'): S[q], n = deterrer(S[q], forme); print(q, ':', n, 'sonde(s) enfouie(s)')
    open(f, 'w', encoding='utf-8', newline='\n').write(ecrire() + ('\n' if texte.endswith('\n') else ''))
