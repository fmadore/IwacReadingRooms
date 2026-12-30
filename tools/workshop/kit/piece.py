"""De quoi assembler un meuble : des planches et des tôles aux arêtes cassées, des tuyaux, des formes tournées, des coussins."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'formes')
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def tourner(t, ry=0, rx=0, rz=0, d=(0, 0, 0)):
    R = np.array(Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(rx, 3, 'X')); return {**t, 'P': t['P'] @ R.T + np.asarray(d, float), 'N': t['N'] @ R.T}

class Piece:
    def __init__(s, mat='acajou', teinte=(1, 1, 1), graine=1): s.l, s.mat, s.teinte, s.g = [], mat, np.asarray(teinte, float), graine; s.k = 0; vider()
    def _teinte(s, t): return s.teinte if t is None else lin(t) if isinstance(t, str) else s.teinte * np.asarray(t, float)
    def mettre(s, t): s.l.append(t); return s
    def boite(s, l, h, p, c=(0, 0, 0), mat=None, fil=None, teinte=None, b=.25, pas=14, ry=0, rx=0, rz=0, f=None, seg=1, use=.75):
        """Une planche ou une tôle, centrée en c ; f : une déformation, appliquée avant de la placer."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(l, h, p), verts=bm.verts)
        if pas: trancher(bm, pas)
        o = de_bm('b', bm)
        if b: modif(o, 'BEVEL', width=min(b, min(l, h, p) * .45), segments=seg, limit_method='ANGLE', angle_limit=.6, harden_normals=seg == 1); figer(o)
        if f: deformer(o, f)
        s.k += 1; r = np.random.default_rng(s.g * 991 + s.k); fil = fil or 'xyz'[int(np.argmax((l, h, p)))]; t = tableau(o, mat or s.mat, fil=fil, teinte=s._teinte(teinte) * r.uniform(.94, 1.06), uv0=r.uniform(0, 90, 2)); t['U'] = convexite(t['P'], t['N'], t['F']) * use
        bpy.data.objects.remove(o); s.l.append(tourner(t, ry, rx, rz, c)); return s
    def tuyau(s, pts, r=1.1, n=6, mat='metal', teinte=None, ferme=False):
        """Un tube le long de points."""
        C = np.asarray(pts, float); m = len(C); d = np.gradient(C, axis=0) if not ferme else np.roll(C, -1, 0) - np.roll(C, 1, 0); d /= np.linalg.norm(d, axis=1, keepdims=True); a = np.array([0, 1., 0]) if abs(d[0][1]) < .9 else np.array([1., 0, 0]); U = []
        for i in range(m): a = a - d[i] * (a @ d[i]); a = a / np.linalg.norm(a); U.append(a.copy())
        U = np.array(U); V = np.cross(d, U); w = np.arange(n + 1) / n * 2 * np.pi; N = U[:, None] * np.cos(w)[None, :, None] + V[:, None] * np.sin(w)[None, :, None]; P = C[:, None] + N * r; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); uv = np.stack(np.broadcast_arrays(w[None] * r, L[:, None]), -1)
        i, j = np.meshgrid(np.arange(m if ferme else m - 1), np.arange(n), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (i + 1) % m; q = n + 1; F = np.concatenate([np.stack([i * q + j, k * q + j, k * q + j + 1], 1), np.stack([i * q + j, k * q + j + 1, i * q + j + 1], 1)]); P, N = P.reshape(-1, 3), N.reshape(-1, 3)
        g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F[:, ::-1] if (g * N[F[:, 0]]).sum() < 0 else F; s.l.append(dict(P=P, N=N, UV=uv.reshape(-1, 2), F=F, M=np.full(len(F), NUM[mat]), T=np.tile(s._teinte(teinte), (len(P), 1)), U=np.full(len(P), .15))); return s
    def tour(s, profil, c=(0, 0, 0), n=16, mat='metal', teinte=None, rx=0, rz=0, ry=0, use=.2, vif=35):
        """Une forme tournée autour de y : profil [(rayon, hauteur)], de bas en haut."""
        A = np.array(profil, float); P = np.array([(r * math.cos(2 * math.pi * j / n), y, r * math.sin(2 * math.pi * j / n)) for r, y in A for j in range(n)]); F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(A) - 1) for j in range(n)]
        bm = bmesh.new(); V = [bm.verts.new(p) for p in P]; [bm.faces.new([V[k] for k in f]) for f in F]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = de_bm('t', bm); modif(o, 'EDGE_SPLIT', split_angle=math.radians(vif)); figer(o); t = tableau(o, mat or s.mat, fil='y', teinte=s._teinte(teinte), usure=use); bpy.data.objects.remove(o); s.l.append(tourner(t, ry, rx, rz, c)); return s
    def coussin(s, l, h, p, c=(0, 0, 0), mat='toile', teinte=None, rond=2.2, creux=.8, rx=0, ry=0, rz=0, pas=9):
        """Une mousse sous un tissu, creusée là où l'on s'assied."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(l, h, p), verts=bm.verts); trancher(bm, pas); o = de_bm('c', bm); modif(o, 'BEVEL', width=min(rond, h * .48), segments=2, limit_method='ANGLE', angle_limit=.6); figer(o)
        deformer(o, lambda P: P - np.stack([0 * P[:, 0], creux * np.clip(P[:, 1] / h + .5, 0, 1) * np.exp(-((P[:, 0] / l * 2.6) ** 2 + (P[:, 2] / p * 2.6) ** 2)) - bruit(P, 7, s.g)[:, 1] * .18, 0 * P[:, 0]], 1)); t = tableau(o, mat, fil='z', teinte=s._teinte(teinte)); t['U'] = convexite(t['P'], t['N'], t['F']) * .5; bpy.data.objects.remove(o); s.l.append(tourner(t, ry, rx, rz, c)); return s
    def plaque(s, P, mat, teinte=None, uv=None, use=0, fil='y'):
        """Un quadrilatère : quatre points dans l'ordre, vus de face. uv : ses coins, sinon en centimètres."""
        P = np.array(P, float); n = np.cross(P[1] - P[0], P[2] - P[0]); n /= np.linalg.norm(n); a, b = np.linalg.norm(P[1] - P[0]), np.linalg.norm(P[3] - P[0]); s.l.append(dict(P=P, N=np.tile(n, (4, 1)), UV=np.array(uv if uv is not None else [(0, 0), (a, 0), (a, b), (0, b)], float), F=np.array([[0, 1, 2], [0, 2, 3]]), M=np.full(2, NUM[mat]), T=np.tile(s._teinte(teinte), (4, 1)), U=np.full(4, use))); return s
    def deformer(s, f):
        for t in s.l: t['P'] = f(t['P'])
        return s
    def vivre(s, amp=.12, echelle=34):
        """Rien n'est tout à fait droit."""
        g = s.g; return s.deformer(lambda P: P + bruit(P, echelle, g) * np.array([amp, amp * .5, amp]) * np.clip(P[:, 1:2] / 12, 0, 1))
    def garder(s, nom, taille=None): r = joindre(s.l); return garder(nom, r, SORTIE, taille=taille if taille is not None else r['P'].max(0) - r['P'].min(0))
