"""The backdrops of the pick cards, one place per element: blender --background --factory-startup -t 3 --python art/cards/scenes.py -- fire frost ...
100x86 game pixels, rendered at four times the size; pack.py brings them down. The subject stands in the middle, its feet at 70/86."""
import bpy, math, os, random, subprocess, sys
from mathutils import Vector as V
HERE = os.path.dirname(os.path.abspath(__file__)); W, H, SS = 100, 86, 4
args = sys.argv[sys.argv.index('--') + 1:]
gaming = any(g in subprocess.run(['tasklist'], capture_output=True, text=True, errors='ignore').stdout.lower() for g in ('league of legends.exe', 'valorant-win64', 'cs2.exe', 'fortniteclient', 'rocketleague'))

def lin(h, k=1.0):
    if len(h) == 4: h = '#' + ''.join(x * 2 for x in h[1:])
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) * k for x in c) + (1,)

def start(sky, fog, fogk=0.018, amb=0.25):
    global s, mats; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; mats = {}
    s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.cycles.volume_biased = True; s.cycles.volume_max_steps = 32; s.cycles.sample_clamp_indirect = 4
    if not gaming:
        pr = bpy.context.preferences.addons['cycles'].preferences
        try:
            pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; s.cycles.device = 'GPU'
        except Exception: pass
    s.render.resolution_x = W * SS; s.render.resolution_y = H * SS; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - High Contrast'
    cam = bpy.data.cameras.new('c'); cam.lens = 24; o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o
    o.location = (0, -9, 1.7); o.rotation_euler = (math.radians(90), 0, 0); cam.shift_y = 0.19
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; bg.inputs[1].default_value = 1
    co = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(co.outputs['Generated'], sp.inputs[0]); t.links.new(sp.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0.0; e[0].color = lin(sky[0], amb * 4); e[1].position = 0.75; e[1].color = lin(sky[2], amb); m = e.new(0.28); m.color = lin(sky[1], amb * 2)
    if fogk: # a bank of haze between the camera and the end of the street
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 20, 6)); f = bpy.context.object; f.scale = (60, 44, 14); mt = bpy.data.materials.new('fog'); mt.use_nodes = True; n = mt.node_tree; n.nodes.clear(); vs = n.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Color'].default_value = lin(fog); vs.inputs['Density'].default_value = fogk; vs.inputs['Anisotropy'].default_value = 0.4; ou = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(vs.outputs[0], ou.inputs['Volume']); f.data.materials.append(mt)

def mat(name, col, rough=0.8, metal=0.0, em=None, ek=0.0, glass=0.0):
    if name in mats: return mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = lin(em); b.inputs['Emission Strength'].default_value = ek
    if glass: b.inputs['Transmission Weight'].default_value = glass; b.inputs['IOR'].default_value = 1.3
    mats[name] = m; return m
def box(x, y, z, w, d, h, m, rz=0.0, bev=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rz)); o = bpy.context.object; o.scale = (w, d, h); o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2
    return o
def cone(x, y, z, r, h, m, tilt=(0, 0), n=6):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, depth=h, location=(x, y, z + h / 2)); o = bpy.context.object; o.rotation_euler = (tilt[0], tilt[1], random.random() * 3); o.data.materials.append(m); return o
def ball(x, y, z, r, m, sq=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale[2] = sq; o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def light(x, y, z, col, k, r=0.5):
    l = bpy.data.lights.new('l', 'POINT'); l.color = lin(col)[:3]; l.energy = k; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = (x, y, z)
def ground(col, rough, bump=0.25, scale=1.2, crack=None, ck=0.0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 14, 0)); o = bpy.context.object; o.scale = (60, 60, 1); m = mat('ground', col, rough); o.data.materials.append(m); n = m.node_tree; b = n.nodes['Principled BSDF']; tc = n.nodes.new('ShaderNodeNewGeometry')
    v = n.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = scale; n.links.new(tc.outputs['Position'], v.inputs['Vector']); r = n.nodes.new('ShaderNodeMapRange'); r.inputs['From Max'].default_value = 0.08; n.links.new(v.outputs[0], r.inputs['Value'])
    bp = n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.1; n.links.new(r.outputs[0], bp.inputs['Height']); n.links.new(bp.outputs[0], b.inputs['Normal'])
    if crack: # light in the joints
        q = n.nodes.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value = 0.0; q.inputs['From Max'].default_value = 0.06; q.inputs['To Min'].default_value = ck; q.inputs['To Max'].default_value = 0; n.links.new(v.outputs[0], q.inputs['Value']); b.inputs['Emission Color'].default_value = lin(crack); n.links.new(q.outputs[0], b.inputs['Emission Strength'])
