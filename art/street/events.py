"""What happens on the street (supply drop, taco truck, ATM, Lucky Claw, dealer) and the bigger things the skills throw.

The thrown ones are drawn by their middle and may spin, so they carry no ground shadow (dark=0 in pack.py)."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone
from plaza import tube, paw

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin


def supply(v):
    W = wood('#b08048', 'x', seed=51); D = wood('#7e5832', 'z', seed=52); G = painted('#4c7a42', rust=.2, grime=.4, gloss=.4, seed=401); S = plain('#b8bece', .3, .8)
    box(-8.4, 8.4, .6, 8.6, 0, 11, D, .2)
    for i in range(3): box(-8.8, 8.8, 0, .8, .3 + i * 3.7, 3.7 + i * 3.7, W, .2); box(-8.8, 8.8, .4 + i * 2.9, 3 + i * 2.9, 10.8, 11.8, W, .2)
    for x in (-8.9, 7.1): box(x, x + 1.8, -.6, .6, 0, 11.8, D, .2)
    for x in (-4, 4): box(x - 1, x + 1, -.8, 9, 0, 12.2, G, .2)
    box(-1.6, 1.6, -.9, 0, 4, 7.6, S, .3); paw(0, 4.4, 12.4, .01, G)
    for x in (-8, 8):
        for y in (.6, 8): cyl((x, y, 11.6), (x, y, 13), .6, .6, S, 8)
    cyl((6, 5, 12), (6.8, 5, 15.4), .8, .8, plain('#c83a3a'), 8); ball((7, 5, 16.2), 1.5, glow('#ff6a4a', 1.5), 2)


def chute(v):
    R = plain('#d8483a', .75); C = plain('#f4ead6', .75); K = plain('#3a3a48', .7); n = 10; m = 7; cz = 23
    for i in range(n):    # a canopy of ten panels, each bulging between its seams
        bm = bmesh.new(); g = []
        for a in range(5):
            t = (i + a / 4) / n * tau; b = 1 + .07 * sin(a / 4 * pi)
            g.append([bm.verts.new((cos(t) * 18 * cos(q) * b, sin(t) * 9 * cos(q) * b, cz + 14 * sin(q) * (1 + .04 * sin(a / 4 * pi)))) for q in (j / m * pi / 2 * .98 for j in range(m + 1))])
        for a in range(4):
            for j in range(m): bm.faces.new((g[a][j], g[a + 1][j], g[a + 1][j + 1], g[a][j + 1]))
        o = obj('p', bm, R if i % 2 else C, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .5
        t = i / n * tau; tube([(cos(t) * 18, sin(t) * 9, cz), (cos(t) * 3, sin(t) * 2, 0)], .28, K, 5)
    ball((0, 0, cz + 14), (1.6, 1.2, .8), K, 2)


def truck(v):
    """The taco truck: hatch open, warm light, the neon sign on the roof."""
    Y = plain('#f2c83e', .28); C = plain('#fff4dc', .35); R = plain('#d8443a', .5); K = plain('#15161f', .6); S = plain('#b8bece', .3, .8); G = glass('#1a2c48'); d = 15
    for x in (-18, 17):
        for y in (.4, d - .6): cyl((x, y - 1, 4.2), (x, y + 1, 4.2), 4.4, 4.4, K, 24); cyl((x, y - 1.3, 4.2), (x, y + 1.2, 4.2), 2.2, 2.2, S, 14)
    prism([(-29, 3), (28, 3), (28, 27), (-19, 27), (-21, 26), (-26, 16), (-29, 14)], .6, d, Y, .8); box(-28.8, 28.2, .2, 1, 8, 10, R, .2); box(-29.6, 28.4, .2, d + .4, 2.4, 4, K, .3)
    prism([(-25, 15.6), (-18.4, 15.6), (-18.4, 24), (-21.4, 24)], .2, 1, G, .1); bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((-27, 2, 15.4), (-27, d - 1.4, 15.4), (-21.9, d - 2, 25.4), (-21.9, 2.6, 25.4))]); obj('ws', bm, G)
    box(-30, -28.6, 1.4, 4, 7, 9.6, glow('#fff0c0', 1.5), .2); box(27.6, 28.8, 1, 3, 7, 10, glow('#ff4a3a', 1.2), .2)
    # The hatch: a lit kitchen with pots, a counter with tacos.
    box(-13, 21, .2, .9, 11, 24, glow('#ffc267', 1.15), .1); box(-13.8, 21.8, -.1, .8, 23.6, 25, C, .2)
    for x in (-13.8, 21): box(x, x + .9, -.1, .8, 11, 24, C, .1)
    for x, r, h, c in ((-8, 2.2, 5, '#4a5064'), (-2, 1.7, 3.6, '#c8584a'), (15, 2.4, 4.6, '#4a5064')): cyl((x, .2, 12), (x, .2, 12 + h), r, r, plain(c, .35, .5), 16)
    ball((6, -.2, 19.4), (2.7, 1, 2.8), plain('#e8923a', .8), 3); box(2.8, 9.2, -.8, .6, 11, 17, C, .8); cyl((6, -.3, 21.4), (6, -.3, 24), 2.4, 2, C, 14); ball((4.4, -1, 22.6), (1, .7, 1.2), plain('#e8923a', .8), 2); ball((7.6, -1, 22.6), (1, .7, 1.2), plain('#e8923a', .8), 2)
    for x in (5, 7): ball((x, -1.2, 19.8), .45, K, 2)
    box(-14, 22, -3.4, .6, 10, 11.4, S, .3)
    for i, c in enumerate(('#e85a4a', '#7cc85a', '#f2a0c4', '#f4f0e4')): x = -11 + i * 3.1 + (12 if i > 1 else 0); cyl((x - 1.3, -2, 12.2), (x + 1.3, -2, 12.2), 1.5, 1.5, plain('#f0b850', .7), 14); box(x - 1.1, x + 1.1, -2.6, -1.4, 13, 14.2, plain(c, .7), .3)
    n = 9; w = 37 / n    # striped awning
    for i in range(n): x = -14.5 + i * w; prism_awn(x, x + w, R if i % 2 == 0 else C)
    box(-11, 21, 4, 5.2, 28, 38, K, .5); label('TACO', 5, 3.8, 33, 8.6, glow('#ff4fd8', 1.3), bold=.0)
    for x in (-9, 19): cyl((x, 5, 26.6), (x, 5, 29), .6, .6, S, 8)
    cyl((24, 10, 26.6), (24, 10, 30), 1.6, 1.6, S, 12); cyl((24, 10, 30), (24, 10, 30.8), 2.4, 2, S, 12); ball((-24.4, 7, 22), .1, K, 1)


def prism_awn(x0, x1, m):
    bm = bmesh.new(); p = [(2, 27), (-4.2, 24.2), (-4.4, 22.4), (-4, 22.4), (-3.8, 23.6), (2, 26)]
    a = [bm.verts.new((x0 + .05, *q)) for q in p]; b = [bm.verts.new((x1 - .05, *q)) for q in p]
    for i in range(6): j = (i + 1) % 6; bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(a[::-1]); bm.faces.new(b); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj('awn', bm, m)


def atm(v):
    S = painted('#6c7890', rust=.2, grime=.5, gloss=.3, metal=.4, seed=410); D = plain('#2a2e3c', .5); K = plain('#101018'); Y = glow('#ffd25c', 1.3)
    prism([(-6.6, 0), (6.6, 0), (6.6, 25), (-6.6, 25)], .8, 8, S, .7); box(-7, 7, .2, 8.4, 25, 30, D, .6); label('ATM', 0, 0, 27.5, 4.6, glow('#5affa8', 1.7), bold=.06)
    box(-5.2, 5.2, .2, 1, 14.6, 23, K, .3); box(-4.4, 4.4, -.1, .6, 15.4, 22.2, glow('#2a9a64', 1.), .1); label('$', 0, -.3, 18.8, 6.4, glow('#d8ffe8', 1.5), bold=.02)
    frustum((-5.4, 5.4, -2.4, 1), 9.4, (-5.4, 5.4, -.2, 1), 12.6, D, .3)
    for i in range(3):
        for j in range(2): box(-3.8 + i * 1.7, -2.6 + i * 1.7, -2 + j * 1., -1.2 + j * 1., 11 + j * .8, 12 + j * .9, S, .1)
    box(2.2, 4.4, -1.6, -.6, 11.2, 12.2, Y, .1); box(-4, 4, .1, 1, 5, 6.8, K, .2); box(-2.8, 2.8, -1.2, .6, 5.6, 6.2, plain('#7ec87a', .8), .1); box(-7, 7, .2, 8.4, 0, 1.6, D, .3)


def claw(v):
    """Lucky Claw. 1 is the winning flash."""
    P = plain('#e0408e', .22); D = plain('#8a2060', .3); K = plain('#16121f', .4); S = plain('#ccd4e4', .2, .9); d = 8.4; rnd = random.Random(7)
    box(-10.4, 10.4, .4, d, 0, 13, P, .9); box(-11, 11, 0, d + .4, 0, 1.6, K, .4); box(-11, 11, -.8, d + .4, 12.6, 14.4, D, .4)
    box(-7.6, 1, -.1, .8, 3, 9.6, K, .3); box(-6.8, .2, -.3, .4, 3.6, 9, plain('#30182c', .5), .2); cyl((5.6, -1.4, 14.2), (5.6, -1.4, 17), .4, .4, S, 8); ball((5.6, -1.4, 17.6), 1.1, glow('#ff3a4a', 1.1), 2); ball((8.4, -.6, 14.6), .9, glow('#5af0ff', 1.4), 2); box(4, 8, -.2, .8, 5, 9, S, .2); box(5.6, 6.4, -.4, .2, 5.8, 8.2, K, 0)
    box(-9.6, 9.6, d - 1.4, d, 14, 31, glow('#4a2a78', .7), 0)
    for x in (-10.2, 9.2):
        for y in (.2, d - 1): box(x, x + 1, y, y + 1, 14, 31.4, S, .2)
    for i in range(26):    # plush toys
        x, y = rnd.uniform(-8, 8), rnd.uniform(1.6, d - 2.4); z = 15.4 + rnd.uniform(0, 2.4) + y * .35; c = plain(('#ff8ac8', '#7ad0ff', '#ffe07a', '#8ae48a', '#c8a0ff', '#ffffff')[i % 6], .85); r = rnd.uniform(1.5, 2.1); ball((x, y, z), r, c, 2)
        if i % 2:
            for q in (-1, 1): ball((x + q * r * .7, y, z + r * .9), r * .42, c, 2)
            for q in (-.4, .4): ball((x + q * r, y - r * .92, z + r * .2), .28, K, 1)
    cyl((-9, 5, 30), (9, 5, 30), .5, .5, S, 8); cyl((1.4, 5, 30), (1.4, 5, 25.6), .45, .45, S, 8); ball((1.4, 5, 25.4), 1.3, S, 2)
    for a in range(3): t = a / 3 * tau + .4; tube([(1.4, 5, 25), (1.4 + cos(t) * 2.4, 5 + sin(t) * 2, 23.6), (1.4 + cos(t) * 1.5, 5 + sin(t) * 1.3, 21.6)], .35, S, 6)
    tube([(-7, .1, 18), (-2.6, .1, 28.6)], .22, glow('#c8e8ff', .9), 5); tube([(-5, .1, 17.6), (-1.6, .1, 25.8)], .15, glow('#c8e8ff', .8), 5)
    box(-11.6, 11.6, -.8, 3.4, 31, 39, P, 1); box(-10.6, 10.6, 3, d + .2, 31, 32.6, D, .4); box(-10, 10, -1.2, -.4, 32.2, 37.8, glow('#ffe27a', 1.25) if v else plain('#2a1030', .4), .3); label('CLAW', 0, -1.4, 35, 5.6, glow('#e8307a', 1.2) if v else glow('#ff6ae0', 1.7), bold=.06)
    for i in range(8): x = -9.8 + i * 2.8; ball((x, -.4, 39.6), .8, glow(('#ffe27a', '#5af0ff')[(i + v) % 2], 1.5), 2)


def dealer(v):
    C = plain('#4a3a66', .85); C2 = plain('#33284c', .9); H = plain('#3d3058', .85); F = plain('#0c0814', .9); E = glow('#d45aff', 1.9); B = plain('#7c4c30', .45); Au = plain('#e8b848', .25, .85); L = glow('#3a1a5a', .8); y = 5
    frustum((-6.6, 6.6, y - 4, y + 4), 0, (-4.2, 4.2, y - 2.8, y + 2.8), 19, C, 1.2); box(-.35, .35, y - 4.2, y - 2.6, 1, 17, C2, .1)
    for x in (-3.4, 3.4): box(x - 1.8, x + 1.8, y - 5, y - 1, 0, 2, plain('#1a1420', .3), .7)
    for i in range(4): ball((1.4, y - 3.9 + i * .2, 6 + i * 3), .45, Au, 2)
    ball((0, y, 23.6), (5.6, 5, 6), H, 4); cyl((0, y + .6, 27), (1, y + 3, 31.4), 3.2, .4, H, 12); ball((0, y - 2.6, 23), (3.9, 3, 4.2), F, 3)
    for q in (-1, 1): ball((q * 1.6, y - 5.3, 23.6), (.95, .5, .7), E, 2)
    tube([(cos(a) * 5, y + sin(a) * 4.2, 18.8 + .6 * cos(a)) for a in (i / 20 * tau for i in range(21))], 1.1, C2, 8)
    for q in (-1, 1): cyl((q * 4.4, y - .6, 17), (4.5 + q * 4.2, y - 4.4, 10.4), 1.9, 1.5, C, 12); ball((4.5 + q * 4.2, y - 4.8, 10.2), 1.4, plain('#8a7a9e', .7), 2)
    box(-1.6, 12, y - 8, y - 2.6, 7.6, 10, B, .4); box(-1, 11.4, y - 7.4, y - 3, 9.8, 10.2, L, 0); box(-1.6, 12, y - 2.8, y - 1.8, 9.6, 16, B, .4); box(-1, 11.4, y - 3, y - 2.6, 10.4, 15.2, L, 0)
    for i, c in enumerate(('#d45aff', '#5af0ff', '#ffd25c', '#ff4fa8')): x = .6 + i * 3; cyl((x, y - 5.4, 10), (x, y - 5.4, 12), 1., 1., glow(c, 1.4), 10); cyl((x, y - 5.4, 12), (x, y - 5.4, 13.2), .45, .45, plain('#f0e8d8'), 8)
    for x in (-1.2, 11.6): box(x - .5, x + .5, y - 8.2, y - 7.6, 7.8, 9.8, Au, .1)


# --- Thrown and summoned things, drawn by their middle -----------------------------------------------------------------
def tub(v):
    W = plain('#fbfbff', .12); Au = plain('#ffc83a', .2, .85); F = plain('#ffffff', .3); B = plain('#bfe8ff', .15); cy = 5
    o = ball((0, cy, 7.2), (13.4, 6, 6.4), W, 4); cut(o, box(-20, 20, -10, 20, 7.4, 20, W, 0)); tube([(cos(a) * 13.5, cy + sin(a) * 6.1, 7.4) for a in (i / 40 * tau for i in range(41))], .9, W, 8)
    for x in (-8.4, 8.4):
        for y in (1.6, 8.4): ball((x, y, 1.4), (1.2, 1.2, 1.5), Au, 2)
    rnd = random.Random(3 + v)
    for i in range(34): a = rnd.uniform(0, tau); r = rnd.random() ** .5; ball((cos(a) * 11.4 * r, cy + sin(a) * 4.4 * r, 7.6 + rnd.uniform(0, 1.6)), rnd.uniform(1, 1.9), F if i % 3 else B, 2)
    ball((8, cy, 10.6), (2.5, 2, 1.8), plain('#ffd83a', .35), 3); ball((9.4, cy - .6, 13), 1.7, plain('#ffd83a', .35), 3); ball((11.2, cy - .8, 12.8), (.9, .7, .4), plain('#ff8a2a', .4), 2); ball((9.9, cy - 2.2, 13.5), .42, plain('#120c18'), 2)
    tube([(-12.6, cy, 7), (-12.6, cy, 13.4), (-10, cy, 14), (-9, cy, 12)], .7, Au, 8)


def clowncar(v):
    R = plain('#ee3a4e', .18); Y = plain('#ffd84a', .25); K = plain('#16161e', .6); W = plain('#fff6e8', .5); cy = 5; bob = v * 1.2
    ball((0, cy, 6.4), (12.4, 5.6, 4.8), R, 4); ball((1, cy, 9), (7.6, 4.6, 5), R, 4); ball((3.6, cy - .5, 10.2), (4.4, 4.4, 3.2), glass('#7ad8ff', '#7ad8ff', .25), 3)
    for x in (-7.4, 7.4): a = v * .8; cyl((x, -1.4, 3.4), (x, .6, 3.4), 3.6, 3.6, K, 20); cyl((x, -1.7, 3.4), (x, .4, 3.4), 1.9, 1.9, Y, 12); cyl((x + cos(a) * 1.4, -1.9, 3.4 + sin(a) * 1.4), (x - cos(a) * 1.4, -1.9, 3.4 - sin(a) * 1.4), .3, .3, R, 6)
    for x, z in ((-8.6, 8), (-3.4, 6.4), (2.4, 6), (9, 7.4)): ball((x, cy - 5.1 + abs(x) * .18, z), (1.1, .6, 1.1), Y, 2)
    ball((12, cy - 2, 7), 1.5, glow('#fff0a0', 1.5), 2); box(-12.4, 12.6, .6, 9.4, 2.6, 4, Y, .6)
    z = 15 + bob; ball((-3.4, cy, z), (3.1, 2.9, 3.2), W, 3); ball((-1.6, cy - 2.4, z - .2), 1.1, plain('#ff3a3a', .2), 2)
    for q, c in ((-6.4, '#4ad0ff'), (-.6, '#7ae85a'), (-3.4, '#ffb03a')): ball((q, cy + .6, z + (1.6 if q != -3.4 else 3.2)), 1.9, plain(c, .9), 2)
    for q in (-4.4, -2): ball((q, cy - 2.7, z + 1), .55, K, 2)


def cow(v):
    W = plain('#fbf6ea', .6); K = plain('#22222c', .6); P = plain('#ff9ab4', .5); H = plain('#e8d8a8', .4); cy = 4; s = -1 if v else 1
    ball((-1.6, cy, 9), (9, 4.8, 5.2), W, 4)
    for x, z, r in ((-6, 10.4, 2.8), (1.6, 8, 2.4), (-2.4, 12.6, 2.4)): ball((x, cy - 2.2, z), (r, 3, r * .9), K, 3)
    for i, x in enumerate((-8, -4.6, 2, 5)): q = s * (1 if i % 2 else -1) * 2; cyl((x, cy - 1.6 + (i % 2) * 2.6, 6), (x + q, cy - 2 + (i % 2) * 2.6, 1.4), 1.35, 1.1, W, 10); cyl((x + q, cy - 2 + (i % 2) * 2.6, 1.6), (x + q * 1.2, cy - 2 + (i % 2) * 2.6, .2), 1.3, 1.3, K, 10)
    ball((8.6, cy - .4, 13), (3.5, 3.2, 3.5), W, 3); ball((11, cy - 1, 11.6), (2.4, 2.4, 1.9), P, 3)
    for q in (-.7, .7): ball((12.4, cy - 1.6 + q, 12), .35, K, 1)
    ball((9.4, cy - 3.3, 14.2), 1., plain('#ffffff', .2), 2); ball((9.8, cy - 4.1, 14.2), .55, K, 2); ball((7.2, cy - 2.8, 14.6), 1.5, K, 2)
    for q in (6.6, 10.4): tube([(q, cy, 15.8), (q + (q - 8.5) * .4, cy, 17.6), (q + (q - 8.5) * .2, cy, 18.8)], .6, H, 6)
    ball((5.6, cy - .6, 15), (1.8, .8, .9), W, 2); tube([(-10, cy, 11), (-12, cy, 13 + s), (-11.4, cy, 15.4 + s)], .5, W, 6); ball((-11.4, cy, 15.8 + s), 1, K, 2); ball((-2, cy - 3, 4.4), (2, 1.4, 1.2), P, 2)


def scooter(v):
    G = plain('#2fd48a', .2); K = plain('#1c1d28', .5); S = plain('#a8b0c4', .25, .85); a = v * pi / 4
    for x in (-7, 6.6):
        cyl((x, -.9, 3), (x, .9, 3), 3.2, 3.2, K, 24); cyl((x, -1.2, 3), (x, 1.2, 3), 1.8, 1.8, S, 16)
        for j in range(4): t = a + j * pi / 2; cyl((x, -1.4, 3), (x + cos(t) * 2.4, -1.4, 3 + sin(t) * 2.4), .3, .3, plain('#e8f0ff', .3), 5)
    box(-7, 5, -2, 2, 3.6, 5.4, G, .7); box(-5.6, 3.6, -1.4, 1.4, 5.2, 5.7, K, .1); cyl((6.6, 0, 4), (5, 0, 20.4), 1., .8, G, 12); cyl((6.1, 0, 9), (5.6, 0, 14), 1.15, 1.15, plain('#ffffff', .3), 12); cyl((5, -3.4, 20.6), (5, 3.4, 20.6), .7, .7, K, 8); cyl((1.8, 0, 20.8), (6, 0, 20.4), .8, .8, K, 10)
    ball((7, 0, 17), 1.4, glow('#fff6b0', 1.7), 2); prism([(-10, 4.6), (-6, 6.8), (-4, 5.4), (-6, 5.4)], -1, 1, G, .2); ball((-8.4, 0, 6), .7, glow('#ff3a3a', 1.4), 2)


def fridge(v):
    W = plain('#eef2fa', .18); I = glow('#cdeeff', .95); S = plain('#9aa2b6', .25, .85); y = 5; f = v * .8
    box(-9, 4.4, 1.4, 8, 0, 26, W, .9); box(-7.8, 3.2, .9, 2, 1.6, 24.4, I, .4)
    for z in (9, 16.6): box(-7.8, 3.2, .4, 1.6, z, z + .7, S, .1)
    box(-6.8, -3.8, .1, 1.4, 17.4, 23, plain('#ffffff', .3), .3); box(-6.9, -3.7, 0, 1.4, 20, 21.4, plain('#4a86e0', .3), .1); cyl((-.6, .6, 17.4), (-.6, .6, 21.4), 1.2, 1.2, plain('#e8483a', .3), 12); cyl((-.6, .6, 21.4), (-.6, .6, 22.8), .5, .5, plain('#ffffff'), 8); ball((1.8, .4, 18.2), .9, plain('#f4e0b0'), 2)
    prism([(-6.4, 9.8), (-1.8, 9.8), (-1.8, 12.4)], .2, 1.4, plain('#ffd24a', .4), .2); cyl((1.2, .6, 9.8), (1.2, .6, 13.4), 1.3, 1.3, plain('#ff9a5a', .3), 12)
    ball((-5, .5, 4), 1.8, plain('#7ae05a', .4), 2); ball((-1.6, .4, 3.8), 1.7, plain('#ff5a4a', .3), 2); ball((1.6, .5, 3.8), 1.6, plain('#ffb03a', .4), 2)
    o = box(0, 12.4, -.9, .9, 0, 26, W, .7); p = box(1.4, 11, -1.4, -.6, 4, 6, S, .1); q = box(1.4, 11, -1.4, -.6, 14, 16, S, .1); M = Matrix.Translation((4.6, 1.6, 0)) @ Matrix.Rotation(-.75, 4, 'Z')
    for u in (o, p, q): u.data.transform(M)
    for x, z in ((-6, 25 + f), (-1, 26.4 - f), (2.4, 25.4 + f)): ball((x, .4, z), .8, glow('#f0fbff', 1.2), 2)


def disco(v):
    S = glow('#a9bade', .62); K = plain('#5a5f80', .4, .4); r = 9.6; cz = 11; a0 = v / 4 * (tau / 16); rnd = random.Random(5); C = [glow(c, 1.5) for c in ('#ff5ab8', '#5ad8ff', '#ffe27a', '#8cf05a')]; W = glow('#ffffff', 1.5); D = glow('#66749e', .5)
    ball((0, 0, cz), r - .4, plain('#2a2e48', .5), 4)
    for j in range(9):
        q0, q1 = -pi / 2 + j / 9 * pi, -pi / 2 + (j + 1) / 9 * pi; n = 16; e = .035
        for i in range(n):
            t0, t1 = a0 + (i + .07) / n * tau, a0 + (i + .93) / n * tau
            if sin((t0 + t1) / 2) > .5: continue
            bm = bmesh.new(); bm.faces.new([bm.verts.new((cos(t) * cos(q) * r, sin(t) * cos(q) * r, cz + sin(q) * r)) for t, q in ((t0, q0 + e), (t1, q0 + e), (t1, q1 - e), (t0, q1 - e))])
            k = rnd.random(); obj('m', bm, C[(i + j + v) % 4] if k < .1 else W if k < .16 else D if k < .5 else S)
    cyl((0, 0, cz + r - .4), (0, 0, cz + r + 1.6), 2.2, 1.8, K, 16); cyl((0, 0, cz + r + 1), (0, 0, cz + r + 9), .5, .5, K, 8)
    scale(1, .766, .766)    # the camera stretches balls upwards; this one has to be round


def coffin(v):
    W = wood('#8a4c32', 'x', seed=53); D = wood('#5a2e20', 'x', seed=54); K = plain('#1a1622', .5); F = plain('#7a4e38', .6); Au = plain('#ffd05a', .2, .85); cy = 4
    prism([(-15.6, 12.6), (-9, 12.6), (15.6, 12.6), (15.6, 18), (-15.6, 18)], cy - 3.4, cy + 3.4, W, .8); box(-16, 16, cy - 3.8, cy + 3.8, 17.4, 18.8, D, .5); box(-1, 8, cy - .8, cy + .8, 18.8, 19.4, Au, .2); box(4.2, 5.8, cy - 2.6, cy + 2.6, 18.8, 19.4, Au, .2)
    for x in (-10, 0, 10): box(x - 2, x + 2, cy - 4.2, cy - 3.2, 14.6, 15.6, Au, .3)
    for i in range(4):
        x = -11.4 + i * 7.6; u = ((i + v) % 2) * 1.2; y = cy - 4.4
        ball((x, y, 10.8 + u), (1.9, 1.8, 2), F, 3); cyl((x, y, 12 + u), (x, y, 14 + u), 1.6, 1.6, K, 12); cyl((x, y, 12 + u), (x, y, 12.5 + u), 2.6, 2.6, K, 14); frustum((x - 2, x + 2, y - 1.3, y + 1.3), 4 + u, (x - 2.4, x + 2.4, y - 1.5, y + 1.5), 9.2 + u, K, .5); box(x - .7, x + .7, y - 1.7, y - 1.2, 6 + u, 9 + u, plain('#ffffff', .5), .1); box(x - .3, x + .3, y - 1.9, y - 1.4, 5.6 + u, 8.6 + u, plain('#d83a4a', .4), .05)
        for q in (-1, 1): e = q * (1.6 if u else .9); cyl((x + q, y, 4.4 + u), (x + e, y, .6 + (u if q > 0 else 0)), .95, .8, K, 8); ball((x + e, y - .5, .7 + (u if q > 0 else 0)), (1, 1.4, .7), K, 2)
        tube([(x + 2.2, y, 8.8 + u), (x + 3.4, y, 11 + u), (x + 2.6, y + .4, 13.2)], .7, K, 6)


def scale(x, y, z):
    M = Matrix.Diagonal((x, y, z, 1))
    for o in bpy.data.objects:
        if o.type in ('MESH', 'FONT'): o.matrix_world = M @ o.matrix_world


def cardbox(v):
    """0, 1: thrown size, 1 peeking; 2, 3: the same box big enough to hide in."""
    big, v = v > 1, v % 2
    C = plain('#cf9450', .95); C2 = plain('#b47c3c', .95); D = plain('#8a5a28', .95); T = plain('#ecdcae', .4); K = plain('#16121f')
    box(-9.4, 9.4, 0, 7, 0, 12, C, .3); box(-9.4, 9.4, 0, 7, 11.8, 12.3, C2, .1); box(-1.6, 1.6, -.2, 7.2, 11.9, 12.6, T, .1); box(-1.6, 1.6, -.2, .4, 7, 12.5, T, .1)
    box(-7.4, -2.4, -.3, .4, 4.4, 8, D if not v else K, .5); label('FISH', 5, -.2, 3.6, 4., D, bold=.04); paw(5.4, -.1, 8, .7, D)
    if v:
        for x in (-6, -3.8): ball((x, -.5, 6.4), (.95, .4, 1), glow('#fff6c0', 1.5), 2); ball((x + .2, -.9, 6.3), (.35, .2, .7), K, 2)
    if big: bpy.context.view_layer.update(); scale(1.5, 1.4, 1.4)
