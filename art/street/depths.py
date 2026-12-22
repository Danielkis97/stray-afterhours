"""What stands in the rooms of the Depths: the camp, bones and candles, treasure, brood, glowing mushrooms, pipes and idols.
Dressing only: nothing here is solid, gfx/divedress decides where it goes."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone

U = 1 / KZ; tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector
BONE = lambda: plain('#e4dabc', .55)


def quad(pts, mat, thick=.35):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); o = obj('quad', bm, mat); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = thick; return o


def tube(pts, r, mat, seg=10):
    for a, b in zip(pts, pts[1:]): cyl(a, b, r, r, mat, seg); ball(b, r, mat, 2)


def flame(p, s=1.):
    ball(p + V((0, 0, s * .9)), (s * .55, s * .55, s * 1.25), glow('#ffb03a', 2.4), 2); ball(p + V((0, -.1, s * .6)), (s * .3, s * .4, s * .6), glow('#fff2b0', 3.4), 2)


def candle(x, y, z, h, r=.9):
    w = plain('#efe4c4', .4); cyl((x, y, z), (x, y, z + h), r * 1.1, r, w, 12); ball((x + r * .7, y - r * .5, z + h * .55), (r * .35, r * .35, h * .3), w, 2); flame(V((x, y, z + h + .2)), r * 1.15)


def skull(x, y, z, s=1., a=0., b=None):
    b = b or BONE(); K = plain('#120c14', .9); L0 = set(bpy.data.objects)
    ball((0, 0, 0), (2.6, 2.8, 2.5), b); box(-1.5, 1.5, -2.7, .4, -3.2, -1, b, .6)
    for q in (-1, 1): ball((q * 1.1, -2.35, -.1), (.85, .6, 1), K, 2); cyl((q * 1.6, .2, 1.4), (q * 2.5, .3, 4.1), 1.1, .15, b, 8)     # a cat's skull: stubs of ears
    ball((0, -2.75, -1.1), (.4, .4, .55), K, 2)
    for q in range(-2, 3): cyl((q * .55, -2.7, -2.9), (q * .55, -2.75, -3.8), .25, .12, b, 6)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(-.72, 4, 'X') @ Matrix.Scale(s, 4)     # looking up at the camera
    for o in bpy.data.objects:
        if o not in L0: o.matrix_world = M @ o.matrix_world


def bone(a, b, r=.6):
    m = BONE(); a, b = V(a), V(b); d = (b - a).normalized(); s = d.cross(V((0, 0, 1))).normalized() if abs(d.z) < .9 else V((1, 0, 0)); cyl(a, b, r, r, m, 10)
    for p in (a, b): [ball(p + s * q * r, r * 1.35, m, 2) for q in (-1, 1)]


def fire(v):
    rnd = random.Random(2); W = wood('#6a4630', 'x', seed=1); W2 = wood('#3a2824', 'x', seed=2); S = [stone(c, seed=i) for i, c in enumerate(('#77728a', '#5e5a72', '#8a8296'))]
    for i in range(11): t = i / 11 * tau; ball((cos(t) * 13, sin(t) * 10, 1.3), (2.6 + rnd.random(), 2.2, 2 + rnd.random()), S[i % 3], 2)
    ball((0, 0, .1), (10, 7.6, .7), plain('#1a1216', .95)); [ball((cos(t) * rnd.random() * 7, sin(t) * rnd.random() * 5, .8), (1.3, 1.1, .7), glow(('#ff5a1a', '#ffa03a')[i % 2], 1.6), 2) for i, t in enumerate(rnd.random() * tau for _ in range(12))]
    for i in range(6): t = i / 6 * tau + .3; cyl((cos(t) * 9.5, sin(t) * 7.5, 1.2), (cos(t) * -.8, sin(t) * -.8, 8.6), 1.6, 1.3, (W, W2)[i % 2], 9)


def tent(v):
    C, D = (('#a8483c', '#e0b050'), ('#3f6f7c', '#c8b890'))[v]; T = plain(C, .85); P = wood('#7a5a3a', 'z'); h = 26; w = 21; d = 15
    for s in (-1, 1): quad([(0, -d, h), (0, d, h), (s * w, d, 0), (s * w, -d, 0)], T, .5); cyl((s * 2.2, -d - .6, h + 3), (-s * w * .82, -d - .6, 0), .8, .8, P, 9)
    quad([(0, d, h), (w, d, 0), (-w, d, 0)], T); [quad([(s * .8, -d + .4, h - 1), (s * w * .96, -d + .4, 0), (s * w * .52, -d - 2.4, .3), (s * 2.4, -d + .2, h * .52)], T, .4) for s in (-1, 1)]
    quad([(-w * .9, d - .6, .4), (w * .9, d - .6, .4), (0, d - .6, h - 1.4)], plain('#5a2a1a', .9)); ball((3, 2, 15), (1.7, 1.7, 2.2), glow('#ffd27a', 2.6), 2); cyl((3, 2, 17), (3, 2, 20), .3, .3, plain('#20202a'), 6)
    for y0 in (-9, 3): quad([(w * .42, y0, h * .58 + .5), (w * .42, y0 + 7, h * .58 + .5), (w * .75, y0 + 7, h * .25 + .5), (w * .75, y0, h * .25 + .5)], plain(D, .85), .4)      # patches
    ball((-4, -6, 1.6), (9, 5.4, 1.9), plain(D, .8)); ball((-10, -6, 3), (3.4, 4, 2), plain('#efe6d2', .8)); [cyl((s * w, y, .4), (s * (w + 5), y - 1, 0), .3, .3, plain('#d8ccb0'), 6) for s in (-1, 1) for y in (-12, 10)]


def bed(v):
    A, B = (('#4a5f9c', '#8fa4d8'), ('#6a7a3c', '#b8c070'), ('#8a4a7c', '#d890c0'))[v]; ball((1, 0, 1.6), (13, 6, 2.6), plain(A, .85)); ball((-1.5, -.6, 3), (9, 5.4, 1.9), plain(B, .85)); ball((-11.5, 0, 2.6), (4, 5, 2.4), plain('#efe6d2', .85))
    for x in (-5, 0, 5): tube([V((x, -5.9, 1.6)), V((x, -3, 4.3)), V((x, 2, 4.5)), V((x, 5.6, 2))], .35, plain(A, .7), 6)
    if v == 0: tube([V((13, -6, 1)), V((15, -7, 1.2))], 1.2, plain('#c8ccd8', .3, .7))
    elif v == 1: box(11, 16, -9, -5, 0, 4, plain('#b8402e', .5)); box(11.6, 15.4, -8.6, -5.4, 4, 4.5, plain('#f0e6c8', .5))
    else: cyl((14, -6, 0), (14, -6, 3.6), 1.9, 1.9, plain('#e8e2d0', .3), 16)


def crates(v):
    W = wood('#9a7048', 'x', seed=v); W2 = wood('#7a543a', 'x', seed=5); K = plain('#3a3c48', .4, .6)
    def crate(x, y, z, s, h, m):
        box(x - s, x + s, y - s * .8, y + s * .8, z, z + h, m, .5)
        for q in (z + .8, z + h - 1.2): box(x - s - .5, x + s + .5, y - s * .8 - .5, y + s * .8 + .5, q, q + 1.6, W2, .3)
        for q in (-1, 1): box(x + q * s * .8 - .9, x + q * s * .8 + .9, y - s * .8 - .7, y - s * .8, z, z + h, W2, .3)
    if v == 0: crate(-7, 2, 0, 8, 12, W); crate(8, 0, 0, 6.5, 10, W); crate(-3, 2, 12, 6.5, 10, W); lx, lz = 8, 10
    else: crate(0, 0, 0, 9, 13, W); cyl((12, -3, 0), (12, -3, 11), 4.6, 4.6, painted('#3f7a8a', .4, seed=2), 24, .5); [cyl((12, -3, z), (12, -3, z + 1), 5, 5, K, 24) for z in (2, 8)]; lx, lz = -2, 13
    cyl((lx, -1, lz), (lx, -1, lz + 1.2), 2.5, 2.3, K, 14); cyl((lx, -1, lz + 1.2), (lx, -1, lz + 5.4), 1.7, 1.7, glow('#ffc85a', 2.4), 14); cyl((lx, -1, lz + 5.4), (lx, -1, lz + 7), 2.4, .8, K, 14); [cyl((lx + q * 2, -1.4, lz + 1), (lx + q * 2, -1.4, lz + 5.6), .25, .25, K, 5) for q in (-1, 1)]


def bones(v):
    rnd = random.Random(v + 4)
    for i in range(7 if v else 5): t = rnd.random() * tau; r = rnd.random() * 11; x, y = cos(t) * r, sin(t) * r * .6; u = rnd.random() * tau; L = 3 + rnd.random() * 2.5; z = .7 + max(0, 4 - r * .5) * (.3 + rnd.random() * .5); bone((x - cos(u) * L, y - sin(u) * L * .7, z), (x + cos(u) * L, y + sin(u) * L * .7, z + rnd.random() * 1.6), .8)
    for i in range(4): tube([V((-13 + i * 3.4, 7, 0)), V((-13.4 + i * 3.4, 5, 6 - abs(i - 1.5) * .5)), V((-12.6 + i * 3.4, 1, 7 - abs(i - 1.5) * .6)), V((-11.6 + i * 3.4, -2, 3.6))], .7, BONE(), 8)      # a ribcage
    skull(8, -3, 4, 1.7, -.3); skull(-6 if v else -3, -7, 3, 1.25, .35)
    if v: skull(1, 1, 9, 1.4, .1); candle(14, 3, 0, 5, 1.2)


def totem(v):
    W = wood('#6a4a34', 'z'); cyl((0, 0, 0), (0, 0, 40), 1.6, 1.3, W, 10); cyl((-9, 0, 28), (9, 0, 30), 1.1, 1.1, W, 9); skull(0, -2, 38, 2.3); skull(-9.4, -1.6, 25, 1.4, .25); skull(9.6, -1.6, 27, 1.4, -.25)
    R = plain(('#b8302e', '#7a3ac0')[v], .8)
    for x, z, l in ((-4.5, 28.4, 12), (4.8, 29, 15), (0, 32, 9)): quad([(x - 1.8, -1.8, z), (x + 1.8, -1.8, z), (x + 1.4, -2.4, z - l), (x, -2.6, z - l + 2), (x - 1.6, -2.4, z - l - 1)], R, .3)
    for i in range(7): t = i / 7 * tau; ball((cos(t) * 5, sin(t) * 4, 1), (2.4, 2, 1.8), stone('#6a657c', seed=i % 3), 2)
    for x, y, h in ((-9, -4, 6), (-6, -7, 3.6), (8, -5, 5), (11, -2, 7)): candle(x, y, 0, h)


def gold(v):
    rnd = random.Random(v + 9); G = plain('#ffc83a', .22, .55); G2 = plain('#e89a20', .28, .55); R = 15 if v == 0 else 11; H = 9 if v == 0 else 6
    ball((0, 0, 0), (R, R * .68, H), G2, 4)
    for i in range(230 if v == 0 else 150):
        t = rnd.random() * tau; r = rnd.random() ** .6; x, y = cos(t) * r * R * 1.08, sin(t) * r * R * .74; z = H * math.sqrt(max(0, 1 - r * r)) + .1; n = V((x * .05 + rnd.uniform(-.35, .35), y * .07 + rnd.uniform(-.35, .35), 1)).normalized(); p = V((x, y, z)); cyl(p, p + n * .55, 1.25, 1.25, G if i % 3 else G2, 12)
    for x, y, c in ((-6, -5, '#ff3a5a'), (5, -6, '#3ad8ff'), (1, -3, '#6aff7a'), (9, -2, '#c86aff')): z = H * math.sqrt(max(0, 1 - (x / R) ** 2 - (y / R / .68) ** 2)) + 1.2; o = ball((x, y, z), (1.7, 1.5, 1.5), plain(c, .06), 1); ball((x - .5, y - 1.3, z + .7), .35, glow('#ffffff', 2), 1)
    if v == 0: cyl((-2, 1, 8.4), (-2, 1, 11), 1, 1, G, 10); cyl((-2, 1, 11), (-2, 1, 15.4), 1.6, 3.4, G, 18); cyl((-2, 1, 15.2), (-2, 1, 15.5), 2.8, 2.8, plain('#7a3a0a', .6), 18); [cyl((8 + cos(t) * 3.4, 2 + sin(t) * 3.4, 6), (8 + cos(t) * 3.8, 2 + sin(t) * 3.8, 10.4), 1, .1, G, 6) for t in (i / 7 * tau for i in range(7))]; cyl((8, 2, 5), (8, 2, 7), 3.8, 3.8, G, 20)


def brood(v):
    rnd = random.Random(v + 21); S = plain('#8a5a3a', .2); G = plain('#8fd84a', .1)
    for i in range(8): t = i / 8 * tau + .2; r = 12 + rnd.random() * 5; tube([V((cos(t) * 4, sin(t) * 3, 2.4)), V((cos(t) * r * .6, sin(t) * r * .42, 1.5)), V((cos(t) * r, sin(t) * r * .62, .5))], 1.1, S, 7)
    for x, y, r in (((-5, 0, 4), (4.6, -2, 4.6), (0, 4, 3.6), (9.6, 3, 2.8)), ((0, 0, 5), (-7.6, -2, 3.2), (7, 2, 3)))[v]: ball((x, y, r), (r, r * .9, r * 1.3), glow(('#e8861e', '#ffac34')[int(r) % 2], .42)); ball((x + .5, y - r * .8, r * .9), (r * .4, .5, r * .5), plain('#5a1408', .5), 2); ball((x - r * .35, y - r * .78, r * 1.7), (r * .18, .3, r * .24), glow('#fff6d0', 2.2), 2); [ball((x + cos(q) * r * .85, y + sin(q) * r * .7, .9), (1.5, 1.2, 1), G, 2) for q in (3.6, 4.6, 5.6)]


def shroom(v):
    C, D = (('#4af0e0', '#1a8a98'), ('#c07aff', '#5a2aa8'), ('#a8ff5a', '#3a8a2a'))[v]; rnd = random.Random(v + 30); st = plain('#d8d4e0', .5)
    for x, y, h, r in ((-1, 2, 17, 6.4), (-8, -1, 10, 4.4), (7, 0, 12, 4.8), (2, -4, 6, 3), (-4, -5, 4, 2.2), (11, -4, 4.6, 2.4)):
        l = rnd.uniform(-1.5, 1.5); cyl((x, y, 0), (x + l, y, h), r * .3, r * .2, st, 10); o = ball((x + l, y, h), (r, r, r * .62), plain(D, .3)); ball((x + l, y, h - .1), (r * .93, r * .93, r * .2), glow(C, 1.3)); [ball((x + l + cos(t) * r * .55, y + sin(t) * r * .55, h + r * .46), (r * .16, r * .16, r * .12), glow(C, 2.2), 2) for t in (rnd.random() * tau for _ in range(5))]; ball((x + l - r * .2, y - r * .3, h + r * .58), (r * .2, r * .2, r * .1), glow('#ffffff', 1.6), 2)
    ball((0, -1, .2), (13, 6.6, 1), plain('#2f4a34', .9))


def pipe(v):
    I = painted(('#6d7f88', '#8a6a52')[v], .55, .8, .4, seed=v); K = glow('#04050a', 0); G = plain('#6fd84a', .1); z = 15; cyl((0, 10, z), (0, -5, z), 9.4, 9.4, I, 36, .5); cyl((0, -5, z), (0, -7.4, z), 11, 11, I, 36, .6); cyl((0, -7.3, z), (0, -7.6, z), 8.2, 8.2, K, 36)
    for i in range(10): t = i / 10 * tau; ball((cos(t) * 9.8, -7.5, z + sin(t) * 9.8), .8, plain('#b8bcc8', .3, .7), 2)
    if v == 0: box(-5, 5, -8.6, -7.4, 3, 9, G, 1.6); [ball((x, -8.6, 2.6 - (x % 3) * .5), (1.7, 1, 3), G, 2) for x in (-3.4, 0, 3.2)]; ball((0, -11, .3), (12, 5.6, .8), G); ball((-3, -13, .9), (2, 1, .4), glow('#d8ff8a', 1.4), 2)
    else: [cyl((x, -8, z - 8), (x, -8, z + 8), .7, .7, plain('#5a5e6c', .4, .6), 8) for x in (-4.4, 0, 4.4)]; [ball((x, -8.4, z + 1.5), (1, .4, .9), glow('#ffd23a', 2.2), 2) for x in (-2.6, 1.6)]


def idol(v):
    """A stone cat with a bowl of fire, older than the city: whole or broken."""
    S = stone('#8f8aa6', seed=1); D = stone('#6a6580', seed=2); M = plain('#4a7a4a', .9); box(-13, 13, -9, 9, 0, 6, D, .8); box(-11, 11, -7.6, 7.6, 6, 10, S, .7)
    ball((0, 1, 21), (8.4, 7, 12), S, 4); ball((0, -3, 16), (6.4, 5, 8), S); [ball((s * 6.4, -2, 13.6), (3.6, 6, 4), S) for s in (-1, 1)]; [cyl((s * 3.4, -6, 11), (s * 3.2, -5, 25), 2.3, 2.6, S, 16) for s in (-1, 1)]; [ball((s * 3.4, -7.6, 11.4), (2.6, 3, 1.8), S, 2) for s in (-1, 1)]
    tube([V((8, 5, 12)), V((13, 3, 14)), V((14, 1, 20)), V((11.6, 0, 24))], 1.7, S)
    if v == 0:
        ball((0, -2, 38), (7.8, 6.8, 6.8), S, 4); [cyl((s * 4.8, -1, 42), (s * 6.8, -.6, 51), 3.4, .3, S, 12) for s in (-1, 1)]; ball((0, -8, 36), (3, 2.2, 2.2), S); [ball((s * 3.1, -8.1, 39.4), (1.7, .7, 1.3), glow('#5affc8', 2.4), 2) for s in (-1, 1)]; ball((0, -10, 37.2), (.8, .5, .6), D, 2); cyl((0, -3, 31), (0, -3, 33), 6.8, 6.4, plain('#d8a83a', .3, .5), 26); ball((0, -9.4, 30.4), (1.9, 1.2, 1.9), glow('#5affc8', 1.4), 2)
    else: cyl((0, 0, 31), (1, 0, 34), 5, 4.4, D, 11); ball((17, -9, 5), (6.8, 6, 5.8), S, 3); cyl((19, -9, 9), (22, -9, 15), 3, .3, S, 12); ball((15, -14.4, 6), (1.4, .7, 1.1), plain('#1a1622', .9), 2)
    for x, y, z, r in ((-10, -8.4, 6, 2.6), (9, -8.6, 9, 2), (-7, -3, 27, 2.2), (5, -5, 29, 1.6)): ball((x, y, z), (r, r * .5, r * .9), M, 2)
    ball((-9, -12, 1), (2, 2, 1.3), D, 1); ball((4, -13, .8), (1.5, 1.4, 1), D, 1)


def brazier(v):
    K = painted('#4a4e60', .3, .6, .4, .3); B = plain('#d8a040', .3, .5)
    for t in (.5, 2.6, 4.7): cyl((cos(t) * 7, sin(t) * 5, 0), (cos(t) * 3, sin(t) * 2, 15), .9, .9, K, 8)
    cyl((0, 0, 12), (0, 0, 21), 3.4, 9, K, 28, .4); cyl((0, 0, 20.4), (0, 0, 22), 9.8, 9.8, B, 28, .5); cyl((0, 0, 22), (0, 0, 22.1), 7.4, 7.4, glow('#0a0608', 0), 28); rnd = random.Random(1)
    for i in range(20): t = rnd.random() * tau; r = 6 * rnd.random() ** .5; m = glow(('#ff7a1a', '#ffb04a')[i % 2], 1.1) if i % 3 == 0 else plain('#241a1e', .95); ball((cos(t) * r, sin(t) * r, 22.2), (1.7, 1.5, 1), m, 1)


def rubble(v):
    rnd = random.Random(v + 50); S = [stone(c, seed=i) for i, c in enumerate(('#7d778c', '#625d74', '#938c9e'))]
    for i in range(12): t = rnd.random() * tau; r = rnd.random() * 11; s = 2 + rnd.random() * 3 - r * .08; x, y = cos(t) * r, sin(t) * r * .6; o = box(-s, s, -s * .7, s * .7, 0, s * 1.2, S[i % 3], .5); o.matrix_world = Matrix.Translation((x, y, 0 if r > 5 else 2.5)) @ Matrix.Rotation(rnd.random() * 3, 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'X')
    if v: cyl((-9, 3, 1), (7, -2, 11), 1, 1, plain('#7a4a34', .7, .3), 8); cyl((-3, 5, 0), (4, 3, 13), .8, .8, plain('#7a4a34', .7, .3), 8)


def ringof(R, k, r, mat, z=0., n=44):
    """A ring lying on the floor, squashed like everything round down here."""
    p = [V((cos(i / n * tau) * R, sin(i / n * tau) * R * k, z)) for i in range(n + 1)]; tube(p, r, mat, 9)


def burrow(v):
    """The way the rats go: a hole in heaped earth, shored up with stolen boards."""
    rnd = random.Random(v + 70); E = [plain(c, .95) for c in ('#6a4e34', '#553c28', '#7e6040')]; W = wood('#9a7448', seed=v); K = glow('#030204', 0)
    cyl((0, 0, .2), (0, 0, .9), 12.6, 12.2, K, 40).scale = (1, .72, 1); ball((0, 2.4, .3), (11, 6, 1.4), plain('#1c120c', 1), 3)
    for i in range(120): t = rnd.random() * tau; q = 12.8 + abs(rnd.gauss(0, 1)) * 3.4; r = max(.8, 3.4 - (q - 13) * .3) * rnd.uniform(.6, 1.1); ball((cos(t) * q, sin(t) * q * .74, r * .4), (r, r * .9, r * .8), E[i % 3], 2)
    for t, l in ((.5, 13), (2.3, 15), (3.6, 11), (5.4, 12)): x, y = cos(t) * 12.4, sin(t) * 9.4; o = box(-l / 2, l / 2, -1.7, 1.7, 0, 1.3, W, .3); o.matrix_world = Matrix.Translation((x, y, 3.2)) @ Matrix.Rotation(t + pi / 2 + rnd.uniform(-.25, .25), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.2, .2), 4, 'Y')
    for x, y in ((-3.2, 1), (2, .4)): ball((x, y, 1.6), (.9, .6, .5), glow('#ffd23a', 1.6), 2)
    skull(16, -8, 2.6, .8, .5); bone(V((-19, -7, 1)), V((-12, -11, 1)), .8)


def vent(v):
    """A manhole of the old mains: a riveted ring, bars, and the heat under them."""
    I = painted('#5c6674', .5, .7, .4, .5, seed=4); C = painted('#b0683c', .3, .6, .35, .6, seed=6); cyl((0, 0, -.4), (0, 0, .3), 17, 17, glow('#ff5a1a', .55), 48).scale = (1, .76, 1)
    ringof(18.6, .76, 2.5, I, .8); ringof(15.6, .76, 1., C, 1.6)
    for x in range(-14, 15, 4): h = math.sqrt(max(0, 1 - (x / 16.4) ** 2)) * 16.4 * .76; box(x - 1.1, x + 1.1, -h, h, .4, 1.9, I, .4)
    box(-15.6, 15.6, -1.4, 1.4, 1.2, 2.5, I, .4)
    for i in range(12): t = i / 12 * tau; ball((cos(t) * 18.6, sin(t) * 18.6 * .76, 3), (1.1, 1, .8), plain('#aab2be', .3, .8), 2)


def plug(v):
    """The plughole of the bath house: brass, a cross, and the dark that everything runs into."""
    B = plain('#c89a4a', .22, .9); T = plain('#5c9a8c', .15); W = plain('#d8e8dc', .2); cyl((0, 0, -.2), (0, 0, .2), 21, 21, glow('#020a0a', 0), 56).scale = (1, .76, 1)
    for i in range(40): t = i / 40 * tau; o = box(-1.7, 1.7, -2.4, 2.4, 0, 1.2, T if i % 2 else W, .4); o.matrix_world = Matrix.Translation((cos(t) * 25.4, sin(t) * 25.4 * .76, 0)) @ Matrix.Rotation(math.atan2(sin(t) * .76, cos(t)) + pi / 2, 4, 'Z')
    ringof(21, .76, 2.4, B, .9); ringof(9, .76, 1.3, B, .5)
    for t in (.4, .4 + pi / 2, .4 + pi, .4 + 1.5 * pi): cyl((cos(t) * 9, sin(t) * 9 * .76, .6), (cos(t) * 20, sin(t) * 20 * .76, .9), 1.4, 1.6, B, 12)
    for i in range(12): t = i / 12 * tau + .1; ball((cos(t) * 21, sin(t) * 21 * .76, 3), .9, plain('#fff0c8', .2, .6), 2)


PROPS = {'t_burrow': (burrow, range(1), 60, 46, 30, 24), 't_vent': (vent, range(1), 48, 40, 24, 21), 't_plug': (plug, range(1), 62, 50, 31, 25),
         'd_fire': (fire, range(1), 36, 30, 18, 20), 'd_tent': (tent, range(2), 74, 62, 33, 44), 'd_bed': (bed, range(3), 40, 24, 20, 14), 'd_crates': (crates, range(2), 52, 40, 20, 31), 'd_bones': (bones, range(2), 46, 34, 21, 22),
         'd_totem': (totem, range(2), 72, 58, 19, 49), 'd_gold': (gold, range(2), 42, 36, 21, 24), 'd_brood': (brood, range(2), 44, 34, 22, 22), 'd_shroom': (shroom, range(3), 46, 34, 18, 26), 'd_pipe': (pipe, range(2), 50, 48, 17, 28),
         'd_idol': (idol, range(2), 86, 74, 22, 58), 'd_brazier': (brazier, range(1), 44, 40, 14, 31), 'd_rubble': (rubble, range(2), 36, 32, 18, 22)}
