"""Les vraies images de la grande salle, mises à la taille du dessin (images.py les a prises).   SALLE=grande-salle python grande_salle/planches.py [contrôle.png]

logos/<titre>.webp   le logo de chaque titre, tel que la collection le montre : on ôte seulement la marge blanche. local/grande-salle/logos-mesures.json en donne la taille
img/unes.webp        ce qui s'appuie aux pupitres, dans l'ordre de monter.ORDRE : la couverture montrée ; à défaut, une une au vrai logo, dont le reste est en hachures : le moteur l'a dessinée (node imprime.mjs feuilles). Puis les pochettes des enregistrements, redressées (redresser.py),
                     et la couverture du numéro que l'on voit au-dessus de la pile de chaque titre
img/coupures.webp    les coupures des numéros en vrac, en petit ; leur place entre dans data/clippings.json

Rien n'est redessiné. Les couvertures sont celles de la collection : on rogne ce qui n'est pas la page (le fond noir du numériseur, une ombre).
"""
import json, os, sys
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from PIL import Image, ImageDraw
from chemins import DATA, IMG, LOGOS, MONTAGE, lire
from coupures import mettre_au_net, reunir
from fichiers import ecrire
L, H, C = 256, 362, 9   # une case, et combien par rang (LIEU.planche, dans definition.js) : pas plus de 4 096 pixels de haut, certains téléphones refuseraient l'image
# ce qu'on rogne, en part de l'image : gauche, haut, droite, bas. Relevé à l'œil.
ROGNE = {10: (.006, .006, .006, .006), 180: (.01, .006, .016, .03), 184: (0, .01, .022, .012), 196: (.012, .014, .012, .012), 199: (.012, .012, .012, .006), 203: (.006, .012, .006, 0), 223: (.022, .03, .034, .012),
         515: (.02, .01, .022, .012), 570: (.006, .004, .006, .008), 596: (0, .01, 0, .012), 614: (.036, .04, .032, .004), 1077: (.018, .012, .024, .012), 1325: (.012, .006, .012, .014), 1374: (.012, .008, .012, .010), 1403: (.014, .006, .006, .006)}

def detourer(im):
    """Ôte la marge unie (blanche ou transparente) d'un logo."""
    a = np.asarray(im.convert('RGBA'), float); fond = a[0, 0]; d = np.abs(a - fond).max(2) > 26; d = d if a[0, 0, 3] > 20 else a[..., 3] > 20; y, x = np.where(d.any(1))[0], np.where(d.any(0))[0]
    return im if not len(y) else im.crop((max(0, x[0] - 2), max(0, y[0] - 2), min(im.width, x[-1] + 3), min(im.height, y[-1] + 3)))

