"""Regarder des formes du kit sans monter la salle.   blender -b --factory-startup -P planche.py -- scene.json sortie.png

scene.json : { "pieces": [{ "f": "volume-couche-1", "t": [x, y, z], "ry": 0, "rx": 0, "rz": 0, "k": [1, 1, 1], "teinte": [r, g, b] ou { matière : [r, g, b] } }, …],
               "oeil": [x, y, z], "vise": [x, y, z], "champ": 30, "taille": [1400, 800], "prises": 48,
               "couvertures": { "image": "…/unes.webp", "colonnes": 8, "rangs": 9 } }
« f » peut aussi être le chemin d'un fichier .npz (sans « .npz »), au même format ; ses coordonnées de texture, en nombres à virgule, sont alors prises telles quelles : c'est ce qu'il faut pour voir de vraies couvertures.
Les matières sont celles de l'atelier (local/mat), en plus simple : ce n'est pas le rendu de la page, seulement de quoi juger une forme.
"""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *
ICI = os.path.dirname(os.path.abspath(__file__)); MAT = os.path.join(ICI, '..', 'local', 'mat'); S, SORTIE = sys.argv[sys.argv.index('--') + 1:][:2]; S = json.load(open(S, encoding='utf-8')); S = S if isinstance(S, list) else [S]
CM = {'acajou': (100, 200), 'carton': (60, 60), 'toile': (12.8, 12.8), 'cuir': (16, 16), 'marbre': (18, 18), 'tranche': (40, 20), 'papier': (30, 30), 'imprime': (60, 60), 'journaux': (90, 90), 'feuillets': (40, 6), 'iroko': (100, 200), 'mur': (200, 200), 'sol': (320, 320)}
UNI = {'metal': (.30, .31, .32, .45), 'vinyle': (.5, .5, .5, .5), 'ficelle': (1, 1, 1, .9), 'ruban': (.4, .3, .2, .5), 'verre': (.55, .62, .62, .1), 'tube': (1, 1, 1, .3), 'texte': (.9, .9, .85, .8), 'craie': (.02, .02, .025, .8), 'une': (.8, .78, .7, .8), 'bleu': (.05, .11, .45, .7), 'couverture': (.7, .7, .7, .4), 'dehors': (1, 1, 1, 1)}
FORCE = {'toile': 4.0, 'cuir': 4.3}; USE = {'toile': (.34, .31, .26), 'acajou': (.33, .2, .125), 'carton': (.66, .49, .33), 'metal': (.45, .45, .44)}
s = vider(); s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'

