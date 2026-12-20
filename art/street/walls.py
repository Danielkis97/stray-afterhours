"""Wall, roof and ground surfaces as real geometry, seen straight on, seamless over 120 art pixels.

    blender --background --factory-startup --python art/street/walls.py [-- brick slate ...]
    py art/street/pack.py

As with the ground only light and shade are kept; mortar is marked in blue so the game can give it its own colour.
"""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix, noise
import kit

T = 120; SS = 8; CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True)
tau, pi, sin, cos = math.tau, math.pi, math.sin, math.cos


def mat(name, lo, hi, rough, bump=.25, scale=2.2, tint=None):
    g = kit.N(name)
    if tint: g.b.inputs['Base Color'].default_value = (*tint, 1)
    else: g.set('Base Color', g.mix(g.n('ShaderNodeObjectInfo').outputs['Random'], (lo,) * 3, (hi,) * 3))
    g.set('Roughness', rough); g.bump(g.noise(scale, 5), bump); return g.m


def wrap(x, y, s, o):
    """Noise that repeats after T."""
    a, b = x / T, y / T; n = lambda u, v: noise.noise(Vector((u * s, v * s, o)))
    return (n(x, y) * (1 - a) * (1 - b) + n(x - T, y) * a * (1 - b) + n(x, y - T) * (1 - a) * b + n(x - T, y - T) * a * b) / math.sqrt((1 - a) ** 2 + a * a) / math.sqrt((1 - b) ** 2 + b * b)


def sheet(fn, m, n=360):
    """A height field over the whole tile (with a rim so that light at the edge stays right)."""
    e = 4; me = bpy.data.meshes.new('sheet'); k = n + 2 * e + 1; d = T / n
    me.from_pydata([((i - e) * d, (j - e) * d, fn(((i - e) * d) % T, ((j - e) * d) % T)) for j in range(k) for i in range(k)], [], [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(k - 1) for i in range(k - 1)])
    me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); bpy.context.scene.collection.objects.link(bpy.data.objects.new('sheet', me))


def courses(cols, rows, gap, depth, M, joint, bevel, jig=.25, tilt=.04):
    h, w = T / rows, T / cols
    for j in range(-1, rows + 1):
        for i in range(-1, cols + 1):
            rr = random.Random(((j % rows) * 97 + i % cols) * 31 + cols); x, y = (i + (j & 1) * .5) * w, j * h; z = rr.uniform(-jig, jig) - (.45 if rr.random() < .035 else 0)
            o = kit.box(x, x + w - gap, y + gap, y + h, -2, depth + z, M[rr.random() < .12], bevel); o.modifiers[0].segments = 3
            m = Matrix.Translation((x + w / 2, y + h / 2, 0)); o.matrix_world = m @ Matrix.Rotation(rr.uniform(-tilt, tilt), 4, 'X') @ Matrix.Rotation(rr.uniform(-tilt, tilt), 4, 'Y') @ m.inverted()
    sheet(lambda x, y: -.35 + wrap(x, y, .5, 4) * .15, joint, 180)


def brick(): courses(15, 30, 1., .9, (mat('b', .3, .62, .8, .5), mat('b2', .12, .3, .7, .4)), mat('mortar', 0, 0, .95, tint=(.1, .1, .75)), .18, .3)
def block(): courses(10, 15, 1., 1.3, (mat('s', .34, .6, .85, .7, 1.1), mat('s2', .26, .4, .85, .7, 1.1)), mat('j', .1, .1, .95), .5, .35, .03)


def stucco():
    crack = [(random.Random(i).uniform(0, T), random.Random(i + 50).uniform(0, T), random.Random(i + 90).uniform(0, pi)) for i in range(5)]
    def f(x, y):
        z = wrap(x, y, .05, 1) * 2.2 + wrap(x, y, .3, 2) * .9 + wrap(x * 1, y * 1, 1.1, 3) * .35
        for cx, cy, a in crack:
            dx, dy = (x - cx + T / 2) % T - T / 2, (y - cy + T / 2) % T - T / 2; u, w = dx * cos(a) + dy * sin(a), -dx * sin(a) + dy * cos(a) + wrap(x, y, .35, 9) * 3
            if abs(u) < 17 and abs(w) < .55: z -= 1.1 * (1 - abs(u) / 17) ** .5
        return z
    sheet(f, mat('p', .5, .5, .9, .3, 1.5))


