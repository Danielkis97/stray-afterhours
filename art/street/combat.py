"""What the gangs build and what the night drops: lookout, mortar, pirate radio, stash, lucky cat shrine, getaway van, UFO, chests, boat.

The four gang structures are animated: variants 0-3 are the idle loop, 4-6 the three steps of the wind-up (gfx/structures.ts)."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone, bowl
from plaza import tube, paw

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin


def step(v): return (v, 0) if v < 4 else (v - 4, v - 3)


def rat(x, y, z, s, look=0, eye='#ff3a4a', angry=False):
    F = plain('#9a92a4', .8); P = plain('#e8a0a8', .6); D = plain('#4a3a5a', .7); d = look * .9
    ball((x, y, z), (3.5 * s, 3 * s, 4 * s), D, 3); ball((x + d * .4, y - .6, z + 5.4 * s), (3.1 * s, 2.8 * s, 2.8 * s), F, 3); ball((x + d * 1.4, y - 3 * s, z + 4.6 * s), (1.7 * s, 2.2 * s, 1.4 * s), F, 2); ball((x + d * 1.8, y - 5 * s, z + 4.9 * s), .65 * s, P, 2)
    for q in (-1, 1):
        ball((x + q * 2.7 * s + d * .3, y, z + 8 * s), (1.9 * s, .8 * s, 1.9 * s), F, 2); ball((x + q * 2.7 * s + d * .3, y - .6 * s, z + 8 * s), (1.2 * s, .5 * s, 1.2 * s), P, 2)
        ball((x + q * 1.4 * s + d * 1.1, y - 2.7 * s, z + 6.3 * s), .75 * s, glow(eye, 1.4) if angry else plain('#120c18', .1), 2)


def lookout(v):
    f, a = step(v); W = wood('#9a6c42', 'z', seed=31); X = wood('#b4814e', 'x', seed=32); D = wood('#5e4430', 'z', seed=33); T = painted('#8d95a6', rust=.55, grime=.7, gloss=.4, seed=301); R = plain('#b4483a', .8); K = plain('#22242e', .4, .6)
    for x in (-13, 13):
        for y in (1.4, 13): cyl((x, y, 0), (x * .84, y * .8 + 1.4, 41), 1.45, 1.2, W if y < 5 else D, 8); cyl((x, y, 0), (x, y, 1), 2.4, 2.2, stone('#6e7080'), 10)
    for p, q in (((-12.6, .6, 5), (11.4, 1.6, 21)), ((12.6, .6, 5), (-11.4, 1.6, 21)), ((-11.6, 1.4, 23), (10.8, 2, 37)), ((11.6, 1.4, 23), (-10.8, 2, 37))): cyl(p, q, .85, .85, D, 6)
    box(-12, 12, .6, 1.8, 21, 22.8, X, .2)
    for i in range(8): box(-16 + i * 4, -12.2 + i * 4, -1, 15.4, 40.4, 42, W, .15)
    box(-16.4, 16.4, -1.8, -.8, 39.2, 41.8, X, .2)
    # Ladder at the side, a flag of the gang.
    for x in (-5.6, -1.6): cyl((x, -2.6, 0), (x, -1.4, 41), .45, .45, D, 6)
    for i in range(11): cyl((-5.6, -2.5 + i * .1, 2 + i * 3.7), (-1.6, -2.5 + i * .1, 2 + i * 3.7), .35, .35, X, 6)
    rat(0, 5.6, 46, 1.05, (0, 1, 0, -1)[f % 4], angry=a > 0)
    if a:
        b = 48.6 + a * 1.2; cyl((2.6, 2.4, 47), (7.4, .6, b), .9, .8, plain('#9a92a4', .8), 8); tube([(7.4, .6, b - 1.5), (7.4, .6, b + 1.8), (5.8, .6, b + 4.4)], .5, D, 6); tube([(7.4, .6, b + 1.8), (9., .6, b + 4.4)], .5, D, 6)
        tube([(5.8, .6, b + 4.2), (4.6 - a, 2.2, b + 2), (9., .6, b + 4.2)], .25, plain('#f0e0b0', .6), 5); ball((4.6 - a, 2.2, b + 2), 1., glow('#ffb04a', 1.1), 2)
    for x in (-15, -9, 9, 15): box(x - .6, x + .6, -1.4, -.4, 41.8, 48, W, .1)
    box(-16, 16, -1.8, -.6, 47.4, 49, X, .2); box(-16, 16, -1.5, -.7, 44.4, 45.4, X, .1)
    for x in (-14.6, 14.6):
        for y in (0, 13.6): cyl((x, y, 42), (x, y, 60), .8, .8, D, 6)
    frustum((-18.6, 18.6, -4, 17.6), 59, (-4, 4, 6, 8), 67.4, T, .2)
    for i in range(9): x = -16 + i * 4; cyl((x, -3.8, 59.5), (x * .24, 6, 67.5), .3, .3, T, 6)
    cyl((0, 7, 67), (0, 7, 75), .4, .35, K, 6); w = sin(f * pi / 2) * .8
    bm = bmesh.new(); g = [[bm.verts.new((i * 1.5, 7 + sin(i * 1.2 + f * pi / 2) * .7, 74.6 - j * 4.6)) for i in range(6)] for j in range(2)]
    for i in range(5): bm.faces.new((g[0][i], g[0][i + 1], g[1][i + 1], g[1][i]))
    o = obj('flag', bm, R, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .3
    # The searchlight on the corner turns through the idle loop; it goes red when it has seen you.
    d = 0.2 if a else (-.8, 0, .8, 0)[f % 4]; c = Vector((16.6, -2, 51)); u = Vector((sin(d), -cos(d), -.75)).normalized(); cyl((16.6, -1.4, 48), c, .7, .7, K, 8); cyl(c - u * 2.2, c + u * 2., 1.5, 3, K, 16); ball(c + u * 2., (2.5, 2.5, 2.5), glow('#ff4a3a' if a else '#fff0b0', 1.5), 2)


def mortar(v):
    f, a = step(v); S = plain('#b6a474', .95); S2 = plain('#988658', .95); G = painted('#5c7042', rust=.3, grime=.6, gloss=.4, seed=310); K = plain('#23272a', .4, .6); W = wood('#8a7240', 'x', seed=34); B = plain('#dcb04a', .25, .85); cy = 10; rnd = random.Random(4)
    def bag(an, z, r, m):
        x, y = cos(an) * 16.4, cy + sin(an) * 9; o = ball((0, 0, 0), (4.6, 2.7, 2.2), m, 3); o.data.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.atan2(cos(an) * 9, -sin(an) * 16.4) + rnd.uniform(-.08, .08), 4, 'Z'))
    for layer, n, z in ((0, 13, 2), (1, 12, 5.6)):
        for i in range(n):
            an = -pi / 2 + (i + .5 * layer) / n * tau
            if layer and sin(an) < -.55: continue    # an opening in the front wall to look in
            bag(an, z, 1, (S, S2)[(i + layer) % 2])
    kick = {2: 2.2, 3: 1.}.get(a, 0.); d = Vector((.42, -.1, .9)).normalized(); p = Vector((-1.5, cy, 2.4 - kick * .5)) - d * kick
    cyl((-1.5, cy, .2), (-1.5, cy, 1.6), 5, 4.6, K, 20); cyl(p, p + d * 20, 2.9, 2.7, G, 20); cyl(p + d * 18.6, p + d * 20.6, 3.5, 3.5, G, 20); cyl(p + d * 20.5, p + d * 20.7, 2.4, 2.4, plain('#08080c'), 16); cyl(p + d * 6, p + d * 7.4, 3.4, 3.4, K, 20)
    for q in (-4.4, 4.4): cyl(p + d * 12, (4.6 + abs(q) * .2, cy + q - 1, .4), .7, .6, K, 8)
    box(7, 15.6, cy - 6, cy + 1, .2, 5.6, W, .3)
    for i in range(3): x = 8.8 + i * 2.6; cyl((x, cy - 3, 5), (x, cy - 3, 8), 1.1, 1.1, B, 12); cyl((x, cy - 3, 8), (x, cy - 3, 10), 1.1, .2, plain('#c8443a', .4), 12)
    e = p + d * 22
    if a == 1: ball(p + d * 20.4, 2.3, glow('#ff6a3a', 1.6), 2)
    if a == 2:
        ball(e + d * 2, (4.4, 4.4, 4.6), glow('#ffcf5a', 1.6), 2); ball(e + d * 2, (2.6, 3, 2.8), glow('#ffffff', 2.4), 2)
        for i in range(8): t = i / 8 * tau; cyl(e + Vector((cos(t) * 3, -2, sin(t) * 3 + 1)), e + Vector((cos(t) * 8.4, -2, sin(t) * 8 + 2)), 1., .1, glow('#ff8a3a', 1.6), 6)
    if a == 3 or (a == 0 and f == 2):
        M = plain('#a8a8b4', .95)
        for x, z, r in ((0, 1, 3.2), (2.4, 5, 2.7), (-1.4, 7.4, 2.1)) if a else ((0, 1.5, 1.8), (1.4, 4.4, 1.4)): ball(e + Vector((x, 0, z)), r, M, 2)


def radio(v):
    f, a = step(v); S = painted('#98a2b6', rust=.35, grime=.5, gloss=.3, metal=.4, seed=320); R = painted('#c8443a', rust=.3, gloss=.35, seed=321); K = plain('#1c1c28', .5); B = painted('#4a4066', rust=.15, gloss=.3, seed=322); Y = painted('#d8a838', rust=.4, gloss=.35, seed=323); N = glow('#ff4fd8', 1.5); cy = 6; h = 84
    for x, y in ((-8, -5), (8, -5), (-8, 5), (8, 5)): cyl((x, cy + y, 0), (x * .1, cy + y * .1, h), .75, .5, S, 8); cyl((x, cy + y, 0), (x, cy + y, 1), 2, 1.8, stone('#6e7080'), 10)
    k = lambda z: 1 - .9 * z / h
    for i in range(9):
        z, z1 = 3 + i * 8.6, 3 + (i + 1) * 8.6; m = R if i % 2 else S; y = cy - 5 * k(z); y1 = cy - 5 * k(z1)
        cyl((-8 * k(z), y, z), (8 * k(z1), y1, z1), .36, .36, m, 6); cyl((8 * k(z), y, z), (-8 * k(z1), y1, z1), .36, .36, m, 6); cyl((-8 * k(z), y, z), (8 * k(z), y, z), .42, .42, m, 6)
    ball((0, cy, h + 2), 2.3, glow('#ff3a5a', 1.7) if (f % 2 == 0 or a) else plain('#5a1a24', .3), 3); cyl((0, cy, h - 1), (0, cy, h + .6), 1.4, 1.4, K, 12)
    d = Vector((.6, -.65, .35)).normalized(); c = Vector((4.6, cy - 2, 62)); bowl(c + d * .8, 5.2, 1.9, d, plain('#d4d8e4', .35)); cyl(c, c + d * 4.6, .3, .3, K, 6); ball(c + d * 4.6, .9, N, 2); cyl((0, cy, 62), c, .6, .6, S, 6)
    for x, z, s in ((-8.6, 40, 1), (8.6, 34, 1)):
        box(x - 5.2, x + 5.2, -1.6, 4, z - 7.6, z + 7.6, B, .5); p = .6 if a else 0
        for dz, r in ((-2.6, 3.6), (4, 2.1)): cyl((x, -1.9, z + dz), (x, -1.5, z + dz), r + .5, r + .5, S, 24); cyl((x, -2.1 - p, z + dz), (x, -1.8, z + dz), r * .5, r, K, 24); ball((x, -2.2 - p, z + dz), r * .36, N if a else plain('#8a90a4', .3, .6), 2)
        if a: r = 4.6 + a * 1.7; tube([(x + cos(i / 24 * tau) * r, -3.4, z - 1 + sin(i / 24 * tau) * r) for i in range(25)], .45, glow('#ff4fd8', 1.3 - a * .2), 6)
    box(-6.4, 6.4, .6, 2, 47, 54.4, K, .4); label('99.9', 0, .4, 50.6, 5.6, N, bold=.05)
    box(-17, -5, -3, 5, 0, 9.6, Y, .6); box(-15.4, -6.6, -2, 4, 9.4, 10.6, K, .2); cyl((-7.6, 3, 9), (-7.6, 3, 14), .8, .8, K, 10)
    for i, c2 in enumerate(('#5aff8a' if f % 2 else '#1f6a36', '#ff4a4a' if a else '#ffd25c')): ball((-14 + i * 3, -3.2, 6.6), .85, glow(c2, 1.3), 2)
    for i in range(4): box(-9.6 + i * 1.1, -9 + i * 1.1, -3.3, -2.8, 2, 7.4, K, 0)
    tube([(-5, -1, 2), (-1, -2.4, .7), (4, -2.8, .6), (8, cy - 5, 1.6)], .5, K, 6)


def stash(v):
    f, a = step(v); W = wood('#a87442', 'x', seed=35); W2 = wood('#7c5638', 'z', seed=36); K = plain('#1a1b24', .5); S = painted('#5c6680', rust=.2, gloss=.28, metal=.4, seed=330); T = plain('#3f6fc0', .75); Au = plain('#ffcb3a', .22, .85)
    def crate(x0, x1, y0, y1, z0, z1):
        box(x0 + .4, x1 - .4, y0 + .4, y1 - .4, z0 + .1, z1 - .3, K, 0); n = 3
        for i in range(n): q = (z1 - z0) / n; box(x0 + .2, x1 - .2, y0, y0 + .8, z0 + i * q + .12, z0 + (i + 1) * q - .12, W, .12); d = (y1 - y0) / n; box(x0, x1, y0 + i * d + .12, y0 + (i + 1) * d - .12, z1 - .7, z1, W, .12)
        for x in (x0, x1 - 1.5): box(x, x + 1.5, y0 - .5, y0 + .4, z0, z1, W2, .12)
        box(x1 - .8, x1, y0, y1, z0, z1, W2, .1)
    crate(-21, -8.4, 2, 12, 0, 11); crate(9.4, 21.4, 2, 12, 0, 13); crate(-19, -9, 3.6, 12, 11, 19); crate(11, 19.6, 4, 12, 13, 20)
    bm = bmesh.new(); n = 12; g = []
    for j in range(8):    # a tarp thrown over the left stack
        g.append([bm.verts.new((-20 + i, 2.6 + j * 1.45 - (1.2 if j == 0 else 0), (19.8 if j else 14.4 + sin(i * 1.7) * 1.3) + sin(i * .9 + j) * .28)) for i in range(n + 1)])
    for j in range(7):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    o = obj('tarp', bm, T, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .4; tube([(-14, 1.2, 14.6), (-14, 2.8, 20.4), (-14, 12, 20.4)], .35, plain('#e8dcb0', .8), 6)
    # The strongbox.
    box(-7.6, 8, -2, 7, 0, 11, S, .6)
    for x in (-5.4, 5.8): box(x - 1, x + 1, -2.6, -1.6, .4, 10.8, Au, .2)
    box(-7.4, 7.8, -2.3, 7, 10.6, 11.5, glow('#fff0a0', 1.5) if a else glow('#c8923a', .7), .1); o = [0, 14, 34, 52][a] * pi / 180; M = Matrix.Translation((0, 7, 11.4)) @ Matrix.Rotation(-o, 4, 'X') @ Matrix.Translation((0, -7, -11.4))
    for q in (box(-7.8, 8.2, -2.2, 7, 11.4, 15, S, .8), box(-6.4, -4.4, -2.7, 7.1, 11.5, 15.4, Au, .2), box(4.8, 6.8, -2.7, 7.1, 11.5, 15.4, Au, .2)): q.data.transform(M)
    if a:
        rnd = random.Random(2)
        for i in range(26): ball((rnd.uniform(-6, 6.6), rnd.uniform(-.6, 5.4), 11.4 + rnd.uniform(0, 1.4) + a * .3), (1.2, 1.2, .6), Au, 2)
        for i in range(2 + a): x = -5 + i * 3; z = 16 + a * 1.8 + (i % 2) * 3; ball((x, -1, z), .8, glow('#ffe98a', 1.8), 2)
    cyl((.2, -2.8, 6), (.2, -2, 6), 2.3, 2.3, Au, 20); box(-.4, .8, -3, -2.6, 4.6, 6.6, K, 0)
    if not a and f < 3: x = (-5.4, .6, 5.8)[f]; tube([(x - 1.6, -3, 13), (x + 1.6, -3, 13)], .3, glow('#ffffff', 1.6), 5); tube([(x, -3, 11.4), (x, -3, 14.6)], .3, glow('#ffffff', 1.6), 5)


def shrine(v):
    """The lucky cat. 0, 1: waving; 2, 3: its luck is spent."""
    used = v > 1; up = v % 2; P = stone('#8880a4' if not used else '#6c6a76', seed=340); P2 = stone('#665e82' if not used else '#565460', seed=341); C = plain('#fbf5e8', .16) if not used else stone('#a09a90', seed=342); R = plain('#e23c3c', .3) if not used else stone('#7a6460', seed=343); Au = plain('#ffc63a', .2, .8) if not used else stone('#8e8468', seed=344); K = plain('#1c1620', .3); cy = 8
    box(-14, 14, 0, 16, 0, 3, P2, .6); box(-12.4, 12.4, 1.2, 15, 3, 10, P, .6); box(-13.6, 13.6, .2, 15.8, 10, 12.6, P2, .6); paw(0, .9, 5.6, 1.1, glow('#ffd25c', 1.2) if not used else K)
    ball((0, cy + .6, 20), (9, 7.4, 8.6), C, 4); ball((0, cy, 33), (8.6, 7.2, 7.4), C, 4)
    for s in (-1, 1):
        cyl((s * 5., cy, 37), (s * 6.6, cy, 43.6), 3.2, .3, C, 4, smooth=False); cyl((s * 5.1, cy - 1.6, 37.6), (s * 6.4, cy - 1.2, 42), 1.8, .2, R, 4, smooth=False); ball((s * 5, cy - 6, 14.4), (3, 3, 2.2), C, 3)
        tube([(s * 3.6 - 2 + i * .8, cy - 7., 34.2 + sin(i / 5 * pi) * 1.3) for i in range(6)], .42, K, 6)
        for q in (-.5, 1): cyl((s * 5., cy - 6.4, 31.6 + q), (s * 9, cy - 5.6, 31.4 + q * 2.2), .2, .2, K, 5)
        if not used: ball((s * 5.2, cy - 5.7, 31.6), (1.3, .5, .8), plain('#f0a0a8', .5), 2)
    ball((0, cy - 7.2, 32), (.9, .7, .7), R, 2); tube([(-1.5, cy - 7, 30.2), (0, cy - 7.3, 31), (1.5, cy - 7, 30.2)], .28, K, 5)
    tube([(cos(i / 24 * tau) * 7.2, cy + sin(i / 24 * tau) * 6.2, 26.6) for i in range(25)], 1.05, R, 8); ball((0, cy - 6.8, 25), 1.7, Au, 3)
    o = ball((0, 0, 0), (3.6, .9, 5), Au, 3); o.data.transform(Matrix.Translation((-1, cy - 8., 18.6))); box(-1.4, -.6, cy - 9.2, cy - 8.6, 16, 21, K if not used else P2, 0); ball((-5.6, cy - 5.6, 19.6), (2.6, 2.4, 2.4), C, 3)
    h = 39 + (3.4 if up else 0); y = cy - (1 if up else 4); cyl((8, cy, 24), (11.2, y, h - 2), 2.9, 2.4, C, 14); ball((11.4, y - .4, h), (3.1, 2.8, 3.1), C, 3)
    for q in (-1, 0, 1): ball((11.4 + q * 1.5, y - 2.8, h + .8 - abs(q) * .4), (.6, .4, .7), R, 2)
    if used: tube([(-4, cy - 7, 38), (-1.4, cy - 7.4, 35.4), (-3.4, cy - 7.4, 33), (-1.2, cy - 7.4, 30)], .26, K, 5)


def van(v):
    """The getaway van, side on, siren bar flashing."""
    P = painted('#f2f4fa', rust=.06, grime=.45, gloss=.25, coat=.6, wear=.2, seed=350); G = painted('#2f9c74', grime=.3, gloss=.25, coat=.6, wear=.2, seed=351); K = plain('#101119', .6); W = glass('#16243c'); S = plain('#b8bece', .3, .8)
    for x in (-13, 13):
        for y in (1.4, 15.6): cyl((x, y - 1, 3.8), (x, y + 1, 3.8), 3.8, 3.8, K, 24); cyl((x, y - 1.2, 3.8), (x, y + 1.2, 3.8), 2, 2, S, 14)
    prism([(-21, 3), (21, 3), (21.4, 9), (20, 13), (14, 20), (12, 21), (-20, 21), (-21, 19.6)], .8, 16.2, P, .9); box(-21.2, 13, .4, 16.6, 8.4, 12.4, G, .2)
    prism([(13.4, 13), (19, 13), (14.4, 19), (13.4, 19)], .3, 1.2, W, .1); box(5, 12, .3, 1.2, 13.2, 19, W, .3); bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((20.2, 2, 13.2), (20.2, 15, 13.2), (14.6, 14.4, 20), (14.6, 2.6, 20))]); obj('ws', bm, W)
    paw(-8, .2, 14.6, 1.3, G); label('EXIT', -8.4, .1, 6, 4.6, plain('#1c5a44', .5), bold=.05)
    for x in (3.8, 12.6): box(x - .2, x + .2, .5, 1, 4, 20, K, 0)
    box(19.6, 21.8, .8, 3.4, 8, 10.4, glow('#fff4c8', 1.4), .2); box(-21.8, -20.4, .8, 2.6, 8, 11, glow('#ff3a3a', 1.2), .2); box(-21.8, 21.8, .2, 16.8, 2.6, 4.2, K, .3)
    box(-6, 8, 4.4, 12.6, 21, 22, K, .2); c = (('#ff3a4a', '#28407a'), ('#7a2430', '#4a8aff'))[v]
    box(-5.6, .6, 5, 12, 22, 25, glow(c[0], 1.6 if v == 0 else .4), .6); box(1.4, 7.6, 5, 12, 22, 25, glow(c[1], 1.6 if v else .4), .6)
    for x in (-16, -11): box(x, x + 3.4, 5, 12, 20.8, 21.6, S, .2)


def ufo(v):
    S = plain('#c4ccde', .18, .85); D = plain('#6c7690', .3, .8); cy = 0; z = 4
    ball((0, cy, z), (12.6, 8.6, 2.4), S, 4); ball((0, cy, z - 1.2), (9, 6, 2.6), D, 3); cyl((0, cy, z + 1.4), (0, cy, z + 2.6), 6.6, 6, D, 28); ball((0, cy, z + 3), (5.4, 4.8, 5), glass('#1a7a4a', '#4affa0', .75), 4); ball((-1.8, cy - 3.6, z + 5.4), (1.1, .6, 1.3), glow('#e8fff4', 1.2), 2)
    for i in range(9): a = i / 9 * tau; ball((cos(a) * 10.6, cy + sin(a) * 7.2, z + .9), 1.1, glow('#ffd25c', 1.7) if (i + v) % 3 == 0 else plain('#4a5268'), 2)


def chest(v):
    """0: the street chest, 1: the jackpot."""
    W = wood('#b0743e', 'x', seed=37) if v == 0 else painted('#f0b838', grime=.2, gloss=.2, metal=.7, wear=.2, seed=361); D = wood('#7c4e2c', 'x', seed=38) if v == 0 else painted('#c8861e', grime=.3, gloss=.2, metal=.7, wear=.2, seed=362); B = plain('#ffcf4a', .2, .85) if v == 0 else plain('#fff4d0', .15, .6); K = plain('#1a1018'); w = 8 + v
    box(-w, w, 0, 8, 0, 6.4, D, .4); prism([(-w - .2, 6.2), (w + .2, 6.2), (w + .2, 8)] + [(w + .2, 8)] + [(-w - .2, 8)], -.2, 8.2, W, .1); o = cyl((-w - .2, 4, 8), (w + .2, 4, 8), 4.2, 4.2, W, 20, smooth=False, bevel=.1); o.data.transform(Matrix.Translation((0, 0, 8)) @ Matrix.Diagonal((1, 1, .8, 1)) @ Matrix.Translation((0, 0, -8)))
    for x in (-w * .6, w * .6): box(x - .9, x + .9, -.5, 1, 0, 8.4, B, .2); c = cyl((x - .9, 4, 8), (x + .9, 4, 8), 4.6, 4.6, B, 20, smooth=False); c.data.transform(Matrix.Translation((0, 0, 8)) @ Matrix.Diagonal((1, 1, .8, 1)) @ Matrix.Translation((0, 0, -8)))
    box(-2, 2, -1, .4, 4, 8.6, B if v == 0 else plain('#ff3a64', .15), .4); ball((0, -1.2, 6.2), .75, K, 2)
    if v:
        for x, z in ((-w, 13), (w - .6, 14), (3, 15)): tube([(x - 1.2, 3, z), (x + 1.2, 3, z)], .3, glow('#ffffff', 1.7), 5); tube([(x, 3, z - 1.2), (x, 3, z + 1.2)], .3, glow('#ffffff', 1.7), 5)


def boat(v):
    W = wood('#8e5a36', 'x', seed=39); D = wood('#5a3824', 'x', seed=40); K = plain('#241a20'); R = plain('#c8443a', .8); B = plain('#3f78b4', .8); n = 14
    bm = bmesh.new(); rings = []
    for i in range(n + 1):
        t = -1 + 2 * i / n; x = t * 21; w = 6.2 * (1 - abs(t) ** 2.6) + .3; h = 6 + 6.4 * abs(t) ** 3; rings.append([bm.verts.new(p) for p in ((x, 7 - w, h), (x * .94, 7 - w * .62, .2 + 5 * abs(t) ** 4), (x * .94, 7 + w * .62, .2 + 5 * abs(t) ** 4), (x, 7 + w, h))])
    for a, b in zip(rings, rings[1:]):
        for k in range(3): bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    o = obj('hull', bm, W); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .7
    for s in (-1, 1): tube([(t * 21, 7 + s * (6.2 * (1 - abs(t) ** 2.6) + .3), 6.2 + 6.4 * abs(t) ** 3) for t in (-1 + 2 * i / n for i in range(n + 1))], .55, D, 6)
    for x in (-9, 0, 9): box(x - 1.4, x + 1.4, 1.6, 12.4, 4.6, 5.6, D, .2)
    box(-12.6, -6, 3.4, 10, 5.6, 9.4, B, .6); box(6.4, 11.6, 4, 10, 5.6, 8.6, R, .6); tube([(2, 7, 3), (2, 7, 22), (8.4, 7, 23.4)], .6, D, 8); cyl((8.4, 7, 23.2), (8.4, 7, 21.6), .2, .2, K, 6)
    ball((8.4, 7, 18.8), (2.8, 2.8, 3), glow('#ff9a4a', 1.3), 3)
    for q in (15.8, 21.4): cyl((8.4, 7, q), (8.4, 7, q + .6), 1.4, 1.4, K, 12)
