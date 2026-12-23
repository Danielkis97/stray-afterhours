"""The fixtures of the Night Plaza (the lobby). The game draws moving things over some of them, so their sizes are fixed:
portal swirl (centre 22 px above the ground, 10 x 15), gate veil (x -26..26, y -80..-8), statue feet (12 px up)."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import brick, stone

U = 1 / KZ    # height that shows as one pixel
tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin


def arch(x0, x1, z1, ow, oz, y0, y1, mat, seg=20, bevel=.4):
    """A wall (x0..x1, up to z1) with a round-topped opening: half width ow, springing line at oz."""
    inner = [(ow, 0)] + [(cos(i / seg * pi) * ow, oz + sin(i / seg * pi) * ow) for i in range(seg + 1)] + [(-ow, 0)]
    return prism([(x0, 0), (x0, z1), (x1, z1), (x1, 0)] + inner, y0, y1, mat, bevel)


def stones(cx, cz, r, n, y0, y1, mats, t=4.6, stretch=1., skip=()):
    """Wedge stones round an arch."""
    for i in range(n):
        if i in skip: continue
        a0, a1 = i / n * pi + .015, (i + 1) / n * pi - .015
        prism([(cx + cos(a) * q, cz + sin(a) * q * stretch) for a, q in ((a0, r), (a0, r + t), (a1, r + t), (a1, r))], y0, y1, mats[i % len(mats)], .45)


def tube(pts, r, mat, seg=8):
    for a, b in zip(pts, pts[1:]): cyl(a, b, r, r, mat, seg); ball(b, r, mat, 1)


def paw(x, y, z, s, mat):
    ball((x, y, z), (2.1 * s, .6, 1.7 * s), mat, 2)
    for dx, dz in ((-2.4, 1.9), (-.9, 3), (.9, 3), (2.4, 1.9)): ball((x + dx * s, y, z + dz * s), (.8 * s, .5, 1. * s), mat, 2)


def portal(v):
    B = brick('#6c5c8e', '#4a4260', 1.5); S1 = stone('#8e86ac', seed=1); S2 = stone('#6f688c', seed=2); K = plain('#07060e', .9); F = painted('#3a3550', rust=.1, gloss=.3, seed=3); z = 33; w = 13.
    arch(-24, 24, 58, w + 2, z, 1, 11, B); box(-18, 18, 8, 9, 0, 54, K, 0); stones(0, z, w + 1.4, 11, -.4, 11.6, (S1, S2), 5.6, 1.12, skip=(5,))
    for s in (-1, 1):
        for i in range(6): box(s * 18.2 - 3.6, s * 18.2 + 3.6, -.4, 11.4, i * 5.2 + .1, i * 5.2 + 5, (S1, S2)[i % 2], .5)
        box(s * 24 - 2.6, s * 24 + 2.6, -.2, 12, 0, 59, S2, .5); frustum((s * 24 - 3.6, s * 24 + 3.6, -1.2, 13), 59, (s * 24 - 1.4, s * 24 + 1.4, 3, 9), 63, S1, .4); ball((s * 24, 6, 64.4), 2.3, glow('#c39bff', 1.1), 3)
    box(-25, 25, 0, 12, 56.4, 59, S1, .5); prism([(-4.4, z + 15), (-5.4, z + 24), (5.4, z + 24), (4.4, z + 15)], -1.6, 12, S1, .5); n = 40
    for s, c, r in ((1, '#ff4fd8', .8), (.86, '#a87aff', .7)): tube([(cos(i / n * tau) * 12.6 * s, .6, 26.6 + sin(i / n * tau) * 18.6 * s) for i in range(n + 1)], r, glow(c, 1.3), 6)
    frustum((-21, 21, -6, 1), 0, (-20, 20, -5, 1), 2, S2, .4); frustum((-17, 17, -2.6, 1), 2, (-16.4, 16.4, -2, 1), 4, S1, .4)
    box(-17.4, 17.4, 1.4, 4, 61.8, 74.2, F, .5)
    for x in (-9, 9): cyl((x, 5, 58), (x, 4, 64), .7, .7, F, 8)


def gate(v):
    """The sealed gates: violet for the depths, ember red for the arena."""
    G, GL, cl = (('#8a4aff', '#d8b8ff', '#4a2290'), ('#ff5a3a', '#ffc08a', '#8e2222'))[v]; z0 = 72
    S1 = stone(('#7c749a', '#8e7672')[v], seed=11); S2 = stone(('#5f587a', '#6e5a58')[v], seed=12); B = brick(('#595272', '#6a5450')[v], '#3a3448', 2.1); K = plain('#05040a', .95); E = glow(G, 1.5); EL = glow(GL, 1.5); Au = plain('#d8aa4c', .3, .8)
    for i in range(3): box(-54 + i * 4, 54 - i * 4, -6 + i * 3.2, 8, i * 2.2, i * 2.2 + 2.2, (S2, S1)[i % 2], .5)
    box(-32, 32, 9, 10, 4, 111, K, 0); arch(-29, 29, 112, 26.5, z0, 4, 12, B); stones(0, z0, 25.6, 15, 1.4, 13, (S1, S2), 8, 1.06, skip=(7,)); hz = 124
    for s in (-1, 1):
        x = s * 38; box(x - 12.5, x + 12.5, -1.4, 14, 5, 13, S2, .8)
        for i in range(6): box(x - 11, x + 11, 0, 13, 13 + i * 15.6 + .15, 13 + (i + 1) * 15.6 - .15, (S1, S2)[(i + (s > 0)) % 2], .8)
        box(x - 13.6, x + 13.6, -2, 15, 106.6, 111, S1, .8); box(x - 11.5, x + 11.5, -.6, 14, 111, 114, S2, .6)
        tube([(x - 3, -.2, 86), (x + 2.4, -.2, 74), (x - 1.8, -.2, 60), (x + 1, -.2, 50)], .75, E, 6); tube([(x + 2.4, -.2, 74), (x + 6, -.2, 68)], .5, EL, 6); tube([(x - 5, -.2, 40), (x + 1.4, -.2, 28), (x - 1, -.2, 20)], .65, E, 6)
        # Guardians: a cat on the left, a dog on the right.
        ball((x, 5, hz), (9.4, 7.6, 8.8), S1); ball((x, -1.6, hz - 3.4), (4.2, 3.6, 3), S2)
        for q in (-1, 1):
            if s < 0: cyl((x + q * 6, 5, hz + 5), (x + q * 7.8, 4, hz + 14.4), 3.8, .3, S1, 4, smooth=False); tube([(x + q * 3, -4, hz - 3), (x + q * 9, -3.4, hz - 2)], .3, Au, 6)
            else: ball((x + q * 9.4, 3.4, hz - 1.4), (2.8, 3.6, 7), S2)
            ball((x + q * 3.6, -2, hz + 1.6), (1.6, .9, 1.2), E, 2); ball((x + q * 3.6, -2.8, hz + 1.8), (.7, .5, .6), EL, 2)
        ball((x, -5, hz - 2), (1.6, 1.2, 1.2), K, 2)
        x = s * 20; prism([(x - 5, 74), (x + 5, 74), (x + 5, 46), (x, 40), (x - 5, 46)], 1.6, 2.2, painted(cl, grime=.6, gloss=.9, wear=.1, seed=20), .1); box(x - 5.8, x + 5.8, 1, 2.6, 73.4, 75, Au, .2); paw(x, 1.2, 58, .95, E)
    prism([(-8, z0 + 24), (-10, z0 + 46), (10, z0 + 46), (8, z0 + 24)], -1, 13, S1, .9); paw(0, -1.5, z0 + 32, 1.9, E); box(-28, 28, 2, 13, 112, 115.4, S2, .6)


def chains(v):
    """Hang over the gate's veil: the anchor is the top edge."""
    I = plain('#8c8ca6', .3, .85); Au = plain('#e8b848', .28, .85); D = plain('#1a1008'); n = 11; k = 14; z = -41 * U
    for row in range(4):
        for d in (1, -1):
            p = lambda t: Vector((d * (-25 + t * 50), -row * .2 - (.8 if d > 0 else 0), -(7 + row * 17 + t * 8 + sin(t * pi) * 3) * U))
            for i in range(n):
                t = i / (n - 1); u = (p(t + .02) - p(t - .02)).normalized(); w = Vector((0, 1, 0)) if i % 2 == 0 else u.cross(Vector((0, 1, 0)))
                tube([p(t) + u * cos(j / k * tau) * 3.3 + w * sin(j / k * tau) * 1.8 for j in range(k + 1)], .72, I, 6)
    box(-8.5, 8.5, -5.4, -1.6, z - 8.4, z + 8.4, Au, 1.2); box(-7, 7, -5.8, -5.2, z - 6.8, z + 6.8, plain('#c08c2c', .35, .8), .3); paw(0, -6, z - 2, 1.35, D)
    tube([(-5.2, -3.4, z + 8), (-5.2, -3.4, z + 14)] + [(-cos(i / 8 * pi) * 5.2, -3.4, z + 14 + sin(i / 8 * pi) * 4.6) for i in range(1, 9)] + [(5.2, -3.4, z + 8)], 1.35, plain('#d8dcec', .2, .9), 10)


