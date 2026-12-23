"""Animal Control's cage trailer and the Shelter where the freed ones live."""
import math, random
import bpy
from mathutils import Matrix, Vector
from kit import *
from depths import tube, ringof

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector


def pound(v):
    """A box on wheels in office green. Variant 1: after the visit."""
    G = painted('#4f8a5a', .35, .5, .4, .1, seed=61); D = painted('#2f5a3c', .3, .5, .4, .1, seed=62); S = plain('#aab2c8', .3, .85); K = plain('#0c0a14', .95); T = plain('#1a1824', .8); Y = plain('#ffc83a', .45); W = plain('#f4efe2', .5)
    for x in (-19, 17):
        cyl((x, -8.6, 6), (x, -5, 6), 6, 6, T, 30, .6); cyl((x, -9, 6), (x, -8.4, 6), 3.4, 3.2, S, 20, .3); cyl((x, 5, 6), (x, 8.6, 6), 6, 6, T, 24, .5)
    box(-31, 29, -8, 9, 6.4, 9.4, plain('#3a3a4e', .4, .6), .5); box(29, 40, -1.4, 1.4, 7, 8.8, S, .4); cyl((39, 0, 2.4), (39, 0, 9), 1.1, 1.1, S, 12)
    box(-30, 28, -6.2, 9, 9.4, 11.6, D, .4)                                                    # floor
    box(-30, -26, -7.4, 9, 9.4, 40, G, .6); box(24, 28, -7.4, 9, 9.4, 40, G, .6); box(-26, 24, 6.4, 9, 9.4, 40, K, .1); box(-31, 29, -8, 9.6, 39, 43, G, .8); box(-30, 28, -7.6, 9, 42.6, 44, D, .5)
    box(-30.6, 28.6, -8.4, -5.6, 32.6, 41.4, D, .4)                                            # the sign over the window
    for i in range(10): prism([(-29.6 + i * 6, 7), (-26.6 + i * 6, 7), (-24.6 + i * 6, 9), (-27.6 + i * 6, 9)], -8.5, -8, Y if i % 2 else T, .05)
    for i in range(9): ball((-23 + i * 5.6, 3 + (i % 3), 11.8), (3.6, 1.8, .7), plain(('#d8b45a', '#b8923a')[i % 2], .9), 2)       # straw
    for x, c in ((-13, '#ff4a3a'), (11, '#4aa8ff')): cyl((x, 0, 44), (x, 0, 45), 3.4, 3.2, S, 20); ball((x, 0, 46), (2.7, 2.4, 2.6), glow(c, 1.6 if v == 0 else .3), 3)
    ball((-32, -3, 24), (.9, 1.8, 1.8), glow('#ff5a3a', 1.2), 2); box(-31.4, -30.4, -5, 2, 16, 21, W, .2)
    if v == 0: return
    # The barred front lies in the street, bent, with the chain next to it.
    for i in range(7): x = -22 + i * 7; tube([V((x, -13, .9)), V((x + 1 + (i % 3), -17, 1.4 + (i % 2) * 1.6)), V((x + 2, -23, .9))], .8, S, 8)
    for y in (-13, -23): tube([V((-25, y, 1)), V((-6, y - .6, 1.8)), V((24, y + .4, 1))], 1.1, plain('#7a8298', .35, .8), 10)
    for i in range(7): o = ringof((26 + i * 2.2, -12 - (i % 3) * 1.5, .8), 1.4, .45, plain('#ffc83a', .3, .8)) if False else ball((26 + i * 1.7, -12 - (i % 3) * 1.4, .8), (1.1, .8, .6), plain('#c89a3a', .3, .8), 2)


