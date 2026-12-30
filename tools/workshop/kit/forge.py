"""Outils pour façonner des objets dans Blender, dans le repère de l'atelier : centimètres, x à droite, y en haut, z vers le visiteur.
Blender n'est qu'une forge : ce qui en sort est un tableau de sommets (formes/*.npz), que geo.Maille sait lire. Voir README.md.
"""
import bpy, bmesh, math, json, os, sys
import numpy as np
from mathutils import Vector, Matrix, noise

MATIERES = ['acajou', 'sol', 'mur', 'carton', 'toile', 'cuir', 'marbre', 'tranche', 'papier', 'imprime', 'metal', 'vinyle',
            'ficelle', 'ruban', 'verre', 'dehors', 'tube', 'texte', 'craie', 'une', 'bleu', 'couverture']
NUM = {n: i for i, n in enumerate(MATIERES)}

def vider():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.unit_settings.system = 'NONE'; s.gravity = (0, -98.1, 0); return s

def objet(nom, P, F, lisse=True):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(map(float, p)) for p in P], [], [tuple(map(int, f)) for f in F]); me.update()
    o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o)
    if lisse: me.shade_smooth()
    return o

def de_bm(nom, bm, lisse=True):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o)
    if lisse: me.shade_smooth()
    return o

def grille(f, nu, nv, nom='grille'):
    """Surface f(u, v) → (x, y, z), u et v de 0 à 1."""
    P = [f(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]
    F = [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)]
    return objet(nom, P, F)

def bloc(l, h, p, b=.2, seg=2, pas=0, nom='bloc', profil=.5):
    """Boîte centrée aux arêtes arrondies ; pas : coupée tous les tant de centimètres, pour la lumière."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(l, h, p), verts=bm.verts)
    if b: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(b, min(l, h, p) * .48), segments=seg, profile=profil, affect='EDGES')
    if pas: trancher(bm, pas)
    return de_bm(nom, bm)

def trancher(bm, pas):
    for k in range(3):
        x = [v.co[k] for v in bm.verts]; a, z = min(x), max(x); n = max(1, round((z - a) / pas)); d = Vector((0, 0, 0)); d[k] = 1
        for i in range(1, n):
            c = Vector((0, 0, 0)); c[k] = a + (z - a) * i / n
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=d)

def modif(o, genre, **k):
    m = o.modifiers.new(genre.lower(), genre)
    for a, v in k.items(): setattr(m, a, v)
    return m

def figer(o):
    """Applique les modificateurs."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); vieux = o.data
    o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(vieux); return o

def deformer(o, f):
    me = o.data; n = len(me.vertices); P = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', P); P = np.asarray(f(P.reshape(-1, 3).astype(float)), np.float32); me.vertices.foreach_set('co', P.ravel()); me.update(); return o

noise.seed_set(71)   # sans quoi Blender tire son bruit de l'heure qu'il est : deux passages donneraient deux formes
def bruit(P, echelle, graine=0., octaves=2):
    """Bruit lisse à trois dimensions, trois composantes de -1 à 1."""
    return np.array([noise.turbulence_vector(Vector(p) / echelle + Vector((graine * 7.31, graine * 3.17, graine * 5.77)), octaves, False) for p in P])

def attribut(o, nom, val):
    me = o.data
    if nom in me.attributes: me.attributes.remove(me.attributes[nom])
    a = me.attributes.new(nom, 'FLOAT' if np.ndim(val) == 1 else 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('value' if np.ndim(val) == 1 else 'vector', np.asarray(val, np.float32).ravel()); return o

def points(o): me = o.data; P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)

def copier_normales(o, haut, dist=1.):
    """Les normales d'une forme fine, sur la forme légère : elle garde son modelé avec dix fois moins de sommets."""
    m = modif(o, 'DATA_TRANSFER', object=haut, use_loop_data=True, data_types_loops={'CUSTOM_NORMAL'}, loop_mapping='POLYINTERP_NEAREST'); return m

def convexite(P, N, F):
    """À quel point chaque sommet est sur une arête saillante (0 à 1) : c'est là que l'usure se voit."""
    n = len(P); s = np.zeros(n); c = np.zeros(n)
    for a, b in ((0, 1), (1, 2), (2, 0)):
        i, j = F[:, a], F[:, b]; d = P[j] - P[i]; l = np.maximum(np.linalg.norm(d, axis=1), 1e-6); q = (N[i] * d).sum(1) / l; np.add.at(s, i, -q); np.add.at(c, i, 1); q = (N[j] * -d).sum(1) / l; np.add.at(s, j, -q); np.add.at(c, j, 1)
    return np.clip(s / np.maximum(c, 1) * 2.2, 0, 1)