def matiere(nom):
    m = bpy.data.materials.new(nom); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); t = n.new('ShaderNodeAttribute'); t.attribute_name = 'teinte'; u = n.new('ShaderNodeAttribute'); u.attribute_name = 'usure'
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(t.outputs['Vector'], x.inputs[7]); nom = {'marbre': S[0].get('marbre', 'feuillets'), 'imprime': S[0].get('imprime', 'journaux'), 'acajou': S[0].get('acajou', 'iroko')}.get(nom, nom); f = S[0]['couvertures']['image'] if nom in ('couverture', 'une') and S[0].get('couvertures') else os.path.join(MAT, nom + '.png'); CM.setdefault(nom, (1, 1))
    if os.path.exists(f):
        uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / CM[nom][0], 1 / CM[nom][1], 1); l.new(uv.outputs[0], mp.inputs[0]); i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f); l.new(mp.outputs[0], i.inputs[0])
        k = n.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; k.inputs['Scale'].default_value = FORCE.get(nom, 1); l.new(i.outputs[0], k.inputs[0]); l.new(k.outputs[0], x.inputs[6]); b.inputs['Roughness'].default_value = .75
        h = os.path.join(MAT, nom + '-h.png')
        if os.path.exists(h): j = n.new('ShaderNodeTexImage'); j.image = bpy.data.images.load(h); j.image.colorspace_settings.name = 'Non-Color'; l.new(mp.outputs[0], j.inputs[0]); p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = .5; p.inputs['Distance'].default_value = .05; l.new(j.outputs[0], p.inputs['Height']); l.new(p.outputs[0], b.inputs['Normal'])
    else: x.inputs[6].default_value = (*UNI[nom][:3], 1); b.inputs['Roughness'].default_value = UNI[nom][3]
    g = n.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = .55; r = n.new('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; l.new(u.outputs['Fac'], r.inputs[0]); r.inputs[1].default_value = .9; q = n.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; l.new(g.outputs[0], q.inputs[0]); q.inputs[1].default_value = .78; l.new(q.outputs[0], r.inputs[2]); c = n.new('ShaderNodeMath'); c.operation = 'MULTIPLY'; c.use_clamp = True; l.new(r.outputs[0], c.inputs[0]); c.inputs[1].default_value = 2.2
    y = n.new('ShaderNodeMix'); y.data_type = 'RGBA'; l.new(c.outputs[0], y.inputs[0]); l.new(x.outputs[2], y.inputs[6]); y.inputs[7].default_value = (*USE.get(nom, (.6, .55, .45)), 1); l.new(y.outputs[2], b.inputs['Base Color']); return m
MATS = {}
def poser(q):
    z = np.load(os.path.join(ICI, 'formes', q['f'] + '.npz')); P = z['P'] / 200 * np.asarray(q.get('k', (1, 1, 1))); N = z['N'] / 127 / np.asarray(q.get('k', (1, 1, 1))); R = np.array(Matrix.Rotation(q.get('ry', 0), 3, 'Y') @ Matrix.Rotation(q.get('rz', 0), 3, 'Z') @ Matrix.Rotation(q.get('rx', 0), 3, 'X')); P = P @ R.T + np.asarray(q.get('t', (0, 0, 0))); N = N @ R.T
    P, N = P[:, [0, 2, 1]] * [1, -1, 1], N[:, [0, 2, 1]] * [1, -1, 1]; F = z['F'].astype(int); F = F[:, ::-1] if np.prod(q.get('k', (1, 1, 1))) < 0 else F; o = objet(q['f'], P, F); me = o.data; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); me.normals_split_custom_set_from_vertices(N.tolist()); uv = me.uv_layers.new(name='uv'); W = z['UV'] / 50 if z['UV'].dtype.kind != 'f' else z['UV'].astype(float); g = S[0].get('couvertures'); v = np.unique(z['F'].astype(int)[np.isin(z['M'], [NUM['couverture'], NUM['une']])]) if g else []
    if len(v): c = np.floor(W[v, 0]); W[v] = np.stack([(c % g['colonnes'] + W[v, 0] - c) / g['colonnes'], 1 - (c // g['colonnes'] + 1 - W[v, 1]) / g['rangs']], 1)   # la case, dans la partie entière
    uv.data.foreach_set('uv', W[F.ravel()].astype(np.float32).ravel())
    T = z['T'] / 60; c = q.get('teinte', (1, 1, 1))
    for nom, c in (c.items() if isinstance(c, dict) else ((None, c),)): v = slice(None) if nom is None else np.unique(z['F'].astype(int)[z['M'] == NUM[nom]]); T[v] = T[v] * np.asarray(c)
    attribut(o, 'teinte', T); attribut(o, 'usure', z['U'] / 200); noms = [MATIERES[i] for i in sorted(set(z['M'].tolist()))]
    for n in noms: MATS.setdefault(n, matiere(n)); me.materials.append(MATS[n])
    me.polygons.foreach_set('material_index', np.array([noms.index(MATIERES[i]) for i in z['M']], np.int32)); me.update()
for n, v in enumerate(S):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for q in v['pieces']: poser(q)
    if v.get('sol', True): sol = objet('sol', [(-3000, -3000, 0), (3000, -3000, 0), (3000, 3000, 0), (-3000, 3000, 0)], [(0, 1, 2, 3)]); m = bpy.data.materials.new('sol'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .32, .31, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8; sol.data.materials.append(m)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    e, c = np.array(v['oeil'], float), np.array(v['vise'], float); d = np.linalg.norm(e - c); l = bpy.data.lights.new('l', 'AREA'); l.size = d * .5; l.energy = d * d * 14; lo = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(lo); pos = c + np.array([-.6, .9, .55]) * d; vers = Vector((pos[0], -pos[2], pos[1])); lo.location = vers; lo.rotation_euler = (Vector((c[0], -c[2], c[1])) - vers).to_track_quat('-Z', 'Y').to_euler()
    k = bpy.data.cameras.new('c'); k.lens_unit = 'FOV'; k.sensor_fit = 'VERTICAL'; k.angle = math.radians(v.get('champ', 30)); k.clip_end = 1e4; ko = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(ko); p = Vector((e[0], -e[2], e[1])); ko.location = p; ko.rotation_euler = (Vector((c[0], -c[2], c[1])) - p).to_track_quat('-Z', 'Y').to_euler(); s.camera = ko
    s.render.resolution_x, s.render.resolution_y = v.get('taille', (1200, 750)); s.cycles.samples = v.get('prises', 40); s.render.filepath = os.path.abspath(SORTIE if len(S) == 1 else SORTIE.replace('.png', f'-{n + 1}.png')); bpy.ops.render.render(write_still=True)
