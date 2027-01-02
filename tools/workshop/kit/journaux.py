"""Les journaux, un par un : comment chacun est fait, comment il se pose sur un autre, et ce qui les tient ensemble.

Une pile n'est pas un bloc que l'on habille. Ici chaque journal existe : il a un pli, des feuilles, un âge. On le pose sur les autres, il en prend la forme, s'affaisse là où rien
ne le porte, et ceux du bas s'aplatissent sous le poids. Deux piles ne se ressemblent donc jamais : il suffit de changer la graine du tirage.

    from kit.journaux import Tas, pile, liasse
    tas = Tas(); m = pile(r, tas, 24); S.mettre(R.m(m))         tas sait ensuite où poser ce qui vient dessus

Repère : x à droite, y en haut, z vers le visiteur ; un journal plié a son pli vers +z, et le haut de sa première page vers −z. En centimètres.
Matières : « imprime » pour ce qui est imprimé (des hachures, jamais de fausses lettres), « marbre » pour le bord des feuilles (matieres.json lui donne l'image « feuillets »), « carton » pour le kraft.
Rien ici n'a besoin de Blender ; ce qui en a besoin (un journal qui pend, un kraft que l'on a laissé tomber) est dans draperies.py. Le journal qui se pose est un petit système à résoudre, cent fois par pile :
une seule tâche (OPENBLAS_NUM_THREADS=1, fixé ci-dessous s'il est encore temps) va quarante fois plus vite que toutes ensemble.

    python kit/journaux.py      refait les exemples de formes/ : journal-*, pile-*, liasse-*, casier-plein-*, eventail-*
"""
import os, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')   # sans effet si numpy est déjà chargé : qui monte une salle le dit lui-même, à sa première ligne
from functools import lru_cache
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(ICI))
from geo import NUM, F32, Maille, fusion, onde, orienter, quads, tube, unit
H, VIDE = np.pi / 2, -1e3
BORD = 'marbre'   # la matière du bord des feuilles
# Où sont les choses, dans les deux images de matieres.py. « feuillets » : en bas, sur BORDS centimètres, le bord des feuilles ; au-dessus, quatre bandes de BANDE centimètre, le bout d'un journal plié, du dehors vers le creux du pli, avec de plus en plus de feuilles.
# « journaux » : un rang par époque, et pour chaque demi-page, à quelles hauteurs il y a un titre, une photographie ou un aplat (en plus du pli, vers 21 cm, où il y en a toujours un).
BORDS, BANDE = 4.0, .5
FORTS = (((2, 4.3, 12), (4, 10, 18), (3, 9, 12)), ((2.7, 6.5, 13), (1.7, 8, 20), (2, 3.6, 9)), ((2.3, 6, 14), (4.5, 12, 26), (8, 15, 22)))
def serie(r): return int(r.integers(0, 3)), r.random()   # un titre met d'un numéro à l'autre les mêmes choses au même endroit : quelle demi-page, et où elle est pliée. C'est ce qui fait qu'une liasse est d'un seul titre
def epoque(r, age): return int(np.searchsorted((.40, .70), 1 - np.clip(age + r.normal(0, .07), 0, 1)))   # 0 : tout en noir ; 1 : une encre ou deux ; 2 : toutes

# ---------------------------------------------------------------- se poser

@lru_cache(None)
def raideur(n, m, l, p):
    """Une feuille l × p tenue par n × m points : l'énergie qu'il faut pour la courber, et la part de son poids que porte chaque point."""
    dx, dz = l / (n - 1), p / (m - 1)
    def d2(k, h): D = np.zeros((k - 2, k)); i = np.arange(k - 2); D[i, i] = 1; D[i, i + 1] = -2; D[i, i + 2] = 1; return D / h ** 2
    def d1(k, h): D = np.zeros((k - 1, k)); i = np.arange(k - 1); D[i, i] = -1; D[i, i + 1] = 1; return D / h
    X, Z, C = np.kron(d2(n, dx), np.eye(m)), np.kron(np.eye(n), d2(m, dz)), np.kron(d1(n, dx), d1(m, dz)); q = lambda k: np.concatenate([[.5], np.ones(k - 2), [.5]])
    return dx * dz * (X.T @ X + Z.T @ Z + 2 * C.T @ C), np.outer(q(n), q(m)).ravel() * dx * dz

def tomber(S, l, p, raide, repos=None, poids=1.0, dur=45.0):
    """Où s'arrête une feuille posée sur un relief. S : la hauteur sous chacun de ses points, VIDE là où il n'y a rien. raide : de combien elle résiste (une feuille qui dépasse de L pend de L⁴ / 8 raide).
    repos : la forme qu'elle prendrait seule, coins levés ou gondolée. dur : ce que cède ce qui la porte."""
    n, m = S.shape; K, A = raideur(n, m, l, p); s = S.ravel(); porte = s > VIDE / 2; assert porte.any(), 'rien ne porte'; c = float(s[porte].max()); s = np.where(porte, s - c, -400.0); r = np.zeros(n * m) if repos is None else np.asarray(repos, float).ravel()
    b0 = raide * (K @ r) - poids * A; K0 = raide * K + np.diag(A * 1e-4); touche = porte.copy()
    for _ in range(40):
        y = np.linalg.solve(K0 + np.diag(dur * A * touche), b0 + dur * A * touche * s); suite = porte & (y < s + 1e-5)
        if (suite == touche).all(): break
        touche = suite if suite.any() else porte & (s > -1e-6)
    return (y + c).reshape(n, m)

