"""Blender kit for the street props: materials, shapes, light rig, rendering and the step down to game pixels.

World units are art pixels: x to the right, y away from the viewer, z up. The camera is orthographic and looks down at
EL degrees; the picture is then stretched so that one unit of ground depth is one pixel, exactly like the ground tiles.
Everything is modelled and shaded here (no downloaded models or textures), so the assets are ours.
"""
import array, bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

EL = math.radians(50)
KZ = 1 / math.tan(EL)  # screen pixels per unit of height
SS = int(os.environ.get('FIG_SS') or 10)                # render pixels per art pixel


def rgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


# --- scene ---------------------------------------------------------------------------------------------------------
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices: d.use = d.type == kind
                s.cycles.device = 'GPU'
                print('GPU', kind)
                break
        except Exception as e: print('no', kind, e)
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format = 'OPEN_EXR'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.image_settings.color_depth = '16'
    s.cycles.max_bounces = 6
    s.cycles.transparent_max_bounces = 12
    # The night sky the shiny parts mirror: deep blue, a cold band at the horizon, a warm patch of city glow on the left.
    w = bpy.data.worlds.new('night'); s.world = w
    w.use_nodes = True
    nt = w.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position = 0; e[0].color = (.05, .045, .08, 1)
    e[1].position = 1; e[1].color = (.34, .38, .56, 1)
    for p, c in ((.1, (.5, .55, .85, 1)), (.28, (.22, .24, .42, 1)), (.62, (.2, .22, .38, 1)), (.74, (.95, .95, 1.1, 1)), (.82, (.28, .3, .48, 1))):
        n = e.new(p); n.color = c
    nt.links.new(ramp.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0]); bg.inputs[1].default_value = .62
    def sun(d, col, power, angle):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = col; l.angle = angle
        o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o['keep'] = 1
        o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
        return o
    sun((-.62, -.42, .78), (1, .9, .74), 3.6, .12)     # warm key, upper left, like the figures
    sun((.85, .5, .28), (.42, .55, 1), 2.2, .3)       # cool back light on the far side
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'
    co = bpy.data.objects.new('cam', cam); co['keep'] = 1; s.collection.objects.link(co); s.camera = co
    co.rotation_euler = (math.pi / 2 - EL, 0, 0)
    cam.clip_end = 2000
    return s


def clear():
    for o in list(bpy.data.objects):
        if not o.get('keep'): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for d in list(coll):
            if d.users == 0: coll.remove(d)
    MATS.clear()


# --- materials -----------------------------------------------------------------------------------------------------
MATS = {}