def panel():
    M = mat('m', .42, .56, .35, .05); w, h = T / 8, T / 10; S = mat('r', .6, .6, .3, 0)
    for i in range(-1, 9):
        for j in range(-1, 11):
            z = random.Random((i % 8) * 13 + j % 10).uniform(-.15, .15); kit.box(i * w + .4, (i + 1) * w - .4, j * h + .4, (j + 1) * h - .4, -2, .9 + z, M, .5); kit.box(i * w + 2.6, (i + 1) * w - 2.6, j * h + 2.4, (j + 1) * h - 2.4, .5, 1.2 + z, M, .35)
            for a in (1.5, w - 1.5):
                for b in (1.5, h - 1.5): kit.ball((i * w + a, j * h + b, .95 + z), .5, S, 2)
    kit.box(-9, T + 9, -9, T + 9, -2, -.6, mat('k', .05, .05, .9), 0)


def corr():
    def f(x, y): s = y % 40; return 1.1 * cos(x / 4 * tau) + wrap(x, y, .09, 1) * .5 + (-1.3 if s < .7 else .7 if s < 2 else 0)
    sheet(f, mat('c', .5, .5, .4, .12, .5), 600)


def rtile():
    M = (mat('t', .32, .62, .7, .4), mat('t2', .16, .3, .7, .4)); n = 20; w = T / n
    for j in range(n + 1, -2, -1):
        for i in range(-1, n + 1):
            rr = random.Random(((j % n) * 57 + i % n) * 7); x, y = (i + .5) * w, j * w; a = rr.uniform(-.2, .2)
            o = kit.cyl((x + a * .3, y - .9, 1.9 + rr.uniform(-.2, .2)), (x, y + w, .2), 2.35, 1.95, M[rr.random() < .1], 18); o.modifiers.new('s', 'SOLIDIFY').thickness = .3
            kit.cyl((x + w / 2, y - .6, .3), (x + w / 2, y + w, -.7), 1.5, 1.5, M[0], 10)
    kit.box(-9, T + 9, -9, T + 9, -3, -1, mat('k', .05, .05, .9), 0)


def slate():
    M = (mat('t', .3, .66, .5, .6, .9), mat('t2', .16, .3, .5, .6, .9)); rows, cols = 20, 15; w, h = T / cols, T / rows
    for j in range(-1, rows + 1):
        for i in range(-1, cols + 1):
            rr = random.Random(((j % rows) * 57 + i % cols) * 7); x, y = (i + (j & 1) * .5) * w, j * h; o = kit.box(x + .25, x + w - .25, y - .5 + rr.uniform(-.35, .35), y + h * 1.5, 0, .9, M[rr.random() < .1], .2); m = Matrix.Translation((x + w / 2, y, 0)); o.matrix_world = m @ Matrix.Rotation(rr.uniform(-.02, .02), 4, 'Z') @ Matrix.Rotation(-.17, 4, 'X') @ m.inverted()
    kit.box(-9, T + 9, -9, T + 9, -5, -2.5, mat('k', .05, .05, .9), 0)


def seam():
    M = mat('m', .42, .55, .35, .1, .3)
    for i in range(-1, 16):
        z = random.Random(i % 15).uniform(-.1, .1); kit.box(i * 8, i * 8 + 8, -9, T + 9, -2, .4 + z, M, 0); kit.box(i * 8 - .55, i * 8 + .55, -9, T + 9, 0, 2.2, M, .3)
        for j in range(-1, 4): y = (j + (i % 3) / 3) * 40; kit.box(i * 8 + .5, i * 8 + 7.5, y, y + 1, 0, .95, M, .2); [kit.ball((i * 8 + q, y + 2, .5), .45, M, 2) for q in (2, 4, 6)]