def bars(v):
    """What stands between you and them: seven bars, a chain and a lock that gives way in three steps."""
    S = plain('#c0c8dc', .28, .85); Dk = plain('#6a7288', .4, .8); G = plain('#ffcf4a', .22, .9)
    for i in range(7): x = -22 + i * 7.2; b = (0, .8, 1.8)[v] * (1 if i in (2, 3, 4) else .2) * (1 if i % 2 else -1); tube([V((x, -7, 11)), V((x + b, -7.4 - b * .4, 22)), V((x, -7, 33))], .85, S, 10)
    for z in (12, 32): cyl((-26, -7.2, z), (24, -7.2, z), 1.1, 1.1, Dk, 14)
    c = V((-1, -10, 20)); t = (0, .22, -.4)[v]; R = Matrix.Translation(c) @ Matrix.Rotation(t, 4, 'Y')
    n0 = len(bpy.data.objects); parts = [box(-5, 5, -1.8, 1.8, -5, 4.4, G, .9), cyl((0, -2.2, .4), (0, -1.6, .4), 1.5, 1.5, plain('#1a1420', .5), 16), box(-.6, .6, -2.2, -1.6, -3, .4, plain('#1a1420', .5), .1)]
    parts.append(tube([V((-3.2, 0, 4)), V((-3.2, 0, 8)), V((0, 0, 10.4)), V((3.2, 0, 8)), V((3.2, 0, 4 if v < 2 else 6.4))], 1, S, 10))
    for o in parts:
        for q in (o if isinstance(o, (list, tuple)) else [o]):
            if q is not None and hasattr(q, 'matrix_world'): q.matrix_world = R @ q.matrix_world
    for s in (-1, 1):
        for k in range(5 if v < 2 or s < 0 else 2): ball((c.x + s * (5.6 + k * 3.4), -8.8, 24 - abs(k - 2) * .7 + v * .4), (2, .8, 1.1) if k % 2 else (1.7, 1, 1.4), G if k % 2 else Dk, 2)
    if v: [cyl((c.x + x, -12, 20 + z), (c.x + x + 1.6, -12.1, 20 + z - 2.4), .3, .12, plain('#3a2410', .8), 5) for x, z in ((-3, 3), (-1, 1.4), (1.4, 2.6))[:v + 1]]