class Tas:
    """Ce sur quoi l'on pose : une hauteur pour chaque centimètre. planche : (x0, x1, z0, z1), ce qui porte ; au-delà c'est le vide, et ce qui dépasse pend. murs : (x0, x1), entre quelles cloisons."""
    def __init__(s, l=72, p=72, sol=0.0, planche=None, x=0.0, z=0.0, murs=None):
        """l × p : ce que l'on surveille, autour de (x, z)."""
        s.murs = murs
        s.x, s.z = np.arange(-l // 2, l // 2 + 1) + float(x), np.arange(-p // 2, p // 2 + 1) + float(z); s.H = np.full((len(s.x), len(s.z)), float(sol))
        if planche: x0, x1, z0, z1 = planche; s.H[(s.x < x0) | (s.x > x1)] = VIDE; s.H[:, (s.z < z0) | (s.z > z1)] = VIDE
    @classmethod
    def sur(cls, m, y=(-1e9, 1e9), l=72, p=72, x=0.0, z=0.0):
        """Le dessus d'un meuble, tel qu'il est : un coussin creusé, un capot, une tablette. m : sa maille ; y : entre quelles hauteurs on regarde, pour ne pas prendre le dossier pour le siège."""
        s = cls(l, p, VIDE, x=x, z=z); t = m.P[m.F].astype(float); t = t[(m.N[m.F].mean(1)[:, 1] > .25) & (t[..., 1].min(1) > y[0]) & (t[..., 1].max(1) < y[1]) & (t[..., 0].max(1) > s.x[0]) & (t[..., 0].min(1) < s.x[-1]) & (t[..., 2].max(1) > s.z[0]) & (t[..., 2].min(1) < s.z[-1])]
        n = np.clip(np.ceil(np.maximum.reduce([np.linalg.norm(t[:, i] - t[:, (i + 1) % 3], axis=1) for i in range(3)]) / .55), 1, 400).astype(int)
        for k in np.unique(n):
            a, b = np.meshgrid(np.arange(k + 1) / k, np.arange(k + 1) / k); g = a + b <= 1.0001; a, b = a[g][None, :, None], b[g][None, :, None]
            for q in np.array_split(t[n == k], max(1, int((n == k).sum()) * a.size // 3_000_000)): q = (q[:, 0, None] * (1 - a - b) + q[:, 1, None] * a + q[:, 2, None] * b).reshape(-1, 3); i, j = np.round(q[:, 0] - s.x[0]).astype(int), np.round(q[:, 2] - s.z[0]).astype(int); g = (i >= 0) & (j >= 0) & (i < len(s.x)) & (j < len(s.z)); np.maximum.at(s.H, (i[g], j[g]), q[g, 1])
        return s
    def lire(s, x, z):
        """La hauteur de ce qui porte, en ces points."""
        i, j = np.asarray(x) - s.x[0], np.asarray(z) - s.z[0]; i0, j0 = np.clip(np.floor(i).astype(int), 0, len(s.x) - 2), np.clip(np.floor(j).astype(int), 0, len(s.z) - 2); u, v = np.clip(i - i0, 0, 1), np.clip(j - j0, 0, 1)
        h = np.stack([s.H[i0, j0], s.H[i0 + 1, j0], s.H[i0, j0 + 1], s.H[i0 + 1, j0 + 1]]); w = np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]) * (h > VIDE / 2); t = w.sum(0); return np.where(t > .5, (w * h).sum(0) / np.maximum(t, 1e-6), VIDE)
    def entre(s, q, x, ry, jeu=.12):
        """Entre deux cloisons, un journal se redresse et recule : il ne passe pas au travers du bois."""
        if s.murs is None: return x, ry
        a, b = s.murs; libre, droit = (b - a) / 2 - jeu, H * round(ry / H); large = lambda t: q.l / 2 * abs(np.cos(droit + t)) + q.p / 2 * abs(np.sin(droit + t)); t = ry - droit
        while large(t) > libre and abs(t) > 1e-3: t *= .8
        m = max(0.0, libre - large(t)); return float(np.clip(x, (a + b) / 2 - m, (a + b) / 2 + m)), droit + t
    def haut(s, x=0.0, z=0.0): return float(s.lire(x, z))
    def sommet(s): return float(s.H.max())
    def recouvrir(s, q):
        """Le dessus de ce que l'on vient de poser porte à son tour."""
        a, b = q.local(*s.carreaux()); d = (np.abs(a) <= q.l / 2 + .3) & (np.abs(b) <= q.p / 2 + .3)
        if d.any(): s.H[d] = np.maximum(s.H[d], bi(q.a, q.b, q.Y + q.E, a[d], b[d]))
    def carreaux(s): return np.meshgrid(s.x, s.z, indexing='ij')
    def sous(s, q, marge=.4):
        """Ce qui porte sous q, carreau par carreau : où (dans son repère), et à quelle hauteur."""
        a, b = q.local(*s.carreaux()); d = (np.abs(a) <= q.l / 2 - marge) & (np.abs(b) <= q.p / 2 - marge) & (s.H > VIDE / 2); return a[d], b[d], s.H[d]

def bi(A, B, G, a, b):
    """G lue entre ses points."""
    i, j = np.clip(np.searchsorted(A, a) - 1, 0, len(A) - 2), np.clip(np.searchsorted(B, b) - 1, 0, len(B) - 2); u, v = np.clip((a - A[i]) / (A[i + 1] - A[i]), 0, 1), np.clip((b - B[j]) / (B[j + 1] - B[j]), 0, 1)
    return G[i, j] * (1 - u) * (1 - v) + G[i + 1, j] * u * (1 - v) + G[i, j + 1] * (1 - u) * v + G[i + 1, j + 1] * u * v

# ---------------------------------------------------------------- un journal

BLANC, CREME, BRUN = np.array([1.04, 1.075, 1.14]), np.array([1.0, .955, .85]), np.array([.80, .665, .475])
def papier(r, age, jeu=.10):
    """La couleur du papier. age : 0, il vient de paraître ; .5, dix ou quinze ans ; 1, les années soixante. L'air le brunit, chaque titre à sa vitesse."""
    q = np.clip(age + r.normal(0, jeu), 0, 1); c = BLANC + (CREME - BLANC) * min(1, q * 2) + (BRUN - CREME) * max(0, q * 2 - 1); return c * r.uniform(.94, 1.04)

def ombre_du_pli(bord, teintes):
    """Sur la tranche, le papier serré reçoit moins de lumière au creux du pli.
    Le bord court de la feuille du haut à celle du bas en passant par le dos.
    Deux points en vis-à-vis délimitent la fente, plus ouverte du côté du dos.
    """
    ouverture = np.abs(bord[:, 1] - bord[::-1, 1])
    # Trois ouvertures suffisent. Les sommets voisins gardent ainsi la même teinte compressée.
    jour = np.select([ouverture < .18, ouverture < .45], [.30, .48], default=.70)
    dessous = bord[:, 1] < bord[::-1, 1]
    teintes[:, -2] *= (jour * np.where(dessous, .76, 1))[:, None]

FINESSE = {1: (4, 3, 2), 2: (6, 5, 3), 3: (9, 7, 5)}   # points le long du pli, points en travers, points de l'arrondi : de loin, à portée de regard, dans la main
class Pose:
    """Un journal, ou une poignée de journaux, là où il s'est arrêté. genre : « plie » (en deux, un dos rond devant), « plat » (ouvert à sa taille, ses feuilles tout autour)."""
    def __init__(q, r, genre, l, p, e, finesse=2, bombe=.35, vagues=.10, repos=0.0, age=.4, nez=1.0, teinte=None, serre=None, mat='imprime', trou=0.0, points=None, calcul=None, arc=None, leve=0.0, plis=1, titre=None):
        """serre : (x, z), là où une ficelle le serrera ; il a des points à ces endroits. trou : le jour que laisse le pli, quand on a plié trop de feuilles ensemble. leve : de combien sa première page se soulève, au bord ouvert.
        titre : serie(r), le même pour tous les numéros d'un titre ; sinon chacun a le sien.
        plis : 2, quand c'est une poignée de deux journaux ; leurs dos se touchent sans se confondre.
        points : (le long du pli, en travers), pour les placer soi-même ; calcul : (combien, combien), quand la forme se calcule plus finement qu'elle ne se dessine."""
        q.mat, q.trou, q.leve, q.calcul = mat, trou, leve, calcul
        n, m, q.arc = FINESSE[finesse]; q.plis = plis if genre == 'plie' else 1; q.arc = arc or (q.arc if q.plis == 1 else 3 if finesse < 2 else 5); q.genre, q.l, q.p, q.e, q.fin, q.nez = genre, l, p, e, finesse, nez; q.age = age; q.T = papier(r, age) if teinte is None else np.asarray(teinte, float)
        q.a = np.linspace(-l / 2, l / 2, n); fin_ = p / 2 - e * .5 * nez if genre == 'plie' else p / 2; m = m if genre == 'plie' else max(m, n); q.b = np.linspace(-p / 2, fin_, 13 if genre == 'plat' and finesse == 3 else m)
        if serre:
            x, z = serre; q.a = np.array([-l / 2, (x - 2.2 - l / 2) / 2, x - 2.0, x, x + 2.0, (x + 2.2 + l / 2) / 2, l / 2] if finesse > 1 else [-l / 2, x - 2.6, x, x + 2.6, l / 2]); q.b = np.array([-p / 2, z - 1.9, z, z + 1.9, fin_] if finesse > 1 else [-p / 2, z, fin_ - 2.4, fin_])
        if points: q.a, q.b = (np.asarray(w, float) for w in points)
        A, B = np.meshgrid(q.a, q.b, indexing='ij'); o = onde(r, 1, 9, 6); s = np.stack([A, 0 * A, B], -1)
        # plus épais au pli, où le papier résiste ; plus mince là où s'arrêtent les feuilles
        q.E = e * (1 + (bombe * np.exp(-((fin_ - B) / 3.4) ** 2) - .10 * np.clip(-B / p * 2, 0, 1) if genre == 'plie' else 0) + vagues * o(s))
        c = r.normal(0, 1, 5) * repos; k = r.choice([-1, 1], 2); q.sens = r.choice([-1, 1]); q.R = c[0] * (B / p * 2) ** 2 * np.clip(-B, 0, 9) / 9 + c[1] * .5 * (A / l * 2) ** 2 + c[2] * .5 * A * B / l / p * 4 + min(max(0, abs(c[3]) - .7 * repos) * 2.6, .7 * repos) * np.clip(k[0] * A / l + k[1] * B / p - .50, 0, 1) ** 2 * 4 + repos * .5 * onde(r, 1, 11, 5)(s)
        # l'imprimé : le haut de la page est à l'arrière, comme on le lit. De ceux que l'on ne voit que par le dos, un sur deux a été plié ailleurs, mais presque toujours sur un titre ou une image
        c_, coup = serie(r) if titre is None or r.random() < .28 else titre; rang = epoque(r, q.age); f_ = FORTS[rang][c_]; ailleurs = f_[int((coup - .42) / .58 * len(f_))] - p - .4 if coup > .42 and genre == 'plie' and finesse < 3 else 0; q.uv = (30 * c_ + r.uniform(0, .9), 90 - 30 * rang - ailleurs + r.normal(0, .22))
        q.uf = np.array([r.uniform(0, 30), 6 * r.integers(0, 5) + r.uniform(.05, max(.1, BORDS - .1 - 1.15 * e))]); q.bande = int(np.clip(np.searchsorted((.34, .60, .95), e / 2) + r.choice([-1, 0, 0, 1]), 0, 3)); q.creux = r.uniform(-.12, .20, 4); q.cote = r.choice([-1, 1]); q.rang, q.quart, q.face = None, False, q.T; q.x = q.z = q.ry = 0.0; q.Y = np.zeros_like(q.E)
    def montrer(q, case, forme=2 ** .5, quart=False):
        """Une vraie couverture sur son dessus. case : sa place dans la planche des couvertures ; forme : sa hauteur pour une largeur de 1, qu'il prend, car une couverture ne s'étire pas ; quart : un journal que l'on a plié, puis tourné d'un quart de tour pour qu'il entre."""
        q.mat, q.rang, q.quart, q.face = 'couverture', case, quart, np.full(3, .97); l, p = (min(q.l, q.p * forme / 2), min(q.p, 2 * q.l / forme)) if quart else (min(q.l, q.p * (2 if q.genre == 'plie' else 1) / forme), min(q.p, q.l * forme / (2 if q.genre == 'plie' else 1)))
        q.a, q.b, q.l, q.p = q.a * l / q.l, q.b * p / q.p, l, p; return q
    def local(q, x, z): c, s = np.cos(q.ry), np.sin(q.ry); x, z = x - q.x, z - q.z; return x * c - z * s, x * s + z * c
    def monde(q, a, b): c, s = np.cos(q.ry), np.sin(q.ry); return a * c + b * s + q.x, -a * s + b * c + q.z
    def poser(q, tas, x=0.0, z=0.0, ry=0.0, raide=1500.0, poids=1.0, dur=45.0, net=False):
        """On le lâche ici : il épouse ce qu'il y a dessous. net : on le verra de près, et il ne doit rien traverser, même entre ses points."""
        x, ry = tas.entre(q, x, ry); q.x, q.z, q.ry = float(x), float(z), float(ry); A, B = np.meshgrid(q.a, q.b, indexing='ij'); u, v = (np.linspace(w[0], w[-1], k) for w, k in zip((q.a, q.b), q.calcul or (len(q.a), len(q.b)))); egal = len(u) == len(q.a) and len(v) == len(q.b) and np.allclose(u, q.a) and np.allclose(v, q.b); U, V = (A, B) if egal else np.meshgrid(u, v, indexing='ij')
        k = 1.1   # le bord d'un journal est rarement tout à fait au-dessus du bord de l'autre : on lit ce qui le porte un peu en dedans, sinon toute la dernière bande pend
        S, R, (sa, sb, sh) = tas.lire(*q.monde(np.clip(U, k - q.l / 2, q.l / 2 - k), np.clip(V, k - q.p / 2, q.p / 2 - k))), q.R if egal else bi(q.a, q.b, q.R, U, V), tas.sous(q, .8); porte = S > VIDE / 2; S0 = S.copy()
        for tour in range(4 if net else 1):   # là où il traverserait ce qui le porte, on relève les quatre points d'autour
            Y = tomber(S, q.l, float(v[-1] - v[0]), raide, R, poids, dur); trop = sh - bi(u, v, Y, sa, np.minimum(sb, v[-1])) if net else np.zeros(0); w = trop > .03
            if tour == 3 or not w.any(): break
            i, j = np.clip(np.searchsorted(u, sa[w]) - 1, 0, len(u) - 2), np.clip(np.searchsorted(v, sb[w]) - 1, 0, len(v) - 2)
            for di in (0, 1):
                for dj in (0, 1): np.maximum.at(S, (i + di, j + dj), Y[i + di, j + dj] + trop[w] * .8)
            S = np.where(porte, np.minimum(S, S0 + .45), VIDE)
        q.Y = Y if egal else bi(u, v, Y, A, B)
        for _ in range(3 if net else 0):   # et là où ses propres points, plus rares, couperaient au plus court
            trop = sh - bi(q.a, q.b, q.Y, sa, np.minimum(sb, q.b[-1])); w = trop > .02
            if not w.any(): break
            i, j = np.clip(np.searchsorted(q.a, sa[w]) - 1, 0, len(q.a) - 2), np.clip(np.searchsorted(q.b, sb[w]) - 1, 0, len(q.b) - 2); leve = np.zeros_like(q.Y)
            for di in (0, 1):
                for dj in (0, 1): np.maximum.at(leve, (i + di, j + dj), np.minimum(trop[w], .8))
            q.Y = q.Y + leve
        tas.recouvrir(q); return q
    def sous(q, a, b, marge): return (np.abs(a) < q.l / 2 - marge) & (np.abs(b) < q.p / 2 - marge)
    def dans(q, x, y, z, jeu=0.0):
        """Ces points sont-ils dans son épaisseur ?"""
        a, b = q.local(x, z); d = (np.abs(a) < q.l / 2 + jeu) & (np.abs(b) < q.p / 2 + jeu); Y, E = bi(q.a, q.b, q.Y, a, b), bi(q.a, q.b, q.E, a, b); return d & (y > Y - jeu) & (y < Y + E + jeu)
    def au_bord(q, cote, t, rentre=.6):
        """Où glisser un repère, dans le repère du tas : le point, et la direction où il sort. cote : 0 vers +x, 1 vers +z (le pli : le repère passe dessous), 2 vers −x, 3 vers −z ; t : où, le long de ce bord, depuis son milieu."""
        a, b, d = {0: (q.l / 2 - rentre, t, 0), 1: (t, q.p / 2 - rentre, H), 2: (-q.l / 2 + rentre, t, np.pi), 3: (t, -q.p / 2 + rentre, -H)}[cote]; a_, b_ = np.array([a]), np.array([min(b, q.b[-1])]); y = float(bi(q.a, q.b, q.Y + (0 if cote == 1 and q.genre == 'plie' else .5) * q.E, a_, b_)[0]); x, z = q.monde(a, b); return np.array([x, y + .02, z]), d - q.ry

    # ---- sa forme
    def coque(q):
        """La feuille du dehors : le dessus, le tour du pli, le dessous. Rend les points (le long du pli, en travers) et le chemin parcouru sur la page depuis son bord."""
        n, m = q.E.shape; t = q.E[:, -1:] / 2; w = np.linspace(H, -H, q.arc + 2)[1:-1]; o = 1 + .10 * np.sin(q.a * .5 + q.uv[1])[:, None]; sort, monte = np.cos(w), 1 + np.sin(w)
        if q.plis == 2: sort, monte = ((.80, .18, .84), (1.5, 1.02, .5)) if q.arc == 3 else ((.52, .82, .20, .86, .50), (1.88, 1.44, 1.02, .56, .12))   # deux dos, et le creux qui les sépare
        b = np.concatenate([np.tile(q.b, (n, 1)), q.b[-1] + t * q.nez * o * np.asarray(sort), np.tile(q.b[::-1], (n, 1))], 1); y = np.concatenate([q.Y + q.E, q.Y[:, -1:] + t * np.asarray(monte), q.Y[:, ::-1]], 1)
        P = np.stack([np.tile(q.a[:, None], (1, b.shape[1])), y, b], -1); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[n // 2, :, 1:], axis=0), axis=1))]); return P, s
    def maille(q, dessus=None, dessous=None, marge=2.2, bouts=(1, 1), sol=False):
        """dessus, dessous : les journaux voisins, qui cachent ce qu'ils couvrent ; sol : il est posé à plat, et rien n'en voit le dessous."""
        return (q.maille_plie if q.genre == 'plie' else q.maille_plat)(dessus, dessous, marge, bouts, sol)
    def cache(q, P, dessus, dessous, marge, haut, bas, sol):
        """Ce que les voisins couvrent, point par point : on ne le fait pas."""
        x, z = q.monde(P[..., 0], P[..., 2]); c = np.zeros(P.shape[:-1], bool)
        for v, ou in ((dessus, haut), (dessous, bas)):
            if v is not None: c |= ou & v.sous(*v.local(x, z), marge)
        return c | (bas if sol else False)
    def bord(q, P, N, U, V, T, mat=BORD, usure=0.0):
        """Une bande de points en grille → une maille. Un sommet n'y sert qu'une fois."""
        k = P.shape; return Maille(P.reshape(-1, 3), np.broadcast_to(N, P.shape).reshape(-1, 3), np.stack(np.broadcast_arrays(U, V), -1).reshape(-1, 2), quads(k[0] - 1, k[1] - 1), mat, np.broadcast_to(T, P.shape).reshape(-1, 3), np.broadcast_to(np.asarray(usure, F32), k[:2]).ravel())
    def tourner(q, m):
        """De son repère à celui du tas."""
        c, s = np.cos(q.ry), np.sin(q.ry); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], F32); m.P = m.P @ R.T + np.array([q.x, 0, q.z], F32); m.N = m.N @ R.T; return m
    def maille_plie(q, dessus, dessous, marge, bouts, sol):
        P, s = q.coque(); n, k = P.shape[:2]; m = len(q.b); normales = lambda P: unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); jaune = .75 * max(0, q.age - .22); o = []; P0 = P; libre = q.leve > 0 and dessus is None
        if libre:   # la première page se soulève au bord ouvert, plus d'un côté que de l'autre : dessous, on voit la suivante
            w = np.clip((q.b[-1] - 2.5 - q.b) / (q.b[-1] - 2.5 - q.b[0]), 0, 1) ** 1.7; P = P0.copy(); P[:, :m, 1] += q.leve * w[None] * (.22 + .78 * np.clip(.5 + q.cote * q.a / q.l, 0, 1)[:, None] ** 1.6)
            Q, N_ = P0[:, :m] - [0, .012, 0], normales(P0[:, :m]); u_ = lambda a, d: (q.sens * a + q.l / 2 + 30 * ((int(q.uv[0] // 30) + d) % 3) + .4); o.append(q.bord(Q, N_, u_(P0[:, :m, 0], 1), q.uv[1] - s[None, :m], q.T * .98, 'imprime')); o.append(q.bord(P[:, :m] - [0, .02, 0], -normales(P[:, :m]), u_(P0[:, :m, 0], 2), q.uv[1] - s[None, :m], q.T * .96, 'imprime'))
        N = normales(P)
        haut, bas = np.zeros((n, k), bool), np.zeros((n, k), bool); haut[:, :m] = True; bas[:, -m:] = True; c = q.cache(P, dessus, dessous, marge, haut, bas, sol); T = np.tile(q.face, (n, k, 1)); T[:, m + q.arc // 2] *= .40 if q.plis == 2 else 1
        g = q.bord(P, N, *((q.sens * P[..., 0] + q.l / 2 + q.uv[0], q.uv[1] - s[None]) if q.rang is None else (q.rang + .002 + .996 * (P[..., 0] / q.l + .5), 1 - s[None] / s[-1])), T, q.mat)
        # l'air et le jour brunissent d'abord les bords et le dos
        u = np.zeros((n, k)); u[:, m:m + q.arc] = jaune * .55; u[:, [0, -1]] = u[[0, -1]] = jaune; g.U = u.astype(F32).ravel(); f = ~c.ravel()[g.F].all(1); g.F, g.M = g.F[f], g.M[f]; o.append(g)
        mil = q.Y + q.E / 2; noir, w = np.array([.34, .32, .29]), np.linspace(H, -H, q.arc + 2)[1:-1]; TB = q.T * np.array([1.05, 1.03, 1.0])
        # les bouts : les feuilles y tournent ensemble autour du pli, et se referment sur une fente, ou sur un vrai trou quand on a trop plié
        for i, sens in ((0, -1), (n - 1, 1)):
            if not bouts[sens > 0]: continue
            j = int(i > 0); t = q.E[i, -1] / 2; f_ = np.clip(.10 + .16 * q.nez, .1, .5) if q.fin == 3 else .12; A = P0[i]; jour = np.minimum(.012 + q.trou * np.exp(-((q.b[-1] - q.b) / 3.2) ** 2) * .5 + q.trou * .06, q.E[i] * .36); v = max(f_ * t, float(jour[-1]))
            zb = np.concatenate([q.b, q.b[-1] + v * q.nez * np.cos(w), q.b[::-1]]); yb = np.concatenate([mil[i] + jour, mil[i, -1] + v * np.sin(w), mil[i, ::-1] - jour[::-1]]); B = np.stack([np.full(k, q.a[i] + sens * q.creux[j]), yb, zb], -1); fond = B - np.array([sens * 3.0, 0, 0])
            rangs, tons = ([A, A * .5 + B * .5 + [sens * q.creux[2 + j] * .7, 0, 0], B], [1, .93, noir]) if q.fin == 3 else ([A, B], [1, .88]); rangs, tons = (rangs + [fond], tons[:-1] + [.78, noir * .35]) if q.trou > .2 else (rangs, tons)
            # de près, le bord de chaque feuille, à sa taille ; de loin, celles que l'on compte encore : la bande va de la première page au creux du pli
            y_ = BORDS + 4 * BANDE - BANDE * q.bande; G = np.stack(rangs, 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))])[:, None]; V = (q.uf[1] + np.linspace(0, 1, len(rangs)) * max(.3, q.e * .5) if q.fin == 3 else np.r_[y_ - .01, np.full(len(rangs) - 1, y_ - BANDE + .015)])[None]; T = np.stack([TB * f for f in tons])[None]
            if q.trou > .2:
                T = np.repeat(T, k, axis=0)
                ombre_du_pli(B, T)
            NN = unit(np.array([sens, .22 * q.creux[0], .3 * q.creux[1]])); o.append(q.bord(G, NN, L + q.uf[0] + 13 * j, V, T, usure=np.array([[jaune] + [jaune * .3] * (len(rangs) - 1)])))
        # l'arrière, où s'arrêtent les feuilles : deux moitiés, et entre elles le creux où l'on glisse le doigt
        y0, y1, b0 = q.Y[:, 0], q.Y[:, 0] + q.E[:, 0], q.b[0]; rang = lambda y, dz: np.stack([q.a, y, np.full(n, b0 + dz)], -1); ym = mil[:, 0]
        R_ = [rang(y1, 0), rang(ym * .5 + y1 * .5, -.10 - q.creux[1]), rang(ym, .42), rang(ym * .5 + y0 * .5, -.10 - q.creux[2]), rang(y0, 0)] if q.fin == 3 else [rang(y1, 0), rang(ym, .34), rang(y0, 0)]
        G = np.stack(R_, 1); T = np.stack([TB, TB * .95, TB * noir, TB * .95, TB] if q.fin == 3 else [TB, TB * noir, TB])[None]; V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G[n // 2], axis=0), axis=1))]); Ny = np.linspace(.35, -.35, len(R_)); NN = unit(np.stack([0 * Ny, Ny, -np.ones(len(R_))], -1))[None]; o.append(q.bord(G, NN, (q.a + q.uf[0])[:, None], V[None] + q.uf[1], T, usure=np.array([[jaune] + [0] * (len(R_) - 2) + [jaune]])))
        return q.tourner(orienter(fusion(o)))
    def maille_plat(q, dessus, dessous, marge, bouts, sol):
        n, m = q.E.shape; A, B = np.meshgrid(q.a, q.b, indexing='ij'); A, B = A.copy(), B.copy(); jaune = .75 * max(0, q.age - .22); o = []
        for i in (0, -1):   # des coins un peu ronds : c'est là qu'on les prend
            for j in (0, -1): A[i, j] *= 1 - .45 / q.l * 2; B[i, j] *= 1 - .45 / q.p * 2
        for signe, y in ((1, q.Y + q.E), (-1, q.Y)):
            P = np.stack([A, y, B], -1); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))) * signe; tout = np.ones((n, m), bool); c = q.cache(P, dessus, dessous, marge, tout & (signe > 0), tout & (signe < 0), sol); u = np.zeros((n, m)); u[:, [0, -1]] = u[[0, -1]] = jaune
            vrai = q.rang is not None and signe > 0; UV = (q.sens * A + q.l / 2 + q.uv[0], q.uv[1] - B - q.p / 2 - 11 * (signe < 0)) if not vrai else (q.rang + .002 + .996 * (B / q.p + .5), 1 - .5 * (A / q.l + .5)) if q.quart else (q.rang + .002 + .996 * (A / q.l + .5), .5 - B / q.p)
            g = q.bord(P, N, *UV, q.face if vrai else q.T, q.mat if vrai or q.rang is None else 'imprime', u); f = ~c.ravel()[g.F].all(1); g.F, g.M = g.F[f], g.M[f]; o.append(g)
        if q.e > .12:   # le bord des feuilles, tout autour
            i, j = np.arange(n), np.arange(m); t = np.concatenate([np.stack([i[:-1], 0 * i[:-1]], 1), np.stack([0 * j[:-1] + n - 1, j[:-1]], 1), np.stack([i[:0:-1], 0 * i[:0:-1] + m - 1], 1), np.stack([0 * j[:0:-1], j[:0:-1]], 1), [[0, 0]]]); x, z = A[t[:, 0], t[:, 1]], B[t[:, 0], t[:, 1]]; y0 = q.Y[t[:, 0], t[:, 1]]; e = q.E[t[:, 0], t[:, 1]]; L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))])
            nx, nz = np.zeros(len(t)), np.zeros(len(t)); tx, tz = np.gradient(x), np.gradient(z); tx[0] = tx[-1] = x[1] - x[-2]; tz[0] = tz[-1] = z[1] - z[-2]; nx, nz = -tz, tx; k = np.sign((nx * x + nz * z).sum()); nn = np.maximum(np.hypot(nx, nz), 1e-6); nx, nz = nx * k / nn, nz * k / nn
            f = [1, .5, 0] if q.fin >= 2 else [1, 0]; d = [0, q.creux[0] + .10 * np.sin(L * .7 + q.uf[0]), 0] if q.fin >= 2 else [0, 0]; G = np.stack([np.stack([x + nx * w, y0 + e * h, z + nz * w], -1) for h, w in zip(f, d)], 1); Nn = np.stack([unit(np.stack([nx, np.full(len(t), v), nz], -1)) for v in ([.3, 0, -.3] if q.fin >= 2 else [.1, -.1])], 1)
            o.append(q.bord(G, Nn, L[:, None] + q.uf[0], (1 - np.array(f))[None] * q.e + q.uf[1], q.T * np.array([1.05, 1.03, 1.0]), usure=np.full((len(t), len(f)), jaune)))
        return q.tourner(orienter(fusion(o)))

