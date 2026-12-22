"""Explosions, shock dust, smoke and fire for the effect books, rendered as real volumes in Cycles.
Red holds the glow of the fire, green the smoke lit from the upper left: pack.py turns both into one small sheet, and
the game (gfx/fxsheet.ts) recolours it for every element.
  blender --background --factory-startup -t 3 --python art/fx/fx.py -- blast0 blast1 ring puff flame [--frames 3,6]
One picture at a time; while a game is running it leaves the graphics card alone and uses three idle threads."""
import bpy, math, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'cache')
args = sys.argv[sys.argv.index('--') + 1:]
only = None
if '--frames' in args: k = args.index('--frames'); only = [int(v) for v in args[k + 1].split(',')]; args = args[:k]
COUNT = {'blast': 14, 'ring': 10, 'puff': 10, 'flame': 20}
SIZE = 208

def gaming():
    out = subprocess.run(['tasklist'], capture_output=True, text=True, errors='ignore').stdout.lower()
    return any(g in out for g in ('league of legends.exe', 'valorant-win64', 'cs2.exe', 'fortniteclient', 'rocketleague'))

bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene; s.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = kind; prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            s.cycles.device = 'GPU'; break
    except Exception: pass
GPU = s.cycles.device == 'GPU'
s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.volume_bounces = 3; s.cycles.max_bounces = 5
s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.resolution_percentage = 100
s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '8'
EL = math.radians(42)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.9; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
co.location = (0, -10 * math.cos(EL), 10 * math.sin(EL)); co.rotation_euler = (math.pi / 2 - EL, 0, 0)
sun = bpy.data.lights.new('s', 'SUN'); sun.color = (0, 1, 0); sun.energy = 15; sun.angle = 0.1; so = bpy.data.objects.new('s', sun); s.collection.objects.link(so); so.rotation_euler = (math.radians(38), math.radians(-42), 0)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 1, 0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.4

class N:
    """A small way to write shader maths."""
    def __init__(self, tree): self.t = tree; tree.nodes.clear()
    def node(self, kind, **kw):
        n = self.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def put(self, v, sock):
        if hasattr(v, 'is_output'): self.t.links.new(v, sock)
        else: sock.default_value = v
    def m(self, op, a, b=0.0, c=0.0, clamp=False):
        n = self.node('ShaderNodeMath', operation=op, use_clamp=clamp)
        for v, i in zip((a, b, c), n.inputs): self.put(v, i)
        return n.outputs[0]
    def step(self, a, b, x):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); self.put(x, n.inputs['Value']); self.put(a, n.inputs['From Min']); self.put(b, n.inputs['From Max']); return n.outputs[0]
    def noise(self, vec, scale, detail, rough, seed):
        n = self.node('ShaderNodeTexNoise', noise_dimensions='4D'); self.put(vec, n.inputs['Vector']); n.inputs['W'].default_value = seed; n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        return n.outputs[0]
    def cells(self, vec, scale, seed):
        n = self.node('ShaderNodeTexVoronoi', voronoi_dimensions='4D', feature='SMOOTH_F1'); self.put(vec, n.inputs['Vector']); n.inputs['W'].default_value = seed; n.inputs['Scale'].default_value = scale; n.inputs['Smoothness'].default_value = 0.35
        return n.outputs['Distance']