def shelter(v):
    """Where the freed ones live, built from what was at hand: pallets, a tarpaulin, and for the sign a side of Animal Control's own trailer.
    The roof is being mended: the ladder still leans on it, the new patch hangs by one corner. The stove is lit and somebody is asleep in the drawer."""
    import bmesh
    W = wood('#b07c4a', 'x', seed=70); W2 = wood('#8a5a36', 'x', seed=71); P = wood('#6a4630', 'z', seed=72); B = plain('#3f82d8', .8); B2 = plain('#2f66b8', .8); C = plain('#f0587c', .9); Cr = plain('#fbeccc', .85); Y = glow('#ffcf7a', 1.6); S = plain('#aab4c8', .3, .85); G = plain('#3f7a4c', .6); K = plain('#1c1824', .8)
    box(-44, 44, -6, 16, 0, 3, W2, .5); [box(-43 + i * 8, -36.6 + i * 8, -7.4, -5.8, .4, 3.4, W, .3) for i in range(11)]
    for x in (-42, 0, 42): cyl((x, 14, 3), (x, 14, 42), 1.5, 1.4, P, 12); cyl((x, -4, 3), (x, -4, 36 if x else 38), 1.4, 1.3, P, 12)
    for i in range(8): box(-42 + (i % 2) * 1.2, 42 - (i % 3), 13, 14.6, 4 + i * 4.4, 7.4 + i * 4.4, (W, W2)[i % 2], .3)
    for i in range(6): box(-43.4, -42, -3, 14, 4 + i * 4.4, 7.4 + i * 4.4, (W2, W)[i % 2], .3); box(42, 43.4, -3, 14, 4 + i * 4.4, 7.4 + i * 4.4, (W, W2)[i % 2], .3)
    # The tarpaulin sags between its ropes; every fold is a darker strip.
    f = lambda i, j: 37 + j * 1.5 - 2.6 * sin(i / 24 * pi * 2) ** 2 * (1 - j / 8) + (abs(i - 12) < 2) * 1
    bm = bmesh.new(); n = 24; g = [[bm.verts.new((-47 + i * 94 / n, -9 + j * 27 / 6, f(i, j))) for j in range(7)] for i in range(n + 1)]
    [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(n) for j in range(6)]; o = obj('tarp', bm, B, smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .7
    for i in (3, 9, 15, 21): tube([V((-47 + i * 94 / n, -9 + j * 27 / 6, f(i, j) + .25)) for j in range(7)], .75, B2, 6)
    for i in range(12): x = -45.6 + i * 8.2; box(x, x + 5, -9.8, -9, 32.6 - 2.4 * sin((i + .5) / 12 * pi * 2) ** 2, 36.8 - 2.4 * sin((i + .5) / 12 * pi * 2) ** 2, (Cr, C)[i % 2], .2)

    def patch(x, y, w, d, c, a=0., tilt=.32, lift=0.):
        z = 37 + (y + 9) / 27 * 9 + .9 + lift; M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
        parts = [box(-w / 2, w / 2, -d / 2, d / 2, 0, .7, plain(c, .85), .2)] + [box(q - .55, q + .55, e - .7, e + .7, .5, 1.1, Cr, 0) for q in (-w / 2 + 1.6, 0, w / 2 - 1.6) for e in (-d / 2, d / 2)]    # with its stitches
        for o in parts: o.matrix_world = M
    patch(-30, 8, 11, 7, '#ffb43c'); patch(-10, 12, 8, 6, '#f6dcae'); patch(14, 13, 9, 6, '#6ad0a4')
    patch(37, 1.6, 10, 8, '#ff6a5a', -.3, .1, 1.4); ball((31, 7.4, 45.2), (1.7, 1.7, 1.3), plain('#f0f2fa', .5), 3)                                # the patch in work and the reel of thread
    cyl((25, 11, 41), (25, 11, 54), 2.1, 2.1, plain('#7a8098', .4, .5), 18, .2); cyl((25, 11, 54), (25, 11, 56), 3.2, 2.8, plain('#a4aac0', .4, .5), 18, .2)
    for s in (-1, 1): cyl((47.4 + s * 3, -13, .3), (42 + s * 3, -8.4, 45), .95, .85, W, 8)                                                        # the ladder
    for i in range(8): t = (i + .7) / 8.6; x, y, z = 47.4 - 5.4 * t, -13 + 4.6 * t, .3 + 44.7 * t; cyl((x - 3, y - .4, z), (x + 3, y - .4, z), .7, .7, W, 6)
    # Beds: a drawer with somebody in it, a tyre, an open suitcase.
    box(-39, -19, 0, 11, 3, 8, wood('#d09a5c', 'x', seed=74), .5); box(-30.6, -27.4, -.8, .2, 4.6, 6.2, plain('#ffd25c', .3, .6), .2); ball((-29, 5.4, 8), (8.4, 4.8, 2), C, 3)    # who sleeps here is drawn in pack.py
    q = [V((-9 + cos(k / 24 * tau) * 6.6, 3 + sin(k / 24 * tau) * 5, 5.4)) for k in range(25)]; tube(q, 2.7, K, 10); ball((-9, 3, 6.4), (5.8, 3.8, 2.4), plain('#6ae0b4', .9), 3)
    box(7, 24, 1, 10, 3, 7.4, plain('#c0503c', .5), .7); box(7, 24, 9.4, 11, 7, 18, plain('#a84032', .5), .6); ball((15.6, 5.4, 7.8), (7, 3.8, 2.2), plain('#ffd87a', .9), 3)
    for x, c, d in ((30, '#ff7a3a', '#8a4a26'), (37, '#4ab8ff', '#c8f0ff')): cyl((x, -3, 3), (x, -3, 6), 3.2, 2.8, plain(c, .3), 22, .3); cyl((x, -3, 5.8), (x, -3, 6.4), 2.1, 2.1, plain(d, .4), 18)
    # Light: a bulb that is never switched off, and lanterns made of jars.
    
    for x, c in ((-18.4, '#ffd25c'), (4, '#ff7ab8'), (26.4, '#6af0d0')): cyl((x, -10, 33), (x, -10, 28), .4, .4, K, 6); ball((x, -10.4, 26), (2.2, 2, 2.8), glow(c, 1.7), 2)
    for x, e in ((-22, 3200), (20, 3200)): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = (1, .74, .42); l.shadow_soft_size = 3; o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (x, -3, 24)
    # The sign: a piece of the trailer, its warning stripe still on it.
    box(-31.6, 31.6, -8.2, -6.8, 38.2, 53, G, .5)
    for s in (-1, 1): cyl((s * 24, -6, 34), (s * 24, -7, 42), .9, .9, P, 8)
    ball((-22, -8.4, 5), 2.1, plain('#ff4a4a', .35), 3); cyl((3, -8, 4.6), (9, -8.4, 4.6), .95, .95, Cr, 10); [ball((x, -8.2 + dy, 4.7), 1.35, Cr, 2) for x in (2.8, 9.2) for dy in (-.7, .7)]


PROPS = {'m_pound': (pound, range(2), 128, 92, 48, 62), 'm_bars': (bars, range(3), 128, 92, 48, 62), 'shelter': (shelter, range(1), 148, 90, 54, 68)}
