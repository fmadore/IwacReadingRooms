"""De la salle assemblée aux fichiers de la page : trier, cuire la lumière, serrer.
   python cuire.py jour nuit [--essai] [--relire] [--par-source]        après python matieres.py, python salle.py et cargo build --release (dans lumiere/)
   --essai      : une lumière grossière, en deux minutes. --relire : refaire les fichiers sans recalculer la lumière.
   --par-source : le soir, chaque lampe est calculée à part, en blanc, puis mêlée aux autres. On règle ensuite forces et couleurs sans rien recalculer."""
import sys, os, json, struct, subprocess, zlib, time
import numpy as np
from PIL import Image
from geo import MATIERES, NUM, unit
from sondes import deterrer
from chemins import ICI, DATA, IMG, LOCAL
W, EXE = LOCAL, os.path.join(ICI, 'lumiere', 'target', 'release', 'lumiere' + ('.exe' if os.name == 'nt' else '')); ESSAI = '--essai' in sys.argv; QUAND = [a for a in sys.argv[1:] if a in ('jour', 'nuit')]; F32 = np.float32; T0 = time.time()
dire = lambda *a: print(f'{time.time() - T0:5.1f} s ', *a, flush=True)
D = np.load(W + '/salle.npz'); J = json.load(open(W + '/salle.json', encoding='utf-8')); MJ = json.load(open(DATA + '/matieres.json')); ARR = json.load(open(DATA + '/stops.json'))
P, N, UV, F, M, T, U, O = (D[k] for k in ('P', 'N', 'UV', 'F', 'M', 'T', 'U', 'O')); X0, X1, Z0, Z1, HAUT = J['piece']
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

# ---- monde vu par le calculateur
def albedo():
    a = np.zeros((len(MATIERES), 3))
    for i, n in enumerate(MATIERES):
        q = MJ[n]; a[i] = q.get('moyenne', q['couleur'])   # moyenne : ce que renvoie une image que le calculateur ne lit pas
        if q['image']: a[i] *= lin(np.asarray(Image.open(f"{W}/mat/{q['image']}.png").convert('RGB').resize((64, 64), Image.BOX), float) / 255).mean((0, 1))
    return a * .62 + (a @ [.2126, .7152, .0722])[:, None] * .38   # les rebonds sur l'acajou et le carton ne doivent pas tout teindre en orange
