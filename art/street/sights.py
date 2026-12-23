"""The sights of the open world: ice factory, bath house, gates, chapel, mill, barn, lighthouse, wreck, huts, cottages, bridges.

Units are game pixels (kit.py). The origin is the middle of the front wall on the ground, everything in front of it (y < 0)
is low: steps, stones, snow, flower beds. FOOT at the end says what blocks the way and where the doors, lamps and hubs are.
"""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector, noise
from kit import *
from roof import brick
from depths import tube

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector
WARM = ('#ffa646', '#ffc065', '#ffd98a')    # window light from the sill upwards


# --- Tools -----------------------------------------------------------------------------------------------------------
class at:
    """with at(x, y, z, rz=..): everything built inside is moved as one."""
    def __init__(s, x=0., y=0., z=0., rz=0., rx=0., ry=0., k=1.):
        k = k if isinstance(k, tuple) else (k, k, k)
        s.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*k, 1))

    def __enter__(s): s.old = set(bpy.data.objects)

    def __exit__(s, *e):
        for o in bpy.data.objects:
            if o in s.old: continue
            full = s.M @ o.matrix_world
            if o.type == 'MESH':    # an object cannot hold a skew (turned, then squashed), so that part goes into its points
                m = Matrix.Translation(full.translation) @ (s.M.to_quaternion() @ o.matrix_world.to_quaternion()).to_matrix().to_4x4(); o.data.transform(m.inverted() @ full); full = m
            o.matrix_world = full


def warp(fn, old=()):
    """Bend what has been built so far (or since the snapshot `old`), point by point: crooked houses."""
    for o in bpy.data.objects:
        if o.get('keep') or o in old: continue
        if o.type != 'MESH': o.location = fn(o.matrix_world.translation.copy()); continue
        for v in o.data.vertices: v.co = fn(o.matrix_world @ v.co)
        o.matrix_world = Matrix.Identity(4)


def lit(x, y, z, e=900, col='#ffb060', r=2.):
    """A lamp that really lights the walls and steps round it."""
    l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = rgb(col); l.shadow_soft_size = r
    o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); return o


def tile(col, lo=.55, hi=1.25, rough=.6, patch=None, amount=.5, seed=0):
    """Every shingle its own tone; patch: a second colour in clouds (moss, rust, snow)."""
    key = ('tile', col, lo, hi, rough, patch, amount, seed)
    if key in MATS: return MATS[key]
    g = N('tile'); c = rgb(col); isl = g.n('ShaderNodeNewGeometry').outputs['Random Per Island']
    b = g.mix(isl, shade(c, lo), tuple(min(1, x * hi + .004) for x in c))
    if patch: q = g.noise(.075 + seed * .004, 5, .6); b = g.mix(g.step(q, .72 - amount * .34, .76 - amount * .34), b, g.mix(isl, shade(rgb(patch), .6), rgb(patch)))
    b = g.mix(g.mul(g.step(g.ao(2.4), .9, .3), .75), b, (.014, .01, .024))
    b = g.mix(g.mul(g.step(g.ao(.5, True), .75, .3), .3), b, tuple(min(1, x * .7 + .2) for x in c))
    g.set('Base Color', b); g.set('Roughness', rough); MATS[key] = g.m; return g.m


def plaster(col, dirt='#4a3a3c', seed=0):
    """Limewash: clean above, damp and dark towards the ground, a few stains."""
    key = ('plaster', col, dirt, seed)
    if key in MATS: return MATS[key]
    g = N('plaster'); c = rgb(col); d = rgb(dirt)
    b = g.mix(g.step(g.noise(.12 + seed * .01, 4), .35, .7), shade(c, .8), tuple(min(1, x * 1.08) for x in c))
    b = g.mix(g.mul(g.step(g.noise(.9, 3, .6, (.7, .7, .06)), .58, .75), .45), b, shade(c, .5))
    sp = g.n('ShaderNodeSeparateXYZ'); g.link(g.co, sp.inputs[0]); b = g.mix(g.mul(g.step(sp.outputs[2], 13, 0), .6), b, d)
    b = g.mix(g.mul(g.step(g.ao(4), .92, .3), .75), b, shade(d, .3))
    g.set('Base Color', b); g.set('Roughness', .85); g.bump(g.noise(1.2, 5), .12); MATS[key] = g.m; return g.m


def snowy(tint='#e9f1ff'):
    key = ('snowy', tint)
    if key in MATS: return MATS[key]
    g = N('snow'); c = rgb(tint); b = g.mix(g.step(g.noise(.2, 3), .3, .7), shade(c, .84), c)
    b = g.mix(g.mul(g.step(g.ao(5), .97, .4), .8), b, rgb('#5f7fd0')); g.set('Base Color', b); g.set('Roughness', .6); g.set('Specular IOR Level', .2); MATS[key] = g.m; return g.m


def icy(shine=.2):
    """Frozen water: streaks that run down, a little light of its own so that it is seen at night."""
    key = ('icy', shine)
    if key in MATS: return MATS[key]
    g = N('ice'); q = g.step(g.noise(.34, 2, .5, (1, 1, .16)), .36, .66); b = g.mix(q, rgb('#4aa2dc'), rgb('#e2f8ff'))
    b = g.mix(g.mul(g.step(g.ao(3), .95, .35), .85), b, rgb('#1c56a4')); g.set('Base Color', b); g.set('Roughness', .16); g.set('Specular IOR Level', .8)
    if shine: g.set('Emission Color', g.mix(q, rgb('#1c6cc0'), rgb('#8fdcff'))); g.set('Emission Strength', shine)
    MATS[key] = g.m; return g.m


def mesh(vs, fs, mat, smooth=True, thick=0.):
    bm = bmesh.new(); q = [bm.verts.new(p) for p in vs]
    for f in fs: bm.faces.new([q[i] for i in f])
    o = obj('m', bm, mat, smooth=smooth)
    if thick: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick
    return o


def sheet(fn, nu, nv, mat, smooth=True, thick=0.):
    """A surface p = fn(s, t) with s, t from 0 to 1."""
    k = nu + 1; return mesh([fn(i / nu, j / nv) for j in range(nv + 1) for i in range(k)], [(j * k + i, j * k + i + 1, j * k + i + k + 1, j * k + i + k) for j in range(nv) for i in range(nu)], mat, smooth, thick)


def shingles(p, u, v, nu, nv, mat, lift=1.1, gap=.14, jit=.12, seed=0, sag=0.):
    """Rows of shingles on a slope: p lower left corner, u along the eave, v up the slope (whole lengths), nu x nv pieces."""
    rnd = random.Random(seed); p, u, v = V(p), V(u), V(v); n = u.cross(v).normalized(); bm = bmesh.new()
    if n.z < 0: n = -n
    f = lambda a, b, h: p + u * a + v * b + n * h - V((0, 0, sag * sin(min(1, max(0, a)) * pi) * (.4 + .6 * b)))
    for j in range(nv):
        for i in range(-(j & 1), nu):
            a0 = max(0, (i + (j & 1) * .5 + gap / 2) / nu); a1 = min(1, (i + 1 + (j & 1) * .5 - gap / 2) / nu)
            if a1 - a0 < .2 / nu: continue
            q = rnd.uniform(-jit, jit) / nv; b0 = j / nv + q; b1 = (j + 1.35) / nv; h = lift * rnd.uniform(.85, 1.2)
            if j == nv - 1: b1 = 1
            t = [bm.verts.new(f(a, b, e)) for a, b, e in ((a0, b0, h), (a1, b0, h), (a1, b1, .25), (a0, b1, .25), (a0, b0, 0), (a1, b0, 0), (a1, b1, 0), (a0, b1, 0))]
            for k in ((0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (7, 4, 0, 3), (6, 7, 3, 2)): bm.faces.new([t[z] for z in k])
    return obj('shingles', bm, mat)


def boards(x0, x1, y, z0, z1, n, mats, th=.9, gap=.16, up=True, seed=0, wob=0.):
    """A wall of boards, standing (up) or lying, each with its own tone."""
    rnd = random.Random(seed); mats = mats if isinstance(mats, (list, tuple)) else [mats]
    for i in range(n):
        m = mats[rnd.randrange(len(mats))]; e = rnd.uniform(-.2, .2); w = rnd.uniform(-wob, wob)
        if up: d = (x1 - x0) / n; box(x0 + i * d + gap, x0 + (i + 1) * d - gap, y - th + e, y + 1, z0, z1 + w, m, .2)
        else: d = (z1 - z0) / n; box(x0 + w, x1 + rnd.uniform(-wob, wob), y - th + e, y + 1, z0 + i * d + gap, z0 + (i + 1) * d - gap, m, .2)


def ngon(cx, z, rx, rz, n=24, a0=0., a1=tau):
    return [(cx + cos(a0 + (a1 - a0) * i / n) * rx, z + sin(a0 + (a1 - a0) * i / n) * rz) for i in range(n if a1 - a0 > 6.2 else n + 1)]


def pane(x, z, w, h, y=0., cols=WARM, p=1.05, arch=0.):
    """The light itself, brighter towards the top."""
    if arch:
        prism([(x - w / 2, z + h - .1)] + ngon(x, z + h, w / 2, arch, 14, pi, 0)[1:-1] + [(x + w / 2, z + h - .1)], y - .4, y + .2, glow(cols[-1], p), 0)
    n = len(cols); [box(x - w / 2, x + w / 2, y - .4, y + .2, z + h * i / n, z + h * (i + 1) / n, glow(c, p), 0) for i, c in enumerate(cols)]


def window(x, z, w, h, y=0., frame=None, cols=WARM, p=1.05, nx=2, nz=2, arch=0., sill=None, rim=1.3, bar=.9):
    """A lit window in a wall that stands at y: frame, bars, sill."""
    F = frame or plain('#e8dcc4', .6); pane(x, z, w, h, y, cols, p, arch)
    for s in (-1, 1): box(x + s * (w + rim) / 2 - rim / 2, x + s * (w + rim) / 2 + rim / 2, y - 1.3, y + .3, z - .4, z + h + (0 if arch else rim), F, .25)
    if arch: tube([V((q, y - .5, r)) for q, r in ngon(x, z + h, w / 2 + rim * .5, arch + rim * .5, 14, pi, 0)], rim * .62, F, 8)
    else: box(x - w / 2 - rim, x + w / 2 + rim, y - 1.3, y + .3, z + h, z + h + rim, F, .25)
    for i in range(1, nx): q = x - w / 2 + w * i / nx; box(q - bar / 2, q + bar / 2, y - .9, y, z, z + h + arch * (.96 if i * 2 == nx else .8), F, 0)
    for i in range(1, nz): q = z + (h + arch * .3) * i / nz; box(x - w / 2, x + w / 2, y - .9, y, q - bar / 2, q + bar / 2, F, 0)
    S = sill or F; box(x - w / 2 - rim - 1, x + w / 2 + rim + 1, y - 2.4, y + .2, z - 1.8, z - .2, S, .3)


def rock(p, r, mat, seed=0, rough=.22, sub=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); r = r if isinstance(r, tuple) else (r, r, r * .8)
    for v in bm.verts: k = 1 + noise.noise(v.co * 1.3 + V((seed * 3.7, seed * 1.9, 0))) * rough * 2.4; v.co = V((p[0] + v.co.x * r[0] * k, p[1] + v.co.y * r[1] * k, p[2] + v.co.z * r[2] * k))
    return obj('rock', bm, mat, .25)


def tuft(x, y, s, mat, seed=0, z=0., n=4, lean=.6):
    """A tuft of grass: a few broad blades that part at the top."""
    rnd = random.Random(seed); vs, fs = [], []
    for i in range(n):
        a = (i / (n - 1) - .5) * 2; h = s * rnd.uniform(.85, 1.15) * (1.2 - abs(a) * .5); b = s * .08 + .5; q = x + a * s * .22; dx = a * lean * h + rnd.uniform(-.5, .5); yy = y - rnd.uniform(0, 1.2); k = len(vs)
        vs += [(q - b, yy, z), (q + b, yy, z), (q + dx * .36 + b * .9, yy - .2, z + h * .6), (q + dx * .36 - b * .9, yy - .2, z + h * .6), (q + dx + .3, yy - .5, z + h), (q + dx - .3, yy - .5, z + h)]; fs += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4, k + 5)]
    return mesh(vs, fs, mat, False)


def flowers(x0, x1, y, z, n, cols, seed=0, s=1.1, green=('#3f7f48', '#69ad54')):
    rnd = random.Random(seed)
    for i in range(int(n * 1.4)): ball((rnd.uniform(x0, x1), y + rnd.uniform(-1.2, 1.2), z + rnd.uniform(0, 1.6)), s * rnd.uniform(1.1, 1.6), plain(green[i % 2], .8), 1)
    for i in range(n): ball((x0 + (x1 - x0) * (i + rnd.uniform(.2, .8)) / n, y - 1 + rnd.uniform(-.8, .6), z + rnd.uniform(1.6, 3.4)), s * rnd.uniform(.9, 1.15), plain(cols[i % len(cols)], .5), 2)


def snowcap(p, u, v, th=3., seed=0, over=1.4, drip=2.6, n=(40, 12)):
    """Snow on a slope or a ledge: p, u, v as in shingles. Round at the rim, hanging over the front."""
    p, u, v = V(p), V(u), V(v); lu, lv = u.length, v.length; eu, ev = u / lu, v / lv
    def f(s, t):
        a = -over + s * (lu + 2 * over); b = -over + t * (lv + 2 * over); d = min(a + over, lu + over - a, b + over, lv + over - b); r = min(3.6, lv * .5)
        k = min(1, max(0, d) / r); h = th * (1 - (1 - k) ** 2) ** .5 * (1 + noise.noise(V((a * .12, b * .15, seed * 7.3))) * .5); q = p + eu * a + ev * b + V((0, 0, h))
        if b < -over * .5: q.z -= drip * (.45 + .55 * noise.noise(V((a * .28, seed * 3.1, 2)))) * 1.3
        return q
    return sheet(f, n[0], n[1], snowy())


def icicles(x0, x1, y, z, n, lo, hi, seed=0, mat=None, r=1.):
    rnd = random.Random(seed); M = mat or icy()
    for i in range(n): x = x0 + (x1 - x0) * (i + rnd.uniform(.2, .8)) / n; l = rnd.uniform(lo, hi); cyl((x, y, z), (x, y, z - l), r * rnd.uniform(.85, 1.2), .12, M, 8)


def heap(x, y, rx, ry, h, mat, seed=0):
    """A soft low mound: snow, sand or earth at the foot of something."""
    return sheet(lambda s, t: V((x + cos(s * tau) * rx * t, y + sin(s * tau) * ry * t, h * cos(t * pi / 2) ** 1.1 * (1 + .35 * noise.noise(V((cos(s * tau) * t * 1.6, sin(s * tau) * t * 1.6, seed * 5.3)))) - .05)), 40, 8, mat)


def steps(x0, x1, y, n, mat, rise=2.4, run=3., bev=.5):
    for i in range(n): box(x0 - (n - 1 - i) * 1.2, x1 + (n - 1 - i) * 1.2, y - (n - i) * run, y + 1, 0, (i + 1) * rise, mat, bev)


def lantern(x, y, z, s=1., col='#ffb04a', cap='#2a2434', p=1.5):
    """A hanging lantern: hook, hat, light, foot."""
    K = plain(cap, .5, .3); cyl((x, y, z), (x, y, z - 1.6 * s), .35, .35, K, 6); cyl((x, y, z - 1.4 * s), (x, y, z - 2.8 * s), .5 * s, 2.2 * s, K, 12); cyl((x, y, z - 2.8 * s), (x, y, z - 6.4 * s), 1.6 * s, 1.75 * s, glow(col, p), 12); cyl((x, y, z - 6.3 * s), (x, y, z - 7.4 * s), 2.05 * s, 1.6 * s, K, 12)


def bulbs(pts, n, cols, sag=4., r=1.2, p=1.9, wire='#241e30'):
    """String lights hung between the given points."""
    m = 14; line = []
    for a, b in zip(pts, pts[1:]): a, b = V(a), V(b); line.append([a.lerp(b, i / m) - V((0, 0, sag * 4 * (i / m) * (1 - i / m))) for i in range(m + 1)])
    k = 0
    for l in line:
        tube(l, .34, plain(wire, .8), 5)
        for i in range(n): q = l[round((i + .5) / n * m)]; ball(q - V((0, .2, 1.1)), (r, r, r * 1.2), glow(cols[k % len(cols)], p), 2); k += 1


def crate(x, y, z, s, h, mat, dark, rz=0.):
    with at(x, y, z, rz):
        box(-s + .5, s - .5, -s + .5, s - .5, .2, h - .3, dark, 0); n = 3
        for i in range(n): q = h / n; box(-s + .2, s - .2, -s - .1, -s + .9, i * q + .2, (i + 1) * q - .2, mat, .15); d = 2 * s / n; box(-s + i * d + .2, -s + (i + 1) * d - .2, -s, s, h - .6, h, mat, .15)
        for e in (-1, 1): box(e * s - .8 - e * .8, e * s + .8 - e * .8, -s - .7, -s + .4, 0, h + .1, mat, .15)


def drum(x, y, z0, z1, r0, r1, mat, seg=28, bevel=0., k=.62):
    """An upright round thing, squashed in depth like everything round in this town, so that one sees its side."""
    with at(x, y, 0, k=(1, k, 1)): return cyl((0, 0, z0), (0, 0, z1), r0, r1, mat, seg, bevel)


def barrel(x, y, z, r, h, mat, hoop, water=None):
    drum(x, y, z, z + h / 2, r * .84, r, mat, 20); drum(x, y, z + h / 2, z + h, r, r * .84, mat, 20); drum(x, y, z + h, z + h + .2, r * .7, r * .7, water or plain('#1c1420', .8), 18)
    for q in (.14, .84): drum(x, y, z + h * q - .6, z + h * q + .6, r * .97, r * .97, hoop, 20)


def beam(p, q, w, h, mat, bevel=.2):
    """A squared timber from p to q: w wide, h thick."""
    p, q = V(p), V(q); d = q - p; o = box(0, d.length, -w / 2, w / 2, -h / 2, h / 2, mat, bevel); o.matrix_world = Matrix.Translation(p) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4(); return o


def scales(fn, m, k0, k1, mat, lift=1.5, over=1.14):
    """Shingles or straw laid round a dome or cone: fn(s, t) with s once round and t from the tip to the eave, m rows, k0 to k1 in a row."""
    bm = bmesh.new()
    for j in range(m):
        k = int(k0 + (k1 - k0) * (j + 1) / m)
        for i in range(k):
            s0, s1 = (i + (j & 1) * .5 + .05) / k, (i + (j & 1) * .5 + .95) / k; t0, t1 = j / m, min(1, (j + over) / m); up = V((0, 0, lift)); q = [fn(s0, t0), fn(s1, t0), fn(s1, t1) + up, fn(s0, t1) + up]
            bm.faces.new([bm.verts.new(p) for p in q]); bm.faces.new([bm.verts.new(p) for p in (q[3], q[2], fn(s1, t1) - up * .4, fn(s0, t1) - up * .4)])
    return obj('scales', bm, mat)


def facade(x0, x1, z0, top, n, y, mats, th=1., gap=.14, seed=0):
    """Upright boards under a gable: top(x) is the height of the wall."""
    rnd = random.Random(seed); mats = mats if isinstance(mats, (list, tuple)) else [mats]; d = (x1 - x0) / n
    for i in range(n): a, b = x0 + i * d + gap, x0 + (i + 1) * d - gap; e = rnd.uniform(-.2, .2); prism([(a, z0), (b, z0), (b, top(b)), (a, top(a))], y - th + e, y + 1, mats[rnd.randrange(len(mats))], .2)


def roof_x(x0, x1, ye, ze, yr, zr, mat, nu, nv, trim, lift=1.5, sag=0., seed=0, ridge=None):
    """A roof whose slope looks at us: eave at (ye, ze), ridge at (yr, zr); the back falls off steeply."""
    shingles((x0, ye, ze), (x1 - x0, 0, 0), (0, yr - ye, zr - ze), nu, nv, mat, lift, seed=seed, sag=sag)
    sheet(lambda s, t: V((x0 + (x1 - x0) * s, ye + .4 + (yr - ye) * t, ze - .5 + (zr - ze) * t - sag * sin(s * pi) * (.4 + .6 * t))), 12, 2, trim); sheet(lambda s, t: V((x0 + (x1 - x0) * s, yr + 5 * t, zr - .3 - (zr - ze) * t - sag * sin(s * pi))), 12, 2, trim)
    for x in (x0, x1): beam((x, ye - .6, ze - .2), (x, yr, zr + .6), 1.8, 2.6, trim, .3)
    n = max(4, round((x1 - x0) / 6)); R = ridge or mat
    for i in range(n): a, b = x0 - .6 + (x1 - x0 + 1.2) * i / n, x0 - .6 + (x1 - x0 + 1.2) * (i + 1) / n; q = sag * sin((i + .5) / n * pi); cyl((a, yr, zr + .4 - q), (b + .4, yr, zr + .4 - q), 1.9, 2.2, R, 12)
    beam((x0, ye - .3, ze - 1.2), (x1, ye - .3, ze - 1.2), 1.2, 1.6, trim, .2)


def roof_y(cx, hw, y0, y1, ze, zr, mat, nu, nv, trim, lift=1.5, seed=0, ridge=None, barge=2.6):
    """A roof whose gable looks at us: half width hw, eaves at ze, ridge at zr, from y0 back to y1."""
    for s in (-1, 1):
        shingles((cx + s * hw, y0, ze), (0, y1 - y0, 0), (-s * hw, 0, zr - ze), nu, nv, mat, lift, seed=seed + s)
        prism([(cx + s * hw, ze - .4), (cx + s * (hw - 2.4), ze - .4), (cx, zr - 2.4), (cx, zr - .2)], y0 + .4, y1, trim, 0); beam((cx + s * (hw + .8), y0 - .5, ze - .8), (cx - s * .4, y0 - .5, zr + .8), 1.6, barge, trim, .3)
    n = max(3, round((y1 - y0) / 6)); R = ridge or mat
    for i in range(n): a, b = y0 - .8 + (y1 - y0 + 1) * i / n, y0 - .8 + (y1 - y0 + 1) * (i + 1) / n; cyl((cx, a - .3, zr + .7), (cx, b, zr + .7), 2.2, 1.9, R, 12)


def chimney(x, y, z0, z1, w, mat, cap, pots=1, pot='#b8603c'):
    box(x - w, x + w, y - w * .8, y + w * .8, z0, z1, mat, .2); box(x - w - 1, x + w + 1, y - w * .8 - 1, y + w * .8 + 1, z1 - 1, z1 + 1.4, cap, .4)
    for i in range(pots): q = x + (i - (pots - 1) / 2) * w * 1.1; drum(q, y, z1 + 1.2, z1 + 5, 1.9, 1.6, plain(pot, .7), 16); drum(q, y, z1 + 5, z1 + 5.2, 1.1, 1.1, plain('#120e18', .9), 12)


def door(x, z, w, h, y, leaf_, frame, arch=0., light=True, knob='#f0c050'):
    """A plank door with a frame, a knob and a small lit pane."""
    if arch: prism([(x - w / 2 - 1.8, z)] + [(x - w / 2 - 1.8, z + h)] + ngon(x, z + h, w / 2 + 1.8, arch + 1.8, 14, pi, 0)[1:-1] + [(x + w / 2 + 1.8, z + h), (x + w / 2 + 1.8, z)], y - 1.4, y + .4, frame, .4)
    else: box(x - w / 2 - 1.8, x + w / 2 + 1.8, y - 1.4, y + .4, z, z + h + 1.8, frame, .4)
    n = max(3, round(w / 2.8))
    for i in range(n):
        a, b = x - w / 2 + w * i / n + .12, x - w / 2 + w * (i + 1) / n - .12; e = lambda q: arch * max(0, 1 - ((q - x) / (w / 2 + .01)) ** 2) ** .5; prism([(a, z), (b, z), (b, z + h + e(b)), (a, z + h + e(a))], y - 2.2, y - 1, leaf_, .15)
    if light: q = z + h * .62; cyl((x, y - 2.7, q), (x, y - 2, q), w * .23, w * .23, glow('#ffd488', 1.15), 18); tube([V((x + cos(i / 18 * tau) * w * .25, y - 2.6, q + sin(i / 18 * tau) * w * .25)) for i in range(19)], .6, frame, 6)
    ball((x + w * .32, y - 2.9, z + h * .4), 1., plain(knob, .25, .8), 2)


def fbox(x, z, w, y, cols, seed=0, mat=None):
    """A flower box under a window."""
    box(x - w / 2, x + w / 2, y - 4, y, z - 2.8, z, mat or wood('#8a5a38', 'x', seed=390), .3); flowers(x - w / 2 + .4, x + w / 2 - .4, y - 2.4, z - .4, max(4, round(w / 2.2)), cols, seed, 1.05)


def bed(x0, x1, y, n, cols, seed=0, h=4.2, green=('#2f6e3c', '#86cc62')):
    """A flower bed along a wall: loose leaves, bright heads on top."""
    rnd = random.Random(seed); m = max(2, round((x1 - x0) / 5)); d = (x1 - x0) / m; C = [(x0 + (i + .5) * d + rnd.uniform(-.6, .6), y + rnd.uniform(-.6, .8), h * .42, d * .62, h * rnd.uniform(.42, .6)) for i in range(m)]
    for c in C: ball(c[:3], (c[3] * .8, c[3] * .6, c[4] * .8), plain('#1f4a30', .9), 2)
    leaves(C, m * 34, 2.4, leaf(green[0], green[1], 30), seed, .2)
    for i in range(n): q = x0 + (x1 - x0) * (i + rnd.uniform(.2, .8)) / n; ball((q, y - 1.6 + rnd.uniform(-.8, .8), h * .85 + rnd.uniform(-1.2, 1.4)), 1.35, plain(cols[i % len(cols)], .5), 2)


def bale(x, y, z, r, w, mats, rz=0.):
    """A round bale of hay lying on its side, its end towards us."""
    with at(x, y, z + r, rz): cyl((0, -w / 2, 0), (0, w / 2, 0), r, r, mats[0], 24, .6); [tube([V((cos(i / 20 * tau) * r * q, -w / 2 - .1, sin(i / 20 * tau) * r * q)) for i in range(21)], .5, mats[1], 6) for q in (.35, .7)]


def vane(x, y, z, k, mat):
    """A weather vane: an arrow, and a cat that walks along it."""
    with at(x, y, z, k=k):
        cyl((0, 0, -14), (0, 0, 1), 1.1, .9, mat, 8); ball((0, 0, -5), 2, mat, 2); cyl((-11, 0, 0), (10, 0, 0), 1, 1, mat, 8); prism([(9, -3.4), (15, 0), (9, 3.4)], -.9, .9, mat, 0); prism([(-10, 0), (-14, 3.6), (-14, -3.6)], -.9, .9, mat, 0)
        ball((-.6, 0, 6.6), (5.4, 1.6, 2.9), mat, 3); ball((5.4, 0, 10), (3, 1.6, 2.7), mat, 3); [cyl((5.4 + q, 0, 11.4), (5.4 + q * 1.35, 0, 15.6), 1.4, .2, mat, 4) for q in (-1.8, 1.8)]; tube([V((-5, 0, 7.4)), V((-9, 0, 8.4)), V((-9.6, 0, 14))], 1.1, mat, 8); [cyl((q, 0, 0), (q, 0, 6), 1.1, 1.1, mat, 8) for q in (-4, 3.2)]