class N:
    """Small node-graph helper."""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True
        self.t = self.m.node_tree; self.b = self.t.nodes.get('Principled BSDF')
        self.co = self.n('ShaderNodeTexCoord').outputs['Object']

    def n(self, k, **kw):
        x = self.t.nodes.new(k)
        for a, v in kw.items(): setattr(x, a, v)
        return x

    def link(self, a, b): self.t.links.new(a, b)

    def noise(self, scale, detail=4, rough=.55, stretch=None):
        co = self.co
        if stretch:
            mp = self.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; self.link(co, mp.inputs[0]); co = mp.outputs[0]
        x = self.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail
        x.inputs['Roughness'].default_value = rough; self.link(co, x.inputs['Vector'])
        return x.outputs[0]

    def step(self, v, a, b):
        r = self.n('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b
        r.interpolation_type = 'SMOOTHSTEP'; self.link(v, r.inputs[0]); return r.outputs[0]

    def mul(self, a, b, op='MULTIPLY'):
        x = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if hasattr(v, 'links'): self.link(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        x.use_clamp = True
        return x.outputs[0]

    def mix(self, f, a, b, blend='MIX'):
        x = self.n('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        fi = x.inputs[0]; ai = x.inputs[6]; bi = x.inputs[7]
        for sock, v in ((fi, f), (ai, a), (bi, b)):
            if hasattr(v, 'links'): self.link(v, sock)
            elif isinstance(v, (int, float)): sock.default_value = v
            else: sock.default_value = (*v[:3], 1)
        return x.outputs[2]

    def ao(self, dist, inside=False):
        x = self.n('ShaderNodeAmbientOcclusion', inside=inside, samples=8); x.inputs['Distance'].default_value = dist
        return x.outputs['AO']

    def bump(self, h, strength, dist=.5):
        x = self.n('ShaderNodeBump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist
        self.link(h, x.inputs['Height']); self.link(x.outputs[0], self.b.inputs['Normal'])

    def set(self, k, v):
        s = self.b.inputs[k]
        if hasattr(v, 'links'): self.link(v, s)
        elif isinstance(v, tuple): s.default_value = (*v[:3], 1)
        else: s.default_value = v


def shade(c, k): return tuple(x * k for x in c)


def painted(col, rust=0., grime=.5, gloss=.35, metal=0., coat=0., wear=.6, seed=0):
    """Painted metal: faded panels, dirt in the corners, bare bright edges, rust that eats in from below and in patches."""
    key = ('painted', col, rust, grime, gloss, metal, coat, wear, seed)
    if key in MATS: return MATS[key]
    g = N('paint'); c = rgb(col)
    f = g.noise(.16 + seed * .003, 3)
    base = g.mix(g.step(f, .35, .7), shade(c, .66), tuple(min(1, x * 1.12 + .01) for x in c))
    drip = g.noise(1.0, 3, .6, (.9, .9, .07))
    base = g.mix(g.mul(g.step(drip, .55, .78), grime * .75), base, shade(c, .32))
    crease = g.mul(g.step(g.ao(2.2), .95, .35), grime)
    base = g.mix(crease, base, (.02, .018, .025))
    edge = g.mul(g.step(g.ao(.55, True), .75, .3), wear)
    base = g.mix(edge, base, tuple(min(1, x * .75 + .2) for x in c))
    rough = gloss
    if rust > 0:
        r1 = g.noise(.3 + seed * .007, 8, .68)
        mask = g.step(r1, .66 - rust * .17, .71 - rust * .155)
        rc = g.mix(g.noise(1.3, 4), rgb('#3c1a14'), rgb('#a05226'))
        base = g.mix(mask, base, rc)
        rough = g.mul(g.mul(mask, .5), gloss, 'ADD')
    g.set('Base Color', base); g.set('Roughness', rough); g.set('Metallic', metal)
    if coat: g.set('Coat Weight', coat); g.set('Coat Roughness', .08)
    g.bump(g.noise(1.6, 5), .02 if coat else .1)
    MATS[key] = g.m; return g.m


def plain(col, rough=.6, metal=0., spec=.5):
    key = ('plain', col, rough, metal)
    if key in MATS: return MATS[key]
    g = N('plain'); c = rgb(col)
    b = g.mix(g.step(g.noise(.5, 4), .3, .75), shade(c, .78), tuple(min(1, x * 1.15) for x in c))
    b = g.mix(g.mul(g.step(g.ao(1.5), .9, .3), .6), b, shade(c, .18))
    edge = g.mul(g.step(g.ao(.5, True), .7, .3), .4)
    b = g.mix(edge, b, tuple(min(1, x * .7 + .25) for x in c))
    g.set('Base Color', b); g.set('Roughness', rough); g.set('Metallic', metal)
    MATS[key] = g.m; return g.m


def wood(col, axis='x', paint=None, seed=0):
    key = ('wood', col, axis, paint, seed)
    if key in MATS: return MATS[key]
    g = N('wood'); c = rgb(col)
    st = {'x': (.09, 1.3, 1.3), 'y': (1.3, .09, 1.3), 'z': (1.3, 1.3, .09)}[axis]
    grain = g.noise(1.1 + seed * .05, 6, .65, st)
    b = g.mix(g.step(grain, .36, .66), shade(c, .42), tuple(min(1, x * 1.25) for x in c))
    isl = g.n('ShaderNodeNewGeometry').outputs['Random Per Island']
    b = g.mix(g.mul(isl, .45), b, shade(c, .5))
    if paint: b = g.mix(g.step(g.noise(.5, 6, .7), .66, .56), b, rgb(paint))
    b = g.mix(g.mul(g.step(g.ao(1.2), .9, .3), .7), b, (.012, .008, .01))
    b = g.mix(g.mul(g.step(g.ao(.5, True), .75, .3), .4), b, tuple(min(1, x * .8 + .2) for x in c))
    g.set('Base Color', b); g.set('Roughness', .72); g.bump(grain, .3)
    MATS[key] = g.m; return g.m


def glass(col='#101a2c', lit=None, power=0.):
    key = ('glass', col, lit, power)
    if key in MATS: return MATS[key]
    g = N('glass'); g.set('Base Color', rgb(col)); g.set('Roughness', .06); g.set('Metallic', .0); g.set('Specular IOR Level', 1.); g.set('Coat Weight', 1.); g.set('Coat Roughness', .03)
    if lit: g.set('Emission Color', rgb(lit)); g.set('Emission Strength', power)
    MATS[key] = g.m; return g.m


def glow(col, power=1.2):
    key = ('glow', col, power)
    if key in MATS: return MATS[key]
    g = N('glow'); g.set('Base Color', shade(rgb(col), .5)); g.set('Emission Color', rgb(col)); g.set('Emission Strength', power)
    MATS[key] = g.m; return g.m


def leaf(col, col2, seed=0):
    key = ('leaf', col, col2, seed)
    if key in MATS: return MATS[key]
    g = N('leaf'); a, c = rgb(col), rgb(col2)
    isl = g.n('ShaderNodeNewGeometry').outputs['Random Per Island']
    b = g.mix(g.mul(isl, .55), tuple(x * .6 + y * .4 for x, y in zip(a, c)), c)
    b = g.mix(g.mul(g.step(g.ao(7), .7, .15), .9), b, shade(a, .14))
    g.set('Base Color', b); g.set('Roughness', .5); g.set('Subsurface Weight', 0.)
    MATS[key] = g.m; return g.m


# --- shapes --------------------------------------------------------------------------------------------------------
def obj(name, bm, mat, bevel=0., smooth=False, seg=2):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o


def frustum(b, z0, t, z1, mat, bevel=.3):
    """A box whose bottom (x0, x1, y0, y1) and top rectangles differ."""
    bm = bmesh.new(); v = []
    for (x0, x1, y0, y1), z in ((b, z0), (t, z1)):
        v += [bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))]
    for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in f])
    return obj('box', bm, mat, bevel)


