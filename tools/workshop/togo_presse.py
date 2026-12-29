"""Les 395 images des 302 coupures de Togo-Presse (local/coupures/, telecharger.py), mises au net et mesurées : mesures/pieces-togo.json.
python togo_presse.py            toutes les images (deux ou trois minutes)
python togo_presse.py 8673-1 …   celles-là seulement
python togo_presse.py planches   de quoi les relire d'un coup d'œil (local/togo-*.png)

Une image par page de journal : la k-ième image d'une notice est la k-ième de ses pages (mesures/pages.json). Comme pour la presse privée (coupures.py), le papier est
ramené au blanc et l'encre reste ce qu'elle est ; rien n'est redessiné.
LARGEUR : Togo-Presse a six colonnes par page depuis 2003. L'interligne du texte courant et le pas des colonnes, mesurés sur chaque image (mesures/colonnes.json, colonnes.py :
[interligne, largeur, hauteur, [pas en interlignes, …]]), disent combien de colonnes la coupure prend ; une page entière fait 26 cm imprimés. VU corrige
à l'œil les morceaux de première page, dont le texte est plus gros, et les quatre images trop floues pour être mesurées. CM : 1970, en centimètres.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
from coupures import fond, mesurer
from chemins import LOCAL, MESURES, lire

SOURCE, SORTIE = f'{LOCAL}/coupures', f'{LOCAL}/net'
VU = {'8474-1':3,'8494-2':2,'8514-1':6,'8515-2':4,'8519-1':6,'8524-1':3,'8533-1':6,'8547-1':2,'8549-2':6,'8558-1':4,'8566-1':6,'8567-1':4,'8589-1':4,'8615-2':2,'8625-1':6,'8667-1':3,'8673-1':6,'8689-1':3,'8660-3':6,'8672-2':4,'8649-2':6,'8615-1':6,'8583-1':3,'8542-2':6,
  '8510-1':6,'8510-2':6,'8634-1':6,'8495-1':6,'8497-1':6,'8498-1':6,'8489-1':3,'8479-1':3,'8490-1':6,'8493-1':6,'8465-1':6,'8491-1':3,'8693-1':3,'8691-1':6,'8682-1':6,'8683-1':6,'8690-1':6,'8624-1':3,'8618-1':6,'8746-1':3,'8513-1':6,'8518-1':4,'8520-1':4,'8578-1':6,'8593-1':6,'8594-1':6,'8603-1':6,'8614-1':6,'8549-1':6,'8541-1':6,'8499-1':4,'8537-1':6,'8535-1':3,'8502-1':3,'8542-1':5,'8570-1':4,'8562-1':3,'8649-1':6,'8652-1':4,'8612-1':6,'8664-1':6,'8660-1':6,'8665-1':3,'8629-1':4,'8650-1':6,'8721-1':3,'8675-1':6,'8681-1':6,'8528-1':6}
CM = {'8701-1':10.5,'8700-1':12.8,'8703-1':6.1,'8702-1':14,'8698-1':17.6,'8698-2':22.5,'8467-1':12.8,'8467-2':26,'8699-1':8.3,'12387-1':20.5}
# les pages en ewé et en kabyè ont une autre grille, sur toute la largeur
PLEINE = {f'{n:07d}' for n in [12363, *range(12367, 12374), *range(12391, 12395)]}
ROGNE = {'8673-1': (0, 0, 0, .19), '8562-1': (0, 0, .025, 0), '8499-1': (0, 0, .008, 0), '8580-1': (0, 0, .03, 0)}  # en part de l'image : gauche, haut, droite, bas ; une table, un liseré, l'ombre de la reliure
PAS, COLONNE, BLANC = 10.4, 4.42, .5   # une colonne et son blanc, en interlignes puis en centimètres

def largeur(cle, M):
    """(centimètres, colonnes) d'un morceau « iwac-article-0008541-2 »."""
    n, k = cle.removeprefix('iwac-article-').split('-'); c = f'{int(n)}-{k}'; pas, L, H, col = M[cle]
    if c in CM: return CM[c], 0
    if c in VU: q = VU[c]
    elif n in PLEINE: q = 6
    else: q = min(6, max(1, round(L / ((col[0] if col else PAS) * pas))))
    return round(q * COLONNE - BLANC, 1), q