def mailler(l, sol=True, bouts=(1, 1), marge=2.2):
    """Une suite de journaux posés, du bas vers le haut → une maille, sans ce qu'ils se cachent."""
    return fusion([q.maille(l[k + 1] if k + 1 < len(l) else None, l[k - 1] if k else None, marge, bouts, sol and not k) for k, q in enumerate(l)])

# ---------------------------------------------------------------- les piles

def charge(k, n): return 1 / (1 + 3.2 * max(0, n - 1 - k) / 14)   # ce qui reste de souplesse sous le poids des autres : celui du dessus est libre, le quinzième est plat
def pile(r, tas, h, x=0.0, z=0.0, ry=0.0, l=29.0, p=20.5, e=(.62, 1.15), jeu=.45, tour=.022, retourne=.12, age=.4, finesse=2, sort=.07, max_=90, rendre=False, bombe=.42, dernier=1.0, titre=None):
    """Des journaux pliés en deux, posés un par un, le pli devant. Quelques-uns sont à l'envers : on a voulu redresser la pile, que les plis font pencher. h : jusqu'où elle monte. sort : la part de ceux qui dépassent."""
    y0 = tas.haut(x, z); o = []; E = []; titre = titre or (serie(r) if r.random() < .5 else None)   # une fois sur deux, un seul titre
    while sum(E) < h and len(E) < max_: E.append(r.uniform(*e))
    dx = dz = 0.0; dos = False
    for k, e_ in enumerate(E):
        c = charge(k, len(E)) * dernier; q = Pose(r, 'plie', l * r.uniform(.985, 1.01), p * r.uniform(.98, 1.015), e_, min(3, finesse + (finesse == 2 and k >= len(E) - 2)), bombe * c, .07 + .05 * c, .15 + .8 * c ** 2, age, .72 + .5 * c, titre=titre)
        dx, dz = dx * .8 + r.normal(0, jeu), dz * .8 + r.normal(0, jeu); dos = not dos if r.random() < retourne else dos; loin = r.uniform(1.2, 3.4) * (r.random() < sort) * r.choice([-1, 1]); c_, s_ = np.cos(ry), np.sin(ry); ux, uz = dx + loin * (r.random() < .5), dz + loin * .8
        o.append(q.poser(tas, x + ux * c_ + uz * s_, z - ux * s_ + uz * c_, ry + r.normal(0, tour) * (1 + 2.5 * (loin != 0)) + np.pi * dos, 1500 + 900 * (1 - c), 1 + 2 * (1 - c)))
    return o if rendre else mailler(o)