def house(side, y, w, h, wall, win, k, lit=0.45, gap=3.6):
    x = side * (gap + w / 2); box(x, y, 0, w, 3.4, h, wall, bev=0.06); box(x, y, h, w + 0.25, 3.65, 0.22, wall)
    for fl in range(int(h / 1.15)):
        for c in range(3):  # windows on the street side and on the front
            for on_side in (0, 1):
                on = random.random() < lit; m = mat(f'w{int(on) * (1 + int(random.random() * 2))}', '#0a0c16', 0.2, em=win[int(random.random() * len(win))] if on else None, ek=k * random.uniform(0.6, 1.3))
                if on_side: box(x - side * w / 2, y - 1.15 + c * 1.1, 0.75 + fl * 1.15, 0.08, 0.55, 0.62, m)
                elif c < int(w): box(x - w / 2 + 0.6 + c * 0.95, y - 1.72, 0.75 + fl * 1.15, 0.5, 0.08, 0.62, m)
def street(wall, win, k, lit, ruin=0.0, gap=3.6):
    for side in (-1, 1):
        y = -3.0
        for i in range(8): h = random.uniform(4.2, 8.5) * (0.62 if i == 0 else 1); house(side, y, random.uniform(2.4, 3.6), h, wall, win, k, lit, gap); y += 3.6
def halo(y, z, r, col, k): # the big light behind the subject: moon, sun, blaze
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=r, fill_type='NGON', location=(0, y, z), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(mat('halo', '#000000', em=col, ek=k))

def none():
    start(['#5a4a9a', '#26285e', '#0a0c22'], '#8a94e8', 0.02); street(mat('wall', '#2a2c4a', 0.85), ['#ffc85a', '#ffe0a0', '#ff8ad0'], 1.5, 0.5); ground('#15182c', 0.16, 0.2, 1.4); halo(40, 11.5, 4.6, '#dfe6ff', 2.6)
    for x, y in ((-2.7, -1.5), (2.7, 2.5), (-2.7, 6.5)): box(x, y, 0, 0.12, 0.12, 3.4, mat('pole', '#1a1c2c', 0.4, 0.8)); ball(x * 0.9, y, 3.4, 0.2, mat('lamp', '#000', em='#ffcf7a', ek=22)); light(x * 0.8, y, 3.0, '#ffb85a', 160)
    box(-3.5, 1, 2.4, 0.15, 1.2, 1.5, mat('neon', '#000', em='#ff4fd8', ek=2.2)); light(-3, 1, 2.8, '#ff4fd8', 150); box(3.5, -0.6, 1.9, 0.15, 0.9, 1.6, mat('neon2', '#000', em='#3ad8ff', ek=2)); light(3, -0.6, 2.4, '#3ad8ff', 140)
def fire():
    start(['#ff7a2a', '#8a1e14', '#1c0810'], '#ff8a4a', 0.03); street(mat('wall', '#2a1614', 0.9), ['#ff7a1a', '#ffb03a'], 2, 0.62); ground('#140a0a', 0.45, 0.6, 0.75, '#ff5a12', 3); halo(34, 6, 7.5, '#ff8a2a', 3.2); light(0, 14, 3, '#ff7a2a', 3200, 2); light(0, -4, 0.6, '#ff5a1a', 120)
    for i in range(9): sd = -1 if i % 2 else 1; y = -2 + i * 1.9; h = random.uniform(1.0, 2.4); cone(sd * random.uniform(2.9, 3.6), y, 0, 0.42, h, mat('fl', '#000', em='#ff6a12', ek=2.4), (0.1, sd * -0.12), 7); cone(sd * 3.0, y - 0.3, 0, 0.2, h * 0.6, mat('fl2', '#000', em='#ffc83a', ek=3.5), n=7)
    for i in range(10): box(random.choice((-1, 1)) * random.uniform(1.9, 3.4), random.uniform(-4, 6), -0.1, 0.5, 0.4, random.uniform(0.3, 0.8), mat('rub', '#1c1010', 0.95), random.random() * 3)
def frost():
    start(['#9ae4ff', '#2a62b0', '#0a1434'], '#9ad8ff', 0.022, 0.3); ground('#9cc8ea', 0.12, 0.35, 0.5); halo(38, 10, 5, '#e8fbff', 3); ice = mat('ice', '#8ed0ff', 0.08, glass=0.55); deep = mat('deep', '#3a7ac8', 0.2)
    for i in range(34):
        sd = random.choice((-1, 1)); y = random.uniform(-4.5, 22); x = sd * random.uniform(2.7, 7.5) * (1 + max(0, y) * 0.03); h = random.uniform(1.6, 5.2) * (0.55 if abs(x) < 3.4 else 1.25); cone(x, y, -0.2, h * 0.2, h, ice if i % 3 else deep, (random.uniform(-0.25, 0.25), sd * random.uniform(0, 0.38)))
    for i in range(12): cone(random.uniform(-5, 5), random.uniform(-3, 6), 6.3 - random.random(), 0.22, 1.9, ice, (math.pi, 0))
    light(0, 12, 2, '#5ad0ff', 2600, 2); light(-4, 0, 1, '#3a8aff', 420); light(4, 3, 1, '#7ae8ff', 420); light(0, -6, 4, '#cfeeff', 160)
