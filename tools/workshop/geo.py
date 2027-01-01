"""Outils de forme, en centimètres. x à droite, y en haut, z vers le visiteur.

Une Maille porte tout ce que la page doit savoir d'un objet : positions, normales, texture (en centimètres),
matière de chaque face, teinte, usure des arêtes. Une déformation recalcule les normales toute seule.
"""
import numpy as np

MATIERES = ['acajou', 'sol', 'mur', 'carton', 'toile', 'cuir', 'marbre', 'tranche', 'papier', 'imprime', 'metal', 'vinyle',
            'ficelle', 'ruban', 'verre', 'dehors', 'tube', 'texte', 'craie', 'une', 'bleu', 'couverture']   # couverture : la photographie d'une vraie une
NUM = {n: i for i, n in enumerate(MATIERES)}
F32 = np.float32


class Maille:
    def __init__(s, P, N, UV, F, mat, teinte=(1, 1, 1), usure=0.0):
        s.P = np.asarray(P, F32).reshape(-1, 3); n = len(s.P); s.N = np.asarray(N, F32).reshape(-1, 3); s.UV = np.asarray(UV, F32).reshape(-1, 2)
        s.F = np.asarray(F, np.int32).reshape(-1, 3)
        s.M = np.full(len(s.F), NUM[mat], np.int16) if isinstance(mat, str) else np.asarray(mat, np.int16)
        s.T = np.broadcast_to(np.asarray(teinte, F32), (n, 3)).copy(); s.U = np.broadcast_to(np.asarray(usure, F32), (n,)).copy(); s.O = np.zeros(n, np.int32)

    def copie(s): m = Maille(s.P.copy(), s.N.copy(), s.UV.copy(), s.F.copy(), s.M.copy(), s.T.copy(), s.U.copy()); m.O = s.O.copy(); return m

    def tr(s, t=(0, 0, 0), ry=0.0, rx=0.0, rz=0.0, k=1.0):
        """Échelle, puis rotation autour de x, z et y (en radians), puis déplacement."""
        R = rot(ry, rx, rz); m = s.copie(); m.P = (m.P * k) @ R.T.astype(F32) + np.asarray(t, F32); m.N = m.N @ R.T.astype(F32); return m

    def mat4(s, M): m = s.copie(); M = np.asarray(M, F32); m.P = m.P @ M[:3, :3].T + M[:3, 3]; m.N = unit(m.N @ np.linalg.inv(M[:3, :3])); return m

    def deformer(s, f, e=0.02):
        """Applique f (points → points) et suit la surface pour les normales."""
        m = s.copie(); a = np.where(np.abs(m.N[:, :1]) < 0.8, np.array([[1, 0, 0]], F32), np.array([[0, 1, 0]], F32))
        t1 = unit(np.cross(m.N, a)); t2 = np.cross(m.N, t1); P = s.P.astype(np.float64)
        q = f(P.copy()); d1 = f(P + e * t1) - q; d2 = f(P + e * t2) - q
        m.P = q.astype(F32); m.N = unit(np.cross(d1, d2)).astype(F32); return m

    def teinter(s, c): m = s.copie(); m.T = m.T * np.asarray(c, F32); return m
    def decaler(s, du, dv): m = s.copie(); m.UV = m.UV + np.array([du, dv], F32); return m
    def objet(s, n): m = s.copie(); m.O[:] = n; return m
    def matiere(s, nom): m = s.copie(); m.M[:] = NUM[nom]; return m
    def miroir(s, axe): m = s.copie(); m.P[:, axe] *= -1; m.N[:, axe] *= -1; m.F = m.F[:, ::-1]; return m
    @property
    def lo(s): return s.P.min(0)
    @property
    def hi(s): return s.P.max(0)


def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def rot(ry=0.0, rx=0.0, rz=0.0):
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]])
    return Y @ Z @ X

def fusion(l):
    l = [m for m in l if m is not None and len(m.P)]; d = np.cumsum([0] + [len(m.P) for m in l[:-1]])
    r = Maille.__new__(Maille)
    for k in ('P', 'N', 'UV', 'M', 'T', 'U', 'O'): setattr(r, k, np.concatenate([getattr(m, k) for m in l]))
    r.F = np.concatenate([m.F + o for m, o in zip(l, d)]); return r