def pile_a_plat(r, tas, h, x=0.0, z=0.0, ry=0.0, l=29.0, p=41.0, age=.35, finesse=2, paquet=(2.6, 7.5), jeu=.9, tour=.05, depasse=.30, rendre=False, e=(.55, 1.25)):
    """Des tabloïds ouverts à leur taille, montés par poignées : un mois, puis un autre. Chaque poignée a glissé d'un bloc ; dedans, des feuilles dépassent."""
    o, y = [], 0.0; T = max(3, int(h / np.mean(e))); k = 0
    while y < h:
        but, dx, dz, a, vieux = y + min(r.uniform(*paquet), h - y + .3), r.normal(0, jeu), r.normal(0, jeu), r.normal(0, tour), np.clip(age + r.normal(0, .10), 0, 1); titre = serie(r)
        while y < but:
            c = charge(k, T); e_ = min(r.uniform(*e), max(.45, but - y)); q = Pose(r, 'plat', l * r.uniform(.985, 1.01), p * r.uniform(.985, 1.01), e_, min(3, finesse + (finesse == 2 and y > h - 1.6)), 0, .10, .2 + .8 * c ** 2, vieux, titre=titre); ux, uz = dx + r.normal(0, .22), dz + r.normal(0, .22); c_, s_ = np.cos(ry), np.sin(ry)
            o.append(q.poser(tas, x + ux * c_ + uz * s_, z - ux * s_ + uz * c_, ry + a + r.normal(0, .010) + np.pi * (r.random() < .5), 1500, 1 + 1.5 * (1 - c))); y += e_; k += 1
            if r.random() < depasse and y < h - .5:   # une feuille est sortie du lot
                f = Pose(r, 'plat', l, p, .05, finesse, 0, 0, .8, vieux, teinte=q.T * r.uniform(.96, 1.06), calcul=(11, 13)); d = r.uniform(.8, 4.2); v = r.uniform(0, 2 * np.pi); o.append(f.poser(tas, q.x + d * np.cos(v), q.z + d * np.sin(v), q.ry + r.normal(0, .03), 55, 1))
    return o if rendre else mailler(o)

