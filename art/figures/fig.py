"""Living figures for the game: muscles and bodies that melt into one skin, with real strands of fur on it.

World units are art pixels like in art/street: x to the right, y away from the viewer, z up. Figures are seen almost
from the side (EL), so the height of a model is its height in the picture. Eyes are not modelled: a figure only marks
where they go, and pack.py sets them pixel by pixel.
"""
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'street'))
import bpy, bmesh, kit
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

EL = math.radians(14); SS = int(os.environ.get('FIG_SS') or 10); V = Vector
MARKS = []; EMIT = 0; GRIME = .75      # how dark the gaps between the hairs are


def lin(c): return V(kit.rgb(c)) if isinstance(c, str) else V(c)
def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)


class Skin:
    """Limbs (rounded cones) and blobs (ellipsoids) fused into one surface; each brings its colour and fur length."""
    def __init__(s): s.parts = []; s.paints = []; s.step = .4      # how close the balls of a limb sit; long thin ones may take more

    def limb(s, a, b, r0, r1, col, fur=1.): s.parts.append(('l', V(a), V(b), r0, r1, lin(col), fur, (V(b) - V(a)).normalized() if (V(b) - V(a)).length > .01 else V((0, 0, -1)))); return s

    def blob(s, c, r, col, fur=1., flow=(0, 0, -1), rot=None):
        r = V(r) if hasattr(r, '__len__') else V((r, r, r)); s.parts.append(('b', V(c), r, rot or Matrix.Identity(3), 0, lin(col), fur, V(flow).normalized())); return s

    def chain(s, pts, rs, col, fur=1.):
        for i in range(len(pts) - 1): s.limb(pts[i], pts[i + 1], rs[i], rs[i + 1], col, fur)
        return s

    def paint(s, c, r, col, soft=.35, fur=None):
        """Colour a region: an ellipsoid, or any function of the point that returns 0..1."""
        s.paints.append((c if callable(c) else (lambda p, c=V(c), r=V(r) if hasattr(r, '__len__') else V((r, r, r)): 1 - smooth(1 - soft, 1 + soft * .3, V(((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z)).length)), lin(col), fur)); return s

    def at(s, p):
        best = []
        for q in s.parts:
            if q[0] == 'l':
                d = q[2] - q[1]; t = max(0, min(1, (p - q[1]).dot(d) / max(d.length_squared, 1e-6))); dist = (p - q[1] - d * t).length - (q[3] + (q[4] - q[3]) * t)
            else: u = q[3].transposed() @ (p - q[1]); dist = (V((u.x / q[2].x, u.y / q[2].y, u.z / q[2].z)).length - 1) * min(q[2])
            best.append((dist, q))
        m = min(b[0] for b in best); C = V((0, 0, 0)); F = V((0, 0, 0)); L = W = 0
        for d, q in best:
            w = math.exp(-(d - m) * 2.2)
            if w > .02: C += q[5] * w; F += q[7] * w; L += q[6] * w; W += w
        C /= W; L /= W
        for f, c, fl in s.paints:
            k = f(p)
            if k > 0: C = C.lerp(c, k); L = L if fl is None else L + (fl - L) * k
        return C, F, L

    def build(s, vox=.3, strands=0, width=.3, mat=None, relax=6, seed=1, length=1., var=1.):
        bm = bmesh.new()
        for q in s.parts:
            n0 = len(bm.verts)
            if q[0] == 'l':
                d = q[2] - q[1]; n = max(2, int(d.length / max(.25, min(q[3], q[4]) * s.step)))
                for i in range(n + 1):
                    t = i / n; r = q[3] + (q[4] - q[3]) * t; bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(q[1] + d * t))
            else: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(q[1]) @ q[3].to_4x4() @ Matrix.Diagonal((*q[2], 1)))
        me = bpy.data.meshes.new('skin'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m.use_smooth_shade = True
        m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = relax
        dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me2; me2.materials.clear(); me2.materials.append(mat or fur_mat())
        plain = not strands and not s.paints and len({(tuple(q[5]), q[6]) for q in s.parts}) == 1; info = [(s.parts[0][5], None, 0)] * len(me2.vertices) if plain else [s.at(v.co) for v in me2.vertices]; at = me2.attributes.new('col', 'FLOAT_COLOR', 'POINT')
        for i, (c, f, l) in enumerate(info): at.data[i].color = (*c, 1)
        me2.polygons.foreach_set('use_smooth', [True] * len(me2.polygons))
        if strands: s.grow(me2, info, strands, width, seed, length, var)
        return o

    def grow(s, me, info, n, width, seed, length, var):
        rnd = random.Random(seed); P = me.polygons; VV, FF, CC, NN = [], [], [], []
        for _ in range(n):
            f = P[rnd.randrange(len(P))]; i = f.vertices[rnd.randrange(len(f.vertices))]; c, flow, l = info[i]; l *= length
            if l < .08: continue
            nr = me.vertices[i].normal.copy(); p = me.vertices[i].co.lerp(f.center, rnd.random()); fl = flow - nr * flow.dot(nr)
            if fl.length < .15: fl = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, .2))); fl -= nr * fl.dot(nr)
            clump = noise.noise(p * .55) * .9; fl.normalize(); side = nr.cross(fl); fl = (fl + side * (clump + rnd.gauss(0, .22))).normalized(); side = nr.cross(fl)
            L = l * rnd.uniform(.7, 1.35); w = width * rnd.uniform(.7, 1.2); k = len(VV); lift = .32 + clump * .15
            VV += [p - side * w - nr * .1, p + side * w - nr * .1, p + fl * L * .55 + nr * L * lift + side * w * .8, p + fl * L * .55 + nr * L * lift - side * w * .8, p + fl * L + nr * L * lift * 1.1]
            FF += [(k + 3, k + 2, k + 1, k), (k + 4, k + 2, k + 3)]; t = 1 + (clump * .28 + rnd.gauss(0, .14)) * var; NN += [(nr + fl * .12).normalized()] * 5
            CC += [c * t * (1 - .3 * var)] * 2 + [c * t] * 2 + [c * t * (1 + .25 * var)]
        m = bpy.data.meshes.new('fur'); m.from_pydata(VV, [], FF); m.materials.append(fur_mat()); at = m.attributes.new('col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(CC): at.data[i].color = (max(0, c.x), max(0, c.y), max(0, c.z), 1)
        m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); m.normals_split_custom_set_from_vertices(NN)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new('fur', m))


