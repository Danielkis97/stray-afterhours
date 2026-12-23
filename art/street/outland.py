"""What people and strays left in the outer regions: graves, ramps, beach things, the witch's corner, snow toys and camp gear.

Origin: middle of the footprint. The foot of everything settles into the ground (moss and grass, sand, snow), nothing carries letters."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone
from depths import tube, quad, skull, bone

tau, pi, cos, sin, sqrt = math.tau, math.pi, math.cos, math.sin, math.sqrt; V = Vector
INK = '#1a1526'


# --- helpers -------------------------------------------------------------------------------------------------------
class put:
    """with put(x, y, z, rz, rx, ry, k): what is built inside is scaled, turned (y, x, z) and moved as one piece."""
    def __init__(self, x=0., y=0., z=0., rz=0., rx=0., ry=0., k=1.):
        k = k if isinstance(k, tuple) else (k, k, k)
        self.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Diagonal((*k, 1))

    def __enter__(self): self.old = {o.name for o in bpy.data.objects}

    def __exit__(self, *a):
        for o in bpy.data.objects:
            if o.name in self.old or o.type != 'MESH': continue
            o.data.transform(self.M)
            if self.M.determinant() < 0: o.data.flip_normals()


def ell(cx, cz, rx, rz, n=26, a0=0., a1=tau):
    """Points of an ellipse (or a piece of one) for prism profiles."""
    m = n if a1 - a0 > 6.2 else n - 1
    return [(cx + cos(a0 + (a1 - a0) * i / m) * rx, cz + sin(a0 + (a1 - a0) * i / m) * rz) for i in range(n)]


def slab(w, z0, h, y0, y1, mat, r=None, x=0., bevel=.7):
    """A headstone: straight sides, a round top."""
    r = w if r is None else r
    return prism([(x - w, z0), (x + w, z0)] + ell(x, h - r, w, r, 17, 0, pi), y0, y1, mat, bevel)


def heartpts(x, z, s): return [(x + s * .078 * 16 * sin(t) ** 3, z + s * .078 * 1.15 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in (i / 30 * tau for i in range(30))]


def deco(pts, y, mat, t=.5): return prism(pts, y - t, y, mat, 0)


def pawmark(x, y, z, s, mat, t=.5):
    deco(ell(x, z, 2.7 * s, 2.7 * s), y, mat, t)
    for dx, dz in ((-3.5, 2.9), (-1.25, 5), (1.25, 5), (3.5, 2.9)): deco(ell(x + dx * s, z + dz * s, 1.12 * s, 1.5 * s, 14), y, mat, t)


def tuft(x, y, s=1., seed=0, c='#5a9a56', c2='#3c7048', n=5, z=0.):
    """A few fat blades of grass, so they survive the step down to pixels."""
    rnd = random.Random(seed * 13 + n)
    for i in range(n):
        a = (i / max(1, n - 1) - .5) * 2; h = s * (5.4 - abs(a) * 1.6 + rnd.uniform(-.8, .8))
        cyl((x + a * 1.5 * s, y + rnd.uniform(-.5, .5), z - .4), (x + a * 3.2 * s, y + rnd.uniform(-1.2, .4), z + h), .95 * s, .2, plain((c, c2)[i % 2], .85), 6)


def moss(pts, c='#5a8a4e'):
    for x, y, z, r in pts: ball((x, y, z), (r, r * .6, r * .8), plain(c, .95), 2)


def pebbles(pts, c='#77728c'):
    for i, (x, y, r) in enumerate(pts): ball((x, y, r * .35), (r, r * .85, r * .75), stone(c, seed=i % 3), 2)


def flame(x, y, z, s=1., c='#ffa02e', hot='#fff0a8'):
    ball((x, y, z + 2.2 * s), (1.6 * s, 1.3 * s, 2.7 * s), glow(c, 1.5), 2); cyl((x, y, z + 3 * s), (x + .3 * s, y, z + 6.6 * s), 1.4 * s, .1, glow(c, 1.5), 8); ball((x, y - 1.2 * s, z + 2 * s), (.9 * s, .6 * s, 1.5 * s), glow(hot, 1.6), 2)


def ice(a='#86c8f0', b='#e8f8ff', seed=0):
    key = ('ice', a, b, seed)
    if key in MATS: return MATS[key]
    g = N('ice'); c = g.mix(g.step(g.noise(.32 + seed * .01, 4), .36, .66), rgb(a), rgb(b)); c = g.mix(g.mul(g.step(g.ao(1.6), .9, .3), .55), c, rgb('#2a62a8')); c = g.mix(g.mul(g.step(g.ao(.7, True), .75, .3), .7), c, (1, 1, 1))
    g.set('Base Color', c); g.set('Roughness', .1); g.set('Coat Weight', .6); g.set('Emission Color', rgb('#4aa0e8')); g.set('Emission Strength', .07); MATS[key] = g.m; return g.m


def lit(col, at, reach, power=1., warm='#ffc870'):
    """Cloth with a lamp behind it: brightest next to the lamp at `at`, dark at `reach`."""
    key = ('lit', col, at, reach, power)
    if key in MATS: return MATS[key]
    g = N('lit'); c = rgb(col); w = rgb(warm); b = g.mix(g.step(g.noise(.4, 4), .3, .75), shade(c, .8), tuple(min(1, x * 1.12) for x in c))
    b = g.mix(g.mul(g.step(g.ao(1.8), .9, .3), .5), b, shade(c, .25)); g.set('Base Color', b); g.set('Roughness', .85)
    d = g.n('ShaderNodeVectorMath', operation='DISTANCE'); g.link(g.co, d.inputs[0]); d.inputs[1].default_value = at
    g.set('Emission Color', tuple(min(1, x * .75 + y * .3) for x, y in zip(c, w))); g.set('Emission Strength', g.mul(g.step(d.outputs['Value'], reach, reach * .12), power)); MATS[key] = g.m; return g.m


SNOW = lambda: plain('#e2ecff', .55)
SAND = lambda: plain('#a8926a', .95)     # the game's own sand (terrain.ts): a dune melts into the beach, pack.py leaves its outline away (SHRINK, 'bare')
FLOOR = lambda: plain('#a2b2d2', .8)     # and its snow
IRON = lambda s=0: painted('#727ca4', .2, .35, .35, .25, seed=300 + s)


# --- Nine Lives Cemetery -------------------------------------------------------------------------------------------
def tomb(v):
    A = stone('#a29cba', seed=1); B = stone('#7f7a98', seed=2); C = stone('#8b97b0', seed=3); D = stone('#6a6e8c', seed=4); W = stone('#b0a498', seed=5); K = plain('#383150', .9); G = plain('#e0b048', .3, .8)
    if v == 0:      # the paw slab
        box(-9, 9, -3.4, 4, 0, 3.2, B, .7); slab(7.2, 3, 25, -1.6, 2.6, A, 6.4); moss([(-7.4, -3, 2.6, 1.8), (6, -3.6, .8, 1.6)]); tuft(8.4, -3.6, .8, 1)
    elif v == 1:    # a bone on a post
        box(-7, 7, -3.4, 3.6, 0, 3.4, B, .7); frustum((-4.6, 4.6, -2, 2.4), 3, (-3.6, 3.6, -1.6, 2), 18, W, .7); cyl((-6, 0, 21.4), (6, 0, 21.4), 2.7, 2.7, W, 20)
        for s in (-1, 1): [ball((s * 7.4, 0, 21.4 + q * 2.9), (2.9, 2.5, 3), W, 3) for q in (-1, 1)]
        tuft(-7, -3.4, .85, 2); moss([(4, -3.6, 2.4, 1.8)])
    elif v == 2:    # a small cat that still waits
        box(-7.4, 7.4, -4.4, 4.6, 0, 5, B, .8); box(-6.4, 6.4, -3.6, 4, 4.6, 6.4, C, .5); ball((0, 1, 12), (5, 3.8, 7), C, 4); [cyl((s * 2, -2.6, 6), (s * 1.8, -1.4, 13), 1.7, 1.6, C, 12) for s in (-1, 1)]; [ball((s * 2.1, -3.2, 7), (1.9, 1.7, 1.2), C, 2) for s in (-1, 1)]
        ball((0, -.6, 21.4), (5, 3.8, 4), C, 4); [cyl((s * 3, 0, 23.4), (s * 4, .2, 28.6), 2.3, .25, C, 10) for s in (-1, 1)]; [box(s * 2.2 - 1.1, s * 2.2 + 1.1, -4.6, -3, 21, 22, K, .2) for s in (-1, 1)]; ball((0, -4.3, 19.8), (.8, .5, .6), K, 2)
        tube([V((4, 2, 8)), V((7, 0, 8)), V((7, -3, 7.6)), V((4, -4.2, 7.4))], 1.3, C); tuft(-7.4, -4.6, .8, 3)
    elif v == 3:    # somebody's fish
        box(-8, 8, -3.8, 4, 0, 4, B, .8); box(-5.6, 5.6, -2.8, 3, 4, 7, D, .6); T = stone('#86aab0', seed=6); ball((-1.4, 0, 16), (7.6, 2.8, 6.4), T, 4); prism([(4, 16), (10.6, 23), (9, 16), (10.6, 9)], -1.2, 1.4, T, .5); prism([(-4, 21), (3, 21), (4.4, 25.6), (0, 24.6)], -.9, 1, T, .4)
        ball((-5, -2.4, 17.4), (1.4, .9, 1.6), K, 2); [tube([V((-1 + i * 3, -2.7 + i * .3, 19 - i)), V((.2 + i * 3, -2.9 + i * .4, 16)), V((-1 + i * 3, -2.7 + i * .3, 13 + i))], .5, K, 6) for i in range(2)]; tuft(7.6, -4, .8, 4); moss([(-7, -3.6, 3, 1.8)])
    elif v == 4:    # broken: the round top leans against its own stump
        box(-9, 7, -3, 4, 0, 3, B, .7); prism([(-7.4, 2.6), (5.2, 2.6), (5.2, 8), (2.6, 11), (.6, 9.4), (-2, 14.4), (-4.4, 12.8), (-7.4, 17)], -1.4, 2.8, A, .5)
        with put(6.6, -4.6, .6, 0, -.3, .62): slab(6.2, 0, 12.6, -1.5, 1.7, A, 6); deco([(-3, 5.4), (3, 5.4), (3, 7), (-3, 7)], -1.5, K, .4); deco([(-1.9, 2), (1.9, 2), (1.9, 3.4), (-1.9, 3.4)], -1.5, K, .4)
        tuft(-8, -3.4, .9, 5); tuft(12, -5, .7, 6, n=4); pebbles([(-2.4, -5, 1.5), (-5, -4.4, 1)])
    elif v == 5:    # leaning
        with put(-1, 0, -1.6, 0, 0, .26): slab(6.4, 0, 25, -1.8, 2.4, D, 6.4); tube([V((-6, -2, 9)), V((-3.4, -2.1, 7.6)), V((-1.4, -2.1, 9)), V((.8, -2.1, 6.4))], .45, K, 5)
        ball((0, -1.6, 0), (8, 3.6, 1.8), plain('#4c3c42', .95), 3); tuft(-7, -2, 1.1, 7); tuft(6, -3.4, .8, 8)
    elif v == 6:    # two who belonged together
        box(-10, 10, -3, 4, 0, 2.8, B, .7)
        with put(-4.8, 0, 2, 0, 0, .06): slab(4.6, 0, 20.6, -1.6, 2.2, A, 4.6)
        with put(5, 0, 2, 0, 0, -.06): slab(4.2, 0, 16, -1.4, 2.4, W, 4.2)
        tuft(-9.6, -3, .7, 9); moss([(8.6, -3, 2, 1.8), (0, -3.4, 1.6, 1.6)])
    elif v == 7:    # the moss has it
        box(-8.6, 8.6, -3, 4, 0, 3, D, .7); slab(7, 3, 24, -1.6, 2.6, C, 5.6); M, M2 = '#5f9650', '#477a46'
        moss([(-5, 0, 21.4, 3), (-1.4, .4, 23.6, 3.2), (3, .4, 22.6, 3), (6.2, .4, 19, 2.4), (-6.4, -1.6, 17, 2), (-5.8, -1.8, 13.4, 1.5), (6.4, -1.4, 14.6, 1.6)], M); moss([(-3, -1.4, 20.4, 2), (1, -1.4, 21, 2.2), (4.4, -1.4, 18.6, 1.6), (-7.8, -3, 3, 2.4), (-3, -3.4, 2.4, 2), (7.8, -3.2, 2.6, 2.2)], M2)
        tuft(-8, -4, 1, 10); tuft(8, -4, .9, 11); [ball((x, -2.2, z), (1.2, .7, 1.4), plain('#f2b4d4', .6), 2) for x, z in ((-6.4, 14.6), (5.4, 20.4), (3.4, 4.4))]; deco(ell(.6, 11, 2.6, 3.6), -1.6, K, .4)
    elif v == 8:    # an obelisk for somebody small
        box(-8, 8, -4.4, 4.6, 0, 3, D, .7); box(-6.2, 6.2, -3.4, 3.6, 3, 6, B, .6); frustum((-4.4, 4.4, -2.6, 2.8), 6, (-2.8, 2.8, -1.6, 1.8), 25, C, .5); frustum((-3, 3, -1.8, 2), 25, (-.2, .2, -.1, .3), 29.6, A, .2); deco(ell(0, 12, 2.5, 3), -2.2, G, .7); ball((0, -3, 12), (1, .4, 1.2), K, 2); tuft(7.4, -4.8, .85, 12); moss([(-6.4, -4, 2.6, 2)])
    else:           # the tiny one, with its ball
        slab(5, 0, 12.6, -1.4, 2, A, 5); ball((8, -2.6, 2), (2.6, 2.1, 2.1), plain('#e0484e', .3), 3); ball((7.4, -4.2, 2.8), (.8, .5, .7), plain('#ffd0c8', .3), 2); tuft(-6, -1.6, .8, 13)
        cyl((-3.6, -4.4, 0), (-3.2, -4.6, 4.4), .7, .6, plain('#4f8a50'), 6); [ball((-3.2 + cos(t) * 1.5, -5, 5.4 + sin(t) * 1.7), (1.1, .6, 1.2), plain('#fff4e8', .6), 2) for t in (i / 5 * tau for i in range(5))]; ball((-3.2, -5.6, 5.4), (1, .6, 1), plain('#ffc83a', .5), 2)


def candles(v):
    W = plain('#f4e8ca', .4); W2 = plain('#e2a8b4', .45); W3 = plain('#b8b0e0', .45); G = plain('#f0c050', .3, .15); S = stone('#6a6584', seed=2)
    def wax(x, y, h, m=W, r=1.7, z=0):
        h *= .78; cyl((x, y, z), (x, y, z + h), r * 1.1, r, m, 14, .2); ball((x - r * .8, y - r * .6, z + h * .6), (r * .4, r * .4, h * .28), m, 2); flame(x, y, z + h, .8)
    if v == 0: o = put(k=(1, .55, 1)); o.__enter__(); cyl((0, 1, 0), (0, 1, 1.6), 8, 7.4, S, 9, .3); o.__exit__(); wax(-4.6, .6, 4.6, W, z=1.2); wax(.4, 2, 9, W, z=1.2); wax(4.8, -.6, 3, W2, z=1.2)
    elif v == 1: wax(-7.2, 0, 3.6, W3); wax(-2.4, 2.4, 8.6); wax(2.6, 1, 5.2, W2); wax(7.4, 1.6, 7.4); [ball((x, y, .2), (2.8, 1.7, .7), m, 2) for x, y, m in ((-7, -.6, W3), (-2, 1.8, W), (3, .4, W2), (7.6, 1, W))]; wax(-1.6, -3.4, 1.8)
    elif v == 2:    # grave lights in coloured glass
        for x, y, h, c, c2 in ((-6, .6, 6, '#ff3a3a', '#ffd070'), (.4, 2, 9, '#ff9a2a', '#fff0a0'), (6.4, -.6, 5.4, '#ff3a3a', '#ffd070')): cyl((x, y, 0), (x, y, 1.2), 2.8, 2.6, G, 16); cyl((x, y, 1.2), (x, y, h), 2.3, 2.5, glow(c, .95), 16); ball((x, y - 2.2, h * .5 + .3), (1, .5, 1.7), glow(c2, 1.4), 2); cyl((x, y, h), (x, y, h + 1.4), 2.9, 2.2, G, 16); ball((x, y, h + 2), (1, .9, 1), G, 2)
    else:           # on a stone, with a saucer of milk
        box(-7.6, 1.6, -1.4, 4, 0, 3.6, S, .9); wax(-5, 1.4, 5.4, z=3.4); wax(-.8, 1.2, 2.8, W2, z=3.4)
        with put(6, -1.4, 0, k=(1, .72, 1)): cyl((0, 0, 0), (0, 0, 2.4), 2.6, 4.2, plain('#3f78cc', .3), 22, .2); cyl((0, 0, 2.3), (0, 0, 2.6), 3.2, 3.2, plain('#fffaf0', .3), 22)
        moss([(-7, -1.6, 1, 1.5)])


def spear(x, y, h, m): cyl((x, y, 1), (x, y, h), 1.05, 1.05, m, 8); cyl((x, y, h - 1), (x, y, h + .8), 1.7, 1.9, m, 8); cyl((x, y, h + .6), (x, y, h + 5.6), 1.9, .15, m, 8)


def catbar(x, y, h, m):
    cyl((x, y, 1), (x, y, h + 1), 1.05, 1.05, m, 8); ball((x, y, h + 2.4), (3.2, 1.6, 2.7), m, 2)
    for s in (-1, 1): prism([(x + s * .9, h + 3.6), (x + s * 3.2, h + 2.6), (x + s * 3, h + 8.4)][::s], y - .9, y + .9, m, .15)


def iron(v):
    """The cemetery fence: every other bar ends in a cat's head."""
    I = IRON(); S = stone('#7f7a98', seed=2); S2 = stone('#6a6584', seed=4); A = stone('#a29cba', seed=1)
    if v == 0:
        for i in range(-5, 6): box(i * 16 - 7.8, i * 16 + 7.8, -2.4, 2.4, 0, 3, (S, S2)[i % 2], .6)
        for i in range(-10, 10): (catbar if i % 2 else spear)(i * 8 + 4, 0, 25, I)
        for z in (6.4, 20): box(-90, 90, -.9, .9, z, z + 2, I, .3)
    elif v == 1:
        for y in (-8, 0): box(-2.6, 2.6, y + .1, y + 7.9, 0, 3, (S, S2)[y < 0], .5)
        for z in (6.4, 20): box(-1.3, 1.3, -8, 8, z, z + 2, I, .3)
        catbar(0, 4, 25, I); spear(0, -4, 25, I)
    elif v == 2:
        pillar(0, 28); tuft(-7, -5, .9, 21); moss([(5.4, -5, 3, 2), (-3.6, -4.2, 22, 1.8)])
    else:
        for s in (-1, 1):
            with put(s * 27): pillar(0, 31)
            with put(s * 21.4, 1.4, 0, pi / 2 + s * .55):    # the wings stand open, away from the viewer
                for i in range(4): x = 2 + i * 5.4; spear(x, 0, 22 + sin(i / 3 * pi) * 4, I)
                for z in (4, 18): box(0, 19.4, -.9, .9, z, z + 2, I, .3)
            tuft(s * 32, -5.4, .9, 22 + s)
        a = [V((cos(t) * 24, 0, 38 + sin(t) * 13)) for t in (pi - i / 20 * pi for i in range(21))]; b = [V((p.x * .82, 0, 38 + (p.z - 38) * .68)) for p in a]; tube(a, 1.25, I, 8); tube(b, 1., I, 8)
        for i in range(2, 19, 2): cyl(a[i], b[i], .8, .8, I, 6)
        with put(0, 0, -7): ball((0, -.4, 61.4), (5.4, 2.4, 4.8), I, 3); [prism([(s * 1.4, 64), (s * 5.4, 62.4), (s * 5.2, 71)][::s], -1.6, .8, I, .3) for s in (-1, 1)]; [ball((s * 2.3, -3, 61.6), (1.3, .5, 1.3), plain('#ffcf5a', .3), 2) for s in (-1, 1)]