COULEURS = [(.80, .93, 1.16), (.80, .93, 1.16), (1.20, 1.02, .46), (1.14, .80, .74), (1.10, 1.12, 1.14), (.90, 1.06, .78)]   # ce que l'on avait sous la main : du kraft (les deux premiers), du papier jaune, rose, blanc, vert pâle ; jamais bleu
def feuille(r, tas, x, z, ry, l, p, sort=3.0, i=None):
    """Une feuille glissée entre deux paquets, pour les séparer. Elle dépasse devant de tant, et retombe."""
    i = int(r.integers(6)) if i is None else i; q = Pose(r, 'plat', l, p, .04, 1, 0, 0, .35, .1, teinte=np.array(COULEURS[i]) * r.uniform(.88, 1.02), mat='carton' if i < 2 else 'papier', points=(np.array([-.5, -.17, .17, .5]) * l, np.array([-p / 2, p / 2 - sort - 1, p / 2 - sort * .5, p / 2])), calcul=(7, 15)); return q.poser(tas, x, z, ry, 60, 1)

def boucles(r, larg, haut, prof=20.5, age=.35, l=14.0, finesse=2, sort=.16, vide=.12, e=(.85, 1.9), colonnes=2, rendre=False, arc=5, feuilles=.26, nappe=.2):
    """Un casier où l'on a glissé des journaux pliés en quatre : on ne voit que leur bout, le pli d'un côté, les feuilles de l'autre, et le jour qui reste dedans. larg × haut : l'ouverture ; elle est à z = 0, le fond vers −z ; la planche s'arrête un peu plus loin.
    Ils sont entrés par paquets, un mois après l'autre : chaque paquet a son papier. Ceux du bas sont écrasés, ceux du haut bâillent. feuilles : la chance que l'on en ait glissé une entre deux paquets ; nappe : celle qu'on ait d'abord étendu une page sur la planche, qui en pend un peu."""
    tous = []; plein = haut * (1 - vide * r.uniform(.3, 2.2)); bord = 1.1
    if r.random() < nappe:
        L, P, d = larg - r.uniform(.6, 4), 26.0, r.uniform(2.5, 6.0); q = Pose(r, 'plat', L, P, .04, 1, 0, 0, .3, np.clip(age + .1, 0, 1), points=(np.linspace(-.5, .5, 5) * L, np.array([-P / 2, P / 2 - d - .6, P / 2 - d * .55, P / 2])), calcul=(9, 17)); tous.append([q.poser(Tas(int(larg) + 4, 60, planche=(-larg / 2, larg / 2, -40, bord), murs=(-larg / 2, larg / 2)), r.normal(0, .3), bord + d - P / 2, r.normal(0, .02), 70)])
    for c in range(colonnes):
        w = larg / colonnes; x = -larg / 2 + w * (c + .5); tas = Tas(int(larg) + 4, 60, planche=(-larg / 2, larg / 2, -40, bord), murs=(-larg / 2, larg / 2)); o = []; E = []; but = plein * r.uniform(.74, 1.0) * 1.1; sens = r.random() < .5
        while sum(q for q, *_ in E) < but: vieux, titre = np.clip(age + r.normal(0, .19), 0, 1), serie(r); E += [(r.uniform(*e), vieux, not k, titre) for k in range(int(r.integers(4, 11)))]
        while sum(q for q, *_ in E) > but + 1: E.pop()
        if r.random() < .6: g = np.cumsum([q[2] for q in E]); m_ = {i: next(q[1] for q, j in zip(E, g) if j == i) for i in set(g)}; E = [q for i in sorted(m_, key=m_.get, reverse=True) for q, j in zip(E, g) if j == i]   # le plus souvent, les plus vieux sont dessous
        for k, (e_, vieux, premier, titre) in enumerate(E):
            c_ = charge(k, len(E)); e_ *= .76 + .34 * c_; sens = not sens if r.random() < (.55 if premier else .28) else sens; L = prof * r.uniform(.96, 1.04); W = min(l, w - .5) * r.uniform(.95, 1.03); devant = 1 if sens else -1; nez = .92 + .34 * c_
            if premier and k and r.random() < feuilles: d = r.uniform(1.2, 4.6); o.append(feuille(r, tas, x + r.normal(0, .5), d - .8 - 10, r.normal(0, .05), min(w - .3, r.uniform(9, 15)), 20.0, d))
            q = Pose(r, 'plie', L, W, e_, finesse, .55 * c_ + .1, .09, .3 + .8 * c_, vieux, nez, trou=r.uniform(.5, 1.1) * (.45 + .55 * c_) * min(1, e_ / 1.1), arc=arc, titre=titre, calcul=(6, 7 if c_ > .52 else 5), points=(np.sort(devant * np.array([-.5, 0, .5 - 8 / L, .5 - 3 / L, .5]) * L), np.linspace(-W / 2, W / 2 - e_ * .5 * nez, 7 if c_ > .52 else 5)))   # ceux du haut font de vraies courbes
            avance = r.uniform(1.5, 6.5) if r.random() < sort else r.normal(0, .5); avant = tas.H.copy(); q.poser(tas, x + r.normal(0, .25), -q.l / 2 + avance - .8, np.pi / 2 * devant + r.normal(0, .03), 1100, 1 + 1.5 * (1 - c_))
            if tas.sommet() > haut - .5: tas.H = avant; break   # celui-là n'entre plus
            o.append(q)
        tous.append(o)
    if rendre: return tous
    def plier(q, o, k):
        maille = q.maille(o[k + 1] if k + 1 < len(o) else None, o[k - 1] if k else None,
                          1.6, (1, 0) if np.sin(q.ry) > 0 else (0, 1), not k)
        if q.trou > .2:
            # L'arrondi déborde parfois du rectangle posé par Tas. Comprimer le dernier
            # centimètre de papier en gardant 3 mm pour le voile de la cloison.
            x = maille.P[:, 0]
            bord = np.maximum(np.abs(x) - (larg / 2 - 1), 0)
            x -= np.sign(x) * (bord - .70 * np.tanh(bord / .70))
        return maille
    return fusion([plier(q, o, k) for o in tous for k, q in enumerate(o)])

def eventail(r, tas, n, pas=1.5, x=0.0, z=0.0, ry=0.0, age=.3, finesse=3, l=29.0, p=41.0, e=(.28, .5), vers=(0, 1), genre='plat', rendre=False):
    """On les a étalés pour lire les dates : chacun laisse voir le bord du précédent. vers : le sens où ils avancent."""
    o, v, titre = [], np.array(vers, float), serie(r); v /= np.linalg.norm(v); s = -v * pas * (n - 1) / 2
    for k in range(n):
        q = Pose(r, genre, l * r.uniform(.99, 1.005), p * r.uniform(.99, 1.005), r.uniform(*e), finesse, .5, .10, .9, age, 1.1, titre=titre); d = s + r.normal(0, .22, 2); c_, s_ = np.cos(ry), np.sin(ry); o.append(q.poser(tas, x + d[0] * c_ + d[1] * s_, z - d[0] * s_ + d[1] * c_, ry + r.normal(0, .022), 700, net=True)); s = s + v * pas * r.uniform(.6, 1.4)
    return o if rendre else mailler(o)