def sedum():
    rnd = random.Random(4); M = [mat(f'g{i}', *c, .8, .2) for i, c in enumerate(((.2, .4), (.4, .62), (.6, .85)))]
    sheet(lambda x, y: wrap(x, y, .12, 5) * 1.5 - 1, mat('e', .12, .12, .9, .5), 160)
    for i in range(2600):
        x, y = rnd.uniform(0, T), rnd.uniform(0, T); d = wrap(x, y, .09, 2)
        if d < -.28: continue
        r = rnd.uniform(.7, 1.9) * (1 + d * .5); m = M[min(2, max(0, int(1.4 + d * 2.4 + rnd.uniform(-.7, .7))))]
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if -3 < x + dx < T + 3 and -3 < y + dy < T + 3: kit.ball((x + dx, y + dy, wrap(x, y, .12, 5) * 1.5 - .5), (r, r, r * .9), m, 1)


def tar():
    P = [(random.Random(i).uniform(0, T), random.Random(i + 9).uniform(0, T), random.Random(i + 19).uniform(5, 12), random.Random(i + 29).uniform(4, 8)) for i in range(5)]
    def f(x, y):
        s = y % 24; z = wrap(x, y, .05, 1) * 1.4 + wrap(x, y, .5, 2) * .3 + wrap(x, y, 1.6, 3) * .45 + (.75 * (1 - s / 24) if s < 23.2 else -.3)
        for px, py, a, b in P:
            if abs((x - px + T / 2) % T - T / 2) < a and abs((y - py + T / 2) % T - T / 2) < b: z += .7
        return z
    sheet(f, mat('p', .5, .5, .75, .5, 1.5), 480)


# --- Ground ----------------------------------------------------------------------------------------------------------
def island(name, lo, hi, rough=.8):
    g = kit.N(name); g.set('Base Color', g.mix(g.n('ShaderNodeNewGeometry').outputs['Random Per Island'], (lo,) * 3, (hi,) * 3)); g.set('Roughness', rough); return g.m


def mesh(name, V, F, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.materials.append(m); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))


def pebbles(n, sizes, top, m, seed):
    """Little stones bedded into the surface."""
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bm.verts.ensure_lookup_table(); P = [v.co.copy() for v in bm.verts]; Q = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); V, F = [], []
    for i in range(n):
        x, y, r = rnd.uniform(0, T), rnd.uniform(0, T), rnd.choice(sizes) * rnd.uniform(.8, 1.25); a = rnd.uniform(0, tau); e = rnd.uniform(.7, 1); z = top(x, y) - r * rnd.uniform(.2, .75)
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if -3 < x + dx < T + 3 and -3 < y + dy < T + 3: k = len(V); V += [(x + dx + (p.x * cos(a) - p.y * sin(a) * e) * r, y + dy + (p.x * sin(a) + p.y * cos(a) * e) * r, z + p.z * r) for p in P]; F += [[q + k for q in f] for f in Q]
    mesh('pebbles', V, F, m)


def asphalt():
    top = lambda x, y: wrap(x, y, .04, 1) * .9 + wrap(x, y, .35, 2) * .3
    sheet(top, mat('tar', .3, .3, .7, .4, 2), 480); pebbles(5200, (.45, .6, .75, 1.), top, island('agg', .2, .6), 5)


def slab():
    M = (mat('s', .42, .6, .8, .5, 1.6), mat('s2', .3, .42, .8, .5, 1.6))
    for i in range(-1, 16):
        for j in range(-1, 16):
            rr = random.Random((i % 15) * 31 + (j % 15) * 7 + 3); o = kit.box(i * 8 + 1, i * 8 + 8, j * 8, j * 8 + 7, -2, 1 + rr.uniform(-.2, .2), M[rr.random() < .12], .45); m = Matrix.Translation((i * 8 + 4, j * 8 + 4, 0)); o.matrix_world = m @ Matrix.Rotation(rr.uniform(-.05, .05), 4, 'X') @ Matrix.Rotation(rr.uniform(-.05, .05), 4, 'Y') @ m.inverted()
            if rr.random() < .07: k = kit.box(-.22, .22, -7, 7, -1, 3, M[0], 0); k.matrix_world = Matrix.Translation((i * 8 + 4, j * 8 + 4, 0)) @ Matrix.Rotation(rr.uniform(.3, 2.8), 4, 'Z'); kit.cut(o, k)
    sheet(lambda x, y: -.2 + wrap(x, y, .5, 4) * .3, mat('j', .12, .12, .95), 180)