def papier(a):
    """Le papier sous l'encre. Les morceaux que l'on a masqués en blanc sur l'image ne comptent pas."""
    masque = (a.min(2) >= 250)
    if masque.mean() < .02: return fond(a)
    b = a.copy(); v = a[~masque].reshape(-1, 3); q = v @ [.3, .59, .11]; b[masque] = np.median(v[q >= np.percentile(q, 70)], 0)
    return fond(b)

def net(f):
    cle = f[:-4]; n, k = cle.removeprefix('iwac-article-').split('-'); im = Image.open(f'{SOURCE}/{f}').convert('RGB'); L, H = im.size
    g, h, d, b = ROGNE.get(f'{int(n)}-{k}', (0, 0, 0, 0)); im = im.crop((round(g * L), round(h * H), round(L - d * L), round(H - b * H))); a = np.asarray(im, float)
    m = a / np.maximum(40, papier(a)); m = np.clip((m - .10) / (.90 - .10), 0, 1)
    s = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.1, 40, 0)), float) / 255
    s = Image.fromarray((np.clip(s, 0, 1) ** 1.06 * 255).astype(np.uint8)); s.save(f'{SORTIE}/{cle}.webp', quality=58, method=6)
    return cle, s.size, os.path.getsize(f'{SORTIE}/{cle}.webp')

def planches(P):
    from PIL import ImageDraw, ImageFont
    F = ImageFont.truetype('arial.ttf', 12); T = [(i, m) for i in P for m in P[i]]; n, W, H = 14, 190, 290
    for p in range(0, len(T), n * 6):
        t = T[p:p + n * 6]; C = Image.new('RGB', (n * W, -(-len(t) // n) * H), (110, 104, 96)); D = ImageDraw.Draw(C)
        for q, (i, m) in enumerate(t):
            v = Image.open(f'{SORTIE}/{i}-{m[0]}.webp'); v.thumbnail((W - 8, H - 24)); v = Image.fromarray((np.asarray(v, float) * np.array([224, 214, 192]) / 255).astype(np.uint8))
            C.paste(v, (q % n * W + 4, q // n * H + 18)); D.text((q % n * W + 4, q // n * H + 3), f'{i[-4:]}-{m[0]}  {m[1]} × {m[2]}', fill=(255, 255, 255), font=F)
        C.save(f'{LOCAL}/togo-{p // (n * 6)}.png')

def court(f): n, k = f[:-4].removeprefix('iwac-article-').split('-'); return f'{int(n)}-{k}'
def faite(f): v = Image.open(f'{SORTIE}/{f[:-4]}.webp'); return f[:-4], v.size, os.path.getsize(v.filename)

if __name__ == '__main__':
    os.makedirs(SORTIE, exist_ok=True); M = lire(MESURES, 'colonnes.json'); I = sorted(f + '.jpg' for f in M); P = {}; poids = 0
    voulus = {a for a in sys.argv[1:] if a != 'planches'}; aFaire = [f for f in I if court(f) in voulus] if voulus or 'planches' in sys.argv else I
    with ProcessPoolExecutor(min(6, os.cpu_count(), max(1, len(aFaire)))) as pool: neuves = {r[0]: r for r in pool.map(net, aFaire, chunksize=6)}
    for f in I:
        cle, (l, h), o = neuves.get(f[:-4]) or faite(f); i, k = cle.rsplit('-', 1); cm, _ = largeur(cle, M); poids += o; P.setdefault(i, []).append([int(k), cm, round(cm * h / l, 1)])
    mesurer(P, 'pieces-togo.json')
    print(len(P), 'coupures,', sum(map(len, P.values())), 'morceaux,', poids // 1024, 'Ko')
    if 'planches' in sys.argv: planches(P)