def pillar(x, h):
    S = stone('#8b86a4', seed=2); D = stone('#6a6584', seed=4); A = stone('#a29cba', seed=1)
    box(x - 6.6, x + 6.6, -5, 5.6, 0, 4, D, .9)
    for i in range(3): z0, z1 = 4 + (h - 4) / 3 * i, 4 + (h - 4) / 3 * (i + 1); box(x - 5, x + 5, -3.8, 4.4, z0 + .15, z1 - .15, (S, D, S)[i], .7)
    box(x - 6.4, x + 6.4, -4.8, 5.4, h, h + 2.6, S, .7); cyl((x, .3, h + 2.6), (x, .3, h + 6.6), 3, 1.9, plain('#4a4562', .9), 16); ball((x, .3, h + 10), (4.7, 3.6, 3.7), stone('#c2bed6', seed=7), 4)


def catangel(v):
    """The stone cat with wings that watches over the nine rows."""
    S = stone('#cbc7de', wear=.8, seed=1); F = stone('#8d88a8', wear=.7, seed=7); F2 = stone('#a8a3c0', wear=.7, seed=8); D = stone('#7a7592', seed=2); D2 = stone('#625d7a', seed=4); K = plain('#383150', .9)
    box(-15, 15, -8, 8.6, 0, 4.4, D2, .9); box(-12, 12, -6.4, 7, 4.4, 12, D, .8); box(-13.2, 13.2, -7.2, 7.8, 11.4, 14, D, .7)
    for s in (-1, 1):       # two rows of feathers, the long ones behind
        for i in range(6): a = .3 + i * .27; L = 26 - i * 2.8; o = put(s * 5, 3.6 - i * .2, 32 - i * 1.4, 0, 0, s * a); o.__enter__(); ball((0, 0, L / 2), (2.7, 1.1, L / 2), F, 3); o.__exit__()
        for i in range(5): a = .42 + i * .31; L = 15.6 - i * 1.6; o = put(s * 5, 1.8 - i * .2, 32 - i * 1.4, 0, 0, s * a); o.__enter__(); ball((0, 0, L / 2), (2.5, 1.2, L / 2), F2, 3); o.__exit__()
    ball((0, 1, 23), (7.4, 5.4, 10), S, 4); ball((0, -1.6, 28), (5.4, 4.4, 7), S, 4); [ball((s * 5.6, -1.6, 17), (3.4, 4.6, 3.6), S, 3) for s in (-1, 1)]; [cyl((s * 2.6, -4.6, 14), (s * 2.6, -3.6, 28), 2.1, 2.3, S, 14) for s in (-1, 1)]; [ball((s * 2.7, -5.8, 15), (2.4, 2.4, 1.6), S, 2) for s in (-1, 1)]
    ball((0, -1.6, 40), (7, 5.4, 5.4), S, 4); [cyl((s * 4.2, -.8, 43), (s * 5.8, -.4, 51), 3, .3, S, 12) for s in (-1, 1)]; ball((0, -6.2, 38), (2.6, 1.4, 1.6), S, 3); ball((0, -7.8, 38.6), (1, .5, .8), K, 2)
    for s in (-1, 1): tube([V((s * 5, -6, 42)), V((s * 3.4, -6.6, 40.8)), V((s * 1.8, -6.6, 42))], .75, K, 6)
    tube([V((7, 2, 16)), V((11, -2, 15.6)), V((9, -6.6, 15.4)), V((5, -7.4, 15.4))], 1.5, S); tuft(-14.6, -7.6, 1, 31); tuft(14, -8, .85, 32); moss([(-11, -6.6, 13.6, 2.2), (-13.6, -7.6, 3.6, 2.4), (10.4, -7, 5, 2), (5.6, -1, 30, 1.6), (12, -8, 1, 2)])


def wreath(v):
    rnd = random.Random(40 + v); L = leaf('#2c5a44', '#5a9a5c') if v == 0 else leaf('#3a5a4c', '#7aa06a')
    with put(0, 0, 1.4, 0, .3, k=(1, .84, 1)):
        leaves([(cos(t) * 6, sin(t) * 5.4, 0, 2.4, 2) for t in (i / 14 * tau for i in range(14))], 420, 2.3, L, 7 + v)
        if v == 0:
            R = plain('#d23a48', .5); [ball((cos(t) * 6, sin(t) * 5.4 - .4, 2), (1.1, 1, 1.1), plain('#ff6a5a', .3), 2) for t in (.6, 1.5, 2.6, 3.5)]
            for s in (-1, 1): ball((s * 2.6, -5.6, 2.2), (2.3, 1.7, 1.4), R, 3); prism([(s * .4, 0), (s * 1.6, 0), (s * 4.4, -4.4), (s * 2, -4.8)], -6.6, -6, R, .1)
            ball((0, -6, 2.6), (1.3, 1.2, 1.2), plain('#ff8a7a', .4), 2)
        else: [(ball((cos(t) * 6, sin(t) * 5.4 - .3, 1.8), (1.8, 1.6, 1.3), plain(c, .6), 2), ball((cos(t) * 6, sin(t) * 5.4 - 1.2, 2.8), (.7, .6, .5), plain('#ffe08a', .5), 2)) for t, c in ((i / 7 * tau + .3, ('#f4f0ff', '#c89af0', '#f29ac0')[i % 3]) for i in range(7))]


def opengrave(v):
    """Somebody has been digging. A shovel, a heap, and a hole one had better walk round."""
    rnd = random.Random(8); E1 = plain('#6a4c40', .95); E2 = plain('#523a38', .95); W = wood('#a8743e', 'z', seed=3); S = plain('#c8d2e8', .35, .15)
    for z0, z1, c in ((0, -4, '#5c4038'), (-4, -8, '#38262c'), (-8, -16.6, '#120c18')): box(-15, 9, 6, 6.6, z1, z0, plain(c, 1.), 0)
    for i in range(44):    # the rim of thrown-up soil
        q = i / 44 * 4; k, f = int(q), q % 1 * 2 - 1; x, y = ((f * 12.6, -7.4), (12.4, f * 6.6), (-f * 12.6, 6.8), (-12.4, -f * 6.6))[k]; ball((x - 3, y, .4), (rnd.uniform(1.6, 2.6), rnd.uniform(1.2, 1.7), rnd.uniform(1, 1.9)), (E1, E2)[i % 2], 2)
    cut(ball((15.4, 2.4, 0), (7.4, 6.4, 8), E1, 4), box(-60, 60, -60, 60, -60, 0, E1, 0)); [ball((15.4 + cos(t) * 5.4, 1.4 + sin(t) * 4.4 - 1, rnd.uniform(1, 5)), rnd.uniform(1.2, 2.2), (E1, E2)[i % 2], 2) for i, t in enumerate(rnd.random() * tau for _ in range(22))]
    with put(16, -3.4, 7.4, 0, -.1, .2): cyl((0, 0, 0), (0, 0, 17), 1.15, 1.15, W, 10); cyl((-3, 0, 17.6), (3, 0, 17.6), 1.3, 1.3, W, 10); prism([(-3.6, 2.4), (3.6, 2.4), (3.4, -5), (0, -8), (-3.4, -5)], -.7, .7, S, .3); cyl((0, -.6, 0), (0, -.6, 5), 1.5, 1.4, S, 10)
    tuft(-16.4, -4, .9, 41); tuft(6.4, -9, .7, 42); pebbles([(-9, -10, 1.5), (-6, -10.6, 1)]); ball((-10, 7.6, 1.8), (1.7, 1.4, 1.5), plain('#e8dfc4', .5), 2)


def belltower(v):
    """The bell of the Nine Lives: a wooden frame, bronze, and a rope at the right height for a paw."""
    P = wood('#8a5c3c', 'z', seed=81); X = wood('#9c6a44', 'x', seed=82); D = wood('#5e3e30', 'x', seed=83); S = stone('#7f7a98', seed=2); B = plain('#e2a040', .3, .4); B2 = plain('#a4682a', .35, .4); K = plain('#1a1422', .8)
    for s in (-1, 1): box(s * 15 - 4, s * 15 + 4, -7, 8, 0, 4, S, .9); [cyl((s * 15.4, y, 3), (s * 12.4, y * .7, 62), 1.9, 1.7, P, 10) for y in (-5, 6)]; [box(s * 14 - 1.1, s * 14 + 1.1, -4.6, 5.4, z, z + 2.4, X, .3) for z in (12, 36)]
    for y in (-4.4, 5): box(-16, 16, y - 1.2, y + 1.2, 58, 61.6, X, .4)
    box(-15, 15, 4.6, 6.2, 22, 25, X, .4); [cyl((s * 13.6, -3.8, 47), (s * 5, -3.8, 58.4), 1.1, 1.1, D, 8) for s in (-1, 1)]; cyl((0, -5, 57), (0, 6, 57), 1.7, 1.7, D, 14)
    for s in (-1, 1):       # shingles
        for k in range(4):
            for i in range(5): x0 = s * (.6 + k * 5); x1 = s * (6.6 + k * 5); y = -8.6 + i * 3.6 + (k % 2) * .8; quad([(x0, y, 76 - k * 3.9 + .8), (x1, y, 72 - k * 3.9), (x1, y + 3.3, 72 - k * 3.9), (x0, y + 3.3, 76 - k * 3.9 + .8)], plain(('#5a4a74', '#6c5a88', '#4c3e64')[(i * 2 + k) % 3], .8), .8)
    cyl((0, -9, 77), (0, 9.4, 77), 1.4, 1.4, D, 10); prism([(-13, 62), (13, 62), (0, 73)], -5, -4.2, D, .2); deco(ell(0, 66, 2.4, 2.6), -5, plain('#e0b048', .3, .8), .5)
    prof = [(0, 57), (2.4, 56.6), (4, 54.6), (4.6, 51), (5.2, 46), (6.4, 42), (8.8, 39), (10, 36.6)]; bm = bmesh.new(); n = 36
    rings = [[bm.verts.new((cos(i / n * tau) * r, sin(i / n * tau) * r * .55, z)) for i in range(n)] for r, z in prof[1:]]; [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for a, b in zip(rings, rings[1:]) for i in range(n)]; bm.faces.new(rings[0]); obj('bell', bm, B, smooth=True)
    for z, r in ((37.2, 10), (43.4, 6.2), (52, 4.7)): tube([V((cos(i / 30 * tau) * r, sin(i / 30 * tau) * r * .55, z)) for i in range(31)], .75, B2 if z > 40 else B, 6)
    ball((0, -1, 34.6), (2.3, 2, 2.3), B2, 3); R = plain('#e6d2a0', .85); tube([V((0, -1, 34)), V((.6, -2.4, 24)), V((-.4, -3.4, 14))], .85, R, 8); ball((-.4, -3.4, 13), (1.9, 1.6, 2), plain('#d23a48', .6), 3); cyl((-.4, -3.4, 12), (-.6, -3.6, 8), 1.3, .5, R, 8)
    tuft(-18, -6.6, 1, 51); tuft(11, -7.6, .8, 52); moss([(-12, -7, 3.4, 2), (18, -6.6, 2, 2.2)])


def gravelamp(v):
    I = IRON(1); G = plain('#d8a840', .3, .7); S = stone('#7f7a98', seed=2); L = glow('#3ae08a', .7)
    box(-4.6, 4.6, -3.4, 3.6, 0, 3, S, .8); cyl((0, 0, 3), (0, 0, 20), 1.4, 1.2, I, 10); cyl((0, 0, 3), (0, 0, 5), 2.6, 1.6, I, 12); cyl((0, 0, 19), (0, 0, 21), 1.4, 4, I, 6)
    box(-3.6, 3.6, -2.6, 2.6, 21, 31, L, .2); ball((0, -2.6, 25.2), (1.2, .6, 2.2), glow('#c8ffdc', 1.2), 2); [box(x - .6, x + .6, y - .5, y + .5, 21, 31, I, .1) for x in (-4.2, 4.2) for y in (-2.8, 2.8)]; frustum((-5.4, 5.4, -3.4, 3.4), 31, (-1.6, 1.6, -1, 1), 35.4, I, .3); box(-5, 5, -3.2, 3.2, 20.2, 21.6, I, .2)
    for s in (-1, 1): prism([(s * 1.2, 33.4), (s * 4.4, 31.6), (s * 4.2, 38.4)][::s], -1, 1, I, .2)
    tuft(-5, -3.4, .7, 61, n=4)


# --- Halfpipe Heights ----------------------------------------------------------------------------------------------
PLY = lambda i=0: wood(('#cf9a62', '#c08a54', '#d8a870')[i % 3], 'y', seed=90 + i % 3)
STEEL = lambda: plain('#c4cde0', .25, .45)


def curve(x0, x1, h, n=15, end=1.42): return [(x0 + (x1 - x0) * sin(i / n * end) / sin(end), h * (1 - cos(i / n * end)) / (1 - cos(end))) for i in range(n + 1)]


def skin(pts, y0, y1, mats, k=3, t=1.3, gap=.28):
    """The riding surface: sheets of k steps each laid along the curve, with a dark joint between them."""
    for j, i in enumerate(range(0, len(pts) - 1, k)):
        a = pts[i:i + k + 1]; dx, dz = a[-1][0] - a[0][0], a[-1][1] - a[0][1]; d = math.hypot(dx, dz) or 1; g = gap / d
        a = [(a[0][0] + dx * g, a[0][1] + dz * g + .02)] + a[1:-1] + [(a[-1][0] - dx * g, a[-1][1] - dz * g)]
        prism(a + [(x, z - t) for x, z in a[::-1]], y0, y1, mats[j % len(mats)], .1)


def splat(cx, cz, r, seed, n=34):
    """A soft blob of paint, never quite round."""
    rnd = random.Random(seed); w = [(k, rnd.uniform(.05, .11), rnd.random() * tau) for k in (2, 3, 5)]
    return [(cx + cos(t) * r * q, cz + sin(t) * r * q * 1.08) for t, q in ((t, 1 + sum(a * sin(k * t + f) for k, a, f in w)) for t in (i / n * tau for i in range(n)))]


def vivid(c, rough=.6):
    """Spray paint: a little light of its own (below what counts as glowing), so colours stay loud on shaded walls."""
    key = ('vivid', c)
    if key in MATS: return MATS[key]
    g = N('vivid'); q = rgb(c); g.set('Base Color', g.mix(g.step(g.noise(.5, 4), .3, .75), shade(q, .86), tuple(min(1, x * 1.15) for x in q))); g.set('Roughness', rough); g.set('Emission Color', q); g.set('Emission Strength', .11); MATS[key] = g.m; return g.m


def quarter(v):
    """A quarter pipe: 0 faces the viewer, 1 faces left."""
    F = painted('#5a4a86', .1, .5, .5, 0, seed=311); D = plain('#241c34', .9); S = STEEL(); P = [plain(c, .5) for c in ('#b4bed8', '#98a3c2', '#7c87aa')] if v == 0 else [plain(c, .5) for c in ('#8f9ab8', '#7f8aaa', '#99a4c0')]
    L, T, E, H, y0, y1 = ((-13, 8, 15, 26, -29, 29), (-28, 15, 27, 28, -10, 10))[v]
    with put(rz=(pi / 2, 0)[v]):
        c = curve(L, T, H); prism(c + [(E, H), (E, 0)], y0 + .8, y1 - .8, D, .1); edge = [(x, z - .4) for x, z in c]
        for q, t in ((y0, 1.6), (y1 - 1.6, 1.6)): prism(edge + [(E, H - .4), (E, 0)], q, q + t, F, .3)
        n = 4 if v == 0 else 2; w = (y1 - y0 - 1) / n
        for i in range(n): m = P if v or i % 3 == 0 else [plain(k, .5) for k in (('#ff9484', '#f0604e', '#bc3c3a'), ('#62e0d2', '#30b4aa', '#1c8488'))[i - 1]]; skin([(x, z + .8) for x, z in c], y0 + .5 + i * w + .25, y0 + .5 + (i + 1) * w - .25, m, 5)
        box(T + .4, E + .6, y0 - .2, y1 + .2, H - .6, H + 1, wood('#a87646', 'y', seed=92), .3); cyl((T, y0 - .6, H + .8), (T, y1 + .6, H + .8), 1.3, 1.3, S, 12)
        if v == 0:      # wheel marks: up, over and down again
            at = lambda q: (L + (T - L) * sin(q * 1.42) / sin(1.42), H * (1 - cos(q * 1.42)) / (1 - cos(1.42)) + 1)
            for a, b, h in ((-22, -4, .82), (2, 24, .66), (-10, 14, .46)): tube([V((at(sin(k / 14 * pi) * h + .04)[0], a + (b - a) * k / 14, at(sin(k / 14 * pi) * h + .04)[1])) for k in range(15)], .5, plain('#3a3658', .8), 5)
        if v:
            deco(splat(12, 10, 5.4, 3), y0 - .05, vivid('#ff6a5a')); deco(splat(18, 15, 3, 5), y0 - .4, vivid('#ffd25c')); deco([(-13, 1.4), (-4, 1.4), (4, 6.4), (2, 7.8), (-5, 3.6), (-13, 3)], y0 - .05, plain('#35c4b8', .6))
    tuft(*((-29, -11) if v == 0 else (26, -10)), .9, 71 + v); pebbles([((29, -13, 1.6), (-24, -12.4, 1.5))[v]])


