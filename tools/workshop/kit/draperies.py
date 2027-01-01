"""Ce qui pend, retombe ou se froisse : du kraft et des journaux que Blender laisse tomber pour de vrai.   blender -b --factory-startup -noaudio -P draperies.py [-- noms…]

kraft-drape   : une feuille d'emballage lâchée sur un paquet de 29 × 20,5 cm. L'origine est sur le dessus du paquet : elle convient à toutes les hauteurs.
kraft-nappe   : la même, sur des journaux ouverts à leur taille, 29 × 41 cm. journaux.couvrir pose l'une et l'autre sur une vraie pile.
kraft-langue  : un bout de kraft pris sous une pile, qui pend devant la tablette. L'origine est au bord de la tablette, en haut.
journal-pendu : un journal ouvert à sa taille, à cheval sur un dossier de chaise ou un barreau. L'origine est au milieu du barreau, dessus.
journal-verse : un journal qui dépasse d'une case ou d'une tablette, et dont le bout retombe. L'origine est au bord, en haut.

Rien n'est dessiné à la main : la feuille a une taille, un poids, une raideur, et le reste se calcule. Deux graines donnent deux chutes.
Les journaux posés à plat et les piles n'ont pas besoin de Blender : voir journaux.py.
"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.join(ICI, 'formes')

def obstacle(o, frotte=25):
    c = modif(o, 'COLLISION'); o.collision.thickness_outer = .15; o.collision.thickness_inner = .4; o.collision.cloth_friction = frotte; o.collision.damping = .6; return c
def lacher(o, images=110, poids=.35, raide=14.0, tient=90.0, epingle=None, air=1.5):
    """La feuille tombe jusqu'à ce qu'elle ne bouge plus. raide : de combien elle refuse de se courber ; tient : de combien elle refuse de s'étirer (du papier : beaucoup). epingle : les points qui restent où ils sont."""
    s = bpy.context.scene; m = modif(o, 'CLOTH'); q = m.settings; q.quality = 12; q.mass = poids; q.tension_stiffness = q.compression_stiffness = tient; q.shear_stiffness = tient * .8; q.bending_stiffness = raide; q.tension_damping = q.compression_damping = 12; q.shear_damping = 12; q.bending_damping = 1.2; q.air_damping = air
    c = m.collision_settings; c.collision_quality = 4; c.distance_min = .18; c.use_self_collision = True; c.self_distance_min = .12
    if epingle is not None: g = o.vertex_groups.new(name='tenu'); g.add([int(i) for i in epingle], 1.0, 'REPLACE'); q.vertex_group_mass = 'tenu'; q.pin_stiffness = 1.0
    s.frame_start, s.frame_end = 1, images; m.point_cache.frame_start, m.point_cache.frame_end = 1, images
    for f in range(1, images + 1): s.frame_set(f)
    figer(o); return points(o)