def tableau(o, mat, fil='x', teinte=(1, 1, 1), usure=None, uv=None, uv0=(0, 0)):
    """Un objet de Blender → les tableaux de l'atelier. fil : l'axe que suit la texture en v. uv : un attribut de l'objet, ou une fonction (points, normales) → centimètres ; sinon, une projection par face."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
    M = np.array(o.matrix_world); nl = len(me.loops); nv = len(me.vertices); nt = len(me.loop_triangles)
    P = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    CN = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', CN); CN = CN.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); CN /= np.maximum(np.linalg.norm(CN, axis=1, keepdims=True), 1e-9)
    LV = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', LV); TL = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', TL); TL = TL.reshape(-1, 3)
    L = TL.ravel(); p, n = P[LV[L]], CN[L]; g = np.cross(p[1::3] - p[0::3], p[2::3] - p[0::3]); g = np.repeat(g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12), 3, 0)
    if uv is None:
        k = np.abs(g).argmax(1); q = 'xyz'.index(fil); w = np.zeros((len(p), 2))
        for a in range(3):
            m = k == a; i, j = [b for b in range(3) if b != a]; iu, iv = (i, j) if j == q or q == a else (j, i); w[m, 0] = p[m, iu] * np.sign(g[m, a]); w[m, 1] = p[m, iv] + a * 11.3
    elif isinstance(uv, str): w = np.zeros((nv, 3), np.float32).ravel(); me.attributes[uv].data.foreach_get('vector', w); w = w.reshape(nv, 3)[LV[L], :2].astype(float)
    else: w = np.asarray(uv(p, g), float)
    w = w + np.asarray(uv0); at = lambda nom, c: (lambda v: (me.attributes[nom].data.foreach_get('value' if c == 1 else 'vector', v), v)[1])(np.empty(nv * c, np.float32)).reshape((nv,) if c == 1 else (nv, c))[LV[L]] if nom in me.attributes else None
    u = at('usure', 1); u = u if u is not None else np.full(len(p), 0. if usure is None else usure); t = at('teinte', 3); t = (t if t is not None else np.ones((len(p), 3))) * np.asarray(teinte)
    R = np.round(np.concatenate([p * 200, n * 60, w * 100, u[:, None] * 40, t * 60], 1)).astype(np.int64); _, i, j = np.unique(R, axis=0, return_index=True, return_inverse=True); F = j.reshape(-1, 3)
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; e.to_mesh_clear()
    return dict(P=p[i], N=n[i], UV=w[i], F=F, M=np.full(len(F), NUM[mat]), T=t[i], U=u[i])

def joindre(l):
    d = np.cumsum([0] + [len(x['P']) for x in l[:-1]]); r = {k: np.concatenate([x[k] for x in l]) for k in ('P', 'N', 'UV', 'M', 'T', 'U')}; r['F'] = np.concatenate([x['F'] + o for x, o in zip(l, d)]); return r

def garder(nom, l, dossier, **plus):
    """Écrit une forme. Les nombres sont courts : un demi-dixième de millimètre pour les places."""
    r = joindre(l) if isinstance(l, list) else l; os.makedirs(dossier, exist_ok=True)
    np.savez_compressed(os.path.join(dossier, nom + '.npz'), P=np.round(r['P'] * 200).astype(np.int32), N=np.round(r['N'] * 127).astype(np.int8), UV=np.round(r['UV'] * 50).astype(np.int16 if np.abs(r['UV']).max() < 650 else np.int32),
                        F=r['F'].astype(np.uint16 if len(r['P']) < 65536 else np.uint32), M=r['M'].astype(np.uint8), T=np.round(np.clip(r['T'], 0, 4) * 60).astype(np.uint8), U=np.round(np.clip(r['U'], 0, 1) * 200).astype(np.uint8), **{k: np.asarray(v) for k, v in plus.items()})
    lo, hi = r['P'].min(0), r['P'].max(0); print(f"{nom:26} {len(r['P']):6} sommets {len(r['F']):6} faces   {' × '.join(f'{a:.1f}' for a in hi - lo)} cm"); return r
