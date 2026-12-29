"""Les 27 coupures de la presse privée, telles qu'elles ont été numérisées (local/coupures/), mises au net et mesurées.   python coupures.py

Ces six journaux n'ont pas de logo dans Omeka : c'est la vraie coupure que l'on imprime sur la page, dans la salle comme sur la table. Le fond est
ramené au blanc, pour que la page garde son papier ; l'encre, les titres en couleur et les photographies restent ce qu'ils sont. Rien n'est redessiné.
La salle les montre en petit : le premier morceau de chacune est réuni sur img/coupures.webp, et mesures/pieces.json dit où. En grand, c'est le navigateur
qui met l'image au net (asset/js/net.js, le même calcul) ; local/net/ ne sert qu'à relire.
LARGEUR : en centimètres, estimée d'après le nombre de colonnes de la coupure. Le format de ces journaux n'est pas connu : on suppose 29 × 41 cm.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from chemins import IMG, LOCAL, MESURES, lire
# (notice, morceau) : largeur, puis ce qu'on rogne : gauche, haut, droite, bas, en part de l'image
LARGEUR = {
    ('0008748', 1): (25.6, 0, 0, 0, 0), ('0008747', 1): (25.6, 0, 0, 0, 0), ('0008747', 2): (25.6, 0, 0, 0, 0), ('0003700', 1): (20.4, 0, 0, 0, 0), ('0003701', 1): (9.8, .015, .004, .03, .016),
    ('0008771', 1): (10.4, 0, 0, 0, 0), ('0008770', 1): (25.6, 0, 0, 0, 0), ('0008749', 1): (25.6, 0, 0, 0, 0), ('0008750', 1): (25.6, 0, 0, 0, 0), ('0008751', 1): (25.0, 0, 0, 0, 0),
    ('0008752', 1): (25.6, 0, 0, 0, 0), ('0008755', 1): (22.0, 0, 0, 0, 0), ('0008755', 2): (25.6, 0, 0, 0, 0), ('0008753', 1): (8.2, 0, 0, 0, 0), ('0008754', 1): (8.2, 0, 0, 0, 0),
    ('0008767', 1): (25.4, .035, .006, .012, .012), ('0008768', 1): (12.0, .01, 0, .01, .012), ('0008769', 1): (18.6, .008, .004, .004, .012), ('0008766', 1): (18.0, 0, 0, 0, 0), ('0008756', 1): (18.6, 0, 0, 0, 0),
    ('0008757', 1): (25.6, .006, .004, .004, .012), ('0008758', 1): (25.6, 0, 0, 0, 0), ('0008758', 2): (25.6, .012, .006, .004, .012), ('0008761', 1): (25.6, 0, 0, 0, 0), ('0008762', 1): (25.6, 0, 0, 0, 0),
    ('0008763', 1): (25.0, 0, 0, 0, 0), ('0008764', 1): (25.6, 0, 0, 0, 0), ('0008759', 1): (25.6, 0, 0, 0, 0), ('0008760', 1): (25.6, 0, 0, 0, 0), ('0008765', 1): (24.0, 0, 0, 0, 0),
}

def fond(a, n=22):
    """Le papier, sans ce qui est imprimé : dans chaque carreau on lit la valeur du papier, puis une surface lisse passe par ces points et ignore les photographies."""
    H, L = a.shape[:2]; p = max(12, max(H, L) // n); Y, X, V = [], [], []
    for y in range(0, H - p // 2, p):
        for x in range(0, L - p // 2, p): c = a[y:y + p, x:x + p].reshape(-1, 3); q = c @ [.3, .59, .11]; Y.append((min(y + p / 2, H) / H) * 2 - 1); X.append((min(x + p / 2, L) / L) * 2 - 1); V.append(np.median(c[q >= np.percentile(q, 84)], 0))
    X, Y, V = map(np.array, (X, Y, V)); base = lambda x, y: np.stack([1 + 0 * x, x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3], -1); B = base(X, Y); poids = np.ones(len(X)); gris = V @ [.3, .59, .11]
    for _ in range(14):
        C = np.linalg.lstsq(B * poids[:, None], V * poids[:, None], rcond=None)[0]; e = gris - (B @ C) @ [.3, .59, .11]; s = max(4, 1.48 * np.median(np.abs(e[poids > .3]))); poids = np.where(e < 0, 1 / (1 + (e / (1.2 * s)) ** 4), 1 / (1 + (e / (3.5 * s)) ** 4))
    y, x = np.mgrid[0:H, 0:L]; return base(x / L * 2 - 1, y / H * 2 - 1) @ C

def mettre_au_net(f, rogne):
    im = Image.open(f).convert('RGB'); L, H = im.size; g, h, d, b = rogne; im = im.crop((round(g * L), round(h * H), round(L - d * L), round(H - b * H))); a = np.asarray(im, float)
    n = a / np.maximum(40, fond(a)); n = np.clip((n - .10) / (.90 - .10), 0, 1)   # l'encre la plus dense devient noire, le papier devient blanc
    s = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, 45, 0)), float) / 255
    return Image.fromarray((np.clip(s, 0, 1) ** 1.06 * 255).astype(np.uint8))

def mesurer(S, f): open(f'{MESURES}/{f}', 'w', encoding='utf-8', newline='\n').write('{\n' + ',\n'.join(f'{json.dumps(k)}:{json.dumps(v, separators=(",", ":"))}' for k, v in S.items()) + '\n}\n')

def reunir(images, S, k=14, L=2048, B=3):
    """Le premier morceau de chaque coupure, à k pixels par centimètre, rangé sur une seule image. S reçoit la place de chacun."""
    # un rien de flou : à cette taille le texte ne se lit pas, et le fichier pèse moitié moins
    ordre = sorted(images, key=lambda i: -S[i][0][2]); rangs, bas = [], 0
    for i in ordre:
        _, l, h = S[i][0][:3]; w, t = round(l * k), round(h * k); r = next((r for r in rangs if r[0] + w + B <= L), None)
        if not r: rangs.append(r := [0, bas]); bas += t + B
        S[i][0] = [1, l, h, r[0], r[1]]; r[0] += w + B
    C = Image.new('RGB', (L, -(-bas // 4) * 4), (255, 255, 255))
    for i in ordre: _, l, h, x, y = S[i][0]; C.paste(images[i].resize((round(l * k), round(h * k)), Image.LANCZOS), (x, y))
    C.filter(ImageFilter.GaussianBlur(.7)).save(f'{IMG}/coupures.webp', quality=55, method=6); print('planche', C.size, os.path.getsize(f'{IMG}/coupures.webp') // 1024, 'Ko')

if __name__ == '__main__':
    os.makedirs(f'{LOCAL}/net', exist_ok=True); P = lire(MESURES, 'pages.json'); S = {}; T = []
    for (n, k), (l, *rogne) in LARGEUR.items():
        i = f'iwac-article-{n}'; im = mettre_au_net(f'{LOCAL}/coupures/{i}-{k}.jpg', rogne); f = f'{i}-{k}.webp'; im.save(f'{LOCAL}/net/{f}', quality=78, method=6)
        S.setdefault(i, []).append([k, l, round(l * im.height / im.width, 1)]); T.append((f'{n}-{k}  {l} × {l * im.height / im.width:.1f}  p. {P.get(i)}', im))
    reunir({f'iwac-article-{t[:7]}': im for t, im in T if t[8] == '1'}, S)
    mesurer(S, 'pieces.json'); print(len(T), 'morceaux')
    from PIL import ImageDraw, ImageFont
    n, W, H = 10, 300, 430; F = ImageFont.truetype('arial.ttf', 13); C = Image.new('RGB', (n * W, -(-len(T) // n) * H), (110, 104, 96)); D = ImageDraw.Draw(C)
    for q, (t, im) in enumerate(T):
        v = im.copy(); v.thumbnail((W - 10, H - 30)); papier = np.array([224, 214, 192]) / 255; v = Image.fromarray((np.asarray(v, float) * papier).astype(np.uint8)); C.paste(v, (q % n * W + 5, q // n * H + 22)); D.text((q % n * W + 5, q // n * H + 4), t, fill=(255, 255, 255), font=F)
    C.save(f'{LOCAL}/pieces.png'); print(C.size)