def fountain(v):
    S1 = stone('#aab0c6', seed=31); S2 = stone('#868ca6', seed=32); W = glass('#1c5a9a', '#2a8ae0', .5); L = glow('#bdf0ff', 1.1); cy = 12; sy = .46

    def disc(r, z0, z1, r2, m):
        o = cyl((0, 0, z0), (0, 0, z1), r, r2, m, 8, smooth=False, bevel=.4); o.data.transform(Matrix.Translation((0, cy, 0)) @ Matrix.Diagonal((1, sy, 1, 1)) @ Matrix.Rotation(pi / 8, 4, 'Z'))
    disc(25.6, 0, 2, 25.2, S2); disc(23.4, 2, 7.6, 23.8, S1); disc(25, 7.4, 9, 25, S2); disc(21.4, 8.9, 9.25, 21.4, W)
    for i in range(8): a = i / 8 * tau + pi / 8; ball((cos(a) * 24, cy + sin(a) * 24 * sy, 10), 1.5, S1, 2)
    cyl((0, cy, 8), (0, cy, 19), 3.6, 2.5, S1, 12)
    for a, b, r0, r1, m in ((18.6, 22, 3, 10, S2), (22, 23, 10.2, 10.2, S1), (22.9, 23.2, 8.8, 8.8, W)): o = cyl((0, 0, a), (0, 0, b), r0, r1, m, 24); o.data.transform(Matrix.Translation((0, cy, 0)) @ Matrix.Diagonal((1, .6, 1, 1)))
    cyl((0, cy, 23), (0, cy, 27), 1.8, 1.5, S1, 12)
    S3 = plain('#d4d8ea', .8); ball((0, cy, 29.4), (2.6, 2, 3.4), S3); ball((0, cy, 34), (2.4, 2, 2.2), S3)    # the stone cat on top is drawn in pack.py; this is its shadow
    for i, (x, y) in enumerate(((-13, 7), (-10.4, 5.4), (9, 5), (15.6, 8.6), (12.6, 6.4), (-17, 12))): cyl((x, y, 9.3), (x, y, 9.8), 1.25, 1.25, plain('#ffd25c', .25, .7), 12)    # wishes
    for i in range(8):
        a = (i + .5) / 8 * tau; pts = [(cos(a) * q, cy + sin(a) * q * .52, z) for q, z in ((9.6, 23), (12, 22), (13.6, 18.6), (14.4, 13.6), (14.7, 9.4))]; tube(pts, .5, L, 6); e = pts[-1]
        tube([(e[0] + cos(j / 10 * tau) * 2.4, e[1] + sin(j / 10 * tau) * 1.3, 9.4) for j in range(11)], .36, L, 5)