# --- The Cold Store --------------------------------------------------------------------------------------------------
def icefactory(v):
    """The old ice factory. A pipe on the roof burst one winter, and since then it has been winter."""
    B = brick('#9c4a3c', '#b0a4a8', 2., 1); B2 = brick('#7d3c3a', '#a094a0', 2., 2); S = plain('#b3b0c4', .8); D = plain('#4c4660', .7); I = painted('#5b9a9e', .34, .5, .4, .15, seed=301); I2 = painted('#4c7c98', .36, .5, .4, .15, seed=302); K = plain('#14121f', .7); W = wood('#8c6242', 'x', seed=300); C = plain('#a6b4c8', .3, .85); Ic = icy(.2)
    # The hall with its stepped gable.
    P = [(-88, 0), (-88, 60), (-75, 60), (-75, 68), (-60, 68), (-60, 77), (-20, 77), (-20, 68), (-5, 68), (-5, 60), (8, 60), (8, 0)]
    prism(P, 0, 4, B, .2); box(-87, 7, 4, 46, 0, 58, B2, .2)
    for x0, x1, z in ((-89, -74, 60), (-76, -59, 68), (-61, -19, 77), (-21, -4, 68), (-6, 9, 60)): box(x0, x1, -1, 5, z, z + 2.2, S, .4); snowcap((x0, -.6, z + 2), (x1 - x0, 0, 0), (0, 5, 0), 2.6, x0, 1, 1.6, (30, 8))
    box(-89, 9, -1.6, 1, 0, 6, S, .6); box(-88.5, 8.5, -1, 1, 36, 38, S, .3)
    for x in (-86, -58, -22): box(x - 2.4, x + 2.4, -1.4, 1, 6, 58, B, .3); box(x - 3, x + 3, -1.8, 1, 57, 59, S, .3)
    snowcap((-86, 5, 57), (92, 0, 0), (0, 41, 0), 5, 3, 1, 1, (50, 24))
    # The door, half open, with somebody's light behind it.
    x = -40; prism([(x - 13, 6), (x - 13, 26)] + ngon(x, 26, 13, 8, 14, pi, 0)[1:-1] + [(x + 13, 26), (x + 13, 6)], -1.9, .5, S, .4); prism([(x - 10.5, 5), (x - 10.5, 25)] + ngon(x, 25, 10.5, 6.6, 14, pi, 0)[1:-1] + [(x + 10.5, 25), (x + 10.5, 5)], -2.2, -1.6, K, 0)
    pane(x + 2.4, 5, 9, 20, -2.1, ('#ff9a3c', '#ffb85a', '#ffcf7c'), 1.1); box(x - 1, x + 7, -2.7, -2.1, 11.4, 12.4, D, 0)
    for i in range(3): box(x - 10.4 + i * 3.1, x - 7.5 + i * 3.1, -3.4, -2, 5, 29.5 + (i > 0) * 1.4, I, .3)
    for z in (9, 20): box(x - 10.6, x - 1, -4, -3, z, z + 2, K, .2)
    with at(x + 10.6, -2.6, 5, rz=-.95): [box(-9 + i * 3, -6.1 + i * 3, -.6, .8, 0, 24.5 + (i < 2) * 1.4, I, .3) for i in range(3)]; [box(-9, 0, -1.2, -.4, z, z + 2, K, .2) for z in (4, 15)]
    steps(x - 11, x + 11, -1, 2, S, 2.5, 3.4)
    # Windows: some with light, some with frost. The board over the door has been blank for years.
    for q in (-73, -9): window(q, 14, 11, 15, 0, D, WARM if q < -20 else ('#3c6ab0', '#5a94d8'), 1.05 if q < -20 else .5, 3, 3, 4.5, S)
    window(-40, 60.5, 11, 5, 0, D, WARM, 1.05, 3, 1, 4.6, S)
    box(-60, -20, -2.4, 0, 41, 54, W, .4); box(-58, -22, -3, -2, 42.6, 52.4, plain('#efe6c8', .8), .3); [ball((q, -3.1, r), .8, C, 2) for q in (-56, -24) for r in (44.4, 50.6)]; snowcap((-60.5, -2.6, 54), (41, 0, 0), (0, 3, 0), 2, 5, .6, 1.6, (30, 6))
    for q in (-52, -28): tube([V((q, 0, 60)), V((q, -4, 60.6)), V((q, -5, 58))], .5, K, 6); cyl((q, -5, 58.6), (q, -5, 57), .8, 1.8, K, 14); ball((q, -5, 56), (1.5, 1.5, 1.6), glow('#ffd890', 1.7), 2)
    # Two tanks on iron feet, squashed a little so that one sees their flanks and not only their lids.
    for cx, r, h, m in ((-61, 18, 38, I), (-20, 16, 31, I2)):
        with at(cx, 25, 57, k=(1, .62, 1)):
            for i in range(6): a = i / 6 * tau; cyl((cos(a) * r * .8, sin(a) * r * .8, 0), (cos(a) * r * .8, sin(a) * r * .8, 8), 1.7, 1.7, K, 10)
            cyl((0, 0, 7), (0, 0, 7 + h), r, r, m, 48); cyl((0, 0, 7 + h), (0, 0, 14 + h), r + 1, 2.4, I2 if m is I else I, 48)
            for z in (8, 7 + h * .36, 7 + h * .7, 7 + h): cyl((0, 0, z - 1), (0, 0, z + 1), r + .9, r + .9, C, 48)
            sheet(lambda s_, t: V((cos(s_ * tau) * (r + 1.5) * t - 1, sin(s_ * tau) * (r + 1.5) * t, 7 + h + 1.6 + 9 * (1 - t ** 1.25) - max(0, t * 5 - 4) * 1.5)) if 0 else V(((cos(s_ * tau) * t * (.8 + .22 * noise.noise(V((cos(s_ * tau) * 2, sin(s_ * tau) * 2, h))))) * (r + 1), sin(s_ * tau) * t * (r + .4) * (.72 + .3 * noise.noise(V((cos(s_ * tau) * 2, sin(s_ * tau) * 2, h + 3)))) + 3, 7 + h + 2.4 + 9 * (1 - t ** 1.4))), 56, 14, snowy())
            for i in range(10): a = pi + (i + .5) / 10 * pi; l = 3 + (i * 7 % 5) * 1.3; cyl((cos(a) * (r + 1.4), sin(a) * (r + 1.4), 7 + h), (cos(a) * (r + 1.4), sin(a) * (r + 1.4), 7 + h - l), 1.2, .12, Ic, 8)
            cyl((-r * .34, -r * .94, 7 + h * .53), (-r * .34, -r * 1.02, 7 + h * .53), 3.6, 3.6, C, 20); cyl((-r * .34, -r * 1.02, 7 + h * .53), (-r * .34, -r * 1.05, 7 + h * .53), 2.6, 2.6, glow('#d8f4ff', .7), 20)
            for q in (0, 3.4): cyl((r * .3 + q, -r * .98, 0), (r * .3 + q, -r * .98, 7 + h), .5, .5, K, 6)
            for i in range(11): cyl((r * .3, -r * .98, 2 + i * h / 10), (r * .3 + 3.4, -r * .98, 2 + i * h / 10), .4, .4, K, 6)
    Cu = painted('#c8683c', .25, .5, .35, .3, seed=305); tube([V((-44, 22, 70)), V((-34, 22, 70))], 2.6, Cu, 14)
    # The pipe that burst: one end hangs over the wall, the other sticks out of the roof next door.
    tube([V((-8, 14, 68)), V((2, 5, 68)), V((8, 1, 70)), V((14, -1, 71)), V((18, -2, 68))], 3.6, Cu, 18); tube([V((56, 14, 42)), V((52, 9, 58)), V((44, 3, 67)), V((38, 1, 68))], 3.6, Cu, 18)
    for p_, d in (((18, -2, 68), (2.4, -.6, -2)), ((38, 1, 68), (-3, -.6, .4)), ((4, 3.4, 68.6), (2, -1.4, .6)), ((50, 7.4, 60.4), (-1.6, -1.2, 2))): cyl(p_, V(p_) + V(d), 5, 5.2, Cu, 18)
    xc = 27; Wh = icy(.24)
    def fall(top, bot, w0, w1, dep, k, seed, fr, y0=1.):
        def f(s, t):
            q = s * 2 - 1; ww = w0 + (w1 - w0) * t; rid = abs(sin(q * pi * k * .5 + seed + noise.noise(V((q * 1.6, t * 1.2, seed))) * 1.2)); tip = abs(sin(q * pi * k * .5 + seed)) ** .8
            zb = bot + fr * (1 - tip * (.75 + .5 * noise.noise(V((q * 3, seed, 0))))); return V((xc + q * ww, y0 - (dep * (t ** .6) * (1 - q * q) ** .5 + (1.5 + 2.6 * t) * rid * (1 - q ** 6)), top + (zb - top) * t))
        sheet(f, 140, 30, Wh)
    ball((29, -1, 67.6), (10, 4, 4.6), Wh); fall(68, 38, 9, 12, 4, 3, 1, 10); fall(49, 18, 12, 18, 10, 4, 2, 12); fall(29, 0, 17, 25, 17, 5, 3, 3)
    rnd = random.Random(4)
    for i in range(18): a = pi + (i + rnd.random()) / 18 * pi; r = rnd.uniform(.85, 1.05); ball((xc + cos(a) * 29 * r, -3 + sin(a) * 13 * r, .6), (rnd.uniform(3.4, 6), rnd.uniform(2.4, 3.6), rnd.uniform(1.8, 4.4)), Wh, 2)
    cyl((xc + 1, -8, .1), (xc + 1, -8, .7), 35, 34, icy(.1), 60).scale = (1, .4, 1)
    # The loading bay with the blue lamp.
    box(8, 86, 8, 46, 0, 40, B2, .2); box(8, 87, 7, 47, 40, 42.6, S, .4); snowcap((9, 8, 42.4), (77, 0, 0), (0, 38, 0), 4.6, 8, 1, 3, (50, 20)); box(48, 90, -5, 8, 0, 8, plain('#8a879c', .8), .7)
    for i in range(8): prism([(49 + i * 5.2, 5.4), (51.4 + i * 5.2, 5.4), (53.4 + i * 5.2, 7.6), (51 + i * 5.2, 7.6)], -5.4, -5, plain('#e8c04a' if i % 2 == 0 else '#1c1a28', .5), 0)
    box(53, 80, 6, 8.4, 8, 35, D, .4); box(55, 78, 5.4, 6.2, 8, 33, glow('#2f86e0', .75), 0); box(55, 78, 5.2, 6, 8, 12, glow('#8fd8ff', .8), 0)
    for i in range(4): box(54.6, 78.4, 4.8 + (i % 2) * .3, 6.4, 23 + i * 2.8, 25.6 + i * 2.8, painted('#8296ac', .3, .5, .4, .3, seed=310), .3)
    for a, b, c, s in ((61, 3, 8, 4.6), (71, 3.4, 8, 4.6), (65, 3.6, 16.4, 4)): box(a - s, a + s, b - s * .6, b + s * .6, c, c + s * 1.7, icy(.3), .6)
    tube([V((66.5, 12, 44)), V((66.5, 9, 55)), V((66.5, 4, 58)), V((66.5, 2, 55))], .9, K, 8); cyl((66.5, 1, 56), (66.5, 1, 54), 1.4, 3.4, K, 20); cyl((66.5, 1, 54), (66.5, 1, 44.4), 3.6, 4.2, glow('#3fa4ff', 1.7), 20); cyl((66.5, 0, 52), (66.5, 0, 46.4), 2.4, 2.8, glow('#b8ecff', 1.6), 16); cyl((66.5, 1, 44.4), (66.5, 1, 43), 4.6, 3, K, 20); [box(66.5 + q - .4, 66.5 + q + .4, -3.6, -2.6, 44, 54, K, 0) for q in (-2.4, 2.4)]; lit(66.5, -9, 34, 2600, '#4a9cff')
    # The chimney still smokes a little.
    with at(77, 30, 0, k=(1, .8, 1)):
        cyl((0, 0, 42), (0, 0, 104), 7.6, 6, B, 32); [cyl((0, 0, z), (0, 0, z + h), q, q, m, 32) for z, h, q, m in ((56, 2, 8, K), (92, 2, 7, S), (102, 3.4, 7.4, S))]; cyl((0, 0, 105.4), (0, 0, 105.6), 5, 5, K, 24)
        tube([V((cos(i / 14 * tau) * 6.6, sin(i / 14 * tau) * 6.6, 105.6)) for i in range(3, 13)], 1.3, snowy(), 10)
    # What lies about in front of it.
    for i, (x, y, rx, h) in enumerate(((-78, -2, 14, 7), (-60, -4, 9, 4.6), (-94, 4, 8, 6), (92, 2, 9, 7), (-14, -3, 12, 6), (54, -7, 8, 3.4))): heap(x, y, rx, rx * .5, h, snowy(), i)
    icicles(-87, -61, -1.6, 36, 9, 3, 8, 1); icicles(-57, -23, -3, 41.4, 10, 2, 5, 2); icicles(10, 86, 6.6, 40, 20, 3, 8.5, 3); icicles(-19, 7, -1.2, 36, 8, 3, 9, 4)
    for y in (-9, -3): tube([V((-88, y, 3)), V((-86, y, .8)), V((-64, y, .8))], .8, W, 8)          # a sledge with two blocks for somebody's drinks
    for i in range(4): box(-86 + i * 5.6, -82 + i * 5.6, -9.6, -2.4, 1.6, 2.8, W, .2)
    box(-84, -75.4, -8.6, -3, 2.8, 10.6, icy(.3), .8); box(-74.4, -66, -8.6, -3, 2.8, 10.6, icy(.3), .8)
    lit(-38, -8, 12, 1300); lit(-73, -7, 18, 260)


# --- Blossom Springs -------------------------------------------------------------------------------------------------
def pantiles(fn, nr, nt, mat, h=1.3, lip=.7):
    """Round roof tiles on a surface fn(s, t), t running from the ridge to the eave. Every tile has its own tone."""
    bm = bmesh.new(); up = V((0, -.45, .89))
    for i in range(nr):
        for j in range(nt):
            g = [[bm.verts.new(fn((i + k / 5) / nr, min(1, (j + q * 1.06) / nt)) + up * (h * sin(pi * k / 5) ** .7 + lip * q)) for k in range(6)] for q in (0, 1)]
            for k in range(5): bm.faces.new((g[0][k], g[0][k + 1], g[1][k + 1], g[1][k]))
            bm.faces.new([bm.verts.new(p) for p in [v.co.copy() for v in g[1]] + [fn((i + 1) / nr, min(1, (j + 1.06) / nt)), fn(i / nr, min(1, (j + 1.06) / nt))]])
    o = obj('pantiles', bm, mat); return o


def swoop(cx, ye, ze, yr, zr, we, wr, lift, tiles_, edge, gold, nr=30, nt=7, curve=1.7):
    """A roof with turned-up corners: eave (ye, ze, half width we), ridge (yr, zr, wr), and the steep back that only throws shadow."""
    def f(s, t): q = s * 2 - 1; return V((cx + q * (wr + (we - wr) * t ** .85), yr + (ye - yr) * t, ze + (zr - ze) * (1 - t) ** curve + lift * abs(q) ** 3.2 * t ** 1.6))
    pantiles(f, nr, nt, tiles_); sheet(f, 40, 12, edge, True, 1.2)
    sheet(lambda s, t: V((cx + (s * 2 - 1) * wr, yr + 5 * t, zr - (zr - ze) * t)), 8, 2, edge)
    tube([f(i / 40, 1) + V((0, -.4, -.4)) for i in range(41)], 1.15, edge, 8)
    for i in range(nr): p = f((i + .5) / nr, 1); cyl(p + V((0, -.2, .7)), p + V((0, -1.5, .7)), 1.35, 1.35, gold if i % 3 == 1 else tiles_, 12)
    for s in (0, 1): tube([f(s, i / 14) + V((0, -.2, 1.1)) for i in range(15)], 1.3, edge, 8); p = f(s, 1); d = 2 * s - 1; tube([p + V((0, 0, .8)), p + V((d * 2.4, -.8, 2.6)), p + V((d * 3, -.8, 5))], 1.15, gold, 8)
    box(cx - wr - 1.5, cx + wr + 1.5, yr - 2, yr + 2, zr - .6, zr + 2.6, edge, .8); box(cx - wr - 2, cx + wr + 2, yr - 1.4, yr + 1.4, zr + 2.4, zr + 3.8, gold, .5)
    for s in (-1, 1): x = cx + s * (wr + 1.4); tube([V((x, yr, zr + 1.6)), V((x + s * 2.4, yr, zr + 4)), V((x + s * 2, yr, zr + 7.4))], 1.5, gold, 10)
    return f


def shoji(x, z, w, h, y, wood_, nx=4, nz=3, p=.98):
    """Paper window: warm paper in a fine wooden grid."""
    pane(x, z, w, h, y, ('#ffb24e', '#ffcb74', '#ffe0a0'), p)
    for i in range(nx + 1): q = x - w / 2 + w * i / nx; b = .75 if i in (0, nx) else .42; box(q - b, q + b, y - 1, y, z, z + h, wood_, 0)
    for i in range(nz + 1): q = z + h * i / nz; b = .85 if i in (0, nz) else .45; box(x - w / 2, x + w / 2, y - 1, y, q - b, q + b, wood_, 0)


def chochin(x, y, z, s=1., col='#ff5a34'):
    """A round paper lantern with its black rings."""
    K = plain('#241826', .5); cyl((x, y, z), (x, y, z - 2 * s), .35, .35, K, 6); ball((x, y, z - 6.6 * s), (3.5 * s, 3.3 * s, 5 * s), glow(col, 1.35), 4); ball((x, y - .6 * s, z - 6.6 * s), (2 * s, 3 * s, 3 * s), glow('#ffb45a', 1.5), 3)
    for q in (-1.8, -11.4): cyl((x, y, z + q * s - .6 * s), (x, y, z + q * s + .6 * s), 1.7 * s, 1.7 * s, K, 14)


def bathhouse(v):
    """The bath house. The water has been warm for longer than there have been cats, and there have always been cats."""
    Wd = wood('#7c4430', 'z', seed=320); Wx = wood('#8e5236', 'x', seed=321); Fl = wood('#c08a56', 'x', seed=322); Dk = plain('#46262a', .6); T = tile('#3c6f90', .6, 1.2, .35, seed=1); E = plain('#26405c', .5); G = plain('#f0b850', .28, .8); P = plaster('#efe0c4', '#7a5a4c', 1); S = plain('#8f8ba6', .8); Cu = plain('#ec9458', .35); In = plain('#2f4f9a', .85); Cr = plain('#f6ead0', .8); M = plain('#5f9a58', .9); rnd = random.Random(2)
    for i in range(16): x = -80 + i * 10.6; rock((x, 0 + rnd.uniform(-1, 1), 2), (6.2, 4, 4), S, i, .16)
    box(-76, 76, 0, 20, 0, 6, S, .8); box(-74, 74, 3, 14, 6, 46, P, .1)
    # The veranda.
    box(-77, 77, -6.6, 4, 5, 7.4, Fl, .4); [box(-76.4 + i * 7, -70 + i * 7, -7.2, -6, 5.2, 7.2, Fl, .25) for i in range(22)]
    for x in (-75, -45, -16, 16, 45, 75): box(x - 1.5, x + 1.5, -6, -3, 0, 42, Wd, .3); box(x - 1.6, x + 1.6, 1.6, 4, 6, 44, Wd, .3)
    for x0, x1 in ((-73, -47), (-43, -18), (18, 43), (47, 73)):
        for z in (11, 14.6): cyl((x0, -5, z), (x1, -5, z), .7, .7, Wx, 8)
        for i in range(1, 4): q = x0 + (x1 - x0) * i / 4; box(q - .6, q + .6, -5.6, -4.4, 7, 14.6, Wx, .1)
    box(-76, 76, 1.4, 3.4, 36, 39, Wx, .3); box(-76, 76, 1.8, 3.4, 13.6, 15.4, Wx, .3)
    for x in (-60, -30.5, 30.5, 60): shoji(x, 16, 22, 19.4, 3, Dk)
    # The door with its curtain.
    pane(0, 7, 27, 29, 2.8, ('#ff9e42', '#ffb85e', '#ffd084', '#ffe0a4'), 1.05); box(-14.6, -13, 0, 3, 7, 38, Wd, .3); box(13, 14.6, 0, 3, 7, 38, Wd, .3); cyl((-15, -.6, 34.6), (15, -.6, 34.6), .8, .8, Wx, 10)
    for i in range(4):
        x0 = -13.4 + i * 6.8; sheet(lambda s, t, x0=x0, i=i: V((x0 + s * 6.2, -1 - .7 * sin(s * pi) - .8 * t * sin(s * 5 + i), 34.4 - 13 * t + .8 * (1 - 4 * (s - .5) ** 2) * t)), 8, 6, In if i in (0, 3) else plain('#3a62b8', .85), True, .5)
    with at(.2, -2.4, 26.6): ball((0, 0, 0), (2.9, .6, 2.3), Cr, 2); [ball((dx, 0, dz), (1.2, .55, 1.45), Cr, 2) for dx, dz in ((-3.5, 2.2), (-1.3, 3.9), (1.3, 3.9), (3.5, 2.2))]
    steps(-13, 13, -6.4, 3, S, 2.2, 3.2)
    # Lower roof, upper floor, upper roof.
    swoop(0, -5.6, 43, 17, 63, 87, 60, 6, T, E, G, 44, 7)
    box(-37, 37, 12, 20, 50, 82, P, .1); box(-38, 38, 10.4, 12.4, 78, 81, Wx, .3); [box(x - 1.3, x + 1.3, 10.6, 12.4, 50, 82, Wd, .3) for x in (-37, -19, 0, 19, 37)]
    for x in (-28, -9.5, 9.5, 28): shoji(x, 61, 14, 14.6, 12, Dk, 3, 2)
    box(-40, 40, 7.6, 9, 60.4, 62, Wx, .3); [box(x - .6, x + .6, 7.6, 8.8, 54, 62, Wx, .1) for x in range(-39, 40, 6)]
    swoop(0, 5.4, 81, 21, 99, 49, 31, 5, T, E, G, 25, 6)
    # A bow-shaped gable over the entrance.
    bell = lambda q: 43.5 + 9.4 * (.5 + .5 * cos(min(1, abs(q) * 1.18) * pi)) + 2.4 * max(0, abs(q) - .72) * 3
    pantiles(lambda s, t: V(((s * 2 - 1) * 24, 9 - 19 * t, bell(s * 2 - 1) + .6 + (1 - t) * 3.4)), 13, 4, T); prism([(-24 + i * 2, bell(-1 + i / 12)) for i in range(25)] + [(24 - i * 2, bell(1 - i / 12) + 2.6) for i in range(25)], -11, -8, E, .3)
    prism([(-16, 43)] + [(-16 + i * 2, max(43.2, bell((-16 + i * 2) / 24) - .4)) for i in range(17)] + [(16, 43)], -8.4, -7, Wx, .1); tube([V((-24 + i * 2, -11, bell(-1 + i / 12) + 2.9)) for i in range(25)], .8, G, 8)
    with at(0, -9.2, 46.2, k=.8): ball((0, 0, 0), (2.9, .8, 2.3), G, 2); [ball((dx, 0, dz), (1.2, .7, 1.45), G, 2) for dx, dz in ((-3.5, 2.2), (-1.3, 3.9), (1.3, 3.9), (3.5, 2.2))]
    for x in (-19.6, 19.6): chochin(x, -9.4, 42.6, 1.25)
    for x in (-75, -45.6, 45.6, 75): chochin(x, -7.4, 42 + (abs(x) > 60) * 2.6, .82, '#ff7a3a')
    # The boiler and its pipes.
    drum(87, 4, 0, 21, 7, 7, Cu, 28); ball((87, 4, 21), (7, 4.4, 4.6), Cu, 3); [drum(87, 4, z, z + 1.8, 7.5, 7.5, G, 28) for z in (3, 16)]; box(84, 90, -2, 0, 5.4, 11.4, plain('#2a1c24', .6), .4); box(85, 89, -2.3, -1.6, 6, 9.4, glow('#ff7a2a', 1.6), .2)
    tube([V((87, 6, 22)), V((87, 7, 58)), V((83, 8, 62)), V((66, 14, 62))], 2.5, Cu, 14); [cyl((87, 6 + q * .02, 24 + q), (87, 6 + q * .02, 26 + q), 3.2, 3.2, G, 16) for q in (4, 18, 30)]
    tube([V((92, 8, 14)), V((95, 8, 14)), V((95, 8, 40))], 1.7, Cu, 12); cyl((95, 8, 40), (95, 8, 42), 3.4, 1.2, Cu, 14); lit(87, -8, 10, 500, '#ff7a30')
    # Tubs, stones, a little pine and bamboo by the walls.
    barrel(-64, -12, 0, 6.6, 8, Fl, G, plain('#7fdcf0', .1)); barrel(-52, -12, 0, 3.6, 5, Wx, G); rock((-85, -4, 4), (7, 5, 6.4), S, 31, .24); rock((-77, -9, 2.2), (4.6, 3.6, 3), S, 32, .2); rock((66, -10, 2.4), (5.6, 4, 3.4), S, 33, .2); rock((74, -9, 1.4), (3.4, 2.8, 2.2), S, 34, .2)
    for i in range(7): x = -91 + i * 2.7; z = 26 + (i * 5 % 4) * 4; cyl((x, 5 + i % 2 * 2, 0), (x + rnd.uniform(-2, 2), 6, z), .95, .8, plain(('#8ab84c', '#6fa044')[i % 2], .5), 8)
    leaves([(-90, 4, 30, 5, 5), (-80, 5, 33, 6, 6), (-85, 3, 40, 6, 5)], 420, 3.6, leaf('#2f6e3c', '#a8dc62', 5), 5, .8)
    for i in range(12): x = rnd.choice((rnd.uniform(-88, -20), rnd.uniform(20, 78))); ball((x, -8 + rnd.uniform(-2, 3), .8), (rnd.uniform(2, 4), 1.8, 1.3), M, 2)
    for i in range(13): x = rnd.uniform(-80, 80); q = rnd.random(); ball((x, rnd.uniform(-13, -9), .5), (1, .8, .5), plain('#ffb0cc', .7), 1)
    lit(0, -12, 26, 1500); lit(-46, -14, 26, 500, '#ff8040'); lit(46, -14, 26, 500, '#ff8040')


def eargate(v):
    """The gate with ears. Whoever walks through it is announced by the bell."""
    R = plain('#cf3a30', .3); R2 = plain('#a52430', .4); K = plain('#2a2338', .5); G = plain('#f4bc4c', .22, .85); S = plain('#8f8ba6', .8); S2 = plain('#75718e', .8); Pk = plain('#ff9fb4', .6); Cr = plain('#fbf3dd', .8); M = plain('#5f9a58', .9); rope = plain('#e8cf94', .8); rnd = random.Random(3)
    for s in (-1, 1):
        box(s * 31 - 7, s * 31 + 7, -5.6, 7, 0, 3, S2, .8); cyl((s * 31, .6, 2.6), (s * 31, .6, 7.6), 6.4, 5.4, S, 24, .5); cyl((s * 31, .6, 7), (s * 30, .6, 72), 4.6, 4, R, 28); cyl((s * 31, .6, 7), (s * 30.9, .6, 15), 5, 4.9, K, 28); cyl((s * 30.9, .6, 15), (s * 30.9, .6, 16.6), 5.2, 5.2, G, 28)
        cyl((s * 30.2, .6, 56), (s * 30.2, .6, 57.4), 4.7, 4.7, G, 28); rock((s * 23.4, 2, 1), (2.6, 2, 1.9), S2, 43 + s, .2)
        # stone lanterns stand by the posts
        x = s * 46; box(x - 4, x + 4, -3, 4, 0, 2.6, S2, .5); cyl((x, .6, 2), (x, .6, 13), 2.3, 1.9, S, 14); box(x - 4.4, x + 4.4, -3.4, 4.4, 12.6, 14.8, S, .4); box(x - 3, x + 3, -2.4, 3.2, 14.8, 21, glow('#ffb850', 1.35), .3); [box(x + q - .7, x + q + .7, -3, 3.4, 14.8, 21, S2, 0) for q in (-3.2, 3.2)]; frustum((x - 6.4, x + 6.4, -3, 6), 21.4, (x - 1.4, x + 1.4, .6, 2.4), 26, S, .5); ball((x, 1.6, 26.8), 1.5, S, 2)
        for i in range(5): ball((s * (27 + i * 4.4), -6 + rnd.uniform(-1, 1), .7), (2.4, 1.6, 1.2), M, 2)
    # Beams: the lower one goes through the posts, the upper one carries the ears.
    box(-42, 42, -1.4, 2.6, 55, 60.4, R, .5); [box(s * 42 - 1, s * 42 + 1, -1.8, 3, 54.6, 60.8, G, .3) for s in (-1, 1)]
    prism([(-47, 75), (-41, 71.4), (-24, 70), (24, 70), (41, 71.4), (47, 75), (47.6, 78), (30, 75.4), (-30, 75.4), (-47.6, 78)], -2.6, 4, R2, .5)
    prism([(-50, 80.4), (-43, 76.4), (-26, 75), (26, 75), (43, 76.4), (50, 80.4), (50.6, 85), (30, 80.4), (-30, 80.4), (-50.6, 85)], -4.4, 6, K, .7); tube([V((-49 + i * 4.9, -4.6, 76 + 4.2 * abs(i / 10 - 1) ** 2.4)) for i in range(21)], .75, G, 8)
    for s in (-1, 1):
        out = [(12, 79), (13.4, 88), (18.4, 97), (24, 103), (28.6, 95), (32.4, 86), (34, 79.6)]; inn = [(16.6, 80), (17.6, 87.6), (20.6, 93), (23.8, 97), (26.6, 91.6), (28.8, 85), (29.6, 80)]
        prism([(s * x, z) for x, z in out], -2, 4, R, .9); prism([(s * x, z) for x, z in inn], -2.9, 0, Pk, .5)
    # The tablet: a paw, nothing to read.
    box(-7.4, 7.4, -3.4, 0, 59, 71.4, G, .4); box(-6, 6, -4, -3, 60.4, 70, plain('#2f4f9a', .5), .3)
    with at(0, -4.4, 63.8, k=.86): ball((0, 0, 0), (2.7, .7, 2.1), Cr, 2); [ball((dx, 0, dz), (1.1, .6, 1.4), Cr, 2) for dx, dz in ((-3.3, 2), (-1.2, 3.6), (1.2, 3.6), (3.3, 2))]
    # The rope and the bell every cat has worn once.
    p = [V((-28 + i * 2, -2.6, 54 - 5.6 * (1 - ((i - 14) / 14) ** 2))) for i in range(29)]; tube(p, 1.35, rope, 10); [ball(q, 1.75, plain('#f6e6b8', .8), 2) for q in p[1::3]]
    for x in (-20, -11, 11, 20):
        z = 53 - 5.6 * (1 - (x / 28) ** 2)
        for k in range(3): prism([(x - 1.3 + (k % 2) * 1.4, z - k * 2.7), (x + 1.5 + (k % 2) * 1.4, z - k * 2.7), (x + 1.1 - (k % 2) * .2, z - 3.1 - k * 2.7), (x - 1.7 + (k % 2) * .2, z - 3.1 - k * 2.7)], -3.8, -3.2, Cr, 0)
    for q in (-1.3, 1.3): tube([V((q, -2.8, 49)), V((q * .4, -2.8, 45))], .8, plain('#d8344a', .6), 8)
    ball((0, -2.8, 38.4), (6.6, 6, 6.8), G, 3); cyl((0, -2.8, 38.2), (0, -2.8, 40), 7, 6.8, plain('#d89a34', .3, .85), 32); prism([(-.9, 31.8), (.9, 31.8), (.9, 36), (-.9, 36)], -9, -7, K, .2); ball((0, -8.2, 36.2), 1.5, K, 2); cyl((0, -2.8, 44.4), (0, -2.8, 46.4), 1.7, 1.4, G, 14); ball((-2.6, -7.4, 42), (1.4, .8, 1.2), glow('#fff2c0', .9), 2)
    lit(-46, -10, 17, 260); lit(46, -10, 17, 260)


