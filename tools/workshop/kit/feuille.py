"""La planche du kit : une vignette par composante, avec son nom et ses mesures.   BLENDER=…/blender python kit/feuille.py [fr|en]

Écrit kit/planche.webp. Les images sont celles de planche.py : assez pour reconnaître un objet et juger sa forme, sans la lumière de la page.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ICI = os.path.dirname(os.path.abspath(__file__)); K = json.load(open(os.path.join(ICI, 'kit.json'), encoding='utf-8')); LANGUE = 'en' if 'en' in sys.argv else 'fr'; W, H, N = 336, 262, 8
BOIS = {'acajou': (.80, .72, .66)}; TEINTES = [(.10, .30, .24), (.42, .07, .07), (.62, .42, .07), (.17, .10, .20), (.56, .53, .44), (.30, .055, .14), (.06, .20, .14), (.50, .19, .05)]   # aucune n'est bleue

def boite(nom, k=(1, 1, 1)): P = np.load(os.path.join(ICI, 'formes', nom + '.npz'))['P'] / 200 * np.asarray(k); return P.min(0), P.max(0)
def pieces(nom, c):
    V, L = c['formes'], []
    if c.get('ou') in ('pile', 'dossier'):   # un kraft se montre sur une pile, un journal qui pend sur un dossier : seuls, on ne les comprend pas
        for i, f in enumerate(V[:3]): b, t = {'kraft-drape': (f'pile-{(1, 3, 4)[i]}', None), 'kraft-nappe': (f'pile-plate-{i + 1}', None), 'journal-pendu': ('chaise-tissu-1', (1.5, 88, -26.6))}[nom]; x = i * 62; L += [dict(f=b, t=[x, 0, 0]), dict(f=f, t=[x, boite(b)[1][1] + .35, 0] if t is None else [x + t[0], t[1], t[2]])]
        return L
    if nom == 'volume-couche':   # en pile, comme on les trouve
        y = 0.
        for i, f in enumerate(V):
            k = (1, .8, 1); a, b = boite(f, k); L.append(dict(f=f, t=[(-1) ** i * .8, y - a[1], (i % 3) * .5], ry=(-1) ** i * .03, k=k, teinte={'toile': TEINTES[i]})); y += (b - a)[1] * .86 + .05
        return L
    x = 0.
    for i, f in enumerate(V[:5 if nom == 'registre-debout' else 3]):
        a, b = boite(f); l = (b - a)[0]; t = {'toile': TEINTES[i]} if 'toile' in c['matieres'] else BOIS if 'acajou' in c['matieres'] else (1, 1, 1); vers = nom == 'rouleau'
        L.append(dict(f=f, t=[x - a[0], -a[1] if c.get('ou') or vers else 0, 0], teinte=t)); x += l * (1.02 if nom == 'registre-debout' else 1.16)
        if vers: L[-1].update(t=[0, -a[1], i * 14]); x = 0
    return L
def vue(L):
    lo, hi = np.full(3, 1e9), np.full(3, -1e9)
    for q in L: a, b = boite(q['f'], q.get('k', (1, 1, 1))); lo, hi = np.minimum(lo, a + q['t']), np.maximum(hi, b + q['t'])
    c, d = (lo + hi) / 2, hi - lo; champ = 24; sens = np.array([.50, .34, 1.0]); sens /= np.linalg.norm(sens); droite = np.cross([0, 1, 0], sens); droite /= np.linalg.norm(droite); haut = np.cross(sens, droite)
    coins = np.array([[i, j, k] for i in (-.5, .5) for j in (-.5, .5) for k in (-.5, .5)]) * d; h = np.abs(coins @ haut).max(); w = np.abs(coins @ droite).max(); r = max(h, w * (H - 46) / W) / np.tan(np.radians(champ / 2)) * 1.12 + np.abs(coins @ sens).max()
    return dict(oeil=(c + sens * r).tolist(), vise=c.tolist(), champ=champ, taille=[W * 2, (H - 46) * 2], prises=40, pieces=L)

if __name__ == '__main__':
    D = tempfile.mkdtemp(); S = [vue(pieces(n, c)) for n, c in K.items()]; lot = int(os.environ.get('LOTS', 2)); sorties = {}
    for g in range(lot): json.dump(S[g::lot], open(f'{D}/{g}.json', 'w'))
    T = [subprocess.Popen([os.environ.get('BLENDER', 'blender'), '-b', '--factory-startup', '-noaudio', '-P', os.path.join(ICI, 'planche.py'), '--', f'{D}/{g}.json', f'{D}/v{g}.png'], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE) for g in range(lot)]
    for t in T:
        e = t.communicate()[1].decode(errors='replace')
        if t.returncode: sys.exit(e[-1500:])
    R = -(-len(S) // N); I = Image.new('RGB', (W * N, H * R), '#26282b'); d = ImageDraw.Draw(I); police = lambda t: ImageFont.truetype('segoeui.ttf' if os.name == 'nt' else 'DejaVuSans.ttf', t)
    for i, (n, c) in enumerate(K.items()):
        x, y = i % N * W, i // N * H; v = Image.open(f'{D}/v{i % lot}-{i // lot + 1}.png').convert('RGB').resize((W - 4, H - 48), Image.LANCZOS); I.paste(v, (x + 2, y + 2)); t = 15
        while d.textlength(c[LANGUE], font=police(t)) > W - 18: t -= 1
        d.text((x + 9, y + H - 43), c[LANGUE], fill='#f1eee8', font=police(t)); q = len(c['formes']); d.text((x + 9, y + H - 23), ' × '.join(f'{v:.0f}' for v in c['cm']) + ' cm' + (f', {q} ' + ('variantes' if LANGUE == 'fr' else 'variants') if q > 1 else ''), fill='#aeb0b3', font=police(12))
    s = os.environ.get('SORTIE', os.path.join(ICI, 'planche.webp')); I.save(s, quality=80, method=6); print(s, I.size, os.path.getsize(s) // 1024, 'Ko')