def build(kind, seed, i):
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    n = COUNT[kind]; t = i / (n - 1)
    bpy.ops.mesh.primitive_cube_add(size=2.8); box = bpy.context.object
    mat = bpy.data.materials.new('v'); mat.use_nodes = True; box.data.materials.append(mat); q = N(mat.node_tree); m = q.m
    pos = q.node('ShaderNodeTexCoord').outputs['Object']
    def shift(v, off, k):
        a = q.node('ShaderNodeVectorMath', operation='SUBTRACT'); q.put(v, a.inputs[0]); a.inputs[1].default_value = off
        b = q.node('ShaderNodeVectorMath', operation='SCALE'); q.put(a.outputs[0], b.inputs[0]); b.inputs['Scale'].default_value = k; return b.outputs[0]
    def length(v): a = q.node('ShaderNodeVectorMath', operation='LENGTH'); q.put(v, a.inputs[0]); return a.outputs['Value']
    def xyz(v): a = q.node('ShaderNodeSeparateXYZ'); q.put(v, a.inputs[0]); return a.outputs
    W = seed * 7.3 + 1; cam.ortho_scale = {'blast': 2.2, 'puff': 1.95, 'ring': 2.9, 'flame': 2.25}[kind]
    if kind in ('blast', 'puff'):
        R = (0.34 + 0.66 * (1 - (1 - t) ** 3.2)) * (1.02 if kind == 'blast' else 0.86); up = 0.34 * max(0, t - 0.25) ** 1.2
        p = shift(pos, (0, 0, up), 1 / R); r = length(p)
        # cauliflower: big rounded cells, broken up by finer noise that boils a little from frame to frame
        lumps = m('SUBTRACT', 0.5, q.cells(p, 2.15, W + t * 0.3)); fine = m('SUBTRACT', q.noise(p, 4.2, 5, 0.6, W + t * 0.7), 0.5)
        edge = m('ADD', m('MULTIPLY_ADD', lumps, 0.95, 0.78), m('MULTIPLY', fine, 0.3))
        gone = max(0, (t - 0.42) / 0.58)
        holes = m('MULTIPLY', q.noise(p, 2.2, 4, 0.62, W + 40 + t * 0.7), (1.7 if kind == 'blast' else 1.15) * gone ** 1.3)
        body = m('SUBTRACT', m('SUBTRACT', edge, r), holes)
        dens = m('MULTIPLY', q.step(0.0, 0.07, body), (26 if kind == 'blast' else 13) * (1 - 0.72 * gone) / R)
        if kind == 'blast':
            # hot inside and in the gaps between the lumps; it cools from the outside in
            cool = 1.3 - 1.7 * t ** 0.75
            heat = m('ADD', m('MULTIPLY_ADD', lumps, -1.9, cool), m('MULTIPLY', fine, 1.0)); heat = m('SUBTRACT', heat, m('MULTIPLY', r, 0.5 * t + 0.1)); heat = m('MAXIMUM', heat, 0.0)
            glow = m('MULTIPLY', m('POWER', heat, 1.7), 9.0 * dens_scale(t))
        else: glow = 0.0
    elif kind == 'ring':
        R = 0.3 + 0.98 * (1 - (1 - t) ** 2.4); c = xyz(pos); rxy = m('SQRT', m('ADD', m('POWER', c[0], 2), m('POWER', c[1], 2)))
        a = m('SUBTRACT', rxy, R * 0.92); z = m('MULTIPLY', m('SUBTRACT', c[2], 0.02 + 0.1 * t), 1.25); d = m('SQRT', m('ADD', m('POWER', a, 2), m('POWER', z, 2)))
        fine = m('SUBTRACT', q.noise(pos, 4.6, 5, 0.62, W + t * 1.2), 0.5); lumps = m('SUBTRACT', 0.5, q.cells(pos, 3.6, W + t * 0.5))
        wide = 0.15 + 0.09 * math.sin(math.pi * min(1, t * 1.2)); body = m('SUBTRACT', m('ADD', wide, m('ADD', m('MULTIPLY', lumps, 0.2), m('MULTIPLY', fine, 0.2))), d)
        body = m('SUBTRACT', body, m('MULTIPLY', q.noise(pos, 3.0, 4, 0.6, W + 60), 0.42 * max(0, t - 0.4)))
        dens = m('MULTIPLY', q.step(0.0, 0.04, body), 24 * (1 - 0.7 * t)); glow = 0.0
    else:
        # a fire standing on the ground: a tapering column with the turbulence running upwards
        c = xyz(pos); z = m('ADD', c[2], 0.95); sc = i / 12 * 1.9
        q2 = shift(pos, (0, 0, sc), 1.0); lick = m('SUBTRACT', q.noise(q2, 2.5, 4, 0.55, W), 0.5); side = m('SUBTRACT', q.noise(q2, 1.1, 2, 0.5, W + 20), 0.5)
        x = m('ADD', c[0], m('MULTIPLY', m('MULTIPLY', side, z), 0.75)); rxy = m('SQRT', m('ADD', m('POWER', x, 2), m('POWER', c[1], 2)))
        wide = m('MULTIPLY', m('POWER', m('MAXIMUM', m('SUBTRACT', 1.0, m('DIVIDE', z, 2.05)), 0.0), 0.8), 0.5); foot = q.step(-0.02, 0.28, z)
        body = m('SUBTRACT', m('MULTIPLY', m('ADD', wide, m('MULTIPLY', m('MULTIPLY', lick, m('ADD', 0.3, z)), 1.45)), foot), rxy)
        dens = m('MULTIPLY', q.step(0.0, 0.1, body), 9.0); heat = m('MAXIMUM', m('SUBTRACT', m('MULTIPLY_ADD', body, 3.6, 0.62), m('MULTIPLY', z, 0.3)), 0.0); glow = m('MULTIPLY', m('POWER', heat, 1.8), 2.3)
    v = q.node('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (0.9, 0.62, 0.9, 1); v.inputs['Anisotropy'].default_value = 0.15; q.put(dens, v.inputs['Density'])
    v.inputs['Emission Color'].default_value = (1, 0, 0, 1)
    q.put(m('MULTIPLY', glow, q.step(0.0, 0.5, dens)) if hasattr(glow, 'is_output') else glow, v.inputs['Emission Strength'])
    o = q.node('ShaderNodeOutputMaterial'); mat.node_tree.links.new(v.outputs[0], o.inputs['Volume'])

def dens_scale(t): return 1.0 if t > 0.12 else 1.6

for a in args:
    kind = a.rstrip('0123456789'); seed = int(a[len(kind):] or 0)
    for i in range(COUNT[kind]):
        if only and i not in only: continue
        path = os.path.join(OUT, f'{a}_{i:02d}.png')
        if os.path.exists(path) and not only: continue
        # Beside a game the graphics card stays free: three idle threads march through a smaller picture in bigger steps.
        cpu = gaming() or not GPU; s.cycles.device = 'CPU' if cpu else 'GPU'; s.cycles.samples = 10 if cpu else 40
        s.cycles.volume_biased = cpu; s.cycles.volume_step_rate = 1.0; s.cycles.volume_max_steps = 96; s.cycles.volume_bounces = 0 if cpu else 3
        s.render.resolution_x = s.render.resolution_y = 128 if cpu else SIZE
        t0 = time.time(); build(kind, seed, i); s.render.filepath = path; bpy.ops.render.render(write_still=True); print('DONE', a, i, round(time.time() - t0, 1), flush=True)