def teahouse(v):
    """A round roof, a low table, tea that never gets cold."""
    T = tile('#7f8f4a', .62, 1.2, .7, '#c9b25c', .2, 4); Wd = wood('#8a4a34', 'z', seed=330); Fl = wood('#c89260', 'x', seed=331); E = plain('#4e3a34', .6); G = plain('#f0b850', .28, .8); S = plain('#8f8ba6', .8); R = plain('#cf4a40', .8); Cr = plain('#f6ead0', .7); M = plain('#5f9a58', .9); rnd = random.Random(5); sy = .58; cy = 17
    for i in range(20): a = i / 20 * tau; rock((cos(a) * 31, cy + sin(a) * 31 * sy, 1), (5, 3.4, 3), S, 60 + i, .16)
    with at(0, cy, 0, k=(1, sy, 1)):
        cyl((0, 0, 0), (0, 0, 4), 31, 30, S, 48, .5); cyl((0, 0, 4), (0, 0, 6.4), 28, 28, Fl, 48, .4)
        for i in range(8): a = (i + .5) / 8 * tau; x, y = cos(a) * 24.5, sin(a) * 24.5; cyl((x, y, 6), (x, y, 42), 1.6, 1.5, Wd, 12)
        for i in range(8):
            a, b = (i + .5) / 8 * tau, (i + 1.5) / 8 * tau
            if i != 5:
                for z in (10.4, 14.4): cyl((cos(a) * 24.5, sin(a) * 24.5, z), (cos(b) * 24.5, sin(b) * 24.5, z), .8, .8, Wd, 8)
        n = 40; f = lambda s, t: V((cos(s * tau) * (2 + 31.5 * t), sin(s * tau) * (2 + 31.5 * t), 40 + 20 * (1 - t) ** 1.55 + 2.4 * max(0, t - .75) * 4 * .5))
        bm = bmesh.new(); m = 8
        for j in range(m):
            k = int(14 + 30 * (j + 1) / m)
            for i in range(k):
                s0, s1 = (i + (j & 1) * .5 + .05) / k, (i + (j & 1) * .5 + .95) / k; t0, t1 = j / m, min(1, (j + 1.12) / m); up = V((0, 0, 1.5)); q = [f(s0, t0), f(s1, t0), f(s1, t1) + up, f(s0, t1) + up]; w = [bm.verts.new(p) for p in q]; bm.faces.new(w); e = [bm.verts.new(p) for p in (q[3], q[2], f(s1, t1) - up * .6, f(s0, t1) - up * .6)]; bm.faces.new(e)
        obj('thatch', bm, T); sheet(f, 60, 10, E, True, 1)
        for i in range(8): a = i / 8; tube([f(a, .04 + k / 10 * .96) + V((0, 0, 1.5)) for k in range(11)], 1.1, E, 8); p = f(a, 1); ball(p + V((0, 0, 1.6)), 1.9, G, 2)
        tube([f(i / 60, 1) for i in range(61)], 1.2, E, 8)
    cyl((0, cy, 59.4), (0, cy, 62), 4, 3, E, 20); ball((0, cy, 64.6), (3.4, 3.2, 3.6), G, 3); cyl((0, cy, 67), (0, cy, 70), 1, .2, G, 10)
    # The table is laid for two.
    cyl((0, cy - 3, 6), (0, cy - 3, 10), 2, 2, Wd, 12); cyl((0, cy - 3, 10), (0, cy - 3, 11.8), 9, 9, plain('#e8c08a', .5), 32, .4); ball((0, cy - 3, 14), (3, 2.6, 2.4), plain('#3f8a8a', .25), 3); cyl((2.4, cy - 4, 14), (4.8, cy - 4.6, 15.8), .8, .55, plain('#3f8a8a', .25), 8); ball((0, cy - 3, 16.6), .9, G, 2)
    for x in (-6, 6): cyl((x, cy - 5, 11.8), (x, cy - 5, 13.6), 1.1, 1.4, Cr, 12)
    for x, c in ((-15, R), (15, plain('#3a62b8', .85))): ball((x, cy - 4, 7.6), (5, 3.6, 1.8), c, 3)
    lit(0, cy - 8, 26, 1300); steps(-7, 7, -.4, 2, S, 2, 3)
    for x in (-17, 17): chochin(x, 0, 38.6, .95)
    for i in range(12): a = pi + rnd.random() * pi; ball((cos(a) * 34, cy + sin(a) * 20, .7), (rnd.uniform(2, 3.4), 1.7, 1.3), M, 2)
    for x, s in ((-36, 0), (35, 2)): tuft(x, 6, 9, plain('#7fb054', .7), s); tuft(x + 3, 3, 7, plain('#5f9a4c', .7), s + 1)


# --- Nine Lives Cemetery ---------------------------------------------------------------------------------------------
def candle(x, y, z, h, r=1.15):
    cyl((x, y, z), (x, y, z + h), r * 1.05, r, plain('#f2e6d0', .5), 12); cyl((x, y, z), (x, y, z + .5), r * 1.7, r * 1.3, plain('#e4d6bc', .5), 12); ball((x, y - .1, z + h + 1.5), (.95, .95, 1.8), glow('#ffb03c', 2.2), 2); ball((x, y - .5, z + h + 1.1), (.5, .7, .9), glow('#fff2b8', 3), 2)


def sleeper(M, dark=None, eye=None):
    """A cat asleep, curled up with the tail round the nose: about 26 long, lying on z = 0."""
    ball((2, 0, 5.4), (11, 7, 6.2), M, 4); ball((8, -1.6, 5), (6.4, 6, 6), M, 3); ball((-9, -3.4, 5), (5.6, 4.9, 4.6), M, 4); ball((-10.4, -7.4, 3.6), (2.5, 1.8, 1.7), M, 3)
    for x, a in ((-12.6, -.25), (-6, .25)): cyl((x, -2.4, 7.6), (x + a * 6, -2, 13), 2.2, .3, M, 4, smooth=False)
    tube([V((13, 1, 4)), V((14, -4, 3)), V((10, -7.4, 2.4)), V((3, -8.8, 2.2)), V((-3.6, -8.6, 2.2))], 2, M, 12); D = dark or plain('#2c2840', .8)
    for x in (-12.2, -7.2): tube([V((x - 1.4, -8.2, 6)), V((x, -8.7, 5.1)), V((x + 1.4, -8.2, 6))], .6, D, 6)
    ball((-9.8, -9.1, 4.4), (.8, .5, .6), D, 2)


def crypt(v):
    """The crypt of the ninth life. The stone cat has been asleep on the roof since the first night, and some say it has turned over since."""
    S = plain('#8682a2', .85); S2 = plain('#6c6888', .85); S3 = plain('#aba6c4', .8); B = tile('#8b86a6', .78, 1.12, .85, '#5c7f5e', .1, 7); Rf = tile('#565272', .7, 1.2, .8, '#4f7a56', .35, 8); Ca = plain('#c2bdd6', .8); I = painted('#4a4a62', .35, .6, .4, .5, seed=340); K = plain('#120f1e', .8); M = plain('#5a8a5c', .9); Gr = ('#1fae62', '#3fe08a', '#a8ffc8'); rnd = random.Random(8)
    for i, (w, z) in enumerate(((43, 0), (39, 3), (35, 6))): box(-w, w, -11 + i * 3.6, 24, z, z + 3.2, (S2, S, S2)[i], .7)
    box(-29, 29, 3, 20, 9, 50, S2, .2)
    for j in range(8):    # big blocks
        for i in range(-1, 7): x0 = max(-29.4, -29.4 + i * 9.8 + (j % 2) * 4.9); x1 = min(29.4, -29.4 + (i + 1) * 9.8 + (j % 2) * 4.9); x1 - x0 > 1.5 and box(x0 + .25, x1 - .25, 1.8 - rnd.random() * .5, 4, 9.2 + j * 5, 14 + j * 5, B, .4)
    for s in (-1, 1):
        box(s * 24 - 5.4, s * 24 + 5.4, -3.6, 4, 9, 13, S3, .6); cyl((s * 24, -.2, 13), (s * 24, -.2, 44), 3.8, 3.2, S3, 20)
        for k in range(7): a = pi + (k + .5) / 7 * pi; cyl((s * 24 + cos(a) * 3.7, -.2 + sin(a) * 3.7, 14), (s * 24 + cos(a) * 3.2, -.2 + sin(a) * 3.2, 43), .5, .5, S2, 6)
        box(s * 24 - 5, s * 24 + 5, -4, 4, 43.6, 47, S3, .6)
    box(-33, 33, -5, 22, 47, 51.6, S3, .6); prism([(-33, 51.4), (33, 51.4), (0, 67)], -4.4, 0, S, .5); prism([(-26, 52.4), (26, 52.4), (0, 64.4)], -5, -4, S2, .3)
    for s in (-1, 1): prism([(s * 35, 50.6), (s * 35, 54), (0, 70.8), (0, 67.2)], -5.6, -1.6, S3, .5); prism([(s * 34, 50), (s * 34, 52), (0, 69), (0, 66)], -1.6, 22, S2, .2); shingles((s * 34, -1.4, 52), (0, 23, 0), (-s * 34, 0, 17), 4, 6, Rf, 1.2, .1, .05, s + 3)
    # A moon over a paw in the gable.
    with at(0, -5.4, 55, k=.9): ball((0, 0, 0), (2.8, .8, 2.2), S3, 2); [ball((dx, 0, dz), (1.15, .7, 1.4), S3, 2) for dx, dz in ((-3.4, 2), (-1.2, 3.7), (1.2, 3.7), (3.4, 2))]
    # The door: iron bars, and behind them a light that no candle makes.
    prism([(-12, 9), (-12, 31)] + ngon(0, 31, 12, 9, 16, pi, 0)[1:-1] + [(12, 31), (12, 9)], .6, 3, S3, .5); pane(0, 9, 18, 22, .8, Gr, 1.15, 7)
    for i in range(6): x = -9 + i * 3.6; cyl((x, -.6, 9), (x, -.6, 31 + 6.6 * (1 - (x / 9.6) ** 2) ** .5), .72, .72, I, 8)
    for z in (13, 22, 31): box(-9.4, 9.4, -1.2, 0, z - .8, z + .8, I, .2)
    box(-1.4, 1.4, -2, 0, 9, 37, I, .2); ball((-2.6, -1.8, 20), 1.2, plain('#e0b050', .3, .8), 2); ball((2.6, -1.8, 20), 1.2, plain('#e0b050', .3, .8), 2); lit(0, -9, 18, 1500, '#3cff96'); lit(0, -4, 12, 260, '#3cff96')
    with at(0, 5, 67, k=1.42): sleeper(Ca, plain('#4a4468', .8))
    box(-20, 20, -4.6, 13, 63.4, 68, S, .7)
    for i, (x, y, z, h) in enumerate(((-33, -6.6, 3.2, 6), (-29.4, -8.4, 3.2, 4), (-36.6, -9.4, 3.2, 3.4), (-17.6, -2, 9.2, 5), (17, -2.4, 9.2, 4), (31, -8.4, 3.2, 5.6), (35.6, -7, 3.2, 3.6), (27, -9, 3.2, 3), (-24.6, -9.4, 3.2, 2.8))): candle(x, y, z, h)
    lit(-32, -13, 12, 260); lit(31, -13, 12, 260)
    leaves([(29, 0, 45, 4, 5), (31, -1, 36, 3.6, 5), (30, -1, 26, 3, 5), (25, -3, 50, 5, 3), (32, -1, 17, 2.4, 4), (14, -4, 52, 5, 2)], 520, 2.6, leaf('#244a3a', '#6fae6a', 3), 3, .5)
    for i in range(16): x = rnd.uniform(-44, 44); ball((x, -11 + rnd.uniform(-1.6, 1), .8), (rnd.uniform(2, 4), 1.6, 1.2), M, 2)
    for x, s in ((-44, 1), (43, 5), (-40, 7)): tuft(x, -6, 8, plain('#5f8a5c', .8), s)
    rock((41, -9, 1.6), (4, 3, 2.4), S2, 80, .25); rock((-45, 2, 2.4), (4, 3.4, 4), S2, 81, .25)


def ringglass(x, z, r, y, frame, cols=('#ffb347', '#ff7f6a', '#ffd97a', '#7fd6d0'), n=8, p=1.15):
    """A round window of coloured glass, all of it lit."""
    for i in range(n):
        a, b = i / n * tau + tau / n / 2, (i + 1) / n * tau + tau / n / 2; prism([(x + cos(a) * r * .36, z + sin(a) * r * .36)] + [(x + cos(a + (b - a) * k / 4) * r, z + sin(a + (b - a) * k / 4) * r) for k in range(5)] + [(x + cos(b) * r * .36, z + sin(b) * r * .36)], y - .5, y, glow(cols[i % len(cols)], p), 0)
        cyl((x + cos(a) * r * .3, y - .6, z + sin(a) * r * .3), (x + cos(a) * r, y - .6, z + sin(a) * r), .5, .5, frame, 6)
    cyl((x, y - .8, z), (x, y, z), r * .4, r * .4, glow('#fff0b4', 1.2), 20); tube([V((x + cos(i / 36 * tau) * (r + .8), y - .8, z + sin(i / 36 * tau) * (r + .8))) for i in range(37)], 1.35, frame, 10); tube([V((x + cos(i / 20 * tau) * r * .42, y - .8, z + sin(i / 20 * tau) * r * .42)) for i in range(21)], .55, frame, 6)


def chapel(v):
    """A small chapel that leans whichever way the wind blew last. One window is always lit."""
    P = plaster('#a9a4c0', '#4c4a62', 3); S = plain('#8783a0', .85); S2 = plain('#66627e', .85); R = tile('#51447c', .6, 1.3, .55, seed=11); E = plain('#2f2748', .6); W = wood('#7a4334', 'z', seed=350); K = plain('#3a3450', .5, .3); G = plain('#e8b04a', .28, .85); M = plain('#56845a', .9); rnd = random.Random(6)
    box(-37, 37, 4, 34, 0, 5, S2, .7); box(-34, 34, 6, 32, 3, 30, P, .1); prism([(-34, 30), (34, 30), (0, 66)], 6, 32, P, .1)
    for s in (-1, 1): shingles((s * 39, 3.4, 25.6), (0, 30, 0), (-s * 39, 0, 42), 6, 9, R, 1.4, .12, .08, 3 + s); prism([(s * 39, 24.4), (s * 39, 26.6), (0, 68.6), (0, 65.4)], 3.2, 5.6, E, .4)
    for s in (-1, 1):
        for z in range(6): box(s * 32.6 - 3 + (z % 2), s * 32.6 + 3 - (z % 2), 4.6, 9, 4.6 + z * 4.2, 8.4 + z * 4.2, S, .5)
        window(s * 24, 11, 6.4, 10, 6, K, ('#ff9a3c', '#ffbe5e'), .95, 2, 2, 3.4, S)
    box(-2, 2, 24, 28, 67, 69, E, .4)
    # The tower in front of it, with door, window, bell and a spire that has seen better weather.
    box(-17.6, 17.6, -5, 14, 0, 6, S2, .7); box(-15, 15, -3, 12, 4, 72, P, .2)
    for s in (-1, 1):
        for z in range(15): box(s * 14.2 - 2.6 + (z % 2) * .9, s * 14.2 + 2.6 - (z % 2) * .9, -3.8, 0, 5.4 + z * 4.4, 9.3 + z * 4.4, S if z % 3 else S2, .5)
    box(-17, 17, -4.8, 13, 71, 74, S, .5)
    prism([(-8.6, 5), (-8.6, 19)] + ngon(0, 19, 8.6, 8.6, 16, pi, 0)[1:-1] + [(8.6, 19), (8.6, 5)], -4.4, -2.6, S, .5); prism([(-6.4, 5), (-6.4, 18.6)] + ngon(0, 18.6, 6.4, 6.6, 16, pi, 0)[1:-1] + [(6.4, 18.6), (6.4, 5)], -4.9, -4, W, .1)
    box(-.35, .35, -5.2, -4.4, 5, 25, K, 0); [box(-6, 6, -5.4, -4.6, z, z + 1.3, K, .1) for z in (9, 17)]; [ball((q, -5.6, 14), 1, G, 2) for q in (-1.8, 1.8)]
    ringglass(0, 43.5, 9.4, -3.2, S)
    prism([(-5, 60), (-5, 66)] + ngon(0, 66, 5, 4, 12, pi, 0)[1:-1] + [(5, 66), (5, 60)], -3.6, -2.8, K, 0); cyl((0, -4, 66.4), (0, -4, 62), 1.2, 3, G, 16); ball((0, -4, 61.4), .9, G, 2); [box(q - .8, q + .8, -4.2, -2.6, 59, 68, S, .2) for q in (-5.4, 5.4)]; box(-6.6, 6.6, -5, -2.6, 57.6, 59.4, S, .3)
    m = 9
    for j in range(m):    # the spire, four-sided, row by row
        z0, z1 = 74 + j * 6, 74 + (j + 1.25) * 6; w0, w1 = 18.6 * (1 - j / m) ** .92 + .7, 18.6 * max(0, 1 - (j + 1.25) / m) ** .92 + .7; k = max(1, round(w0 / 2.6))
        bm = bmesh.new()
        for i in range(k):
            a, b = -1 + 2 * (i + .05) / k, -1 + 2 * (i + .95) / k; y0, y1 = 4 - w0 * .6, 4 - w1 * .6
            for sg in (0, 1, 2):
                f = (lambda u, w, y: (u * w, y)) if sg == 0 else (lambda u, w, y, sg=sg: ((w if sg == 2 else -w), 4 + u * w * .6))
                q = [(*f(a, w0 + 1, y0 - 1), z0), (*f(b, w0 + 1, y0 - 1), z0), (*f(b, w1, y1), z1), (*f(a, w1, y1), z1), (*f(b, w0 - .6, y0 + .8), z0 - .7), (*f(a, w0 - .6, y0 + .8), z0 - .7)]; t = [bm.verts.new(p_) for p_ in q]; bm.faces.new(t[:4]); bm.faces.new((t[1], t[0], t[5], t[4]))
        obj('spire', bm, R)
    for s in (-1, 1): tube([V((s * (18.6 * (1 - j / m) ** .92 + 1.4), 4 - (18.6 * (1 - j / m) ** .92 + 1.4) * .6, 74 + j * 6)) for j in range(m + 1)], .8, E, 6)
    cyl((0, 4, 126), (0, 4, 137), .7, .5, G, 8); ball((0, 4, 129), 1.7, G, 2)
    with at(0, 4, 136.6, k=.62): ball((0, 0, 3), (4.6, 1.2, 3), G, 3); ball((-4.6, 0, 6.4), (2.6, 1.2, 2.4), G, 2); [cyl((-4.6 + q, 0, 7.6), (-4.6 + q * 1.4, 0, 11), 1.2, .2, G, 4) for q in (-1.4, 1.4)]; tube([V((4, 0, 2)), V((8, 0, 3)), V((8.4, 0, 8))], .8, G, 8)
    warp(lambda p: V((p.x + 5 * sin(max(0, p.z) / 112 * pi * 1.75) * min(1, p.z / 30) - max(0, p.z - 100) * .16, p.y, p.z + .035 * p.x * sin(min(1, p.z / 40) * pi / 2))))
    steps(-9, 9, -4.4, 2, S, 2.4, 3.2)
    Bm = wood('#b07a4c', 'z', seed=351); box(14, 21, -7.4, 0, 54, 57.4, Bm, .4); beam((41, -9, 0), (19.4, -4.4, 57), 3.4, 3.4, Bm, .4); beam((29.6, -7, 27), (16, -4, 25), 2.2, 2.4, Bm, .3); box(37.4, 45, -12, -6, 0, 2.4, S2, .5)
    # Fence, lamp, moss, a few leaves blown against the wall.
    for s in (-1, 1):
        for i in range(4): x = s * (22 + i * 7.6); cyl((x, -3.4, 0), (x, -3.4, 11 + (i * 3 % 4)), 1.05, 1.05, K, 8); cyl((x, -3.4, 11 + (i * 3 % 4)), (x, -3.4, 15 + (i * 3 % 4)), 1.8, .2, K, 4)
        cyl((s * 19, -3.4, 7), (s * 45, -3.4, 7 + .6 * s), .9, .9, K, 8)
    tube([V((-17, -5, 27)), V((-20, -7, 29)), V((-20, -7, 27.6))], .5, K, 6); lantern(-20, -7, 28, 1.1); lit(-20, -12, 20, 420); lit(0, -14, 40, 420, '#ffb868')
    leaves([(38, 5, 12, 4, 8), (36, 4, 24, 4, 6), (33, 4, 34, 3, 4), (-36, 5, 7, 4, 5)], 420, 2.6, leaf('#2c4a44', '#72a874', 4), 4, .5)
    for i in range(18): x = rnd.uniform(-44, 44); ball((x, -6 + rnd.uniform(-1.4, 2), .8), (rnd.uniform(2, 3.6), 1.6, 1.2), M, 2)
    tuft(-42, -5, 9, plain('#5f8a5c', .8), 3); tuft(43, -5, 8, plain('#5f8a5c', .8), 4); rock((30, -8, 2), (4.4, 3, 3), S2, 90, .25)


# --- Halfpipe Heights ------------------------------------------------------------------------------------------------
def onround(r, lo, hi, x0, x1, mat, off=.35, n=22, thick=.3):
    """Paint on a round tank (radius r round the origin): everything between two curves lo(x) and hi(x)."""
    vs, fs = [], []
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; y = -(max(0, r * r - x * x) ** .5) - off; vs += [(x, y, lo(x)), (x, y, max(hi(x), lo(x) + .01))]
    return mesh(vs, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n)], mat, True, thick)


def spot(r, cx, cz, rx, rz, mat, off=.35): e = lambda x: rz * max(0, 1 - ((x - cx) / rx) ** 2) ** .5; return onround(r, lambda x: cz - e(x), lambda x: cz + e(x), cx - rx, cx + rx, mat, off)


def watertower(v):
    """The water tower. Nobody has ever admitted to painting the cat, and everybody knows who did."""
    I = painted('#8a5a44', .55, .6, .5, .3, seed=360); I2 = painted('#6a4640', .5, .6, .5, .3, seed=361); T = painted('#3f9a9c', .38, .5, .45, .1, seed=362); Rf = painted('#c0553c', .4, .5, .45, .1, seed=363); K = plain('#17131f', .6); C = plain('#a8b0c4', .3, .8); Co = plain('#8f8ca0', .85); Pk = plain('#ff5fa2', .5); Ye = plain('#ffd93c', .4); Wh = plain('#fff4e0', .5); Cy = plain('#6af0ea', .5); rnd = random.Random(7); cy = 14; zt = 66
    L = [((s * 23, cy + q * 13, 0), (s * 17, cy + q * 9, zt)) for q in (1, -1) for s in (-1, 1)]; at_ = lambda l, z: V(l[0]).lerp(V(l[1]), z / zt)
    for l in L: x, y, _ = l[0]; box(x - 4.4, x + 4.4, y - 3.6, y + 3.6, 0, 3.6, Co, .6); cyl(l[0], l[1], 1.9, 1.7, I if l[0][1] < cy else I2, 12)
    for a, b in ((2, 3), (0, 1), (0, 2), (1, 3)):
        m = I if (a, b) == (2, 3) else I2
        for z0, z1 in ((4, 34), (35, 64)): cyl(at_(L[a], z0), at_(L[b], z1), .75, .75, m, 8); cyl(at_(L[b], z0), at_(L[a], z1), .75, .75, m, 8)
        cyl(at_(L[a], 34.5), at_(L[b], 34.5), 1.2, 1.2, m, 10)
    cyl((0, cy, 0), (0, cy, zt), 2.4, 2.4, C, 14); [cyl((0, cy, z), (0, cy, z + 1.6), 3.2, 3.2, I, 14) for z in (12, 44)]; cyl((0, cy, 4), (0, cy - 9, 4), 1.6, 1.6, C, 12); tube([V((0, cy - 9 + sin(i / 14 * tau) * .1, 4 + 0)) + V((cos(i / 14 * tau) * 3.4, 0, sin(i / 14 * tau) * 3.4)) for i in range(15)], .7, plain('#e0483a', .4), 8)
    with at(0, cy, zt, k=(1, .62, 1)):
        cyl((0, 0, -1), (0, 0, 1.6), 31, 31, I2, 48, .3); cyl((0, 0, 1.4), (0, 0, 37), 25, 25, T, 64)
        for z in (3, 36.4): cyl((0, 0, z - 1), (0, 0, z + 1), 25.8, 25.8, I, 64)
        # The cat: a pink head as wide as the tank, two eyes that do not match, whiskers in spray paint.
        ear = lambda x: 25 + 9.6 * max(0, 1 - abs(abs(x) - 13.4) / 6.2) if abs(x) > 7.2 else 25.4
        onround(25, lambda x: 17 - 12.6 * max(0, 1 - (x / 21.4) ** 2) ** .5, lambda x: min(ear(x), 16 + 14 * max(0, 1 - (x / 21.4) ** 2) ** .5 + 10 * (abs(x) > 7.2 and abs(x) < 19.6)), -21.2, 21.2, Pk, .3, 80)
        spot(25, -8.6, 19.2, 5.4, 5.6, Ye, .7); spot(25, 8.8, 18.4, 4.8, 4.8, Wh, .7); spot(25, -8.2, 19, 1.5, 4.6, K, 1.1); spot(25, 9.4, 18, 2.4, 2.6, K, 1.1); spot(25, 0, 12.6, 2.4, 1.7, K, 1)
        for s in (-1, 1):
            onround(25, lambda x: 9.2 + .24 * abs(abs(x) - 3.4) ** 1.5, lambda x: 10.7 + .24 * abs(abs(x) - 3.4) ** 1.5, 0 if s > 0 else -6.4, 6.4 if s > 0 else 0, K, 1)
            for k in (0, 1): onround(25, lambda x: 12.6 - k * 3.4 + (abs(x) - 14) * (.28 - k * .3), lambda x: 14.2 - k * 3.4 + (abs(x) - 14) * (.28 - k * .3), 14 if s > 0 else -23, 23 if s > 0 else -14, Cy, .9)
            onround(25, lambda x: 26.6, lambda x: 26.6 + 5 * max(0, 1 - abs(abs(x) - 13.4) / 3.2), 10.4 if s > 0 else -16.4, 16.4 if s > 0 else -10.4, plain('#8a2f6e', .5), .8)
        for x, l in ((-15.6, 5), (-4, 4), (12, 6)): onround(25, lambda x_: 5.4 - l * .7 + abs(x_ - x) * .8, lambda x_: 8, x - .9, x + .9, Pk, .5, 4)
        cyl((0, 0, 37), (0, 0, 53), 28, 2.6, Rf, 40, smooth=False); cyl((0, 0, 36), (0, 0, 37.4), 28, 28, I2, 48); [cyl((cos(a) * 28, sin(a) * 28, 37.4), (cos(a) * 2.6, sin(a) * 2.6, 53.4), .7, .6, I2, 6) for a in [i / 12 * tau for i in range(12)]]
        for i in range(25): a = i / 24 * tau; cyl((cos(a) * 30, sin(a) * 30, 1.6), (cos(a) * 30, sin(a) * 30, 9), .55, .55, K, 6) if not (i % 2) else None
        for z in (5.4, 9): tube([V((cos(i / 48 * tau) * 30, sin(i / 48 * tau) * 30, z)) for i in range(49)], .62, K, 6)
    for i in range(9): a = pi + (i + .5) / 9 * pi; ball((cos(a) * 31, cy + sin(a) * 31 * .62 - .6, zt - 1.4), 1.4, glow(('#ffd25c', '#ff7ab8', '#7af0e0')[i % 3], 1.9), 2)
    cyl((0, cy, zt + 53), (0, cy, zt + 57), 2, 2, I2, 12); ball((0, cy, zt + 59), (2.2, 2, 2.4), glow('#ff4a3a', 2.4), 3)
    for q in (0, 4.6): cyl((21 + q, cy - 13.6, 0), (17.6 + q, cy - 13, zt + 2), .7, .7, C, 8)
    for i in range(15): t = (i + .5) / 15; cyl((21 - 3.4 * t, cy - 13.6, 1 + t * zt), (25.6 - 3.4 * t, cy - 13.6, 1 + t * zt), .6, .6, C, 6)
    # A lamp under the tank and the place where the skaters sit.
    cyl((-9, cy - 9, zt - 1), (-9, cy - 9, zt - 6), .4, .4, K, 6); cyl((-9, cy - 9, zt - 5.6), (-9, cy - 9, zt - 8), 1, 3.4, K, 16); ball((-9, cy - 9, zt - 8.6), (2.2, 2.2, 1.8), glow('#ffd078', 1.8), 2); lit(-9, cy - 12, 50, 1600)
    Ty = plain('#262330', .85)
    for x, y, z in ((-10, 3, 0), (-10.6, 3.4, 4), (2, 0, 0)): tube([V((x + cos(i / 20 * tau) * 5, y + sin(i / 20 * tau) * 3.8, z + 2.2)) for i in range(21)], 2.1, Ty, 10)
    for x, c in ((10, '#ff5fa2'), (13.4, '#ffd93c'), (12, '#6af0ea')): cyl((x, -2 - (x == 12) * 3, 0), (x, -2 - (x == 12) * 3, 4.4), 1.3, 1.3, plain(c, .4), 12); cyl((x, -2 - (x == 12) * 3, 4.4), (x, -2 - (x == 12) * 3, 5.6), .8, .6, C, 10)
    for x, y, q in ((-30, 2, 1), (31, 3, 2), (-24, -2, 3), (22, -4, 5)): tuft(x, y, 7, plain('#7f9a58', .8), q)
    rock((-31, -1, 1.6), (3.6, 2.6, 2.4), Co, 95, .25)
    a, b = V((-33, -7, 0)), V((-22, -8, 82)); Tp = plain('#fff0d4', .7)    # three broomsticks, tape, a roller
    for i, c in enumerate(('#d8a45c', '#8fb8c8', '#e0c080')): cyl(a.lerp(b, max(0, i / 3 - .03)), a.lerp(b, (i + 1) / 3) + V((0, -.6 * (i % 2), 0)), 1.05, 1.05, plain(c, .7), 8)
    for t in (1 / 3, 2 / 3): q = a.lerp(b, t); cyl(q - V((.3, .3, 2)), q + V((.3, -.3, 2)), 1.7, 1.7, Tp, 10)
    cyl(b + V((-4.4, -.6, 1.4)), b + V((5, -.6, 1.4)), 2.3, 2.3, Pk, 16); drum(-38, -4, 0, 5.4, 3.2, 3.4, C, 18); drum(-38, -4, 5.4, 5.8, 3, 3, Pk, 18); ball((-34.4, -8, .4), (3.4, 1.8, .6), Pk, 2)


