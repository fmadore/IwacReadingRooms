"""Rendu de contrôle dans Blender (Cycles). blender -b --factory-startup -noaudio --python-exit-code 1 -P rendre.py -- local/salle.npz local/mat local/vues papier.json"""
import bpy, sys, json, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chemins import DATA
from geo import MATIERES
npz, mat, sortie, reg = sys.argv[sys.argv.index('--') + 1:][:4]; R = json.load(open(reg)); D = np.load(npz); J = json.load(open(os.path.join(DATA, 'matieres.json')))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; T = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float) * .01
def vers(p): return tuple(T @ np.array(p, float))

def image(nom, couleur):
    im = bpy.data.images.load(f'{mat}/{nom}.png'); im.colorspace_settings.name = 'sRGB' if couleur else 'Non-Color'; return im
def matiere(nom):
    q = J[nom]; m = bpy.data.materials.new(nom); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); out = n.new('ShaderNodeOutputMaterial')
    if 'emet' in q:
        e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*R.get('dehors', [.9, .95, 1]), 1); e.inputs[1].default_value = R.get('emet', q['emet']); l.new(e.outputs[0], out.inputs[0]); return m
    b = n.new('ShaderNodeBsdfPrincipled'); l.new(b.outputs[0], out.inputs[0]); t = n.new('ShaderNodeAttribute'); t.attribute_name = 'teinte'; u = n.new('ShaderNodeAttribute'); u.attribute_name = 'usure'
    fois = lambda a, c: (lambda x: (setattr(x, 'operation', 'MULTIPLY'), l.new(a, x.inputs[0]), (l.new(c, x.inputs[1]) if hasattr(c, 'type') else setattr(x.inputs[1], 'default_value', c)), x.outputs[0])[-1])(n.new('ShaderNodeVectorMath'))
    c = fois(t.outputs['Vector'], tuple(q['couleur'])); br = n.new('ShaderNodeTexNoise'); br.inputs['Scale'].default_value = 90; br.inputs['Detail'].default_value = 5
    if q['image']:
        uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / q['taille'][0], 1 / q['taille'][1], 1); l.new(uv.outputs[0], mp.inputs[0])
        tc = n.new('ShaderNodeTexImage'); tc.image = image(q['image'], True); l.new(mp.outputs[0], tc.inputs[0]); c = fois(c, tc.outputs[0]); th = n.new('ShaderNodeTexImage'); th.image = image(q['image'] + '-h', False); l.new(mp.outputs[0], th.inputs[0]); tq = n.new('ShaderNodeTexImage'); tq.image = image(q['image'] + '-q', False); l.new(mp.outputs[0], tq.inputs[0])
        bu = n.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = q['relief'] * .01 * 2.2; bu.inputs['Strength'].default_value = 1; l.new(th.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); rug = tq.outputs[0]
    else: v = n.new('ShaderNodeValue'); v.outputs[0].default_value = q['rug']; rug = v.outputs[0]
    s = n.new('ShaderNodeMapRange'); s.inputs[1].default_value = .62; s.inputs[2].default_value = .40; add = n.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = -.32; l.new(u.outputs['Fac'], add.inputs[0]); l.new(br.outputs[0], add.inputs[2]); l.new(add.outputs[0], s.inputs[0])
    ma = n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY'; ma.use_clamp = True; l.new(s.outputs[0], ma.inputs[0]); k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 2.5; k.use_clamp = True; l.new(u.outputs['Fac'], k.inputs[0]); l.new(k.outputs[0], ma.inputs[1])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(ma.outputs[0], mx.inputs[0]); l.new(c, mx.inputs[6]); mx.inputs[7].default_value = (*q['use'], 1); l.new(mx.outputs[2], b.inputs['Base Color']); mr = n.new('ShaderNodeMix'); l.new(ma.outputs[0], mr.inputs[0]); l.new(rug, mr.inputs[2]); mr.inputs[3].default_value = q['userug']; l.new(mr.outputs[0], b.inputs['Roughness'])
    if 'alpha' in q: b.inputs['Alpha'].default_value = q['alpha']
    return m

P, N, UV, F, M, C, U = (D[k] for k in ('P', 'N', 'UV', 'F', 'M', 'T', 'U'))
for i in np.unique(M):
    f = F[M == i]; ids, inv = np.unique(f, return_inverse=True); g = inv.reshape(-1, 3); me = bpy.data.meshes.new(MATIERES[i]); me.from_pydata((P[ids] @ T.T).tolist(), [], g.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(g), bool))
    a = me.attributes.new('teinte', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', C[ids].astype(np.float32).ravel()); a = me.attributes.new('usure', 'FLOAT', 'POINT'); a.data.foreach_set('value', U[ids].astype(np.float32)); uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', UV[ids][g].astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices((N[ids] @ (T.T * 100)).tolist()); o = bpy.data.objects.new(me.name, me); me.materials.append(matiere(MATIERES[i])); sc.collection.objects.link(o)
    if MATIERES[i] in ('verre', 'ruban', 'craie', 'dehors'): o.visible_shadow = False
for s in R.get('lumieres', []):
    if s['type'] == 'soleil': l = bpy.data.lights.new('s', 'SUN'); l.energy = s['force']; l.angle = s.get('angle', .01)
    else: l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = s['taille'][0] * .01, s['taille'][1] * .01; l.energy = s['force']; l.cycles.is_portal = bool(s.get('portail'))
    l.color = s.get('couleur', [1, 1, 1]); o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = vers(s.get('de', [0, 0, 0]))
    from mathutils import Vector
    o.rotation_euler = (Vector(vers(s['dir'])) * 100).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*R.get('ciel', [.6, .7, .8]), 1); w.node_tree.nodes['Background'].inputs[1].default_value = R.get('cielforce', 1)
from mathutils import Vector
import time
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.sensor_fit = 'VERTICAL'; cam.clip_start = .02
r = sc.render; r.engine = 'CYCLES'; r.image_settings.file_format = 'PNG'; r.use_persistent_data = True; c = sc.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 4; c.sample_clamp_indirect = 6; c.use_adaptive_sampling = True; c.adaptive_threshold = .05; c.transparent_max_bounces = 12
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = R.get('look', 'AgX - Medium High Contrast')
for v in R['vues']:
    if len(sys.argv) and R.get('seules') and v['nom'] not in R['seules']: continue
    t = time.time(); cam.angle = np.radians(v.get('champ', 45)); co.location = vers(v['oeil']); d = Vector(vers(v['vise'])) - Vector(vers(v['oeil'])); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); r.resolution_x, r.resolution_y = v.get('taille', R.get('taille', [807, 605])); c.samples = v.get('spp', R.get('spp', 32)); sc.view_settings.exposure = v.get('expo', R.get('expo', 0)); r.filepath = f"{sortie}/{v['nom']}.png"
    bpy.ops.render.render(write_still=True); print('VUE', v['nom'], round(time.time() - t, 1), 's', flush=True)