def rangs(G, axe, pas):
    """Les rangs que l'on garde : autant que d'un pas régulier, mais serrés là où la feuille se plie."""
    n = G.shape[axe]; c = np.zeros(n); d = np.linalg.norm(np.diff(G, 2, axis=axe), axis=2).mean(1 - axe); c[1:-1] = d; c = np.convolve(np.pad(c, 1, mode='edge'), [.25, .5, .25], 'valid'); w = .30 * c.max() + c; s = np.concatenate([[0], np.cumsum((w[1:] + w[:-1]) / 2)]); return np.unique(np.r_[0, np.round(np.interp(np.linspace(0, s[-1], (n - 1) // pas + 2), s, np.arange(n))).astype(int), n - 1])

def feuille(P0, nu, nv, f, pas, mat, uv, teinte, sens=(1, -1), use=None, ecart=.05):
    """Des points tombés (grille nu × nv) → une feuille légère, ses deux faces. Elle garde les normales de la chute fine. pas : un point sur combien."""
    G = np.asarray(P0).reshape(nu + 1, nv + 1, 3); N = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    if N[..., 1].mean() < 0: N = -N
    lisse = N.copy()
    for _ in range(2): q = np.pad(lisse, ((1, 1), (1, 1), (0, 0)), mode='edge'); lisse = lisse * .5 + (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) * .125
    N = N * .6 + lisse * .4; N /= np.linalg.norm(N, axis=2, keepdims=True); i, j = (rangs(G, k, pas) for k in (0, 1)); g = G[np.ix_(i, j)]; n = N[np.ix_(i, j)]; a, b = len(i), len(j); o = []
    k = (np.arange(a - 1)[:, None] * b + np.arange(b - 1)[None]).ravel(); F = np.concatenate([np.stack([k, k + b, k + b + 1], 1), np.stack([k, k + b + 1, k + 1], 1)]); p = g.reshape(-1, 3); m = n.reshape(-1, 3); c = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]); F = F if (c * m[F].mean(1)).sum() > 0 else F[:, ::-1]
    U = np.stack([np.repeat(i / nu, b) * uv[0] + uv[2], np.tile(j / nv, a) * uv[1] + uv[3]], 1); w = np.zeros(len(p)) if use is None else use.reshape(nu + 1, nv + 1)[np.ix_(i, j)].ravel()
    for s, t in zip(sens, teinte): o.append(dict(P=p + m * ecart * s * .5, N=m * s, UV=U + (0 if s > 0 else 13.7), F=F if s > 0 else F[:, ::-1], M=np.full(len(F), NUM[mat]), T=np.tile(np.asarray(t, float), (len(p), 1)), U=w))
    return o

def dechire(l, p, nu, nv, g, combien):
    """Une feuille arrachée à la main : ses bords avancent et reculent. Rend les points à plat, et ce qu'il y a d'usé au bord."""
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); x, z = (u - .5) * l, (v - .5) * p; b = bruit(np.stack([x.ravel() * 1.0, 0 * x.ravel(), z.ravel()], 1), 7, g, 3).reshape(nu + 1, nv + 1, 3)
    for k, (cote, ou, d) in enumerate((('g', u, x), ('d', 1 - u, x), ('a', v, z), ('b', 1 - v, z))): f = np.clip(1 - ou * (l if k < 2 else p) / 7, 0, 1) ** 1.3 * combien[k] * np.clip(.45 + b[..., k % 3] * .9, 0, 1.4); d += f * (1 if k in (0, 2) else -1)
    bord = np.exp(-np.minimum(np.minimum(u, 1 - u) * l, np.minimum(v, 1 - v) * p) / .55); return np.stack([x, 0 * x, z], -1).reshape(-1, 3), bord.ravel()

def maillee(P, nu, nv, nom): return objet(nom, P, [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)])
KRAFT = ((.80, .93, 1.16), (.68, .78, .94))   # moins orange que le carton des boîtes : du papier d'emballage qui a pris la lumière

def drape(i, rng):
    """Le paquet est un bloc de 40 cm de haut : ce qui pend ne touche jamais le sol."""
    vider(); g = i + 91.3; l, p = [(47, 36), (56, 40), (39, 45), (50, 33)][i]; nu, nv = int(l / 1.25), int(p / 1.25); P, bord = dechire(l, p, nu, nv, g, rng.uniform(.5, 3.4, 4)); b = bloc(29, 40, 20.5, 1.1, 3, 5); deformer(b, lambda P: P - [0, 20, 0]); obstacle(b)
    a, dx, dz = rng.normal(0, .16), rng.normal(0, 3.2), rng.normal(1.5, 2.4); n = bruit(P, 11, g + 3, 2); P[:, 1] = 1.2 + n[:, 1] * 1.1 + np.abs(bruit(P, 4.2, g + 5, 2)[:, 1]) * .7; c, s = math.cos(a), math.sin(a); P = np.stack([P[:, 0] * c + P[:, 2] * s + dx, P[:, 1], -P[:, 0] * s + P[:, 2] * c + dz], 1)
    o = maillee(P, nu, nv, 'kraft'); Q = lacher(o, 130, .30, [9, 16, 6, 12][i], 70); Q[:, 1] -= .1; garder(f'kraft-drape-{i + 1}', feuille(Q, nu, nv, None, 3, 'carton', (l, p, g * 3 % 40, g * 5 % 40), KRAFT, use=bord * .6), SORTIE, taille=(29, 0, 20.5))

def nappe(i, rng):
    """Une demi-feuille, de travers sur des tabloïds : elle ne couvre jamais tout."""
    vider(); g = i + 93.4; l, p = [(43, 34), (37, 48), (52, 39)][i]; nu, nv = int(l / 1.25), int(p / 1.25); P, bord = dechire(l, p, nu, nv, g, rng.uniform(.4, 3.0, 4)); b = bloc(29, 40, 41, 1.1, 3, 6); deformer(b, lambda P: P - [0, 20, 0]); obstacle(b, 70)
    a, dx, dz = [.14, -.22, .30][i], [-4.5, 5.5, 3.0][i], [9.5, 6.0, -7.0][i]; n = bruit(P, 12, g + 3, 2); P[:, 1] = 1.2 + n[:, 1] * 1.0 + np.abs(bruit(P, 4.4, g + 5, 2)[:, 1]) * .6; c, s = math.cos(a), math.sin(a); P = np.stack([P[:, 0] * c + P[:, 2] * s + dx, P[:, 1], -P[:, 0] * s + P[:, 2] * c + dz], 1)
    au_milieu = np.clip((np.hypot(P[:, 0] - dx * .3, P[:, 2] - dz * .6) - 4) / 6, 0, 1); P[:, 1] = .32 + (P[:, 1] - .32) * au_milieu   # là, elle est posée, et elle ne glisse pas
    o = maillee(P, nu, nv, 'kraft'); Q = lacher(o, 130, .30, [11, 8, 14][i], 70, np.flatnonzero(au_milieu == 0)); Q[:, 1] -= .1; garder(f'kraft-nappe-{i + 1}', feuille(Q, nu, nv, None, 3, 'carton', (l, p, g * 3 % 40, g * 5 % 40), KRAFT, use=bord * .6), SORTIE, taille=(29, 0, 41))

def langue(i, rng):
    """Une bande de papier d'emballage : la moitié est prise sous la pile, l'autre pend, un peu enroulée."""
    vider(); g = i + 95.1; l, p = [(24, 40), (17, 30), (28, 27)][i]; nu, nv = int(l / 1.2), int(p / 1.2); P, bord = dechire(l, p, nu, nv, g, [1.2, 1.4, 0, 5.5]); P[:, 2] += p / 2 - 14; t = bloc(90, 6, 40, .3, 2, 6); deformer(t, lambda P: P + [0, -3, -20]); obstacle(t)
    P[:, 1] = .5 + bruit(P, 9, g + 3, 2)[:, 1] * .5 * np.clip(P[:, 2] / 8, 0, 1); o = maillee(P, nu, nv, 'langue'); tenu = np.flatnonzero(P[:, 2] < -3.5); Q = lacher(o, 120, .30, [20, 12, 26][i], 80, tenu)
    w = np.clip(Q[:, 1] * -.06, 0, 1.6); Q[:, 2] += np.sin(w) * [2.6, 1.2, 3.4][i]; garder(f'kraft-langue-{i + 1}', feuille(Q - [0, .35, 0], nu, nv, None, 3, 'carton', (l, p, g * 3 % 40, g * 5 % 40), KRAFT, use=bord * .6), SORTIE, taille=(l, 0, p))

def cahier(Q, nu, nv, g, fin, ecart=.16, pas=3):
    """Un journal qui pend n'est pas une feuille : trois ou quatre, un peu décalées. Celles du dedans dépassent."""
    o = []; G = Q.reshape(nu + 1, nv + 1, 3); N = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); N = N if N[..., 1].mean() > 0 else -N
    for k in range(fin): glisse = np.gradient(G, axis=1); glisse /= np.maximum(np.linalg.norm(glisse, axis=2, keepdims=True), 1e-9); v = np.linspace(-1, 1, nv + 1)[None, :, None]; q = G - N * ecart * k + glisse * v ** 3 * (.35 * k + .25 * math.sin(k * 2.3 + g)); o += feuille(q.reshape(-1, 3), nu, nv, None, pas, 'imprime', (29, 41, .5 + 30 * ((int(g) + k) % 3), 7.3 * k + g), ((1, 1, 1), (.95, .95, .95)), sens=(1, -1) if k == fin - 1 else (1,), ecart=.03)
    return o