def halfpipe(v):
    """The big one: plywood on a timber frame, two platforms, a ladder and thirty years of wheel marks."""
    F = wood('#9c6a40', 'z', seed=95); F2 = wood('#80522f', 'x', seed=96); D = plain('#1c1426', .95); S = STEEL(); Y = plain('#ffc23c', .4); K = plain('#5a3c2c', .8); H = 44; X0, X1, XT = 22, 60, 79; y0, y1 = -15, 15
    c = [(x, z + 3) for x, z in curve(X0, X1, H - 3, 16)]; at = lambda x: next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(c, c[1:]) if a[0] <= x <= b[0]), 3 if x < X0 else H)
    for s in (-1, 1):
        prism([(s * x, z - 1) for x, z in ([(0, 3)] + c + [(XT, H), (XT, 0), (0, 0)])][::s], y0 + 2.4, y1, D, 0)
        skin([(s * x, z + .6) for x, z in ([(0, 3), (11, 3)] + [(X0, 3)])][::s], y0, y1, [PLY(0), PLY(1)], 1)
        skin([(s * x, z + .6) for x, z in c][::s], y0, y1, [PLY(1), PLY(2), PLY(0)], 4)
        prism(([(s * x, z - .2) for x, z in ([(0, 3)] + c)] + [(s * x, z - 3) for x, z in ([(0, 3)] + c)[::-1]])[::s], y0 - .6, y0 + 1.6, plain('#e4b478', .6), .2)      # the bright cut edge
        for i in range(8): x = 28 + i * 7; h = at(x) - 2.6; (box(s * x - 1.4, s * x + 1.4, y0 - .2, y0 + 1.8, 0, h, F, .2) if h > 1 else None)
        for z in (12, 27): xs = next(a[0] for a in c if a[1] > z + 4); box(*sorted((s * xs, s * XT)), y0 + .6, y0 + 2.2, z, z + 2.6, F2, .2)
        tube([V((s * 42, y0 + .4, 1)), V((s * 56, y0 + .4, 26))], 1, F2, 6)
        for i in range(4): box(*sorted((s * (X1 + .8), s * (XT + 1))), y0 + i * 7.6 - .6, y0 + i * 7.6 + 6.6, H, H + 1.8, wood('#b98350', 'x', seed=97 + i % 2), .3)
        cyl((s * X1, y0 - 1, H + .8), (s * X1, y1 + .6, H + .8), 1.5, 1.5, S, 12)
        for x, y in ((XT - .6, y0 + .6), (XT - .6, 0), (XT - .6, y1 - .6), (X1 + 5, y1 - .6)): cyl((s * x, y, H + 1), (s * x, y, H + 14), 1.05, 1.05, Y, 8)
        for z in (7, 13.4): cyl((s * (XT - .6), y0 + .6, H + z), (s * (XT - .6), y1 - .6, H + z), .95, .95, Y, 8); cyl((s * (X1 + 5), y1 - .6, H + z), (s * (XT - .6), y1 - .6, H + z), .95, .95, Y, 8)
        tuft(s * 76, y0 - 1.6, 1.1, 73 + s)
    for x in (-74, -66): cyl((x, y0 - 2.4, 0), (x, y0 - 1, H + 6), 1.1, 1.1, S, 8)     # the ladder
    for i in range(9): cyl((-74, y0 - 2.4 + i * .15, 3.6 + i * 4.8), (-66, y0 - 2.4 + i * .15, 3.6 + i * 4.8), .95, .95, S, 8)
    for x, y, l, a in ((-12, -4, 13, .1), (6, 4, 16, -.08), (2, -9, 9, .05), (16, 0, 8, .2)):       # wheel marks
        with put(x, y, 4.2, a): box(-l / 2, l / 2, -.5, .5, 0, .3, K, 0)
    deco(ell(66, 17, 10, 11.6), y0 - 1, plain('#3a2230', .8), 1); deco(ell(66, 17, 8.8, 10.3), y0 - 1.6, vivid('#ff4f8a'), .6); pebbles([(30, y0 - 3, 1.8), (-34, y0 - 3, 1.5), (-30, y0 - 2, 1)])


def rampup(v):
    """A launch ramp with painted arrows. 0 rises to the right, 1 to the left."""
    F = painted('#d8503c', .12, .5, .4, 0, seed=315); D = plain('#241c34', .9); S = STEEL(); Y = plain('#ffd24a', .5); y0, y1 = -9, 9
    with put(k=(-1 if v else 1, 1, 1)):
        c = curve(-21, 19, 17, 12, .95); prism(c + [(19, 0)], y0 + .6, y1 - .6, D, .1); prism([(x, z - .2) for x, z in c] + [(19, 0)], y0, y0 + 1.6, F, .3); skin([(x, z + .7) for x, z in c], y0 - .2, y1 + .2, [PLY(0), PLY(2), PLY(1)], 4)
        at = lambda x: next(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(c, c[1:]) if a[0] <= x <= b[0]) + .9
        for x in (-11, -1, 9):      # chevrons that lie on the curve
            for q in (-1, 1):
                p = [(x, q * 6.4), (x + 4, q * 6.4), (x + 8.4, 0), (x + 4.4, 0)]; bm = bmesh.new(); bm.faces.new([bm.verts.new((a, b, at(a) + .25)) for a, b in p]); o = obj('chev', bm, Y); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .5; m.offset = 1
        box(17.6, 20, y0, y1, 0, 16.6, F, .3); cyl((19.4, y0 - .4, 17.6), (19.4, y1 + .4, 17.6), 1.2, 1.2, S, 10); box(-23, -19, y0 + .4, y1 - .4, 0, .9, S, .2); deco([(0, .8), (16, .8), (16, 6), (10, 4)], y0 - .05, plain('#ffd24a', .6))
    tuft(14 if v == 0 else -14, -10, .8, 76 + v)


def grindrail(v):
    S = plain('#d4dcf0', .22, .35); R = plain('#ff5a4a', .4); K = painted('#4a5070', .2, .5, .4, .3, seed=318)
    with put(rz=(0, pi / 2)[v]):
        L = (33, 31)[v]; box(-L, L, -1.4, 1.4, 11, 13.6, S, .6)
        for s in (-1, 1): box(s * L - 3 * (s > 0) - .2, s * L + 3 * (s < 0) + .2, -1.6, 1.6, 10.8, 13.8, R, .5); box(s * (L - 8) - 1.2, s * (L - 8) + 1.2, -1, 1, 0, 11, K, .3); box(s * (L - 8) - 3.6, s * (L - 8) + 3.6, -3, 3, 0, 1.4, K, .4)
    tuft(*((-29, -2) if v == 0 else (5.4, -24)), .7, 78 + v, n=4)


def funbox(v):
    """Flat box with a bank on either side and a ledge on top."""
    C = stone('#9a9cb4', seed=5); C2 = stone('#858aa6', seed=6); C3 = stone('#b0b2c8', seed=7); T = plain('#35c4b8', .6); O = plain('#ff8a4a', .6); S = STEEL(); y0, y1 = -10, 10
    prism([(-37, 0), (37, 0), (37, .8), (15, 11), (-15, 11), (-37, .8)], y0, y1, C2, .3); box(-14.6, 14.6, y0 + .6, y1 - .6, 10.8, 11.5, C3, .2)
    for s in (-1, 1): prism([(s * 36, 1.4), (s * 15.4, 11), (s * 15.4, 11.6), (s * 36, 2)][::s], y0 + .5, y1 - .5, (C, C3)[s < 0], .1); quad([(s * 21, y0 + .6, 9.2), (s * 26, y0 + .6, 6.9), (s * 26, y1 - .6, 6.9), (s * 21, y1 - .6, 9.2)], (O, T)[s < 0], .5)
    prism([(-37, .6), (37, .6), (29, 4.4), (-29, 4.4)], y0 - .4, y0, O, .1); deco(splat(-5, 6.6, 3.4, 9), y0 - .3, T, .5); deco(splat(3, 7, 2.4, 12), y0 - .3, plain('#ffd24a', .6), .5)
    box(-14, 14, 1.4, 7, 11, 17, C, .5); box(-14.4, 14.4, .8, 2.4, 15.8, 17.6, S, .3); tuft(-34, -11, .8, 81); tuft(31, -11, .7, 82, n=4)


def stairset(v):
    """Four steps, two ledges and the rail everybody is a little afraid of."""
    C = stone('#a4a6be', seed=5); C2 = stone('#7f84a2', seed=6); C3 = stone('#8f93ae', seed=9); S = STEEL(); R = plain('#ff5a4a', .4)
    for i in range(4): box(-19, 19, -9 + i * 4.4, 11, i * 3.8, (i + 1) * 3.8, C2, .15); box(-19, 19, -9.4 + i * 4.4, -5 + i * 4.4, (i + 1) * 3.8 - .5, (i + 1) * 3.8 + .3, C, .3)
    for s in (-1, 1):
        with put(s * 24, 0, 0, pi / 2): prism([(-11, 0), (12, 0), (12, 18.6), (6, 18.6), (-11, 4.4)], -4.4, 4.4, C3, .8); prism([(-11.2, 4.8), (6, 19), (12.2, 19), (12.2, 17.4), (6.4, 17.4), (-11.2, 3)], -4.6, 4.6, C, .2)
    a = [V((0, -12.4, 9.4)), V((0, -9.6, 11)), V((0, 6.4, 25)), V((0, 11, 25))]; tube(a, 1.4, S, 12); ball(a[0], 1.9, R, 2)
    for y, z0, z1 in ((-8.4, 0, 12), (6, 12, 24.6)): cyl((0, y, z0), (0, y, z1), 1.15, 1.15, S, 10)
    deco(splat(-24, 2.4, 2.4, 15), -11.1, vivid('#ff6ab0')); tuft(-28.6, -11, .9, 83); tuft(27, -11.6, .8, 84); moss([(17, -9.8, .8, 1.6)])


def can(x, y, z, c, r=2.1, h=6.4):
    cyl((x, y, z), (x, y, z + h), r, r, plain(c, .3), 16, .2); cyl((x, y, z + 1.6), (x, y, z + 3.4), r + .08, r + .08, plain('#f4f0ff', .4), 16); cyl((x, y, z + h), (x, y, z + h + 1), r, r * .6, plain('#d4dcf0', .3, .3), 16); cyl((x, y, z + h + .8), (x, y, z + h + 2.6), r * .55, r * .5, plain('#f8f4ff', .4), 10)


def tagwall(v):
    """A stretch of concrete that belongs to whoever has the best colours. No letters: crowns, eyes, paws, drips."""
    C = stone('#a2a2b6', wear=.4, seed=(5, 12, 19, 26)[v]); C2 = stone('#8a8ba2', seed=6); K = plain('#1c1630', .7); y = -3.; col = vivid; H = 45
    for i in range(4): box(-50 + i * 25 + .25, -25 + i * 25 - .25, y, 4, 0, H - (i == 2) * 0, C, .5)
    box(-51, 51, y - .7, 4.8, H - .6, H + 2.6, C2, .7); box(-51, 51, y - 1, 5, 0, 3, C2, .7)
    def out(p, c, k=1.6, lay=0):       # a shape with a fat dark outline
        cx = sum(a for a, _ in p) / len(p); cz = sum(b for _, b in p) / len(p); yy = y - lay * .5; q = []
        for a, b in p: d = math.hypot(a - cx, b - cz) or 1; q.append((a + (a - cx) / d * k, b + (b - cz) / d * k))
        deco(q, yy, K, .3); deco(p, yy - .3, col(c), .3)
    def drips(xs, c, lay=0): [prism([(x - 1.1, z0), (x + 1.1, z0), (x + 1.1, z1 + 1), (x + .5, z1), (x - .5, z1), (x - 1.1, z1 + 1)], y - lay * .5 - .5, y, col(c), 0) for x, z0, z1 in xs]
    def spark(x, z, r, c, lay=2): deco([(x + cos(i / 8 * tau + pi / 2) * (r if i % 2 == 0 else r * .34), z + sin(i / 8 * tau + pi / 2) * (r * 1.2 if i % 2 == 0 else r * .38)) for i in range(8)], y - lay * .5, col(c), .5)
    if v == 0:      # the crown
        out(ell(-2, 22, 41, 14, 30), '#2f7fd8', 1.2); deco(ell(-26, 26, 12, 9), y - .7, col('#37c8e8'), .3); deco(ell(24, 18, 14, 9), y - .7, col('#7a4ae0'), .3)
        drips([(-34, 16, 7), (-29, 14, 9.6), (16, 11, 5), (28, 12, 7)], '#2f7fd8'); out([(-20, 12), (20, 12), (23, 36), (11, 25), (0, 40), (-11, 25), (-23, 36)], '#ffc82e', 2, 2); deco([(-19, 13), (19, 13), (19.6, 17.4), (-19.6, 17.4)], y - 1.8, col('#ff8a2a'), .3)
        [out(ell(x, z, 2.8, 3, 14), c, .9, 4) for x, z, c in ((-23, 37.4, '#ff4f8a'), (0, 40, '#ff4f8a'), (23, 37.4, '#ff4f8a'))]; [deco(ell(x, 21, 2.2, 2.6, 12), y - 2.2, col(c), .3) for x, c in ((-9, '#ff4f8a'), (0, '#37e0c0'), (9, '#ff4f8a'))]; spark(-41, 36, 4.6, '#fff4d8'); spark(39, 35, 5.4, '#fff4d8'); drips([(-12, 13, 5), (6, 13, 6.4)], '#ff8a2a', 3)
    elif v == 1:    # two cat's eyes over a zigzag
        out([(-48, 7), (-30, 13), (-22, 6), (-6, 13), (4, 6), (20, 13), (30, 6), (48, 12), (48, 5), (-48, 4)], '#ff4f8a', .8); deco([(-48, 37), (48, 33), (48, 40), (-48, 42)], y, col('#37e0c0'), .5); deco([(-48, 33), (48, 28), (48, 31), (-48, 35.6)], y, col('#7a4ae0'), .5)
        for s in (-1, 1):
            e = [(s * (4 + 34 * t), 22 + 11 * sin(t * pi) ** .8 + 3 * t) for t in (i / 12 for i in range(13))] + [(s * (4 + 34 * t), 22 - 8.4 * sin(t * pi) ** .8 + 3 * t) for t in (i / 12 for i in range(11, 0, -1))]
            out(e[::s], '#c8f03a', 2.2, 2); deco(ell(s * 21, 23.6, 8, 8.4), y - 1.8, col('#ffd42e'), .3); deco(ell(s * 21, 23.6, 2.7, 8.4), y - 2.1, K, .3); deco(ell(s * 21 - 3.6, 27.6, 1.7, 1.9, 12), y - 2.4, col('#fffbe8'), .3)
        drips([(-28, 17, 8), (-13, 17, 10), (15, 17, 7), (30, 18, 10)], '#c8f03a', 1); spark(0, 36, 5, '#fff4d8')
    elif v == 2:    # the paw
        deco([(-49, 4), (-49, 20), (-20, 44), (4, 44), (-34, 4)], y, col('#2ab8a8'), .4); deco([(49, 4), (49, 18), (22, 44), (-2, 44), (32, 4)], y, col('#ff7a3a'), .4)
        for i in range(5): deco(ell((-43, -39, 41, 36, 43)[i], (34, 27, 34, 28, 24)[i], 2, 2.2, 12), y - .4, col(('#fff4d8', '#ffc82e')[i % 2]), .4)
        out(ell(0, 16, 13, 10.4), '#e04ac8', 2, 1); [out(ell(x, z, 5, 6.6, 18), '#e04ac8', 1.8, 1) for x, z in ((-17.6, 26), (-6.4, 34), (6.4, 34), (17.6, 26))]
        deco(ell(-3.4, 18.6, 5, 3), y - 1.7, col('#ff9ae8'), .3); [deco(ell(x - 1.4, z + 2, 1.7, 2.2, 12), y - 1.7, col('#ff9ae8'), .3) for x, z in ((-17.6, 26), (-6.4, 34), (6.4, 34), (17.6, 26))]; drips([(-8, 8, 3.6), (4, 7, 3), (10, 9, 4.4)], '#e04ac8', 3)
        out([(28, 16), (38, 16), (38, 12), (46, 20), (38, 28), (38, 24), (28, 24)], '#ffc82e', 1.3, 2)
    else:           # nearly blank: painted over, and somebody has just begun again
        deco([(-46, 8), (-14, 7), (-13, 26), (-29, 27), (-30, 33), (-46, 32)], y, col('#8f93a8'), .4); deco([(12, 20), (44, 21), (43, 38), (13, 37)], y, col('#b4b4c4'), .4); drips([(20, 22, 15), (36, 22, 12)], '#b4b4c4')
        p = [(-9, 12), (13, 12), (16, 29), (8, 20), (2, 32), (-4, 20), (-12, 29)]; [tube([V((a[0], y - .5, a[1])), V((b[0], y - .5, b[1]))], 1.15, col('#ff4f8a'), 8) for a, b in zip(p, p[1:])]
        drips([(-4, 13, 8)], '#ff4f8a'); can(24, -8, 0, '#ff4f8a'); can(30, -6.4, 0, '#37c8e8'); can(17.6, -6.6, 0, '#ffc82e')
        with put(9, -9, 2.1, .3, 0, pi / 2): can(0, 0, -3, '#7a4ae0')
    tuft(-47, y - 1.6, 1, 85 + v); tuft((44, 38, 47, 46)[v], y - 1.8, .9, 90 + v); pebbles([(-30 + v * 9, y - 2.4, 1.6), (-26 + v * 9, y - 2, 1)])


def tyre(x, y, z, r=7, t=2.35, m=None, k=.78):
    m = m or plain('#454262', .6); p = [V((x + cos(i / 30 * tau) * (r - t), y + sin(i / 30 * tau) * (r - t) * k, z + t)) for i in range(31)]; tube(p, t, m, 10)
    for i in range(16): a = i / 16 * tau; ball((x + cos(a) * r * .98, y + sin(a) * r * k * .98, z + t), (.9, .7, 1.7), plain('#1d1a2c', .8), 1)


def tyres(v):
    if v == 0:
        for i in range(3): tyre((0, .8, -.5)[i], 0, i * 5, 8)
    elif v == 1:
        tyre(-5, 1.4, 0, 7.4); tyre(-4.4, 1.4, 5, 7.4)
        with put(6.4, -1.4, 6, .2, pi / 2 - .35, 0): tyre(0, 0, -2.6, 7.6, k=.96)
    else:           # half buried and painted: the oldest obstacle course there is
        for x, c in ((-13.4, '#ff5a4a'), (0, '#f4ecdc'), (13.4, '#35c4b8')):
            tube([V((x + cos(t) * 5.6, sin(t) * -.8, sin(t) * 10.6 - .6)) for t in (i / 18 * pi for i in range(19))], 2.1, plain(c, .6), 12); tube([V((x + cos(t) * 5.6, -1.7, sin(t) * 10.6 - .6)) for t in (i / 18 * pi for i in range(19))], .7, plain('#3a3654', .7), 6)
            [ball((x + q * 5.4, -.8, 0), (3, 2, 1.1), plain('#5a4a48', .95), 2) for q in (-1, 1)]
    tuft((-9, -11, -21)[v], (-5, -4, -2)[v], .85, 95 + v); tuft((8, 11, 20)[v], (-5, -4.4, -2.6)[v], .7, 98 + v, n=4)


def boombox(v):
    R = plain('#e8485a', .35); K = plain('#241c34', .5); S = plain('#d4dcf0', .25, .3); C = glow('#5af0ff', 1.2); P = glow('#ff6ad8', 1.2)
    box(-11, 11, -2.6, 3, 1, 15, R, 1); box(-10.4, -8, -2, 2.4, 0, 1.4, K, .2); box(8, 10.4, -2, 2.4, 0, 1.4, K, .2); box(-3.4, 3.4, -3, -2.4, 3, 7.4, K, .3); box(-9.6, 9.6, -3, -2.4, 11.4, 13.8, K, .3)
    for s in (-1, 1): cyl((s * 7, -2.4, 6.4), (s * 7, -3.1, 6.4), 4, 4, S, 24); cyl((s * 7, -3, 6.4), (s * 7, -3.4, 6.4), 3.1, 3.1, K, 24); ball((s * 7, -3.3, 6.4), (1.3, .7, 1.4), S, 2); cyl((s * 9.4, .6, 14), (s * 9.4, .6, 19), 1, 1, S, 8)
    cyl((-9.4, .6, 19), (9.4, .6, 19), 1.15, 1.15, S, 10)
    for i, h in enumerate((1.4, 2, 1.2, 2, 1.6)): box(-7.4 + i * 3.2, -5.4 + i * 3.2, -3.4, -2.9, 11.7, 11.7 + h, (C, P)[i % 2], 0)
    cyl((6, 1.6, 15), (12.4, 2.4, 20.6), .6, .55, S, 6); ball((12.4, 2.4, 20.6), 1, S, 2)


