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
    box(-26, 24, -7.2, -5.6, 34, 39.4, G, .4)                                                  # the sign over the window
    label('ANIMAL CONTROL', -1, -7.6, 36.7, 4.6, W, bold=.05)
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
    """Pallets, a blue tarpaulin and a lamp that is never switched off."""
    W = wood('#a87648', 'x', seed=70); W2 = wood('#8a5a36', 'x', seed=71); P = wood('#6a4630', 'z', seed=72); B = painted('#3a78c8', 0, .3, .5, seed=73); C = plain('#e85a7a', .9); Cr = plain('#f6e4c4', .85); Y = glow('#ffcf7a', 1.6); S = plain('#aab4c8', .3, .85); rnd = random.Random(6)
    box(-44, 44, -6, 16, 0, 3, W2, .5); [box(-43 + i * 8, -36.4 + i * 8, -7.4, -5.8, .4, 3.2, W, .3) for i in range(11)]
    for x in (-42, 0, 42): cyl((x, 14, 3), (x, 14, 42), 1.5, 1.4, P, 12); cyl((x, -4, 3), (x, -4, 36 if x else 38), 1.4, 1.3, P, 12)
    for i in range(8): box(-42 + (i % 2) * 1.2, 42 - (i % 3), 13, 14.6, 4 + i * 4.4, 7.7 + i * 4.4, (W, W2)[i % 2], .3)
    for i in range(6): box(-43.4, -42, -3 + 0 * i, 14, 4 + i * 4.4, 7.6 + i * 4.4, (W2, W)[i % 2], .3); box(42, 43.4, -3, 14, 4 + i * 4.4, 7.6 + i * 4.4, (W, W2)[i % 2], .3)
    # the tarpaulin sags between its ropes
    import bmesh
    bm = bmesh.new(); n = 24; g = [[bm.verts.new((-47 + i * 94 / n, -9 + j * 27 / 6, 37 + j * 1.5 - 2.6 * sin(i / n * pi * 2) ** 2 * (1 - j / 8) + (abs(i - n / 2) < 2) * 1)) for j in range(7)] for i in range(n + 1)]
    [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(n) for j in range(6)]; o = obj('tarp', bm, B, smooth=True); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .7
    for i in range(12): x = -45 + i * 8.2; box(x, x + 4, -9.6, -9, 33.4 - 2.4 * sin((i + .5) / 12 * pi * 2) ** 2, 36.6 - 2.4 * sin((i + .5) / 12 * pi * 2) ** 2, (Cr, B)[i % 2], .2)
    for x, y, w, c, a in ((-28, 4, 9, '#e8a83a', .2), (24, 7, 11, '#d85a6a', -.15), (33, -2, 7, '#7ac8a8', .3), (-10, 10, 7, '#f0e0c0', -.2)):
        z = 37 + (y + 9) / 27 * 9 + .9; o = box(-w / 2, w / 2, -w * .36, w * .36, 0, .7, plain(c, .8), .2); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(.32, 4, 'X')
    cyl((36, 9, 40), (36, 9, 52), 1.9, 1.9, plain('#6a7088', .4, .7), 18, .2); cyl((36, 9, 52), (36, 9, 53.4), 2.9, 2.5, plain('#8a90a8', .4, .7), 18, .2)
    # beds: a drawer, a tyre, a suitcase, blankets everywhere
    box(-38, -20, 0, 11, 3, 9, wood('#c08a52', 'x', seed=74), .5); ball((-29, 5, 9), (8, 4.6, 2.6), C, 3); ball((-32, 4, 10.4), (3.6, 3, 1.6), Cr, 3)
    q = [V((-8 + cos(k / 24 * tau) * 7, 3 + sin(k / 24 * tau) * 5, 5.6)) for k in range(25)]; tube(q, 2.7, plain('#22202e', .8), 10); ball((-8, 3, 6), (6, 4, 2), plain('#7ac8a8', .9), 3)
    box(8, 24, 2, 11, 3, 7.4, plain('#9a4a3a', .5), .7); o = box(8, 24, 10, 11.4, 7, 17, plain('#8a3e30', .5), .6); ball((16, 6, 7.8), (6.8, 3.6, 2), plain('#ffd27a', .9), 3)
    for x, c in ((29, '#ff7a4a'), (36, '#5ac8ff')): cyl((x, -2.6, 3), (x, -2.6, 5.4), 3, 2.5, plain(c, .3), 22, .3); cyl((x, -2.6, 5), (x, -2.6, 5.6), 2.2, 2.2, plain('#8a5a32' if c[1] == 'f' else '#bfe8ff', .4), 18)
    # light: a bulb on a wire and paper stars
    tube([V((-42, -5, 34)), V((-20, -6, 30)), V((0, -5, 35)), V((21, -6, 30)), V((42, -5, 34))], .35, plain('#2a2436', .8), 6)
    for i, x in enumerate((-34, -26, -17, -8, 9, 18, 26, 34)): z = 34 - 4 * sin((x + 42) / 42 * pi) ** 2 - 1.6; ball((x, -6, z), (1.3, 1.2, 1.6), glow(('#ffcf6a', '#ff8ab8', '#7af0d0', '#8fd0ff')[i % 4], 2), 2)
    cyl((0, 5, 38), (0, 5, 32), .3, .3, S, 6); cyl((0, 5, 32), (0, 5, 29.4), 1.4, 5, plain('#e0b04a', .3, .6), 24, .1); ball((0, 5, 29), (2, 2, 2), Y, 3)
    # the sign: a heart with a paw in it
    box(-19, 19, -8, -6.6, 40, 51, W, .5); label('SHELTER', 3.6, -8.4, 45.4, 7.4, glow('#ffd8a0', 1.2), bold=.05); hx = -13.6
    for s in (-1, 1): ball((hx + s * 1.5, -8.6, 46.6), (2.1, .8, 2.1), glow('#ff5a7a', 1.4), 3)
    prism([(hx - 3.3, 46), (hx + 3.3, 46), (hx, 41.8)], -9.2, -8.2, glow('#ff5a7a', 1.4), .3)
    for s in (-1, 1): cyl((s * 15, -6, 36), (s * 15, -7, 42), .7, .7, P, 8)
    ball((-24, -6.8, 3.9), 1.7, plain('#ff5a4a', .4), 3); cyl((22, -6.4, 3.6), (26, -6.8, 3.6), .7, .7, Cr, 10); [ball((x, -6.6 + dy, 3.8), .95, Cr, 2) for x in (21.8, 26.2) for dy in (-.5, .5)]


PROPS = {'m_pound': (pound, range(2), 128, 92, 48, 62), 'm_bars': (bars, range(3), 128, 92, 48, 62), 'shelter': (shelter, range(1), 148, 90, 54, 68)}