def ouvert(r, tas, x=0.0, z=0.0, ry=0.0, l=29.0, p=41.0, e=.7, age=.3, page=True):
    """Un journal resté ouvert à la page que l'on lisait. Les feuilles plongent dans le pli du milieu et remontent de chaque côté, l'un plus que l'autre ; leurs bords ont glissé en escalier. En travers, il garde le pli qu'il avait à la vente :
    une crête à droite, un creux à gauche. page : la dernière tournée n'est pas encore retombée."""
    q = Pose(r, 'plat', 2 * l, p, .04, 2, 0, 0, .15, age, calcul=(19, 13), points=(np.array([-1, -.8, -.56, -.34, -.17, -.05, 0, .05, .17, .34, .56, .8, 1]) * l, np.array([-.5, -.37, -.2, -.075, -.02, 0, .02, .075, .2, .37, .5]) * p)); q.poser(tas, x, z, ry, 500, 1, net=True)
    a, b, Y = q.a, q.b, q.Y + .06; o = []; part = np.array([.5, .5]) + r.uniform(.10, .32) * r.choice([-1, 1]) * np.array([1, -1]); jaune = .75 * max(0, age - .22); A = np.sort(r.uniform(.55, 1.8, 2))[::r.choice([-1, 1])]; w = onde(r, .24, 15, 5); k0 = int(r.integers(0, 3)); vente = r.uniform(.40, .70)
    f = lambda t: np.clip(t / .16, 0, 1) ** .6 * np.exp(-(np.maximum(t - .16, 0) / .34) ** 1.4)   # la hauteur que prend une page, du pli vers le bord
    def moitie(i, haut, bas, k, tranche=True):
        s = -1 if i == 0 else 1; m = a * s >= 0; S_, T_ = np.meshgrid(a[m], b, indexing='ij'); t = np.abs(S_) / l; y0 = Y[m] + bas; pli = vente * np.clip(t * 5, 0, 1) * np.exp(-np.abs(T_) / 2.4) * (1 if i else -.7); y = Y[m] + bas + haut(t, T_) + pli + w(np.stack([S_, 0 * S_, T_], -1)) * np.clip(t * 3, 0, 1); y = np.maximum(y, y0 + .02)
        P = np.stack([S_, y, T_], -1); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); U = np.zeros(S_.shape); U[:, [0, -1]] = jaune; U[0 if s < 0 else -1] = jaune; T = np.tile(q.T, (*S_.shape, 1)); T[:, np.abs(b) < .1] *= .90; u = 30 * (k % 3) + .5 + (S_ if s > 0 else S_ + l); v = q.uv[1] - T_ - p / 2; o.append(q.bord(P, N, u, v, T, usure=U, mat='imprime'))
        if tranche:   # les feuilles, vues par les trois bords ; celles du dessous dépassent
            d = r.uniform(.25, .6)
            for G, n in ((np.stack([P[:, 0], np.stack([S_[:, 0], y0[:, 0] - bas, T_[:, 0] - d * .3], -1)], 1), (0, .3, -1)), (np.stack([P[:, -1], np.stack([S_[:, -1], y0[:, -1] - bas, T_[:, -1] + d * .3], -1)], 1), (0, .3, 1)), (np.stack([P[0 if s < 0 else -1], np.stack([S_[0 if s < 0 else -1] + s * d, y0[0 if s < 0 else -1] - bas, b], -1)], 1), (s, .5, 0))): L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G[:, 0], axis=0), axis=1))]); o.append(q.bord(G, unit(np.array(n)), L[:, None] + q.uf[0], np.stack([0 * L, G[:, 0, 1] - G[:, 1, 1]], 1) + q.uf[1], q.T * [1.05, 1.03, 1.0], usure=np.full((len(L), 2), jaune)))
        else: o.append(q.bord(P - N * .02, -N, 30 * ((k + 1) % 3) + 29.5 - (S_ if s > 0 else S_ + l), v, T * .95, usure=U, mat='imprime'))
    for i in (0, 1): moitie(i, lambda t, T_: .06 + part[i] * e * np.clip(t / .05, 0, 1) ** .5 + A[i] * .55 * f(t), 0, k0 + i)
    if page: i = int(r.integers(0, 2)); h, c = r.uniform(1.2, 3.2), r.choice([-1, 1]); moitie(i, lambda t, T_: .10 + part[i] * e * np.clip(t / .05, 0, 1) ** .5 + A[i] * .55 * f(t) + h * np.clip(t * 1.6, 0, 1) ** .8 * (1 - .55 * t) * (.55 + .45 * c * T_ / p * 2), 0, k0 + i + 1, False)
    m = q.tourner(orienter(fusion(o))); tas.recouvrir(q); return m

def roule(r, l=29.0, rayon=2.3, age=.35, bande=True):
    """Un journal roulé, comme il est arrivé par la poste, sous sa bande de kraft. Couché le long de x, posé sur y = 0."""
    n, w = 17, np.linspace(0, 2 * np.pi, 17); T = papier(r, age); R_ = rayon * (1 + .05 * w / (2 * np.pi)) * (1 + .035 * np.sin(2 * w + r.uniform(0, 6))); a = np.array([-.5, -.2, .2, .5]) * l; tord = r.uniform(-.25, .25); o = []; k = 30 * int(r.integers(0, 3)) + .5; v0 = r.uniform(0, 60); d = np.stack([0 * w, -np.cos(w), np.sin(w)], -1)
    G = np.stack([np.stack([np.full(n, x), 0 * w, 0 * w], -1) + d * (R_ * (1 + tord * .12 * x / l))[:, None] for x in a]); N = np.broadcast_to(d, G.shape); q = Pose(r, 'plat', l, 10, .1); o.append(q.bord(G, N, a[:, None] + l / 2 + k, (w * rayon)[None] + v0, T, 'imprime'))
    for s, i in ((-1, 0), (1, 3)):   # la spirale des feuilles, et le trou du milieu
        B = np.stack([G[i], G[i] * [1, .62, .62] + [s * .18, 0, 0], G[i] * [1, .22, .22] - [s * .10, 0, 0], G[i] * [1, .20, .20] - [s * 5, 0, 0]], 1); o.append(q.bord(B, (s, 0, 0), (w * rayon)[:, None] + v0, np.array([0, .38, .78, .9])[None] * rayon, (T * [1.05, 1.03, 1.0])[None, None] * np.array([1, .95, .55, .10])[None, :, None]))
    if bande:
        x0, b = r.normal(0, 2), r.uniform(6, 10); G = np.stack([np.stack([np.full(n, x0 + s * b / 2), 0 * w, 0 * w], -1) + d * (R_ + .10)[:, None] for s in (-1, 1)]); o.append(q.bord(G, np.broadcast_to(d, G.shape), np.array([[0], [b]]) + 3, (w * rayon)[None], (.80, .93, 1.16), 'carton', np.array([[.25], [.25]])))
    return orienter(fusion(o)).tr((0, rayon * 1.0, 0), rx=r.uniform(0, 6.28))

def emballage(r, m, fil=0.0, large=(20, 27), devant=(.36, .80), derriere=(.4, .95), teinte=(.80, .93, 1.16)):
    """Une feuille de kraft posée sur le paquet avant de le ficeler : elle passe dessus, descend devant et derrière. m : le paquet, d'équerre et centré ; fil : où passera la ficelle, qui la retient.
    Elle est coupée droit et mise un peu de travers. Il lui manque parfois un coin. Loin de la ficelle, son bas s'écarte."""
    l = r.uniform(*large); x0 = r.uniform(-1, 1) * (29 - l) / 2 * .9; xs = x0 + np.linspace(-l / 2, l / 2, 11); y0, y1 = float(m.P[:, 1].min()), float(m.P[:, 1].max()); h = y1 - y0; n = 5; P = []
    chutes = [h * r.uniform(*q) + r.normal(0, .05) * (xs - x0) + onde(r, .16, 5, 3)(np.stack([xs, 0 * xs, 0 * xs], -1)[:, None])[:, 0] for q in (devant, derriere)]
    if r.random() < .5: c, b = r.uniform(3, 6.5), r.uniform(.45, .9); chutes[0] -= chutes[0].mean() * b * np.clip(((xs - x0) * r.choice([-1, 1]) - (l / 2 - c)) / c, 0, 1) ** .8
    libre = 1 - np.exp(-((xs - fil) / 4.5) ** 2); baille = r.uniform(.3, 1.3) * libre * (1 + .5 * ((xs - x0) / l * 2) ** 2)
    for i, x in enumerate(xs):
        T = [enveloppe(coupe(m, 0, float(np.clip(x + d, m.P[:, 0].min() + .4, m.P[:, 0].max() - .4)))) for d in (-1.3, 0, 1.3)]; z0, z1 = min(t[:, 0].min() for t in T), max(t[:, 0].max() for t in T)   # le papier ondule : on regarde aussi de chaque côté
        D = [(lambda d: d[np.argsort(d[:, 0])])(t[t[:, 1] > (y0 + y1) / 2] if (t[:, 1] > (y0 + y1) / 2).sum() > 1 else t) for t in T]; haut = lambda z: max(float(np.interp(z, d[:, 0], d[:, 1])) for d in D); hf, hb = haut(z1 - .5), haut(z0 + .5); ya, yb = (q - np.clip(d[i], .8, h * .96) for q, d in ((hf, chutes[0]), (hb, chutes[1])))
        P.append([(x, y, z) for z, y in [(z1 + .2 + baille[i] * (1 - j / (n - 1)) ** 1.6, ya + (hf - ya) * j / (n - 1) - .4 * (j == n - 1)) for j in range(n)] + [(z, haut(z) + .3) for z in (z1 - .3, z1 - .8, z1 - 1.5, z1 - 2.8, *np.linspace(z1 - 6, z0 + .5, 4))] + [(z0 - .22, yb + (hb - yb) * j / 2 - .4 * (j == 2)) for j in (2, 1, 0)]])
    P = np.array(P); N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); N = N * np.sign((N * (P - [x0, (y0 + y1) / 2, 0])).sum()); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[5], axis=0), axis=1))]); u = np.zeros(P.shape[:2]); u[[0, -1]] = u[:, [0, -1]] = .3; q = Pose(r, 'plat', l, 10, .1)
    return fusion([orienter(q.bord(P, N, xs[:, None] - xs[0] + 7, s[None] + 3, teinte, 'carton', u)), orienter(q.bord(P - N * .05, -N, xs[:, None] - xs[0] + 21, s[None] + 9, np.array(teinte) * .8, 'carton', u))])