def pendu(i, rng):
    """À cheval sur un dossier rembourré, qui penche en arrière (1), ou sur une barre de 2,4 cm (2) : on l'a posé là pour ne pas perdre la page. Il garde le pli de quand il était plié en deux."""
    vider(); g = i + 97.7; l, p = 29, 41; nu, nv = 24, 34; epais, penche = [(5.8, .16), (2.4, 0)][i]; barre = bloc(60, 34, epais, min(2.4, epais * .42), 5, 3); deformer(barre, lambda P: P - [0, 17, 0] + np.stack([0 * P[:, 0], 0 * P[:, 0], (17 - P[:, 1]) * math.tan(penche)], 1)); obstacle(barre, 60); u, v = np.meshgrid(np.linspace(-.5, .5, nu + 1), np.linspace(-.5, .5, nv + 1), indexing='ij'); d = [3.2, -1.8][i]
    P = np.stack([u * l, 1.0 + 0 * u, v * p + d], -1).reshape(-1, 3); P[:, 1] += bruit(P, 14, g, 2)[:, 1] * .7 - np.abs(P[:, 2]) * .12; o = maillee(P, nu, nv, 'journal'); tenu = np.flatnonzero(np.abs(P[:, 2]) < .7); Q = lacher(o, 140, .5, [34, 24][i], 110, tenu); garder(f'journal-pendu-{i + 1}', cahier(Q - [0, .12, 0], nu, nv, g, 4), SORTIE, taille=(l, 0, 2.4))