def orienter(m):
    """Chaque face tourne dans le sens que disent ses normales."""
    a, b, c = m.P[m.F[:, 0]], m.P[m.F[:, 1]], m.P[m.F[:, 2]]; g = np.cross(b - a, c - a); n = m.N[m.F].sum(1)
    k = (g * n).sum(1) < 0; m.F[k] = m.F[k][:, ::-1]; ok = (g ** 2).sum(1) > 1e-12; m.F = m.F[ok]; m.M = m.M[ok]; return m

def quads(nu, nv, o=0):
    i = np.arange(nu)[:, None] * (nv + 1) + np.arange(nv)[None] + o; i = i.ravel(); a, b, c, d = i, i + nv + 1, i + nv + 2, i + 1
    return np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])

def boite(l, h, p, b=0.2, pas=6.0, mat='acajou', fil='x', teinte=(1, 1, 1), uv0=(0, 0), usure=1.0, sans=()):
    """Boîte centrée, arêtes cassées de b, faces découpées tous les `pas`. fil : l'axe que suit la texture en v.
    sans : faces à ne pas faire, par exemple ('-y',)."""
    a = np.array([l, h, p]) / 2; b = min(b, a.min() * 0.95); g = 'xyz'.index(fil)
    pas = np.broadcast_to(pas, (3,))  # pas commun ou propre à chaque axe
    s2 = [np.linspace(-a[i] + b, a[i] - b, max(1, int(np.ceil((2 * a[i] - 2 * b) / pas[i]))) + 1) for i in range(3)]
    P, N, UV, F, U = [], [], [], [], []; bord = {}; n0 = 0; ote = {('xyz'.index(q[1]), 1 if q[0] == '+' else -1) for q in sans}
    for k in range(3):
        i, j = [q for q in range(3) if q != k]; iu, iv = (i, j) if j == g or g == k else (j, i)
        for s in (-1, 1):
            A, B = np.meshgrid(s2[i], s2[j], indexing='ij'); Q = np.zeros(A.shape + (3,)); Q[..., i] = A; Q[..., j] = B; Q[..., k] = s * a[k]
            n = np.zeros(3); n[k] = s; q = Q.reshape(-1, 3); uv = np.stack([q[:, iu] * (s if iu == i else 1), q[:, iv]], 1) + np.array(uv0) + np.array([k * 23.7 + (s + 1) * 9.1, k * 11.3 + (s + 1) * 6.7])
            bord[k, s] = (q.reshape(Q.shape), uv.reshape(Q.shape[:2] + (2,)), n)
            if (k, s) in ote: continue
            P.append(q); N.append(np.tile(n, (len(q), 1))); UV.append(uv); U.append(np.zeros(len(q))); F.append(quads(len(s2[i]) - 1, len(s2[j]) - 1, n0)); n0 += len(q)
    if b > 0:
        def rang(k, s, axe, cote):   # sommets du bord de la face (k, s) du côté (axe, cote)
            Q, uv, n = bord[k, s]; i, j = [q for q in range(3) if q != k]; ix = -1 if cote > 0 else 0
            return (Q[ix], uv[ix], n) if axe == i else (Q[:, ix], uv[:, ix], n)
        for k in range(3):
            for m in range(k + 1, 3):
                for s in (-1, 1):
                    for t in (-1, 1):
                        if (k, s) in ote or (m, t) in ote: continue
                        p1, u1, n1 = rang(k, s, m, t); p2, u2, n2 = rang(m, t, k, s); q = len(p1)
                        P += [p1, p2]; N += [np.tile(n1, (q, 1)), np.tile(n2, (q, 1))]; UV += [u1, u1 + 0.3]; U.append(np.ones(2 * q) * usure)
                        i = np.arange(q - 1); F.append(np.concatenate([np.stack([i, i + 1, i + q + 1], 1), np.stack([i, i + q + 1, i + q], 1)]) + n0); n0 += 2 * q
        for s in (-1, 1):
            for t in (-1, 1):
                for r in (-1, 1):
                    if {(0, s), (1, t), (2, r)} & ote: continue
                    P.append(np.array([[s * a[0], t * (a[1] - b), r * (a[2] - b)], [s * (a[0] - b), t * a[1], r * (a[2] - b)], [s * (a[0] - b), t * (a[1] - b), r * a[2]]]))
                    N.append(np.array([[s, 0, 0], [0, t, 0], [0, 0, r]], float)); UV.append(np.zeros((3, 2)) + np.array(uv0)); U.append(np.ones(3) * usure); F.append(np.array([[0, 1, 2]]) + n0); n0 += 3
    return orienter(Maille(np.concatenate(P), np.concatenate(N), np.concatenate(UV), np.concatenate(F), mat, teinte, np.concatenate(U)))

