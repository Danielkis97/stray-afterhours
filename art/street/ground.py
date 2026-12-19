"""Ground tiles seen straight from above: gravel and cobbles as real stones, seamless over 120 art pixels.

    blender --background --factory-startup --python art/street/ground.py [-- gravel cobble]
    py art/street/pack.py

The game only uses their light and shade and keeps its own colour per district (gfx/city).
"""
import sys, os, math, random, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix, noise
import kit

T = 120; SS = 8; CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True)


SPHERE = None


def stone(mesh, c, r, rnd, flat=.7):
    """Adds one knobbly stone to the (verts, faces) lists."""
    global SPHERE
    if SPHERE is None:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); bm.verts.ensure_lookup_table()
        SPHERE = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    o = Vector((rnd.uniform(0, 99),) * 3); R = Matrix.Rotation(rnd.uniform(0, 6.3), 3, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 3, 'X'); s = (r * rnd.uniform(.85, 1.3), r * rnd.uniform(.7, 1), r * flat)
    pts = []
    for q in SPHERE[0]: p = q * (1 + noise.noise(q * 1.3 + o) * .55); pts.append(R @ Vector((p.x * s[0], p.y * s[1], p.z * s[2])) + c)
    # Stones that cross the edge of the tile come back in on the other side.
    for dx in (-T, 0, T):
        for dy in (-T, 0, T):
            if -4 < c.x + dx < T + 4 and -4 < c.y + dy < T + 4:
                n = len(mesh[0]); mesh[0].extend((p.x + dx, p.y + dy, p.z) for p in pts); mesh[1].extend([i + n for i in f] for f in SPHERE[1])


def mat(name, lo, hi, rough):
    g = kit.N(name); g.set('Base Color', g.mix(g.n('ShaderNodeNewGeometry').outputs['Random Per Island'], (lo,) * 3, (hi,) * 3)); g.set('Roughness', rough); g.bump(g.noise(2.2, 5), .25); return g.m


def gravel():
    rnd = random.Random(7); mesh = ([], [])
    for i in range(3000): stone(mesh, Vector((rnd.uniform(0, T), rnd.uniform(0, T), rnd.uniform(-.6, .9))), rnd.choice((1, 1.3, 1.6, 2, 2.6, 3.2)), rnd)
    me = bpy.data.meshes.new('gravel'); me.from_pydata(mesh[0], [], mesh[1]); me.materials.append(mat('gravel', .1, .75, .7)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('gravel', me)); kit.box(-9, T + 9, -9, T + 9, -2, -1, kit.plain('#101010'), 0)


def cobble():
    rnd = random.Random(3); M = mat('cobble', .16, .6, .34); rows, cols = 20, 16; h, w = T / rows, T / cols
    for j in range(rows):
        for i in range(-1, cols + 1):
            rr = random.Random((j * 97 + i % cols) * 31); x, y = (i + (j & 1) * .5) * w, j * h; a, b = rr.uniform(.35, .8), rr.uniform(.3, .65); z = rr.uniform(-.35, .35)
            o = kit.box(x + a, x + w - b, y + a * .8, y + h - b, -2, 1 + z, M, 1.15); o.modifiers[0].segments = 5
            for p in o.data.polygons: p.use_smooth = True
            m = Matrix.Translation((x + w / 2, y + h / 2, 0)); o.matrix_world = m @ Matrix.Rotation(rr.uniform(-.1, .1), 4, 'X') @ Matrix.Rotation(rr.uniform(-.1, .1), 4, 'Y') @ Matrix.Rotation(rr.uniform(-.07, .07), 4, 'Z') @ m.inverted()
    kit.box(-9, T + 9, -9, T + 9, -2, -.55, kit.plain('#141414'), 0)


want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
s = kit.setup(); cam = s.camera; cam.rotation_euler = (0, 0, 0); cam.location = (T / 2, T / 2, 300); cam.data.ortho_scale = T
s.render.resolution_x = s.render.resolution_y = T * SS; s.render.film_transparent = False
for name, fn in (('gravel', gravel), ('cobble', cobble)):
    if want and name not in want: continue
    kit.clear(); fn(); p = os.path.join(CACHE, 'ground-' + name); kit._render(p, 160); print('DONE', name, flush=True)