def logos(large=460):
    S = lire(MONTAGE, 'logos.json'); os.makedirs(LOGOS, exist_ok=True); M = {}
    for i, f in S.items():
        im = Image.open(os.path.join(MONTAGE, 'logos', f)); im = im.convert('RGBA' if im.mode in ('RGBA', 'P', 'LA') else 'RGB')
        if im.mode == 'RGBA' and np.asarray(im)[..., 3].min() > 250: im = im.convert('RGB')
        im = detourer(im)
        if im.width > large: im = im.resize((large, round(im.height * large / im.width)), Image.LANCZOS)
        im.save(os.path.join(LOGOS, i + '.webp'), quality=84, method=6); M[i] = im.size
    json.dump(M, open(os.path.join(MONTAGE, 'logos-mesures.json'), 'w', encoding='utf-8', newline='\n')); print(len(M), 'logos,', sum(os.path.getsize(os.path.join(LOGOS, i + '.webp')) for i in M) // 1024, 'Ko'); return M

def hachurer(im, x0, y0, x1, y1, encre=(150, 143, 130), pas=3.0, q=4):
    """Des hachures à 45°, jamais de fausses lettres : ce que l'on n'a pas."""
    l, h = round(x1 - x0), round(y1 - y0); M = Image.new('L', (l * q, h * q)); d = ImageDraw.Draw(M)
    for c in np.arange(-h, l, pas * 2 ** .5): d.line([(c * q, h * q), ((c + h) * q, 0)], fill=255, width=round(.9 * q))
    im.paste(Image.new('RGB', (l, h), encre), (round(x0), round(y0)), M.resize((l, h), Image.LANCZOS))

def pochette_nue():
    """La pochette d'un enregistrement dont la photographie n'est pas en ligne : blanche, son disque hachuré."""
    im = Image.new('RGB', (L, H), (226, 224, 217)); q = Image.new('RGB', (L, L), (236, 234, 228)); hachurer(q, 0, 0, L, L); m = Image.new('L', (4 * L, 4 * L)); d = ImageDraw.Draw(m); R = lambda cm: [2 * L - cm / 12.7 * 4 * L, 2 * L - cm / 12.7 * 4 * L, 2 * L + cm / 12.7 * 4 * L, 2 * L + cm / 12.7 * 4 * L]
    d.ellipse(R(6), fill=255); im.paste((160, 160, 160), (0, 0), m.resize((L, L), Image.LANCZOS)); d.rectangle((0, 0, 4 * L, 4 * L), fill=0); d.ellipse(R(5.9), fill=255); d.ellipse(R(1.9), fill=0); im.paste(q, (0, 0), m.resize((L, L), Image.LANCZOS)); d.rectangle((0, 0, 4 * L, 4 * L), fill=0); d.ellipse(R(.75), fill=255); im.paste((226, 224, 217), (0, 0), m.resize((L, L), Image.LANCZOS)); return im

def unes():
    from monter import ORDRE, VITRINE, cases_des_disques
    from redresser import case
    I = lire(DATA, 'issues.json')['titres']; D, nue = cases_des_disques(); U = {q[8]: (t, q) for t, l in I.items() for q in l if q[8] >= 0}; P = Image.new('RGB', (C * L, (max(nue, *U) // C + 1) * H), (214, 208, 194)); assert P.height <= 4096 and set(U) == {*range(len(ORDRE) + len(VITRINE)), *range(nue + 1, max(U) + 1)}
    for k, (t, q) in U.items():   # au pupitre de chaque titre, dans la vitrine, et au-dessus des piles
        f = os.path.join(MONTAGE, 'unes', f'iwac-issue-{q[1]:07d}.jpg')
        if q[7] and os.path.exists(f): im = Image.open(f).convert('RGB'); g, h, d, b = ROGNE.get(q[1], (0, 0, 0, 0)); im = im.crop((round(g * im.width), round(h * im.height), round(im.width * (1 - d)), round(im.height * (1 - b)))).resize((L, H), Image.LANCZOS)
        else: im = Image.open(os.path.join(MONTAGE, 'feuilles', f'iwac-issue-{q[1]:07d}.png')).convert('RGB')
        P.paste(im, (k % C * L, k // C * H))
    for i, k in D.items(): P.paste(case(Image.open(os.path.join(MONTAGE, 'pochettes', f'{i}.jpg')))[0], (k % C * L, k // C * H))
    P.paste(pochette_nue(), (nue % C * L, nue // C * H)); P.save(os.path.join(IMG, 'unes.webp'), quality=74, method=6); print('unes.webp', P.size, os.path.getsize(os.path.join(IMG, 'unes.webp')) // 1024, 'Ko'); return P

def coupures():
    """La taille d'une coupure n'est pas connue : on suppose qu'elle remplit la largeur ou la hauteur utile d'une page de 29 × 41 cm."""
    D = os.path.join(MONTAGE, 'coupures'); S, T = {}, {}
    for f in sorted(os.listdir(D)): im = mettre_au_net(os.path.join(D, f), (0, 0, 0, 0)); k = min(25.6 / im.width, 35.0 / im.height); i = f[:-4]; S[i] = [[1, round(im.width * k, 1), round(im.height * k, 1)]]; T[i] = im
    reunir(T, S); p = os.path.join(DATA, 'clippings.json'); C = json.load(open(p, encoding='utf-8')); n = 0
    for l in C['titres'].values():
        for q in l:
            i = f'iwac-article-{q[1]:07d}'
            if i in S: q[9] = S[i] + (q[9][1:] if isinstance(q[9], list) else []); n += 1   # les autres morceaux n'ont pas de petite image
    assert n == len(S); ecrire(p, C, True); print(n, 'coupures en vrac')

if __name__ == '__main__': logos(); P = unes(); coupures(); len(sys.argv) > 1 and P.save(sys.argv[1])