def nappe(f, nu, nv, mat='papier', teinte=(1, 1, 1), l=1.0, h=1.0, epais=0.0, dos=None, uv0=(0, 0), usure=0.0):
    """Surface f(u, v) → points. l, h : taille en centimètres, pour la texture. epais > 0 : deux faces."""
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); u, v = u.ravel(), v.ravel(); e = 1e-3
    P = f(u, v); N = unit(np.cross(f(u + e, v) - f(u - e, v), f(u, v + e) - f(u, v - e))); UV = np.stack([u * l + uv0[0], v * h + uv0[1]], 1); F = quads(nu, nv)
    if not epais: return orienter(Maille(P, N, UV, F, mat, teinte, usure))
    a = Maille(P + N * epais / 2, N, UV, F, mat, teinte, usure); b = Maille(P - N * epais / 2, -N, UV * [1, 1], F[:, ::-1], dos or mat, teinte, usure)
    # chants
    idx = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1); tour = np.concatenate([idx[:, 0], idx[-1, 1:], idx[-2::-1, -1], idx[0, -2::-1]])
    q = P[tour]; t = np.gradient(q, axis=0); m = unit(np.cross(t, N[tour])); c = P.mean(0); m *= np.sign(((q - c) * m).sum(1, keepdims=True) + 1e-9); k = len(tour)
    Q = np.concatenate([q + N[tour] * epais / 2, q - N[tour] * epais / 2]); i = np.arange(k - 1); G = np.concatenate([np.stack([i, i + 1, i + k + 1], 1), np.stack([i, i + k + 1, i + k], 1)])
    w = np.concatenate([UV[tour], UV[tour] + 0.1]); return orienter(fusion([a, b, Maille(Q, np.concatenate([m, m]), w, G, mat, teinte, 1.0)]))

def tube(pts, r, n=6, mat='ficelle', teinte=(1, 1, 1), ferme=False, k=1.0, bouts=True):
    pts = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(pts),)); t = unit(np.gradient(pts, axis=0)) if not ferme else unit(np.roll(pts, -1, 0) - np.roll(pts, 1, 0))
    a = np.array([0, 1.0, 0]) if abs(t[0, 1]) < 0.9 else np.array([1.0, 0, 0]); x = unit(np.cross(a, t[0])); X = []
    for i in range(len(pts)): x = x - t[i] * (x @ t[i]); x = x / max(np.linalg.norm(x), 1e-9); X.append(x)
    X = np.array(X); Y = np.cross(t, X); w = np.linspace(0, 2 * np.pi, n + 1); N = X[:, None] * np.cos(w)[None, :, None] + Y[:, None] * np.sin(w)[None, :, None]
    P = pts[:, None] + N * r[:, None, None]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); UV = np.stack(np.broadcast_arrays(w[None] / 6.283 * k, s[:, None]), -1)
    q = [Maille(P, N, UV, quads(len(pts) - 1, n), mat, teinte)]
    if ferme: P2 = np.stack([P[-1], P[0]]); q.append(Maille(P2, np.stack([N[-1], N[0]]), np.zeros((2 * (n + 1), 2)), quads(1, n), mat, teinte))
    elif bouts:
        for i, s1 in ((0, -1), (-1, 1)): P3 = np.concatenate([pts[i][None], P[i]]); j = np.arange(1, n + 1); q.append(Maille(P3, np.tile(t[i] * s1, (n + 2, 1)), np.zeros((n + 2, 2)), np.stack([np.zeros(n, int), j, j + 1], 1), mat, teinte))
    return orienter(fusion(q))