def verse(i, rng):
    """On l'a repoussé sans regarder : il est aux deux tiers dans le vide."""
    vider(); g = i + 99.2; l, p = [(29, 41), (20.5, 29)][i]; nu, nv = int(l / 1.2), int(p / 1.2); t = bloc(90, 6, 50, .3, 2, 6); deformer(t, lambda P: P + [0, -3, -25]); obstacle(t); u, v = np.meshgrid(np.linspace(-.5, .5, nu + 1), np.linspace(-.5, .5, nv + 1), indexing='ij'); a = [.16, -.28][i]; x, z = u * l, v * p + [5.5, 3.5][i]
    P = np.stack([x * math.cos(a) + z * math.sin(a), .5 + 0 * x, -x * math.sin(a) + z * math.cos(a)], -1).reshape(-1, 3); P[:, 1] += bruit(P, 12, g, 2)[:, 1] * .35; o = maillee(P, nu, nv, 'journal'); tenu = np.flatnonzero(P[:, 2] < -7); Q = lacher(o, 120, .5, [42, 30][i], 110, tenu); garder(f'journal-verse-{i + 1}', cahier(Q + [0, .30, 0], nu, nv, g, 4), SORTIE, taille=(l, 0, p))

FAIRE = {'kraft-drape': (drape, 4, 500), 'kraft-nappe': (nappe, 3, 510), 'kraft-langue': (langue, 3, 520), 'journal-pendu': (pendu, 2, 540), 'journal-verse': (verse, 2, 560)}
if __name__ == '__main__':
    voulus = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(FAIRE)
    for nom, (f, n, g) in FAIRE.items():
        if nom in voulus: [f(i, np.random.default_rng(g + i)) for i in range(n)]