def deckboard(x, z, h, y, col, mark, k=0):
    """A skateboard hanging on the wall."""
    w = 2.5; prism([(x - w, z + w), (x - w, z + h - w)] + ngon(x, z + h - w, w, w, 8, pi, 0)[1:-1] + [(x + w, z + h - w), (x + w, z + w)] + ngon(x, z + w, w, w, 8, 0, -pi)[1:-1], y - .8, y, col, .1)
    if k == 0: prism([(x - w, z + h * .36), (x + w, z + h * .54), (x + w, z + h * .74), (x - w, z + h * .56)], y - 1.1, y - .7, mark, 0)
    elif k == 1: cyl((x, y - 1.1, z + h * .5), (x, y - .7, z + h * .5), 1.7, 1.7, mark, 16)
    else: [box(x - w, x + w, y - 1.1, y - .7, z + h * q, z + h * q + 1.5, mark, 0) for q in (.3, .5, .7)]


def skateshop(v):
    """A container with a flap, boards on the wall, and somebody who never asks what happened to the old one."""
    O = painted('#e2603a', .16, .45, .45, .05, seed=370); O2 = painted('#a83c34', .2, .5, .5, .05, seed=371); K = plain('#17131f', .6); D = plain('#3a3348', .7); C = plain('#a8b0c4', .3, .8); W = wood('#c08a56', 'x', seed=372); W2 = wood('#8a5a3c', 'x', seed=373); Te = plain('#2fa6a0', .5); Ye = plain('#ffd23c', .5); Pk = plain('#ff5fa2', .5); Wh = plain('#fff4e0', .6); Pu = plain('#7a5ae0', .5); Gn = plain('#8ae05a', .5); cols = (Te, Pk, Ye, Pu, Wh, Gn); rnd = random.Random(9)
    for x in (-40, 0, 38): box(x - 4, x + 4, 1, 24, 0, 3, D, .4)
    box(-46, 46, 10.5, 25, 3, 40, O2, .3); box(-46, -37, 1, 12, 3, 40, O2, .3); box(23, 46, 1, 12, 3, 40, O2, .3); corrugated(-44, -38, 6, 38, 0, O, 4, 1.2); corrugated(24, 44, 6, 38, 0, O, 4, 1.2); box(-46, 46, -.4, 2, 3, 6.4, O2, .3); box(-46, 46, -.4, 2, 37, 40.4, O2, .3); [box(x - 1.5, x + 1.5, -.8, 2, 3, 40.4, O2, .3) for x in (-45, 45, -37, 23)]
    corrugated(-46, 46, 1, 25, 41, O, 5, 1.2, 'top')
    # The lit inside: boards, wheels, a counter with stickers.
    box(-37, 23, 10, 10.6, 6, 37, plain('#f0b070', .8), 0); box(-36, 22, 1, 10, 6, 8, W, 0); box(-37, 23, .4, 9, 36, 37.4, D, 0)
    for i in range(9): deckboard(-32 + i * 6.3, 17 - (i % 2) * .8, 17.6, 8.6, glow(('#2fa6a0', '#ff5fa2', '#ffd23c', '#7a5ae0', '#fff4e0', '#8ae05a')[i % 6], .62), glow(('#7a5ae0', '#8ae05a', '#ff5fa2', '#ffd23c', '#2fa6a0')[i % 5], .62), i % 3)
    box(-36, 22, -2, 3, 6, 15, W2, .3); box(-37.4, 23.4, -3.6, 4, 15, 17, W, .4); lit(-20, 3, 33, 900, '#ffc070', 1); lit(8, 3, 33, 900, '#ffc070', 1)
    for x, z, c, q in ((-30, 10.6, Ye, 2), (-23, 9.6, Pk, 1.7), (-16.5, 11, Te, 1.9), (9, 10, Wh, 1.8), (15.6, 11, Pu, 2)): cyl((x, -2.6, z), (x, -1.8, z), q, q, c, 16)
    with at(-4, -2.6, 9.6, k=.86): ball((0, 0, 0), (2.7, .6, 2.1), Wh, 2); [ball((dx, 0, dz), (1.1, .5, 1.4), Wh, 2) for dx, dz in ((-3.3, 2), (-1.2, 3.6), (1.2, 3.6), (3.3, 2))]
    for i, x in enumerate((-32, -28.6, -25.2)): drum(x, -1.4, 17, 19.6, 1.5, 1.5, cols[(i * 2 + 1) % 6], 14)
    ball((14, 0, 19.4), (3.6, 3.4, 3), Te, 3); box(3, 8, -2, 1.6, 17, 20, Ye, .3)
    # The flap stands open: its inside is painted, bulbs run along its edge.
    with at(-7, -.6, 40, rx=-.42):
        box(-30, 30, -.8, .8, 0, 21, O2, .3); box(-28.4, 28.4, -1.3, -.7, 1.4, 19.6, Te, .1)
        for i in range(8): prism([(-28.4 + i * 8, 1.4), (-24.4 + i * 8, 1.4), (-17.4 + i * 8, 19.6), (-21.4 + i * 8, 19.6)], -1.6, -1.2, plain('#268a8e', .5), 0) if -28.4 + i * 8 < 18 else None
        with at(0, -1.8, 10.4, ry=-.13):    # a board on wheels, as big as they could paint it
            prism([(-23, 7), (-18, 1.6), (18, 1.6), (23, 7), (25, 4.6), (19, -2.4), (-19, -2.4), (-25, 4.6)], -.7, 0, Pk, .1); prism([(-17, .6), (17, .6), (17, -.8), (-17, -.8)], -1, -.6, Ye, 0)
            for q in (-12, 12): box(q - 2.4, q + 2.4, -.6, 0, -4.4, -2, Wh, 0); cyl((q, -.9, -5.6), (q, 0, -5.6), 3.7, 3.7, Ye, 22); cyl((q, -1.2, -5.6), (q, -.6, -5.6), 1.4, 1.4, K, 14)
    bulbs([V((-37, 6.4, 61)), V((-7, 6, 61)), V((23, 6.4, 61))], 5, ('#ffd25c', '#ff7ab8', '#7af0e0', '#ffb04a'), .6, 1.3)
    cyl((45, 3, 40), (45, 3, 56), .8, .8, K, 8); bulbs([V((23, -1.6, 38)), V((-7, -1.8, 38)), V((-37, -1.6, 38))], 5, ('#7af0e0', '#ffd25c', '#ff7ab8'), 1.4, 1.2)
    # On the roof a fan and a crate, in front a rail, a kicker and a stool.
    box(28, 41, 8, 19, 41, 48, plain('#9aa4b8', .4, .4), .6); cyl((34.5, 13.5, 48), (34.5, 13.5, 48.6), 4.4, 4.4, K, 24); [box(30, 39, 7.4, 8.2, z, z + 1, K, 0) for z in (42.6, 44.6)]; crate(-39, 14, 41, 4.6, 8, W2, K, .2)
    prism([(27, 0), (47, 0), (47, 9), (43, 7.6), (37, 4)], -9, -1, W, .3); [box(27 + i * 5, 27.6 + i * 5, -9.4, -8.8, 0, 1 + i * 1.8, D, 0) for i in range(1, 4)]
    for x in (-24, -3): cyl((x, -8, 0), (x, -8, 7), .8, .6, K, 10); drum(x, -8, 7, 9.2, 4, 4, Pk if x < -10 else Ye, 20, .4); drum(x, -8, 0, .9, 3, 2.6, K, 16)
    with at(-44, -5, 0, ry=.16): deckboard(0, .6, 18, 0, Pu, Ye, 0); [cyl((q, -1.4, z), (q, -.4, z), 1, 1, Wh, 10) for q in (-1.6, 1.6) for z in (4.4, 14.6)]
    tuft(49, 0, 7, plain('#7f9a58', .8), 2); tuft(-49, 1, 6, plain('#7f9a58', .8), 4); lit(-8, -14, 20, 700)


# --- Moon Meadow -----------------------------------------------------------------------------------------------------
HAY = ('#e0b04c', '#b98634', '#f4d27a')


def hayheap(x, y, z, rx, rz, seed=0, n=130):
    """Loose hay: straws over a soft heap."""
    rnd = random.Random(seed); ball((x, y, z), (rx, rx * .55, rz), plain('#b98634', .9), 3); leaves([(x, y, z, rx, rz)], n, 3.4, leaf('#a8762c', '#f6d27a', 8), seed, .1)


def windmill(v):
    """The old mill. The sails are a picture of their own (sails): their hub sits at HUB."""
    S = brick('#9a92ac', '#5c5670', 2.4, 5); S2 = plain('#8783a0', .85); P = plaster('#f0e4cc', '#8a7468', 5); W = wood('#8a5638', 'x', seed=400); Wz = wood('#7a4a34', 'z', seed=401); R = tile('#3d6e98', .62, 1.25, .5, seed=12); E = plain('#24405e', .6); G = plain('#f0b850', .28, .8); K = plain('#17131f', .6); D = plain('#5c3a34', .7); rnd = random.Random(10); cy = 20; k = .66
    o = lambda z0, z1, r0, r1, m, b=0.: cyl((0, 0, z0), (0, 0, z1), r0, r1, m, 8, b, False)
    with at(0, cy, 0, rz=0, k=(1, k, 1)):
        with at(rz=pi / 8):
            o(0, 5, 31.5, 31, S2, .5); o(4, 38, 29.4, 27, S); o(36, 38.6, 28.4, 28.4, S2, .4)
            o(40, 104, 24.6, 17, P)
            for i in range(8): a = i / 8 * tau; cyl((cos(a) * 24.8, sin(a) * 24.8, 40), (cos(a) * 17.2, sin(a) * 17.2, 104), 1.25, 1.05, Wz, 6)
            for z, r in ((61, 22.2), (82, 19.7)): [cyl((cos(i / 8 * tau) * r, sin(i / 8 * tau) * r, z), (cos((i + 1) / 8 * tau) * r, sin((i + 1) / 8 * tau) * r, z), 1.1, 1.1, Wz, 6) for i in range(8)]
            o(38.6, 41, 37, 37, W, .3); o(37.4, 38.8, 36, 36, D)
            for i in range(8):
                a, b = i / 8 * tau, (i + 1) / 8 * tau; cyl((cos(a) * 36, sin(a) * 36, 41), (cos(a) * 36, sin(a) * 36, 50), 1.1, 1.1, W, 8); [cyl((cos(a) * 36, sin(a) * 36, z), (cos(b) * 36, sin(b) * 36, z), .8, .8, W, 8) for z in (45.4, 49.6)]
                cyl((cos(a) * 28, sin(a) * 28, 26), (cos(a) * 35, sin(a) * 35, 38), 1, 1, Wz, 8)
            o(103, 106.5, 20, 20.6, D, .4)
        f = lambda s, t: V((cos(s * tau) * 21.6 * sin(t * pi / 2) ** .8, sin(s * tau) * 23 * sin(t * pi / 2) ** .8, 106 + 23 * cos(t * pi / 2) ** .9)); scales(f, 7, 8, 30, R, 1.4); sheet(f, 40, 10, E); tube([f(i / 48, 1) for i in range(49)], 1.3, E, 8)
    # The shaft that carries the sails.
    box(-6, 6, 3.6, 12, 107.4, 119, D, .5); box(-7, 7, 2.6, 5, 118.4, 120.6, E, .4); cyl((0, 8, 113.4), (0, -1, 112), 2.6, 2.4, K, 18); cyl((0, 0.4, 112.2), (0, -1.6, 111.9), 4.4, 4.4, G, 24, .4); ball((0, cy, 130.4), (2.6, 2.4, 3), G, 3)
    yf = lambda z: cy - (24.6 - (z - 40) / 64 * 7.6) * k * cos(pi / 8)
    window(0, 66, 7, 9, yf(66) - .4, Wz, nx=2, nz=2, arch=3.4); window(0, 88, 5.6, 7, yf(88) - .4, Wz, nx=2, nz=1, arch=2.6)
    for s in (-1, 1): window(s * 12.6, 47, 5, 8, yf(47) + .2, Wz, nx=1, nz=2)
    door(0, 41, 9.6, 14.6, yf(41) + 1, wood('#3f7a8a', 'z', seed=403), Wz, 4, True)
    door(0, 4, 11, 16, .6 + .6, wood('#3f7a8a', 'z', seed=402), S2, 5); steps(-8, 8, -.6, 2, S2, 2, 3); lit(0, -10, 24, 700); lantern(-10.6, -1.6, 27, 1.05)
    # Sacks, a millstone, a cart wheel, flowers.
    for x, y, z, r in ((16, 1, 0, 4.4), (23, 2.4, 0, 4.2), (19.4, 1, 6.4, 4)): ball((x, y, z + r * .9), (r, r * .75, r), plain('#e2cfa4', .9), 3); cyl((x, y, z + r * 1.7), (x + .4, y, z + r * 2.3), .8, 1.7, plain('#d0ba8a', .9), 10)
    with at(-23, 0, 0, rx=-.3): cyl((0, 0, 8), (0, 2.8, 8), 8, 8, S2, 32, .5); cyl((0, -.3, 8), (0, 0, 8), 2, 2, K, 14); [cyl((cos(a) * 2.6, -.2, 8 + sin(a) * 2.6), (cos(a) * 7, -.2, 8 + sin(a) * 7), .4, .4, plain('#5c5872', .9), 6) for a in [i / 6 * tau for i in range(6)]]
    # One more is on its way up to the gallery, one has burst, and somebody small has walked through the flour.
    Fl = plain('#fff8ea', .9); beam((24, cy - 13, 47), (33, cy - 25, 55), 1.8, 2, Wz, .3); cyl((32, cy - 24, 54), (32, cy - 24, 32), .5, .5, plain('#e8cf94', .8), 6); ball((32, cy - 24, 24.4), (4.6, 3.6, 5.4), plain('#e2cfa4', .9), 3); cyl((32, cy - 24, 28.6), (32, cy - 24, 32.6), .9, 2.2, plain('#d0ba8a', .9), 10)
    heap(27, -4.6, 7, 3.4, 2.2, Fl, 3); [ball((20 - i * 5.4, -8 - (i % 2) * 2.4 - i * .25, .3), (1.25, 1, .5), Fl, 2) for i in range(6)]
    bed(-41, -31, 5, 6, ('#ffd23c', '#ffffff'), 1, 5); bed(28, 40, 6, 7, ('#ff8ab0', '#ffd23c', '#ffffff'), 2, 5)
    for x, y, q in ((-41, 6, 1), (40, 8, 2), (12, -4, 3), (-12, -4, 4)): tuft(x, y, 7, plain('#6cae54', .8), q)


def sails(v):
    """Four sails on their hub, turned clockwise by v * 7.5 degrees. Leaning back by ten degrees they turn in a true circle on screen."""
    W = wood('#c8965c', 'x', seed=404); W2 = wood('#9a683c', 'x', seed=405); C = plain('#f8ecd0', .8); C2 = plain('#e2594a', .8); K = plain('#3a2a30', .6); G = plain('#f0b850', .28, .8)
    with at(rx=-math.radians(10)):
        with at(ry=math.radians(v * 7.5)):
            for i in range(4):
                with at(ry=i * pi / 2):
                    beam((3, 0, 0), (59, 0, 0), 2.6, 2.8, W2, .3)
                    for q in range(9): x = 13 + q * 5.5; beam((x, -.6, 3.4), (x, -.6, -12), 1.1, 1.1, W, 0)
                    beam((12.4, -.6, -12), (58, -.6, -12), 1.1, 1.5, W, 0); beam((12.4, -.6, 3.6), (58, -.6, 3.6), 1.1, 1.3, W, 0)
                    sheet(lambda s, t: V((14 + 31 * s, -1.6 - 1.6 * sin(s * pi) * sin(t * pi), -1.6 - 10 * t)), 12, 6, C, True, .5); sheet(lambda s, t: V((45.4 + 11.6 * s, -1.6 - 1 * sin(s * pi) * sin(t * pi), -1.6 - 10 * t)), 6, 6, C2, True, .5)
                    ball((60.4, -.4, 0), 2, glow('#ffd27a', 1.9), 2)
        cyl((0, 1.6, 0), (0, -3, 0), 6, 5.4, K, 28, .5); cyl((0, -3, 0), (0, -4, 0), 3.6, 3, G, 24, .4)


def barn(v):
    """The red barn, its hay loft, and a light that somebody forgot. Or did not."""
    B = [wood(c, 'z', seed=410 + i) for i, c in enumerate(('#e04a38', '#cc3e30', '#ea5a44'))]; Wh = plain('#f4ead6', .7); R = tile('#5b5276', .68, 1.2, .6, seed=14); E = plain('#3a3252', .7); W = wood('#a87448', 'x', seed=413); Wz = wood('#7a4e34', 'z', seed=414); K = plain('#1a1220', .7); S = plain('#8783a0', .85); G = plain('#e8b04a', .28, .8); H = [plain(c, .85) for c in HAY]; rnd = random.Random(12)
    top = lambda x: 32 + (min(1, (43 - abs(x)) / 13) * 26 if abs(x) > 30 else 26 + (30 - abs(x)) / 30 * 14)
    box(-44, 44, 1, 32, 0, 3, S, .6)
    for x0, x1, z0 in ((-43, -14, 2), (14, 43, 2)): facade(x0, x1, z0, top, 8, 1.2, B, seed=int(x0) + 50)
    facade(-14, 14, 32, lambda x: min(top(x), 41), 8, 1.2, B, seed=3)
    for a, b in ((-14, -8.6), (8.6, 14)): facade(a, b, 40, top, 2, 1.2, B, seed=4)
    facade(-8.6, 8.6, 57, top, 5, 1.2, B, seed=5); box(-42, 42, 14, 30, 2, 40, plain('#4a1e20', .9), 0); box(-43, -13, 1, 14, 2, 32, plain('#4a1e20', .9), 0); box(13, 43, 1, 14, 2, 32, plain('#4a1e20', .9), 0)
    # Four roof planes, white boards along the gable.
    for s in (-1, 1):
        shingles((s * 47, -1.6, 27), (0, 34, 0), (-s * 16, 0, 32), 6, 5, R, 1.5, seed=6 + s); shingles((s * 32, -1.6, 58.4), (0, 34, 0), (-s * 32, 0, 15), 6, 6, R, 1.5, seed=8 + s); prism([(s * 46, 26.6), (s * 31, 57.4), (0, 72), (0, 69.4), (s * 28, 55.6), (s * 43, 25)], -1, 32, E, 0)
        beam((s * 47.6, -2, 25.8), (s * 31.4, -2, 59.2), 1.8, 3.2, Wh, .3); beam((s * 32.4, -2, 58.6), (0, -2, 73.8), 1.8, 3.2, Wh, .3); box(s * 42.4 - 1.5, s * 42.4 + 1.5, -.8, 1.4, 2, 32, Wh, .3)
    for i in range(6): cyl((0, -2.4 + i * 5.8, 74.4), (0, 3.6 + i * 5.8, 74.4), 2.4, 2, R, 12)
    # The door has been pushed open to both sides.
    pane(0, 3, 28, 29, 13.6, ('#ff9a38', '#ffb04c', '#e88a34'), .95); box(-14, 14, 0, 14, 0, 3.2, wood('#8a5c40', 'x', seed=415), .2); box(-15.4, 15.4, -.8, 1.6, 31, 34, Wh, .3); [box(s * 14.8 - 1.3, s * 14.8 + 1.3, -.8, 1.6, 2, 33, Wh, .3) for s in (-1, 1)]
    bale(-7.4, 7, 3, 6, 8, H); bale(6.4, 8.6, 3, 6.2, 8, H); bale(-.6, 9.6, 13.4, 5.6, 7, H); lit(0, 1, 26, 900, '#ffb060'); lantern(0, 1, 32, 1.25); hayheap(9, -1.6, 2.4, 5, 2, 3, 60)
    cyl((-37, -2.4, 34.4), (37, -2.4, 34.4), .8, .8, K, 8)
    for s in (-1, 1):
        a, b = sorted((s * 16.6, s * 38)); facade(a, b, 3, lambda x: 32, 7, -.6, B, seed=20 + s)
        for z in (4.4, 17.4, 30.6): box(a, b, -2.6, -1, z - 1.4, z + 1.4, Wh, .2)
        for x in (a + 1.2, b - 1.2): box(x - 1.3, x + 1.3, -2.6, -1, 3, 32, Wh, .2)
        for z0, z1 in ((5, 17), (18, 30)): beam((a + 2, -2.1, z0), (b - 2, -2.1, z1), 1.2, 2, Wh, 0); beam((a + 2, -2.1, z1), (b - 2, -2.1, z0), 1.2, 2, Wh, 0)
        for x in (a + 4, b - 4): box(x - .7, x + .7, -3, -1.4, 30, 35.4, K, .1)
    # The loft: hay hanging out, a beam with a hook.
    pane(0, 41, 17, 12, 3.4, ('#ffab48', '#ffc263', '#f0983e'), .95, 5); prism([(-10, 40)] + [(-10, 53)] + ngon(0, 53, 10, 7.4, 14, pi, 0)[1:-1] + [(10, 53), (10, 40), (8.4, 40), (8.4, 53)] + ngon(0, 53, 8.4, 5.8, 14, 0, pi)[1:-1] + [(-8.4, 53), (-8.4, 40)], -.9, 1.6, Wh, .2); box(-10.6, 10.6, -3, 2, 38.4, 40.6, Wh, .3); hayheap(-2.4, 0, 42.4, 6.4, 4, 5, 150); hayheap(4, -.4, 41.4, 4, 2.8, 6, 80)
    for x, l in ((-6, 5), (-3.4, 7.4), (1, 4.4), (5, 6)): hayheap(x, -2.8, 39.4 - l * .3, 1.4, l * .5, int(x) + 9, 26)
    box(-1.5, 1.5, -9, 6, 63.4, 66, Wz, .3); tube([V((0, -8, 63.6)), V((0, -8, 56))], .45, plain('#e8cf94', .8), 6); tube([V((0, -8, 56)), V((1.6, -8, 54.4)), V((0, -8, 53)), V((-1.4, -8, 54))], .7, K, 6)
    box(-6, 6, 15, 25, 70, 82, Wh, .4); pane(0, 74.6, 7.4, 6, 14.8, ('#ffb04a', '#ffc870'), 1); [box(-4.4, 4.4, 14, 15, 75.6 + q * 2.6, 76.6 + q * 2.6, Wh, .1) for q in range(2)]; roof_x(-8.4, 8.4, 12.6, 81.4, 20, 89, R, 3, 3, E, seed=11); vane(0, 20, 96, .66, G)
    # The roof is being mended: fresh shingles, and the ladder still leans there.
    shingles((-44.4, 3, 34), (0, 15, 0), (8, 0, 16), 4, 3, tile('#e0a45c', .8, 1.15, .7, seed=15), 1.7, seed=12); leaning((-62, 15, 0), (-34, 15, 57), (0, 7.4, 0), wood('#e8c088', 'x', seed=417), 13, 1.05)
    # A lean-to for the wood and the cart wheel, and what a farm leaves standing about.
    box(44, 64, 8, 26, 0, 2, S, .4); [cyl((x, 6, 0), (x, 6, 22), 1.3, 1.2, Wz, 10) for x in (47, 63)]; box(44, 64, 20, 22, 2, 26, Wz, .2); roof_x(43, 67, 3, 21, 25, 31, R, 6, 5, E, seed=9)
    for j in range(4):
        for i in range(6 - (j % 2)): cyl((48 + i * 2.9 + (j % 2) * 1.4, 7, 3.4 + j * 2.6), (48 + i * 2.9 + (j % 2) * 1.4, 18, 3.4 + j * 2.6), 1.45, 1.45, wood('#a87448', 'y', seed=416 + (i + j) % 3), 12)
    bale(-50, -3, 0, 6.4, 8, H, .2); bale(57, -4, 0, 5.6, 8, H, -.25); hayheap(-41, -3, .6, 6, 1.8, 7, 90); hayheap(48, -5, .6, 4, 1.6, 8, 60)
    for x in (24, 30): drum(x, -4.6, 0, 6.4, 2.6, 2.6, plain('#c4d0e0', .35, .15), 20); drum(x, -4.6, 6.4, 8.4, 2.6, 1.5, plain('#c4d0e0', .35, .15), 20); drum(x, -4.6, 8.4, 9.6, 1.9, 1.9, plain('#8a94a8', .35, .15), 20)
    cyl((-25, -5.4, .6), (-19, -1.6, 24), .6, .6, W, 8); [cyl((-19.2 + q, -1.8 - q * .1, 23), (-18.4 + q * 1.1, -1.8, 30), .4, .3, plain('#b4bed0', .3, .7), 6) for q in (-1.8, 0, 1.8)]
    for x, y, q in ((-55, 0, 1), (68, 2, 2), (40, -5, 3), (-33, -4, 4)): tuft(x, y, 7, plain('#6cae54', .8), q)
    lit(0, -12, 14, 900)


