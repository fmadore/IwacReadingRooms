"""Ce que la grande salle prend au site public de la collection, une demande à la fois.   SALLE=grande-salle python grande_salle/images.py

local/grande-salle/logos/     le logo de chaque titre, tel que sa collection le montre dans Omeka
local/grande-salle/unes/      la couverture montrée au pupitre de chaque périodique
local/grande-salle/coupures/  les coupures des numéros en vrac dont l'image est publique
local/grande-salle/pochettes/ la pochette de chaque enregistrement qui en a une de publique ; pochettes.json : laquelle, sa forme, et de quel côté est son rabat
local/grande-salle/notices.json   les images de chaque document qui en a une de publique : numéro, nom du fichier, genre
local/grande-salle/formes.json    largeur et hauteur de chaque image de coupure, puis de chaque couverture (couvertures), lues dans ses 256 premiers octets
et, pour finir, data/sources/<titre>.json et la forme des coupures dans data/clippings.json

Ce qui est déjà là n'est pas redemandé : on peut arrêter et reprendre. Ces images ont leurs ayants droit : elles restent dans local/.
"""
import http.client, json, os, sys, time, unicodedata
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(ICI), ICI]
from chemins import DATA, MONTAGE, lire
from fichiers import ecrire as ecrire_lignes
from PIL import Image
from redresser import rabat
from reseau import octets
from titres import RELIES, VRACS, PERIODIQUES
SITE = 'https://islam.zmo.de'; T0 = time.time()
dire = lambda *a: print(f'{time.time() - T0:6.0f} s ', *a, flush=True)
simple = lambda t: ''.join(c for c in unicodedata.normalize('NFD', t.lower().replace('’', "'")) if c.isalnum())

def garder(d, nom, u):
    f = os.path.join(MONTAGE, d, nom)
    if os.path.exists(f): return False
    os.makedirs(os.path.dirname(f), exist_ok=True); b = octets(u); open(f, 'wb').write(b); return True

def logos():
    """{ identifiant : le fichier }. Seuls comptent les vrais logos (files/asset) : ailleurs, Omeka montre une coupure à la place."""
    E = {simple(x['o:title']): (x.get('thumbnail_display_urls') or {}).get('large') for x in json.loads(octets(f'{SITE}/api/item_sets?per_page=300'))}; o, sans = {}, []
    for i, n, *_ in RELIES + VRACS + PERIODIQUES:
        u = E.get(simple(n)) or ''; i = i.removesuffix('-pages')
        if '/files/asset/' not in u: sans.append(n); continue
        o[i] = i + os.path.splitext(u)[1]; garder('logos', o[i], u)
    json.dump(o, open(os.path.join(MONTAGE, 'logos.json'), 'w', encoding='utf-8', newline='\n'), indent=1); dire(len(o), 'logos ; sans logo :', ', '.join(sans) or 'aucun')

def sources(t): f = os.path.join(DATA, 'sources', t + '.json'); return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
nom_ = lambda s: s if isinstance(s, str) else s.get('h') or s['1']['h']
def unes():
    I = lire(DATA, 'issues.json')['titres']; n = 0
    for t, l in I.items():
        for q in l:
            if q[8] >= 0 and q[7]: n += 1; garder('unes', f'iwac-issue-{q[1]:07d}.jpg', f"{SITE}/files/large/{nom_(sources(t)[str(q[1])])}.jpg")
    dire(n, 'couvertures')
def vrac():
    J = json.load(open(os.path.join(MONTAGE, 'salle.json'), encoding='utf-8')); C = lire(DATA, 'clippings.json')['titres']; de = {q[1]: t for t, l in C.items() for q in l}; L = sorted((o['une'], o['k']) for o in J['objets'] if 'une' in o and o['g'] == 'journal')
    for _, k in L: n = int(k[-7:]); garder('coupures', k + '.jpg', f"{SITE}/files/large/{nom_(sources(de[n])[str(n)])}.jpg")
    dire(len(L), 'coupures en vrac')

