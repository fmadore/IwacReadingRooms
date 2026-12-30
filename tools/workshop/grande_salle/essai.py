"""Les images d'une page d'essai, mises au net : ce que tools/standalone.mjs emporte.   SALLE=grande-salle python grande_salle/essai.py [combien]

Une page sans Omeka ne peut pas demander ses images à la collection, et n'a de place que pour quelques centaines de fichiers. On prend donc,
dans cet ordre, ce que la main rencontre d'abord : les couvertures debout, tout ce qui traîne, les volumes du chariot, un volume entier par titre,
puis les numéros qui suivent celui que montre chaque pupitre. Pour tout le reste, la page dit que l'image est restée dans la collection.
Une demande à la fois ; ce qui est déjà là n'est pas redemandé. Ces images ont leurs ayants droit : elles restent dans local/, et la page est privée.
"""
import io, os, sys, urllib.error, urllib.request
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from PIL import Image
from chemins import DATA, MONTAGE, lire
from coupures import mettre_au_net
from images import SITE, dire, sources
from reseau import octets
COMBIEN = int(sys.argv[1]) if len(sys.argv) > 1 else 210; NET = os.path.join(MONTAGE, 'net'); FIN = '!1400,1400'
C = lire(DATA, 'clippings.json')['titres']; I = lire(DATA, 'issues.json')['titres']; J = lire(MONTAGE, 'salle.json')
TITRE = {f'iwac-article-{q[1]:07d}': t for t, l in C.items() for q in l}; NUMERO = {f'iwac-issue-{q[1]:07d}': t for t, l in I.items() for q in l}

def morceaux(f):
    """{ morceau : (numéro du média, nom de son fichier) } ; rien si l'image n'est pas publique."""
    n = str(int(f[-7:])); s = sources(TITRE.get(f) or NUMERO[f]).get(n)
    return {} if not s else {'': (s['m'], s['h'])} if 'm' in s else {k: (v['m'], v['h']) for k, v in s.items() if 'm' in v}
def choisir():
    o = []; prendre = lambda l: o.extend(f for f in l if f not in o and morceaux(f)); V = [x for x in J['objets'] if x.get('g') == 'volume' and x['signets']]
    prendre(f'iwac-issue-{q[1]:07d}' for l in I.values() for q in l if q[8] >= 0)
    prendre(x['k'] for x in J['objets'] if x.get('g') == 'journal' and x['k'] in TITRE)
    prendre(f for x in V if x.get('a') == 'chariot' for f in x['signets'])
    par = {}
    for x in V:
        m = [morceaux(f) for f in x['signets']]
        if all(m) and 4 <= sum(map(len, m)) <= 9: par.setdefault(TITRE[x['signets'][0]], []).append((abs(x['p'][1] - 128), x['k'], x['signets']))   # à hauteur des yeux, et dont rien ne manque
    for t, l in sorted(par.items()): _, k, s = min(l); dire(t, ':', k); prendre(s)
    suite = []
    for t, l in I.items():
        i = next((i for i, q in enumerate(l) if q[8] >= 0), 0); suite.append([f'iwac-issue-{q[1]:07d}' for q in l[i + 1:] + l[:i][::-1] if q[7]])
    for k in range(6): prendre(l[k] for l in suite if len(l) > k)   # un de plus par titre, à tour de rôle
    return o
def image(m, h):
    """La plus fine des deux. Le service d'images refuse (400 ou 501) d'agrandir un original plus petit que ce qu'on lui demande : on prend alors la « grande » d'Omeka."""
    try: return urllib.request.urlopen(urllib.request.Request(f'{SITE}/iiif/3/{m}/full/{FIN}/0/default.jpg', headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
    except (urllib.error.URLError, ConnectionError, TimeoutError): return octets(f'{SITE}/files/large/{h}.jpg')
def faire(f, k, m):
    d = os.path.join(NET, f"{f}{'-' + k if k else ''}.webp")
    if os.path.exists(d): return 0
    b = image(*m); im = mettre_au_net(io.BytesIO(b), (0, 0, 0, 0)) if k else Image.open(io.BytesIO(b)).convert('RGB')
    im.save(d + '.partie', 'WEBP', quality=74, method=5); os.replace(d + '.partie', d); return 1
if __name__ == '__main__':
    os.makedirs(NET, exist_ok=True); L, n, fait = choisir(), 0, 0
    for f in L:
        m = morceaux(f)
        if n + len(m) > COMBIEN: continue
        for k, v in m.items(): fait += faire(f, k, v); n += 1
        if n % 20 < len(m): dire(n, 'images')
    dire(n, 'images,', fait, 'de nouvelles,', sum(os.path.getsize(os.path.join(NET, x)) for x in os.listdir(NET)) // 1024, 'Ko')