def barrier(v):
    C = stone(('#b4b2c6', '#9c9cb4')[v], seed=30 + v); R = plain('#ff5a4a', .6); W = plain('#f4ecdc', .6); K = plain('#241c34', .9)
    with put(rz=pi / 2):
        prism([(-5, 0), (5, 0), (5, 3), (2.4, 7), (1.7, 17), (-1.7, 17), (-2.4, 7), (-5, 3)], -16, 16, C, .6)
    if v == 0:
        for i in range(4): x = -13 + i * 7.4; quad([(x, -2.75, 8), (x + 4, -2.75, 8), (x + 6.6, -1.95, 16), (x + 2.6, -1.95, 16)], R if i % 2 == 0 else R, .5)
        for x in (-12, 12): box(x - 1.8, x + 1.8, -5.2, -4.6, 0, 1.6, K, .1)
    else:
        deco(splat(-6, 11.4, 4.2, 21), -2.2, vivid('#35c4b8'), .5); deco(splat(-.4, 9.4, 2.6, 22), -2.6, vivid('#ffd24a'), .5); tube([V((6, -2.4, 16.4)), V((7.6, -2.8, 12)), V((6, -3, 8)), V((8, -4.4, 4))], .55, K, 5); pebbles([(12, -7.4, 1.9), (8.6, -7, 1.2)])
    tuft(-16, -5, .9, 101 + v); tuft(14 if v == 0 else 17, -5.4, .7, 103 + v, n=4)


def flood(v):
    S = painted('#7a84a8', .2, .4, .35, .25, seed=320); K = plain('#2a2640', .6); L = glow('#eaf4ff', 1.5); C = stone('#8a8ba2', seed=6)
    box(-5, 5, -4, 4.4, 0, 4, C, .8); cyl((0, 0, 4), (0, 0, 62), 1.9, 1.4, S, 12)
    for i in range(8): cyl((-.9, -1.5, 12 + i * 5.4), (3.4 * (1 if i % 2 else -1), -1.5, 12 + i * 5.4), .8, .7, S, 6)
    with put(0, -1, 70, 0, .12):
        box(-10, 10, 0, 1.6, -8, 8, K, .5); box(-10.6, 10.6, -.4, 2, 7.4, 9.2, S, .4); box(-10.6, 10.6, -.4, 2, -9.2, -7.4, S, .4)
        for x in (-5, 5):
            for z in (-4.2, 4.2): box(x - 3.7, x + 3.7, -1.2, .4, z - 2.6, z + 2.6, L, .5)
    box(1.4, 5, -1.6, 1.6, 8, 14, painted('#ffc23c', .1, .4, .4, seed=321), .4); tuft(-5.4, -4.4, .8, 105)


def bleacher(v):
    S = painted('#7a84a8', .25, .4, .35, .25, seed=322); W = [wood(c, 'x', paint=p, seed=110 + i) for i, (c, p) in enumerate((('#a8764a', '#3f8fc8'), ('#a8764a', '#3f8fc8'), ('#a8764a', '#e8a03c')))]; D = plain('#1c1630', .95)
    for i in range(3):
        y = -8 + i * 6.4; z = 5.4 + i * 5.8; box(-38, 38, y - 2.6, y + 3.2, z, z + 1.8, W[(i * 2) % 3], .4); box(-37, 37, y + 2.6, y + 3.4, z - 5.8 if i else 0, z, D, 0)
        if i: box(-38, 38, y - 4.8, y - 3.4, z - 5.4, z - 3.8, S, .2)
    for x in (-35, -12, 12, 35): box(x - 1.1, x + 1.1, -12, 8, 0, 1.6, S, .2); [box(x - 1.1, x + 1.1, -10.2 + i * 6.4, -8 + i * 6.4, 0, 5.4 + i * 5.8, S, .2) for i in range(3)]; tube([V((x, 7.4, 1)), V((x, 7.4, 26))], 1, S, 8)
    for z in (22.4, 26): cyl((-35, 7.4, z), (35, 7.4, z), 1.05, 1.05, S, 8)
    cyl((17, -7.6, 7), (17, -7.6, 10.8), 1.6, 1.9, plain('#f4ecdc', .5), 14); cyl((17, -7.6, 8.2), (17, -7.6, 9.6), 1.85, 1.9, plain('#ff5a4a', .5), 14); ball((-22, -1.4, 13.6), (4.4, 2.4, 1.6), plain('#7a4ae0', .9), 3); tuft(-38, -12.6, .9, 111); tuft(36, -12.6, .8, 112)


def spraycans(v):
    [ball((x, y, .1), (rx, ry, .5), plain(c, .25), 2) for x, y, rx, ry, c in ((3.6, -2.6, 4.4, 2.2, '#ff4f8a'), (7.4, -2, 2, 1.2, '#ff4f8a'))]; can(-6, .6, 0, '#37c8e8'); can(-1, 1.4, 0, '#ffc82e')
    with put(5, -.6, 2.1, .25, 0, -pi / 2): can(0, 0, -4, '#ff4f8a')


# --- Glimmer Beach -------------------------------------------------------------------------------------------------
def dune(rx=6., ry=3.4, h=1.8, x=0., y=0.):
    S = SAND(); q = 1 if x >= 0 else -1
    ball((x, y, 0), (rx * .8, ry * .8, h), S, 3); ball((x + q * rx * .62, y - ry * .28, 0), (rx * .46, ry * .42, h * .6), S, 2); ball((x - q * rx * .6, y + ry * .1, 0), (rx * .5, ry * .5, h * .7), S, 2)


def shell(x, y, c='#ffd8c8', s=1.): ball((x, y, .8 * s), (1.6 * s, 1.2 * s, 1 * s), plain(c, .4), 2); cyl((x, y, .8 * s), (x + 1.2 * s, y - 1.4 * s, .6 * s), .8 * s, .3 * s, plain('#e8a090', .4), 6)