def statue(v):
    """The plinth; the playable Stray itself stands on it, 12 px up. Somebody leaves flowers and a light here every night."""
    S1 = stone('#888ea8', seed=41); S2 = stone('#686e88', seed=42); Au = plain('#dcae50', .3, .8)
    box(-14.4, 14.4, 0, 12, 0, 2.2, S2, .5); frustum((-13, 13, .8, 11.2), 2.2, (-12, 12, 1.4, 10.6), 8, S1, .4); box(-13.4, 13.4, .2, 11.8, 7.8, 10, S2, .5); box(-10, 10, 2, 10, 9.9, 10.3, S1, .1)
    box(-5.4, 5.4, .1, 1.4, 2.4, 7.8, Au, .3); box(-3.6, 3.6, -.2, .4, 4.4, 5.8, plain('#4a3410'), 0)
    cyl((11, -1.6, 0), (11, -1.6, 3.6), 1.35, 1.25, plain('#f6ecd2', .5), 14); ball((11, -1.6, 5.3), (1.05, 1., 1.7), glow('#ffcf6a', 1.7), 2)


def locker(v):
    """One, two, three. Somebody was late: a scarf is caught in the door of number three."""
    K = plain('#0c0d14'); Au = plain('#ffc848', .28, .7); S = plain('#c4cad8', .35, .6); cols = ['#3f7cc0', '#8458c8', '#2fa286']
    box(-16.6, 16.6, 0, 11, 0, 1.6, K, .2); box(-16.8, 16.8, -.4, 11.4, 36, 38, plain('#8a92a8', .5), .4); box(-16.4, 16.4, 1.4, 11, 1.4, 36.2, K, 0)
    for i in range(3):
        x = -16.2 + i * 10.8; P = plain(cols[i], .35); box(x + .3, x + 10.5, .2, 3, 1.6, 36, P, .5); box(x + 1.4, x + 9.4, -.4, .4, 2.8, 34.8, P, .3)
        for k in range(3): box(x + 2.4, x + 8.4, -.9, -.2, 29.4 + k * 2.4, 30.6 + k * 2.4, K, 0)
        box(x + 7.8, x + 9.2, -1.6, -.2, 13.6, 18.4, S, .2)
    box(2.8, 8., -2.4, -.8, 7.4, 12.4, Au, .5); box(4.8, 6., -2.7, -2.2, 8.6, 10.8, K, 0); tube([(3.6, -1.5, 12), (3.6, -1.5, 14.8), (5.4, -1.5, 16), (7.2, -1.5, 14.8), (7.2, -1.5, 12)], .7, S, 6)
    R = plain('#e8504a', .85); box(12.4, 15.6, -1.6, -.4, 2., 12, R, .3)
    for q in (4.4, 8.4): box(12.3, 15.7, -1.9, -.4, q, q + 1.5, plain('#f6ecd2', .85), .1)
    for x, w, h, c in ((-13, 9, 6, '#c88a50'), (4, 9, 4.4, '#a87c58')): box(x, x + w, 2, 8.6, 38, 38 + h, plain(c, .85), .3); box(x + w / 2 - 1.1, x + w / 2 + 1.1, 1.8, 8.7, 37.9, 38.1 + h, plain('#f0d8a0', .6), .1)