def silo(v):
    """A grain silo with a red cap."""
    C = painted('#c2d2e2', .22, .4, .4, .05, seed=420); C2 = painted('#8fa4bc', .3, .5, .4, .05, seed=421); Rb = painted('#c8483a', .3, .4, .4, .05, seed=424); R = painted('#c8483a', .25, .4, .4, .05, seed=422); S = plain('#8783a0', .85); K = plain('#17131f', .6); W = wood('#8a5638', 'z', seed=423); H = [plain(c, .85) for c in HAY]
    with at(0, 11, 0, k=(1, .66, 1)):
        cyl((0, 0, 0), (0, 0, 5), 17, 16.4, S, 40, .5); n = 12
        for i in range(n): z = 5 + i * 5.7; cyl((0, 0, z), (0, 0, z + 5.2), 14, 14, C if i not in (3, 8) else Rb, 44); cyl((0, 0, z + 5), (0, 0, z + 5.9), 14.7, 14.7, C2, 44)
        z = 5 + n * 5.7
        for i in range(12): a, b = i / 12, (i + 1) / 12; sheet(lambda s, t: V((cos((a + (b - a) * s) * tau) * 15.4 * sin(t * pi / 2) ** .9, sin((a + (b - a) * s) * tau) * 15.4 * sin(t * pi / 2) ** .9, z + 12.4 * cos(t * pi / 2) + sin(s * pi) * .5)), 4, 10, R)
        for i in range(12): a = i / 12 * tau; tube([V((cos(a) * 15.6 * sin(t * pi / 16) ** .9, sin(a) * 15.6 * sin(t * pi / 16) ** .9, z + .4 + 12.4 * cos(t * pi / 16))) for t in range(1, 9)], .55, plain('#8e2c2a', .6), 6)
        cyl((0, 0, z - .6), (0, 0, z + 1), 15.9, 15.9, C2, 44); cyl((0, 0, z + 11), (0, 0, z + 14.4), 3, 3, C, 18)
        for q in (2, 8): cyl((q, -15.4, 4), (q, -15.4, z + 1), .9, .9, W, 6)
        for i in range(14): cyl((2, -15.4, 6 + i * 5), (8, -15.4, 6 + i * 5), .85, .85, W, 6)
    box(-9.4, -1.6, -.4, 3, 5, 17, plain('#8fa4bc', .5), .4); box(-8, -3, -.9, 0, 6, 15.4, plain('#3f7a8a', .5), .3); ball((-3.8, -1.4, 10.6), .9, plain('#f0c050', .25, .8), 2); tube([V((-5.5, 1, 22)), V((-5.5, -2.4, 22.6)), V((-5.5, -3, 20.6))], .5, K, 6); lantern(-5.5, -3, 24, 1.25); lit(-5.5, -7, 14, 260)
    # The storks come back to it every year.
    zn = 5 + 12 * 5.7 + 14; drum(0, 11, zn, zn + 4.6, 6, 8.4, plain('#6a4a30', .9), 24); hayheap(-4, 9.6, zn + 2.6, 4.6, 1.8, 31, 60); hayheap(4, 9.6, zn + 2.6, 4.6, 1.8, 32, 60); hayheap(0, 7, zn + 2.4, 6.4, 1.8, 33, 90)
    for q, h, d in ((-3, 5.4, -1), (2.8, 7, 1)): ball((q, 11, zn + 4.6 + h * .4), (2.7, 2.2, 3.2), plain('#c8c4d8', .8), 3); ball((q, 10, zn + 4.8 + h), (2.3, 2, 2.2), plain('#fffaf0', .7), 3); cyl((q + d * 1.4, 9, zn + 4.8 + h), (q + d * 5, 7.6, zn + 5.6 + h), 1.05, .3, plain('#ff8a3a', .5), 8); ball((q + d * .7, 8.2, zn + 5.5 + h), .65, K, 2)
    hayheap(11, -1, 1.4, 6, 3.4, 11, 120); ball((-14, 0, 3.4), (3.8, 2.8, 3.8), plain('#e2cfa4', .9), 3); cyl((-14, 0, 6.6), (-13.6, 0, 9), .8, 1.6, plain('#d0ba8a', .9), 10); tuft(18, 3, 7, plain('#6cae54', .8), 1); tuft(-19, 5, 6, plain('#6cae54', .8), 2)


def farmhouse(v):
    """The farmhouse: a porch, a swing, soup on the stove."""
    P = [wood(c, 'x', seed=430 + i) for i, c in enumerate(('#ffe9b0', '#f8dea0', '#fff0c4'))]; Wh = plain('#fbf3e2', .7); R = tile('#3f7288', .64, 1.22, .55, seed=16); E = plain('#26485c', .6); W = wood('#a8744a', 'x', seed=433); Wz = wood('#e8dcc4', 'z', seed=434); B = brick('#a85a48', '#b8a8a4', 1.9, 6); S = plain('#8783a0', .85); K = plain('#1a1220', .7); D = wood('#b8483c', 'z', seed=435); rnd = random.Random(14)
    box(-41, 43, 1, 24, 0, 5, B, .4)
    # The long part, its roof looking at us, and the wing with the gable.
    box(-12, 42, 5, 22, 4, 42, P[1], 0); boards(-12, 42, 5, 5, 42, 12, P, .9, .14, False, 1); roof_x(-14, 46, 1, 41, 20, 62, R, 13, 7, E, seed=2, sag=.8)
    top = lambda x: 36 + (1 - abs(x + 25) / 16) * 21
    box(-40, -10, 2, 24, 4, 36, P[1], 0); n = 14
    for i in range(n): z0, z1 = 5 + i * 3.7, 5 + (i + 1) * 3.7; h = 16 if z1 < 36 else 16 * (1 - (z1 - 36) / 21) + .6; h > 1.4 and box(-25 - h, -25 + h, 1 + rnd.uniform(-.2, .2), 4, z0 + .14, z1 - .14, P[i % 3], .2)
    prism([(-41, 34), (-9, 34), (-25, 57)], 2.6, 24, P[1], 0); roof_y(-25, 20.4, -1.6, 27, 31.4, 59.6, R, 6, 7, E, seed=4); [box(x - 1.3, x + 1.3, 0, 3, 5, 36, Wh, .3) for x in (-40.4, -9.6, 41)]
    window(-25, 12, 14, 12, 1.2, Wh, nx=3, nz=2); fbox(-25, 9.8, 17, .6, ('#ff6a7a', '#ffd23c', '#ffffff'), 1); ringglass(-25, 43.6, 4.8, 1, Wh, ('#ffd27a', '#ffc061'), 6)
    for s in (-1, 1): box(-25 + s * 10.4 - 1.9, -25 + s * 10.4 + 1.9, .2, 1.6, 11.4, 25, plain('#3f7288', .7), .3); [box(-25 + s * 10.4 - 1.4, -25 + s * 10.4 + 1.4, -.3, .6, 12.4 + i * 2.6, 13.6 + i * 2.6, plain('#5a92a8', .7), 0) for i in range(5)]
    # The porch.
    box(-9, 46, -9, 5, 0, 5.4, W, .4); [box(-8.6 + i * 6.8, -2.2 + i * 6.8, -9.8, -8.4, .4, 5.2, W, .25) for i in range(8)]
    for x in (-7, 17, 44): box(x - 1.4, x + 1.4, -7.4, -4.8, 5, 34, Wz, .3); box(x - 2, x + 2, -8, -4.2, 31.6, 34, Wh, .3)
    roof_x(-10, 48, -8.6, 34, 5, 41, tile('#c4644c', .66, 1.2, .6, seed=17), 14, 3, plain('#6a2e2e', .7), seed=5); beam((-8, -6.4, 33), (46, -6.4, 33), 1.4, 2.4, Wh, .2)
    for z in (9.4, 13.6): cyl((17, -6.2, z), (44, -6.2, z), .9, .9, Wz, 8)
    for i in range(1, 6): cyl((17 + i * 4.5, -6.2, 5), (17 + i * 4.5, -6.2, 13.6), .8, .8, Wz, 8)
    door(5, 5.4, 9.4, 17, 5, D, Wh); steps(-1, 11, -8.8, 2, W, 2.4, 3)
    window(24, 14.4, 9, 12, 5, Wh, nx=2, nz=2); window(37.4, 14.4, 7, 12, 5, Wh, nx=2, nz=2); lantern(13, -5, 33, 1.2); lit(12, -5, 24, 1100); lit(33, -4, 26, 500); lit(-25, -8, 14, 400)
    # A dormer and the chimney.
    box(23, 33, 7.4, 18, 46, 56, P[0], .1); window(28, 48.4, 6, 6, 7.2, Wh, nx=2, nz=1); roof_y(28, 7.8, 5.2, 18, 54.4, 62, R, 3, 3, E, seed=6, barge=2); chimney(7, 17, 52, 71, 4, B, S, 2)
    for i in range(4): sheet(lambda s_, t, i=i: V((24.4 + (i + s_) * 1.9, 6.4 - 5.2 * t, 49.4 + .8 * sin(t * pi) - 5.4 * t)), 2, 5, plain(('#e85a5a', '#fff0d4', '#4a9ac0', '#fff0d4')[i], .9), True, .8)
    # Pumpkins, a can, a flower bed.
    for x, y, r in ((-6, -11.6, 3.4), (-11, -11, 2.5), (15.4, -11.8, 2.8)):
        for i in range(7): a = i / 7 * tau; ball((x + cos(a) * r * .5, y + sin(a) * r * .34, r * .8), (r * .62, r * .55, r * .8), plain('#f08a34', .5), 2)
        cyl((x, y, r * 1.5), (x + .5, y, r * 1.5 + 1.8), .7, .5, plain('#5a7a3a', .8), 8)
    bed(-41, -15, -2, 13, ('#ff8ab0', '#ffd23c', '#ffffff', '#b08aff'), 3); bed(21, 46, -11.4, 10, ('#ffd23c', '#ff8a5a', '#ffffff'), 4)
    for x, y, q in ((-46, 3, 1), (51, 2, 2)): tuft(x, y, 7, plain('#6cae54', .8), q)


# --- Glimmer Beach ---------------------------------------------------------------------------------------------------
SAND = '#e6cf9c'


def lighthouse(v):
    """The lighthouse. Every ship it ever saved had a cat on board."""
    Re = plaster('#d8483e', '#7a3040', 7); Wt = plaster('#f6efe0', '#a89aa0', 8); S = [plain(c, .85) for c in ('#77738c', '#8b86a0', '#625e78')]; K = plain('#221c2e', .5, .3); G = plain('#f0b850', .28, .8); R = tile('#3d6e98', .62, 1.25, .5, seed=18); E = plain('#24405e', .6); W = wood('#8a5638', 'z', seed=440); Wh = plain('#fbf3e2', .7); C = plain('#c8d0e0', .4, .5); Sa = plain(SAND, .95); M = plain('#4f9a7a', .8); rnd = random.Random(15); cy = 16; zt = 146; rr = lambda z: 17 - (z - 8) / (zt - 8) * 6.4
    for x, y, rx, ry, h, i in ((-26, -2, 13, 7, 3.4, 2), (6, -9, 17, 5, 2.4, 3), (34, 1, 16, 8, 3.6, 4), (-10, -8, 12, 5, 2.6, 5)): heap(x, y, rx, ry, h, Sa, i)
    for i in range(30):
        a = i / 30 * tau * 2 + .2; q = 1 if i < 15 else .74; r = (3.8 + rnd.random() * 3.4) * (1 if q == 1 else 1.15); rock((cos(a) * 31 * q + 2, cy - 3 + sin(a) * 15 * q, 2 + (1 - q) * 14), (r * 1.3, r, r * 1.15), S[i % 3], i, .3)
    drum(0, cy, 0, 10, 24, 20, S[0], 30)
    with at(0, cy, 0, k=(1, .68, 1)):
        n = 7
        for i in range(n): z0, z1 = 8 + (zt - 8) * i / n, 8 + (zt - 8) * (i + 1) / n; cyl((0, 0, z0), (0, 0, z1), rr(z0), rr(z1), Wt if i % 2 else Re, 56)
        cyl((0, 0, 7), (0, 0, 11), 18.6, 17.8, S[1], 48, .5)
        for i in range(16): a = i / 16 * tau; cyl((cos(a) * 10.6, sin(a) * 10.6, zt - 6), (cos(a) * 15, sin(a) * 15, zt + .6), .8, .8, Wh, 6)
        cyl((0, 0, zt), (0, 0, zt + 2.4), 16.4, 16.4, Wh, 48, .4)
        for i in range(20): a = i / 20 * tau; cyl((cos(a) * 15.6, sin(a) * 15.6, zt + 2), (cos(a) * 15.6, sin(a) * 15.6, zt + 9.6), .55, .55, K, 6)
        for z in (6, 9.8): tube([V((cos(i / 48 * tau) * 15.6, sin(i / 48 * tau) * 15.6, zt + z)) for i in range(49)], .62, K, 6)
        z = zt + 2.4; cyl((0, 0, z), (0, 0, z + 4), 9.4, 9.4, Re, 40); cyl((0, 0, z + 4), (0, 0, z + 17), 8.4, 8.4, glow('#ffdc84', 1.35), 40); cyl((0, 0, z + 3.6), (0, 0, z + 5), 9.8, 9.8, Wh, 40)
        with at(0, -4, 0): ball((0, 0, z + 11), (4.4, 4.9, 4.6), glow('#fffbe0', 3), 3)
        for i in range(8): a = i / 8 * tau + pi / 8; cyl((cos(a) * 8.8, sin(a) * 8.8, z + 4), (cos(a) * 8.8, sin(a) * 8.8, z + 17), .72, .72, K, 6)
        cyl((0, 0, z + 16.6), (0, 0, z + 18.8), 11.4, 11, Wh, 40, .3); f = lambda s, t: V((cos(s * tau) * 11 * sin(t * pi / 2) ** .9, sin(s * tau) * 11 * sin(t * pi / 2) ** .9, z + 18.4 + 10 * cos(t * pi / 2))); sheet(f, 40, 10, plain('#d8483e', .35)); [tube([f(i / 8, t / 8) + V((0, 0, .3)) for t in range(1, 9)], .55, plain('#96283a', .5), 6) for i in range(8)]
    # Washing on the rail, and a basket on a rope: somebody lives up there and does not like the stairs.
    for a, c, w, l in ((-2.62, '#ff7a6a', .3, 9), (-2.24, '#fff4e0', .34, 11), (-1.84, '#4fb8c0', .26, 8), (-1.16, '#ffd25c', .3, 10), (-.78, '#c09aff', .28, 8)):
        sheet(lambda s_, t, a=a, w=w, l=l: V((cos(a - w / 2 + w * s_) * (16.6 + .5 * sin(s_ * 9 + a)), cy + sin(a - w / 2 + w * s_) * (16.6 + .5 * sin(s_ * 9 + a)) * .68 - .3, zt + 10.4 - l * t)), 8, 4, plain(c, .85), True, .5); box(cos(a) * 16.4 - .5, cos(a) * 16.4 + .5, cy + sin(a) * 11.4 - 1, cy + sin(a) * 11.4, zt + 9.6, zt + 11.6, W, 0)
    beam((12, cy - 5, zt + 1), (24, cy - 7, zt + 7), 1.6, 1.8, W, .2); cyl((23.4, cy - 7, zt + 6), (23.4, cy - 7, 91), .45, .45, plain('#e8cf94', .8), 6); [tube([V((23.4, cy - 7, 91)), V((23.4 + q * 3.6, cy - 7, 85))], .45, plain('#e8cf94', .8), 6) for q in (-1, 1)]
    drum(23.4, cy - 7, 79, 85, 3, 4.2, wood('#d8a45c', 'x', seed=446), 20); drum(23.4, cy - 7, 84.4, 86, 4.6, 4.6, wood('#b8803c', 'x', seed=447), 20); [drum(23.4 + q, cy - 8, 85, 90 - abs(q), 1.2, .9, plain('#fffaf0', .3), 12) for q in (-1.6, 1.4)]
    z = zt + 30.6; ball((0, cy, z), 2.4, G, 3); cyl((0, cy, z), (0, cy, z + 9), .6, .35, G, 8); ball((0, cy, z + 9), 1.2, glow('#ff4a3a', 2.2), 2)
    for z, x in ((42, 3.4), (76, -3), (110, 2.4)): window(x, z, 4.6, 7, cy - rr(z) * .68 - .1, plain('#4a3a44', .6), nx=1, nz=2, arch=2.4)
    y = cy - 17 * .68; door(-3, 11, 9, 12.6, y + .4, wood('#3f7a8a', 'z', seed=441), Wh, 4.4)
    for i in range(4): box(-9 + i * .4, 3 - i * .4, y - 3 - (3 - i) * 3, y, 2.4 + i * 1.6, 5 + i * 2, S[1], .5)
    lit(-3, y - 9, 26, 500)
    # The keeper's hut.
    box(17, 45, 5, 19, 0, 8, S[2], .6); box(19, 43, 7, 17, 7, 30, Wh, .1); boards(19, 43, 7, 7, 30, 8, [wood('#fff4dc', 'x', seed=442), wood('#f0e4c8', 'x', seed=443)], .9, .12, False, 3); roof_x(16.6, 46, 3.6, 30, 13, 41, R, 8, 4, E, seed=3); window(36.4, 13.4, 7, 9, 6.4, W, nx=2, nz=2); door(25, 8, 7, 13, 6.6, wood('#d8543e', 'z', seed=444), W, 0, True); chimney(40, 12, 34, 46, 2.4, brick('#a85a48', '#b8a8a4', 1.6, 7), S[1], 0); lit(33, -2, 20, 700)
    for i in range(3): box(20 + i * .8, 31 - i * .8, -2 + i * 2.6, 6, 3 + i * 1.4, 5 + i * 1.8, W, .3)
    for x, y, q in ((-31, -4, 1), (45, -1, 2), (14, -7, 3), (47, 6, 5)): tuft(x, y, 8, plain('#9ab868', .8), q)
    for x, y in ((-20, -6), (8, -9), (-28, 1)): ball((x, y, 3), (3, 2, 1.4), M, 2)
    cyl((-34, 4, 0), (-33, 4, 13), 1.6, 1.4, W, 12); cyl((-33.2, 4, 10), (-33.2, 4, 12), 2.2, 2.2, plain('#e8cf94', .8), 12); ball((17, -8, 3), (1.8, 1.4, 1.2), plain('#ff8a6a', .6), 2)


def wreck(v):
    """The Third Life, run aground. The stern still has its lamp lit, and nobody has bought oil for it in forty years."""
    Pl = [wood(c, 'x', seed=450 + i) for i, c in enumerate(('#9a6a4c', '#86583f', '#a87a58'))]; T = [wood(c, 'x', seed=455 + i) for i, c in enumerate(('#3f8a8c', '#357478'))]; Rb = wood('#5c3e34', 'z', seed=457); Dk = [wood(c, 'x', seed=458 + i) for i, c in enumerate(('#b48a62', '#a07650'))]; K = plain('#1a121c', .85); G = plain('#e8b04a', .3, .85); Ir = painted('#4c5266', .5, .6, .45, .5, seed=460); Cr = plain('#efe2c6', .85); Sa = plain(SAND, .95); Sd = plain('#cdb17e', .95); rnd = random.Random(21); cy = 24
    B = lambda s: 19 * (min(1, s / .4) ** .62 if s < .4 else 1 - .22 * max(0, (s - .55) / .45) ** 1.5); H = lambda s: 27 + 15 * max(0, .42 - s) ** 1.2 * 2.2 + 22 * max(0, s - .56) ** 1.5
    X = lambda s, t: -80 + 156 * s + (1 - s) ** 3 * (t - 1) * 16
    hull = lambda s, t, q=-1: V((X(s, t), cy + q * B(s) * (1 - (1 - min(1, t)) ** 2.4) ** .5, -7 + (H(s) + 7) * t))
    def part(s0, s1, broken, seed):
        r = random.Random(seed); n = 8; m = max(3, round((s1 - s0) * 9))
        for q in (1, -1):
            for j in range(n):
                for i in range(m):
                    a, b = s0 + (s1 - s0) * (i + (j % 2) * .5 - .25) / m, s0 + (s1 - s0) * (i + (j % 2) * .5 + .75) / m; a, b = max(a, s0 + .001), min(b, s1); near = abs((b if broken > 0 else a) - (s1 if broken > 0 else s0)) / (s1 - s0)
                    if b - a < .012 or r.random() < (.62 if near < .12 else .28 if near < .3 else .05) * (1 if j > 0 else .3): continue
                    if near < .2: b, a = (b - r.uniform(0, .035), a) if broken > 0 else (b, a + r.uniform(0, .035))
                    if b - a < .01: continue
                    k = r.uniform(-.25, .25); sheet(lambda s, t, a=a, b=b, j=j, q=q, k=k: hull(a + (b - a) * s, (j + .05 + .9 * t) / n, q) + V((0, q * (.6 + k), 0)), 5, 2, (T if j == n - 2 else Pl)[r.randrange(2 if j == n - 2 else 3)], False, 1)
            if q < 0 or 1: tube([hull(s0 + (s1 - s0) * i / 12, 1.02, q) + V((0, q * .4, .4)) for i in range(13)], 1.5, Rb, 8)
        s = s0 + .02
        while s < s1: [tube([hull(s, t / 9, q) - V((0, q * 1.2, 0)) for t in range(10)], 1.15, Rb, 8) for q in (1, -1)]; s += .042
        k = 9    # the deck
        for j in range(k):
            for i in range(m):
                a, b = s0 + (s1 - s0) * i / m, s0 + (s1 - s0) * (i + 1) / m; near = abs(((a + b) / 2) - (s1 if broken > 0 else s0)) / (s1 - s0)
                if r.random() < (.75 if near < .16 else .22 if near < .4 else .02): continue
                f = lambda s, t, a=a, b=b, j=j: V((X(a + (b - a) * s, .8), cy - B(a + (b - a) * s) * .9 + 1.8 * B(a + (b - a) * s) * (j + .06 + .88 * t) / k, H(a + (b - a) * s) - 5)); sheet(f, 3, 1, Dk[r.randrange(2)], False, .8)
    # The bow, nose up, with its carved cat.
    old = set(bpy.data.objects); part(.02, .43, 1, 5)
    p = hull(.03, 1); beam(p + V((4, 0, -2)), p + V((-13, 0, 7)), 2.6, 2.6, Rb, .4); c = p + V((-7, -1, -1.4)); ball(c, (4.6, 4, 4.4), G, 3); [cyl(c + V((dx, -.6, 2.4)), c + V((dx * 1.5, -.6, 8)), 2, .25, G, 4, smooth=False) for dx in (-2.4, 2.4)]; [ball(c + V((dx, -3.4, .6)), (.9, .5, 1), K, 2) for dx in (-2.2, 1.2)]; ball(c + V((-.6, -3.9, -1)), (.8, .5, .6), K, 2); tube([c + V((1, 1, -3)), c + V((6, .6, -8)), c + V((14, 0, -13))], 2.6, G, 10)
    warp(lambda p: V((-10, cy, 0)) + Matrix.Rotation(.13, 3, 'Y') @ Matrix.Rotation(.12, 3, 'X') @ (p - V((-10, cy, 0))), old)
    # The stern with the cabin.
    old = set(bpy.data.objects); part(.57, .995, -1, 9); x0, x1 = 36, 75; zd = H(.8) - 5
    W3 = [wood(c, 'x', seed=462 + i) for i, c in enumerate(('#a8704c', '#96603f'))]; box(x0 + 1, x1 - 1, cy - 14, cy + 14, zd, zd + 21, K, 0); boards(x0, x1, cy - 14.4, zd + 3, zd + 21, 5, W3, 1.2, .14, False, 4)
    for x in (x0 + .6, (x0 + x1) / 2, x1 - .6): box(x - 1.4, x + 1.4, cy - 16.4, cy - 14, zd, zd + 22, Rb, .3)
    for x in (45.8, 65.2): window(x, zd + 7.4, 9, 7, cy - 15.6, plain('#e8b04a', .4, .5), nx=2, nz=2, arch=3)
    n = 8; [box(x0 - 2, x1 + 2.4, cy - 17 + i * 4.25, cy - 13 + i * 4.25, zd + 21, zd + 23, Dk[i % 2], .3) for i in range(n)]; beam((x0 - 2, cy - 17.4, zd + 21.6), (x1 + 2.4, cy - 17.4, zd + 21.6), 1.4, 3, T[0], .3)
    for x in [x0 + i * 5.6 for i in range(8)]:
        if x not in (x0 + 5.6 * 3,): cyl((x, cy - 16, zd + 23), (x, cy - 16, zd + 29), 1, .8, Rb, 8)
    beam((x0 + 17, cy - 16, zd + 29.6), (x1 + 1, cy - 16, zd + 29.6), 2, 1.8, W3[0], .3); beam((x0 - 1, cy - 16, zd + 29.6), (x0 + 12, cy - 16, zd + 28.8), 2, 1.8, W3[0], .3)
    box(50, 62, cy - 4, cy + 5, zd + 23, zd + 25.4, Rb, .4); box(51.6, 60.4, cy - 2.6, cy + 3.6, zd + 25, zd + 26, glow('#ffc66a', 1.05), 0); [box(51.6, 60.4, cy + q - .5, cy + q + .5, zd + 25.4, zd + 26.6, Rb, 0) for q in (.5,)]; box(55.5, 56.5, cy - 2.6, cy + 3.6, zd + 25.4, zd + 26.6, Rb, 0)
    cyl((43, cy + 8, zd + 22), (43, cy + 8, zd + 34), 2.3, 2.3, Ir, 14); cyl((43, cy + 8, zd + 33), (41, cy + 7, zd + 41), 2.3, 2.3, Ir, 14); cyl((41, cy + 7, zd + 40.6), (40.8, cy + 7, zd + 43.4), 4, 1.4, Ir, 14)
    cyl((x1 - 1, cy - 11, zd + 23), (x1 + 1.4, cy - 12, zd + 42), 1.1, .9, Ir, 10); tube([V((x1 + 1.4, cy - 12, zd + 42)), V((x1 - 1.4, cy - 13, zd + 44)), V((x1 - 4, cy - 13.4, zd + 43))], .7, Ir, 8); lantern(x1 - 4, cy - 13.4, zd + 43.4, 1.7, '#ffbe58', '#4a3a30', 1.7); lit(x1 - 6, cy - 22, zd + 34, 1300)
    warp(lambda p: V((20, cy, 0)) + Matrix.Rotation(-.055, 3, 'Y') @ Matrix.Rotation(.1, 3, 'X') @ (p - V((20, cy, -3))), old)
    # The mast has come down across the gap and taken its sail with it.
    cyl((-30, cy, 16), (-31, cy, 46), 3.2, 2.9, Rb, 16); [cyl((-31 + a, cy + b, 45), (-31 + a * 1.6, cy + b, 45 + l), 1.1, .15, Pl[2], 5) for a, b, l in ((-1.6, -1, 5), (.4, -1.6, 7), (1.8, 0, 4), (-.4, 1.4, 6))]; [cyl((-30.7, cy, z), (-30.7, cy, z + 1.8), 3.7, 3.7, Ir, 16) for z in (24, 38)]
    a, b = V((-24, cy + 4, 43)), V((34, cy - 27, 1)); cyl(a, b, 2.4, 3, Rb, 14); d = (b - a).normalized(); m = a.lerp(b, .3); beam(m + V((-8, -9, 9)), m + V((11, 10, -9)), 1.9, 1.9, Pl[0], .3)
    sheet(lambda s, t: a.lerp(b, .2 + .56 * s) + V((-2 * t, -2.4 - 11 * t - 2.4 * sin(s * pi * 3) * t, 1.6 - (15 - 5 * s + 4.6 * abs(sin(s * 9.4)) + 2 * sin(s * 23)) * t - 1.6 * sin(t * pi))), 44, 12, Cr, True, .4)
    q0 = a.lerp(b, .42) + V((-1, -7.6, -5.4)); box(q0.x - 3, q0.x + 3, q0.y - 1.6, q0.y - .9, q0.z - 3, q0.z + 3, plain('#d8644a', .85), .1)
    # Bare ribs in the gap, sand drifted in and up against the planks.
    for s in (.455, .49, .525, .56):
        for q in (1, -1): l = .95 if q > 0 else (.8, .62, .7, .9)[int((s - .45) / .035)]; tube([hull(s, t / 10 * l, q) for t in range(11)], 1.5, Rb, 8)
    for x, y, rx, ry, h, m_, i in ((-6, 22, 34, 16, 6.4, Sa, 1), (-58, 3, 34, 9, 7.6, Sa, 2), (-14, 1, 26, 8, 5, Sa, 3), (50, 4, 40, 10, 8.4, Sa, 4), (84, 18, 15, 11, 6, Sa, 5), (-82, 14, 12, 9, 7, Sa, 6)): heap(x, y, rx, ry, h, m_, i)
    # Flotsam: anchor, chest, barrel, weed, a starfish.
    with at(-42, -6, 0, ry=.4, rx=-.25): cyl((0, 0, 1), (0, 0, 17), 1.4, 1.2, Ir, 10); cyl((-4.6, 0, 14), (4.6, 0, 14), 1, 1, Ir, 8); tube([V((cos(i / 12 * pi) * -8, 0, 8.6 - sin(i / 12 * pi) * 7)) for i in range(13)], 1.4, Ir, 10); [cyl((s * 8, 0, 8.6), (s * 8, 0, 12.6), 2.4, .2, Ir, 4) for s in (-1, 1)]; tube([V((cos(i / 12 * tau) * 2, 0, 19 + sin(i / 12 * tau) * 2)) for i in range(13)], .7, Ir, 8)
    with at(6, -8, 0, rz=.2, ry=.14): box(-6.4, 6.4, -4, 4, 0, 6.4, wood('#a0603c', 'x', seed=465), .5); cyl((-6.4, 0, 6.2), (6.4, 0, 6.2), 4, 4, wood('#8c5234', 'x', seed=466), 20); [box(x - .9, x + .9, -4.4, 4.4, 0, 9, G, .3) for x in (-4.4, 4.4)]; box(-1.4, 1.4, -4.8, -3.8, 4.4, 7.4, G, .3)
    with at(24, -9, 1.4, rz=.5, ry=1.2): cyl((0, 0, -6), (0, 0, 0), 4, 4.8, Pl[2], 20); cyl((0, 0, 0), (0, 0, 6), 4.8, 4, Pl[2], 20); [cyl((0, 0, z - .7), (0, 0, z + .7), 4.8, 4.8, Ir, 20) for z in (-4, 4)]
    for i in range(5): a_ = i / 5 * tau + .3; ball((-20 + cos(a_) * 2.2, -9 + sin(a_) * 1.8, .8), (1.9, 1.4, .8), plain('#ff7a5a', .6), 2)
    M = plain('#4f9a7a', .7)
    for i in range(14): s = rnd.choice((rnd.uniform(.08, .4), rnd.uniform(.6, .95))); p = hull(s, rnd.uniform(.28, .5)) + V((0, -1.6, 0)); ball(p, (rnd.uniform(1.6, 3.2), 1, rnd.uniform(1.2, 2.2)), M, 2)
    for x, y, q in ((-90, 5, 1), (92, 8, 2), (-66, -3, 3)): tuft(x, y, 8, plain('#9ab868', .8), q)