def grass():
    rnd = random.Random(8); V, F = [], []; sheet(lambda x, y: wrap(x, y, .06, 5) * 1.6 - .9, mat('e', .1, .1, .95, .5), 160)
    for i in range(6500):
        x, y = rnd.uniform(0, T), rnd.uniform(0, T); d = wrap(x, y, .07, 2)
        if d < -.36 and rnd.random() < .75: continue
        a = pi / 2 + rnd.gauss(0, .75) + wrap(x, y, .05, 7) * 1.4; l = rnd.uniform(3, 5.6) * (1 + d * .5); w = rnd.uniform(.45, .75); z = wrap(x, y, .06, 5) * 1.6 - .9; ux, uy = cos(a), sin(a)
        for dx in (-T, 0, T):
            for dy in (-T, 0, T):
                if not (-5 < x + dx < T + 5 and -5 < y + dy < T + 5): continue
                k = len(V); X, Y = x + dx, y + dy
                for t, h, ww in ((0, 0, 1), (.4, .75, .9), (.75, 1.05, .6)): V += [(X + ux * l * t - uy * w * ww, Y + uy * l * t + ux * w * ww, z + h * l * .55), (X + ux * l * t + uy * w * ww, Y + uy * l * t - ux * w * ww, z + h * l * .55)]
                V.append((X + ux * l, Y + uy * l, z + l * .5)); F += [(k, k + 1, k + 3, k + 2), (k + 2, k + 3, k + 5, k + 4), (k + 4, k + 5, k + 6)]
    mesh('blades', V, F, island('blade', .26, .7, .6), False)


def dirt():
    top = lambda x, y: wrap(x, y, .05, 1) * 2 + wrap(x, y, .22, 2) * .9 + wrap(x, y, .8, 3) * .5
    sheet(top, mat('d', .4, .4, .95, .6, 1.5), 480); pebbles(650, (.5, .8, 1.2, 1.7), top, island('p', .35, .9), 9)


def conc():
    sheet(lambda x, y: wrap(x, y, .04, 1) * .9 + wrap(x, y, .5, 2) * .22 + wrap(x, y, 1.7, 3) * .3, mat('c', .5, .5, .85, .35, 1.2), 480)


def plank():
    W = [kit.wood(c, 'x', seed=80 + i) for i, c in enumerate(('#9a9a9a', '#7c7c7c', '#b4b4b4'))]; S = mat('n', .75, .75, .3, 0)
    for j in range(-1, 31):
        o = (j % 30) * 7 % 24
        for i in range(-2, 6):
            rr = random.Random((i % 5) * 41 + (j % 30) * 3); x = i * 24 + o; kit.box(x + .25, x + 23.75, j * 4, j * 4 + 3.1, -2, 1 + rr.uniform(-.25, .25), W[rr.randrange(3)], .35)
            for q in (1.8, 22.2): kit.ball((x + q, j * 4 + 1.6, 1.1), .42, S, 1)
    kit.box(-9, T + 9, -9, T + 9, -3, -1.5, mat('k', .03, .03, .9), 0)


ALL = dict(brick=brick, block=block, stucco=stucco, panel=panel, corr=corr, rtile=rtile, slate=slate, seam=seam, sedum=sedum, tar=tar, asphalt=asphalt, slab=slab, grass=grass, dirt=dirt, conc=conc, plank=plank)
if __name__ == '__main__':
    want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    s = kit.setup(); cam = s.camera; cam.rotation_euler = (0, 0, 0); cam.location = (T / 2, T / 2, 300); cam.data.ortho_scale = T
    s.render.resolution_x = s.render.resolution_y = T * SS; s.render.film_transparent = False
    # The key light comes from the top left of the picture, as it does on everything else.
    for o, d in zip([o for o in bpy.data.objects if o.type == 'LIGHT'], ((-.55, .62, .62), (.8, -.5, .3))): o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); o.data.color = (1, 1, 1)
    for name, fn in ALL.items():
        if want and name not in want: continue
        kit.clear(); fn(); p = os.path.join(CACHE, 'ground-' + name); kit._render(p, 128); print('DONE', name, flush=True)