def tour(profil, n=20, mat='metal', teinte=(1, 1, 1), vif=40.0):
    """Solide de révolution autour de y. profil : [(rayon, hauteur)…], de bas en haut ; vif : angle au-delà duquel l'arête reste nette."""
    p = np.asarray(profil, float); d = unit(np.diff(p, axis=0)); m = np.stack([d[:, 1], -d[:, 0]], 1); R, H, NN = [], [], []; w = np.linspace(0, 2 * np.pi, n + 1); out = []
    for i in range(len(p) - 1):
        a = unit((m[i] + m[i - 1])[None])[0] if i and m[i] @ m[i - 1] > np.cos(np.radians(vif)) else m[i]; b = unit((m[i] + m[i + 1])[None])[0] if i + 1 < len(m) and m[i] @ m[i + 1] > np.cos(np.radians(vif)) else m[i]
        P = np.stack([np.stack([p[j, 0] * np.cos(w), np.full(n + 1, p[j, 1]), p[j, 0] * np.sin(w)], 1) for j in (i, i + 1)]); N = np.stack([np.stack([q[0] * np.cos(w), np.full(n + 1, q[1]), q[0] * np.sin(w)], 1) for q in (a, b)])
        UV = np.stack(np.broadcast_arrays(w[None] * max(p[i, 0], p[i + 1, 0]), p[[i, i + 1], 1][:, None]), -1); out.append(Maille(P, N, UV, quads(1, n), mat, teinte))
    return orienter(fusion(out))

def profil(pts, long, axe='x', seg=1, mat='papier', teinte=(1, 1, 1), lisse=(), bouts=True, mbout=None, uk=(1, 1)):
    """Extrude un contour convexe fermé [(a, b)…] le long d'un axe. lisse : numéros des sommets arrondis."""
    q = np.asarray(pts, float); n = len(q); ai = np.roll(q, -1, 0) - q; if_cw = np.sign((q[:, 0] * np.roll(q, -1, 0)[:, 1] - np.roll(q, -1, 0)[:, 0] * q[:, 1]).sum()); m = unit(np.stack([ai[:, 1], -ai[:, 0]], 1)) * if_cw
    k = 'xyz'.index(axe); i, j = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[k]; s = np.linspace(-long / 2, long / 2, seg + 1); out = []; c = np.concatenate([[0], np.cumsum(np.linalg.norm(ai, axis=1))])
    def pt(a, b, t): P = np.zeros((len(t), 3)); P[:, i] = a; P[:, j] = b; P[:, k] = t; return P
    for e in range(n):
        f = (e + 1) % n; na = unit((m[e] + m[e - 1])[None])[0] if e in lisse else m[e]; nb = unit((m[e] + m[f])[None])[0] if f in lisse else m[e]
        P = np.concatenate([pt(*q[e], s), pt(*q[f], s)]); N = np.concatenate([pt(*na, s * 0), pt(*nb, s * 0)]); UV = np.concatenate([np.stack([s * uk[0], np.full(len(s), c[e] * uk[1])], 1), np.stack([s * uk[0], np.full(len(s), c[e + 1] * uk[1])], 1)])
        out.append(Maille(P, N, UV, quads(1, seg), mat, teinte))
    if bouts:
        for t in (-1, 1):
            P = np.concatenate([pt(*q.mean(0), np.array([t * long / 2])), np.concatenate([pt(*x, np.array([t * long / 2])) for x in q])]); N = np.zeros((n + 1, 3)); N[:, k] = t; r = np.arange(n)
            out.append(Maille(P, N, np.stack([P[:, i], P[:, j]], 1), np.stack([np.zeros(n, int), r + 1, (r + 1) % n + 1], 1), mbout or mat, teinte))
    return orienter(fusion(out))

def onde(rng, amp, echelle, n=5):
    """Petit bruit lisse à trois dimensions : somme de sinus tirés au sort. Rend f(points) → valeur."""
    k = rng.normal(0, 1, (n, 3)) / echelle * 2.2; p = rng.uniform(0, 6.283, n); a = rng.normal(0, 1, n); a = a / np.sqrt((a ** 2).sum()) * amp * 1.41
    return lambda P: (np.sin(P @ k.T + p) * a).sum(-1)

def couleur(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))