def volt():
    start(['#8a4af0', '#3a1c90', '#0c0824'], '#a77cff', 0.026); street(mat('wall', '#241c44', 0.6), ['#c39bff', '#7ae0ff'], 1.3, 0.3); ground('#120e26', 0.1, 0.25, 1.1); halo(38, 9, 5.5, '#b48aff', 2.4); st = mat('steel', '#4a4470', 0.35, 0.9)
    for sd in (-1, 1): # coils on both sides with a live tip, and the arc between them
        for y in (-0.6, 6.5):
            box(sd * 2.9, y, 0, 0.7, 0.7, 0.5, st); box(sd * 2.9, y, 0.5, 0.2, 0.2, 2.6, st)
            for k in range(5): bpy.ops.mesh.primitive_torus_add(major_radius=0.36, minor_radius=0.09, location=(sd * 2.9, y, 0.8 + k * 0.42)); bpy.context.object.data.materials.append(mat('cu', '#b07ae8', 0.3, 1, '#8a4aff', 1.2))
            ball(sd * 2.9, y, 3.25, 0.34, mat('tip', '#fff', em='#d8c0ff', ek=5)); light(sd * 2.7, y - 0.4, 3.2, '#a77cff', 420)
    for y, z in ((6.5, 3.3), (15, 7)):
        px, pz = -2.9 if y < 10 else -4, z
        for k in range(1, 15): nx = (-1 + 2 * k / 14) * (2.9 if y < 10 else 4); nz = z + (random.uniform(-0.5, 0.5) if k < 14 else 0); a = V((px, y, pz)); b = V((nx, y, nz)); d = b - a; o = box(0, 0, 0, d.length + 0.05, 0.09, 0.09, mat('arc', '#fff', em='#e0ccff', ek=9)); o.location = (a + b) / 2; o.rotation_euler = (0, -math.atan2(d.z, d.x), 0); px, pz = nx, nz
def toxic():
    start(['#3a9a2a', '#164a1c', '#04100a'], '#8cf05a', 0.035, 0.15); br = mat('brick', '#33453a', 0.7); ring = mat('ring', '#4c6250', 0.6)
    for i in range(17): # the vault of a sewer, ring by ring
        y = -4 + i * 1.7
        for k in range(15):
            a = math.pi * k / 14; o = box(0, 0, 0, 0.98, 1.6, 0.5, ring if i % 3 == 0 else br, bev=0.05); r = 4.3 - (0.22 if i % 3 == 0 else 0); o.location = (math.cos(a) * r, y, 0.5 + math.sin(a) * r); o.rotation_euler = (0, math.pi / 2 - a, 0)
    ground('#16241a', 0.25, 0.4, 1.2); box(-3.0, 10, 0, 1.7, 34, 0.08, mat('goo', '#2a6a1a', 0.05, em='#7af03a', ek=0.7)); box(3.0, 10, 0, 1.7, 34, 0.08, mat('goo', '#2a6a1a'))
    halo(26, 2.6, 3.0, '#c8ff8a', 3); light(0, 22, 2.4, '#a8ff5a', 2600, 1.5); light(-3, 1, 0.8, '#7af03a', 170); light(3, 5, 0.8, '#7af03a', 170); light(0, -5, 3.4, '#d8ffc0', 70)
    for sd, y in ((-1, 1.5), (1, 5)): ball(sd * 3.7, y, 2.2, 0.62, mat('pipe', '#2c3a30', 0.5, 0.6)); box(sd * 3.2, y, 0.1, 0.42, 0.3, 2.0, mat('goo', '#2a6a1a'))
def gold():
    start(['#ffb84a', '#7a3e0c', '#1c0c04'], '#ffd27a', 0.02, 0.22); g = mat('gold', '#ffb52e', 0.22, 1); st = mat('vault', '#5a3a1a', 0.4, 0.85); ground('#3a240e', 0.14, 0.2, 0.9); halo(30, 5.2, 4.6, '#fff0b8', 3.6)
    for r, y in ((5.6, 22), (5.9, 14), (6.3, 6), (6.8, -1)): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.42, major_segments=48, location=(0, y, 3.4), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(st)
    for i in range(16): a = i / 16 * 6.283; ball(math.cos(a) * 6.3, 5.5, 3.4 + math.sin(a) * 6.3, 0.26, g)
    for sd in (-1, 1): # heaps of coins and stacked bars
        for i in range(170): x = abs(random.gauss(0, 1.05)); y = random.uniform(-3.5, 9); bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.27, depth=0.08, location=(sd * (4.3 - x * 0.9 + 0.6), y, max(0.05, (1.7 - x * 1.05) * random.uniform(0.5, 1))), rotation=(random.uniform(-0.7, 0.7), random.uniform(-0.7, 0.7), 0)); bpy.context.object.data.materials.append(g)
        for i in range(6): box(sd * (2.7 + (i % 2) * 0.12), 0.5 + (i % 3) * 0.95, (i // 3) * 0.32, 0.5, 0.85, 0.3, g, bev=0.05)
    light(0, 16, 4, '#ffd27a', 2600, 2); light(-3, -3, 4, '#ffe8b0', 420); light(3, 0, 4, '#ffb03a', 420)

for a in args:
    random.seed(a); globals()[a](); s.render.filepath = os.path.join(HERE, 'cache', a + '.png'); bpy.ops.render.render(write_still=True); print('DONE', a, flush=True)