def parasol(v):
    A, B = (('#e8483c', '#fff2dc'), ('#1fa89c', '#fff2dc'), ('#ffc23c', '#f0703a'), ('#8a5ae0', '#ffb8dc'))[v]; tl = (-.14, .16, -.2, .1)[v]; P = plain('#f4ecdc', .4); n = 8; m = 6; R = 19; dune(7, 3.6, 2)
    with put(0, 0, 0, 0, -.06, tl):
        cyl((0, 0, 0), (0, 0, 42), 1.25, 1.1, P, 10)
        with put(0, 0, 32):
            for i in range(n):      # eight panels, each bulging between its ribs, with a hanging edge
                bm = bmesh.new(); g = []
                for a in range(6):
                    u = a / 5; t = (i + u + .5) / n * tau; b = 1 - .1 * sin(u * pi); row = [bm.verts.new((cos(t) * R * sin(q) * (b if j > m - 2 else 1), sin(t) * R * .56 * sin(q) * (b if j > m - 2 else 1), 11.4 * cos(q) + .5 * sin(u * pi))) for j, q in ((j, max(.02, j / m) * pi / 2 * .96) for j in range(m + 1))]
                    e = row[-1].co; row.append(bm.verts.new((e.x * 1.01, e.y * 1.01, e.z - 3 + 1.3 * abs(u - .5) * 2))); g.append(row)
                for a in range(5):
                    for j in range(m + 1): bm.faces.new((g[a][j], g[a + 1][j], g[a + 1][j + 1], g[a][j + 1]))
                o = obj('p', bm, plain((A, B)[i % 2], .75), smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .6
            ball((0, 0, 12.4), (1.6, 1.4, 1.8), plain(A, .4), 2)
    if v == 2: ball((6.4, -5, 2.4), (3, 2.3, 2.4), plain('#ff6a8a', .3), 3); ball((5.6, -6.8, 3.4), (1, .5, .9), plain('#ffe0e8', .3), 2)
    elif v == 0: shell(-7, -3.6)
    elif v == 3: shell(7.4, -3, '#e8f0ff')


def towel(v):
    """Flat on the sand: stripes that read at a glance, a few folds, and what somebody left on it."""
    A, B, C = (('#e8483c', '#fff2dc', '#fff2dc'), ('#2a7fd0', '#e8f4ff', '#ffd24a'), ('#ffc23c', '#fff6dc', '#f0703a'), ('#2aa884', '#e4ffe8', '#2aa884'), ('#e85aa0', '#ffe4f0', '#8a5ae0'))[v]; n = 7; nx = 28; W = 14; H = 7.4
    z = lambda x, y: .9 + .45 * sin(x * .5 + v * 2) * cos(y * .3) + (.8 if abs(x - (-9 + v * 4)) < 1 else 0)
    for i in range(n):
        y0, y1 = -H + i * 2 * H / n, -H + (i + 1) * 2 * H / n; bm = bmesh.new(); g = [[bm.verts.new((-W + j * 2 * W / nx + y * .12, y, z(-W + j * 2 * W / nx, y))) for y in (y0, y1)] for j in range(nx + 1)]; [bm.faces.new((g[j][0], g[j + 1][0], g[j + 1][1], g[j][1])) for j in range(nx)]
        o = obj('t', bm, plain((A if i % 2 == 0 else B) if i != n // 2 else C, .95), smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .7
    if v == 0:      # sunglasses and a book
        K = plain('#1c1630', .2); [ball((x, -2, 2.4), (1.6, 1.3, .7), K, 2) for x in (4, 8)]; cyl((4, -2, 2.6), (8, -2, 2.6), .45, .45, K, 6)
    elif v == 1: box(-10, -4.4, -2.4, 2, 1.2, 2.8, plain('#ffd24a', .7), .3); box(-9.6, -7.6, -2.6, 2.1, 2.2, 3, plain('#f0703a', .7), .1)
    elif v == 2: ball((8, 1, 2.8), (2.9, 2.3, 2.4), plain('#e8483c', .3), 3); ball((7.4, -.6, 4), (1.4, .8, .8), plain('#fff2dc', .3), 2)
    elif v == 3:    # slippers
        for x in (-8, -4): ball((x, -1, 1.8), (1.5, 2.7, .7), plain('#ffc23c', .6), 2); ball((x, -.2, 2.6), (1.6, .8, .7), plain('#e8483c', .6), 2)
    else: pw = plain('#8a5ae0', .8); ball((6, -1.4, 1.6), (2.6, 2.3, .7), pw, 2); [ball((6 + dx, -1.4 + dy, 1.6), (1.15, 1.3, .7), pw, 2) for dx, dy in ((-3.3, 2), (-1.2, 3.8), (1.2, 3.8), (3.3, 2))]


def sandcastle(v):
    A = plain('#ecc68c', .95); B = plain('#cfa266', .95); K = plain('#6a4a34', .95); R = plain('#e8483c', .6); W = plain('#fff2dc', .5)
    def tower(x, y, r, h, cone=0, z=0):
        cyl((x, y, z), (x, y, z + h), r * 1.12, r, A, 18, .3); n = 6
        for i in range(n): t = i / n * tau + .5; ball((x + cos(t) * r * .8, y + sin(t) * r * .7, z + h + .6), (r * .3, r * .28, 1.4), A, 2)
        if cone: cyl((x, y, z + h), (x, y, z + h + cone), r * .95, .3, B, 16)
    def flag(x, y, z, c): cyl((x, y, z), (x, y, z + 7), .55, .5, plain('#6a4a34', .8), 6); prism([(x + .4, z + 7), (x + 5, z + 5.6), (x + .4, z + 3.6)], y - .3, y + .3, plain(c, .6), 0)
    dune(16.6, 8, 2.2, 0, -.6)
    if v == 0:
        box(-8, 8, -1.4, 4, 1, 8, A, .8); [box(x - 1.1, x + 1.1, -1.6, 0, 7.6, 9.8, A, .3) for x in (-4.8, -1.6, 1.6, 4.8)]; tower(-9.4, .4, 3.8, 11); tower(9.4, .4, 3.8, 11); tower(0, 3.4, 4.2, 14, 6); flag(0, 3.4, 19.4, '#e8483c')
        deco([(-2, 1), (2, 1), (2, 4)] + ell(0, 4, 2, 2.4, 9, 0, pi)[1:-1] + [(-2, 4)], -1.4, K, .4); [ball((x, -3.2, 7), (.9, .5, 1.3), K, 2) for x in (-9.4, 9.4)]; shell(-5, -6); shell(6.4, -5.6, '#e8f0ff')
    elif v == 1:    # spiral tower with a moat bridge
        tower(0, 1.6, 8, 5); tower(0, 1.8, 5.8, 5, z=5); tower(0, 2, 3.8, 5, 6, z=10); flag(0, 2, 20, '#2a7fd0')
        for i in range(12): t = -2.6 + i * .5; ball((cos(t) * (8.6 - i * .42), 1.6 + sin(t) * (7.4 - i * .4), 1.8 + i * 1.05), (1.7, 1.4, .9), W if i % 3 == 0 else B, 2)
        tower(-11, -1, 2.8, 5); tower(11, -1, 2.8, 5); deco([(-1.7, 1), (1.7, 1), (1.7, 3.4)] + ell(0, 3.4, 1.7, 1.8, 7, 0, pi)[1:-1] + [(-1.7, 3.4)], -6.6, K, .5)
    else:           # half finished, with bucket and spade
        tower(-8.6, .6, 4.2, 9); box(-6, 2, -1, 3.6, 1, 6, A, 1); ball((3.6, 1, 1.4), (4.6, 3.4, 3), A, 3); ball((.4, 2.6, 5.4), (3.4, 2.4, 1.6), A, 2); C = plain('#2a7fd0', .35)
        cyl((10, -1.4, .6), (10, -1.4, 7.4), 2.9, 3.9, C, 20, .2); cyl((10, -1.4, 7.2), (10, -1.4, 7.6), 3.3, 3.3, A, 20); tube([V((6.2, -1.4, 7)), V((6.8, -3.6, 4)), V((10, -5, 2.6)), V((13.2, -3.6, 4)), V((13.8, -1.4, 7))], .6, W, 6)
        with put(3.4, -4, 2.6, 0, -.3, .4): cyl((0, 0, 1), (0, 0, 9), .9, .9, R, 8); cyl((-1.8, 0, 9.4), (1.8, 0, 9.4), .95, .95, R, 8); prism([(-2, 2), (2, 2), (1.8, -2.4), (0, -3.6), (-1.8, -2.4)], -.5, .5, R, .2)
        shell(-3, -5.6)


def foam(rx, ry): [ball((cos(t) * rx, sin(t) * ry, 0), (2.4, 1.1, .5), plain('#d8f6ff', .3), 2) for t in (i / 13 * tau for i in range(13))]


def buoy(v):
    W = plain('#fff2dc', .35); R = plain('#e8483c', .3); S = plain('#c4cde0', .3, .4)
    if v == 0:
        with put(0, 0, 0, 0, 0, .1): cyl((0, 0, -1), (0, 0, 5), 6.4, 6, R, 26, .8); cyl((0, 0, 5), (0, 0, 11), 4.6, 3.6, W, 22, .3); cyl((0, 0, 11), (0, 0, 16), 3.6, 2.6, R, 20, .3); cyl((0, 0, 16), (0, 0, 17.4), 3.4, 3.4, S, 16); ball((0, 0, 19.4), (2.1, 1.8, 2.2), glow('#ffd86a', 1.2), 2); cyl((0, 0, 21), (0, 0, 22.4), 2, .8, S, 12)
        foam(7, 5.4)
    else:
        ball((0, 0, 5.4), (6.6, 5.4, 5.6), plain('#ffc23c', .3), 4); tube([V((cos(t) * 6.7, sin(t) * 5.5, 5)) for t in (i / 26 * tau for i in range(27))], 1.1, plain('#f0703a', .4), 8); cyl((0, 0, 10.4), (0, 0, 13), 1.6, 1.4, S, 12); p = [V((cos(t) * 2.4, 0, 15.4 + sin(t) * 2.6)) for t in (i / 14 * tau for i in range(15))]; tube(p, .75, S, 6)
        tube([V((2.4, 0, 15)), V((7, -3, 9)), V((9, -5, 1))], .7, plain('#e8d8b0', .8), 6); foam(7, 5)


def tiki(v):
    B = plain('#c89a54', .6); B2 = plain('#9a7038', .7); R = plain('#e8d8b0', .85); W = wood('#8a5634', 'z', seed=121); W2 = plain('#5c3826', .8); dune(5, 2.8, 1.6)
    if v == 0:      # bamboo with a woven basket
        for i in range(5): z0 = i * 5.2; cyl((0, 0, z0), (0, 0, z0 + 5), 1.5, 1.45, B, 12); cyl((0, 0, z0 + 4.6), (0, 0, z0 + 5.4), 1.85, 1.85, B2, 12)
        cyl((0, 0, 25), (0, 0, 32), 1.6, 4, B2, 16); [cyl((0, 0, z), (0, 0, z + 1.2), r, r + .3, B, 16) for z, r in ((27, 2.6), (29.6, 3.5))]; cyl((0, 0, 31.4), (0, 0, 32.4), 4.3, 4.3, R, 16); z = 32
    else:           # a carved cat
        cyl((0, 0, 0), (0, 0, 24), 3.5, 3.9, W, 14, .4); [cyl((s * 2.6, 0, 22), (s * 4.4, 0, 28.4), 2.2, .3, W, 8) for s in (-1, 1)]
        for s in (-1, 1): ball((s * 1.8, -3.5, 18.8), (1.5, .7, 1.7), plain('#fff2dc', .5), 2); ball((s * 1.8, -4.1, 18.4), (.8, .4, .9), plain('#1c1630', .4), 2)
        prism([(-1.2, 16), (1.2, 16), (0, 14)], -4.5, -3.6, plain('#e8483c', .5), .1); box(-2.8, 2.8, -4.2, -3.4, 9.6, 12.4, plain('#fff2dc', .5), .3); [box(x - .35, x + .35, -4.5, -4, 9.6, 12.4, W2, 0) for x in (-1.2, 1.2)]; cyl((0, 0, 5), (0, 0, 6.6), 3.9, 3.9, plain('#1fa89c', .6), 14); cyl((0, 0, 24), (0, 0, 27), 2.6, 3.4, W2, 14); z = 27
    flame(0, -.2, z, 1.5)


def lifeguard(v):
    """A lookout: slanted legs, a seat behind a rail, a striped roof, ladder and ring."""
    W = plain('#fff4e4', .55); W2 = plain('#cfcbe0', .6); R = plain('#e8483c', .5); B = plain('#2a7fd0', .8); y0, y1 = -5, 5; F = 21; T = 42
    for x in (-1, 1):
        for y in (y0, y1): cyl((x * 15.6, y * 1.1, 0), (x * 12, y * .9, F), 1.6, 1.5, W, 10)
        dune(4.6, 2.4, 1.5, x * 15.6, y0 - .8)
    cyl((-15, y0, 8), (14.6, y0, 8), 1.05, 1.05, W2, 8); cyl((-14.6, y0 + .4, 8.6), (-1, y0 + .4, F - 1), .95, .95, W2, 8)
    for i in range(3): box(-15, 15, y0 - 1.4 + i * 3.9, y0 + 2.3 + i * 3.9, F, F + 2, (W, W2)[i % 2], .3)
    box(-12, 12, y1 - 1.6, y1, F + 2, T - 2, plain('#3a4a7c', .8), .2); box(-7, 7, y1 - 5, y1 - 1.6, F + 3, F + 7, B, .8); box(-7, 7, y1 - 3, y1 - 1.8, F + 7, F + 14, B, .8)
    for x in (-13.4, 13.4): cyl((x, y0, F + 1), (x, y0, T), 1.1, 1.1, W, 8); cyl((x, y1, F + 1), (x, y1, T + 3), 1.1, 1.1, W, 8)
    for a, b in ((-13.4, -6.4), (3.4, 13.4)): cyl((a, y0 - .3, F + 8), (b, y0 - .3, F + 8), 1.05, 1.05, W, 8)
    [cyl((x, y0 - .3, F + 1), (x, y0 - .3, F + 8), 1, 1, W, 8) for x in (-6.4, 3.4)]
    n = 7       # striped roof with a hanging edge
    for i in range(n): x0 = -18.2 + i * 36.4 / n; x1 = x0 + 36.4 / n; quad([(x0, y0 - 3, T), (x1, y0 - 3, T), (x1, y1 + 1, T + 6), (x0, y1 + 1, T + 6)], (R, W)[i % 2], .9); prism([(x0 + .1, T + .6), (x0 + .1, T - 2.4), ((x0 + x1) / 2, T - 4.2), (x1 - .1, T - 2.4), (x1 - .1, T + .6)][::-1], y0 - 3.6, y0 - 2.8, (R, W)[i % 2], .1)
    for x in (-5.2, 2.2): cyl((x, y0 - 4.6, 0), (x, y0 - 1.6, F + 1), 1.1, 1.1, W, 8)       # ladder
    for i in range(4): t = (i + .7) / 4.3; cyl((-5.2, y0 - 4.6 + 3 * t, F * t), (2.2, y0 - 4.6 + 3 * t, F * t), 1.05, 1.05, W2, 8)
    for i in range(8): t0, t1 = i / 8 * tau, (i + 1) / 8 * tau; tube([V((9 + cos(t0 + (t1 - t0) * k / 4) * 3.9, y0 - 2, 13 + sin(t0 + (t1 - t0) * k / 4) * 4.5)) for k in range(5)], 1.7, (R, W)[i % 2], 8)


def surf(v):
    """A board stuck in the sand, tail down."""
    A, B, C = (('#ffc23c', '#e8483c', '#fff2dc'), ('#35c4d8', '#fff2dc', '#ff6a9a'), ('#fff2dc', '#1fa89c', '#ff8a3a'), ('#8a5ae0', '#ffd24a', '#ff8ac8'))[v]; w = 6.2; H = 47; dune(8, 3.6, 2.2)
    hw = lambda z: w * max(0, sin(min(1, (H - z) / 34) * pi / 2)) ** .75 * (1 - .28 * max(0, (14 - z) / 14)); pts = [(-hw(z), z) for z in (i / 26 * H for i in range(27))] + [(hw(z), z) for z in (i / 26 * H for i in range(25, -1, -1))]
    clip = lambda z0, z1, k=1., n=8: [(-hw(z) * k, z) for z in (z0 + (z1 - z0) * i / n for i in range(n + 1))] + [(hw(z) * k, z) for z in (z1 - (z1 - z0) * i / n for i in range(n + 1))]
    with put(0, 0, -1, 0, -.1, (.12, -.1, .07, -.14)[v]):
        prism(pts, -1.1, 1.1, plain(A, .25), .7); P = lambda p, c, l=0: deco(p, -1.1 - l * .35, plain(c, .3), .4)
        if v == 0: P(clip(8, 13), B); P(clip(15.4, 18), C); P(clip(33, 38), B); P(ell(0, 26, 3.4, 4.2), B); P(ell(0, 26, 1.7, 2.1), C, 1)
        elif v == 1: P([(-1.2, 3)] + [(-1.2, 45), (1.2, 45), (1.2, 3)], B); [P(ell(x, z, 2, 2.4, 14), C, 1) for x, z in ((-2.4, 32), (2.4, 32), (0, 35.4), (-1.5, 28.4), (1.5, 28.4))]; P(ell(0, 31.4, 1.3, 1.5, 12), '#ffd24a', 2); P(clip(6, 10), C, 1)
        elif v == 2: [P([(-hw(z), z), (hw(z + 6), z + 6), (hw(z + 11), z + 11), (-hw(z + 5), z + 5)], c) for z, c in ((8, B), (16, C), (28, B))]
        else: P([(1.6, 40), (-3.6, 24), (-.6, 24), (-2, 9), (3.8, 27), (.7, 27)], B); P(clip(4, 7.4), C)
    shell((-6, 6, -6.4, 6)[v], -3.4, ('#ffd8c8', '#e8f0ff', '#ffd24a', '#ffd8c8')[v], .9)


def hull(L, B, H, mat, inn, rim, u0=-1., sheer=.35, pw=2.4, keel=.2, seat=None, rib=None):
    """A boat's shell along x: rounded sections, a raised bow, a rim, thwarts, and a flat stern if u0 is above -1."""
    nu, nv = 30, 14
    def P(u, a, o=0.):
        b = max(.02, (B - o) * max(0, 1 - abs(u) ** pw) ** .8); top = H * (1 + sheer * u * u); k = H * keel * abs(u) ** 5 + o * .8; s = sin(a * pi / 2); return V((u * (L - o), b * math.copysign(abs(s) ** .72, a), k + (top - k) * (1 - cos(a * pi / 2)) ** .85))
    us = [u0 + (1 - u0) * i / nu for i in range(nu + 1)]
    for o, m in ((0, mat), (1.1, inn)):
        bm = bmesh.new(); g = [[bm.verts.new(P(u, -1 + 2 * j / nv, o)) for j in range(nv + 1)] for u in us]; [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(nu) for j in range(nv)]
        if u0 > -1: bm.faces.new(g[0])
        q = obj('hull', bm, m, smooth=True); s = q.modifiers.new('s', 'SOLIDIFY'); s.thickness = .3
    for s in (-1, 1): tube([P(u, s) + V((0, 0, .3)) for u in us[::2]], 1., rim, 8)
    if u0 > -1: tube([P(u0, a) + V((0, 0, .3)) for a in (-1, 1)], 1.2, rim, 8)
    for a in (-.62, -.36): tube([P(u, a) + V((0, -.15, 0)) for u in us[1:-1:2]], .42, rib or rim, 6)
    for u in seat or (): p = P(u, .99); box(p.x - 1.9, p.x + 1.9, -p.y + .6, p.y - .6, H * .62, H * .62 + 1.3, rim, .3)
    return P


def rowboat(v):
    W = wood('#c08a54', 'x', seed=131); R = plain(('#e8483c', '#2a7fd0', '#1fa89c')[v], .5); T = plain('#fff2dc', .5); I = wood('#a06c40', 'x', seed=132); D = plain(('#a02c2e', '#1c5494', '#137068')[v], .6)
    if v < 2:
        with put(0, 0, .2, (.06, -.08)[v], (.12, -.06)[v]):
            hull(26, 9.4, 8, R, I, T, -.8, seat=(-.42, .2), rib=D)
            if v == 0: [(cyl((-12 + s * 2, s * 5, 9.4), (17, s * 6.4, 9.6), .95, .95, W, 8), ball((19, s * 6.6, 9.4), (3.6, 1.6, .7), W, 2)) for s in (-1, 1)]
            else: ball((14, 1, 6), (5, 4, 3), plain('#e8d8b0', .95), 3); tube([V((14 + cos(t) * (4.6 - t * .16), 1 + sin(t) * (3.6 - t * .12), 8 + t * .1)) for t in (i * .5 for i in range(28))], .8, plain('#c8a870', .9), 6); cyl((-15, 2, 5), (-15, 2, 11), 2.6, 3, plain('#ffc23c', .4), 16, .2); ball((-15, 2, 11), (2.3, 2, .8), plain('#7fd0f0', .2), 2)
    else:           # turned over, keel up, patched
        with put(0, 0, 11.6, -.05, pi): hull(26, 10, 9.4, R, I, T, -.84, rib=D, sheer=.2); box(-20, 22, -.9, .9, -1.2, .4, T, .3)
        for x, y, z, a in ((-8, -5.4, 9.2, .2), (8, -6, 8.4, -.15)):
            with put(x, y, z, a, -.75): box(-3.4, 3.4, -.4, .4, -2.2, 2.2, W, .2); [ball((q * 2.4, -.5, r * 1.2), .5, plain('#4a3a40', .6), 1) for q in (-1, 1) for r in (-1, 1)]
    dune(9, 3, 1.4, -12, -8.4 if v == 2 else -6.6); dune(7, 2.6, 1.2, 12, -8.4 if v == 2 else -6); shell(-20, -8.6, s=.9)


def anchor(v):
    I = painted('#5e6a94', .35, .4, .4, .2, seed=330); R = plain('#e8d8b0', .85); dune(9, 3.4, 2.4)
    with put(0, 0, 1.4, 0, -.12, .3, (.84, .9, .74)):
        cyl((0, 0, 2), (0, 0, 25), 1.8, 1.5, I, 12); p = [V((cos(t) * 3.1, 0, 28 + sin(t) * 3.2)) for t in (i / 18 * tau for i in range(19))]; tube(p, 1.05, I, 8); cyl((-7, 0, 21), (7, 0, 21), 1.25, 1.25, I, 10); [ball((s * 7.4, 0, 21), (1.9, 1.5, 1.7), I, 2) for s in (-1, 1)]
        a = [V((sin(t) * 11, 0, 12.4 - cos(t) * 12)) for t in (-1.25 + i / 14 * 2.5 for i in range(15))]; tube(a, 1.8, I, 10)
        for s in (-1, 1): prism([(s * 8, 9), (s * 12.6, 16), (s * 13.6, 6)][::s], -1.5, 1.5, I, .4)
    tube([V((5.6, -.6, 21)), V((6.6, -2.6, 14)), V((2, -3.4, 8)), V((-2, -4, 3)), V((-7, -4.4, 1)), V((-11, -3, .9))], .95, R, 8); shell(8.6, -3.8)


def net(v):
    """A net drying between two poles, with cork floats."""
    W = wood('#8a5c3a', 'z', seed=141); N1 = plain(('#2f7a78', '#7a5a9a')[v], .95); N2 = plain(('#7fd0c0', '#c8a8e8')[v], .9); F = plain('#ff8a4a', .7); R = plain('#e8d8b0', .85); w = 16; n = 24
    for s in (-1, 1): cyl((s * 17, 0, 0), (s * 16.4, 0, 28), 1.6, 1.3, W, 10); dune(4.4, 2.4, 1.6, s * 17, 0)
    top = lambda x: 26 - 4.2 * (1 - (x / w) ** 2); bot = lambda x: 5 + (2.2 * sin(x * .5 + v) if v == 0 else 5 * abs(x / w) + 1.6 * sin(x * .6)); yy = lambda x, k: -1.2 * k + 1.3 * sin(x * .55) * k
    bm = bmesh.new(); g = [[bm.verts.new((x, yy(x, k), top(x) + (bot(x) - top(x)) * k)) for k in (j / 8 for j in range(9))] for x in (-w + 2 * w * i / n for i in range(n + 1))]; [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(n) for j in range(8)]; o = obj('net', bm, N1, smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .3
    at = lambda x, k: V((x, yy(x, k) - .5, top(x) + (bot(x) - top(x)) * k))
    for d in (-1, 1):       # the mesh, coarse enough to be seen
        for i in range(-4, 9):
            p = [at(x, k) for x, k in ((-w + (i + (d * (k - .5) + .5) * 2.6) * 6.4, k) for k in (j / 8 for j in range(9))) if -w <= x <= w]
            if len(p) > 1: tube(p, .62, N2, 5)
    tube([at(-w + 2 * w * i / 12, 0) for i in range(13)], .8, R, 6); [ball(at(x, 0) + V((0, -.4, -.4)), (1.7, 1.4, 1.7), F, 2) for x in (-12, -4, 4, 12)]
    if v: ball((3, -2.6, 13), (2.4, .8, 2.6), plain('#ff6a5a', .5), 2); [prism([(3 + cos(t - .4) * 1.6, 13 + sin(t - .4) * 1.8), (3 + cos(t + .4) * 1.6, 13 + sin(t + .4) * 1.8), (3 + cos(t) * 4.2, 13 + sin(t) * 4.8)], -3, -2, plain('#ff6a5a', .5), .1) for t in (pi / 2 + i / 5 * tau for i in range(5))]      # a starfish
    else: shell(-9, -3.6)


def bottle(v):
    G = plain('#2f9c7c', .1); G2 = plain('#7fe8c0', .15); dune(6, 2.4, 1.1)
    with put(0, -.2, 2.6, .12, 0, 1.2): cyl((0, 0, -5), (0, 0, 2), 2.7, 2.7, G, 16, .5); cyl((0, 0, 1.8), (0, 0, 3.8), 2.7, 1.2, G, 16); cyl((0, 0, 3.6), (0, 0, 6), 1.25, 1.25, G2, 12); cyl((0, 0, 5.8), (0, 0, 7.8), 1.4, 1.3, plain('#c89054', .8), 10); box(-1.7, 1.7, -3, -1.9, -3.4, 1.4, plain('#fff2d0', .7), .3); box(-1.8, 1.8, -3.3, -1.9, -1.8, -.4, plain('#e8483c', .5), .1)
    x, y, z = -5.4, -1, 8.4; [cyl((x - a, y, z - b), (x + a, y, z + b), .55, .55, glow('#f4fff0', 1.4), 6) for a, b in ((1.7, 0), (0, 2.1))]


def deckchair(v):
    """Low and leaning back; 1 and 2 are turned so that the crossed legs show."""
    A, B = (('#e8483c', '#fff2dc'), ('#2a7fd0', '#ffe08a'), ('#1fa89c', '#fff2dc'))[v]; W = wood('#c08a54', 'z', seed=151)
    with put(0, 0, 0, (0, .95, -.95)[v], 0, 0, (1, (.86, 1.12, 1.12)[v], .86)):
        p = [(-6.4, 6), (-4.4, 4.6), (-1.4, 5), (2, 9), (5, 13.6), (7.4, 18)]; n = 5; h = (7.4, 6.4, 6.4)[v]
        for i in range(n):
            x0, x1 = -h + i * 2 * h / n, -h + (i + 1) * 2 * h / n; bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for y, z in p]; b = [bm.verts.new((x1, y, z)) for y, z in p]; [bm.faces.new((a[j], b[j], b[j + 1], a[j + 1])) for j in range(len(p) - 1)]; o = obj('c', bm, plain((A, B)[i % 2], .85), smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .8
        for s in (-1, 1): cyl((s * (h + 1), -7, 0), (s * (h + 1), 7.8, 18.6), 1.15, 1.15, W, 8); cyl((s * (h + 1), 7, 0), (s * (h + 1), -7, 6.4), 1.1, 1.1, W, 8)
        cyl((-h - 1.6, 7.6, 18.4), (h + 1.6, 7.6, 18.4), 1.25, 1.25, W, 8); cyl((-h - 1.6, -7, 6.2), (h + 1.6, -7, 6.2), 1.25, 1.25, W, 8)
        if v == 1: ball((0, 5.2, 16.2), (4.2, 1.8, 2.4), plain('#fff2dc', .9), 2)
    if v == 0: dune(3, 1.6, 1, -8, -5.4); dune(3, 1.6, 1, 8, -5.4)
    else: q = (0, 1, -1)[v]; dune(3, 1.6, 1, q * 9.4, -.4); dune(3, 1.6, 1, q * -1, -9)


def jetty(v):
    """A pile beside a jetty: wet dark wood, a pale sawn top, two turns of rope with a hanging end."""
    W = wood('#6a4a3a', 'z', seed=161); T = plain('#b48c66', .8); R = plain('#b8a27a', .85); cyl((0, 0, -3), (0, 0, 14), 4.7, 4.5, W, 16, .3); cyl((0, 0, 13.9), (0, 0, 14.3), 3.6, 3.6, T, 16); cyl((0, 0, 14.2), (0, 0, 14.5), 1.6, 1.6, plain('#86603f', .9), 14)
    for z in (6.4, 8.6): tube([V((cos(t) * 4.9, sin(t) * 4.9, z + .4 * sin(t))) for t in (i / 24 * tau for i in range(25))], .8, R, 8)
    tube([V((3.8, -3.2, 6.4)), V((5.6, -3.8, 4)), V((5.8, -3.4, 0))], .8, R, 8); [ball((cos(t) * 4.4, sin(t) * 4.4, .4), (1.7, 1.3, 1.9), plain('#3f6a50', .9), 2) for t in (3.6, 4.2, 4.9, 5.5)]


def barstool(v):
    B = plain('#c89a54', .6); B2 = plain('#9a7038', .7); C = plain('#1fa89c', .7)
    with put(k=(1, .72, 1)):
        for t in (.8, 2.35, 3.95, 5.5): cyl((cos(t) * 5, sin(t) * 5, 0), (cos(t) * 3.2, sin(t) * 3.2, 17), 1.05, 1.05, B, 8)
        tube([V((cos(t) * 4.5, sin(t) * 4.5, 6)) for t in (i / 20 * tau for i in range(21))], .8, B2, 6); cyl((0, 0, 16.4), (0, 0, 18.4), 5.2, 5.4, B2, 20, .3); ball((0, 0, 18.6), (5, 5, 1.8), C, 3)


# --- Mirewood Marsh ------------------------------------------------------------------------------------------------
MUD = lambda: plain('#4a4236', .7)


def lantern(x, y, z, k=1.):
    """A jar full of fireflies on a hook."""
    J = glow('#a8f04a', .8); K = plain('#4a4460', .5)
    with put(x, y, z, k=k):
        cyl((0, 0, 0), (0, 0, 1.2), 3.6, 3.9, K, 16, .2); ball((0, 0, 5.4), (4.3, 3.6, 5), J, 3); cyl((0, 0, 9.4), (0, 0, 11.4), 3.2, 2.6, K, 16, .2); [ball((a, -3.5, b), (.95, .5, 1.1), glow('#fbffc8', 1.7), 2) for a, b in ((-1.8, 6.8), (1.5, 4.2), (.6, 8), (-1.2, 3))]; tube([V((-2.6, 0, 11)), V((0, 0, 14.4)), V((2.6, 0, 11))], .6, K, 6)


def post(v):
    W = wood(('#8a6a50', '#7a5c4a', '#94745a')[v], 'z', seed=171 + v); T = plain('#c8aa84', .85); R = plain('#d0b078', .9); ln = (.12, -.16, .05)[v]; h = (23, 20, 25)[v]
    with put(0, 0, -1, 0, 0, ln):
        cyl((0, 0, 0), (0, 0, h), 3.3, 2.9, W, 11, .3); cyl((0, 0, h - .2), (0, 0, h + .4), 2.5, 2.3, T, 11)
        for z in ((10.6, 14.6), (11, 15), (9, 13))[v]: tube([V((cos(t) * 3.4, sin(t) * 3.4, z + .6 * sin(t + 1))) for t in (i / 18 * tau for i in range(19))], .85, R, 8)
        moss([(-2.4, -1.8, h - .6, 1.9), (-2.8, -2.2, 4.4, 1.8), (1.6, -3, 2.4, 1.8)][v > 1:], '#6fa04a')
        if v == 0: tube([V((3.4, -1.4, 12)), V((5.4, -2, 8)), V((5, -2.6, 4))], .95, R, 8)
        elif v == 1: [(cyl((x, -3, z), (x - 1.2, -4.2, z + .4), .7, .6, plain('#e8dcc0', .6), 8), ball((x - 1.4, -4.6, z + .9), (2.1, 1.6, 1.1), plain('#e8683c', .5), 2)) for x, z in ((-1.6, 10), (1.8, 7))]
        else: F = plain('#8cd04a', .4); ball((0, -.4, h + 2), (3.7, 2.4, 2.4), F, 3); [ball((s * 2.1, -1, h + 4.6), (1.6, 1.2, 1.7), F, 2) for s in (-1, 1)]; [ball((s * 2.1, -2.2, h + 4.8), (1, .5, 1.1), plain('#fff4c8', .3), 2) for s in (-1, 1)]; [ball((s * 2.1, -2.7, h + 4.8), (.55, .3, .8), plain('#1c1630', .3), 2) for s in (-1, 1)]     # a frog lives here
    tuft(-4.4, -2.6, .9, 175 + v, '#7a9a4a', '#4a6a3c'); tuft(4.4, -2.6, .7, 178 + v, '#7a9a4a', '#4a6a3c', n=4)


def bug(v):
    """A crooked pole that holds a lantern full of fireflies over the path."""
    W = wood('#7a5c4a', 'z', seed=181)
    with put(k=(-1 if v else 1, 1, 1)):
        p = [V(q) for q in ((-5, 0, -1), (-6, 0, 14), (-5.4, 0, 28), (-3.4, 0, 40), (1, 0, 47), (6, 0, 47.6), (8.4, 0, 44))]
        for i, (a, b) in enumerate(zip(p, p[1:])): cyl(a, b, 2 - i * .16, 1.86 - i * .16, W, 10); ball(b, 1.86 - i * .16, W, 2)
        cyl((-5.6, 0, 22), (-10, 0, 27), 1, .4, W, 8); lantern(7.4, -.4, 27.6, 1.1); cyl((7.4, 0, 43), (8, 0, 45), .6, .6, plain('#4a4460', .5), 6); tube([V((-6 + cos(t) * 2.4, sin(t) * 2.4, 17)) for t in (i / 14 * tau for i in range(15))], .85, plain('#e0cfa4', .9), 6)
        prism([(-8.4, 16.4), (-5.8, 16.4), (-6.2, 9), (-7.4, 11), (-8.8, 8.4)], -2.6, -2, plain('#9a4a6a', .8), .1); moss([(-6.6, -1.4, 3, 2), (-4, -1.4, 1.6, 2.2), (-3.2, -.6, 40.4, 1.7)], '#6fa04a')
    tuft(-9 if v == 0 else 9, -1.6, 1, 183 + v, '#7a9a4a', '#4a6a3c')


def cauldron(v):
    """The witch's cauldron: iron, a slow fire, and something green that thinks."""
    I = plain('#565e80', .4, .3); I2 = plain('#3c4260', .45, .3); G = glow('#5ae83a', .85); G2 = glow('#c8ff7a', 1.3); W = wood('#8a5c3a', 'x', seed=191); rnd = random.Random(3)
    for i in range(9): t = i / 9 * tau + .2; ball((cos(t) * 14.6, sin(t) * 8.4, 1), (2.7, 2.1, 2.2), stone(('#7a7590', '#625d7a')[i % 2], seed=i % 3), 2)
    for i in range(5): t = i / 5 * tau + .5; cyl((cos(t) * 12, sin(t) * 6.6, 1.2), (cos(t) * 2, sin(t) * 2, 2.6), 1.6, 1.4, W, 9)
    [ball((x, y, 1.6), (2, 1.4, 1.3), glow(c, 1.4), 2) for x, y, c in ((-6, -5, '#ff6a1e'), (-1, -6, '#ffb03a'), (4.4, -5.4, '#ff6a1e'), (8, -3, '#ffb03a'))]
    with put(0, 0, 2.6, k=(1, .64, .94)):
        o = ball((0, 0, 11), (13.6, 13.6, 11), I, 4); cut(o, box(-30, 30, -30, 30, 17.6, 40, I, 0)); cyl((0, 0, 16.4), (0, 0, 19), 11.4, 12.6, I2, 36, .5); tube([V((cos(t) * 12.6, sin(t) * 12.6, 19)) for t in (i / 36 * tau for i in range(37))], 1.25, I, 8); cyl((0, 0, 17.6), (0, 0, 19), 11.6, 11.6, G, 36)
        for x, y, r in ((-5.4, -2, 2.6), (1, 3.4, 2), (4.8, -3.4, 3), (-1.4, -6, 1.8), (7.6, 3, 1.7), (-7.4, 4.4, 1.8)): ball((x, y, 19), (r, r, r * .85), G2 if r > 2.2 else glow('#8af84a', 1.), 2)
        for s in (-1, 1): p = [V((s * (13 + 2.6 * sin(t)), 0, 13.6 + 3 * cos(t))) for t in (i / 8 * pi for i in range(9))]; tube(p, 1.1, I2, 8)
    for x, z in ((-6.6, 12), (4.6, 10)): box(x - 1.2, x + 1.2, -9.4, -8.2, z, 21, G, .5); ball((x, -9.4, z), (1.5, 1, 1.7), G, 2)
    with put(4.6, 1, 20, .3, 0, .62): cyl((0, 0, 0), (0, 0, 9.6), 1.1, 1.1, W, 8); ball((0, 0, 9.6), (1.8, 1.5, 1.8), W, 2)
    for x in (-8, 8): cyl((x, -4, 4), (x * 1.16, -6, .4), 1.7, 1.2, I2, 8)


def wbones(v):
    B = plain('#e6dcc0', .55); m = '#6fa04a'
    if v == 0:      # a very big fish
        tube([V((-12, 0, 2.4)), V((-4, 0, 3.6)), V((5, 0, 3))], 1.1, B, 8)
        for i in range(5): x = -9 + i * 3.4; h = (6, 8, 8.4, 7, 5)[i]; [tube([V((x, 0, 3)), V((x + 1, -s * 4, 3 + h * .5)), V((x + 1.6, -s * 4.6, h * .1))], .85, B, 7) for s in (1,)]; cyl((x, 0, 3.4), (x + 2, 2, 3 + h), .85, .6, B, 7)
        ball((9.4, 0, 4), (5, 3.6, 4.2), B, 3); ball((10.4, -3, 5.4), (1.3, .8, 1.5), plain('#1c1426', .9), 2); prism([(12, 1), (15.6, 3), (12.4, 3.4)], -2, 1.6, B, .2); prism([(-11, 2.4), (-16.6, 8.6), (-14.6, 2.6), (-16.4, -.6)], -.7, .7, B, .2)
    else:
        skull(-5, -1, 4.4, 1.9, -.25); bone((2, -4, 1), (11.4, -1.4, 1.2), .95); bone((4, 2.4, 1), (10.6, -4.4, 2.6), .9); tube([V((1.4, 4, 0)), V((1.6, 2.6, 7)), V((4, 0, 8.6))], .85, B, 8); tube([V((5.4, 4.4, 0)), V((5.6, 3, 6)), V((8, .8, 7.4))], .85, B, 8)
    moss([(-12, -3.4, .4, 1.8), (13.4, -4, .4, 2)], m); tuft((14.6, -12)[v], 1, .8, 195 + v, '#7a9a4a', '#4a6a3c', n=4)


def skullpole(v):
    """Friendly, really: a cat's skull with a flower, feathers and beads."""
    W = wood('#7a5c4a', 'z', seed=201); T = plain('#1fb0a0', .7); R = plain('#e85a4a', .7); Y = plain('#ffc84a', .6)
    with put(0, 0, -1, 0, 0, .05): cyl((0, 0, 0), (0, 0, 36), 1.9, 1.5, W, 10)
    cyl((-6.6, 0, 27.4), (7.6, 0, 28.6), 1.15, 1.05, W, 8); skull(.8, -2.6, 39, 2.2)
    for i, (x, l, c) in enumerate(((-5.4, 11, T), (5.8, 12, R), (-2.6, 8, Y), (3, 8.4, T))): z = 27.4; cyl((x, -1, z), (x, -1.2, z - 2.4), .5, .5, plain('#e0cfa4', .9), 6); ball((x, -1.2, z - 3), (1.1, .9, 1), (Y, T, R, Y)[i], 2); prism([(x, z - 3.6), (x + 1.7, z - 6.4), (x + 1.3, z - l), (x, z - l - 2.4), (x - 1.3, z - l), (x - 1.7, z - 6.4)], -1.7, -1, c, .2)
    [ball((-3.4 + cos(t) * 1.7, -4.6, 44.4 + sin(t) * 1.9), (1.2, .7, 1.3), plain('#ff8ac0', .6), 2) for t in (i / 5 * tau for i in range(5))]; ball((-3.4, -5.4, 44.4), (1, .6, 1), Y, 2)
    pebbles([(-3.6, -2, 2), (3.4, -2.2, 2.2), (0, -3.4, 1.8)]); tuft(-6, -1.6, .8, 203, '#7a9a4a', '#4a6a3c', n=4)


def canoe(v):
    M = wood(('#a8603a', '#6a7a4a')[v], 'x', seed=211 + v); I = wood('#7a5236', 'x', seed=213); R = plain(('#e8c07a', '#c8b080')[v], .7); W = wood('#c89a5e', 'x', seed=214)
    with put(0, 0, 0, (.05, -.07)[v], (.1, .04)[v]):
        hull(27, 6.2, 6.4, M, I, R, -1., 1.05, 2.6, .5, seat=(-.45, .4))
        if v == 0: cyl((-14, 3, 8), (12, -3.4, 9.4), .95, .95, W, 8); ball((15.4, -4.2, 9.6), (4.2, 1.9, .7), W, 2); [prism([(-17 + i * 4, 6 + i * .1), (-15.4 + i * 4, 3), (-13.8 + i * 4, 6)], -6.4 + abs(i - 4) * .22, -5.6 + abs(i - 4) * .3, plain(('#f4e4c0', '#1fb0a0')[i % 2], .6), 0) for i in range(9)]
        else: moss([(-20, -2.6, 7, 2.6), (-15, -4, 6, 2.6), (3, -5.4, 4.4, 2.6), (8, -5, 5.6, 2), (21, -2, 8, 2.2), (-3, 1, 3, 3), (-8, 1.6, 3, 2.6)], '#6fa04a'); [tuft(x, 1.4, 1.1, 215 + i, '#8ab054', '#55783e', z=3) for i, x in enumerate((-6, 0, 12))]; [ball((x, .4, z), (1.5, 1, 1.6), plain(c, .6), 2) for x, z, c in ((-7, 9.4, '#f4e4ff'), (1.4, 9, '#ffc8e0'), (12.4, 10, '#f4e4ff'))]
    tuft(-24, -5, .9, 218 + v, '#7a9a4a', '#4a6a3c'); tuft(20, -6, .8, 220 + v, '#7a9a4a', '#4a6a3c', n=4)


def barrelraft(v):
    W = [wood(c, 'x', seed=221 + i) for i, c in enumerate(('#a87a50', '#94683f', '#b88a5c'))]; B = painted('#2f8fa8', .3, .4, .4, seed=333); B2 = painted('#d8603c', .3, .4, .4, seed=334); R = plain('#e0cfa4', .9); K = plain('#4a4460', .5, .3)
    for i, x in enumerate((-15, -5, 5, 15)): cyl((x, -9.6, 3.2), (x, 8.6, 3.2), 4.6, 4.6, (B, B2)[i % 2], 20, .6); cyl((x, -10, 3.2), (x, -9.4, 3.2), 3.4, 3.4, K, 18, .2); [cyl((x, y, 3.2), (x, y + 1.2, 3.2), 4.95, 4.95, K, 20) for y in (-7.4,)]
    for i in range(4): x0 = -22.4 + (i % 2) * 1.4; box(x0, 22.4 - (i % 3) * 1.2, -7.6 + i * 4, -4 + i * 4, 7.6, 9.4, W[i % 3], .3)
    for x in (-18, 17): box(x - 1.2, x + 1.2, -8, 8.4, 9.2, 10.6, W[1], .3); tube([V((x - 1.4, -8.2, 7)), V((x - 1.6, -5, 11)), V((x + 1.4, -3, 11))], .75, R, 6)
    cyl((8, 4, 9), (8, 4, 24.6), 1.15, .95, W[0], 8); prism([(8.6, 24.4), (20.4, 23.4), (18, 19.6), (20.4, 15.4), (8.6, 15.4)], 3.7, 4.3, vivid('#ffc84a'), .1)
    [ball((-8 + cos(t) * 3.4, 1 + sin(t) * 2.4, 10.4), (1.4, 1.2, 1), R, 2) for t in (i / 12 * tau for i in range(12))]


def witchsign(v):
    """Two crooked boards with nothing on them yet, and the hat of whoever put them up."""
    W = wood('#7a5c4a', 'z', seed=231); B = plain('#d8b884', .8); D = wood('#8a6444', 'x', seed=233); H = plain('#5a3c8a', .8); H2 = plain('#7a56b4', .8)
    with put(0, 0, -1, 0, 0, -.07): cyl((0, 0, 0), (0, 0, 31), 1.9, 1.6, W, 10)
    for z, a, s, w in ((21.6, .1, 1, 11.4), (10.8, -.12, -1, 10.4)):
        with put(s * 1.6, -1.4, z, 0, 0, a): box(-w - .6, w + .6, -.9, .9, -4.6, 4.6, D, .4); p = [(-w, -3.6), (w - 1, -3.6), (w + 3.4, 0), (w - 1, 3.6), (-w, 3.6)]; prism([(x * s, q) for x, q in p][::s], -1.7, -.8, B, .3); [ball((x, -1.9, 0), (.7, .4, .8), plain('#4a3a40', .5), 2) for x in (-w + 1.6, w - 2)]
    with put(-1.4, 0, 30, 0, -.1, -.16): cyl((0, 0, 0), (0, 0, 1), 6.6, 6.2, H, 24, .3); cyl((0, 0, 1), (0, 0, 8), 4, 2.4, H, 18); cyl((0, 0, 1), (0, 0, 2.8), 4.2, 3.8, plain('#ffc84a', .6), 18); cyl((0, 0, 7.6), (2.6, 0, 12.6), 2.4, .5, H2, 14); ball((0, 0, 7.8), 2.4, H, 2)
    tuft(-4, -2, 1, 235, '#7a9a4a', '#4a6a3c'); tuft(4.4, -1.6, .7, 236, '#7a9a4a', '#4a6a3c', n=4); moss([(0, -2, .6, 2)], '#6fa04a')


def shade_(c): return '#%02x%02x%02x' % tuple(int(int(c[i:i + 2], 16) * .45 + 255 * .55) for i in (1, 3, 5))      # the same colour, closer to white


def jars(v):
    S = stone('#7f7a92', seed=2); S2 = stone('#686380', seed=4); K = plain('#c89054', .8); sets = (((-7, 5.6, 2.9, '#4ad81e'), (0, 8, 3.2, '#a04aff'), (7, 5, 2.8, '#ff7a1a')), ((-6.4, 7.6, 3.2, '#1ec8d8'), (.6, 4.8, 2.8, '#ff3a94'), (7, 6.6, 3, '#4ad81e')))[v]
    for x in (-8, 8): box(x - 2.6, x + 2.6, -2.6, 3.4, 0, 4.4, S2, .8)
    box(-11.4, 11.4, -3.8, 4.4, 4, 6.6, S, .7)
    for x, h, r, c in sets: cyl((x, 0, 6.6), (x, 0, 6.6 + h), r, r, glow(c, .62), 18, .6); ball((x - .8, -r, 6.6 + h * .5), (1.05, .5, 1.2), glow(shade_(c), 1.1), 2); cyl((x, 0, 6.4 + h), (x, 0, 8.4 + h), r * .72, r * .8, K, 14, .2)
    moss([(-10.4, -3.8, 5.6, 2), (4, -4, 5.4, 1.6), (9.4, -3, .8, 2)], '#6fa04a'); tuft(-11, -2.6, .7, 238 + v, '#7a9a4a', '#4a6a3c', n=4)


# --- The Cold Store ------------------------------------------------------------------------------------------------
def drift(rx, ry, h=2., x=0., y=0.):
    S = FLOOR(); q = 1 if x >= 0 else -1
    ball((x, y, 0), (rx * .84, ry * .84, h), S, 3); ball((x + q * rx * .62, y - ry * .26, 0), (rx * .44, ry * .44, h * .6), S, 2); ball((x - q * rx * .6, y + ry * .1, 0), (rx * .5, ry * .52, h * .7), S, 2)


def sled(v):
    W = wood('#c8925a', 'x', seed=241); W2 = wood('#a87444', 'x', seed=242); R = plain('#e0443c', .35); S = plain('#c4cde0', .3, .4); Rp = plain('#f0e0b8', .9)
    drift(15, 3, 1.4, -1, -6)
    if v != 1:
        for y in (-5.4, 5.4):
            tube([V((-15, y, 1.6)), V((9, y, 1.6)), V((13, y, 2.8)), V((15.6, y, 6)), V((15, y, 9.6)), V((12.4, y, 10.6))], 1.15, R, 8); [cyl((x, y, 1.6), (x, y, 7), 1, 1, W2, 8) for x in (-10, 0, 8)]
        for i in range(4): box(-14, 12, -6.6 + i * 3.5, -3.6 + i * 3.5, 7, 8.6, (W, W2)[i % 2], .3)
        cyl((12.6, -6, 10.4), (12.6, 6, 10.4), 1.05, 1.05, W2, 8); tube([V((14, -5, 9)), V((18, -6.4, 4)), V((15.6, -8.4, 1.4)), V((10, -8.8, 1.2))], .75, Rp, 6)
        if v == 2:      # firewood and a parcel
            for x, z in ((-11, 11), (-5.6, 11), (-8.3, 15.4)): cyl((x, -5.4, z), (x, 1.4, z), 2.7, 2.7, W2, 12); cyl((x, -5.8, z), (x, -5.3, z), 2.3, 2.3, plain('#f0cc94', .7), 12); cyl((x, -5.9, z), (x, -5.7, z), 1, 1, plain('#c8965a', .7), 10)
            box(-2, 7, -4.4, 4, 8.6, 15.6, plain('#2a9a8a', .5), .5); box(1.6, 3.4, -4.7, 4.3, 8.4, 16, plain('#ffd24a', .4), .1); [ball((2.5 + s * 1.9, -.4, 16.8), (1.9, 1.4, 1.2), plain('#ffd24a', .4), 2) for s in (-1, 1)]
        else: ball((-4, 1, 8.8), (7, 4.4, 1.3), SNOW(), 2)
    else:           # a plastic bob
        hull(17, 8, 7, plain('#2a8ae0', .25), plain('#1c5cae', .35), plain('#5ab4ff', .25), -.86, .5, 4.4, .7, rib=plain('#1c5cae', .3)); ball((-8, 0, 5.4), (5, 4.6, 2.6), plain('#ffd24a', .7), 3)
        for s in (-1, 1): cyl((3, s * 7.4, 6.6), (3, s * 7.4, 12), 1, 1, R, 8); ball((3, s * 7.4, 12.6), (1.6, 1.4, 1.6), R, 2)
        tube([V((14.6, -2, 8)), V((19, -4, 3)), V((16, -7.6, 1.2)), V((9, -8.6, 1.2))], .75, Rp, 6)


def snowman(v):
    S = SNOW(); K = plain('#241c34', .5); W = wood('#7a5236', 'z', seed=251); q = .8
    drift(12.4, 5.4, 1.8); ball((0, 0, 6.6), (9.2, 9.2 * q, 9.2 * q), S, 4)
    if v == 0: ball((10.6, -4, 2), (3, 2.4, 2.4), S, 3); [ball((-11 + i * 2.4, -5.4 + i * .4, .4), (1.6, 1, .5), plain('#b8c8ec', .7), 2) for i in range(3)]; return
    ball((0, 0, 18.4), (7, 7 * q, 7 * q), S, 4)
    if v == 1: [ball((0, -5.6, z), (1.1, .7, 1.2), K, 2) for z in (16.4, 20.6)]; tube([V((-6, 0, 19)), V((-13, -1.6, 25))], .95, W, 8); cyl((-11, -1.2, 23), (-11.4, -1.4, 27), .8, .6, W, 6); ball((10.4, -5, 2.6), (3.8, 3, 3), S, 3); ball((-9.6, -5.4, 1.6), (2.2, 1.8, 1.8), S, 2); return
    ball((0, 0, 30), (6.4, 6.4 * q, 6.4 * q), S, 4); [ball((s * 2.6, -4.8, 32), (1.25, .7, 1.5), K, 2) for s in (-1, 1)]; cyl((.2, -4.6, 29.6), (-1.6, -9, 29), 1.5, .5, plain('#ff8a2a', .5), 10); [ball((x, -5, z), (.8, .5, .8), K, 2) for x, z in ((-2.6, 27.6), (-1, 26.8), (1, 26.8), (2.6, 27.6))]
    for s in (-1, 1): prism([(s * 2.4, 35), (s * 6.2, 32.6), (s * 6.4, 40)][::s], -1.2, 1, S, .5)
    R = plain('#e0443c', .85); tube([V((cos(t) * 5.4, sin(t) * 4.4, 24.6)) for t in (i / 20 * tau for i in range(21))], 1.6, R, 8); prism([(2, 24.6), (5.4, 24.6), (6.2, 14.6), (2.8, 14.6)], -6.8, -5.4, R, .4); [box(2.8 + i * 1.3, 3.6 + i * 1.3, -6.8, -5.8, 12.6, 15, plain('#ffd24a', .8), 0) for i in range(3)]
    H = plain('#3a4a8a', .7)
    with put(0, .8, 35.4, 0, 0, .1, (1, .7, 1)): cyl((0, 0, 0), (0, 0, 1.4), 5.6, 5.4, H, 22, .3); cyl((0, 0, 1), (0, 0, 7), 3.6, 3.9, H, 20, .4); cyl((0, 0, 1.4), (0, 0, 3.2), 3.85, 3.9, plain('#ffd24a', .7), 20)
    ball((0, -5.6, 17.4), (1.1, .7, 1.2), K, 2); [ball((s * 7.4, -4, 17), (2.4, 2.1, 2.2), S, 2) for s in (-1, 1)]; [ball((s * 5, -7.4, 1.8), (3.2, 3, 2.2), S, 3) for s in (-1, 1)]; [ball((s * 5 + d, -9.8, 2.6), (.8, .5, .8), plain('#ff9ab8', .7), 2) for s in (-1, 1) for d in (-1.8, 0, 1.8)]


def skis(v):
    A = plain('#e0443c', .3); B = plain('#ffd24a', .35); S = plain('#d4dcf0', .3, .3); K = plain('#241c34', .6); drift(12, 4.6, 2.6)
    for s in (-1, 1):       # poles crossed behind, skis spread in front
        with put(s * 3.4, 2.4, 0, 0, 0, -s * .2): cyl((0, 0, 0), (0, 0, 28), 1.05, 1.05, S, 8); cyl((0, 0, 27), (0, 0, 31), 1.4, 1.4, plain('#3a7ad0', .5), 8)
        with put(s * 5, -1, 0, 0, -.05, s * .09): prism([(-2.1, 0), (2.1, 0), (2.3, 35), (1.5, 40), (0, 42), (-1.5, 40), (-2.3, 35)], -.8, .8, A, .4); box(-2.25, 2.25, -1.2, -.7, 28, 33, B, .1); box(-2.15, 2.15, -1.2, -.7, 7, 9.6, B, .1); box(-1.9, 1.9, -2, -.6, 15, 19.6, K, .4)
    cap = plain('#2a9a8a', .9); ball((-9, -1.4, 41.6), (3.4, 2.6, 2.6), cap, 3); ball((-9.2, -1.4, 44.8), (1.6, 1.3, 1.5), plain('#fff2dc', .9), 2)


def igloo(v):
    """Snow blocks, laid like bricks, and somebody is at home."""
    A = plain('#b4c4e2', .6); B = plain('#94a8d4', .6); D = plain('#4a62a4', .8); Y = glow('#ff9a3a', .85); R = (29, 14, 23)
    o = ball((0, 2, 0), (R[0] - .9, R[1] - .9, R[2] - .9), D, 4); cut(o, box(-60, 60, -60, 60, -60, 0, D, 0))
    def block(t0, t1, q0, q1, m):
        bm = bmesh.new(); P = lambda t, q, k: bm.verts.new((cos(t) * cos(q) * R[0] * k, 2 + sin(t) * cos(q) * R[1] * k, sin(q) * R[2] * k)); ts = [t0 + (t1 - t0) * i / 3 for i in range(4)]
        o = [[P(t, q, 1.) for q in (q0, q1)] for t in ts]; n = [[P(t, q, .93) for q in (q0, q1)] for t in ts]
        for i in range(3): bm.faces.new((o[i][0], o[i + 1][0], o[i + 1][1], o[i][1])); bm.faces.new((o[i][1], o[i + 1][1], n[i + 1][1], n[i][1])); bm.faces.new((n[i][0], n[i + 1][0], o[i + 1][0], o[i][0]))
        bm.faces.new((o[0][0], o[0][1], n[0][1], n[0][0])); bm.faces.new((n[3][0], n[3][1], o[3][1], o[3][0])); obj('b', bm, m, .35)
    for j in range(5):
        n = (18, 16, 13, 9, 5)[j]; q0, q1 = j * pi / 2 / 5.2 + .012, (j + 1) * pi / 2 / 5.2 - .012
        for i in range(n): g = .055 / max(.25, cos((q0 + q1) / 2)) * .5; block((i + (j % 2) * .5) / n * tau + g, (i + 1 + (j % 2) * .5) / n * tau - g, q0, q1, (A, B, A)[(i * 2 + j) % 3])
    ball((0, 2, R[2] - .6), (5, 3.4, 1.4), A, 3)
    # the tunnel
    pr = lambda rx, rz: ell(0, 0, rx, rz, 21, 0, pi); prism(pr(12, 16), -15, -5, B, .8); prism(pr(13, 17.2), -17, -13, A, 1); prism(pr(8.8, 12.4), -17.3, -16.8, Y, 0); prism(pr(5.4, 7.6), -17.6, -17.2, glow('#ffd070', 1.1), 0)
    for i in range(1, 6): t = i / 6 * pi; cyl((cos(t) * 9.2, -17.2, sin(t) * 12.8), (cos(t) * 13.2, -17.2, sin(t) * 17.4), .5, .5, D, 6)
    drift(12, 3.6, 2.2, -20, -7.6); drift(11, 3.4, 2.2, 21, -7.6); drift(5.4, 2.2, 1.6, -15, -15); drift(5.4, 2.2, 1.6, 15.4, -15); ball((0, -17.6, 0), (9.4, 1.8, .8), plain('#d8b078', .7), 2)
    cyl((14, 5, 16), (14, 5, 29), 1.05, .95, wood('#8a5c3a', 'z', seed=261), 8); prism([(14.6, 29), (23, 26.4), (14.6, 23)], 4.6, 5.4, plain('#e0443c', .8), .1)


def frozenpipe(v):
    """A burst pipe and the water that never made it to the ground."""
    P = painted('#c4643c', .3, .5, .45, .1, seed=340); P2 = painted('#9c4a30', .3, .5, .45, .1, seed=341); I = ice(); I2 = ice('#a8dcff', '#ffffff', 1); B = plain('#d4dcf0', .35, .3); K = plain('#141022', .9); rnd = random.Random(5 + v)
    def collar(x, z, r): cyl((x - 1.6, 0, z), (x + 1.6, 0, z), r, r, P2, 26, .4); [ball((x, cos(t) * -(r - .2), z + sin(t) * (r - .2)), (1, 1, 1), B, 2) for t in (-.5, .5, 1.4)]
    def icicle(x, y, z, l, r=1.25): cyl((x, y, z), (x, y, z - l), r, .2, I2, 7)
    if v == 0:      # a fountain, frozen in mid-air
        z = 8; cyl((-27, 0, z), (-5, 0, z), 5.6, 5.6, P, 28); cyl((5, 0, z), (27, 0, z), 5.6, 5.6, P, 28); [collar(x, z, 7) for x in (-24, -10, 10, 24)]; cyl((-5.4, 0, z), (5.4, 0, z), 4.4, 4.4, K, 20)
        for i, (x, h, r, y) in enumerate(((-18, 24, 1.9, .6), (18, 23, 1.9, .6), (-13, 31, 2.1, -.4), (13, 30, 2.1, -.4), (-8, 37, 2.3, 1), (8, 36, 2.3, 1), (-5, 28, 2, -3), (5, 27, 2, -3), (0, 39, 2.6, 0))):    # jets that rise, bend and drip
            m = (I, I2)[i % 2]; end = (5, 7, 3, 4, 14, 15, 9, 8, 24)[i]; p = [V((x * sin(t * pi / 2) ** 1.15, y * 1.4 * t, z + (h - z) * sin(min(1, t / .62) * pi / 2) - (max(0, t - .62) / .38) ** 1.7 * (h - end))) for t in (k / 14 for k in range(15))]
            for k, (a, b) in enumerate(zip(p, p[1:])): r0, r1 = (r * (1.25 - .05 * j - (.5 if j > 13 else 0)) for j in (k, k + 1)); cyl(a, b, r0, max(.25, r1), m, 8); ball(b, max(.25, r1), m, 2)
            [icicle(q.x, q.y - .8, q.z, rnd.uniform(3, 6), .95) for q in p[9:12:2] if abs(x) > 6]
        ball((0, -4, 0), (13, 4.6, 3.4), I2, 3); [icicle(x, -4.8, z - 2, l) for x, l in ((-20.6, 5), (-16, 4), (15.4, 5), (20.4, 4))]; ball((-18, .6, z + 5), (4.4, 3.4, 1.4), SNOW(), 2); ball((17.6, .6, z + 5), (4, 3.4, 1.4), SNOW(), 2)
    else:           # a fall out of a broken elbow
        cyl((-19, 0, 0), (-19, 0, 25), 5.6, 5.6, P, 28); ball((-19, 0, 27), (6, 6, 6), P, 4); cyl((-19, 0, 27), (-3, 0, 27), 5.6, 5.6, P, 28); collar(-9.6, 27, 7); cyl((-3.2, 0, 27), (-2.9, 0, 27), 4.7, 4.7, K, 24); [cyl((-19, 0, z), (-19, 0, z + 3), 7, 7, P2, 26, .4) for z in (5, 18)]
        for i in range(15):     # strands of ice, bending from the mouth to the ground
            y = -3.6 + (i % 5) * 1.6; r = rnd.uniform(1.6, 2.5); k = i / 14; x1 = -1 + k * 20; m = (I, I2)[i % 2]; p = [V((-3.4, y * .7, 25 + k * 4)), V((x1 * .55, y - .6, 26 + k * 4)), V((x1 * .92, y - 1, 17 + k * 3)), V((x1, y - 1.4, 1))]
            for a, b in zip(p, p[1:]): cyl(a, b, r, r, m, 8); ball(b, r, m, 2)
        ball((9, -2.4, 0), (16, 6, 3.4), I2, 3); [icicle(x, -4.8, 23, l) for x, l in ((-13.4, 8), (-6, 6))]; ball((-18, .8, 32.6), (5, 3.4, 1.3), SNOW(), 3)
    drift(8, 3, 1.8, -19, -5.6); drift(7, 2.6, 1.6, 21, -5)


def heater(v):
    S = plain('#c4cde0', .25, .4); D = painted('#6a7498', .15, .4, .35, .2, seed=345); O = glow('#ff7a1e', 1.15); O2 = glow('#ffd070', 1.6); K = plain('#2a2440', .6)
    with put(k=(1, .56, .92)):
        cyl((0, 0, 0), (0, 0, 2), 6.6, 6.4, D, 24, .4); cyl((0, 0, 2), (0, 0, 13), 5, 5, D, 24, .5); cyl((0, 0, 13), (0, 0, 14.6), 5.4, 3, S, 24, .2); cyl((0, 0, 14), (0, 0, 20), 1.5, 1.5, S, 12); cyl((0, 0, 19.6), (0, 0, 21), 4.4, 4.8, S, 22, .2); cyl((0, 0, 21), (0, 0, 31), 3.9, 4.7, O, 22)
        for i in range(7): t = pi + (i + .5) / 7 * pi; cyl((cos(t) * 4, sin(t) * 4, 21), (cos(t) * 4.8, sin(t) * 4.8, 31), .4, .4, K, 5)
        cyl((0, 0, 31), (0, 0, 32.2), 9.4, 9, S, 30, .3); cyl((0, 0, 32.2), (0, 0, 35), 8.6, 2, S, 30); ball((0, 0, 35.4), (1.6, 1.6, 1.2), D, 2)
    ball((0, -2.6, 25), (1.8, .6, 2.6), O2, 2); box(-1.8, 1.8, -3.4, -2.4, 5, 9.4, K, .2); ball((0, -3.6, 7.4), (1, .5, 1.1), glow('#ff5a3a', 1.2), 2); drift(8, 3, 1.4, 0, -4.4)


# --- Anywhere ------------------------------------------------------------------------------------------------------
def campfire(v):
    """The place for a fire; the flame itself is drawn by the game."""
    W = wood('#8a5c3c', 'x', seed=271); W2 = wood('#4a3230', 'x', seed=272); rnd = random.Random(12); S = [stone(c, seed=i) for i, c in enumerate(('#8a849e', '#6e6986', '#a09ab2'))]
    ball((0, 0, 0), (10.6, 6.6, .7), plain('#1e1620', .95), 3)
    for i in range(12): t = i / 12 * tau; ball((cos(t) * 12.2, sin(t) * 7.6, 1), (2.7 + rnd.random() * .6, 2.1, 2.1 + rnd.random() * .5), S[i % 3], 2)
    for i in range(16): t = rnd.random() * tau; r = rnd.random() ** .6; ball((cos(t) * r * 7.4, sin(t) * r * 4.4 - .4, 1), (1.5, 1.1, 1), glow(('#ff5a1e', '#ffa034', '#ff3a1a')[i % 3], 1.5), 2)
    for i, (a, l) in enumerate(((.35, 8.6), (2.5, 8.4), (3.7, 7.6), (5.5, 8), (1.5, 6))): p = V((cos(a) * l, sin(a) * l * .62, 1.6)); q = V((-cos(a) * 1.6, -sin(a), 5.4 + i * .5)); cyl(p, q, 1.6, 1.4, (W, W2)[i % 2], 10); ball(q, (1.5, 1.4, 1.3), glow('#ff6a1e', 1.4), 2); cyl(p + (p - q).normalized() * .1, p + (p - q).normalized() * .3, 1.35, 1.35, plain('#e8bc84', .8), 10)


def logseat(v):
    W = wood('#8a6248', 'x', seed=281 + v); C = plain('#e8c08a', .75); C2 = plain('#b88a5a', .8); K = plain('#5a4034', .9)
    cyl((-17, 1, 5), (17, 1, 5), 5.4, 5.2, W, 18, .3)
    if v == 0: box(-16.4, 16.4, -2.8, 5, 8.6, 10.2, C, .4); [box(-15 + i * 8, -9 + i * 8, .4 + (i % 2) * 1.6, 1.2 + (i % 2) * 1.6, 10, 10.4, C2, 0) for i in range(4)]
    else:
        n = 6; bm = None
        for i in range(n):      # a striped blanket over the log
            x0 = -14 + i * 2.2; p = [(-4.8, 3), (-5.2, 6), (-4.2, 8.6), (-1.6, 10.8), (1.6, 11.1), (4.4, 9.4)]; bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for y, z in p]; b = [bm.verts.new((x0 + 2.2, y, z)) for y, z in p]; [bm.faces.new((a[j], b[j], b[j + 1], a[j + 1])) for j in range(5)]; o = obj('blanket', bm, plain(('#c8484a', '#ffd28a', '#c8484a', '#c8484a', '#3f8ac0', '#c8484a')[i], .9), smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .7
        cyl((8, .4, 9.8), (8, .4, 14.4), 2.3, 2.3, plain('#3f8ac0', .3), 16, .2); cyl((8, .4, 14.2), (8, .4, 14.7), 2.4, 2.4, plain('#f4ecdc', .4), 16); cyl((8, .4, 14.6), (8, .4, 14.8), 1.6, 1.6, plain('#5a3020', .4), 12)
    for r, m in ((4.7, C), (3.2, C2), (1.9, C)): cyl((17, 1, 5), (17.4 + (4.7 - r) * .1, 1, 5), r, r, m, 18)
    cyl((-8, -3.4, 5), (-10.6, -7, 7.4), 1.6, 1.1, W, 10) if v == 0 else None; ball((-10.7, -7.1, 7.5), (1.1, .5, 1.1), C, 2) if v == 0 else None
    moss([(13, -3.4, 6, 2.4), (9.6, -4, 4, 1.8), (-15, -2.6, 8, 2)][v:]); tuft(-16, -4.6, .9, 285 + v); tuft(14, -5, .8, 287 + v, n=4)


def camptent(v):
    """0 a ridge tent, 1 a dome, 2 a tepee: all with a lamp inside."""
    Y = glow('#ffd890', 1.3); R = plain('#e8d8b0', .85); P = wood('#a87a4c', 'z', seed=291); K = plain('#3a2430', .9)
    if v == 0:
        A = lit('#d8702c', (0, 4, 6), 24, .3); A2 = lit('#b8501f', (0, 4, 6), 24, .28); w, d, h = 23, 11, 29
        quad([(0, -d, h), (0, d, h - 2), (-w, d, 0), (-w, -d, 0)], A, .6); quad([(0, -d, h), (0, d, h - 2), (w, d, 0), (w, -d, 0)], A2, .6); quad([(-w + 1, d - 1, 0), (w - 1, d - 1, 0), (0, d - 1, h - 3)], glow('#ffc65c', .95), .3); quad([(-w + 2, -d + 1, .3), (w - 2, -d + 1, .3), (w - 2, d - 2, .3), (-w + 2, d - 2, .3)], glow('#e89a48', .8), .2)
        for s in (-1, 1): quad([(s * .4, -d - .2, h - .6), (s * w * .98, -d - .2, 0), (s * w * .6, -d - 3, .2), (s * 3.8, -d - .6, h * .5)], (A, A2)[s > 0], .6); cyl((s * 2, -d - .8, h + 3.4), (-s * 1.2, -d - .8, h - 2), 1, 1, P, 8); cyl((s * w, -d, .5), (s * (w + 4.6), -d - 2.6, 0), .55, .55, R, 6); cyl((s * w, d, .5), (s * (w + 4.6), d - 1, 0), .55, .55, R, 6)
        ball((0, 1, 15), (2.6, 2, 3), Y, 3); cyl((0, 1, 17.6), (0, 1, 22), .5, .5, K, 6); ball((3, -6, 2), (7, 3.4, 2.2), plain('#3f7ac0', .9), 3); ball((-5, -6, 3), (3, 2.6, 1.8), plain('#fff2dc', .9), 2)
        quad([(-w * .46, -3, h * .54 + .7), (-w * .46, 4, h * .52 + .7), (-w * .74, 4, h * .25 + .7), (-w * .74, -3, h * .26 + .7)], plain('#ffd28a', .85), .4)
    elif v == 1:
        at = (0, 4, 8); C = [lit(c, at, 25, .28) for c in ('#2aa8a0', '#f4e0b0', '#2aa8a0', '#1f8c8c', '#2aa8a0', '#f4e0b0', '#2aa8a0')]; n = 7; R3 = (24, 15, 25)
        for i in range(n):
            bm = bmesh.new(); u0, u1 = i / n * pi, (i + 1) / n * pi; g = [[bm.verts.new((-cos(u) * R3[0] * (1 - .02 * sin((u - u0) / (u1 - u0) * pi)), R3[1] * sin(w) * (sin(u) ** .6), R3[2] * cos(w) * sin(u) * (1 + .03 * sin((u - u0) / (u1 - u0) * pi)))) for w in (-pi / 2 + k / 14 * pi for k in range(15))] for u in (u0 + (u1 - u0) * a / 5 for a in range(6))]
            [bm.faces.new((g[a][b], g[a + 1][b], g[a + 1][b + 1], g[a][b + 1])) for a in range(5) for b in range(14)]; o = obj('dome', bm, C[i], smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .5
        for i in range(n + 1): u = i / n * pi; p = [V((-cos(u) * R3[0] * 1.01, R3[1] * 1.03 * sin(w) * max(.02, sin(u)) ** .6, R3[2] * 1.02 * cos(w) * sin(u) + .2)) for w in (-pi / 2 + k / 12 * pi for k in range(13))]; tube(p, .6, plain('#125a62', .5), 6) if 0 < i < n else None
        ar = lambda rx, rz: ell(0, 0, rx, rz, 21, 0, pi); prism(ar(10.4, 17), -16.4, -8, lit('#1f8c8c', at, 25, .28), .5); prism(ar(8, 14), -16.8, -16.2, glow('#ffc65c', .95), 0); prism([(-8, 0), (-2.4, 0), (-1, 13.6)] + ar(8, 14)[11:], -17.4, -16.7, lit('#f4e0b0', at, 25, .3), .1); prism([(1, 0), (6.4, 0), (5.8, 5), (1, 7)], -17.2, -16.7, plain('#a8623c', .9), 0)
        for s in (-1, 1): cyl((s * 22, -6, 4), (s * 28, -9, 0), .55, .55, R, 6)
        ball((0, 0, R3[2] + .4), (4.6, 3, 1.2), plain('#f4e0b0', .8), 2)
    else:
        at = (0, 4, 9); A = lit('#dcc090', at, 26, .28); B = lit('#d8503c', at, 26, .3); C = lit('#3a8ac0', at, 26, .3); n = 12; Rb, h = 21, 38
        for i in range(n):
            t0, t1 = i / n * tau - pi / 2 + tau / n / 2, (i + 1) / n * tau - pi / 2 + tau / n / 2
            for z0, z1, m in ((0, 6, C if i % 2 else A), (6, 21, A), (21, 26, B), (26, 34, A)): r0, r1 = (1 - z0 / 42), (1 - z1 / 42); quad([(cos(t0) * Rb * r0, sin(t0) * Rb * .62 * r0, z0), (cos(t1) * Rb * r0, sin(t1) * Rb * .62 * r0, z0), (cos(t1) * Rb * r1, sin(t1) * Rb * .62 * r1, z1), (cos(t0) * Rb * r1, sin(t0) * Rb * .62 * r1, z1)], m, .5)
        for i in range(6): t = i / 6 * tau + .3; cyl((cos(t) * 3.6, sin(t) * 2.4, 32), (-cos(t) * 5, -sin(t) * 3, 46), 1.05, .9, P, 8)
        prism([(-8.4, 0), (8.4, 0), (0, 22)], -14.2, -11, glow('#ffc65c', .95), .1); [quad([(0, -11.2, 25), (s * 11, -14.6, 0), (s * 7, -16, 0), (s * 1.4, -12.4, 15)], (B, C)[s > 0], .6) for s in (-1, 1)]; [ball((x, -11.4 + abs(x) * .1, 14), (1.7, .7, 2), (C, B)[x > 0], 2) for x in (-10, 10)]; ball((1.4, -14.8, 2), (4, 1, 2.6), plain('#7a4a8a', .9), 2)
        for s in (-1, 1): cyl((s * 19, -4, 1), (s * 25, -6, 0), .55, .55, R, 6)
    tuft((-27, -24, -20)[v], (-12, -9, -9)[v], .9, 295 + v); tuft((24, 23, 17)[v], (-13, -10, -11)[v], .8, 298 + v, n=4)


def telescope(v):
    """Brass on three legs, pointed at whatever is up there."""
    B = plain('#eab04a', .25, .4); B2 = plain('#b87a30', .3, .4); W = wood('#8a5434', 'z', seed=301); K = plain('#2a2038', .5)
    for x, y in ((-10, -5), (10, -4), (1, 7)): cyl((x, y, 0), (0, 0, 24), 1.3, 1.5, W, 9); cyl((x, y, 0), (x * .94, y * .94, 1.8), 1.7, 1.7, B2, 9)
    cyl((-5.4, -2.7, 11), (5.4, -2.2, 11), .8, .8, B2, 8); cyl((5.4, -2.2, 11), (.5, 3.8, 11), .8, .8, B2, 8); cyl((-5.4, -2.7, 11), (.5, 3.8, 11), .8, .8, B2, 8); cyl((0, 0, 22), (0, 0, 28), 2.6, 1.9, B2, 16, .2); ball((0, 0, 29), (2.6, 2.2, 2.6), B, 3)
    with put(0, -.6, 31, 0, 0, .98):
        cyl((0, 0, -13), (0, 0, 4), 3, 3, B, 20, .2); cyl((0, 0, 3), (0, 0, 16), 4, 4.3, B, 22, .2); cyl((0, 0, 15), (0, 0, 18), 5, 5.2, B2, 22, .3); cyl((0, 0, 17.9), (0, 0, 18.2), 4.2, 4.2, glass('#2a5a9a', '#5a9aff', .35), 22); cyl((0, 0, -18), (0, 0, -12.6), 2.1, 2.1, B2, 16, .2); cyl((0, 0, -20), (0, 0, -17.6), 2.7, 2.7, K, 16, .3)
        for z in (-6, 3): cyl((0, 0, z), (0, 0, z + 1.6), 4.3 if z > 0 else 3.5, 4.3 if z > 0 else 3.5, B2, 20)
        cyl((-4.6, -1.4, -9), (-4.6, -1.4, 3), 1.1, 1.1, K, 10)
    tuft(-11.4, -6, .7, 303, n=4); tuft(11, -5.4, .7, 304, n=4)


def backpack(v):
    G = plain('#d8663a', .75); G2 = plain('#a8442c', .8); S = plain('#f0cc8a', .7); B = plain('#ffd24a', .3, .3); M = plain('#3f8aa8', .85)
    with put(0, 0, 0, 0, -.12, k=(1.05, .9, .84)): box(-6, 6, -3, 4, 0, 13, G, 2.4); ball((0, .6, 12.6), (6.2, 4.2, 3.4), G2, 3); box(-6, 6, -3.6, 0, 9.4, 13, G2, 1); box(-4.4, 4.4, -5, -2.6, 1.2, 7.4, G2, 1.2); [box(x - .8, x + .8, -4.2, -3, 7, 12, S, .2) for x in (-3.2, 3.2)]; [box(x - 1, x + 1, -4.6, -3.8, 7.4, 9, B, .2) for x in (-3.2, 3.2)]; cyl((-6.6, .4, 17), (6.6, .4, 17), 2.5, 2.5, M, 16, .4); [cyl((s * 6.6, .4, 17), (s * 6.9, .4, 17), 1.6, 1.6, S, 14) for s in (-1, 1)]; [cyl((x - .7, .4, 17), (x + .7, .4, 17), 2.8, 2.8, S, 14) for x in (-3.2, 3.2)]
    ball((7.4, -1, 4.4), (2, 1.8, 3.4), plain('#7fd0c0', .3), 3); tuft(-7.4, -3, .7, 305, n=4)


def guitar(v):
    W = plain('#e08a3a', .25); D = plain('#8a4420', .35); K = plain('#2a1828', .5); N1 = plain('#7a4a30', .5); S = plain('#fff2dc', .4)
    ball((0, 2.4, 0), (6, 3, 3.4), stone('#7f7a98', seed=2), 2)
    with put(0, 0, .6, 0, -.2, .14, (1, 1, .88)):
        body = []
        for i in range(40): t = i / 40 * tau; z = 7 - 7 * cos(t); w = 5.9 if z < 7 else 4.6; body.append((math.copysign(1, sin(t)) * abs(sin(t)) ** .8 * (w - 1.5 * math.exp(-((z - 8.4) / 1.7) ** 2)), z))
        prism(body, -1.6, 1.4, D, .6); prism([(x * .86, 7 + (z - 7) * .9) for x, z in body], -2, -1.5, W, .1); deco(ell(0, 8, 2.1, 2.4), -2, K, .3); box(-2.4, 2.4, -2.6, -1.9, 2.8, 4.2, K, .1); box(-1.15, 1.15, -2.4, -.8, 9.6, 24, N1, .2); [box(-1.15, 1.15, -2.6, -2.3, z, z + .6, S, 0) for z in (13.6, 16.6, 19.4, 22)]; prism([(-1.4, 23.6), (1.4, 23.6), (2.1, 28.6), (-2.1, 28.6)], -2.2, -.8, D, .3); [ball((s * 2.6, -1.4, z), (.9, .7, .8), S, 2) for s in (-1, 1) for z in (25.4, 27.8)]; box(-.35, .35, -2.75, -2.4, 3.6, 24, S, 0)
    tuft(-6, -1.4, .7, 307, n=4); tuft(6, -1.6, .7, 308, n=4)


# --- the list ------------------------------------------------------------------------------------------------------
def sized(f, k):
    """The same model a little smaller: k = {variant: (x, y, z)}."""
    def g(v):
        if v not in k: return f(v)
        with put(k=k[v]): f(v)
    return g


deckchair = sized(deckchair, {0: (1.08, .86, .82), 1: (1, .74, .74), 2: (1, .74, .74)}); snowman = sized(snowman, {2: (1, .96, .83)}); heater = sized(heater, {0: (1, 1, .84)}); witchsign = sized(witchsign, {0: (.88, .9, .86)})


def back(f, d):
    """The game blocks the ground from the anchor upwards and sorts by it, so a deep thing has its front edge there, not its middle."""
    def g(v):
        with put(0, d, 0): f(v)
    return g


skis = sized(skis, {0: (1, 1, .92)}); camptent = sized(camptent, {2: (1.04, .96, .86)}); belltower = sized(belltower, {0: (.96, 1, .9)})
igloo = back(igloo, 14); camptent = back(camptent, 12); stairset = back(stairset, 10); lifeguard = back(lifeguard, 7); bleacher = back(bleacher, 11); barrelraft = back(barrelraft, 7); frozenpipe = back(frozenpipe, 6); rowboat = back(rowboat, 6); canoe = back(canoe, 4); sled = back(sled, 5); barrier = back(barrier, 3)

PROPS = {
    'w_tomb': (tomb, range(10), 44, 38, 15, 28),
    'w_candles': (candles, range(4), 34, 26, 13, 18),
    'w_iron': (iron, range(4), {0: (32, 36, 16, 32), 1: (24, 52, 7, 38), 2: (46, 50, 12, 42), 3: (112, 74, 40, 64)}, 0, 0, 0),
    'w_catangel': (catangel, range(1), 78, 72, 27, 60),
    'w_wreath': (wreath, range(2), 26, 24, 12, 13),
    'w_opengrave': (opengrave, range(1), 66, 42, 25, 28),
    'w_belltower': (belltower, range(1), 80, 88, 29, 74),
    'w_graveLamp': (gravelamp, range(1), 34, 44, 11, 36),
    'w_quarter': (quarter, range(2), {0: (98, 66, 34, 48), 1: (94, 66, 33, 48)}, 0, 0, 0),
    'w_halfpipe': (halfpipe, range(1), 206, 94, 94, 68),
    'w_rampup': (rampup, range(2), 72, 44, 27, 28),
    'w_grindrail': (grindrail, range(2), {0: (88, 28, 38, 20), 1: (26, 82, 9, 47)}, 0, 0, 0),
    'w_funbox': (funbox, range(1), 90, 46, 40, 30),
    'w_stairset': (stairset, range(1), 94, 62, 34, 52),
    'w_tagwall': (tagwall, range(4), 148, 64, 55, 48),
    'w_tyres': (tyres, range(3), 54, 36, 23, 24),
    'w_boombox': (boombox, range(1), 48, 30, 17, 25),
    'w_barrier': (barrier, range(2), 62, 34, 22, 25),
    'w_flood': (flood, range(1), 40, 82, 14, 74),
    'w_bleacher': (bleacher, range(1), 124, 56, 44, 47),
    'w_spraycans': (spraycans, range(1), 28, 20, 12, 13),
    'w_parasol': (parasol, range(4), 86, 64, 27, 52),
    'w_towel': (towel, range(5), 38, 26, 18, 14),
    'w_sandcastle': (sandcastle, range(3), 48, 42, 20, 28),
    'w_buoy': (buoy, range(2), 38, 38, 13, 27),
    'w_tiki': (tiki, range(2), 34, 48, 11, 41),
    'w_lifeguard': (lifeguard, range(1), 92, 82, 28, 73),
    'w_surf': (surf, range(4), 46, 54, 15, 46),
    'w_rowboat': (rowboat, range(3), 72, 44, 33, 34),
    'w_anchor': (anchor, range(1), 52, 44, 19, 34),
    'w_net': (net, range(2), 68, 42, 25, 33),
    'w_bottle': (bottle, range(1), 28, 20, 10, 12),
    'w_deckchair': (deckchair, range(3), 48, 36, 17, 25),
    'w_jetty': (jetty, range(1), 34, 30, 11, 20),
    'w_barstool': (barstool, range(1), 32, 32, 10, 24),
    'w_post': (post, range(3), 34, 38, 11, 30),
    'w_bug': (bug, range(2), 48, 58, 18, 50),
    'w_cauldron': (cauldron, range(1), 60, 48, 25, 33),
    'w_bones': (wbones, range(2), 46, 30, 21, 19),
    'w_skullpole': (skullpole, range(1), 42, 56, 14, 47),
    'w_canoe': (canoe, range(2), 74, 40, 34, 29),
    'w_barrelraft': (barrelraft, range(1), 74, 50, 27, 42),
    'w_witchsign': (witchsign, range(1), 50, 46, 16, 38),
    'w_jars': (jars, range(2), 42, 32, 16, 23),
    'w_sled': (sled, range(3), 50, 38, 21, 29),
    'w_snowman': (snowman, range(3), 58, 50, 19, 38),
    'w_skis': (skis, range(1), 50, 56, 16, 46),
    'w_igloo': (igloo, range(1), 86, 66, 36, 51),
    'w_frozenpipe': (frozenpipe, range(2), 88, 56, 35, 47),
    'w_heater': (heater, range(1), 38, 40, 13, 31),
    'w_campfire': (campfire, range(1), 42, 30, 19, 18),
    'w_logseat': (logseat, range(2), 52, 32, 22, 21),
    'w_tent': (camptent, range(3), 84, 66, 36, 56),
    'w_telescope': (telescope, range(1), 64, 60, 20, 47),
    'w_backpack': (backpack, range(1), 40, 32, 13, 24),
    'w_guitar': (guitar, range(1), 36, 40, 12, 32),
}

FOOT = {
    'w_tomb': [16, 6], 'w_tomb:9': [10, 4], 'w_candles': 0, 'w_iron': [32, 5], 'w_iron:1': [6, 16], 'w_iron:2': [13, 10], 'w_iron:3': 0, 'w_catangel': [30, 16], 'w_wreath': 0, 'w_opengrave': [36, 14], 'w_belltower': [38, 14], 'w_graveLamp': [9, 6],
    'w_quarter': [60, 28], 'w_quarter:1': [52, 20], 'w_halfpipe': [158, 30], 'w_rampup': [42, 18], 'w_grindrail': [66, 4], 'w_grindrail:1': [4, 62], 'w_funbox': [74, 20], 'w_stairset': [58, 22], 'w_tagwall': [102, 8], 'w_tyres': 9, 'w_tyres:2': [40, 6],
    'w_boombox': [22, 6], 'w_barrier': [32, 10], 'w_flood': 5, 'w_bleacher': [78, 24], 'w_spraycans': 0,
    'w_parasol': 3, 'w_towel': 0, 'w_sandcastle': [28, 10], 'w_buoy': 6, 'w_tiki': 3, 'w_lifeguard': [32, 14], 'w_surf': 4, 'w_rowboat': [48, 13], 'w_anchor': [18, 6], 'w_net': [36, 4], 'w_bottle': 0, 'w_deckchair': [18, 9], 'w_jetty': 5, 'w_barstool': 4,
    'w_post': 3, 'w_bug': 3, 'w_cauldron': [30, 18], 'w_bones': 0, 'w_skullpole': 4, 'w_canoe': [50, 10], 'w_barrelraft': [44, 18], 'w_witchsign': 3, 'w_jars': [24, 8],
    'w_sled': [28, 12], 'w_snowman': 8, 'w_skis': [14, 5], 'w_igloo': [58, 30], 'w_frozenpipe': [52, 10], 'w_heater': 6,
    'w_campfire': [26, 16], 'w_logseat': [36, 10], 'w_tent': [46, 22], 'w_telescope': [20, 10], 'w_backpack': 0, 'w_guitar': 0,
}

# For pack.py (read as text, literals only). STAMPS: small pictures set on whole pixels. SHRINK: a thing that tiles must keep the pixel grid.
STAMPS = {
    'w_tomb:0': [{'at': (0, -1.6, 13.6), 'text': '{bigpaw}', 'face': '#3a3352', 'foot': '#443c5e', 'shade': '#b8b2d0'}],
    'w_tomb:1': [{'at': (0, -1.9, 10.6), 'text': '{paw}', 'face': '#4a3c40', 'shade': '#cbbeb0'}],
    'w_tomb:5': [{'at': (3, -1.8, 15.4), 'text': '{heart}', 'face': '#2c2a48', 'shade': '#8e94b8'}],
    'w_tomb:6': [{'at': (-4, -1.6, 13), 'text': '{heart}', 'face': '#e0506e', 'foot': '#b03a58', 'shade': '#5a5474'}, {'at': (4.6, -1.4, 9.6), 'text': '{heart}', 'face': '#e0506e', 'foot': '#b03a58', 'shade': '#6a5c60'}],
    'w_tomb:9': [{'at': (0, -1.4, 6), 'text': '{paw}', 'face': '#3a3352', 'shade': '#b8b2d0'}],
    'w_catangel': [{'at': (0, -6.6, 8), 'text': '{heart}', 'face': '#ffcf6a', 'foot': '#d8963a', 'shade': '#3a3552'}],
    'w_halfpipe': [{'at': (66, -17, 17), 'text': '{bigpaw}', 'face': '#fff4e0', 'foot': '#ffd8c8', 'shade': '#a01e50'}],
    'w_barrelraft': [{'at': (13.4, 3.6, 19.8), 'text': '{paw}', 'face': '#5a2a4a'}],
}
SHRINK = {
    'w_iron': {'phase': (0, 0)}, 'w_iron:2': {'phase': (0, 0), 'reach': 34}, 'w_iron:3': {'phase': (0, 0), 'reach': 72}, 'w_grindrail': {'phase': (0, 0)}, 'w_quarter': {'phase': (0, 0), 'reach': 64}, 'w_halfpipe': {'reach': 111}, 'w_tagwall': {'reach': 93, 'colors': 48},
    'w_belltower': {'reach': 50}, 'w_catangel': {'reach': 50}, 'w_graveLamp': {'reach': 22}, 'w_flood': {'reach': 25}, 'w_bug': {'reach': 28}, 'w_skullpole': {'reach': 27}, 'w_telescope': {'reach': 43}, 
    # 'bare': the ground's own colour and how far above the anchor it may reach; there the dark outline is left away
    'w_parasol': {'bare': ('#a8926a', 6)}, 'w_sandcastle': {'bare': ('#a8926a', 5)}, 'w_tiki': {'reach': 22, 'bare': ('#a8926a', 5)}, 'w_lifeguard': {'bare': ('#a8926a', 11)}, 'w_surf': {'reach': 30, 'bare': ('#a8926a', 5)}, 'w_rowboat': {'bare': ('#a8926a', 6)},
    'w_anchor': {'bare': ('#a8926a', 4)}, 'w_net': {'bare': ('#a8926a', 4)}, 'w_bottle': {'bare': ('#a8926a', 3)}, 'w_deckchair': {'bare': ('#a8926a', 2)},
    'w_sled': {'bare': ('#a2b2d2', 7)}, 'w_snowman': {'bare': ('#a2b2d2', 4)}, 'w_skis': {'reach': 33, 'bare': ('#a2b2d2', 5)}, 'w_igloo': {'bare': ('#a2b2d2', 20)}, 'w_frozenpipe': {'bare': ('#a2b2d2', 10)}, 'w_heater': {'bare': ('#a2b2d2', 3)},
}