def fur_mat(rough=.62, sheen=.25):
    key = ('fur', rough, sheen, EMIT, GRIME)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('fur'); a = g.n('ShaderNodeAttribute', attribute_name='col').outputs['Color']
    b = g.mix(g.mul(g.step(g.ao(2.5), .85, .2), GRIME), a, (.012, .008, .03)); g.set('Base Color', b); g.set('Roughness', rough); g.set('Sheen Weight', sheen); g.set('Specular IOR Level', .3)
    if EMIT: g.set('Emission Color', a); g.set('Emission Strength', EMIT)
    kit.MATS[key] = g.m; return g.m


def cloth(stripe=None, pitch=5., rough=.75, wrinkle=.35, scale=.16, gloss=0.):
    """Cloth in the colour of the skin below it, with folds and an optional pinstripe."""
    key = ('cloth', stripe, pitch, rough, wrinkle, scale)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('cloth'); a = g.n('ShaderNodeAttribute', attribute_name='col').outputs['Color']; b = a
    if stripe:
        sep = g.n('ShaderNodeSeparateXYZ'); g.link(g.co, sep.inputs[0]); x = g.mul(sep.outputs[0], 100., 'ADD'); x.node.use_clamp = False; m = g.mul(x, pitch, 'MODULO'); m.node.use_clamp = False
        b = g.mix(g.mul(g.mul(m, .95, 'LESS_THAN'), .8), b, kit.rgb(stripe))
    b = g.mix(g.mul(g.step(g.ao(5), .8, .2), .85), b, (.006, .005, .018)); g.set('Base Color', b); g.set('Roughness', rough); g.set('Sheen Weight', .3)
    if gloss: g.set('Coat Weight', gloss); g.set('Coat Roughness', .2)
    g.bump(g.noise(scale, 3, .5, (1, 1, .45)), wrinkle, 4.); kit.MATS[key] = g.m; return g.m


def metal(col, rough=.22):
    key = ('metal', col, rough)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('metal'); c = kit.rgb(col); g.set('Base Color', g.mix(g.mul(g.step(g.ao(1.6), .9, .3), .7), c, kit.shade(c, .12))); g.set('Metallic', .55); g.set('Roughness', rough); kit.MATS[key] = g.m; return g.m


def front(o):
    """Where the front of a built body is: depth of its skin for a place (x, y) in the picture."""
    b = BVHTree.FromPolygons([v.co for v in o.data.vertices], [list(f.vertices) for f in o.data.polygons])
    def at(x, y, lift=0):
        h = b.ray_cast(V((x, -300, -y)), V((0, 1, 0)))[0]; return (h.y if h else 0) - lift
    return at