def thatch(p, u, v, n, rows, mats, w=2.2, seed=0, over=.5, wild=.25, pinch=0., lift=0.):
    """Palm leaves or straw on a slope: long pointed strips in rows, the lowest hang over the eave."""
    rnd = random.Random(seed); p, u, v = V(p), V(u), V(v); nn = u.cross(v).normalized(); nn = nn if nn.z > 0 else -nn; eu = u.normalized(); bms = [bmesh.new() for _ in mats]
    for j in range(rows):
        for i in range(n):
            a = (i + rnd.uniform(.1, .9)) / n; b0 = (j - over * rnd.uniform(.6, 1.2)) / rows; b1 = (j + 1.5) / rows; dx = rnd.uniform(-wild, wild) * w * 2; h = (rows - j) * .05 + rnd.uniform(.5, 1.5); bm = bms[rnd.randrange(len(mats))]; ww = w * rnd.uniform(.75, 1.2) / 2
            tip, low, top = p + u * a + v * b0 + eu * dx + nn * (h - .3), p + u * a + v * (b0 * .7 + b1 * .3) + eu * dx * .6 + nn * (h + .7), p + u * a + v * min(1.02, b1) + nn * (h * .4 + .2)
            if b0 < 0: tip.z -= 1.2
            tip, low = tip + nn * lift, low + nn * lift
            if pinch: m_ = (p + u / 2).x; tip, low, top = (V((m_ + (q.x - m_) * (1 - pinch * max(0, b)), q.y, q.z)) for q, b in ((tip, b0), (low, b0 * .7 + b1 * .3), (top, b1)))
            f = [bm.verts.new(q) for q in (tip, low + eu * ww, top + eu * ww, top - eu * ww, low - eu * ww)]; bm.faces.new(f)
    for bm, m in zip(bms, mats): obj('thatch', bm, m)


def drift(p, q, r0, r1, mat, seed=0, n=6, wob=1.):
    """A crooked trunk or stilt from p to q."""
    rnd = random.Random(seed); p, q = V(p), V(q); a = p
    for i in range(n): t = (i + 1) / n; b = p.lerp(q, t) + (V((rnd.uniform(-1, 1), rnd.uniform(-.6, .6), 0)) * wob if i < n - 1 else V((0, 0, 0))); cyl(a, b, r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * t, mat, 12); ball(b, r0 + (r1 - r0) * t, mat, 2); a = b


def bottle(x, y, z, col, h=4.4, r=1.1, p=.55): drum(x, y, z, z + h * .6, r, r, glow(col, p) if p else plain(col, .15), 12); drum(x, y, z + h * .6, z + h, r * .55, r * .4, glow(col, p) if p else plain(col, .15), 8)


def beachbar(v):
    """The bar at the end of the beach: half a boat, some driftwood, and a roof that gets new leaves whenever the wind has had the old ones."""
    Dx = wood('#c09a72', 'x', seed=475); Tr = wood('#8a6248', 'z', seed=476); Sa = plain(SAND, .95); K = plain('#1a1220', .7); rnd = random.Random(23); Te = [wood(c, 'x', seed=470 + i) for i, c in enumerate(('#2f9a9c', '#278688', '#3aaaa8'))]; Co = wood('#f0644c', 'x', seed=473); Cr = wood('#fbeed2', 'x', seed=474)
    heap(2, 8, 48, 17, 3.4, Sa, 1); box(-34, 37, 0, 22, 0, 3, Dx, .4)
    for x, y, l in ((-33, 20, 50), (35, 20, 50), (-34, 1, 46), (36, 1, 46)): drift((x, y, 2), (x * .97, y, l), 2.1, 1.7, Tr, int(x + y), 5, .8)
    box(-32, 34, 17, 18.4, 3, 40, wood('#6a4638', 'x', seed=477), .2); pane(1, 22, 62, 14, 16.8, ('#ff9a4a', '#ffae5a', '#ffc27a'), .5)
    for z in (8.6, 20): box(-31, 33, 11.6, 17, z - 1.4, z, Dx, .3)
    cols = ('#ff7a5a', '#6af0c0', '#ffd25c', '#7ab8ff', '#ff9ad0', '#b8f070')
    for i in range(13): bottle(-28 + i * 4.8, 13, 8.6, cols[(i * 5 + 1) % 6], 7.4 + (i * 3 % 3) * 1.1, 1.6, .85); bottle(-26 + i * 4.7, 13, 20, cols[(i * 2) % 6], 6 + (i * 2 % 3), 1.5, .85)
    # The counter: a boat sawn in two, still in her old colours, her nose in the air.
    nose = lambda s: max(0, .3 - s) / .3; n = 6
    hull = lambda s, t: V((-47 + 86 * s - 5 * nose(s) ** 2 * t, 5 - 11 * (1 - nose(s) ** 2.2) ** .5 * (.62 + .38 * t ** .7), 1.4 + (14 + 11 * nose(s) ** 1.7) * t))
    for j in range(n): sheet(lambda s, t, j=j: hull(s, (j + 1.06 * t) / n) + V((0, -.8 * (1 - t), .2)), 40, 2, Cr if j == n - 1 else Co if j == n - 2 else Te[j % 3], True, .8)
    sheet(lambda s, t: V((hull(s, 1).x, hull(s, 1).y + (5.4 - hull(s, 1).y) * t, hull(s, 1).z - .6)), 40, 1, K); tube([hull(i / 30, 1) + V((0, 0, .5)) for i in range(31)], 1.25, Dx, 10); tube([hull(0, t / 8) + V((-.8, 0, 0)) for t in range(9)], 1.5, Dx, 10)
    box(-31, 40, -6.4, 5, 15.4, 17.4, Dx, .6)
    with at(-8, -7.2, 7.4): ball((0, 0, 0), (2.8, .7, 2.2), plain('#fff0d4', .7), 2); [ball((dx, 0, dz), (1.15, .6, 1.4), plain('#fff0d4', .7), 2) for dx, dz in ((-3.4, 2.1), (-1.25, 3.7), (1.25, 3.7), (3.4, 2.1))]
    for x, c in ((-22, '#8a5a3c'), (8, '#8a5a3c'), (13.6, '#8a5a3c')): ball((x, -1, 19.4), (2.5, 2, 2.3), plain(c, .8), 3); drum(x, -1, 20.8, 21.3, 1.7, 1.7, plain('#fff6e4', .5), 14); cyl((x + .6, -1, 21), (x + 2.2, -1.2, 25.4), .45, .45, plain('#ff5f7a', .5), 6)
    drum(-12, -1, 17.4, 21.8, 1.4, 1.9, plain('#ffd25c', .2), 14); ball((-11, -1.4, 22.4), 1.3, plain('#ff8a3c', .4), 2); drum(26, -.6, 17.4, 19, 3.6, 4.4, plain('#3f8a8a', .4), 18); [ball((26 + dx, -.8 + dy, 20.4), 1.6, plain(c, .4), 2) for dx, dy, c in ((-1.8, 0, '#ff8a3c'), (1.4, -.6, '#ffd23c'), (.2, 1.2, '#8ad05a'))]
    # The roof: straw the sun has bleached for years; one corner is new.
    old = [leaf('#a47a40', '#e8c47c', 9), leaf('#8a6434', '#d0a45c', 10), leaf('#b88c4c', '#f0d494', 11)]; new = [leaf('#3f8a48', '#a4d868', 12), leaf('#4f9a44', '#c0e27a', 13)]
    q = lambda s, t: V((1 + (s * 2 - 1) * (45 - 13 * t), -7 + 20 * t, 45.6 + 14 * t)); sheet(q, 2, 2, K); sheet(lambda s, t: V((1 + (s * 2 - 1) * 32, 13 + 6 * t, 59 - 18 * t)), 1, 1, K)
    thatch((-45, -8, 45), (92, 0, 0), (0, 21, 15), 56, 4, old, 3.4, 1, .75, .2, .29, 1.1); thatch((14, -7, 47), (22, 0, 0), (0, 14, 10), 13, 3, new, 3.6, 5, .6, .3, 0, 1.1)
    cyl((-32, 13.4, 60.4), (34, 13.4, 60.4), 2.4, 2.4, wood('#8a5c3c', 'x', seed=478), 12); [cyl((x, 13.4, 60.4), (x + 1.8, 13.4, 60.4), 3.1, 3.1, plain('#e8cf94', .8), 12) for x in (-29, -10, 10, 29)]
    bulbs([V((-43, -9.6, 44)), V((-14, -10.4, 44)), V((16, -10.4, 44)), V((45, -9.6, 44))], 4, ('#ffd25c', '#ff7a8a', '#6af0e0', '#ffb04a'), 3, 1.45); lit(-14, 4, 34, 1000, '#ffc070', 1); lit(16, 4, 34, 1000, '#ffc070', 1); lit(0, -16, 24, 500, '#ffc070', 1)
    for x, c in ((-18, '#ff7a6a'), (3, '#fff0d4'), (24, '#ffc23c')): [cyl((x + a * 2.6, -14 + b, 0), (x + a * 1.4, -14 + b * .5, 9), .8, .7, Tr, 8) for a, b in ((-1, -1), (1, -1), (0, 1.4))]; drum(x, -14, 9, 11, 4.2, 4.2, plain(c, .6), 22, .4)
    # A board against the post, a blank menu, flowers.
    with at(48, -3, 0, ry=.1, rx=-.12): prism(ngon(0, 17, 4.6, 16.4, 30), -.8, .6, plain('#fff0d4', .4), .3); prism([(-1, 2), (1, 2), (1, 32), (-1, 32)], -1.1, -.7, plain('#ff6a7a', .5), 0); prism([(-4.4, 14), (4.4, 14), (4.4, 18), (-4.4, 18)], -1.2, -.7, plain('#3fb0a8', .5), 0)
    with at(-40, -10, 0, rz=.2, rx=-.2): box(-5, 5, -.6, .6, 2, 15, Dx, .3); box(-4, 4, -1, -.4, 3.4, 13.6, plain('#2a3a44', .8), .1); [tube([V((-2.6, -1.2, 11 - i * 2.6)), V((1.4 + i % 2, -1.2, 11 - i * 2.6))], .5, plain('#e8f0e0', .8), 6) for i in range(3)]
    for x, y, q in ((-46, 5, 1), (48, 8, 2), (-30, -4, 3)): tuft(x, y, 8, plain('#9ab868', .8), q)
    for x, y, c in ((-28, -3, '#ff6a8a'), (36, -10, '#ff6a8a'), (39, -9.4, '#ffd23c')): ball((x, y, 2.6), 1.5, plain(c, .5), 2)


# --- Mirewood Marsh --------------------------------------------------------------------------------------------------
def net(p, q, h, mat, floats, sag=3., n=7, m=3):
    """A net hung up to dry between p and q, with floats along its rim."""
    p, q = V(p), V(q); f = lambda s, t: p.lerp(q, s) + V((0, -.4 * t, -h * t - sag * 4 * s * (1 - s) * (.4 + .6 * t)))
    for i in range(n):
        for d in (1, -1):
            pts = [f((i + (k if d > 0 else m - k) / m) / n, k / m) for k in range(m + 1)]; tube(pts, .42, mat, 5)
    tube([f(i / 14, 0) for i in range(15)], .6, mat, 6); tube([f(i / 14, 1) for i in range(15)], .6, mat, 6); [ball(f((i + .5) / 4, 1), 1.5, plain(floats[i % len(floats)], .5), 2) for i in range(4)]


def ladder(x, y0, z0, y1, z1, w, mat, n=6):
    for q in (-w / 2, w / 2): cyl((x + q, y0, z0), (x + q, y1, z1), .85, .85, mat, 8)
    for i in range(n): t = (i + .6) / n; cyl((x - w / 2 - .5, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t), (x + w / 2 + .5, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t), .75, .75, mat, 8)


def leaning(p, q, side, mat, n=9, r=.95):
    """A ladder from p to q; side is where its second rail stands."""
    p, q, side = V(p), V(q), V(side); [cyl(p + d, q + d, r, r * .9, mat, 8) for d in (V((0, 0, 0)), side)]
    for i in range(n): t = (i + .6) / n; cyl(p.lerp(q, t) - side * .06, p.lerp(q, t) + side * 1.06, r * .85, r * .85, mat, 8)


def stilthut(v):
    """Three houses that the marsh has not swallowed yet."""
    Tr = wood('#6a4c3e', 'z', seed=480); Pk = [wood(c, 'z', seed=481 + i) for i, c in enumerate((('#8f6a4e', '#7c5a44', '#a07a5a'), ('#6f8a84', '#5f7873', '#7f9a92'), ('#a8684a', '#8f563e', '#b87a58'))[v])]; Fl = wood('#a47c58', 'x', seed=484); K = plain('#1a1220', .7); M = plain('#4f8a5a', .9); Rp = plain('#d8c08a', .8); Fr = plain('#4a342e', .7); rnd = random.Random(30 + v); green = plain('#5fa066', .8); zf = 22
    def stilts(P, z=zf):
        for i, (x, y) in enumerate(P): drift((x * 1.12, y, -.5), (x, y, z), 1.9, 1.6, Tr, i + v * 7, 4, .7); ball((x * 1.12, y - .5, .6), (3.2, 2, 1.2), M, 2)
        for (a, b) in zip(P, P[1:]):
            if abs(a[1] - b[1]) < 6: beam((a[0] * 1.08, a[1] - 1, 6), (b[0], b[1] - 1, z - 4), 1.1, 1.3, Tr, .1)
    if v == 0:    # round, with a tall straw hat that has slipped
        stilts([(-26, 4), (-9, 0), (9, 0), (26, 4)]); stilts([(-20, 24), (20, 24)]); cy = 17; T = tile('#c89a4c', .55, 1.2, .8, '#6f8f4a', .3, 21); E = plain('#6a4a2c', .8)
        with at(0, cy, 0, k=(1, .62, 1)):
            cyl((0, 0, zf - 1.6), (0, 0, zf + 1.4), 32, 32, Fl, 40, .5)
            for i in range(26): a = i / 26 * tau; o = box(-2.9, 2.9, -.8, .8, zf + 1, zf + 28 + rnd.uniform(-.4, .4), Pk[rnd.randrange(3)], .3); o.matrix_world = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, -22.6, 0))
            for i in range(9): a = pi + (i + .5) / 9 * pi; (abs(cos(a)) > .3) and cyl((cos(a) * 30.6, sin(a) * 30.6, zf + 1), (cos(a) * 30.6, sin(a) * 30.6, zf + 9), 1, 1, Tr, 8)
            for a0, a1 in ((pi * 1.0, pi * 1.4), (pi * 1.6, pi * 2)): tube([V((cos(a0 + (a1 - a0) * i / 10) * 30.6, sin(a0 + (a1 - a0) * i / 10) * 30.6, zf + 9 + .4 * sin(i))) for i in range(11)], .85, Rp, 8)
            f = lambda s, t: V((cos(s * tau) * 31 * t ** .9 + (1 - t) ** 2 * 9, sin(s * tau) * 31 * t ** .9, zf + 25 + 39 * (1 - t) ** 1.25)); scales(f, 9, 7, 34, T, 1.7); sheet(f, 40, 10, E); tube([f(i / 48, 1) for i in range(49)], 1.4, E, 8)
        tip = V((9, cy, zf + 64)); cyl(tip - V((0, 0, 2)), tip + V((2, 0, 5)), 1.5, .8, E, 10); tube([tip + V((-2, -1, -2)), tip + V((2.4, -1.4, -2)), tip + V((2.6, 1, -2))], .8, Rp, 8)
        y = cy - 22.6 * .62 - .7; door(-1, zf + 1.6, 9, 13, y + .6, wood('#3f7a78', 'z', seed=486), Fr, 4.5, False); cyl((-1, y - 1.8, zf + 12), (-1, y - .8, zf + 12), 2, 2, glow('#ffd488', 1.15), 16)
        for x in (-14, 13): yy = cy - (22.6 ** 2 - x * x) ** .5 * .62 - .5; cyl((x, yy - .5, zf + 12.6), (x, yy, zf + 12.6), 3.6, 3.6, glow('#ffb95a', 1.1), 24); tube([V((x + cos(i / 24 * tau) * 4, yy - .7, zf + 12.6 + sin(i / 24 * tau) * 4)) for i in range(25)], 1, Fr, 8); box(x - .45, x + .45, yy - .9, yy, zf + 9, zf + 16, Fr, 0); box(x - 3.6, x + 3.6, yy - .9, yy, zf + 12.2, zf + 13, Fr, 0)
        ladder(-1, -8, 0, -3, zf + 1, 8, Tr); net((9, -2, zf + 9), (31, 7, zf + 9), 8, Rp, ('#ff7a5a', '#fff0d4')); lantern(-11, -3, zf + 21, 1.2); lit(-9, -8, zf + 12, 700)
        for x, z, c in ((22, 21, '#7af0a0'), (26, 20, '#ffd25c')): cyl((x, 0, zf + z), (x, 0, zf + z - 3), .3, .3, Rp, 5); ball((x, 0, zf + z - 5), (1.9, 1.7, 2.3), glow(c, 1.2), 2)
    elif v == 1:    # two rooms of tin and boards, one on top of the other
        stilts([(-30, 3), (-10, 1), (12, 1), (31, 3)]); stilts([(-28, 22), (30, 22)]); Tin = [painted(c, .55, .6, .45, .3, seed=490 + i) for i, c in enumerate(('#7f9aa8', '#b86a4a', '#5f8a7a'))]
        for i in range(12): box(-35 + i * 6, -29.4 + i * 6, -3.6, 25, zf - 1.4, zf + 1, Fl, .3)
        facade(-26, 18, zf + 1, lambda x: zf + 21 + x * .03, 12, 7, Pk, seed=1); box(-25, 17, 7, 22, zf + 1, zf + 20, Pk[1], 0); window(-16, zf + 7, 9, 8.6, 5.8, Fr); door(-1.6, zf + 1.4, 8, 13.6, 6, wood('#b8543c', 'z', seed=487), Fr, 0, True); window(11, zf + 8, 6.4, 7.4, 5.8, Fr, nx=1)
        def tin(p, u, n, l, dz, k):
            for i in range(n): o = corrugated(0, u / n + 1, 0, l, 0, Tin[(i * 2 + k) % 3], 3, .7, 'top'); o.matrix_world = Matrix.Translation(V(p) + V((i * u / n - .5, rnd.uniform(-1, 1), .3 * (i % 2)))) @ Matrix.Rotation(math.atan2(dz, l), 4, 'X') @ Matrix.Rotation(rnd.uniform(-.05, .05), 4, 'Z')
        sheet(lambda s, t: V((-30 + 53 * s, 2.6 + 14 * t, zf + 21 + 5.4 * t)), 1, 1, K); tin((-31, 1.6, zf + 22), 55, 5, 16, 6, 0)
        facade(-15, 14, zf + 24, lambda x: zf + 43 - x * .1, 8, 14, [wood(c, 'z', seed=494 + i) for i, c in enumerate(('#a87c54', '#966c48', '#b88c62'))], seed=2); box(-14, 13, 14, 23, zf + 24, zf + 41, K, 0); window(-6.6, zf + 29.4, 7.6, 7.6, 12.8, Fr); window(6.6, zf + 29.4, 6, 7.6, 12.8, Fr, nx=1); sheet(lambda s, t: V((-19 + 37 * s, 8.4 + 13 * t, zf + 42.4 - s * 3 + 5 * t)), 1, 1, K); tin((-20, 7.4, zf + 43.4), 39, 4, 15, 5.4, 1)
        cyl((13, 18, zf + 40), (14, 18, zf + 57), 2, 2, Tin[1], 14); cyl((14, 18, zf + 56), (14, 18, zf + 59), 3.4, 1, Tin[0], 14); [cyl((x, -2.4, zf), (x, -2.4, zf + 9), 1, .9, Tr, 8) for x in (-34, -20, 12, 24, 35)]; tube([V((-34, -2.4, zf + 8.4)), V((-27, -2.6, zf + 7.6)), V((-20, -2.4, zf + 8.6))], .8, Rp, 8); beam((12, -2.4, zf + 8.6), (35, -2.4, zf + 8.6), 1.2, 1.6, Tr, .2)
        ladder(-6, -10, 0, -3.6, zf + 1, 8, Tr); cyl((33, 8, zf), (35, 6, zf + 30), 1.2, .9, Tr, 8); tube([V((35, 6, zf + 29)), V((26, 5, zf + 25.6)), V((18, 5, zf + 27))], .4, Rp, 6)
        for x, c, l in ((31.4, '#ff7a6a', 7), (26, '#fff0d4', 8.6), (21.4, '#5fb0c8', 6.4)): box(x - 2.4, x + 2.4, 4.6, 5.2, zf + 26.6 - l, zf + 26.6, plain(c, .85), .1)
        net((-34, -3.4, zf + 8), (-20, -3.4, zf + 8), 10, Rp, ('#ff7a5a', '#6af0c0'), 1.5, 5); lantern(20, -1, zf + 19.6, 1.25); lit(18, -6, zf + 10, 700); barrel(28, 2, zf + 1, 3.6, 7.4, Fl, Tin[0]); lit(-14, -6, zf + 8, 260)
        warp(lambda p: V((p.x + max(0, p.z - zf) * .07, p.y, p.z)))
    else:    # its roof is a boat that sprang one leak too many
        stilts([(-27, 3), (-9, 1), (10, 1), (28, 3)]); stilts([(-25, 24), (26, 24)]); Bt = [wood(c, 'x', seed=497 + i) for i, c in enumerate(('#2f8a92', '#287680', '#3a9aa0'))]; Rd = wood('#d8543e', 'x', seed=500); Wh = wood('#f2e6cc', 'x', seed=501)
        for i in range(11): box(-34 + i * 6.2, -28.2 + i * 6.2, -4, 26, zf - 1.4, zf + 1, Fl, .3)
        facade(-25, 25, zf + 1, lambda x: zf + 21, 13, 5, Pk, seed=3); box(-24, 24, 5, 24, zf + 1, zf + 20, Pk[1], 0); door(0, zf + 1.4, 9, 12, 4, wood('#e0b04a', 'z', seed=502), Fr, 4.6, True)
        for x in (-15.6, 15.6): cyl((x, 3.2, zf + 11.4), (x, 4, zf + 11.4), 4.6, 4.6, glow('#ffc065', 1.1), 26); tube([V((x + cos(i / 26 * tau) * 5, 3.2, zf + 11.4 + sin(i / 26 * tau) * 5)) for i in range(27)], 1.2, plain('#d8a84a', .3, .8), 8); box(x - .45, x + .45, 3, 4, zf + 7, zf + 16, Fr, 0); box(x - 4.4, x + 4.4, 3, 4, zf + 11, zf + 11.9, Fr, 0)
        bw = lambda s: (max(0, 1 - abs(s * 2 - 1) ** 2.6)) ** .7; n = 7; cy = 14
        boat = lambda s, t: V((-41 + 82 * s, cy - (17 * bw(s) + .6) * max(0, cos(t * pi / 2)) ** .8, zf + 19 + 7 * abs(s * 2 - 1) ** 2.4 + (19 + 2 * abs(s * 2 - 1) ** 2) * max(0, sin(t * pi / 2)) ** .9))
        for j in range(n): m_ = (Wh, Rd)[j] if j < 2 else Bt[j % 3]; sheet(lambda s, t, j=j: boat(s, (j + 1.08 * t) / n) + V((0, -.9 * (1 - t), .3 * (1 - t))), 40, 2, m_, True, .6)
        sheet(lambda s, t: V((boat(s, 1).x, cy + 9 * t, boat(s, 1).z - 16 * t)), 20, 2, Bt[1]); tube([boat(i / 24, 1) + V((0, 0, .8)) for i in range(25)], 1.5, Rd, 10); p = boat(.62, .52); box(p.x - 4, p.x + 4, p.y - 1.6, p.y - .4, p.z - 2.6, p.z + 3, wood('#c08a56', 'x', seed=503), .3).rotation_euler = (0, 0, 0)
        cyl((-20, 18, zf + 34), (-21, 18, zf + 50), 2.6, 2.2, brick('#a85a48', '#b8a8a4', 1.6, 8), 14); cyl((-21, 18, zf + 49), (-21, 18, zf + 51.6), 3.2, 3.2, Fr, 14)
        [cyl((x, -2.8, zf), (x, -2.8, zf + 9), 1, .9, Tr, 8) for x in (-32, -18, 11, 22, 33)]; [tube([V((a, -2.8, zf + 8.4)), V(((a + b) / 2, -3, zf + 7.2)), V((b, -2.8, zf + 8.4))], .85, Rp, 8) for a, b in ((-32, -18), (11, 22), (22, 33))]
        ladder(-6, -10, 0, -4, zf + 1, 8, Tr); net((11, -3.6, zf + 8), (33, -3.6, zf + 8), 9, Rp, ('#ff7a5a', '#ffd25c'), 2, 7)
        for x, c in ((-31, '#8affa0'), (-24.6, '#ffe07a'), (30, '#8affa0')): cyl((x, 0, zf + 22), (x, 0, zf + 17.6), .35, .35, Rp, 5); ball((x, -.4, zf + 15), (2, 1.8, 2.6), glow(c, 1.3), 3); cyl((x, 0, zf + 17), (x, 0, zf + 18.2), 1.3, 1.3, Fr, 12)
        lit(0, -8, zf + 12, 700); warp(lambda p: V((p.x - max(0, p.z - zf) * .06, p.y, p.z + p.x * .035 * min(1, max(0, p.z - 8) / 14))))
    for i, x in enumerate((-37, -20, 17, 36)): tuft(x, 0 if i % 2 else 5, 13, green if i % 2 else plain('#7fb870', .8), i + v * 5, n=5, lean=.3)
    for i in range(7): ball((rnd.uniform(-34, 34), rnd.uniform(-5, 3), .5), (rnd.uniform(2, 3.6), 1.6, 1), M, 2)


