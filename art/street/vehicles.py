"""Cars, railway wagons and containers. Every function builds one prop at the origin: front edge on y = 0, centred on x."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *

TYRE = '#17181f'

# Eight cars, one per variant: colour and body.
CARS = [('#b8362c', 'sedan'), ('#2f66b8', 'hatch'), ('#e0ac2a', 'taxi'), ('#2f9478', 'van'), ('#8446b4', 'sport'), ('#cfd2da', 'sedan'), ('#3c4668', 'limo'), ('#cf6a26', 'pickup')]


def car(v):
    col, kind = CARS[v % 8]; W = 17.; L = 19.; y0, y1 = 0., W
    P = painted(col, rust=.45 if kind in ('pickup', 'hatch') else .1, grime=.45, gloss=.22, coat=1., wear=.25, seed=v)
    G = glass(); T = plain(TYRE, .8); R = painted('#aab0bc', grime=.5, gloss=.25, metal=.9, wear=.3)
    C = painted('#c8ced8', grime=.35, gloss=.16, metal=1., wear=.2); K = plain('#0b0c12', .5)
    low = kind == 'sport'; hood = 8.2 if low else 9.6; tail = 8.8 if low else 9.8; roof = 13.2 if low else 15.6; r = 3.5
    if kind == 'van':
        prof = [(-L, 2), (L - .6, 2), (L, 4.5), (L - .3, 8.5), (L - 4, 10.2), (L - 8, 16.2), (L - 9.5, 17.2), (-L + 1, 17.2), (-L, 16)]
    else:
        prof = [(-L + .6, 2), (L - .8, 2), (L, 4.2), (L - .3, 7.2), (L - 2, 8.4 if not low else 7.4), (8, hood), (-9, hood + .2), (-L + 1.2, tail), (-L, tail - 1.4), (-L, 4)]
    body = prism(prof, y0, y1, P, bevel=1.15)
    for x in (-11.2, 11.4):
        cut(body, cyl((x, -2, 3.4), (x, W + 2, 3.4), r + .8, r + .8, K, smooth=False))
        for y in (.2, W - 2.6):
            cyl((x, y, 3.4), (x, y + 2.4, 3.4), r, r, T, bevel=.4)
            cyl((x, y - .15, 3.4), (x, y + 2.5, 3.4), r * .58, r * .58, R, bevel=.2)
            cyl((x, y - .25, 3.4), (x, y, 3.4), r * .2, r * .2, K)
        box(x - 4, x + 4, 2.6, W - 2.6, 2.2, 6.5, K, 0)

    def cabin(b0, b1, t0, t1, inset=1.9):
        z0 = hood - .3
        frustum((b0, b1, y0 + 1, y1 - 1), z0, (t0, t1, y0 + inset, y1 - inset), roof - 1, G, .3)
        frustum((t0 - .35, t1 + .35, y0 + inset - .35, y1 - inset + .35), roof - 1.2, (t0 + .8, t1 - .8, y0 + inset + .5, y1 - inset - .5), roof, P, .4)
        for yb, yt in ((y0 + 1, y0 + inset), (y1 - 1, y1 - inset)):
            for xb, xt in ((b0, t0), (b1, t1), ((b0 + b1) / 2 - .3, (t0 + t1) / 2 - .3)):
                cyl((xb, yb, z0), (xt, yt, roof - 1), .55, .5, P)

    if kind == 'van':
        for y in (-.12, W - .28):
            box(3.2, 9.4, y, y + .4, 10.2, 14.8, G, .15); box(2.1, 2.5, y - .05, y + .4, 4, 16, K, 0)
        frustum((L - 8.6, L - 4.3, 1.6, W - 1.6), 10.6, (L - 9.6, L - 8.2, 2.2, W - 2.2), 16.2, G, .2)
        box(-L + 2, 1.2, -.1, .1, 4.2, 5.4, plain('#f2ecd8', .5), 0)
        for x in (-12, -4): box(x - 2.5, x + 2.5, 5, 12, 17, 18.2, R, .4)
    elif kind == 'pickup':
        cabin(-3, 9.6, -1.4, 5.6)
        cut(body, box(-L + 1.4, -4, y0 + 1.4, y1 - 1.4, 6.6, 14, K, 0))
        box(-L + 1.3, -4, y0 + 1.3, y1 - 1.3, 6.5, 6.9, painted('#3a3a40', rust=.7), 0)
        box(-16, -9.4, 4, 11, 6.9, 12, wood('#9a7048'), .3); ball((-7, 9.6, 8), (2.5, 2.9, 2.8), plain('#59606e', .5))
    elif kind == 'sport':
        cabin(-9.5, 7.4, -5.6, 1.2, 2.6); box(-L + .4, -L + 2.8, 1, W - 1, 11.4, 12.1, P, .25)
        for y in (3, W - 3.6): box(-L + 1, -L + 2, y, y + .6, 8, 11.6, K, 0)
    elif kind == 'hatch': cabin(-15.5, 8.6, -13.4, 2.6)
    elif kind == 'limo': cabin(-13.4, 9, -10.8, 4)
    else: cabin(-11.4, 8.6, -7.6, 2.8)
    if kind == 'taxi':
        box(-4.8, -.2, 5, W - 5, roof - .1, roof + 2.4, glow('#ffe9a0', 1.), .5)
    # Doors, handles, mirrors, sills, bumpers, lights.
    if kind != 'van':
        two = kind in ('sport', 'pickup')
        for x in ((-1.4, 6.6) if two else (-8, -.6, 7)): box(x - .2, x + .2, -.06, .3, 3.4, hood - .2, K, 0)
        for x in ((1.2,) if two else (-6, 1.4)): box(x, x + 2, -.3, .2, hood - 2.2, hood - 1.5, C, .1)
        for y in (3.1, W - 3.4): box(9.2, 16.6, y, y + .3, hood - 1.6, hood - .3, K, 0)
    box(-7.4, 7.4, -.3, .4, 2, 3, K, .2)
    mx = 5 if low else L - 10.5
    box(mx, mx + 1.7, -1.7, 0, hood + .4, hood + 2, P, .3); box(mx, mx + 1.7, W, W + 1.7, hood + .4, hood + 2, P, .3)
    bz = K if kind in ('sport', 'van') else C
    box(L - .8, L + .9, .8, W - .8, 2.6, 4.7, bz, .5); box(-L - .9, -L + .8, .8, W - .8, 2.8, 4.9, bz, .5)
    box(L - .5, L + .15, 5, W - 5, 4.9, 7, K, .1)
    hl = glow('#fff0c4', 1.5); tl = glow('#ff3030', 1.3)
    for y in (1, W - 4):
        box(L - 1.2, L + .3, y, y + 3, 5.1, 7.3, hl, .4); box(-L - .25, -L + 1, y, y + 3, 5.6, 7.8, tl, .25)
    box(L - 2.4, L - .6, -.2, .4, 5.3, 7, hl, .2); box(-L + .4, -L + 2, -.2, .4, 5.8, 7.6, tl, .2)


def car_up(v):
    car(v)
    M = Matrix.Translation((8.5, 19.9, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')   # nose away from the viewer
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if not o.get('keep'): o.matrix_world = M @ o.matrix_world


# --- Railway: four different wagons on the same 92 x 32 footprint ----------------------------------------------------
def bogies():
    K = painted('#33343c', rust=.75, grime=.7, gloss=.6, seed=3); S = painted('#8a8e98', rust=.2, gloss=.3, metal=.9)
    for cx in (-31, 31):
        box(cx - 11, cx + 11, 2, 4.4, 1.8, 5, K, .5)
        for x in (cx - 6.5, cx + 6.5):
            cyl((x, 1, 3.4), (x, 3, 3.4), 3.3, 3.3, K, bevel=.3); cyl((x, .7, 3.4), (x, 1.1, 3.4), 1.5, 1.5, S, bevel=.2)
        for x in (cx - 1.6, cx + 1.6): cyl((x, 1.6, 2.4), (x, 1.6, 5.2), .8, .8, S)
    box(-44, 44, 2.4, 28, 4.6, 6.6, K, .4); box(-14, 14, 2.6, 5, 1.6, 4.8, K, .6)
    for s in (-1, 1): box(s * 46 - 2, s * 46 + 2, 12, 17, 4.4, 6.4, K, .5)


def wagon(v):
    v %= 4; bogies(); cream = plain('#e6dcc2', .7)
    if v == 0:    # a boxcar with a sliding door, rust and stencils
        P = painted('#8f3b2c', rust=.75, grime=.7, gloss=.5, seed=1); Q = painted('#7a3226', rust=.65, grime=.6, gloss=.5, seed=2)
        box(-45, 45, 2.6, 28, 6, 22, P, .5)
        for x in range(-43, 44, 4):
            if abs(x) > 11 and not -43 < x < -13 and not 19 < x < 39: box(x - .7, x + .7, 1.7, 2.8, 6.6, 21.2, P, .25)
        box(-10, 10, 1.4, 2.8, 7, 21, Q, .3); box(-16, 16, 1.1, 1.9, 21, 21.8, painted('#5a5e68', rust=.4), 0)
        for x in (-5, 0, 5): box(x - .4, x + .4, 1, 1.6, 7.6, 20.4, P, 0)
        for z in (11, 16.6): box(-9.4, 9.4, 1, 1.5, z, z + .8, P, 0)
        box(6.4, 8, .4, 1.2, 12.4, 15, plain('#c8ccd4', .3, .8), .2)
        F = painted('#6b2f26', rust=.6, grime=.6, gloss=.5, seed=4)
        frustum((-45.6, 45.6, 2, 15), 22, (-45.6, 45.6, 14.6, 15), 24.6, F, .1); frustum((-45.6, 45.6, 15, 28.4), 22, (-45.6, 45.6, 15, 15.4), 24.6, F, .1)
        for x in range(-40, 45, 8):
            frustum((x - .5, x + .5, 2, 15), 22.4, (x - .5, x + .5, 14.6, 15), 25.2, F, .1); frustum((x - .5, x + .5, 15, 28.4), 22.4, (x - .5, x + .5, 15, 15.4), 25.2, F, .1)
        B = wood('#8a7050')
        for x in range(-44, 42, 6): box(x, x + 5.6, 13.2, 17.2, 25, 25.8, B, .1)
        box(-9.4, -3, .6, 1.4, 7.4, 20.6, plain('#0c0810', 1), 0)    # the door stands open a hand, and somebody looks out
    elif v == 1:  # a blue boxcar a writer found
        P = painted('#3f5a74', rust=.45, grime=.6, gloss=.45, seed=7)
        corrugated(-45, 45, 6, 22, 2.2, P, 6, 1.); box(-45, 45, 3.4, 28, 6, 22, P, .4); box(-45.4, 45.4, 1.6, 2.8, 21.4, 22.6, P, .2)
        for x in (-44.4, 44.4): box(x - .8, x + .8, 1.6, 3, 6, 22.4, P, .2)
        corrugated(-45, 45, 2, 28, 23, painted('#4a6076', rust=.5, grime=.6, gloss=.5, seed=8), 6, .8, 'top')
        for x in (-30, 30): cyl((x, 15, 22.5), (x, 15, 25), 3.4, 3.4, P, bevel=.4); cyl((x, 15, 25), (x, 15, 25.6), 4.2, 3, P)
    elif v == 2:  # a tank car
        P = painted('#c9cbc6', rust=.55, grime=.8, gloss=.3, seed=5); B = painted('#39404c', rust=.5, seed=6); Y = plain('#d8a020', .5)
        z, r, y = 15.6, 10.2, 15
        cyl((-41, y, z), (41, y, z), r, r, P, 48)
        for s in (-1, 1): ball((s * 41, y, z), (3.6, r, r), P, 4)
        for x in (-30, -15, 15, 30): cyl((x - .7, y, z), (x + .7, y, z), r + .45, r + .45, B, 48)
        cyl((0, y, z + r - 1.5), (0, y, z + r + 3), 4.4, 4.4, P, bevel=.5); cyl((0, y, z + r + 3), (0, y, z + r + 3.8), 4.9, 4.2, B, bevel=.2)
        cyl((2, y - 2, z + r + 3.8), (2, y - 2, z + r + 5), .8, .8, Y)
        for x in (-9, 9): box(x - 5, x + 5, y - 3.4, y + 3.4, z + r + .4, z + r + 1, B, .1)
        for x in (-5.4, -2.4): cyl((x, 2.6, 5), (x, 4.4, 24), .5, .5, B)
        for zz in range(7, 24, 3): cyl((-5.4, 2.6 + (zz - 5) * .09, zz), (-2.4, 2.6 + (zz - 5) * .09, zz), .42, .42, B)
        for x in (-34, 34): box(x - 3.6, x + 3.6, 5, 25, 5, 9.6, B, .4)
        box(14, 30, 4.6, 5.4, 10.6, 21, plain('#e4e0d2', .6), .2)
        d = box(-2.6, 2.6, 0, .3, -2.6, 2.6, Y, .1); d.matrix_world = Matrix.Translation((-22, 4.3, 15.5)) @ Matrix.Rotation(math.pi / 4, 4, 'Y')
    else:         # an open wagon full of coal
        P = painted('#54506a', rust=.8, grime=.8, gloss=.55, seed=9); I = painted('#3c3a48', rust=.8, seed=10)
        for a in ((-45, 45, 2.4, 3.4), (-45, 45, 27, 28), (-45, -44, 2.4, 28), (44, 45, 2.4, 28)): box(*a, 6, 19, P, .2)
        for x in range(-42, 43, 7): frustum((x - 1.1, x + 1.1, 1, 2.6), 6, (x - .9, x + .9, 1.8, 2.6), 19, P, .2)
        for a, b in ((1.4, 3.8), (26.6, 28.6)): box(-45.6, 45.6, a, b, 18.6, 20, P, .3)
        for x in (-45, 45): box(x - .9, x + .9, 1.4, 28.6, 18.6, 20, P, .3)
        g = N('coal'); g.set('Base Color', g.mix(g.n('ShaderNodeNewGeometry').outputs['Random Per Island'], (.006, .006, .011), (.05, .05, .075))); g.set('Roughness', .5)
        box(-44, 44, 3.4, 27, 5.6, 15, g.m, 0)
        rnd = random.Random(4); bm = bmesh.new()
        for i in range(950):
            x, y = rnd.uniform(-43, 43), rnd.uniform(4, 26.4); s = rnd.uniform(1., 2.3)
            z = 15 + 4.2 * (1 - ((y - 15) / 12.5) ** 2) * (.75 + .25 * math.sin(x * .16)) * (1 - max(0, (abs(x) - 36) / 9))
            for q in bmesh.ops.create_icosphere(bm, subdivisions=1, radius=s)['verts']:
                q.co = Vector((q.co.x * rnd.uniform(.7, 1.1) + x, q.co.y * rnd.uniform(.7, 1.1) + y, q.co.z * rnd.uniform(.6, 1) + z))
        obj('coal', bm, g.m)
        cyl((36, -1, 0), (36, -1, 4.6), 1.5, 1.5, plain('#a8ff4a', .4), 12); cyl((36, -1, 4.6), (36, -1, 6), .8, .8, plain('#f4f0e6', .5), 8)    # the can of the one who had to run before the last letter was done


# --- Containers -------------------------------------------------------------------------------------------------------
CONT = [('#a8402c', 'KAT'), ('#2a5ea8', 'NOVA'), ('#2f8456', 'GRN'), ('#c8922a', 'SOL'), ('#71409a', 'STRAY')]


def container(v):
    """The names are stamped (pack.py). Number 4 is somebody's home: a door stands open, there is a curtain and a light."""
    col, name = CONT[v % 5]; H = 17.5; D = 17.
    P = plain(col, .5); P2 = painted(col, rust=.35, grime=.4, gloss=.5, wear=.3, seed=20 + v); F = painted(col, rust=.5, grime=.5, gloss=.5, wear=.8, seed=30 + v); K = plain('#15161d')
    corrugated(-21.5, 21.5, 1.6, H - 1.4, .5, P2, 4., 1.1); box(-21.8, 21.8, 1.8, D, 1, H - 1, P, 0)
    box(-21.5, 21.5, 1.2, D - 1, H - .6, H, P2, 0); dk = plain('#%02x%02x%02x' % tuple(int(int(col[k:k + 2], 16) * .66) for k in (1, 3, 5)), .6); lt = plain('#%02x%02x%02x' % tuple(int(255 - (255 - int(col[k:k + 2], 16)) * .8) for k in (1, 3, 5)), .5)
    for i in range(8): x = -17.5 + i * 5; box(x - .5, x + .5, 1.4, D - 1.2, H - .2, H + .12, dk, 0); box(x + .5, x + 1.5, 1.4, D - 1.2, H - .2, H + .2, lt, 0)    # ribs, two whole pixels each
    for x in (-22, 22):
        box(x - 1.1, x + 1.1, 0, 1.7, 0, H, F, .25); box(x - 1.1, x + 1.1, D - 1.2, D + .4, 0, H, F, .25); box(x - 1, x + 1, 0, D, H - 1.3, H + .2, F, .25)
        for z in (0, H - 1.9): box(x - 1.4, x + 1.4, -.35, 1.1, z, z + 2, plain('#c4c8d0', .5, .5), .2)
    for z0, z1 in ((0, 1.8), (H - 1.6, H)): box(-22.6, 22.6, 0, 1.2, z0, z1, F, .25)
    box(-22.6, 22.6, D - .9, D + .4, H - 1.4, H + .1, F, .25); box(-20.6, 11, .2, 1, 1.6, 15.9, P, 0)
    S = plain('#d4d8e0', .35, .5)
    if v % 5 == 4:
        box(12, 20.6, -.1, 1, 1.8, 15.6, K, 0); box(12.6, 20, -.3, 0, 2, 15, glow('#ffb85a', .9), 0); box(12.6, 15.8, -.8, -.2, 2.4, 15.2, plain('#ff7ab0', .9), .3); box(18.8, 20.4, -.8, -.2, 2.4, 15.2, plain('#ff7ab0', .9), .3)
        o = box(0, 8, -.5, .5, 1.6, 15.6, P, .3); o.matrix_world = Matrix.Translation((20.8, -.4, 0)) @ Matrix.Rotation(-.95, 4, 'Z'); box(10.4, 13, -4, -1.4, 0, 3, plain('#c8794a', .8), .3); ball((11.7, -2.7, 4.4), (1.9, 1.7, 1.9), plain('#6ac06a', .8), 2)
    else:
        for x in (12.6, 17.6): cyl((x, -.3, 1.6), (x, -.3, H - 1.6), .75, .75, S, 10); box(x - .2, x + 2.6, -1., -.2, 7., 8.8, S, .1)
    if v % 5 in (1, 3):    # a couple of tyres somebody left on the roof
        for i, (x, y) in enumerate(((12, 8), (13.2, 8.6))): cyl((x, y, H + i * 2), (x, y, H + 2 + i * 2), 3.8, 3.8, plain('#2a2b38', .85), bevel=.6); cyl((x, y, H + 1.9 + i * 2), (x, y, H + 2.1 + i * 2), 1.8, 1.8, K)