def at(x, y, d=0):
    """The place that shows at (x, y) in the picture, d behind the middle plane (negative: towards the viewer)."""
    return V((x, d, (-y - d * math.sin(EL)) / math.cos(EL)))


def show(v): return -(v.z * math.cos(EL) + v.y * math.sin(EL))     # and back: where a point shows


def skin(o):
    """Like front, but for places in the picture: depth of the skin that shows at (x, y)."""
    b = BVHTree.FromPolygons([v.co for v in o.data.vertices], [list(f.vertices) for f in o.data.polygons]); ray = V((0, math.cos(EL), -math.sin(EL)))
    def f(x, y, lift=0):
        h = b.ray_cast(at(x, y, 0) - ray * 300, ray)[0]; return (h.y if h else 0) - lift
    return f


def mark(p, stamp, dx=0, dy=0): MARKS.append((V(p), stamp, dx, dy))


def tidy():
    """Last touch of a figure: single hairs throw no specks of shadow, and an eye behind an arm is not marked."""
    ray = V((0, math.cos(EL), -math.sin(EL)))
    for o in bpy.data.objects:
        if o.name.startswith('fur'): o.visible_shadow = False
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    def seen(q):
        o = q - ray * 300
        for _ in range(12):
            hit, at, _n, _i, ob, _m = bpy.context.scene.ray_cast(dg, o, ray)
            if not hit or (q - at).dot(ray) < 7: return True
            if not ob.hide_render: return False
            o = at + ray * .01      # cutting tools are not in the picture
        return True
    MARKS[:] = [m for m in MARKS if seen(m[0])]


def grown(C, K, n0, m0):
    """Everything built since n0 and m0 becomes K times as big around C: heads that can be read from far away."""
    T = Matrix.Translation(C) @ Matrix.Scale(K, 4) @ Matrix.Translation(-C)
    for o in bpy.data.objects:
        if o not in n0: o.matrix_world = T @ o.matrix_world
    MARKS[m0:] = [(T @ q[0], *q[1:]) for q in MARKS[m0:]]


def setup():
    s = kit.setup()
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    def sun(d, col, power, angle):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = col; l.angle = angle; o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o['keep'] = 1; o.rotation_euler = V(d).to_track_quat('Z', 'Y').to_euler()
    sun((-.5, -.75, .85), (1, .92, .8), 3.5, .15)     # warm key, upper left, towards the viewer
    sun((.75, .75, .45), (.4, .55, 1), 4.6, .2)       # blue rim from behind on the right
    sun((-.8, .8, .5), (1, .6, .75), 1.2, .3)         # a thin warm rim on the left
    s.camera.rotation_euler = (math.pi / 2 - EL, 0, 0); return s


def render(w, h, ax, ay, path, samples=96):
    """Beauty (.a) and emission (.e). The world origin sits at pixel (ax, ay)."""
    s = bpy.context.scene; cam = s.camera; s.render.resolution_x = w * SS; s.render.resolution_y = h * SS; s.render.resolution_percentage = 100
    cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w; up = V((0, math.sin(EL), math.cos(EL))); back = V((0, -math.cos(EL), math.sin(EL)))
    cam.location = V((w / 2 - ax, 0, 0)) + up * (ay - h / 2) + back * 500; kit._render(path + '.a', samples)
    sun = [o for o in bpy.data.objects if o.type == 'LIGHT']; bg = s.world.node_tree.nodes['Background'].inputs[1]; p = bg.default_value; mb = s.cycles.max_bounces
    for l in sun: l.hide_render = True
    bg.default_value = 0; s.cycles.max_bounces = 0; kit._render(path + '.e', 8, False); s.cycles.max_bounces = mb; bg.default_value = p
    for l in sun: l.hide_render = False
    return [[round(ax + q.x + dx, 2), round(ay - q.z * math.cos(EL) - q.y * math.sin(EL) + dy, 2), st] for q, st, dx, dy in MARKS]


def up(y): return -y / math.cos(EL)   # height in the world for a height in the picture


def bend(ax, ay, bx, by, l1, l2, s):
    """Two-bone joint, the same as gfx/rig: returns knee and end."""
    dx, dy = bx - ax, by - ay; d = math.hypot(dx, dy) or .001; m = l1 + l2 - .5
    if d > m: dx *= m / d; dy *= m / d; d = m; bx, by = ax + dx, ay + dy
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0, l1 * l1 - k * k))
    return ax + dx / d * k - dy / d * h * s, ay + dy / d * k + dx / d * h * s, bx, by