# Deux photographies sont, dans la collection, chacune sous la notice de l'autre : le titre et la date imprimés sur le disque le disent. Elles retrouvent ici la leur ; quand la collection les aura échangées, cette ligne ne changera plus rien.
RENDUES = {'6cbbfbd19043162fd8aea6e21992397ad40c32b4': 15889, '9b21905b1939b48ab968c1eab02a3d6b9421612a': 15879}
def pochettes():
    """La pochette d'un enregistrement est la première image de sa notice ; le reste est un film, ou une transcription."""
    ids = [d[0] for d in lire(DATA, 'coins.json')['dvd']]; X = json.loads(octets(f'{SITE}/api/items?per_page=100&' + '&'.join(f'id[]={i}' for i in ids))); M = {x['o:id']: [m['o:id'] for m in x.get('o:media') or []] for x in X}; P = {}
    R = {m['o:id']: m for m in json.loads(octets(f'{SITE}/api/media?per_page=100&' + '&'.join(f'id[]={v[0]}' for v in M.values() if v)))}   # la première de chaque notice suffit
    for i in ids:
        m = R.get((M.get(i) or [0])[0]) or {}; u = (m.get('thumbnail_display_urls') or {}).get('large') or ''
        if m.get('o:is_public') and (m.get('o:media_type') or '').startswith('image') and '/files/large/' in u: h = u.rsplit('/', 1)[-1].split('.')[0]; i = RENDUES.get(h, i); garder('pochettes', f'{i}.jpg', u); P[i] = {'m': m['o:id'], 'h': h, 'forme': forme(open(os.path.join(MONTAGE, 'pochettes', f'{i}.jpg'), 'rb').read()), 'rabat': rabat(Image.open(os.path.join(MONTAGE, 'pochettes', f'{i}.jpg')))[0]}
    json.dump(P, open(os.path.join(MONTAGE, 'pochettes.json'), 'w', encoding='utf-8', newline='\n'), indent=1); dire(len(P), 'pochettes, pour', len(ids), 'enregistrements ; sans pochette :', [i for i in ids if i not in P])

def adresses(par=50):
    """Les images de chaque document, dans l'ordre de sa notice. Une coupure qui court sur deux pages en a deux."""
    C, I = lire(DATA, 'clippings.json')['titres'], lire(DATA, 'issues.json')['titres']; ids = [q[0] for l in C.values() for q in l if q[9]] + [q[0] for l in I.values() for q in l if q[7]]; f = os.path.join(MONTAGE, 'notices.json'); N = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {'items': {}, 'media': {}}
    ecrire = lambda: json.dump(N, open(f, 'w', encoding='utf-8', newline='\n'), separators=(',', ':'))
    manque = [i for i in ids if str(i) not in N['items']]; dire(len(ids), 'documents,', len(manque), 'notices à lire')
    for a in range(0, len(manque), par):
        for x in json.loads(octets(f'{SITE}/api/items?per_page={par}&' + '&'.join(f'id[]={i}' for i in manque[a:a + par]))): N['items'][str(x['o:id'])] = [m['o:id'] for m in x.get('o:media') or []]
        if a // par % 10 == 9: ecrire(); dire(a + par, 'notices')
    ecrire(); med = [m for v in N['items'].values() for m in v]; manque = [m for m in med if str(m) not in N['media']]; dire(len(med), 'images,', len(manque), 'à situer'); par *= 2
    for a in range(0, len(manque), par):
        for x in json.loads(octets(f'{SITE}/api/media?per_page={par}&' + '&'.join(f'id[]={i}' for i in manque[a:a + par]))):
            u = (x.get('thumbnail_display_urls') or {}).get('large') or ''; N['media'][str(x['o:id'])] = [u.rsplit('/', 1)[-1].split('.')[0] if '/files/large/' in u else '', x.get('o:media_type') or '', bool(x.get('o:is_public', True))]
        if a // par % 10 == 9: ecrire(); dire(a + par, 'images')
    ecrire(); dire('écrit', f)

def pieces(N, i):
    """Les images d'un document, page par page. Son PDF les répète : il ne sert que s'il n'y a rien d'autre."""
    L = [(m, *N['media'][str(m)]) for m in N['items'].get(str(i), [])]; L = [q for q in L if q[1]]; v = [q for q in L if q[2].startswith('image')]; return [(m, h) for m, h, *_ in v or L[:1]]
def forme(b):
    """Largeur et hauteur d'un JPEG : on saute de segment en segment jusqu'à celui qui les dit."""
    i = 2
    while i + 9 < len(b) and b[i] == 0xff:
        if 0xc0 <= b[i + 1] <= 0xcf and b[i + 1] not in (0xc4, 0xc8, 0xcc): return [b[i + 7] << 8 | b[i + 8], b[i + 5] << 8 | b[i + 6]]
        i += 2 + (b[i + 2] << 8 | b[i + 3])