def mirror(v):
    W = wood('#8a5a3a', 'x', seed=12); Au = plain('#e4b458', .28, .8); G = glass('#3a7aa8', '#5aa8d8', .22); L = glow('#ffe2a8', 1.5); z = 30; k = 48
    box(-9, 9, 0, 8, 0, 1.8, W, .4); box(-11, 11, 1, 8, 6, 8.4, W, .4); box(-10, 10, 1.6, 7.6, 3.6, 6.2, W, .3); box(-2, 2, 1.2, 1.8, 4.4, 5.2, Au, .1)
    for s in (-1, 1): box(s * 8 - 1, s * 8 + 1, 2.6, 4.6, 1.6, 6.6, W, .3)
    for rx, rz, y0, y1, m in ((11, 18.4, 3.6, 6, Au), (9.2, 16.4, 3.2, 5, G)): prism([(cos(i / k * tau) * rx, z + sin(i / k * tau) * rz) for i in range(k)], y0, y1, m, .3)
    for i in range(11): a = pi * (-.12 + 1.24 * i / 10); ball((cos(a) * 11, 3, z + sin(a) * 18.2), 1.15, L, 2)
    for a, b, r in (((-5.6, 24), (2.8, 42), .95), ((-2.6, 20.6), (4.4, 35.6), .6)): cyl((a[0], 2.8, a[1]), (b[0], 2.8, b[1]), r, r, plain('#d8f4ff', .2), 6)