def box(x0, x1, y0, y1, z0, z1, mat, bevel=.3): return frustum((x0, x1, y0, y1), z0, (x0, x1, y0, y1), z1, mat, bevel)


def cyl(p0, p1, r0, r1, mat, seg=28, bevel=0., smooth=True):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0 + p1) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=bm.verts)
    o = obj('cyl', bm, mat, bevel)
    if smooth:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o


def ball(c, r, mat, sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    r = r if isinstance(r, tuple) else (r, r, r)
    for v in bm.verts: v.co = Vector((v.co.x * r[0] + c[0], v.co.y * r[1] + c[1], v.co.z * r[2] + c[2]))
    return obj('ball', bm, mat, smooth=True)


def prism(profile, y0, y1, mat, bevel=.6, seg=3):
    """A side profile (x, z) pulled through the width of the thing."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y0, z)) for x, z in profile]; b = [bm.verts.new((x, y1, z)) for x, z in profile]
    bm.faces.new(a); bm.faces.new(b[::-1])
    n = len(a)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return obj('prism', bm, mat, bevel, seg=seg)


def corrugated(x0, x1, a0, a1, at, mat, pitch=4., depth=.9, plane='front'):
    """Corrugated sheet. front: spans x and z at y = at. top: spans x and y at z = at."""
    bm = bmesh.new(); pts = []; x = x0
    while x < x1 - .01:
        for dx, d in ((0, 0), (pitch * .38, 0), (pitch * .5, depth), (pitch * .88, depth)):
            if x + dx <= x1: pts.append((x + dx, d))
        x += pitch
    pts.append((x1, 0))
    if plane == 'front': lo = [bm.verts.new((px, at + d, a0)) for px, d in pts]; hi = [bm.verts.new((px, at + d, a1)) for px, d in pts]
    else: lo = [bm.verts.new((px, a0, at - d)) for px, d in pts]; hi = [bm.verts.new((px, a1, at - d)) for px, d in pts]
    for i in range(len(pts) - 1): bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
    o = obj('corr', bm, mat); return o


def label(txt, x, y, z, size, mat, up='front', bold=.02, rot=0.):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = .12; cu.offset = bold * size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(mat)
    o.location = (x, y, z); o.rotation_euler = (math.pi / 2 if up == 'front' else 0, 0, rot) if up != 'front' else (math.pi / 2, rot, 0)
    return o


def leaves(clumps, n, size, mat, seed=0, droop=.2):
    """Thousands of small leaf cards on the shells of the clumps: real foliage, so light and shadow break up in it."""
    rnd = random.Random(seed); bm = bmesh.new()
    tot = sum(c[3] * c[4] for c in clumps)
    for (x, y, z, rx, rz) in clumps:
        for _ in range(int(n * rx * rz / tot)):
            while True:
                d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))
                if d.length > .01: break
            d.normalize(); r = rnd.uniform(.72, 1.06)
            p = Vector((x + d.x * rx * r, y + d.y * rx * r, z + d.z * rz * r))
            nr = (d + Vector((rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(-.3, .7)))).normalized()
            q = nr.to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(rnd.uniform(0, 6.3), 3, 'Z')
            s = size * rnd.uniform(.7, 1.25)
            vs = [bm.verts.new(p + q @ Vector(v)) for v in ((-s * .5, 0, 0), (0, -s * .32, s * .08), (s * .6, 0, -s * droop), (0, s * .32, s * .08))]
            bm.faces.new(vs)
    me = bpy.data.meshes.new('leaves'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('leaves', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o


def cut(o, cutter):
    m = o.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cutter; m.solver = 'EXACT'
    cutter.hide_render = True
    o.modifiers.move(len(o.modifiers) - 1, 0)


def turn(angle, pivot=(0, 0, 0)):
    """Turn everything that has been built around the z axis."""
    M = Matrix.Translation(pivot) @ Matrix.Rotation(angle, 4, 'Z')
    for o in bpy.data.objects:
        if not o.get('keep'): o.matrix_world = M @ o.matrix_world


# --- rendering -----------------------------------------------------------------------------------------------------
# No numpy in here: Blender only writes raw float pictures, pack.py turns them into sprites.
def _render(path, samples, denoise=True):
    s = bpy.context.scene; s.cycles.samples = samples; s.cycles.use_denoising = denoise and not os.environ.get('FIG_RAW'); s.render.filepath = path + '.exr'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path + '.exr'); w, h = im.size
    a = array.array('f', bytes(w * h * 16)); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(path + '.exr')
    with open(path + '.raw', 'wb') as f: array.array('i', [w, h]).tofile(f); a.tofile(f)


def render(w, h, ax, ay, path, samples=96):
    """Beauty (.a), emission only (.e) and the shadow on the ground (.s), premultiplied linear RGBA at SS times the art size."""
    s = bpy.context.scene; cam = s.camera
    s.render.resolution_x = w * SS; s.render.resolution_y = round(h * SS * math.sin(EL)); s.render.resolution_percentage = 100
    cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w      # one unit is one art pixel across
    # The anchor (world origin) sits at pixel (ax, ay), measured from the top left.
    up = Vector((0, math.sin(EL), math.cos(EL))); back = Vector((0, -math.cos(EL), math.sin(EL)))
    cam.location = Vector((w / 2 - ax, 0, 0)) + up * ((ay - h / 2) * math.sin(EL)) + back * 500
    _render(path + '.a', samples)
    lights = [o for o in bpy.data.objects if o.type == 'LIGHT']; bg = s.world.node_tree.nodes['Background'].inputs[1]; p = bg.default_value; mb = s.cycles.max_bounces
    for l in lights: l.hide_render = True
    bg.default_value = 0; s.cycles.max_bounces = 0
    _render(path + '.e', 4 if os.environ.get('FIG_RAW') else 16, False)
    s.cycles.max_bounces = mb; bg.default_value = p
    for l in lights: l.hide_render = False
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=400); pl = obj('ground', bm, plain('#808080')); pl.is_shadow_catcher = True
    _render(path + '.s', 16 if os.environ.get('FIG_RAW') else 48)
    bpy.data.objects.remove(pl, do_unlink=True)