ALB = albedo(); OF = O[F[:, 0]]; hors = np.isin(M, [NUM[n] for n in ('dehors', 'tube', 'ruban', 'craie')]); genre = np.where(M == NUM['verre'], 1, np.where(M == NUM['bleu'], 2, 0)); alb = np.clip(ALB[M] * T[F].mean(1), 0, .86)
sol_ = np.array(J['soleil']); fo, dr = J['fenetres']['fond'], J['fenetres']['droite']
# le soir : le néon de l'entrée, froid et un peu ingrat, un autre derrière soi ; ceux du fond sont éteints, et la lampe de la table devient le but. Dehors, une lueur de rue.
SOIR = {'entree': ((.80, .97, 1.08), 3.5), 'porte': ((.84, .98, 1.06), 1.8), 'travees': ((.86, .99, 1.02), 2.6), 'lampe': ((1.0, .62, .31), 86), 'mur': ((1.0, .64, .32), 37), 'rue': ((1.0, .70, .40), .03)}
SOIR.update({k: (tuple(c), f) for k, (c, f) in json.loads(os.environ.get('SOIR', '{}')).items()})   # essayer un autre dosage sans toucher au fichier : SOIR='{"entree": [[0.91, 1, 0.985], 4]}'
def sources(q, seule=None):
    R = lambda o, u, v, n, l, c: [*o, *u, *v, *n, *l, c]; fen = lambda k, c=((.80, .93, 1.08), (.84, .93, 1.03)): [R((fo['x'][0], fo['y'][0], Z0 + .3), (fo['x'][1] - fo['x'][0], 0, 0), (0, fo['y'][1] - fo['y'][0], 0), (0, 0, 1), np.array(c[0]) * k, 1), R((X1 - .3, dr['y'][0], dr['z'][0]), (0, 0, dr['z'][1] - dr['z'][0]), (0, dr['y'][1] - dr['y'][0], 0), (-1, 0, 0), np.array(c[1]) * k, 1)]
    lx, ly, lz = J['lampe']; lampe = lambda k, c=(1.0, .70, .38): [R((lx - 6, ly - 9.5, lz - 6), (12, 0, 0), (0, 0, 12), (0, -1, 0), np.array(c) * k, 0)]   # la lampe reste allumée en plein jour : la table est dans l'ombre de la fenêtre
    neon = lambda z, k, c=(1.0, .93, .78): [R((-23, HAUT - 9.2, z - 61), (6, 0, 0), (0, 0, 122), (0, -1, 0), np.array(c) * k, 0)]
    mur = lambda k, c: [R((lx - 5 * .835, ly - 13.5, lz + 5 * .55), (10 * .835, 0, -10 * .55), (0, 4, 0), (-.55, 0, -.835), np.array(c) * k, 0)]   # ce que l'ampoule envoie de côté, sous le bord de l'abat-jour : le mur et la fenêtre
    if q == 'jour': return fen(.70) + neon(-300, 4.2) + lampe(15), np.array([1.0, .73, .46]) * 2.1   # le jour, seul le néon des travées reste allumé : elles ne voient pas la fenêtre
    faire = {'entree': lambda c, k: neon(-60, k, c), 'porte': lambda c, k: neon(180, k, c), 'travees': lambda c, k: neon(-300, k, c), 'lampe': lambda c, k: lampe(k, c), 'mur': lambda c, k: mur(k, c), 'rue': lambda c, k: fen(k, (c, c))}
    if seule: return faire[seule]((1, 1, 1), 1), np.zeros(3)
    return [x for n, (c, k) in SOIR.items() for x in faire[n](c, k)], np.zeros(3)
def marche(pas=5, y0=5, y1=168):
    """Où l'on peut se tenir : pour chaque case du sol, la distance en centimètres au premier obstacle."""
    nx, nz = int((X1 - X0) / pas), int((Z1 - Z0) / pas); plein = np.zeros((nz, nx), bool); q = P[F[(OF >= 0) & ~hors]]; q = q[(q[..., 1].max(1) > y0) & (q[..., 1].min(1) < y1)]; lg = np.maximum.reduce([np.linalg.norm(q[:, i] - q[:, (i + 1) % 3], axis=1) for i in range(3)]); n = np.clip(np.ceil(lg / 3), 1, 90).astype(int)
    for k in np.unique(n):
        t = q[n == k]; a, b = np.meshgrid(np.arange(k + 1) / k, np.arange(k + 1) / k); m = a + b <= 1.0001; a, b = a[m], b[m]; p = t[:, 0, None] * (1 - a - b)[None, :, None] + t[:, 1, None] * a[None, :, None] + t[:, 2, None] * b[None, :, None]; p = p[(p[..., 1] > y0) & (p[..., 1] < y1)]
        plein[np.clip(((p[:, 2] - Z0) / pas).astype(int), 0, nz - 1), np.clip(((p[:, 0] - X0) / pas).astype(int), 0, nx - 1)] = True
    x, z = X0 + (np.arange(nx) + .5) * pas, Z0 + (np.arange(nz) + .5) * pas; ob = np.stack([x[np.nonzero(plein)[1]], z[np.nonzero(plein)[0]]], 1); gx, gz = np.meshgrid(x, z); d = np.minimum(np.minimum(gx - X0, X1 - gx), np.minimum(gz - Z0, Z1 - gz))
    for i in range(nz): e = np.hypot(x[:, None] - ob[None, :, 0], z[i] - ob[None, :, 1]).min(1) - pas * .5; d[i] = np.minimum(d[i], e)
    return dict(x=X0, z=Z0, pas=pas, nx=nx, nz=nz), np.clip(np.round(d), 0, 255).astype(np.uint8)