def board(v):
    """The notices themselves are drawn in pixels (pack.py). One paper is half torn away, and one lost friend has been found."""
    W = wood('#8a5e3c', 'z', seed=14); F = wood('#b07a48', 'x', seed=15); K = plain('#6a4630', .95); Pp = plain('#f6ecd6', .95)
    for s in (-1, 1): box(s * 16 - 1.5, s * 16 + 1.5, 2, 5, 0, 40, W, .4); box(s * 16 - 2.4, s * 16 + 2.4, .8, 6.2, 0, 1.6, stone('#7a7c88'), .3)
    box(-17.6, 17.6, 2.2, 4.4, 11, 38, K, .2); frustum((-21, 21, .6, 8), 40.4, (-21, 21, 3.2, 4.4), 44.6, plain('#a8443c', .7), .3)
    for x in (-10.5, 0, 10.5): box(x - .5, x + .5, .4, 8, 40.6, 41.4, plain('#7a2c2c', .7), 0)
    for z in (9.6, 36.6): box(-19, 19, 1.4, 4.8, z, z + 2.8, F, .4)


def workshop(v):
    """Somebody's board is being mended: it lies on its back, one wheel is off, the lamp is bent down over it."""
    W = wood('#b8824a', 'x', seed=16); L = wood('#7a5432', 'z', seed=17); S = plain('#d4dae8', .3, .5); K = plain('#1a1c28', .5); R = plain('#e04c3a', .4); B = plain('#3f78c0', .35); Au = plain('#ffc848', .3, .5); D = plain('#4a3630', .95); Y = wood('#e0b070', 'z', seed=5)
    for x in (-16, 16):
        for y in (1, 10): box(x - 1.3, x + 1.3, y - 1, y + 1, 0, 12, L, .3)
    box(-17, 17, 1, 11, 3.2, 4.6, W, .2); box(-18.4, 18.4, 0, 12, 12, 14.6, W, .4)
    box(-14, -3, 1.6, 9, 4.6, 11, R, .4); box(-13.4, -3.6, 1.2, 1.8, 7.4, 8.2, K, 0); box(-10.4, -6.6, .8, 1.8, 9, 10.2, S, .1); box(-10.4, -6.6, .8, 1.8, 5.4, 6.6, S, .1)
    box(3, 13.6, 2, 9, 4.6, 9.4, plain('#c8965a', .85), .3); box(7, 9.6, 1.8, 9.1, 4.5, 9.6, plain('#f0d8a0', .6), .1)
    # The wall of tools, each in its place; one hook is empty.
    box(-18, 18, 11, 12.4, 14, 35, D, .3); box(-18.8, 18.8, 10.4, 12.8, 34, 36.4, L, .3)
    box(-14.2, -12.4, 9.8, 10.8, 19, 29, Y, .3); box(-17, -9.6, 9.4, 11, 28, 32, S, .4)                                                         # hammer
    box(-6.4, -4.2, 9.8, 10.8, 19, 28, S, .3); [box(-5.3 + q * 2.4 - 1.1, -5.3 + q * 2.4 + 1.1, 9.8, 10.8, 27.4, 32, S, .3) for q in (-1, 1)]; box(-7.6, -3, 9.8, 10.8, 26, 28.4, S, .3)    # spanner
    box(.2, 3, 9.8, 10.8, 19, 25, R, .4); box(.9, 2.3, 9.8, 10.6, 25, 32, S, .1)                                                             # screwdriver
    # The skateboard, wheels up.
    Wh = plain('#fff2d8', .5); T = plain('#ff4f96', .4); k = 10
    o = prism([(-14.6 + 3.4 * (1 - cos(a)), 3.4 * sin(a)) for a in (i / k * pi - pi / 2 for i in range(k + 1))][::-1] + [(5.4 + 3.4 * cos(a), 3.4 * sin(a)) for a in (i / k * pi - pi / 2 for i in range(k + 1))], 0, 1.4, T, .3); o.matrix_world = Matrix.Translation((0, 4.6, 16)) @ Matrix.Rotation(-pi / 2, 4, 'X')
    for x in (-10, 2.4):
        box(x - 1, x + 1, 1.6, 7.6, 16, 17.6, S, .2)
    # Its wheels are drawn in pack.py: three on their axles, the fourth beside it.
    tube([(16.4, 8, 14.6), (17, 8, 25), (11.6, 5.4, 31.4)], .8, K, 8); cyl((11.8, 5.2, 33), (9.8, 3.8, 27.6), 1.4, 4., R, 20); ball((9.6, 3., 26.2), 2.9, glow('#ffe2a0', 1.6), 2)
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 1500; l.color = (1, .76, .42); l.shadow_soft_size = 1; o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (7.6, .6, 23.4)


