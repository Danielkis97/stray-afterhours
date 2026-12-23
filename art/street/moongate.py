"""The Moon Gate of the Night Plaza: the way up into the city and the middle of the whole world. Two stone cats have sat here
longer than the town; their tails meet over the door and hold the moon. People look after them: one wears a knitted scarf,
there are candles, flowers and a bowl of fish on the steps. The game draws the night behind the ring (gfx/moongate.ts):
the opening is an ellipse, 33 px wide and 36 px high to each side of a point 62 px above the anchor."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from kit import *
from roof import stone

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin


def sculpt(parts, mat, voxel=1.1, smooth=6):
    """Many round pieces melted into one body, like clay: a real sculpture instead of a pile of balls."""
    bm = bmesh.new()
    for o in parts:
        me = o.data; t = bmesh.new(); t.from_mesh(me); t.transform(o.matrix_world); tmp = bpy.data.meshes.new('t'); t.to_mesh(tmp); t.free(); bm.from_mesh(tmp); bpy.data.meshes.remove(tmp); bpy.data.objects.remove(o, do_unlink=True)
    me = bpy.data.meshes.new('sculpt'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('sculpt', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth: s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    return o


def snake(pts, rad, mat, seg=14):
    """A round body along a line whose thickness changes."""
    P = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []; n = len(P)
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); a = d.cross(Vector((0, 1, 0))); a = a.normalized() if a.length > .01 else Vector((1, 0, 0)); b = d.cross(a).normalized(); r = rad[i] if isinstance(rad, (list, tuple)) else rad
        rings.append([bm.verts.new(p + a * cos(k / seg * tau) * r + b * sin(k / seg * tau) * r) for k in range(seg)])
    for q, w in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((q[k], q[(k + 1) % seg], w[(k + 1) % seg], w[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1]); return obj('snake', bm, mat, smooth=True)


def torus(c, r, t, mat, tilt=0., sy=1., n=36):
    return snake([(c[0] + cos(i / n * tau) * r, c[1] + sin(i / n * tau) * r * sy, c[2] + sin(i / n * tau) * tilt) for i in range(n + 1)], t, mat, 10)


def crescent(cx, cz, R, thick, way):
    """The outline of a new moon: two circles, the horns point towards `way`."""
    d = thick * .9; r = R - thick * .42; c = Vector((cos(way) * d, sin(way) * d)); h = math.acos((d * d + R * R - r * r) / (2 * d * R)); n = 20; q = math.acos((d * d + r * r - R * R) / (2 * d * r))
    out = [(cx + cos(way + h + i / n * (tau - 2 * h)) * R, cz + sin(way + h + i / n * (tau - 2 * h)) * R) for i in range(n + 1)]
    return out + [(cx + c.x + cos(way + (pi - q) * 1 + 0 + (1 - i / n) * (2 * q)) * r, cz + c.y + sin(way + (pi - q) + (1 - i / n) * (2 * q)) * r) for i in range(1, n)]


class Skin:
    """Draws on a finished sculpture: a line given from the front is laid onto its surface."""
    def __init__(self, o):
        bpy.context.view_layer.update(); self.t = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())

    def line(self, pts, w, mat, lift=.1, out=None):
        P = []
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(x1 - x0, z1 - z0) / 1.4))
            for i in range(n):
                t = i / n; hit = self.t.ray_cast(Vector((x0 + (x1 - x0) * t, -80, z0 + (z1 - z0) * t)), Vector((0, 1, 0)))
                if hit[0] is not None: P.append(hit[0] + hit[1] * lift)
        if len(P) > 2: out.append(snake(P, [w * (.35 + .65 * sin(pi * min(1, max(0, (i + .5) / len(P))))) for i in range(len(P))], mat, 8))


def gem(x, y, z, r, mat): return ball((x, y, z), (r, r * .6, r), mat, 2)


def cat(s, S1, S2, S3, Au, E, EL, K):
    """One guardian, sitting. s is -1 on the left, 1 on the right; both look a little towards whoever comes up the steps."""
    at = s * 61; a = []
    a += [ball((0, 9, 30), (17, 15, 27), S1), ball((0, 4, 47), (13.4, 12, 19), S1), ball((-10.5, 5, 13), (9.6, 13.6, 13), S1), ball((10.5, 5, 13), (9.6, 13.6, 13), S1)]
    a += [ball((-11.5, -7, 3.6), (5.4, 6.4, 3.8), S1), ball((11.5, -7, 3.6), (5.4, 6.4, 3.8), S1)]    # hind paws
    for q in (-1, 1): a += [cyl((q * 5.4, -6.5, 2), (q * 6, -3, 44), 4.7, 5.8, S1, 18), ball((q * 5.4, -9, 4), (5.4, 6, 4.4), S1)]
    a += [ball((0, 0, 64), (10.4, 9.6, 8), S1), ball((0, -3, 78), (16, 13.6, 13.4), S1), ball((-8.4, -8, 73.4), (7, 6.4, 6), S1), ball((8.4, -8, 73.4), (7, 6.4, 6), S1), ball((0, -14, 72.4), (5.6, 4.4, 4.2), S1), ball((0, 6, 60), (9, 9, 14), S1)]
    ears = [cyl((q * 9.4, -2, 85), (q * 12.6, 0, 103 - (4.5 if s > 0 and q > 0 else 0)), 7.4, .9 if not (s > 0 and q > 0) else 2.4, S1, 16) for q in (-1, 1)]
    B = sculpt(a + ears, S1, 1., 5); things = [B]; on = Skin(B)
    for q in (-1, 1):    # the tabby pattern, cut into the stone
        for x0, z0, x1, z1 in ((3, 91, 4.4, 85), (7.6, 89.4, 7.4, 84.4), (15.4, 82, 11.6, 80), (15.6, 77.6, 12.2, 76.6)): on.line([(q * x0, z0), (q * x1, z1)], .95, S2, 0, things)
        for i in range(6): z = 18 + i * 6.4; e = 17.2 - abs(i - 1.6) * 1.1; on.line([(q * e, z), (q * (e - 3.4), z + 2.4), (q * (e - 7.4 + (i % 2) * 1.6), z + 1.2)], 1.15, S2, 0, things)
        for i in range(4): z = 13 + i * 6.6; on.line([(q * 1.6, z + 1.4), (q * 5.4, z), (q * 10, z + 1.6)], .95, S2, 0, things)
    for i in range(5): z = 57 - i * 4.4; on.line([(-7 + i * .9, z + 1.6), (-3, z - 1.4), (0, z - 3.2), (3, z - 1.4), (7 - i * .9, z + 1.6)], .8, S3, .1, things)    # the ruff
    cracks = [[(-9, 90), (-6, 86), (-7.6, 82.6), (-11.6, 79)], [(9.6, 47), (6.4, 42), (8.8, 36), (4.6, 30), (6.8, 24)], [(8.8, 36), (13.6, 33.6)], [(-15.6, 26), (-10.6, 21.4), (-12.4, 15)]] if s < 0 else [[(12.6, 91), (10.6, 86.6), (13, 83)], [(-13.6, 40), (-9.4, 35.4), (-11.4, 29), (-7.4, 23)], [(-11.4, 29), (-15.8, 26.6)]]
    for c in cracks: on.line(c, .72, Au, .15, things)    # it broke once; they mended it with gold
    for q in (-1, 1):
        things.append(cyl((q * 9.6, -6.4, 87.5), (q * 12, -3.4, 98), 4.2, .6, S2, 12))
        things += [ball((q * 6.7, -14.6, 79.2), (3.9, 2., 2.9), E, 3), ball((q * 6.7, -16.2, 79.4), (.9, .8, 2.5), K, 2), ball((q * 5.6, -16.5, 80.6), (.9, .5, .8), EL, 2)]
        for i in range(3): things.append(snake([(q * 6.4, -17, 72.6 - i * 1.6), (q * 14, -15.4, 73.8 - i * 2.6), (q * 21, -11, 74.6 - i * 4)], [.42, .34, .2], Au, 6))
        for i in range(3): things.append(box(q * 5.4 - 3.1 + i * 2.6, q * 5.4 - 2.3 + i * 2.6, -15.2, -13.4, 1.8, 5.4, S2, .2))    # toes
        things.append(snake([(q * (17.6 - abs(i - 4) * .9), -1.4 - i * 1.1, 8 + i * 3.8) for i in range(7)], [.5 + .5 * sin(i / 6 * pi) for i in range(7)], S2, 6))    # the line of the haunch
    things += [ball((0, -18.2, 74.4), (1.9, 1.4, 1.5), Au, 2), snake([(-3.2, -17.6, 70.8), (-1.6, -18, 69.8), (0, -18.2, 71.6), (1.6, -18, 69.8), (3.2, -17.6, 70.8)], .5, K, 6)]
    things.append(prism(crescent(0, 89.6, 4, 2.6, pi / 2), -14.6, -10.4, Au, .15))    # the crescent on the brow
    if s < 0:    # the old collar with its bell
        things += [torus((0, -1, 60.4), 11.6, 1.7, Au, -1.6, .98), ball((0, -13.4, 56), 3.5, Au, 3), box(-3.4, 3.4, -17.2, -15.4, 55.4, 56.2, K, 0), ball((0, -16.4, 53.6), .8, K, 2)]
    else:    # somebody was worried about the cold: a knitted scarf, one end hanging down
        R = [plain('#d8443e', .95), plain('#f2e2c0', .95)]; things += [torus((0, -1, 60.6), 11.9, 3.3, R[0], -1.8, .98), torus((0, -1, 64.2), 11, 2.6, R[0], -1.2, .98)]
        for i in range(7): z = 57 - i * 4.4; things.append(box(3.4 + i * .3, 10.4 + i * .3, -15.6 + i * .3, -13 + i * .5, z - 4.4, z, R[i % 2], .7))
        for i in range(4): things.append(cyl((6 + i * 1.7, -13.4, 26.6), (6 + i * 1.8, -13.6, 23), .5, .3, R[0], 6))
    M = Matrix.Translation((at, 3, 8)) @ Matrix.Rotation(-s * .3, 4, 'Z')
    for o in things: o.matrix_world = M @ o.matrix_world


def moongate(v):
    S1 = stone('#9a92bc', seed=1); S2 = stone('#6f688e', seed=2); S3 = stone('#837ba6', seed=5); Au = plain('#e0b04a', .28, .85); K = plain('#030208', 1.); E = glow('#ffc84a', 1.5); EL = glow('#fff6d0', 1.6); V = glow('#c88aff', 1.5); P = glow('#ff6ae0', 1.5)
    rnd = random.Random(4)
    # Three broad steps, worn in the middle, laid from single slabs.
    for i, (rx, ry, z0, z1) in enumerate(((88, 27, 0, 3.4), (80, 20.5, 3.4, 7), (45, 15, 7, 14))):
        n = (13, 11, 7)[i]; cy = 13
        for k in range(n):
            a0 = pi + k / n * pi + .012; a1 = pi + (k + 1) / n * pi - .012; m = (S2, S3, S1)[(k + i) % 3] if i < 2 else (S1, S3)[k % 2]
            bm = bmesh.new(); ring = [(cos(a0 + (a1 - a0) * j / 5) * rx, cy + sin(a0 + (a1 - a0) * j / 5) * ry * (1 if j in (0, 5) else 1)) for j in range(6)] + [(cos(a1) * rx * .3, cy + 1), (cos(a0) * rx * .3, cy + 1)]; h = z1 - rnd.random() * .5
            lo = [bm.verts.new((x, y, z0)) for x, y in ring]; hi = [bm.verts.new((x, y, h)) for x, y in ring]; bm.faces.new(lo[::-1]); bm.faces.new(hi)
            for j in range(len(ring)): bm.faces.new((lo[j], lo[(j + 1) % len(ring)], hi[(j + 1) % len(ring)], hi[j]))
            obj('slab', bm, m, .7)
        box(-rx, rx, cy - .5, 26, z0, z1 - .4, S2, .8)
    # The ring: two tails. Each begins at its cat, runs along the floor, climbs and meets the other over the door.
    cz = 62; rx, rz = 41, 51; disc = [(cos(i / 60 * tau) * (rx - 2), cz + sin(i / 60 * tau) * (rz - 2)) for i in range(60)]; prism(disc, 14, 15, K, 0)
    for s in (-1, 1):
        pts, rad = [], []; N = 74
        for i in range(8): t = i / 8; pts.append((s * (62 - t * 24), 20 - t * 10 - sin(t * pi) * 2, 16 + sin(t * pi * .5) * 6)); rad.append(5 + t * 2.6)
        for i in range(N + 1):
            t = i / N; a = -pi * .245 + t * pi * .775; q = 1 + max(0, t - .93) * 1.9; pts.append((s * cos(a) * rx * q, 10 - max(0, t - .86) * 34 * (1 if s < 0 else -.1), cz + sin(a) * rz * q)); rad.append(7.6 - 2.9 * t ** 2.2 if t < .97 else 4.7 - (t - .97) * 90)
        cutat = [0, 8] + [8 + round(N * k / 8) for k in range(1, 9)]
        for j, (a, b) in enumerate(zip(cutat, cutat[1:])): snake(pts[a:b + 1], [r * (1 if (b - a) > 2 else 1) for r in rad[a:b + 1]], (S1, S3, S2)[j % 3], 18)
        for j, c in enumerate(cutat[1:-1]):    # gold rings between the stones, a rune of light on each
            q = Vector(pts[c]); d = (Vector(pts[min(len(pts) - 1, c + 1)]) - Vector(pts[c - 1])).normalized(); r = rad[c]; cyl(q - d * 1.5, q + d * 1.5, r + 1.1, r + 1.1, Au, 26, .3); gem(q.x, q.y - r - 1.2, q.z, 1.9, V if j % 2 else P)
        # carved fur lines on the stones
        for c in range(12, len(pts) - 6, 4):
            if min(abs(c - k) for k in cutat) < 2: continue
            q = Vector(pts[c]); d = (Vector(pts[c + 1]) - Vector(pts[c - 1])).normalized(); w = d.cross(Vector((0, 1, 0))).normalized(); r = rad[c]; snake([q + w * r * .62 * u + Vector((0, -r * (1 - abs(u) * .34) - .1, 0)) - d * (1 - abs(u)) * 2.6 for u in (-1, -.5, 0, .5, 1)], .42, S2, 6)
    # The moon they hold.
    prism(crescent(0, 128.5, 16.5, 9.4, pi * .36), -6.4, -1.2, glow('#ffcf62', .78), .9); prism(crescent(-.3, 128.2, 18.2, 11.2, pi * .36), -1.8, 1.6, Au, .5); cyl((0, 2, 111), (0, -1, 116), 5.4, 3.6, Au, 18, .4)
    # The stone over the threshold, with the name of the place.
    box(-36, 36, -5.4, 5, 7, 18, S2, 1.2); box(-33, 33, -6.4, -5, 8.6, 16.6, plain('#1c1430', .5), .5); box(-37.4, 37.4, -6, 6, 17.4, 19.6, S1, .7)
    for x in (-37, 37): cyl((x, -2, 7), (x, -2, 21), 3.6, 3.2, S1, 14); ball((x, -2, 23.4), 3.2, V, 3); torus((x, -2, 21), 3.4, .7, Au)
    for q in (-1, 1): cat(q, S1, S2, S3, Au, E, EL, K)
    # What people leave here.
    W = plain('#f6ecd2', .5); F = glow('#ffcf6a', 1.7)
    for x, y, z, h in ((-41, -7.6, 3.4, 6), (-37.4, -9.4, 3.4, 4), (-44.4, -8.6, 3.4, 3), (40, -9, 3.4, 5), (43.4, -7.8, 3.4, 3), (-22, -11.4, 3.4, 2.6), (31, -11, 3.4, 2.4)): cyl((x, y, z), (x, y, z + h), 1.7, 1.55, W, 12); ball((x, y, z + h + 1.9), (1.1, 1.1, 1.9), F, 2)
    cyl((21, -11.6, 3.4), (21, -11.6, 6.2), 3.4, 5.2, plain('#4a86c8', .3), 18, .3)
    for i, c in enumerate(('#ff9a5a', '#9ac4f4', '#ffb46a')): ball((19 + i * 2, -11.8 + (i % 2) * 1.2, 6.9), (2.9, 1., 1.1), plain(c, .35), 2)
    for x, y, c in ((-33, -10.4, '#ff8ac0'), (-30.4, -11.4, '#ffe07a'), (-34.8, -11.6, '#f4f0ff'), (-28, -10.6, '#ff8ac0'), (35, -10.4, '#a8c8ff'), (37, -12, '#ffe07a'), (-31.6, -12.6, '#a8c8ff')):
        cyl((x, y, 3), (x + .6, y - .4, 8), .5, .4, plain('#4a8a44', .8), 6); ball((x + .6, y - .6, 9), (2.6, 2., 2.2), plain(c, .8), 2); ball((x + .6, y - 2.4, 9.3), .95, plain('#ffd25c', .7), 1)
    L = leaf('#2f6a3c', '#6aa84e', 3); leaves([(-82, 15, 7, 7, 6), (-78, 18, 15, 5, 7), (-84, 9, 4, 5, 3)], 420, 3.2, L, 5); leaves([(83, 15, 6, 6, 5), (80, 19, 12, 4, 5)], 280, 3.2, L, 8)
    leaves([(-46, 16, 40, 3.4, 9), (-44, 15, 58, 2.6, 7)], 200, 2.8, L, 11)


PROPS = {'portal': (moongate, range(1), 184, 176, 92, 146)}