def formes(n=256, L=None):
    """Une seule connexion, une demande après l'autre. Une image dont l'en-tête est plus long se redemande ensuite, en plus grand."""
    N = lire(MONTAGE, 'notices.json'); f = os.path.join(MONTAGE, 'formes.json'); F = json.load(open(f)) if os.path.exists(f) else {}; C = lire(DATA, 'clippings.json')['titres']; L = [h for h in L or [h for l in C.values() for q in l if q[9] for _, h in pieces(N, q[0])] if not F.get(h)]; dire(len(L), 'images à mesurer'); c = None
    for k, h in enumerate(L):
        for essai in range(5):
            try:
                if c is None: c = http.client.HTTPSConnection('islam.zmo.de', timeout=40)
                c.request('GET', f'/files/large/{h}.jpg', headers={'User-Agent': 'Mozilla/5.0', 'Range': f'bytes=0-{n - 1}'}); r = c.getresponse(); b = r.read()
                if r.status in (200, 206): F[h] = forme(b); break
                dire(h, r.status); F[h] = None; break
            except (OSError, http.client.HTTPException): c and c.close(); c = None; time.sleep((2, 6, 15, 30, 60)[essai])
        else: raise SystemExit('le site ne répond plus : relancer plus tard')
        if k % 500 == 499: json.dump(F, open(f, 'w')); dire(k + 1, 'formes')
    json.dump(F, open(f, 'w')); k = sum(v is None for v in F.values()); dire(len(F), 'formes, dont', k, 'inconnues')
    if k and n < 60000: formes(65536, L)
def couvertures():
    """La forme de chaque couverture publique. Un numéro qui n'a pas celle de son titre porte sa propre hauteur, en onzième position de data/issues.json."""
    p = os.path.join(DATA, 'issues.json'); N, J = lire(MONTAGE, 'notices.json'), json.load(open(p, encoding='utf-8')); V = {q[0]: P[0][1] for l in J['titres'].values() for q in l if q[7] for P in [pieces(N, q[0])] if P}; formes(256, list(V.values())); F = lire(MONTAGE, 'formes.json'); n = 0
    for t, _, _, l, h, _ in PERIODIQUES:
        for q in J['titres'][t]:
            del q[10:]; w, v = F.get(V.get(q[0])) or (l, h)
            if abs(v * l / w / h - 1) > .02 and 1 < v / w < 1.75: q += [''] * (10 - len(q)) + [round(v * l / w, 1)]; n += 1
            elif q[9:] == ['']: del q[9:]
    ecrire_lignes(p, J, True); dire(n, 'numéros ont leur propre hauteur, sur', len(V))
def sources_():
    """Écrit où sont les images, titre par titre, et la forme de chaque morceau de coupure.
    La taille imprimée n'est pas connue : on suppose qu'un morceau remplit la largeur (25,6 cm) ou la hauteur (35 cm) utile d'une page de 29 × 41."""
    N, F = lire(MONTAGE, 'notices.json'), json.load(open(os.path.join(MONTAGE, 'formes.json'))); p = os.path.join(DATA, 'clippings.json'); C, I = json.load(open(p, encoding='utf-8')), lire(DATA, 'issues.json')['titres']; octets_ = n = perdues = 0
    for t, l in C['titres'].items():
        S = {}
        for q in l:
            if not q[9]: continue
            P = pieces(N, q[0]); petit = q[9][0][3:] if isinstance(q[9], list) else []
            if not P: q[9] = 0; perdues += 1; continue
            S[q[1]] = {str(k + 1): {'m': m, 'h': h} for k, (m, h) in enumerate(P)}; q[9] = []; n += len(P)
            for k, (m, h) in enumerate(P): w, v = F.get(h) or (20, 18); e = min(25.6 / w, 35 / v); q[9].append([k + 1, round(w * e, 1), round(v * e, 1)])
            q[9][0] += petit
        if S: octets_ += ecrire_lignes(os.path.join(DATA, 'sources', t + '.json'), S)
    ecrire_lignes(p, C, True)
    for t, l in I.items():
        S = {}
        for q in l:
            P = pieces(N, q[0]) if q[7] else []
            if P: S[q[1]] = {'m': P[0][0], 'h': P[0][1], 'telle': True}
        if S: octets_ += ecrire_lignes(os.path.join(DATA, 'sources', t + '.json'), S)
    dire(n, 'morceaux de coupures,', perdues, 'coupures sans image après tout,', octets_ // 1024, 'Ko')

if __name__ == '__main__':
    for q in sys.argv[1:] or ('logos', 'adresses', 'couvertures', 'unes', 'vrac', 'pochettes', 'formes', 'sources_'): globals()[q]()