def couvrir(m, o, tas, jeu=.2):
    """Une feuille tombée sur un bloc (kraft-drape, kraft-nappe), remise sur une vraie pile. m : la feuille, autour de son bloc ; o : les journaux de la pile, du bas vers le haut, posés sur tas.
    Elle se cale sur celui du dessus. Là où elle les traverserait, même entre ses points, ce qui est dessus monte et ce qui pend s'écarte."""
    q = o[-1]; n = len(m.P) // 2; A = (m.P[:n] + m.P[n:]).astype(float) / 2 * [(q.l + .3) / m.taille[0], 1, (q.p + .3) / m.taille[2]]; A[:, 1] += float(bi(q.a, q.b, q.Y + q.E, np.zeros(1), np.zeros(1))[0]); G = A.copy()   # les deux faces de la feuille ont les mêmes points, dans le même ordre
    F = m.F[(m.F < n).all(1)]; e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); i = np.r_[np.arange(n), np.repeat(e[:, 0], 3)]; j = np.r_[np.arange(n), np.repeat(e[:, 1], 3)]; w = np.r_[np.ones(n), np.tile([.75, .5, .25], len(e))]; nb = np.maximum(np.bincount(e.ravel(), minlength=n), 1)
    pend = np.maximum(np.abs(A[:, 0]) - q.l / 2, np.abs(A[:, 2]) - q.p / 2) > -.4; cote = np.abs(A[:, 2]) / q.p > np.abs(A[:, 0]) / q.l; D = np.where(pend[:, None], np.stack([np.where(cote, 0, np.sign(A[:, 0])), 0 * A[:, 0], np.where(cote, np.sign(A[:, 2]), 0)], 1), [0, 1, 0])   # où chaque point peut aller
    autour = lambda v: np.bincount(e[:, 0], v[e[:, 1]], n) + np.bincount(e[:, 1], v[e[:, 0]], n); d = np.zeros(n)
    def pris(P): x, z = q.monde(P[:, 0], P[:, 2]); t = np.zeros(len(P), bool); [np.logical_or(t, v.dans(x, P[:, 1], z, jeu), out=t) for v in o]; return t
    for _ in range(40):
        P = A + D * d[:, None]; t = pris(P[i] * w[:, None] + P[j] * (1 - w)[:, None])
        if not t.any() or d.max() > 7: break
        plus = np.zeros(n); np.maximum.at(plus, i[t], .16); np.maximum.at(plus, j[t], .16); d = d + plus; d = np.maximum(d, .8 * autour(d) / nb)
    P = A + D * d[:, None]; sol = float(o[0].Y.min()) + .12; bas = np.maximum(0, sol - P[:, 1]); P = P + D * (bas * .86)[:, None] * pend[:, None]; P[:, 1] = np.where(bas > 0, sol + .25 * np.sin(np.minimum(bas, 9) * .5), P[:, 1])   # ce qui touche le sol s'y couche
    x, z = q.monde(P[:, 0], P[:, 2]); c, s_ = np.cos(q.ry), np.sin(q.ry); R = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]); m = m.copie(); ecart = (m.P[:n] - m.P[n:]) / 2 @ R.T; P = np.stack([x, P[:, 1], z], 1); m.P = np.concatenate([P + ecart, P - ecart]).astype(F32); m.N = (m.N @ R.T).astype(F32); return m

# ---------------------------------------------------------------- ce qui les tient