def merchant(v):
    """A travelling cart that has come a long way: bedroll and kettle on the outside, one wheel newer than the other, a stone under it so that it stays a while."""
    W = wood('#a8703e', 'x', seed=18); W2 = wood('#8a5a34', 'z', seed=21); D = wood('#5e4030', 'z', seed=19); N = wood('#e0b070', 'z', seed=23); Au = plain('#ffc848', .3, .6); K = plain('#1c1424', .8); S = plain('#b8c4d8', .3, .6); n = 8; w = 43 / n
    box(-18, 18, 1, 13, 4, 13, K, .2)
    for i in range(6): box(-17.8 + i * 6, -12.8 + i * 6, -.2, 1.4, 4.4, 12.6, W, .3)
    box(-19.4, 19.4, -.6, 13.6, 12.6, 15, W, .4)
    for x, m in ((-15, D), (15, N)):
        tube([(x + cos(i / 24 * tau) * 4.7, -.6, 5.2 + sin(i / 24 * tau) * 4.9) for i in range(25)], 1.05, m, 8); cyl((x, .2, 5.2), (x, .5, 5.2), 4.4, 4.4, K, 24)
        for k in range(2): a = k * pi / 2 + .78; cyl((x - cos(a) * 4.4, -.7, 5.2 - sin(a) * 4.4), (x + cos(a) * 4.4, -.7, 5.2 + sin(a) * 4.4), .85, .85, m, 6)
        cyl((x, -1.8, 5.2), (x, -.4, 5.2), 1.7, 1.7, Au, 12)
        for y in (1, 12.4): cyl((x * 1.227, y, 14), (x * 1.227, y, 37), .95, .85, D, 8)
        q = x * .93; cyl((q, 2, 38), (q, 2, 34), .3, .3, K, 6); ball((q, 2, 31.2), (2.2, 2.2, 2.6), glow('#ffcf70', 1.5), 2); cyl((q, 2, 34), (q, 2, 33), 1.3, 1.6, Au, 10)
    ball((20.6, -2, 1.3), (2.6, 2, 1.6), plain('#8a90a8', .9), 2)
    for i in range(n):
        m = plain(('#ffc83e', '#7e4ed0')[i % 2], .85); x = -21.5 + i * w
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((x, 1, 38), (x + w, 1, 38), (x + w, 14, 43), (x, 14, 43))]); o = obj('awn', bm, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .5
        prism([(x, 38.4), (x + w, 38.4), (x + w, 36)] + [(x + w / 2 + cos(k / 8 * pi) * w / 2, 36 - sin(k / 8 * pi) * 2) for k in range(1, 8)] + [(x, 36)], .7, 1.2, m, 0)
    # On the counter: a helmet (drawn in pack.py), a crystal ball, a tray with three stones. Kettle and bedroll travel outside.
    cyl((-.6, 5, 15), (-.6, 5, 16.8), 3, 2, Au, 14); ball((-.6, 5, 20), 3.6, glass('#5a2aa8', '#b07aff', .85)); ball((-1.8, 1.9, 21.4), .9, plain('#ffffff', .2), 2)
    box(5, 17, 2, 9, 15, 16.8, plain('#5a2a5c', .8), .3)
    for i, c in enumerate(('#ff4a72', '#4af0ff', '#7aff5a')): ball((7.2 + i * 3.8, 3.6, 18), (1.6, 1.4, 1.7), glass('#202030', c, .95), 2)
    cyl((-23.6, 3, 24), (-17.6, 3, 24), 2.8, 2.8, plain('#d8644a', .9), 16); cyl((-21.4, 3, 24), (-19.8, 3, 24), 3., 3., plain('#f6e2b0', .9), 16)
    cyl((22.8, 2, 24), (22.8, 2, 27.4), 2.4, 1.6, plain('#d08a4a', .3, .6), 14); tube([(21, 2, 27), (22.8, 2, 30.4), (24.6, 2, 27)], .5, K, 6)
    box(-14.4, 14.4, 3.6, 5.4, 43.4, 55, plain('#3a1c4c', .6), .5)
    for x in (-10, 10): cyl((x, 5, 39), (x, 5, 45), .8, .8, D, 8)


def lantern_string(v):
    P = wood('#6a4836', 'z', seed=22); K = plain('#16141e'); Au = plain('#d8a848', .3, .7); cols = ['#ff6a3a', '#ffd25c', '#ff4fd8', '#ff9a4a', '#5af0d0']; n = 20; f = lambda x: 40 - 8 * (1 - (x / 25) ** 2)
    for s in (-1, 1): cyl((s * 25, 2, 0), (s * 25, 2, 41), 1.1, .9, P, 10); cyl((s * 25, 2, 0), (s * 25, 2, 2), 2.4, 2, stone('#6e7080'), 12); ball((s * 25, 2, 42), 1.4, Au, 2)
    tube([(-25 + 50 * i / n, 2, f(-25 + 50 * i / n)) for i in range(n + 1)], .3, K, 6)
    for k in range(5):
        x = -18 + k * 9; z = f(x) - 4.6; ball((x, 2, z), (3.2, 3.2, 3.1), glow(cols[(k + v) % 5], .85), 3)
        for q in (-2.9, 2.6): cyl((x, 2, z + q), (x, 2, z + q + .6), 1.5, 1.5, K, 12)
        for q in (-1.4, 0, 1.4): r = math.sqrt(3.2 ** 2 - q * q) + .06; tube([(x + cos(i / 12 * tau) * r, 2 + sin(i / 12 * tau) * r, z + q) for i in range(13)], .13, plain('#7a2a1a'), 4)
        cyl((x, 2, z + 3), (x, 2, f(x)), .2, .2, K, 6); cyl((x, 2, z - 3), (x, 2, z - 5.4), .35, .6, Au, 8)


def neon(v):
    """A little sign on a pole: crown, cup, arrow, paw."""
    S = plain('#5a6074', .35, .7); L = glow(['#ff4fd8', '#5af0ff', '#ffd25c', '#7ee08a'][v], 1.5); z = 40
    cyl((0, 3, 0), (0, 3, 30), 1.2, 1., S, 10); cyl((0, 3, 0), (0, 3, 1.6), 3.4, 3, S, 16); box(-14, 14, 1.4, 5, 29, 51, painted('#2c2440', rust=.1, gloss=.3, seed=90), 1.2)
    tube([(-12, 1, 31), (12, 1, 31), (12, 1, 49), (-12, 1, 49), (-12, 1, 31)], .62, L, 6); P = lambda a: tube([(x, .8, z + q) for x, q in a], .85, L, 8)
    if v == 0: P([(-6.5, -5), (-7.5, 4.6), (-3.4, 0), (0, 5.6), (3.4, 0), (7.5, 4.6), (6.5, -5), (-6.5, -5)])
    elif v == 1: P([(-6, 5), (-5, -5), (3, -5), (4, 5), (-6, 5)]); P([(4, 3), (7.6, 2.4), (6.6, -2.4), (3.4, -2.6)])
    elif v == 2: P([(-8, 0), (7, 0)]); P([(2, 5), (8, 0), (2, -5)])
    else: paw(0, .6, z - 2.4, 1.9, L)


def billboard(v):
    """The steel, the lamps and an empty board; the posters are drawn in pixels (pack.py)."""
    bg = ('#2c4a9a', '#8e2a62', '#1f7a5c', '#a8521e')[v]; S = plain('#6a7086', .4, .5)
    for x in (-12, 12): cyl((x, 4, 0), (x, 4, 26), 1.3, 1.2, S, 10); cyl((x, 4, 0), (x, 4, 1.6), 2.6, 2.4, S, 12)
    cyl((-12, 4, 6), (12, 4, 22), .6, .6, S, 6); box(-21.4, 21.4, 2, 5, 23, 52, plain('#3a3850', .5), .8); box(-19.4, 19.4, 1.6, 2.4, 25.2, 49.8, glow(bg, .8), 0)
    for x in (-13, 0, 13): tube([(x, 4, 52), (x, -1, 56)], .6, S, 6); cyl((x, -1, 56.6), (x, -1, 54.6), 1., 2.2, S, 12); ball((x, -1, 54.4), 1.3, glow('#fff0c8', 1.4), 2)