def willow(cx, cy, z, rx, ry, rz, n, mat, seed=0, lo=18, hi=36, front=True):
    """The hanging hair of a willow: strands of small leaves from a dome."""
    rnd = random.Random(seed); bm = bmesh.new()
    for i in range(n):
        a = rnd.random() * tau; q = rnd.uniform(.35, 1) ** .5; x, y = cx + cos(a) * rx * q, cy + sin(a) * ry * q; h = z + rz * (1 - q * q) ** .5; l = rnd.uniform(lo, hi) * (.5 + .5 * q); dx = rnd.uniform(-1, 1) + cos(a) * 2.4; k = int(l / 2.7)
        for j in range(k):
            t = j / k; p = V((x + dx * sin(t * pi / 2), y - .8 * t, h - l * t)); s = 1.9 * (1.1 - .45 * t); d = -1 if j % 2 else 1; e = [bm.verts.new(p + V(w)) for w in ((0, 0, s * .8), (d * s * .9, -.4, -s * .3), (d * s * .5, -.6, -s * 1.5), (-d * s * .35, -.2, -s * .5))]; bm.faces.new(e)
    me = bpy.data.meshes.new('willow'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('willow', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o


def witchhut(v):
    """The witch's hut. The willow was here first; they have come to an arrangement."""
    Bk = wood('#7a5f66', 'z', seed=510); Bk2 = wood('#94748a', 'z', seed=511); P = [wood(c, 'z', seed=512 + i) for i, c in enumerate(('#b0848a', '#9c727c', '#c29698'))]; R = tile('#8068c8', .66, 1.25, .55, '#5fa06a', .25, 24); E = plain('#54428c', .6); S = [plain(c, .85) for c in ('#7a7692', '#686480', '#8b87a4')]; K = plain('#17101e', .7); Gr = ('#2fb85a', '#58e07a', '#b0ff9a'); Fr = plain('#54394a', .7); L = leaf('#1f5a4c', '#8fd48a', 12); L2 = leaf('#184a44', '#5fae7c', 13); M = plain('#4f8a5a', .9); W = wood('#a8784e', 'x', seed=515); rnd = random.Random(40)
    # The trunk: three stems wound round each other, roots that hold the house.
    for k in range(4): pts = [V((22 + 7 * cos(k / 4 * tau + z * .035) * (1 - z / 260), 24 + 5 * sin(k / 4 * tau + z * .035), z)) for z in range(0, 100, 7)]; tube(pts, 6.2 - k * .5, (Bk, Bk2)[k % 2], 12)
    for a, l in ((-.5, 24), (.1, 22), (-1.2, 20), (-2, 22), (.6, 20), (3.4, 22)): p = V((22, 22, 8)); q = V((22 + cos(a) * l, 20 + sin(a) * l * .7, 0)); tube([p, p.lerp(q, .5) + V((0, 0, 2.4)), q], 3, Bk, 10)
    for q, r in ((V((-18, 26, 98)), 3.4), (V((52, 24, 96)), 3.2), (V((8, 12, 112)), 3), (V((36, 30, 110)), 3)): tube([V((22, 24, 80)), V((22, 24, 86)).lerp(q, .5) + V((0, 0, 6)), q], r, Bk2, 10)
    old = set(bpy.data.objects)
    # The hut: stones below, crooked boards above, a hat for a roof.
    box(-33, 9, 4, 24, 0, 8, S[1], .6); [rock((-32 + i * 6, 3.4, 3 + (i % 2) * 2.6), (4, 2.6, 3.4), S[i % 3], i, .2) for i in range(8)]
    top = lambda x: 30 + (1 - min(1, abs(x + 12) / 23)) * 26; facade(-32, 8, 6, top, 12, 4, P, seed=6); prism([(-31, 6), (7, 6), (7, 28), (-12, 52), (-31, 28)], 4, 24, P[1], 0); [box(x - 1.5, x + 1.5, 1.8, 5, 4, 30, Fr, .3) for x in (-32, 8)]
    roof_y(-12, 29, -3, 26, 23.4, 62, R, 6, 9, E, seed=7)
    fz = 40; cyl((-12, 2.2, fz), (-12, 3, fz), 4.4, 4.4, glow('#58e07a', 1.1), 26); tube([V((-12 + cos(i / 26 * tau) * 4.9, 2.2, fz + sin(i / 26 * tau) * 4.9)) for i in range(27)], 1.15, Fr, 8); box(-12.5, -11.5, 2, 3, fz - 4.4, fz + 4.4, Fr, 0); box(-16.4, -7.6, 2, 3, fz - .5, fz + .5, Fr, 0)
    window(-22, 12, 10, 10, 2.8, Fr, Gr, 1.1, 2, 2, 4.4, W); door(-3, 6, 9.6, 14, 3, wood('#7a4a9a', 'z', seed=516), Fr, 4.8, False, '#ffd25c'); cyl((-3, -.2, 17), (-3, .8, 17), 1.9, 1.9, glow('#8aff9a', 1.2), 16)
    chimney_ = [(-27, 14, 36), (-28, 14, 50), (-31, 14, 60), (-30, 14, 70)]
    for (a, b) in zip(chimney_, chimney_[1:]): cyl(a, b, 4.6, 4.2, brick('#7d7894', '#4a4662', 2, 9), 10, smooth=False); ball(b, 4.3, S[1], 2)
    cyl((-30, 14, 69), (-30, 14, 72), 5.4, 5.2, S[2], 12, .4); cyl((-30, 14, 72), (-30, 14, 72.3), 3.6, 3.6, glow('#58e07a', 1.2), 16)
    warp(lambda p: V((p.x + 5.4 * sin(max(0, p.z) / 62 * pi) - max(0, p.z - 48) * .2, p.y, p.z + .04 * p.x)), old)
    # One stem has gone straight through the roof. Nobody has mended it, it would have been rude.
    tube([V((-3, 12, 34)), V((-1, 10, 48)), V((3, 11, 60)), V((2, 15, 74)), V((9, 20, 90)), V((17, 23, 104))], 4.8, Bk2, 14); tube([V((2, 14, 72)), V((-8, 14, 82)), V((-14, 18, 94))], 2.4, Bk, 10)
    for a, l in ((.3, 8), (1.3, 6), (2.3, 9), (3.2, 7), (4.1, 8), (5.2, 6)): q = V((-1 + cos(a) * 5.4, 5 + sin(a) * 3.4, 50 + cos(a) * -4)); beam(q, q + V((cos(a) * l * .6, -2, l * .8)), .9, 3, (E, Fr)[int(a) % 2], .1)
    # A shelf of jars, the broom, bunches of herbs, mushrooms.
    box(-34, -13, -3.4, 2.4, 8.6, 10, W, .3)
    for x, c, h in ((-31.4, '#ff8ad0', 5), (-26.6, '#7affc0', 4), (-21.6, '#ffd25c', 5.6), (-16.6, '#8ab8ff', 4.4)): drum(x, -1, 10, 10 + h, 1.9, 1.9, glow(c, .95), 16); drum(x, -1, 10 + h, 11.2 + h, 1.5, 1.5, plain('#8a5a3c', .8), 14)
    cyl((13, -2.4, 5), (9.6, .8, 32), .8, .8, W, 8); cyl((13.6, -3, 0), (12.8, -2.2, 7), 3.2, 1.3, plain('#d8a84a', .9), 12, smooth=False); cyl((12.9, -2.4, 6), (12.7, -2.1, 7.6), 1.6, 1.6, plain('#d84a6a', .7), 10)
    for x, c in ((-34, '#6fae5a'), (-29.6, '#b088d8')): cyl((x, -3, 28), (x, -3, 25), .3, .3, plain('#d8c08a', .8), 5); cyl((x, -3, 25.4), (x, -3, 19.6), .6, 2, plain(c, .8), 8, smooth=False)
    steps(-9, 4, .8, 2, S[0], 2.8, 3.4); lantern(7, -4, 32, 1.1, '#9affa0'); lit(-18, -8, 18, 900, '#4aff80'); lit(4, -10, 24, 600, '#7aff9a'); lit(-12, -26, 44, 1500, '#c8f0d0', 6)
    for x, y, h, r, c in ((18, -5, 5, 3.6, '#ff6a8a'), (23, -4, 3.6, 2.6, '#ff6a8a'), (-39, -2, 5.6, 3.8, '#b07aff'), (-43, 0, 3.6, 2.6, '#b07aff')): cyl((x, y, 0), (x + .4, y, h), 1.2, .9, plain('#f4e6d8', .6), 10); ball((x + .4, y, h), (r, r * .8, r * .7), plain(c, .4), 3); ball((x - .8, y - r * .66, h + r * .3), .7, plain('#fff0e4', .5), 2)
    # The hair of the willow, a parting left open for the house.
    for c in ((4, 28, 100, 22), (30, 28, 108, 24), (50, 26, 98, 17), (20, 20, 112, 20)): ball(c[:3], (c[3], c[3] * .6, c[3] * .42), plain('#163c3a', .9), 3)
    leaves([(4, 26, 103, 23, 12), (30, 26, 111, 25, 12), (50, 24, 101, 18, 10), (18, 16, 113, 21, 10)], 2600, 3.2, L, 3, .7)
    willow(-10, 22, 92, 17, 12, 6, 34, L2, 1, 12, 24); willow(52, 20, 92, 14, 12, 6, 60, L, 2, 36, 66); willow(28, 34, 96, 26, 8, 6, 40, L2, 3, 30, 52); willow(-24, 24, 92, 8, 8, 4, 18, L, 4, 22, 44); willow(38, 12, 98, 12, 6, 5, 22, L, 5, 18, 34); willow(6, 12, 104, 26, 6, 6, 50, L, 6, 8, 17)
    for i in range(14): ball((rnd.uniform(-42, 48), rnd.uniform(-6, 6), .7), (rnd.uniform(2, 4), 1.7, 1.3), M, 2)
    for x, y, q in ((-46, 5, 1), (34, -4, 2), (52, 4, 3), (44, 0, 4)): tuft(x, y, 9, plain('#6fae6a', .8), q)


# --- Cabins and cottages ---------------------------------------------------------------------------------------------
def logs(x0, x1, y, z0, n, r, mats, seed=0, ends=True):
    """A wall of logs; the ends of the cross walls stick out at the corners."""
    rnd = random.Random(seed); E = plain('#d8ac74', .8)
    for i in range(n):
        z = z0 + r + i * r * 1.86; cyl((x0 - 2.6, y, z), (x1 + 2.6, y, z), r, r, mats[rnd.randrange(len(mats))], 12)
        if ends:
            for x in (x0 + .4, x1 - .4): cyl((x, y - 3.4, z + r * .9), (x, y + 6, z + r * .9), r, r, mats[(i + 1) % len(mats)], 12); cyl((x, y - 3.6, z + r * .9), (x, y - 3.3, z + r * .9), r * .72, r * .72, E, 12)


def woodpile(x, y, n, m, r=1.7, seed=0):
    """Split logs, their ends towards us."""
    rnd = random.Random(seed); B = wood('#6a4634', 'y', seed=520); E = [plain(c, .8) for c in ('#d8ac74', '#c4955e', '#e6c08c')]
    for j in range(m):
        for i in range(n - j % 2): q = x + (i + (j % 2) * .5) * r * 2.05; z = r + j * r * 1.75; cyl((q, y, z), (q, y + 9, z), r, r, B, 12); cyl((q, y - .3, z), (q, y, z), r * .8, r * .8, E[rnd.randrange(3)], 12)


def cabin(v):
    """0: a log cabin under a metre of snow. 1: a mossy one the forest is slowly taking back."""
    rnd = random.Random(50 + v)
    if v == 0:
        L = [wood(c, 'x', seed=521 + i) for i, c in enumerate(('#9a6440', '#8a5636', '#a8704a'))]; S = [plain(c, .85) for c in ('#8783a0', '#75718e', '#9a96b0')]; W = wood('#d8a870', 'x', seed=525); Fr = plain('#f0e2c8', .7); D = wood('#b8443a', 'z', seed=526); E = plain('#4a3040', .7); K = plain('#1a1220', .7); Sn = snowy(); Ic = icy()
        box(-34, 34, 0, 22, 0, 4, S[1], .5); box(-31, 31, 3, 20, 4, 30, L[1], 0); logs(-32, 32, 3.2, 3.6, 8, 1.95, L, 1)
        roof_x(-39, 39, -5, 30.6, 15, 51, wood('#7a4a38', 'x', seed=527), 12, 7, E); snowcap((-40, -6, 31.6), (53, 0, 0), (0, 22, 21.6), 5, 2, 1.4, 4.4, (60, 26)); snowcap((35.6, -6, 31.6), (4.6, 0, 0), (0, 22, 21.6), 3.4, 3, 1, 3, (10, 26)); snowcap((13, 9, 46), (22, 0, 0), (0, 7, 7), 2.6, 6, 1, 1.4, (26, 10)); icicles(-38, 38, -6.8, 31, 22, 2.6, 7.4, 4, Ic, 1.05)
        for x in (-20.4, 19.6): window(x, 11, 11, 9.4, 1.2, Fr, nx=2, nz=2); snowcap((x - 7.6, -1.6, 9.4), (15.2, 0, 0), (0, 2.4, 0), 1.8, int(x), .3, 1.2, (20, 6)); [box(x + s * 8.4 - 1.6, x + s * 8.4 + 1.6, -.6, 1.2, 9.6, 21.8, plain('#3f7a6a', .7), .3) for s in (-1, 1)]
        door(-.6, 4, 10, 16.4, 1.2, D, Fr); tube([V((-.6 + cos(i / 16 * tau) * 2.7, -1.9, 14.2 + sin(i / 16 * tau) * 2.7)) for i in range(17)], 1.05, plain('#3f8a4a', .8), 8); ball((-.6, -2.7, 11.6), 1.2, plain('#ff4a4a', .4), 2)
        steps(-7.4, 6.2, -.6, 2, S[2], 2.2, 3.2); lantern(8.4, -3, 25, 1.15); lit(7, -8, 18, 700); lit(-20, -8, 14, 260); lit(20, -8, 14, 260)
        for i in range(12): z = 40 + i * 2.6; a = i * 2.4; [rock((25 + s * 2.8 + rnd.uniform(-.4, .4), 11.4, z), (3.4, 2.4, 2), S[(i + (s > 0)) % 3], i + s, .16) for s in (-1, 1)]
        box(20, 30, 11.6, 19, 30, 71, S[1], .5); box(18.6, 31.4, 9.4, 19.6, 70, 73, S[2], .5); snowcap((18.6, 9.4, 73), (12.8, 0, 0), (0, 10, 0), 2.6, 9, .6, 1.4, (22, 14)); drum(25, 14, 73, 78, 2.4, 2, plain('#b8603c', .7), 14)
        woodpile(25, -4, 5, 3, 1.75, 2); snowcap((23, -4.6, 9.8), (19, 0, 0), (0, 8, 0), 2, 5, .6, 1.2, (24, 10))
        for x, y, rx, h, i in ((-34, -3, 11, 6, 1), (-14, -4, 7, 3.4, 2), (13, -5, 8, 3.4, 3), (42, 2, 7, 5.4, 4), (-42, 6, 6, 4.4, 5)): heap(x, y, rx, rx * .55, h, Sn, i)
        with at(-38, -2, 0, ry=-.12, rx=-.2): [tube([V((q, 0, 1)), V((q, 0, 20)), V((q + .2, -1.6, 24)), V((q + .4, -3.4, 24.6))], .95, plain(c, .4), 8) for q, c in ((-1.8, '#ff6a4a'), (1.8, '#ff6a4a'))]
        return
    L = [wood(c, 'x', seed=530 + i) for i, c in enumerate(('#7a5a44', '#6a4c3c', '#8a6850'))]; Lz = wood('#6a4c3c', 'z', seed=533); R = tile('#5f8a4a', .6, 1.3, .85, '#8a6a4a', .28, 26); E = plain('#3a2a28', .8); S = [plain(c, .85) for c in ('#7f8294', '#6c6f84', '#9396a8')]; Fr = plain('#c89a64', .7); D = wood('#3f7a78', 'z', seed=534); M = plain('#5f9a4c', .9); M2 = plain('#86bc5c', .9); K = plain('#1a1220', .7); W = wood('#a8784e', 'x', seed=535); Fern = plain('#5aa054', .75)
    for i in range(12): rock((-33 + i * 6, 2, 2), (4.4, 3, 3.4), S[i % 3], i, .2)
    top = lambda x: 28 + (1 - min(1, abs(x) / 32)) * 30; box(-29, 29, 4, 24, 3, 28, L[1], 0); logs(-29, 29, 5, 3, 7, 1.95, L, 3); n = 6
    for i in range(n): z = 29.4 + i * 3.7; h = 31 * (1 - (z - 28) / 30) - 1.4; h > 2 and cyl((-h, 5, z), (h, 5, z), 1.95, 1.95, L[i % 3], 12)
    roof_y(0, 38, -5, 27, 22, 60, R, 7, 10, E, 1.9, 4, plain('#6a8f4a', .9), 3)
    for x in (-27, 27): drift((x, -3, 0), (x, -3, 31), 1.9, 1.7, Lz, int(x), 4, .5); beam((x, -3, 24), (x * .7, -3, 33), 1.6, 1.6, Lz, .3)
    beam((-31, -3, 31), (31, -3, 31), 2.4, 2.8, Lz, .4); box(-30, 30, -4.4, 5, 0, 3.6, W, .4); [box(-30 + i * 8.6, -21.8 + i * 8.6, -5, -3.8, .3, 3.4, W, .3) for i in range(7)]
    door(-9, 3.6, 10.4, 16, 3.2, D, Fr, 0, True); window(12, 10.4, 13, 10, 3.4, Fr, nx=3, nz=2); fbox(12, 8.6, 15, 2.6, ('#ff8ab0', '#ffd25c', '#c8a0ff'), 3); cyl((0, 2.6, 42), (0, 3.4, 42), 4.4, 4.4, glow('#ffc870', 1.1), 26); tube([V((cos(i / 26 * tau) * 4.9, 2.4, 42 + sin(i / 26 * tau) * 4.9)) for i in range(27)], 1.2, Fr, 8); box(-.5, .5, 2, 3.4, 37.6, 46.4, Fr, 0); box(-4.4, 4.4, 2, 3.4, 41.5, 42.5, Fr, 0)
    steps(-15, -3, -4, 1, S[2], 2, 3); lantern(0, -3, 30, 1.2); lit(-1, -8, 21, 900); lit(12, -8, 14, 260)
    for i in range(10): z = 42 + i * 3; [rock((-23 + s * 2.4, 14, z), (3, 2.4, 2.2), S[(i + (s > 0)) % 3], i + s, .18) for s in (-1, 1)]
    box(-27, -19, 14, 20, 36, 72, S[1], .5); drum(-23, 15, 72, 76, 2.4, 2, plain('#b8603c', .7), 14)
    for i in range(26):    # cushions of moss on roof and beams
        s = rnd.choice((-1, 1)); t = rnd.random(); ball((s * 38 * (1 - t), rnd.uniform(-5, 14), 23.4 + 38 * t), (rnd.uniform(2, 4.4), rnd.uniform(1.6, 3), rnd.uniform(1.2, 2)), (M, M2)[i % 2], 2)
    for i in range(9): x = -33 + i * 8.2 + rnd.uniform(-1, 1); l = rnd.uniform(3, 8); z = 24 + 36 * (1 - min(1, abs(x) / 38)); [ball((x + rnd.uniform(-.4, .4), -6.4, z - 1.6 - k * 1.8), (1.2 - k * .15, .8, 1.3), (M, M2)[k % 2], 2) for k in range(int(l / 1.8))]
    tube([V((15, 4, 44)), V((17, 3, 52)), V((16, 3, 60)), V((19, 3, 68))], 1.25, plain('#f0e6d8', .7), 10); tube([V((16.4, 3, 58)), V((21, 2.4, 63)), V((24, 2.4, 66))], .8, plain('#f0e6d8', .7), 8); [box(16 + dx, 18 + dx, 1.4, 2.2, z, z + 1, K, 0) for dx, z in ((-.6, 48), (.4, 53), (-1, 57))]; leaves([(19, 3, 71, 7, 4.6), (25, 2.6, 66, 4.6, 3.4), (13, 3, 65, 4.4, 3.2)], 240, 2.6, leaf('#6a9a3c', '#e0e06a', 37), 8, .4); ball((15, 4, 44), (4.4, 2.6, 2.2), M2, 2)
    woodpile(17, -11, 5, 3, 1.75, 5); drum(-30, -9, 0, 5, 4.4, 4, wood('#8a6850', 'z', seed=536), 18); drum(-30, -9, 5, 5.3, 3.6, 3.6, plain('#d8ac74', .8), 18); beam((-30, -9, 5), (-24, -10, 13), 1.2, 1.2, W, .2); prism([(-31.8, 4.4), (-28, 5), (-28.6, 9.4), (-32.4, 8.6)], -10, -8.6, plain('#b4bed0', .3, .7), .2)
    for x, y, h, r, c in ((-38, -3, 5.4, 3.6, '#ff7a5a'), (-34.4, -5, 3.4, 2.4, '#ff7a5a'), (37, -2, 4.4, 3, '#ffc05a')): cyl((x, y, 0), (x + .4, y, h), 1.2, .9, plain('#f4e6d8', .6), 10); ball((x + .4, y, h), (r, r * .8, r * .7), plain(c, .4), 3); ball((x - .7, y - r * .66, h + r * .3), .7, plain('#fff0e4', .5), 2)
    for x, y, q in ((-43, 4, 1), (42, 5, 2), (34, -8, 3), (-20, -8, 4)): tuft(x, y, 10, Fern, q, lean=.8, n=7)


def timber(x0, x1, z0, z1, y, mat, posts, braces=(), rails=()):
    """The dark frame of a half-timbered wall."""
    for z in (z0, z1): box(x0, x1, y - 1.2, y + .4, z - 1.2, z + 1.2, mat, .25)
    for x in posts: box(x - 1.2, x + 1.2, y - 1.3, y + .4, z0, z1, mat, .25)
    for z, a, b in rails: box(a, b, y - 1.1, y + .4, z - 1, z + 1, mat, .25)
    for a, b, c, d in braces: beam((a, y - .5, b), (c, y - .5, d), 1.4, 2, mat, .2)


def shutters(x, z, w, h, y, mat, slat): [(box(x + s * (w / 2 + 3.6) - 2, x + s * (w / 2 + 3.6) + 2, y - 1.4, y, z - .6, z + h + .8, mat, .3), [box(x + s * (w / 2 + 3.6) - 1.4, x + s * (w / 2 + 3.6) + 1.4, y - 1.9, y - 1, z + .8 + i * 2.6, z + 2.1 + i * 2.6, slat, 0) for i in range(int(h / 2.6))]) for s in (-1, 1)]


def house(v):
    """Four cottages at the edge of the town, no two built by the same hands."""
    S = [plain(c, .85) for c in ('#8783a0', '#75718e', '#9a96b0')]; Wh = plain('#fbf0dc', .7); K = plain('#1a1220', .7); G = plain('#f0b850', .28, .8); rnd = random.Random(60 + v); B = brick('#a85a48', '#b8a8a4', 1.8, 10 + v)
    for i in range(13): rock((-36 + i * 6, 1.4, 1.4), (4.2, 2.4, 2.8), S[i % 3], i + v * 9, .18)
    if v == 0:    # half-timbered, a steep red roof with its gable to the street
        P = plaster('#f4e4c4', '#8a6a5c', 10); T = plain('#5c3a34', .7); R = tile('#c04c38', .62, 1.22, .6, seed=30); E = plain('#6a2a2a', .7); D = wood('#3f7a5a', 'z', seed=540)
        box(-31, 31, 3, 26, 2, 30, P, .1); prism([(-31, 30), (31, 30), (0, 64)], 3, 26, P, .1); box(-32, 32, 1.4, 5, 0, 5, S[1], .5)
        timber(-31, 31, 6, 29.6, 3, T, (-30, -9.4, 9.4, 30), ((-29, 7, -21, 28), (29, 7, 21, 28))); timber(-31, 31, 29.6, 31, 2.6, T, ()); timber(-19, 19, 45, 45, 3, T, (-9.4, 9.4)); [box(x - 1.2, x + 1.2, 1.7, 3.4, 31, 31 + 33 * (1 - abs(x) / 31), T, .2) for x in (-9.4, 9.4)]; beam((-27, 2.4, 32), (-10, 2.4, 45), 1.4, 2, T, .2); beam((27, 2.4, 32), (10, 2.4, 45), 1.4, 2, T, .2)
        roof_y(0, 38, -3, 29, 23.6, 66, R, 7, 11, E, 1.6, 2, barge=3); shingles((-31.6, 3, 33.6), (0, 15, 0), (11.4, 0, 12.7), 4, 3, tile('#e8a050', .8, 1.15, .6, seed=35), 1.8, seed=36); door(0, 4.6, 10.4, 15, 1.8, D, T, 5); steps(-7.6, 7.6, .6, 2, S[2], 2.2, 3)
        for s in (-1, 1): window(s * 19.6, 12.4, 8.6, 10, 1.9, T, nx=2, nz=2); fbox(s * 19.6, 10.4, 12, 1.4, (('#ff6a7a', '#ffffff'), ('#ffd25c', '#ff8a5a'))[s > 0], s + 3)
        window(0, 34, 10, 8, 1.9, T, nx=2, nz=2); shutters(0, 34, 10, 8, 2, plain('#3f7a5a', .7), plain('#5a9a74', .7)); fbox(0, 32, 14, 1.4, ('#ff8ab0', '#ffffff', '#ff5a7a'), 5); ringglass(0, 51.6, 2.6, 2.2, T, ('#ffd27a', '#ffc061'), 4)
        chimney(20, 18, 36, 64, 3.8, B, S[2], 1); lantern(8.6, -2.6, 25.4, 1.05); bed(-34, -9, -2.6, 11, ('#ff8ab0', '#ffd23c', '#ffffff'), 1); bed(9, 34, -2.6, 11, ('#b08aff', '#ffffff', '#ff8ab0'), 2)
    elif v == 1:    # blue boards, a roof along the street with two dormers
        P = [wood(c, 'x', seed=541 + i) for i, c in enumerate(('#6fa0b8', '#6292ac', '#7cacc2'))]; R = tile('#5a4f86', .62, 1.25, .55, seed=31); E = plain('#332a56', .7); D = wood('#f0a040', 'z', seed=545)
        box(-34, 34, 4, 22, 2, 30, P[1], 0); boards(-34, 34, 4, 4, 30, 8, P, .9, .14, False, 1); box(-35, 35, 2.4, 5, 0, 5, B, .4); [box(x - 1.4, x + 1.4, 2.4, 4.4, 4, 30, Wh, .3) for x in (-34, 34)]
        roof_x(-39, 39, -3.4, 28.6, 17, 56, R, 13, 10, E, 1.6, .8, 3); door(-13, 4.6, 10.4, 16, 3, D, Wh); steps(-20, -6, 1.6, 2, S[2], 2.2, 3); box(-21, -5, -2.6, 3.4, 24, 25.6, Wh, .3); [beam((x, 3, 19), (x, -2, 24), 1.2, 1.4, Wh, .2) for x in (-20, -6)]
        window(-27, 12, 7, 10, 3.2, Wh, nx=2, nz=2)
        # a bow window
        prism([(3, 6), (29, 6), (29, 9.6), (3, 9.6)], -1.6, 4, P[1], .4); pane(16, 9.6, 22, 12.6, -1.2); [box(x - .7, x + .7, -2, 0, 9.6, 22.4, Wh, .1) for x in (4.6, 10.4, 16, 21.6, 27.4)]; box(3.4, 28.6, -2, 0, 15.4, 16.4, Wh, 0); box(2.6, 29.4, -2.8, 4, 8.4, 10, Wh, .4); box(2.6, 29.4, -2.8, 4, 22, 24, Wh, .4); fbox(16, 8, 22, -2.4, ('#ff7a5a', '#ffd25c', '#ffffff'), 4)
        ball((13, -1.6, 12.4), (5, .7, 2.9), K, 3); ball((18.4, -1.6, 13), (2.6, .7, 2.3), K, 3); [cyl((18.4 + q, -1.6, 14.4), (18.4 + q * 1.3, -1.6, 17.6), 1.2, .2, K, 4) for q in (-1.5, 1.5)]
        for x in (-17, 17): box(x - 6.4, x + 6.4, 4, 15, 37, 48, P[0], .1); window(x, 39.6, 7.4, 6.6, 3.8, Wh, nx=2, nz=1); roof_y(x, 9.4, 1.6, 17, 45.4, 54.6, R, 4, 4, E, 1.3, int(x), barge=2.2)
        chimney(0, 16, 48, 68, 3.8, B, S[2], 2); lantern(-3.4, -.4, 23.6, 1.05); bed(5, 34, -5, 12, ('#ff8ab0', '#ffd23c', '#ffffff'), 3); ball((-34, -2, 5), (4.4, 3.4, 4.6), plain('#3f7f48', .8), 3); leaves([(-34, -2, 5.4, 5, 5)], 260, 2.2, leaf('#2f6e3c', '#8ad468', 14), 4, .3)
    elif v == 2:    # rose plaster, straw roof pulled down over its ears
        P = plaster('#f0a8a0', '#8a5a64', 12); R = [leaf('#a8803c', '#e8c478', 15), leaf('#8a6834', '#cca45c', 16)]; T = plain('#fbf0dc', .7); D = wood('#5a6ac8', 'z', seed=546); E = plain('#5a3f24', .8); old = set(bpy.data.objects)
        box(-29, 29, 3, 24, 2, 32, P, .3); f = lambda s, t: V(((s * 2 - 1) * (22 + 15 * t ** .8), 15 - 19 * t, 60 - 30 * t ** 1.15 + (4.4 * max(0, 1 - abs((s * 2 - 1) * (22 + 15 * t ** .8)) / 11) ** .8 * max(0, t - .5) * 2 * 1.7)))
        sheet(lambda s, t: f(s, t) - V((0, 0, 1)), 40, 12, E, True, 1.4); sheet(lambda s, t: V((f(s, 0).x, 15 + 6 * t, 60 - 30 * t)), 8, 2, E); bms = [bmesh.new(), bmesh.new()]
        for j in range(9, 0, -1):
            for i in range(54):
                s = (i + rnd.uniform(.1, .9)) / 54; t = j / 9; a, b = f(s, min(1, t)), f(s, max(0, t - .2)); h = V((0, -.6, .9 + rnd.uniform(0, .6))); w = V((rnd.uniform(.7, 1.1), 0, 0)); l = V((rnd.uniform(-.6, .6), -.5, -.9)); bm = bms[rnd.randrange(2)]; bm.faces.new([bm.verts.new(p) for p in (a + l + h * 1.6 - w * .5, a + l + h * 1.6 + w * .5, a.lerp(b, .5) + h * 1.4 + w, b + h * .6 + w, b + h * .6 - w, a.lerp(b, .5) + h * 1.4 - w)])
        [obj('straw', bm, m) for bm, m in zip(bms, R)]; tube([V((-23 + i * 2, 15, 61.6)) for i in range(24)], 2.4, R[1], 10); [cyl((x, 15, 61.6), (x + 2, 15, 61.6), 3.1, 3.1, plain('#8a5a38', .8), 12) for x in (-22, -8, 6, 20)]
        window(0, 33.6, 8, 6, .4, T, nx=2, nz=1, arch=3.6); door(9, 4, 11, 13, 1.8, D, T, 5.5); steps(1.4, 16.6, .6, 2, S[2], 2.2, 3); window(-13, 12, 14, 9, 1.8, T, nx=3, nz=2, arch=4.6); fbox(-13, 10, 18, 1.4, ('#ffd25c', '#ffffff', '#7ac0ff'), 6); window(23, 13, 5, 8, 1.9, T, nx=1, nz=2, arch=2.4)
        chimney(-19, 17, 46, 68, 3.6, P, S[2], 1, '#c8603c'); warp(lambda p: V((p.x + 2.6 * sin(max(0, p.z) / 60 * pi), p.y, p.z + .03 * p.x * min(1, max(0, p.z - 6) / 20))), old)
        lantern(18.4, -2.4, 25, 1.05); bed(-33, 0, -3, 14, ('#ff7a9a', '#ffd23c', '#ffffff', '#b08aff'), 5); [cyl((30 + i * 3.6, -1, 0), (30 + i * 3.6, -1, 14 + i * 3), .5, .4, plain('#4f8a4a', .8), 6) for i in range(2)]; [ball((30 + i * 3.6, -1.6, 14 + i * 3), (2.8, 1.2, 2.8), plain('#ffc83a', .6), 3) for i in range(2)]; [ball((30 + i * 3.6, -2.6, 14 + i * 3), 1.4, plain('#5c3a24', .8), 2) for i in range(2)]
    else:    # brick, tall and narrow, green mansard roof, ivy up one side
        R = tile('#3f8a74', .62, 1.22, .5, seed=33); E = plain('#235447', .6); B2 = brick('#b4604a', '#c8b8b0', 1.9, 14); D = wood('#7a3f8a', 'z', seed=547)
        box(-27, 27, 3, 24, 2, 45, B2, .2); box(-28.4, 28.4, 1.6, 5, 0, 5.4, S[1], .5); box(-28.6, 28.6, 1, 5, 25.6, 27.6, Wh, .4); box(-31, 31, -1, 25, 44, 47.4, Wh, .5); [box(x - 1, x + 1, -.6, 3, 41.4, 44.4, Wh, .2) for x in range(-27, 28, 6)]
        for s in (-1, 1):
            for z in range(9): (z * 4.4 + 5 < 41) and box(s * 25.6 - 2.4 + (z % 2) * .8, s * 25.6 + 2.4 - (z % 2) * .8, 1.8, 5, 5.6 + z * 4.4, 9.4 + z * 4.4, Wh, .4)
        frustum((-29.6, 29.6, .4, 24), 47, (-22, 22, 9, 22), 65, E, 0); shingles((-29.6, 0, 47.2), (59.2, 0, 0), (0, 9, 18), 11, 6, R, 1.4, seed=4)
        for s in (-1, 1): beam((s * 29.8, -.4, 47), (s * 22, 8.8, 66), 2, 2.4, E, .3)
        box(-23, 23, 8, 22.6, 65, 67, Wh, .4); [cyl((-22 + i * 4.4, 9, 67), (-22 + i * 4.4, 9, 71), .7, .2, K, 6) for i in range(11)]
        for x in (-12, 12): box(x - 6, x + 6, 0, 10, 48, 58, Wh, .3); window(x, 50, 7, 5, -.2, Wh, nx=2, nz=1, arch=2.6, bar=1); drum(x, 2.4, 58, 61, 7.2, 5, E, 24)
        door(-12, 5, 11, 14, 1.6, D, Wh, 5.5); steps(-20, -4, .4, 2, S[2], 2.4, 3); [(box(x - 3, x + 3, -2.6, 2.6, z, z + 1.3, wood('#e0b47c', 'x', seed=548), .3), beam((x, 2, z - 3), (x, -1.6, z), 1, 1, Wh, 0)) for x, z in ((1, 7.4), (-2.4, 13), (1.6, 18.6), (-1.8, 24.2), (2, 31))]; window(14, 10.4, 13, 9, 1.8, Wh, nx=3, nz=2, arch=4); fbox(14, 8.6, 17, 1.2, ('#ff6a7a', '#ffffff', '#ffd25c'), 7)
        for x in (-12, 12): window(x, 31, 8, 7.6, 1.8, Wh, nx=2, nz=2, arch=2.6); fbox(x, 29.2, 12, 1.2, (('#b08aff', '#ffffff'), ('#ff8ab0', '#ffffff'))[x > 0], 8 + x)
        chimney(20, 17, 58, 76, 3.4, B, S[2], 2); lantern(-21.6, -2, 26, 1.05); leaves([(26, 0, 8, 4, 6), (27, 0, 18, 3.6, 6), (25, 0, 29, 3.6, 6), (27, 0, 38, 3.4, 4), (21, 0, 40, 3, 2.6)], 520, 2.4, leaf('#2c6a40', '#8ac868', 17), 5, .5); bed(2, 24, -3, 10, ('#ffd23c', '#ff8a5a', '#ffffff'), 6)
        box(-33, -29.6, -3, 0, 0, 10, plain('#d8483e', .5), .4); box(-34, -28.6, -3.6, .6, 10, 13, plain('#d8483e', .5), .8); box(-32.8, -29.8, -3.6, -2.8, 7.4, 8.4, K, 0)
    lit((0, -8, -3, 16)[v] if v else 6, -8, 18, 700)
    for x, y, q in ((-41, 4, 1), (41, 5, 2)): tuft(x, y, 7, plain('#6cae54', .8), q + v)


# --- In the plaza garden, and over the water ---------------------------------------------------------------------------
def pavilion(v):
    """The band stand, between two songs: the bass lies on its side, the hat for the coins stands on the steps."""
    S = plain('#8783a0', .85); Wh = plain('#fbf3e2', .7); Fl = wood('#c89a68', 'x', seed=550); R = [tile(c, .8, 1.12, .5, seed=34 + i) for i, c in enumerate(('#2f8f94', '#f2e6cc'))]; E = plain('#1f5a64', .6); G = plain('#f0b850', .28, .8); Rd = plain('#d8483e', .4); K = plain('#1a1220', .6); cy = 26; k = .6; r = 38; zt = 45
    with at(0, cy, 0, k=(1, k, 1)):
        with at(rz=pi / 8):
            cyl((0, 0, 0), (0, 0, 2.6), 42.5, 42.5, S, 8, .5, False); cyl((0, 0, 2.4), (0, 0, 9), 40, 40, plain('#e8dcc8', .75), 8, .3, False); cyl((0, 0, 8.6), (0, 0, 10.6), 41.4, 41.4, Wh, 8, .4, False); cyl((0, 0, 10.4), (0, 0, 11), 38.6, 38.6, Fl, 8, 0, False)
            for i in range(8):
                a, b = i / 8 * tau, (i + 1) / 8 * tau; p, q = V((cos(a) * r, sin(a) * r, 0)), V((cos(b) * r, sin(b) * r, 0)); cyl(p + V((0, 0, 10)), p + V((0, 0, zt)), 1.9, 1.7, Wh, 14); cyl(p + V((0, 0, 10)), p + V((0, 0, 14)), 2.8, 2.6, Wh, 14); cyl(p + V((0, 0, zt - 4)), p + V((0, 0, zt - 2)), 2.7, 2.9, G, 14)
                cyl(p + V((0, 0, zt - 2)), q + V((0, 0, zt - 2)), 1.5, 1.5, Wh, 8)
                for u, w in ((0, .2), (1, .8)): cyl(p.lerp(q, u) + V((0, 0, zt - 10)), p.lerp(q, w) + V((0, 0, zt - 3)), .8, .8, Wh, 8)
                if i == 5: continue
                cyl(p + V((0, 0, 19)), q + V((0, 0, 19)), 1.2, 1.2, Wh, 8)
                for j in range(1, 6): m = p.lerp(q, j / 6); cyl(m + V((0, 0, 11)), m + V((0, 0, 19)), .8, .8, Wh, 6)
        # Eight fields of roof, teal and cream, a lantern on top.
        g = lambda s, t: (5 + 38.6 * t) / cos(((s * 8) % 1 - .5) * tau / 8) * .95; f = lambda s, t: V((cos(s * tau) * g(s, t), sin(s * tau) * g(s, t), zt + 1 + 18 * (1 - t) ** 1.4))
        for i in range(8):
            for j in range(5):
                n = 1 + j; bm = bmesh.new()
                for q in range(n):
                    s0, s1 = (i + (q + .04) / n + 1e-4) / 8, (i + (q + .96) / n - 1e-4) / 8; t0, t1 = j / 5, min(1, (j + 1.12) / 5); up = V((0, 0, 1.4)); w = [f(s0, t0), f(s1, t0), f(s1, t1) + up, f(s0, t1) + up]; bm.faces.new([bm.verts.new(p) for p in w]); bm.faces.new([bm.verts.new(p) for p in (w[3], w[2], f(s1, t1) - up, f(s0, t1) - up)])
                bmesh.ops.transform(bm, matrix=Matrix.Rotation(pi / 8, 4, 'Z'), verts=bm.verts); obj('roof', bm, R[i % 2])
        with at(rz=pi / 8):
            sheet(lambda s, t: f(min(s, .9999), t), 64, 8, E)
            for i in range(8): tube([f(i / 8 + 1e-4, t / 8) + V((0, 0, 1.2)) for t in range(9)], 1.1, E, 8); ball(f(i / 8 + 1e-4, 1) + V((0, 0, 1)), 2, G, 2); cyl(f(i / 8 + 1e-4, 1), f((i + 1) / 8 - 1e-4, 1), 1.4, 1.4, Wh, 8)
        z = zt + 17; cyl((0, 0, z), (0, 0, z + 7), 5.4, 5.4, glow('#ffd27a', 1.2), 8, 0, False); [cyl((cos(i / 8 * tau) * 5.6, sin(i / 8 * tau) * 5.6, z), (cos(i / 8 * tau) * 5.6, sin(i / 8 * tau) * 5.6, z + 7), .8, .8, Wh, 6) for i in range(8)]; cyl((0, 0, z + 6.6), (0, 0, z + 12), 8, 1, E, 8, .2, False)
    ball((0, cy, z + 13), (2, 1.8, 2.2), G, 3); y0 = cy - r * k * cos(pi / 8)
    steps(-10, 10, y0 - .8, 3, S, 3, 3)
    # The band has gone for a glass of milk. Bass, drum, an accordion on a stool.
    Ba = wood('#c0683a', 'x', seed=551); y = y0 + 8
    ball((-24, y, 17), (7, 4, 6.4), Ba, 3); ball((-14.6, y, 16.6), (5.4, 3.6, 5), Ba, 3); beam((-11, y - 1, 17), (2, y - 2, 19), 2, 2, K, .3); ball((3, y - 2, 19.4), 1.7, Ba, 2); [cyl((-24, y - 4.4, 17 + q), (1, y - 3.4, 19 + q * .4), .35, .35, plain('#fff0d0', .4), 5) for q in (-.9, .9)]; cyl((-19, y - 4.2, 14.4), (-19, y - 4.2, 19.6), .7, .7, K, 6)
    with at(20, y, 18.4): cyl((0, 5, 0), (0, -3, 0), 7, 7, Rd, 30); cyl((0, -3, 0), (0, -3.4, 0), 6.3, 6.3, plain('#fff4e0', .6), 30); [tube([V((cos(i / 30 * tau) * 7.1, q, sin(i / 30 * tau) * 7.1)) for i in range(31)], .8, G, 6) for q in (-3, 3.6)]
    drum(28.6, y - 2, 11, 20, .8, .8, K, 8); drum(28.6, y - 2, 20, 21.2, 5, 4.4, G, 24); drum(10, y + 1, 16, 20.4, 3.8, 3.8, Rd, 20); drum(10, y + 1, 20.4, 21, 3.5, 3.5, plain('#fff4e0', .6), 20); cyl((10, y + 1, 11), (10, y + 1, 16), .8, .8, K, 6)
    drum(6.4, y0 - 6.4, 3, 3.6, 3.6, 3.4, K, 20); drum(6.4, y0 - 6.4, 3.4, 6, 2.2, 2.4, K, 20); drum(6.4, y0 - 6.4, 6, 6.2, 1.8, 1.8, G, 16)
    lit(0, y0 + 4, 36, 2200, '#ffc070', 3)
    P = [V((cos(a) * r, cy + sin(a) * r * k - 1.4, zt - 4)) for a in [pi + (i + .5) / 8 * tau for i in range(4)]]; bulbs(P, 4, ('#ffd25c', '#ff8ab8', '#7af0e0', '#ffb04a'), 4, 1.5)
    bed(-33, -13, 3, 9, ('#ff8ab0', '#ffd23c', '#ffffff', '#b08aff'), 1, 5); bed(13, 33, 3, 9, ('#ffd23c', '#ffffff', '#ff8ab0'), 3, 5); bed(-46, -36, 13, 5, ('#ffd23c', '#ffffff'), 4, 5); bed(36, 46, 13, 5, ('#b08aff', '#ffffff'), 6, 5)


def greenhouse(v):
    """A glass house that is always summer inside."""
    Fr = plain('#e8f0e6', .5, .2); Fd = plain('#8fb0a4', .5, .2); B = brick('#a85a48', '#b8a8a4', 1.8, 20); S = plain('#9a96b0', .85); K = plain('#2a1c24', .8); Te = plain('#c8693f', .7); rnd = random.Random(80); W = wood('#a8784e', 'x', seed=560)
    g = N('pane'); g.set('Base Color', rgb('#bff0d8')); g.set('Roughness', .1); g.set('Alpha', .24); g.set('Emission Color', rgb('#ffe9a0')); g.set('Emission Strength', .5); Gl = g.m
    x0, x1, yb = -40, 40, 24; box(x0 - 1, x1 + 1, 0, yb, 0, 7, B, .3); box(x0 - 2, x1 + 2, -1.4, yb + 1, 6.6, 8.6, S, .5); box(x0, x1, yb - 1, yb, 8, 34, glow('#e8c860', .55), 0); box(x0 + 1, x1 - 1, 2, yb - 1, 8.4, 9, plain('#5a4030', .9), 0)
    # Plants first, then the glass in front of them.
    Ls = [leaf('#2f8a48', '#9fe070', 18), leaf('#1f7a5a', '#6fd89a', 19), leaf('#5a8a30', '#d0e870', 20)]
    for i, (x, h, r) in enumerate(((-33, 24, 5.4), (-24, 17, 5), (-15, 27, 6), (15, 25, 6), (24, 18, 5), (33, 26, 5.4))): cyl((x, 12, 8), (x, 12, h), .9, .6, plain('#7a5a38', .8), 8); drum(x, 11, 8.6, 13, 2.6, 3.4, Te, 16); leaves([(x, 11, h, r, r * .8), (x - 2, 10, h - 5, r * .8, r * .6), (x + 2, 10, h - 6, r * .7, r * .6)], 170, 3.6, Ls[i % 3], i, .5)
    for x, z, c in ((-33, 25, '#ff7ab0'), (-30, 20, '#ff7ab0'), (-13, 27, '#ffd23c'), (-18, 22, '#ffd23c'), (14, 28, '#ff8a4a'), (18, 23, '#ff8a4a'), (33, 27, '#e08aff'), (29, 20, '#e08aff'), (24, 18, '#ffffff'), (-24, 17, '#ffffff')): ball((x, 5.6, z), (1.8, 1.2, 1.8), glow(c, .55), 2)
    for x in (-27, 27): cyl((x, 9, 44), (x, 9, 36), .3, .3, K, 5); ball((x, 8, 34.6), (2.2, 2, 2.4), glow('#ffe08a', 2), 3); lit(x, 6, 31, 700, '#ffdc8a', 1)
    lit(0, 6, 30, 500, '#ffdc8a', 1)
    zr, ze = 53, 34; quad = lambda a, b, c, d: mesh([a, b, c, d], [(0, 1, 2, 3)], Gl, False)
    quad((x0, 0, 8), (x1, 0, 8), (x1, 0, ze), (x0, 0, ze)); quad((x0, -1, ze), (x1, -1, ze), (x1, 13, zr), (x0, 13, zr)); sheet(lambda s, t: V((x0 + (x1 - x0) * s, 13 + 9 * t, zr - 16 * t)), 1, 1, plain('#6a8f7a', .4))
    n = 8
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; m = Fr
        if i != 4: box(x - .8, x + .8, -1, .6, 8, ze, m, .2)
        beam((x, -1.6, ze), (x, 13, zr), 1.6, 1.4, m, .2)
    box(x0 - 1, x1 + 1, -2, .6, ze - 1, ze + 1.2, Fr, .3); box(x0, -8, -.9, .4, 20.4, 21.6, Fr, .1); box(8, x1, -.9, .4, 20.4, 21.6, Fr, .1); beam((x0, 5.6, (ze + zr) / 2 + .6), (x1, 5.6, (ze + zr) / 2 + .6), 1.2, 1.2, Fr, 0); box(x0 - 1.4, x1 + 1.4, 11.6, 14.4, zr - .4, zr + 2, Fr, .5); [cyl((x0 + 5 + i * 10, 13, zr + 2), (x0 + 5 + i * 10, 13, zr + 6), 1, .2, Fr, 6) for i in range(8)]
    with at(-10 + 0, 0, 0): beam((10, -2, ze + 1), (10, -2, ze + 1.2), 1, 1, Fr, 0)
    # The door in the middle under a small gable, one pane of the roof open.
    box(-8.6, 8.6, -4.6, 1, 0, 8.6, B, .3); steps(-7, 7, -4.4, 2, S, 2.4, 2.8); box(-8.4, 8.4, -3.8, .6, 7, 9, S, .4); [box(s * 7.6 - 1, s * 7.6 + 1, -4.4, .4, 8.4, 31, Fr, .3) for s in (-1, 1)]; pane(0, 8.6, 13.4, 22, -3.4, ('#d8e070', '#f0e88a', '#fff2b0'), .9); box(-.7, .7, -4.4, -3.4, 8.6, 31, Fr, .1); box(-6.8, 6.8, -4.4, -3.4, 18, 19.2, Fr, .1); prism([(-9.6, 30), (9.6, 30), (0, 38.6)], -4.6, 2, Fr, .3); prism([(-6, 31.2), (6, 31.2), (0, 36.6)], -5, -4.4, glow('#ffe890', .95), 0); ball((1.9, -4.8, 16), .9, plain('#f0b850', .3, .8), 2); ball((0, -3, 40), 1.6, Fr, 2)
    tube([V((22, 9, 30)), V((22, 7, 46)), V((25, 6, 58)), V((23, 6, 66))], 1.5, plain('#7a5a38', .8), 10); leaves([(24, 6, 64, 9, 6), (17, 5, 57, 6.4, 4.4), (32, 5, 58, 6.4, 4.4), (25, 2, 53, 7, 3.4)], 420, 3.8, Ls[1], 9, .4); [ball((x, y, z), (2, 1.8, 2.2), glow('#ff9a3c', .7), 3) for x, y, z in ((19, 0, 53), (27, -1, 51.4), (30, 1, 59), (22, 1, 64), (34, 1, 55))]
    for x, z, ry in ((12, 41, .5), (36, 42, -.6)): beam((x, .6, z), (x + ry * 9, -2, z + 7), 1, 5, Fr, 0)
    # Pots, a can, a cart full of seedlings.
    for x, y, r, c in ((-36, -4, 3.4, '#ff8ab0'), (-29, -5, 2.8, '#ffd23c'), (-21.6, -4, 3.2, '#ffffff')): drum(x, y, 0, r * 1.7, r * .74, r, Te, 18); drum(x, y, r * 1.4, r * 1.75, r * 1.1, r * 1.1, Te, 18); leaves([(x, y, r * 2.4, r * 1.1, r)], 60, 2.6, Ls[0], 3, .4); [ball((x + dx * r, y - r * .8, r * 2.7 + dz), 1.2, plain(c, .5), 2) for dx, dz in ((-.6, .4), (.1, 1.6), (.7, 0))]
    box(16, 34, -8, -1, 4, 8, W, .4); [cyl((x, -8.4, 3), (x, -8, 3), 3, 3, K, 20) for x in (20, 30)]; [ball((18 + i * 3.6, -4.6, 9), (1.8, 1.8, 1.8), plain(('#6cb254', '#9fd05a')[i % 2], .8), 2) for i in range(5)]
    for x, y, q in ((-46, 4, 1), (46, 5, 2)): tuft(x, y, 7, plain('#6cae54', .8), q)


def footbridge(red):
    """An arched foot bridge from left to right. DECK says where one walks."""
    n = 40; L = 37; up = lambda x: 1.2 + 6.4 * (1 - (x / L) ** 2); y0, y1 = 3, 23; S = plain('#8783a0', .85); G = plain('#f0b850', .28, .8)
    W = [wood(c, 'y', seed=570 + i + red * 5) for i, c in enumerate((('#a87c54', '#96693f', '#b88c62'), ('#c89a68', '#b8864f', '#d8ac7c'))[red])]; P = plain('#cf3a30', .3) if red else wood('#7a4f36', 'z', seed=580); P2 = plain('#a52430', .4) if red else wood('#8a5a3e', 'x', seed=581); K = plain('#2a2338', .5); M = plain('#5f9a58', .9); rnd = random.Random(90 + red)
    for i in range(19): a, b = -L + i * 2 * L / 19, -L + (i + 1) * 2 * L / 19; m = (a + b) / 2; o = box(a + .16, b - .16, y0 - 1 + rnd.uniform(-.3, .3), y1 + 1, -1.2, 0, wood('#e8c490', 'y', seed=590) if i in ((6, 7, 12), (13,))[red] else W[rnd.randrange(3)], .25); o.matrix_world = Matrix.Translation((m, 0, up(m))) @ Matrix.Rotation(math.atan(2 * 6.4 * m / L ** 2), 4, 'Y') @ Matrix.Translation((-m, 0, 0))
    for y in (y0 - .4, y1 + .4): prism([(-L + i * 2 * L / n, up(-L + i * 2 * L / n) - 4.4 - (0 if 6 < i < 34 else -1.6)) for i in range(n + 1)] + [(L - i * 2 * L / n, up(L - i * 2 * L / n) - .6) for i in range(n + 1)], y - 1, y + 1, P2, .2)
    for x in (-18, 18): [cyl((x, y, -3), (x, y, up(x)), 1.6, 1.5, P, 12) for y in (y0, y1)]
    for y, h in ((y0 - .4, 9), (y1 + .4, 10)):
        for i, x in enumerate((-36, -18, 0, 18, 36)):
            z = up(min(L, abs(x))); cyl((x, y, z - 2), (x, y, z + h + (2.4 if abs(x) > 30 else 0)), 1.5, 1.4, P, 12)
            if red: drum(x, y, z + h + (2 if abs(x) > 30 else -.4), z + h + (4 if abs(x) > 30 else 1), 1.9, 1.8, K, 14); ball((x, y, z + h + (5.4 if abs(x) > 30 else 2)), 1.7, G, 2)
            else: ball((x, y, z + h + (2.4 if abs(x) > 30 else 0)), 1.7, P, 2)
        tube([V((-36 + i * 72 / 24, y, up(-36 + i * 72 / 24) + h - 1.6)) for i in range(25)], 1.15, P2 if red else W[2], 8)
        if red: tube([V((-36 + i * 72 / 24, y, up(-36 + i * 72 / 24) + h - 5.2)) for i in range(25)], .8, P2, 8)
        else:
            for a, b in ((-36, -18), (-18, 0), (0, 18), (18, 36)): cyl((a, y, up(a) + 1), (b, y, up(b) + h - 2.4), .7, .7, P2, 8)
    for s in (-1, 1): box(s * 38 - 3, s * 38 + 3, y0 - 2, y1 + 2, -1, 1.6, S, .6); [rock((s * (38 + (q % 2) * 2), y0 - 2 + q * 8, .8), (3, 2.6, 2.2), S, q + 5 * s, .2) for q in range(4)]; ball((s * 38, y0 - 3, .6), (3, 1.6, 1.2), M, 2)
    x = -36
    if red: chochin(x + 3.4, y0 - 1.6, up(36) + 11, .7)
    else: lantern(x + 3.4, y0 - 1.4, up(36) + 11.4, .95)


def bridge(v): footbridge(0)
def redbridge(v): footbridge(1)


PROPS = {
    'w_icefactory': (icefactory, range(1), 230, 170, 100, 148),
    'w_bathhouse': (bathhouse, range(1), 214, 142, 98, 122),
    'w_eargate': (eargate, range(1), 122, 104, 54, 92),
    'w_teahouse': (teahouse, range(1), 94, 88, 41, 78),
    'w_crypt': (crypt, range(1), 116, 108, 50, 92),
    'w_chapel': (chapel, range(1), 124, 140, 52, 126),
    'w_watertower': (watertower, range(1), 98, 144, 46, 130),
    'w_skateshop': (skateshop, range(1), 122, 94, 54, 80),
    'w_windmill': (windmill, range(1), 116, 152, 48, 140),
    'w_sails': (sails, range(12), 130, 130, 65, 65),
    'w_barn': (barn, range(1), 158, 134, 66, 118),
    'w_silo': (silo, range(1), 56, 118, 23, 108),
    'w_farmhouse': (farmhouse, range(1), 126, 104, 54, 84),
    'w_lighthouse': (lighthouse, range(1), 92, 200, 40, 180),
    'w_wreck': (wreck, range(1), 200, 122, 94, 104),
    'w_beachbar': (beachbar, range(1), 124, 90, 56, 70),
    'w_stilthut': (stilthut, range(3), 102, 108, 47, 94),
    'w_witchhut': (witchhut, range(1), 134, 176, 54, 164),
    'w_cabin': (cabin, range(2), 106, 114, 46, 98),
    'w_house': (house, range(4), 104, 110, 44, 94),
    'w_pavilion': (pavilion, range(1), 116, 128, 50, 114),
    'w_greenhouse': (greenhouse, range(1), 108, 88, 48, 72),
    'w_bridgeh': (bridge, range(1), 92, 62, 43, 50),
    'w_redbridge': (redbridge, range(1), 92, 64, 43, 52),
}

# What pack.py should know: enough tones for many materials, and a shadow that ends before the picture does. The sails keep one grid, or they would tremble.
SHRINK = {
    'w_icefactory': {'colors': 60, 'reach': 150}, 'w_bathhouse': {'colors': 56, 'reach': 135}, 'w_eargate': {'colors': 44, 'reach': 76}, 'w_teahouse': {'colors': 48, 'reach': 60}, 'w_crypt': {'colors': 48, 'reach': 76},
    'w_chapel': {'colors': 48, 'reach': 82}, 'w_watertower': {'colors': 52, 'reach': 62}, 'w_skateshop': {'colors': 56, 'reach': 80}, 'w_windmill': {'colors': 52, 'reach': 78}, 'w_sails': {'colors': 24, 'dark': 0, 'phase': (0, 0)},
    'w_barn': {'colors': 52, 'reach': 108}, 'w_silo': {'colors': 44, 'reach': 38}, 'w_farmhouse': {'colors': 56, 'reach': 84}, 'w_lighthouse': {'colors': 52, 'reach': 60}, 'w_wreck': {'colors': 56, 'reach': 124}, 'w_beachbar': {'colors': 56, 'reach': 78},
    'w_stilthut': {'colors': 52, 'reach': 66}, 'w_witchhut': {'colors': 56, 'reach': 92}, 'w_cabin': {'colors': 52, 'reach': 70}, 'w_house': {'colors': 56, 'reach': 70}, 'w_pavilion': {'colors': 56, 'reach': 86}, 'w_greenhouse': {'colors': 56, 'reach': 70},
    'w_bridgeh': {'colors': 32, 'reach': 56}, 'w_redbridge': {'colors': 36, 'reach': 56},
}

# What blocks the way: [width, depth] in pixels, the box lies above the anchor line (y - depth .. y). Kept low, so that one can walk behind everything.
FOOT = {
    'w_icefactory': [190, 26],    # door x -40; the frozen fall reaches 18 px in front of the line (x 4 .. 58)
    'w_bathhouse': [172, 30],     # door x 0, steps down to y +12
    'w_eargate': 0,               # one walks through the middle: 44 px free (x -22 .. 22). The posts stand at x -31 and 31, the stone lamps at x -46 and 46: block two boxes [30, 8] centred on x -37 and 37
    'w_teahouse': [68, 28],       # the way in is at x 0
    'w_crypt': [88, 26],          # iron door x 0
    'w_chapel': [74, 26],         # door x 0
    'w_watertower': [56, 24],     # ladder x 23, the long brush x -33
    'w_skateshop': [96, 22],      # counter x -14
    'w_windmill': [58, 34],       # door x 0
    'w_sails': 0,
    'w_barn': [100, 30],          # door x 0, 26 px wide
    'w_silo': [30, 18],           # hatch x -5
    'w_farmhouse': [90, 26],      # door x 5, steps down to y +10
    'w_lighthouse': [74, 28],     # door of the tower x -3, door of the hut x 25
    'w_wreck': [166, 28],         # lit cabin x 36 .. 75
    'w_beachbar': [80, 24],       # counter x -31 .. 40, three stools of its own at x -18, 3, 24 (y +14)
    'w_stilthut': [66, 26],       # ladder x -1 / -6 / -6, its foot at y +9
    'w_witchhut': [76, 26],       # door x -3
    'w_cabin': [70, 24],          # door x -1
    'w_cabin:1': [66, 24],        # door x -9
    'w_house': [66, 24],          # doors x 0 / -13 / 9 / -12
    'w_pavilion': [82, 46],       # steps x 0
    'w_greenhouse': [84, 24],     # door x 0
    'w_bridgeh': 0, 'w_redbridge': 0,    # DECK: x -37 .. 37, y -23 .. -3; it rises 6 px in the middle: lift(x) = 1 + 5.4 * (1 - (x / 37) ** 2)
}