FICELLES = [(.76, .72, .62), (.70, .65, .53), (.56, .43, .27), (.27, .40, .30), (.50, .17, .13)]; FRAPPE = [.36, .22, .22, .11, .09]   # écrue, écrue, chanvre, verte passée, rouge passée ; jamais bleue : ici le bleu veut dire autre chose
def enveloppe(P):
    """Le tour le plus court qui enferme ces points du plan : le chemin d'une ficelle tendue."""
    P = np.unique(np.round(P, 3), axis=0); P = P[np.lexsort((P[:, 1], P[:, 0]))]
    def moitie(l):
        o = []
        for p in l:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (p[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (p[0] - o[-2][0]) <= 0: o.pop()
            o.append(p)
        return o[:-1]
    return np.array(moitie(P) + moitie(P[::-1]))

MORD = .105   # de combien une ficelle écrase ce qu'elle tient
def serrer(m, ou, y0, y1, force=MORD, large=2.4):
    """La ficelle mord : sous elle, le paquet est plus mince et ses bords rentrent. ou : [(axe, place)…], les plans où elle passe."""
    P = m.P.astype(float); yc = (y0 + y1) / 2; g = np.zeros(len(P)); c = P[:, [0, 2]].mean(0)
    for axe, d in ou: g = np.maximum(g, np.exp(-((P[:, axe] - d) / large) ** 2))
    v = np.clip((P[:, 1] - y0) / max(y1 - y0, 1e-6), 0, 1); loin = np.clip(np.hypot((P[:, 0] - c[0]) / 14.5, (P[:, 2] - c[1]) / 10.2), 0, 1.3); P[:, 1] -= g * force * (P[:, 1] - y0) * (.35 + .75 * loin ** 2); P[:, [0, 2]] -= (P[:, [0, 2]] - c) * (g * .020 * np.sin(np.pi * v))[:, None]; m.P = P.astype(F32); return m

def coupe(m, axe, d):
    """Là où le plan x = d (axe 0) ou z = d (axe 2) traverse une maille : des points (l'autre axe, la hauteur)."""
    s = m.P[:, axe].astype(float) - d; o = []
    for i, j in ((0, 1), (1, 2), (2, 0)): a, b = m.F[:, i], m.F[:, j]; k = s[a] * s[b] < 0; a, b = a[k], b[k]; o.append(m.P[a] + (m.P[b] - m.P[a]) * (s[a] / (s[a] - s[b]))[:, None])
    return np.concatenate(o)[:, [2 - axe, 1]].astype(float)

def ficelle(r, m, axe, d, teinte, rayon=.17, cotes=5, leve=0.0, mou=0.0, pas=.55):
    """Une boucle autour de m, dans le plan x = d (axe 0) ou z = d (axe 2). Elle ne touche que ce qui dépasse, et passe tout droit entre. Rend la ficelle et le point du dessus le plus près du milieu."""
    k = 2 - axe; T = enveloppe(coupe(m, axe, d)); c = (T.min(0) + T.max(0)) / 2; n = len(T); pts = []
    for i in range(n):   # un point de plus au milieu des grands espaces ; là, la ficelle flotte un peu
        a, b = T[i], T[(i + 1) % n]; pts.append(a); q = int(np.linalg.norm(b - a) // 7); pts += [a + (b - a) * (j + 1) / (q + 1) + unit((a + b) / 2 - c) * mou * np.sin(np.pi * (j + 1) / (q + 1)) for j in range(q)]
    T = np.array(pts); garde = [0]; [garde.append(i) for i in range(1, len(T)) if np.linalg.norm(T[i] - T[garde[-1]]) > pas]; T = T[garde]; u = unit(np.roll(T, -1, 0) - np.roll(T, 1, 0)); no = np.stack([u[:, 1], -u[:, 0]], 1); no *= np.sign((no * (T - c)).sum(1, keepdims=True)); T = T + no * rayon * .55; T[:, 1] += leve * (T[:, 1] > c[1])
    P = np.zeros((len(T), 3)); P[:, k], P[:, 1], P[:, axe] = T[:, 0], T[:, 1], d + np.interp(np.arange(len(T)), [0, len(T) / 2, len(T)], r.normal(0, .35, 3)); h = P[P[:, 1] > c[1]]; return tube(P, rayon, cotes, 'ficelle', teinte, ferme=True), h[np.argmin(np.abs(h[:, k] - (m.P[:, k].min() + m.P[:, k].max()) / 2))]

def noeud(r, p, ry, teinte, rayon=.16, pend=None):
    """Un nœud, une boucle ou deux, et les bouts que l'on n'a pas coupés. pend : la hauteur dont ils peuvent tomber, quand le nœud est sur le devant."""
    o = []; w = np.linspace(0, 2 * np.pi, 9); o.append(tube(np.stack([.34 * np.cos(w), .16 + .16 * np.sin(2 * w), .30 * np.sin(w)], 1)[:-1], rayon * 1.15, 5, 'ficelle', teinte, ferme=True)); s = np.linspace(0, 1, 8)
    for i in range(2):
        a, L = (1 - 2 * i) * r.uniform(.5, 1.3) + (np.pi if i else 0), r.uniform(4.5, 9.5); tourne = r.normal(0, .9)
        if pend is None: b = a + tourne * s; x, z = np.cumsum(np.cos(b)) * L / 8, np.cumsum(np.sin(b)) * L / 8; y = .14 + .9 * np.sin(np.pi * s) * r.uniform(.1, .7) * (1 - s * .5)
        else: L = min(L, pend); x, y, z = (1 - 2 * i) * (.3 + 1.3 * np.sin(s * 2.2) * r.uniform(.5, 1.2)) + tourne * .5 * s ** 2, .3 * np.sin(s * 3.1) - L * s ** 1.3, .20 + .5 * np.sin(np.pi * s)
        o.append(tube(np.stack([x, y, z], 1), rayon * .9, 4, 'ficelle', teinte))
    if r.random() < .55:   # une boucle : on comptait le rouvrir
        a, t, L = r.uniform(0, 6.28), np.linspace(0, 1, 11), r.uniform(2.4, 4.4); q = np.stack([L * np.sin(np.pi * t) * np.cos(1.1 * (t - .5)), .16 + .55 * np.sin(np.pi * t), L * np.sin(np.pi * t) * np.sin(1.1 * (t - .5))], 1)
        if pend is not None: q = np.stack([q[:, 2] * 1.3, -q[:, 0], .2 + q[:, 1]], 1); a = 0
        o.append(tube(q @ np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]), rayon * .9, 4, 'ficelle', teinte))
    return fusion(o).tr(p, ry=ry)

def feuille_de_tete(r, tas, x, z, ry, l=29.7, p=21.0, avance=2.0, teinte=(1.10, 1.12, 1.14), finesse=2):
    """La feuille blanche que l'on met sur le paquet pour y écrire ce qu'il contient. Elle retombe devant."""
    fin = finesse > 1; a, b = ([-.5, -.43, -.22, 0, .22, .43, .5], [-.5, -.41, -.2, .05, .24, .335, .40, .455, .5]) if fin else ([-.5, -.2, .2, .5], [-.5, 0, .30, .40, .5])
    q = Pose(r, 'plat', l, p, .04, 2, 0, 0, .35, .1, teinte=np.array(teinte) * r.uniform(.93, 1.0), mat='papier', points=(np.array(a) * l, np.array(b) * p), calcul=(13, 17)); c, s = np.cos(ry), np.sin(ry); d = np.array([r.normal(0, .35), avance]); q.poser(tas, x + d[0] * c + d[1] * s, z - d[0] * s + d[1] * c, ry + r.normal(0, .02), 60, 1, net=fin); return q

def liasse(r, tas, h=13.0, x=0.0, z=0.0, ry=0.0, age=.45, finesse=2, tete=.45, devant=None, double=None, jeu=.28, teinte=None, noue=True, gros=None, kraft=0.0):
    """Un paquet ficelé en croix : un mois d'un titre, la même main, la même ficelle. h : sa hauteur, à peu près. Rend la maille ; tas en garde le dessus. devant : le pli est devant ; sinon ce sont les feuilles.
    gros : on a glissé les numéros l'un dans l'autre avant de les plier ; le paquet a moins de plis, et de plus ronds, avec un journal seul de temps en temps. kraft : la chance qu'il soit encore à moitié emballé. Ce que l'on ne dit pas est tiré au sort."""
    devant = r.random() > .15 if devant is None else devant; double = r.random() < .25 if double is None else double; gros = r.random() < .5 if gros is None else gros; epais = lambda: (r.uniform(1.5, 2.9) if r.random() < .74 else r.uniform(.62, 1.05)) if gros else r.uniform(.72, 1.26); E = [epais()]
    while sum(E) < h - .5: E.append(epais())
    a = ry + (0 if devant else np.pi); o = []; n = len(E); y0 = tas.haut(x, z); dA, dB = r.normal(0, 1.6), r.normal(0, 1.1); vieux = np.clip(age + r.normal(0, .05), 0, 1); dx = dz = 0.0; avant = tas.H.copy(); titre = serie(r)
    for i, e_ in enumerate(E):
        c = charge(i, n) * .62; q = Pose(r, 'plie', 29 * r.uniform(.99, 1.008), 20.5 * r.uniform(.985, 1.01), e_, finesse, .36 * c + .06, .07, .25 + .5 * c, vieux, .78 + .30 * c, serre=(dA if devant else -dA, dB if devant else -dB), calcul=(6, 5), arc=3 if gros and finesse < 2 else None, plis=2 if e_ > 1.7 and r.random() < .75 else 1, titre=titre); dx, dz = dx * .7 + r.normal(0, jeu), dz * .7 + r.normal(0, jeu); c_, s_ = np.cos(a), np.sin(a)
        o.append(q.poser(tas, x + dx * c_ + dz * s_, z - dx * s_ + dz * c_, a + r.normal(0, .014) + np.pi * (r.random() < .06), 1600, 2.2))
    emballe = r.random() < kraft
    if not emballe and r.random() < tete: o.append(feuille_de_tete(r, tas, x, z, ry, avance=r.uniform(.6, 2.6), finesse=finesse))
    m = mailler(o, sol=False); q = lambda m, s=1: m.tr((-x * s, 0, -z * s)) if s > 0 else m.tr((x, 0, z)); m = m.tr((-x, 0, -z)).tr(ry=-ry); h = float(m.P[:, 1].max()); t = FICELLES[int(r.choice(5, p=FRAPPE))] if teinte is None else teinte; t = np.array(t) * r.uniform(.86, 1.06)
    m = serrer(m, [(0, dA), (2, dB)], y0, h); m = fusion([m, emballage(r, m, dA)]) if emballe else m; fils = []; fin, pas = (5, .55) if finesse > 1 else (3, 1.7)
    for d in ((dA - .5, dA + .5) if double else (dA,)): f, c1 = ficelle(r, m, 0, d, t, cotes=fin, pas=pas); fils.append(f)
    f, c2 = ficelle(r, m, 2, dB, t, cotes=fin, leve=.22, pas=pas); fils.append(f)
    if noue and finesse > 1:
        if r.random() < .5: fils.append(noeud(r, (dA, c1[1] + .1, float(np.clip(c1[2], -3, 3))), r.uniform(0, 6.28), t))
        else: zf = float(coupe(m, 0, dA)[:, 0].max()); fils.append(noeud(r, (dA, y0 + (h - y0) * r.uniform(.62, .9), zf + .12), 0, t, pend=(h - y0) * .55))
    m = fusion([m, *fils]).tr(ry=ry).tr((x, 0, z))
    # le tas garde la forme serrée : ce que l'on pose ensuite descend dans les creux de la ficelle
    X, Z = np.meshgrid(tas.x, tas.z, indexing='ij'); u, w = o[0].local(X, Z); w = w if devant else -w; u = u if devant else -u; change = tas.H != avant; g = np.maximum(np.exp(-((u - dA) / 2.6) ** 2), np.exp(-((w - dB) / 2.6) ** 2)); tas.H = np.where(change, tas.H - g * MORD * (tas.H - y0) * (.35 + .75 * np.clip(np.hypot(u / 14.5, w / 10.2), 0, 1.3) ** 2), tas.H); return m

# ---------------------------------------------------------------- des exemples tout faits

def modeles():
    """Une salle fait ses piles elle-même, et n'en a pas deux pareilles. Ceux-ci sont pour la planche du kit, et pour qui n'a besoin que d'une pile : (nom, maille, taille)."""
    R = lambda *k: np.random.default_rng([4711, *k]); plat = lambda m, *t: (m, t)
    for i in range(8): r = R(1, i); q = Pose(r, 'plie', 29, 20.5, r.uniform(.8, 1.15), 3, .42, .09, (.5, .8, 1.1, .3, 1.3, .9, .4, 1.2)[i], (.1, .4, .7, .25, .55, .9, .35, .15)[i], 1.1, leve=(1.5, .5, 0, 2.2, 0, .9, 0, 1.4)[i]); q.poser(Tas(), raide=900); yield f'journal-plie-{i + 1}', q.maille(sol=True), (29, 1, 20.5)
    for i in range(2): r = R(2, i); t = Tas(); q = Pose(r, 'plat', 29, 41, .6, 3, 0, .10, .8, (.2, .6)[i]); q.poser(t, raide=900); yield f'journal-plat-{i + 1}', q.maille(sol=True), (29, .6, 41)
    for i in range(2): yield f'journal-ouvert-{i + 1}', ouvert(R(3, i), Tas(90, 72), l=(29, 20.5)[i], p=(41, 29)[i], age=(.2, .55)[i]), ((58, 41)[i], 2, (41, 29)[i])
    for i in range(3): yield f'journal-roule-{i + 1}', roule(R(4, i), (29, 41, 29)[i], (2.2, 2.8, 1.8)[i], (.2, .6, .4)[i], i != 2), ((29, 41, 29)[i], 5, 5)
    for i in range(4): t = Tas(); h = (27, 14, 21, 9)[i]; yield f'pile-{i + 1}', pile(R(5, i), t, h, age=(.35, .6, .15, .8)[i], sort=.10), (29, h, 20.5)
    for i in range(3): t = Tas(72, 90); h = (6, 13, 24)[i]; yield f'pile-plate-{i + 1}', pile_a_plat(R(6, i), t, h, age=(.2, .5, .8)[i]), (29, h, 41)
    for i in range(6): t = Tas(); h = (13, 17, 10, 15, 12, 16)[i]; yield f'liasse-{i + 1}', liasse(R(7, i), t, h, age=(.7, .25, .5, .9, .15, .45)[i], gros=i % 2 == 0), (29, h, 20.5)
    for i in range(2): t = Tas(); h = (15, 11)[i]; yield f'liasse-kraft-{i + 1}', liasse(R(8, i), t, h, age=(.7, .3)[i], kraft=1.0), (29, h, 20.5)
    for i in range(4): yield f'casier-plein-{i + 1}', boucles(R(9, i), 31, 34.4, age=(.5, .25, .7, .4)[i], vide=(.05, .3, .1, .5)[i]), (31, 34.4, 21)
    for i in range(2): yield f'eventail-{i + 1}', eventail(R(10, i), Tas(80, 100), (6, 8)[i], (2.4, 1.7)[i], age=(.15, .4)[i], vers=((0, 1), (1, .35))[i]), (29, 3, 50)

if __name__ == '__main__':
    from kit.composantes import garder
    for nom, m, taille in modeles(): garder(nom, m, taille)