MARCHE, LIBRE = marche(); YEUX = marche(y0=104, y1=176)[1]; CORPS = 20   # YEUX : ce qui gêne un regard qui passe au-dessus des piles
def joignable(d, x, z):
    """Les cases que l'on atteint à pied depuis la porte."""
    ok = d >= CORPS; m = np.zeros_like(ok); m[int((z - Z0) / 5), int((x - X0) / 5)] = True; assert (m & ok).any(), 'on naît dans un obstacle'
    while True:
        q = np.pad(m, 1); n = (q[1:-1, 1:-1] | q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ok
        if (n == m).all(): return m
        m = n
PIED = joignable(LIBRE, ARR['salle']['oeil'][0], ARR['salle']['oeil'][2]); dire('on marche sur', round(PIED.sum() * 25 / 1e4, 1), 'm²')
for k_, v_ in ARR.items(): i_, j_ = int((v_['oeil'][2] - Z0) / 5), int((v_['oeil'][0] - X0) / 5); dire('  arrêt', k_, 'à', int(LIBRE[i_, j_]), 'cm du premier obstacle', '' if PIED[i_, j_] else '— HORS DU PARCOURS')
def yeux():
    r = np.random.default_rng(1); o = []; A = {k: (np.array(v['oeil'], float), np.array(v['vise'], float)) for k, v in ARR.items()}; voir = lambda e, v, c, j: [o.append((*q, *unit(np.array(v) - q), c)) for q in [e + r.normal(0, 1, 3) * [9, 6, 9] * (i > 0) for i in range(j)]]
    for k, (e, v) in A.items(): voir(e, v, .35, 7)
    for k, (e, v) in A.items():
        for b in ('salle', 'table'):
            if k == b: continue
            for t in np.linspace(.12, .88, 6): f, g = A[b]; d = unit(v - e) * (1 - t) + unit(g - f) * t; q = e * (1 - t) + f * t; voir(q, q + d, .3, 1)
    e = 8 if '--essai' in sys.argv else 5
    for a, i in enumerate(range(3, len(PIED), e)):   # et de partout où l'on peut marcher, dans toutes les directions
        for b, j in enumerate(range(3 + a % 2 * (e // 2), PIED.shape[1], e)):
            if PIED[i, j]: o += [(X0 + (j + .5) * 5, y, Z0 + (i + .5) * 5, 0, 0, -1, -1.1) for y in ((150,) if (a + b) % 3 else (150, 112))]
    dire(len(o), 'points de vue'); o += [(x, -y, z, a, -b, c, k) for x, y, z, a, b, c, k in o]; return o
def ecrire(nom, tri, pts, src, sol, yx=()):
    f = F[tri]; a = [np.array([len(P), len(f), len(pts), len(src), len(yx)], np.uint32).tobytes(), P.astype(F32).tobytes(), f.astype(np.uint32).tobytes(), alb[tri].astype(F32).tobytes(), genre[tri].astype(np.uint32).tobytes(), np.asarray(pts, F32).tobytes(), np.asarray(src, F32).tobytes(), np.asarray([*-sol_, *sol, X1, dr['y'][0], dr['y'][1], dr['z'][0], dr['z'][1]], F32).tobytes(), np.asarray(yx, F32).tobytes()]
    open(nom, 'wb').write(b''.join(a))
RELIRE = '--relire' in sys.argv   # refaire les fichiers de la page sans recalculer la lumière
def lancer(*a):
    if RELIRE and os.path.exists(a[-1]): return
    r = subprocess.run([EXE, *map(str, a)], capture_output=True, text=True); dire(r.stderr.strip().replace('\n', ' | ')); assert r.returncode == 0

# ---- 0. l'ombre étroite de ce qui touche les deux tables : leurs sommets sont trop espacés pour la dessiner
def contacts(k=5, haut=3.2):
    """Une carte par table, k points par centimètre : d'autant plus sombre que l'objet est près du bois. Rend les places : x0, z0, x1, z1, y, puis les mêmes coins dans l'image."""
    from PIL import ImageFilter
    cartes, places = [], []
    for x0, z0, x1, z1, y in ((-212.7, 165.3, -135.3, 286.7, 74.0), (-72.7, -556.7, 102.7, -473.3, 76.0)):
        l, h = round((x1 - x0) * k), round((z1 - z0) * k); im = np.zeros((h, l), F32); q = P[F[~hors & ~np.isin(M, [NUM[n] for n in ('acajou', 'mur', 'sol')])]]
        q = q[(q[..., 1].max(1) > y - .2) & (q[..., 1].min(1) < y + haut) & (q[..., 0].max(1) > x0) & (q[..., 0].min(1) < x1) & (q[..., 2].max(1) > z0) & (q[..., 2].min(1) < z1)]; lg = np.maximum.reduce([np.linalg.norm(q[:, i] - q[:, (i + 1) % 3], axis=1) for i in range(3)]); n = np.clip(np.ceil(lg * k * 1.3), 1, 220).astype(int)
        for m in np.unique(n):
            t = q[n == m]; a, b = np.meshgrid(np.arange(m + 1) / m, np.arange(m + 1) / m); g = a + b <= 1.0001; a, b = a[g], b[g]
            for t in np.array_split(t, max(1, len(t) * len(a) // 4_000_000)):
                p = t[:, 0, None] * (1 - a - b)[None, :, None] + t[:, 1, None] * a[None, :, None] + t[:, 2, None] * b[None, :, None]; p = p.reshape(-1, 3); d = p[:, 1] - y; g = (d > -.2) & (d < haut) & (p[:, 0] >= x0) & (p[:, 0] < x1) & (p[:, 2] >= z0) & (p[:, 2] < z1); p, d = p[g], d[g]
                np.maximum.at(im, (np.minimum(((p[:, 2] - z0) * k).astype(int), h - 1), np.minimum(((p[:, 0] - x0) * k).astype(int), l - 1)), np.exp(-np.maximum(d, 0) / .9).astype(F32))
        g = Image.fromarray(np.round(im * 255).astype(np.uint8)); fl = lambda s: np.asarray(g.filter(ImageFilter.GaussianBlur(s * k)), F32) / 255
        cartes.append(np.clip(1.25 * fl(.32) + .62 * fl(1.3), 0, 1)); places.append([x0, z0, x1, z1, y, l, h])
    L, HT = sum(q[5] for q in places), max(q[6] for q in places); im = np.zeros((HT, L), F32); x = 0; o = []
    for c, (x0, z0, x1, z1, y, l, h) in zip(cartes, places): im[:h, x:x + l] = c; o.append([x0, z0, x1, z1, y, *(round(v, 5) for v in (x / L, 0, (x + l) / L, h / HT))]); x += l
    Image.fromarray(np.round(im * 255).astype(np.uint8)).save(IMG + '/contacts.webp', quality=78, method=6); dire('contacts.webp', L, 'x', HT, os.path.getsize(IMG + '/contacts.webp') // 1024, 'Ko'); return o
J['contacts'] = contacts()

# ---- 1. ce que les caméras voient, les objets à prendre étant absents
fixe = (OF <= 0) & ~hors; ecrire(W + '/m.bin', fixe, np.zeros((0, 6)), [], np.zeros(3), yeux()); lancer('voir', W + '/m.bin', W + '/vus.bin'); vus = np.zeros(len(F), bool); vus[fixe] = np.fromfile(W + '/vus.bin', np.uint8) > 0
# ce qui touche une face vue, et tout ce qui ferme la pièce : sinon on voit le mur à travers le fond d'un meuble
cle = np.unique(np.round(P * 20).astype(np.int64) @ np.array([1, 1 << 20, 1 << 40]), return_inverse=True)[1]; pres = np.zeros(cle.max() + 1, bool); pres[cle[F[vus]].ravel()] = True; est = lambda *l: np.isin(M, [NUM[n] for n in l])
vus |= fixe & (est('acajou', 'mur', 'sol') | (pres[cle[F]].any(1) & est('metal', 'toile', 'cuir', 'marbre', 'carton', 'vinyle', 'imprime')))
garde = (vus | (OF > 0) | hors) & (OF >= 0) & (M != NUM['dehors']); dire('triangles gardés', garde.sum(), 'sur', len(F))

# ---- 2. géométrie serrée : par matière, puis par objet
o = np.lexsort((OF[garde], M[garde])); f = F[garde][o]; mt = M[garde][o]; vu, inv = np.unique(f.ravel(), return_index=True); ordre = vu[np.argsort(inv)]; nouv = np.full(len(P), -1); nouv[ordre] = np.arange(len(ordre)); f = nouv[f]; p, n, uv, te, us, ob = P[ordre], N[ordre], UV[ordre], T[ordre], U[ordre], O[ordre]; dire(len(p), 'sommets,', len(f), 'triangles')
matv = np.zeros(len(p), int); matv[f.ravel()] = np.repeat(mt, 3)

# ---- 3. points à éclairer : sommets, puis murs et sol en images, puis sondes de la table
def grille(o, u, v, n, l, h): a, b = np.meshgrid((np.arange(l) + .5) / l, (np.arange(h) + .5) / h); q = np.array(o, float) + a.ravel()[:, None] * np.array(u, float) + b.ravel()[:, None] * np.array(v, float); return np.hstack([q, np.tile(n, (len(q), 1))])
k = 3 if ESSAI else 1; L, PR = X1 - X0, Z1 - Z0; PANS = [('sol', (X0, 0, Z0), (L, 0, 0), (0, 0, PR), (0, 1, 0), L // k, PR // k), ('plafond', (X0, HAUT, Z0), (L, 0, 0), (0, 0, PR), (0, -1, 0), L // 4, PR // 4), ('gauche', (X0, 0, Z0), (0, 0, PR), (0, HAUT, 0), (1, 0, 0), PR // 4, HAUT // 4), ('droite', (X1, 0, Z0), (0, 0, PR), (0, HAUT, 0), (-1, 0, 0), PR // 4, HAUT // 4), ('fond', (X0, 0, Z0), (L, 0, 0), (0, HAUT, 0), (0, 0, 1), L // 4, HAUT // 4), ('devant', (X0, 0, Z1), (L, 0, 0), (0, HAUT, 0), (0, 0, -1), L // 4, HAUT // 4)]
SX, SY, SZ = [-70, -30, 10, 50, 92], [79, 92, 110, 134], [-556, -532, -508, -484, -458]; axes = np.vstack([np.eye(3), -np.eye(3)]); sondes = np.array([(x, y, z, *a) for x in SX for y in SY for z in SZ for a in axes])
pts = np.vstack([np.hstack([p, unit(n)])] + [grille(*q[1:]) for q in PANS] + [sondes]); dire(len(pts), 'points')
adj = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); adj = np.vstack([adj, adj[:, ::-1]]); adj = adj[(n[adj[:, 0]] * n[adj[:, 1]]).sum(1) > .86]; lg = np.linalg.norm(p[adj[:, 0]] - p[adj[:, 1]], axis=1); pa = 1 / (lg + 1.5)
def etaler(e, bon, tours, lissage):
    """Remplit les sommets cachés d'après leurs voisins, puis lisse un peu le grain."""
    e = e.copy(); w = bon.astype(float); e[~bon] = 0
    for _ in range(tours):
        s = np.zeros_like(e); q = np.zeros(len(e)); a = pa * w[adj[:, 1]]; np.add.at(q, adj[:, 0], a)
        for c in range(e.shape[1]): s[:, c] = np.bincount(adj[:, 0], a * e[adj[:, 1], c], len(e))
        m = ~bon & (q > 0); e[m] = s[m] / q[m, None]; w[m] = .5
    for _ in range(lissage):
        a = pa * 1.0; q = np.bincount(adj[:, 0], a, len(e)); s = np.stack([np.bincount(adj[:, 0], a * e[adj[:, 1], c], len(e)) for c in range(e.shape[1])], 1); m = q > 0; e[m] = e[m] * .55 + .45 * s[m] / q[m, None]
    return e
def oct(v):
    v = v / np.maximum(np.abs(v).sum(1, keepdims=True), 1e-9); q = v[:, :2].copy(); b = v[:, 2] < 0; s = np.where(q >= 0, 1.0, -1.0); q[b] = ((1 - np.abs(v[:, 1::-1])) * s)[b]; return q
B0, B1 = -10.0, 3.0; coder = lambda x: np.clip((np.log2(np.maximum(x, 2.0 ** B0)) - B0) / (B1 - B0) * 255 + .5, 0, 255).astype(np.uint8)
def lisser(a, k=1):
    for _ in range(k): q = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge'); a = (q[1:-1, 1:-1] * 4 + (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) * 2 + q[:-2, :-2] + q[2:, 2:] + q[:-2, 2:] + q[2:, :-2]) / 16
    return a
CLAIR = np.array([.3, .59, .11])
def filtrer(a, s, large):
    """Ôte le grain d'un pan sans effacer les ombres : moyenne des voisins de clarté proche ; la couleur, elle, s'étale plus largement."""
    def tour(a, s, ton):
        r = int(np.ceil(s * 2.2)); g = np.log2(np.maximum(lisser(a, 1) @ CLAIR, 1e-5)); h, l = g.shape; o = np.zeros_like(a); w = np.zeros((h, l)); A = np.pad(a, ((r, r), (r, r), (0, 0)), mode='edge'); G = np.pad(g, r, mode='edge')
        for i in range(-r, r + 1):
            for j in range(-r, r + 1):
                if i * i + j * j > r * r: continue
                k = np.exp(-(i * i + j * j) / (2 * s * s)) * np.exp(-((G[r + i:r + i + h, r + j:r + j + l] - g) / ton) ** 2); o += A[r + i:r + i + h, r + j:r + j + l] * k[..., None]; w += k
        return o / w[..., None]
    v = np.stack([np.pad(a @ CLAIR, 2, mode='edge')[2 + i:2 + i + a.shape[0], 2 + j:2 + j + a.shape[1]] for i in range(-2, 3) for j in range(-2, 3)]); a = a * np.minimum(1, 1.5 * np.median(v, 0) / np.maximum(a @ CLAIR, 1e-6))[..., None]   # un point qui a touché la lampe par hasard
    a = tour(tour(a, s, .5), s, .32); c = tour(a, large, 1.6); return c / np.maximum(c @ CLAIR, 1e-9)[..., None] * (a @ CLAIR)[..., None]
def adoucir(r, tours=3):
    """La même chose pour les sommets : ni point brûlé, ni tache de couleur isolée."""
    a, b = adj[:, 0], adj[:, 1]; q = np.bincount(a, pa, len(r)); ok = q > 0; q = np.maximum(q, 1e-9); l = np.maximum(r[:, :3] @ CLAIR, 1e-7); m = np.where(ok, np.bincount(a, pa * l[b], len(r)) / q, l); k = np.minimum(1, 1.7 * m / l); r = r * k[:, None]; l = l * k; c = r[:, :3].copy()
    for _ in range(tours): s = np.stack([np.bincount(a, pa * c[b, j], len(r)) for j in range(3)], 1) / q[:, None]; c[ok] = c[ok] * .4 + s[ok] * .6
    r[:, :3] = c / np.maximum(c @ CLAIR, 1e-9)[:, None] * l[:, None]; return r
TAIL = {}
def image(octets, large=4096):
    """Des octets, rangés dans une image grise sans perte : une page partagée ne sert que des types de fichiers connus, et un .bin n'en est pas un."""
    a = np.frombuffer(octets, np.uint8); h = -(-len(a) // large); a = np.pad(a, (0, h * large - len(a))).reshape(h, large); bloc = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + bloc(b'IHDR', struct.pack('>2I5B', large, h, 8, 0, 0, 0, 0)) + bloc(b'IDAT', zlib.compress(np.pad(a, ((0, 0), (1, 0))).tobytes(), 9)) + bloc(b'IEND', b'')
def paquet(nom, tabs):
    """Tableaux entiers → différences entre voisins, octets séparés, puis compression."""
    o, t, d = [], [], 0
    for cle, a in tabs:
        a = np.asarray(a); a = a.reshape(len(a), -1)
        for c in range(a.shape[1]):
            u = a[:, c].astype(np.int64); q = np.diff(u, prepend=0)
            if a.dtype == np.uint8: b = (q & 255).astype(np.uint8).tobytes(); g = 1
            else: q = ((q << 1) ^ (q >> 63)) & 0xFFFFFFFF; g = 2 if q.max() < 65536 else 3; b = b''.join(((q >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(g))
            t.append([cle, c, len(u), g, int(a.dtype != np.uint8)]); o.append(b)
    r = image(b''.join(o)); open(f'{DATA}/{nom}.png', 'wb').write(r); TAIL[nom] = len(r); return t

for q in QUAND:
    FINESSE = 48 if ESSAI else 324; lire = lambda n: np.fromfile(W + f'/{n}.lum', F32).reshape(-1, 7).astype(float); d = 0
    if q == 'nuit' and '--par-source' in sys.argv:
        e = 0
        for nom_, (coul_, force_) in SOIR.items():
            if not os.path.exists(W + f'/nuit-{nom_}.lum') or os.path.getmtime(W + f'/nuit-{nom_}.lum') < os.path.getmtime(W + '/salle.npz'):   # la salle a changé depuis : cette lumière n'est plus la sienne
                s, ls = sources(q, nom_); ecrire(W + '/m.bin', ~hors, pts, s, ls); lancer('cuire', W + '/m.bin', FINESSE, W + f'/nuit-{nom_}.lum')
            seule_ = lire(f'nuit-{nom_}'); coul_ = np.array(coul_) * force_; e = e + np.hstack([seule_[:, :3] * coul_, seule_[:, 3:6] * (coul_ @ [.3, .59, .11]), seule_[:, 6:] / len(SOIR)])
    else: s, ls = sources(q); ecrire(W + '/m.bin', ~hors, pts, s, ls); lancer('cuire', W + '/m.bin', FINESSE, W + f'/{q}.lum'); e = lire(q)
    # un peu de lumière partout : ce que donneraient les rebonds que l'on n'a pas suivis. Sans elle, un coin d'ombre vire au brun brûlé.
    pan = e[len(p):]; pan = pan[pan[:, 6] < .42][:, :3]; moy = pan.mean(0); fond = (.08 if q == 'nuit' else .11) * np.percentile(pan @ CLAIR, 75) * (.5 + .5 * moy / (moy @ CLAIR)); dire(q, 'lumière de fond', np.round(fond, 5).tolist())
    v = e[:len(p)]; d += len(p); bon = v[:, 6] < .42; r = adoucir(etaler(v[:, :6], bon, 14, 2 if ESSAI else 1)); lu = r[:, :3] @ [.3, .59, .11]; dl = np.linalg.norm(r[:, 3:6], axis=1); conc = np.clip(dl / np.maximum(lu * 2.2, 1e-6), 0, 1); g = np.hstack([coder(r[:, :3] + fond), (conc[:, None] * 255 + .5).astype(np.uint8), np.clip(oct(r[:, 3:6]) * 127.5 + 127.5 + .5, 0, 255).astype(np.uint8)]); tl = paquet('lumiere-' + q, [('lum', g)])
    ims = []
    for (nom, *_, l, h) in PANS: a = e[d:d + l * h].reshape(h, l, 7); d += l * h; c = a[..., 6:] > .42; a = a[..., :3]; b = np.where(c, 0, a); w = np.where(c, 0., 1.); 
    d = len(p); sorties = {}
    for (nom, *_, l, h) in PANS:
        a = e[d:d + l * h].reshape(h, l, 7); d += l * h; w = (a[..., 6:] < .42).astype(float); c = a[..., :3] * w
        for _ in range(24): m = w[..., 0] == 0; c2, w2 = lisser(c), lisser(w); c[m] = (c2 / np.maximum(w2, 1e-9))[m]; w[m] = (w2[m] > 0)
        sorties[nom] = filtrer(c, *((2.4, 6) if nom != 'sol' else (1.2, 4) if ESSAI else (2.6, 9)))
    Image.fromarray(coder(sorties['sol'] + fond)).save(f'{IMG}/lumiere-sol-{q}.webp', quality=97, method=6); l4, h4 = L // 4, HAUT // 4; pl4 = PR // 4; at = np.zeros((h4 * 3 + l4, pl4, 3)); at[:h4] = sorties['gauche']; at[h4:2 * h4] = sorties['droite']; at[2 * h4:3 * h4, :l4] = sorties['fond']; at[2 * h4:3 * h4, 100:100 + l4] = sorties['devant']; at[3 * h4:] = sorties['plafond'].transpose(1, 0, 2); Image.fromarray(coder(at + fond)).save(f'{IMG}/lumiere-murs-{q}.webp', lossless=True, quality=100, method=6)   # sans perte : en blocs, un mur lisse se couvre de carrés
    J['sondes'] = J.get('sondes', dict(x=SX, y=SY, z=SZ)); J['sondes'][q] = deterrer(e[d:, :3], (len(SX), len(SY), len(SZ)))[0]; dire(q, 'écrit :', TAIL['lumiere-' + q] // 1024, 'Ko,', os.path.getsize(f'{IMG}/lumiere-sol-{q}.webp') // 1024, '+', os.path.getsize(f'{IMG}/lumiere-murs-{q}.webp') // 1024, 'Ko')

# ---- 4. fichiers de la page
autre = json.load(open(DATA + '/salle.json', encoding='utf-8')) if os.path.exists(DATA + '/salle.json') else {}   # une seule lumière refaite : l'autre reste celle de la page, si les sommets sont les mêmes
for q in {'jour', 'nuit'} - set(QUAND) & set(autre.get('sondes', {})): assert autre['nv'] == len(p), f'la salle a changé : recalculer aussi « {q} »'; J.setdefault('sondes', dict(x=SX, y=SY, z=SZ))[q] = autre['sondes'][q]
org = np.array([X0 - 60, -10, Z0 - 60.0]); ech = 960 / 65535; tex = np.isin(matv, [NUM['texte'], NUM['une'], NUM['craie'], NUM['couverture']]); tl_ = np.array([MJ[MATIERES[i]]['taille'] for i in range(len(MATIERES))], float)
uvc = uv.astype(float); per = tl_[matv]; 
for i in np.unique(ob * 64 + matv): k_ = (ob * 64 + matv == i) & ~tex; uvc[k_] -= np.floor(uvc[k_].min(0) / per[k_][0]) * per[k_][0] if k_.any() else 0
eu = np.where(tex, 1 / 500, .02)[:, None]; assert uv[tex].max() < 131, 'trop de textes pour deux octets'; uq = np.clip(np.round((uvc - np.where(tex[:, None], 0, uvc.min(0))) / eu), 0, 65535) if False else np.round(uvc / eu); dire('uv de', uq.min(), 'à', uq.max()); uq = np.clip(uq, 0, 65535)
hw = np.maximum.accumulate(np.concatenate([[-1], f.ravel()[:-1]])); idx = (hw + 1 - f.ravel()).astype(np.int64)
tabs = [('pos', np.round((p - org) / ech).astype(np.int32)), ('nor', np.round(oct(unit(n)) * 2047).astype(np.int32)), ('uv', uq.astype(np.int32)), ('teinte', np.clip(np.sqrt(te / 4.2) * 255 + .5, 0, 255).astype(np.uint8)), ('usure', np.clip(us * 255, 0, 255).astype(np.uint8)), ('objet', ob.astype(np.int32)), ('idx', idx.astype(np.int32)), ('marche', LIBRE.ravel()), ('yeux', YEUX.ravel())]; J['marche'] = {**MARCHE, 'corps': CORPS}
J['tableaux'] = paquet('salle', tabs); J['nv'], J['ni'] = len(p), int(f.size); lots = []; c = np.flatnonzero(np.diff(mt, prepend=-1)); lots = [[MATIERES[mt[a]], int(a * 3), int((b - a) * 3)] for a, b in zip(c, [*c[1:], len(mt)])]; J['lots'] = lots; J['origine'] = org.tolist(); J['echelle'] = ech; J['bits'] = [B0, B1]
json.dump(J['tas'], open(DATA + '/piles.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(J, open(DATA + '/salle.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); dire('salle.png', TAIL['salle'] // 1024, 'Ko, salle.json', os.path.getsize(DATA + '/salle.json') // 1024, 'Ko'); print(lots)
