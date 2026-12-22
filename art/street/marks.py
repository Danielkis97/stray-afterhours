"""The five landmarks of the city, one per district: gong, dance floor, crow oak, sluice wheel and container crane."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone
from depths import tube, ringof, skull

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector


def gong(v):
    """The big gong of Lantern Market: red lacquer, gold, and a disc of beaten bronze."""
    R = plain('#b8262c', .22); R2 = plain('#7c1620', .3); G = plain('#f0b848', .25, .9); B = plain('#c8843a', .28, .85); B2 = plain('#8a5222', .35, .85); S = stone('#857d98', seed=3); S2 = stone('#686080', seed=4); T = plain('#24504e', .4)
    box(-32, 32, -7, 9, 0, 3.4, S2, .9); box(-29, 29, -5, 7, 3.4, 6.4, S, .8)
    for s in (-1, 1):
        box(s * 25 - 4.4, s * 25 + 4.4, -3.6, 5.6, 6.4, 10, S2, .8); cyl((s * 25, 1, 10), (s * 24, 1, 60), 3, 2.6, R, 20)
        for z in (13, 30, 50): cyl((s * 25, 1, z), (s * 25, 1, z + 2), 3.5, 3.5, G, 20)
        tube([V((s * 24, 1, 50)), V((s * 18, 1, 54)), V((s * 12, 1, 56))], 1.3, R2)
        cyl((s * 33, 0, 47), (s * 33, 0, 41), 3.4, 3.4, glow('#ff6a3a', 1.5), 14); [cyl((s * 33, 0, z), (s * 33, 0, z + 1), 2.6, 2.6, G, 12) for z in (40, 47)]; cyl((s * 33, 0, 48), (s * 33, 0, 55), .3, .3, G, 6); tube([V((s * 33, 0, 40)), V((s * 33, 0, 36))], .5, R)
    box(-29, 29, -1.4, 3.4, 56, 60, R, .5); box(-31, 31, -1, 3, 61.4, 63.4, G, .4)
    prism([(-40, 66), (-34, 62.6), (-20, 63.6), (20, 63.6), (34, 62.6), (40, 66), (36, 68), (22, 70.6), (0, 71.6), (-22, 70.6), (-36, 68)], -7, 9, T, .6)
    for i in range(15): x = -33.6 + i * 4.8; cyl((x, -7.4, 63.8 + abs(x) ** 2 * .0009), (x, 4, 72.2 - abs(x) ** 2 * .0028), 1, 1, plain('#336a64', .35), 8)
    for s in (-1, 1): tube([V((s * 38, 1, 67)), V((s * 42, 1, 70)), V((s * 43, 1, 74))], 1.2, G)
    ball((0, 1, 73.6), (3, 2.4, 2.8), G)
    # The disc: a turned rim, a hammered face and the boss in the middle that everybody aims at.
    z = 34; cyl((0, 2.4, z), (0, -1, z), 19.5, 19.5, B2, 64, .7); cyl((0, -1, z), (0, -2.2, z), 17.4, 16.6, B, 64, .5); rnd = random.Random(5)
    for r, w in ((15.6, .7), (10.6, .6), (7.4, .5)): p = [V((cos(i / 48 * tau) * r, -2.3, z + sin(i / 48 * tau) * r)) for i in range(49)]; tube(p, w, G if r > 12 else B2, 6)
    for i in range(70): t = rnd.random() * tau; r = 11.6 + rnd.random() * 3.2; ball((cos(t) * r, -2, z + sin(t) * r), (1.2, .5, 1.2), B, 2)
    ball((0, -1.6, z), (5.4, 3.2, 5.4), G)
    for s in (-1, 1): tube([V((s * 9, 1, 56)), V((s * 8, 1, z + 17))], .7, plain('#e8d8b0', .8))


def deck(v):
    """The dance floor of Neon Row: sixteen dark glass tiles in chrome, waiting for somebody to know the steps."""
    C = plain('#aab4cc', .2, .9); K = plain('#141226', .4); W = 43; box(-W - 5, W + 5, -W - 5, W + 5, 0, 1.6, K, .8)
    for a in (-W - 2.6, W + 2.6): box(-W - 4, W + 4, a - 1.5, a + 1.5, 1.2, 3.4, C, .5); box(a - 1.5, a + 1.5, -W - 4, W + 4, 1.2, 3.4, C, .5)
    for i in range(4):
        for j in range(4):
            x, y = -W + i * 21.5, -W + j * 21.5; c = ('#2a2050', '#1c2a58', '#381c50', '#1a3450')[(i + j * 3) % 4]; box(x + 1, x + 20.5, y + 1, y + 20.5, 1.6, 2.4, plain(c, .12), .6)
    n = 44
    for i in range(n):
        q = (i / n) * 4; s, f = int(q), (q % 1) * 2 - 1; L = W + 2.6; x, y = ((f * L, -L), (L, f * L), (-f * L, L), (-L, -f * L))[s]; ball((x, y, 3.6), .95, glow(('#ff4fd8', '#5af0ff', '#ffd25c')[i % 3], 2.2), 2)


def speaker(v):
    K = plain('#1c1a2a', .5); K2 = plain('#2c2a40', .45); C = plain('#9aa4be', .25, .9); P = glow(('#ff4fd8', '#5af0ff')[v], 1.5)
    box(-10, 10, -5, 6, 0, 27, K, .8); box(-9, 9, -5, 5, 27.6, 50, K, .8)
    for z, r in ((8, 6.6), (20, 5.4), (34, 5.6), (44, 3)):
        p = [V((cos(i / 28 * tau) * (r + .7), -5.5, z + sin(i / 28 * tau) * (r + .7))) for i in range(29)]; tube(p, .55, P if z in (8, 34) else C, 6); cyl((0, -5, z), (0, -5.8, z), r, r, K2, 28); cyl((0, -5.6, z), (0, -4.6, z), r * .7, r * .3, plain('#0c0a14', .7), 24); ball((0, -5.6, z), (r * .3, r * .2, r * .3), C, 2)
    for x in (-9, 9): box(x - .7, x + .7, -5.8, 6, 0, 27, C, .2)


def crow(p, s, a, K, up=0.):
    x, y, z = p; L0 = set(bpy.data.objects)
    ball((0, 0, 3), (3, 1.9, 1.9), K); ball((2.6, 0, 4.9), 1.55, K); cyl((3.8, 0, 4.9), (6, 0, 4.4), .7, .1, plain('#5a5262', .4), 8); prism([(-2, 3.4), (-7, 1.4), (-6.6, .4), (-1, 1.8)], -1, 1, K, .2); ball((3.2, -1.3, 5.3), .42, glow('#ffd23a', 2.4), 2)
    for q in (-.6, .6): cyl((.3, q, 1.6), (.3, q, 0), .3, .3, plain('#5a5262', .5), 6)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4)
    for o in bpy.data.objects:
        if o not in L0: o.matrix_world = M @ o.matrix_world


def oak(v):
    """The crow oak of Old Park: dead for a hundred years and never empty. v 0: they sit, v 1: they are out."""
    rnd = random.Random(11); W = plain('#5c4a5a', .85); W2 = plain('#43364a', .9); M = plain('#4c7a4a', .9); K = plain('#1c1a2c', .45); tips = []
    def limb(a, d, l, r, n):
        a = V(a); p = a
        for k in range(3):
            d = (d + V((rnd.uniform(-.26, .26), rnd.uniform(-.2, .2), rnd.uniform(-.1, .2)))).normalized(); q = p + d * l / 3; r2 = r * .84; cyl(p, q, r, r2, W if (n + k) % 2 else W2, 14); ball(q, r2, W, 2); p, r = q, r2
        if n == 0 or r < .7: tips.append(p); return
        for s in (-1, 1): limb(p, (d * .75 + V((s * rnd.uniform(.45, .95), rnd.uniform(-.45, .35), rnd.uniform(.0, .45)))).normalized(), l * rnd.uniform(.62, .84), r * .72, n - 1)
    cyl((0, 0, 0), (-1, 0, 16), 11, 7.4, W, 22); cyl((-1, 0, 15), (1.6, 0, 34), 7.6, 6.2, W2, 22)
    for i in range(9): t = i / 9 * tau + .3; l = 13 + rnd.random() * 9; p = V((cos(t) * 7, sin(t) * 5.4, 6)); tube([p, V((cos(t) * l * .75, sin(t) * l * .6, 2.6)), V((cos(t) * l * 1.2, sin(t) * l * .95, -.4))], 2.4, W if i % 2 else W2)
    limb((1, 0, 32), V((-.75, -.1, .8)).normalized(), 34, 5, 3); limb((1.6, 0, 33), V((.72, -.15, .72)).normalized(), 36, 5, 3); limb((1.4, 1, 33), V((.05, .3, 1)).normalized(), 36, 4.6, 3); limb((-1, -2, 24), V((.95, -.5, .3)).normalized(), 22, 2.8, 1)
    # A hollow with something looking out of it, moss, and what people hang on trees they are afraid of.
    ball((-.6, -6.6, 19), (3.4, 2.4, 5), plain('#0c0810', 1)); [ball((-.6 + q * 1.2, -8.6, 20), .6, glow('#ffd23a', 2.2), 2) for q in (-1, 1)]
    for i in range(26): t = rnd.random() * tau; r = 9 + rnd.random() * 8; ball((cos(t) * r, sin(t) * r * .7 - 1, 1), (2.6, 2, 1), M, 2)
    for x, y, z, c in ((-20, -5, 48, '#ff8a3a'), (19, -6, 45, '#ffb04a'), (12, -8, 28, '#ff6a4a')): cyl((x, y, z), (x, y, z - 9), .3, .3, plain('#c8b48a', .8), 6); cyl((x, y, z - 9), (x, y, z - 14), 2, 2.3, glow(c, 1.4), 12); cyl((x, y, z - 8.6), (x, y, z - 9.4), 2.6, 2.6, K, 12)
    for x, z in ((-9, 40), (7, 38)): cyl((x, -6, z), (x, -6, z - 8), .4, .4, plain('#c83a4a', .8), 6); box(x - 1.6, x + 1.6, -6.3, -5.7, z - 13, z - 8, plain('#d84a52', .8), .1)
    if v == 0:
        tips.sort(key=lambda p: (p.y, p.x))
        for i, p in enumerate(tips[::2][:13]): crow((p.x, p.y - .6, p.z - .2), 1.05 + (i % 3) * .12, 0 if i % 2 else pi, K)


def sluice(v):
    """The sluice wheel of The Spillway, on its iron box over the canal."""
    I = painted('#3c6a70', .5, .6, .4, .4, seed=31); I2 = painted('#2c4a56', .4, .7, .4, .4, seed=32); R = painted('#d83a30', .25, .4, .3, .2, seed=33); C = plain('#b0bccc', .25, .9); B = plain('#d8a040', .3, .9); S = stone('#7a7892', seed=6)
    box(-22, 22, -8, 10, 0, 4, S, .9); box(-13, 13, -5, 8, 4, 26, I, .9); box(-14.4, 14.4, -6, 9, 25, 28, I2, .6)
    for x in (-11, 11):
        for z in (7, 15, 23): ball((x, -5.2, z), 1, C, 2)
    for s in (-1, 1): tube([V((s * 13, 2, 11)), V((s * 19, 2, 11)), V((s * 19, 2, 0))], 3.2, I2, 16); ringof(4.4, 1, 1, C, 3).__class__; cyl((s * 15, 2, 11), (s * 16.4, 2, 11), 4.4, 4.4, C, 18)
    cyl((0, 1, 28), (0, 1, 33), 4, 3, I2, 18); z = 40; cyl((0, 3, z), (0, -5.4, z), 2.6, 2.6, C, 18); cyl((0, 1, 32), (0, 1, z), 3, 3, I, 18)
    p = [V((cos(i / 40 * tau) * 14.4, -4.6, z + sin(i / 40 * tau) * 14.4)) for i in range(41)]; tube(p, 1.9, R, 12)
    for i in range(5): t = i / 5 * tau + .3; cyl((0, -4.6, z), (cos(t) * 14, -4.6, z + sin(t) * 14), 1.5, 1.3, R, 10); ball((cos(t) * 14.4, -5.4, z + sin(t) * 14.4), 2.5, B, 2)
    ball((0, -5.6, z), (3.6, 2.2, 3.6), B)
    cyl((0, -5.2, 15), (0, -6.4, 15), 6, 6, C, 28, .3); cyl((0, -6.3, 15), (0, -6.6, 15), 5, 5, glow('#e8f8f0', .5), 28); o = box(-.5, .5, -7, -6.6, 14, 19, plain('#d83a30', .4), .1); prism([(-4, 12), (-2, 11), (2, 11), (4, 12), (0, 13)], -6.9, -6.6, glow('#ff5a3a', 1), 0)
    box(9.4, 12, -6.4, -5, 17, 21, glow('#5af0c8', 1.8), .3)
    ball((-17, -7, 5), (3, 2, 1.4), plain('#3a7a5a', .8), 2); ball((15, -7.4, 5), (2.2, 1.6, 1), plain('#3a7a5a', .8), 2)


def crane(v):
    """The container crane of Last Train Yard: a lattice tower on rails, a long arm, and the cab where nobody has sat for years."""
    Y = painted('#e8a82c', .35, .5, .35, .1, seed=41); Y2 = painted('#b87a1c', .45, .6, .4, .1, seed=42); K = plain('#22202e', .5); C = plain('#a8b0c4', .3, .9); G = glass('#1a2c48'); S = plain('#4a4658', .7); H = 112
    for x in (-15, 15): box(x - 5, x + 5, -13, 13, 0, 5, K, .8); [cyl((x - 2.6, y, 3), (x + 2.6, y, 3), 3.6, 3.6, C, 18) for y in (-9, 0, 9)]
    box(-19, 19, -8, 8, 5, 11, Y2, .8); box(-17, -4, -9, 6, 11, 23, S, .7); box(-15.4, -5.6, -9.5, -8.6, 13, 21, K, .2); [box(-14.6 + i * 2.4, -13.4 + i * 2.4, -9.8, -9.4, 13.4, 20.6, C, .1) for i in range(4)]
    w = 6.4
    for x in (-w, w):
        for y in (-5, 5): cyl((x, y, 11), (x * .8, y * .8, H), 1.5, 1.3, Y, 10)
    n = 9
    for i in range(n):
        z0, z1 = 11 + i * (H - 11) / n, 11 + (i + 1) * (H - 11) / n; s = 1 if i % 2 else -1
        for y in (-5, 5): cyl((-w * s * .9, y * .9, z0), (w * s * .9, y * .9, z1), .8, .8, Y2, 8); cyl((-w * .92, y * .92, z1), (w * .92, y * .92, z1), .9, .9, Y, 8)
    box(-10, 10, -8, 8, H, H + 4, Y2, .6); box(-24, -9, -6, 7, H - 12, H + 4, K, .8); box(-25, -8, -7, 8, H - 14, H - 11.6, Y, .4)     # counterweight behind
    box(8, 21, -9, 5, H - 12, H + 3, Y, .8); box(9.6, 19.4, -9.6, -8.6, H - 9, H, G, .2); box(20.6, 21.6, -7, 3, H - 9, H, G, .2); ball((14, -9.4, H - 4.6), (1.4, .6, 1.4), glow('#ffd25c', 1.3), 2)
    # The arm, seen from the front and a little to the right.
    L = 58; zt = H + 13
    for y in (-3, 3): cyl((-26, y, H + 5), (L, y, H + 5), 1.2, 1, Y, 10)
    cyl((-14, 0, zt - 2), (L - 8, 0, zt - 4), 1.1, .9, Y, 10); cyl((0, 0, H + 4), (0, 0, H + 26), 1.6, 1.2, Y, 10); cyl((0, 0, H + 26), (L - 12, 0, zt - 4), .45, .45, C, 6); cyl((0, 0, H + 26), (-24, 0, H + 6), .45, .45, C, 6)
    for i in range(13): x = -14 + i * 5; cyl((x, 0, zt - 3), (x + 2.5, -3, H + 5), .6, .6, Y2, 6); cyl((x + 2.5, -3, H + 5), (x + 5, 0, zt - 3), .6, .6, Y2, 6)
    ball((0, 0, H + 28), 1.8, glow('#ff3a3a', 2.4), 2); ball((L, 0, H + 6), 1.6, glow('#ff3a3a', 2.4), 2)
    x = 45; box(x - 4, x + 4, -4, 4, H + 1, H + 4.4, K, .5)
    for q in (-2.4, 2.4): cyl((x + q, 0, H + 1), (x + q, 0, 76), .4, .4, C, 6)
    box(x - 5, x + 5, -3, 3, 72, 77, Y, .5); cyl((x, 0, 72), (x, 0, 69), 1.4, 1.4, C, 10); tube([V((x, 0, 69)), V((x + 3, 0, 66.6)), V((x + 1.6, 0, 63.4)), V((x - 1.6, 0, 64))], 1.2, C)
    # The box anybody could press.
    box(21, 31, -15, -9, 0, 18, painted('#d84a30', .2, .4, .3, seed=43), .6); box(22.4, 29.6, -15.6, -14.8, 9, 16, K, .3); ball((26, -16, 12.6), (2.2, 1, 2.2), glow('#7aff6a', 1.9), 2)


def wreck(v):
    """A container after the long way down."""
    c = ('#c8503a', '#3a7ab8')[v]; R = painted(c, .3, .6, .4, .1, seed=51 + v); K = plain('#100e18', .9); W = wood('#a8783e', seed=8); rnd = random.Random(v)
    prism([(-27, 0), (25, 0), (28, 12), (20, 20), (-18, 17), (-29, 13)], -9, 10, R, .8); box(-20, 16, -9.6, -8.8, 3, 13, K, .4)
    for i in range(11): x = -26 + i * 5; cyl((x, -9.4, 1), (x + rnd.uniform(-1.4, 1.4), -9.4, 13 + rnd.random() * 3), .8, .8, R, 8)
    for x, a in ((-22, .5), (19, -.6)): o = box(-7, 7, -.6, .6, 0, 15, R, .3); o.matrix_world = Matrix.Translation((x, -12, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(.24, 4, 'X')
    for i in range(7): s = 2 + rnd.random() * 1.6; x = rnd.uniform(-20, 20); y = -13 - rnd.random() * 5; o = box(-s, s, -s, s, 0, s * 1.8, W, .3); o.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rnd.random() * 2, 4, 'Z')


PROPS = {'m_gong': (gong, range(1), 120, 84, 48, 72), 'm_deck': (deck, range(1), 104, 104, 52, 54), 'm_speaker': (speaker, range(2), 36, 56, 15, 48), 'm_oak': (oak, range(2), 196, 142, 75, 120),
         'm_sluice': (sluice, range(1), 66, 66, 28, 54), 'm_crane': (crane, range(1), 176, 152, 40, 132), 'm_wreck': (wreck, range(2), 86, 46, 37, 27)}
