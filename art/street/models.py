"""Street furniture and greenery, and the list of everything that gets rendered (vehicles live in vehicles.py)."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from vehicles import car, car_up, wagon, container, TYRE
from metro import metro
from roof import *
from combat import lookout, mortar, radio, stash, shrine, van, ufo, chest, boat
from events import supply, chute, truck, atm, claw, dealer, tub, clowncar, cow, scooter, fridge, disco, coffin, cardbox
from fronts import f_win, f_pan, f_box, f_ac, f_shut, f_door, f_gar, f_shop, f_sdoor, f_awn, f_cor, f_esc, f_pipe
from plaza import portal, gate, chains, fountain, statue, locker, mirror, board, workshop, merchant, lantern_string, neon, billboard


# --- Alley clutter -----------------------------------------------------------------------------------------------------
def dumpster(v):
    col = ['#2f7a52', '#34539a', '#8a4a34'][v % 3]; P = painted(col, rust=.65, grime=.8, gloss=.45, seed=40 + v); L = painted(col, rust=.2, grime=.6, gloss=.4, wear=.8, seed=43 + v)
    K = plain('#14151b'); S = plain('#8a909c', .4, .8)
    for x in (-10, 10):
        for y in (1.4, 9.8): cyl((x - .8, y, 1.3), (x + .8, y, 1.3), 1.4, 1.4, plain(TYRE, .8)); box(x - 1.1, x + 1.1, y - .7, y + .7, 1.8, 3, S, .1)
    frustum((-12, 12, .9, 11), 2.6, (-13.4, 13.4, 0, 12), 12, P, .5)
    for x in (-9, -4.5, 0, 4.5, 9): frustum((x - .6, x + .6, .2, 1.4), 3.4, (x - .6, x + .6, -.8, .6), 11, P, .2)
    box(-14, 14, -.7, .6, 11.2, 12.8, P, .3); box(-14, 14, 11.4, 12.6, 12.4, 14.4, P, .3)
    for x in (-14.8, 13): box(x, x + 1.8, 2.4, 9, 7.4, 9.4, S, .3)
    frustum((-13.6, 13.6, -.6, 12.4), 12.6, (-13.4, 13.4, 0, 12.4), 13.4, K, .2)
    if v % 2:
        bag = plain('#23222e', .22)
        frustum((-13.6, -.4, 1, 13), 12.8, (-13.6, -.4, 4, 13), 15, L, .4)
        for x, y, r in ((4, 4, 3.6), (9.4, 5.4, 3.3), (6.8, 8, 3.2)): ball((x, y, 13.6), (r, r * .9, r * .95), bag)
        for x, y in ((4, 4), (9.4, 5.4)): cyl((x, y, 16.6), (x + .4, y, 18.6), .5, 1.1, bag)
        box(10.4, 13, 1, 2, 12.4, 17, wood('#8a6a44', 'z'), .1)
    else:
        for a, b in ((-13.6, -.3), (.3, 13.6)):
            frustum((a, b, -.8, 12.4), 13, (a + .3, b - .3, 1, 12.4), 15.2, L, .5); box((a + b) / 2 - 2, (a + b) / 2 + 2, -1.2, -.4, 13, 13.9, S, .2)
            for x in (a + 4, b - 4): box(x - .5, x + .5, 1, 12, 14.9, 15.7, L, .2)
    label('BAU' if v % 3 == 2 else 'RAT', 0, -1, 7.4, 5.4, plain('#e8e0c8', .6), bold=.05)


def trash(v):
    P = painted('#a4aec2', rust=.3, grime=.6, gloss=.32, metal=.2, wear=.5, seed=50 + v); K = plain('#101117'); B = plain('#1f2029', .25); y = 4.6
    for i in range(16):
        a = i / 16 * math.tau; cyl((math.cos(a) * 4.1, y + math.sin(a) * 4.1, .8), (math.cos(a) * 4.8, y + math.sin(a) * 4.8, 10.4), .62, .62, P, 8)
    cyl((0, y, .3), (0, y, 10.6), 3.9, 4.6, K if v % 2 else P)
    for z, r in ((.6, 4.5), (5.6, 4.95), (10.6, 5.2)): cyl((0, y, z - .5), (0, y, z + .5), r, r, P, bevel=.2)
    if v % 2:
        ball((0, y, 10.8), (4.6, 4.6, 3), B); cyl((.4, y, 13), (.9, y, 15.4), .5, 1.2, B)
        cyl((-3.2, 2.2, 11.4), (-4.4, 1.6, 14.4), .9, 1.1, plain('#c8552e', .5)); box(1.4, 4.6, 1.2, 2, 11, 13.6, plain('#d8c48a', .7), .1)
    else:
        cyl((0, y, 11), (0, y, 12.2), 5.5, 5, P, bevel=.3); cyl((0, y, 12.2), (0, y, 13.6), 4.6, 2, P); cyl((-1.8, y, 13.8), (1.8, y, 13.8), .55, .55, P)


def crate(v):
    v %= 3; a0 = ['#a87442', '#8e6a4c', '#b08850'][v]; b0 = ['#8a5a32', '#74543c', '#96703e'][v]
    W1 = wood(a0, 'x', seed=v); W2 = wood(b0, 'z', seed=v + 4); S = plain('#b8bcc6', .4, .8); K = plain('#0c0a0e')

    def one(cx, cy, z, s, h):
        a, b = cx - s, cx + s; n = 4; box(a + .5, b - .5, cy + .5, cy + 2 * s - .5, z + .2, z + h - .4, K, 0)
        for i in range(n):
            q = h / n; d = 2 * s / n
            box(a + .3, b - .3, cy, cy + .9, z + i * q + .14, z + (i + 1) * q - .14, W1, .12); box(a + .2, b - .2, cy + i * d + .14, cy + (i + 1) * d - .14, z + h - .7, z + h, W1, .12)
        for x in (a, b - 1.7): box(x, x + 1.7, cy - .55, cy + .5, z, z + h, W2, .15)
        for zz in (z, z + h - 1.7): box(a, b, cy - .5, cy + .5, zz, zz + 1.7, W1, .15)
        br = box(-1., 1., 0, .6, -s * 1.25, s * 1.25, W2, .12); br.matrix_world = Matrix.Translation((cx, cy - .4, z + h / 2)) @ Matrix.Rotation(.86 if v != 1 else -.86, 4, 'Y')
        for x in (a + .85, b - .85):
            for zz in (z + .85, z + h - .85): ball((x, cy - .6, zz), .34, S, 2)
    one(0, 0, 0, 7, 12.4)
    if v == 2: one(-1.4, 2.6, 12.4, 4.4, 7.4)


def barrel(v):
    col = ['#b03628', '#2c62b0', '#d09a28'][v % 3]; P = painted(col, rust=.6, grime=.7, gloss=.32, coat=.3, seed=60 + v); K = plain('#101117'); S = plain('#a8aebb', .35, .9); y = 5.4
    cyl((0, y, 0), (0, y, 14.4), 5.1, 5.1, P, 40)
    for z in (.4, 4.9, 9.6, 14.2): cyl((0, y, z - .45), (0, y, z + .45), 5.55, 5.55, P, 40, bevel=.25)
    cyl((0, y, 14.2), (0, y, 14.75), 4.6, 4.6, painted(col, rust=.9, grime=.7, seed=63 + v), 40)
    cyl((1.8, y - 1.4, 14.4), (1.8, y - 1.4, 15.4), 1, 1, S, 14); cyl((-2, y + 1.6, 14.4), (-2, y + 1.6, 15.2), .6, .6, S, 10)
    if v % 3 == 0:
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((-2.6, -.05, 5.3), (2.6, -.05, 5.3), (0, -.05, 9.5))]); obj('tri', bm, glow('#ffd23a', .45)); box(-.45, .45, -.35, -.08, 5.8, 8.2, K, 0)
    elif v % 3 == 1: box(-2.6, 2.6, -.1, .3, 5.7, 9, plain('#e8e4d4', .6), .1)
    else:
        for i in range(-2, 3): box(i * 1.9 - .6, i * 1.9 + .2, -.1 + abs(i) * .38, .5 + abs(i) * .38, 5.6, 8.9, K, 0)


def hydrant(v):
    P = painted('#cf3226', rust=.3, grime=.6, gloss=.28, coat=.6, seed=70); S = painted('#d8dce4', grime=.5, gloss=.25, metal=.8); y = 3.6
    cyl((0, y, 0), (0, y, 1.4), 3.7, 3.7, P, bevel=.3); cyl((0, y, 1.2), (0, y, 9.4), 2.6, 2.5, P); cyl((0, y, 8.8), (0, y, 10), 3.4, 3.4, P, bevel=.3)
    ball((0, y, 10), (2.7, 2.7, 2.5), P); cyl((0, y, 12), (0, y, 13.6), .9, .8, S, 6)
    for s in (-1, 1): cyl((s * 2, y, 6.6), (s * 4.4, y, 6.6), 1.5, 1.5, P, bevel=.2); cyl((s * 4.4, y, 6.6), (s * 5.2, y, 6.6), 1.1, 1.1, S, 6)
    cyl((0, y - 2, 6), (0, y - 3.8, 6), 1.8, 1.8, P, bevel=.2); cyl((0, y - 3.8, 6), (0, y - 4.4, 6), 1.2, 1.2, S, 6)


# --- Street fixtures ---------------------------------------------------------------------------------------------------
def vending(v):
    c = ['#d8342e', '#2a78d0', '#e0a020'][v % 3]; P = painted(c, grime=.4, gloss=.25, coat=.7, rust=.08, seed=80 + v); K = plain('#14161e', .35); S = plain('#b8bec8', .3, .8); H = 27.; D = 8.
    box(-7.4, 7.4, 0, D, .8, H, P, .7); box(-6.8, 6.8, .4, D - .4, 0, 1, K, 0); box(-6.6, 3.4, -.1, .5, 8.2, 22, K, .1)
    cols = ['#ff5a4a', '#ffd24a', '#5ae88a', '#4aa8ff', '#ff8ad0', '#f4f4f4']
    for j in range(4):
        box(-6.2, 3, -.25, .1, 8.6 + j * 3.4, 8.95 + j * 3.4, glow('#d8f6ff', 1.), 0)
        for i in range(4): cyl((-5.1 + i * 2.4, -.2, 9.1 + j * 3.4), (-5.1 + i * 2.4, -.2, 11.4 + j * 3.4), .86, .86, glow(cols[(i * 2 + j + v) % 6], .8), 12)
    box(-6.6, 6.6, -.15, .4, 22.8, 26.2, glow(['#fff0e0', '#e0f4ff', '#fff6d0'][v % 3], 1.1), .15); label(['COLA', 'H2O', 'KOFI'][v % 3], 0, -.3, 24.4, 3.8, plain(c, .5), bold=.08)
    box(4.3, 6.5, -.2, .3, 13, 20.6, S, .2); box(4.7, 6.1, -.35, 0, 18.2, 19.8, glow('#5affb0', 1.2), 0)
    for k in range(3): box(4.7, 6.1, -.35, 0, 14 + k * 1.3, 14.7 + k * 1.3, K, 0)
    box(-5.8, 2.6, -.2, .5, 2.6, 6, K, .3); box(-5.2, 2, -.4, 0, 5, 5.7, S, .1)
    for i in range(4): box(-5 + i * 3, -3.2 + i * 3, 2, D - 2, H, H + .4, K, 0)


def phone(v):
    P = painted('#b02a2a', rust=.2, grime=.5, gloss=.28, coat=.5, seed=90); K = plain('#14161e', .4); S = plain('#b8bec8', .3, .8); H = 30.; D = 10.
    box(-7, 7, 0, D, 0, 1.6, P, .3); box(-6.2, 6.2, D - .8, D, 1, H - 3, P, 0)
    for x in (-6.4, 6.4):
        for y in (.5, D - .6): box(x - .75, x + .75, y - .6, y + .6, 1, H - 3, P, .15)
    box(-5.6, 5.6, D - 1.2, D - .9, 2, H - 4, glow('#ffd9a0', .55), 0)
    box(-1.6, 3.2, D - 3, D - 1, 10, 18.6, K, .2); box(-1, .4, D - 3.6, D - 3, 11, 17.4, S, .3); box(1, 2.8, D - 3.2, D - 2.9, 12.6, 15.6, S, 0)
    for z in (1.6, 7.4, 13.2, 19, 24.8): box(-6, 6, .1, .7, z, z + .75, P, .1)
    for x in (-2.1, 2.1): box(x - .3, x + .3, .1, .7, 1.6, 25, P, .1)
    box(-7.4, 7.4, -.4, D + .4, H - 4, H - .4, P, .4); box(-5.6, 5.6, -.6, 0, H - 3.4, H - 1.1, glow('#fff0c8', 1.2), 0); label('PHONE', 0, -.75, H - 2.25, 2.3, K, bold=.09)
    frustum((-6.8, 6.8, 0, D), H - .4, (-4, 4, 2.6, D - 2.6), H + 2.2, P, .5)


def stall(v):
    c = ['#c03a34', '#2f8a68', '#d8901e', '#6a42b4'][v % 4]; W1 = wood('#8f6238', 'x', seed=v); WZ = wood('#6a4628', 'z', seed=v + 2); WD = wood('#7a5230', 'x', seed=v + 5); D = 12.
    for x in (-16, 16):
        for y in (1, D - .5): box(x - .9, x + .9, y - .8, y + .8, 0, 32 if y > 5 else 28, WZ, .2)
    for i in range(4): box(-15.4, 15.4, .4, 1.3, .6 + i * 2.4, 2.8 + i * 2.4, W1, .15)
    for i in range(3): box(-16, 16, -.6 + i * 2.5, 1.7 + i * 2.5, 10, 10.9, WD, .15); box(-15, 15, D - 1.4, D - .6, 11 + i * 4.2, 15 + i * 4.2, WZ, .1); box(-15, 15, D - 3.4, D - 1.2, 15 + i * 5, 15.7 + i * 5, W1, .1) if i < 2 else None
    goods = [['#e2482e', '#f0b428', '#7cc23c', '#f08aa8', '#e8e0cc'], ['#f2f2ea', '#c8d8e0', '#f0a08a', '#8ab0c0', '#e8e0cc'], ['#f0c050', '#e07a30', '#f6e6b0', '#b0482e', '#8ad070'], ['#e060c0', '#60c0f0', '#f0e060', '#80f0a0', '#f09050']][v % 4]
    rnd = random.Random(v)
    for b in range(4):    # goods in shallow boxes
        x0 = -15 + b * 7.6; box(x0, x0 + 7, -.4, 6.2, 10.8, 12.6, WZ, .15)
        for i in range(14): ball((x0 + 1.1 + (i % 5) * 1.2 + rnd.uniform(-.2, .2), .6 + (i // 5) * 1.9 + rnd.uniform(-.2, .2), 12.9 + rnd.uniform(0, .5)), rnd.uniform(.85, 1.1), plain(goods[(b + v) % 5], .4), 2)
    for b in range(13): cyl((-13.4 + b * 2.2, D - 2.4, 15.7), (-13.4 + b * 2.2, D - 2.4, 18.6 + (b % 3) * .5), .85, .7, plain(goods[(b * 2 + v) % 5], .35), 10)
    A = plain(c, .75); B = plain('#eadfc6', .75); n = 9; w = 37 / n    # awning with a scalloped hem
    for i in range(n):
        x = -18.5 + i * w; m = B if i % 2 else A; bm = bmesh.new(); pts = [(-1.2, 27.2), (-.4, 28.4), (5, 31.2), (D + .6, 33)]
        lo = [bm.verts.new((x, y, z)) for y, z in pts]; hi = [bm.verts.new((x + w, y, z)) for y, z in pts]
        for k in range(3): bm.faces.new((lo[k], hi[k], hi[k + 1], lo[k + 1]))
        s = obj('awn', bm, m).modifiers.new('s', 'SOLIDIFY'); s.thickness = .4
        box(x + .05, x + w - .05, -1.5, -1.1, 25.8, 27.4, m, 0); cyl((x + w / 2, -1.5, 25.8), (x + w / 2, -1.1, 25.8), w * .46, w * .46, m, 16)
    for x, g in ((-10, '#ffcf7a'), (10, '#ffb45c')):
        cyl((x, .6, 23.6), (x, .6, 27), .25, .25, plain('#22252f')); ball((x, .6, 21.8), (1.9, 1.9, 2.1), glow(g, 1.5)); cyl((x, .6, 23.6), (x, .6, 24.2), 1.2, .9, plain('#14151b'))
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 2600; l.color = (1, .72, .4); l.shadow_soft_size = 2
    o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (0, -1, 22)


def lamp(kind):
    """The light itself is white: the game tints it with the district's colour."""
    P = painted('#8a94ac', rust=.15, grime=.5, gloss=.35, wear=.8, seed=100); K = painted('#4a5266', rust=.1, gloss=.35, wear=.8, seed=101); w = glow('#ffffff', 1.4); y = 3.; top = 47.
    cyl((0, y, 0), (0, y, 2), 4.1, 3.9, K, 8, smooth=False, bevel=.3); cyl((0, y, 2), (0, y, 7), 2.9, 1.9, P, 8, smooth=False, bevel=.3); cyl((0, y, 7), (0, y, 8.2), 2.4, 2.4, P, bevel=.3)
    cyl((0, y, 8), (0, y, top), 1.25, .95, P, 16)
    for z in (20, 34): cyl((0, y, z), (0, y, z + 1.1), 1.8, 1.8, P, bevel=.25)
    if kind == 0:
        pts = [(0, top), (1, top + 3), (3.4, top + 4.6), (6.5, top + 4.6), (8.5, top + 3.8)]
        for a, b in zip(pts, pts[1:]): cyl((a[0], y, a[1]), (b[0], y, b[1]), .95, .9, P); ball((b[0], y, b[1]), .93, P, 2)
        cyl((0, y, top - 5), (4.6, y, top + 4), .45, .45, P)
        cyl((8.5, y, top + 2.4), (8.5, y, top + 4.4), 4.1, 1.5, K, 20, bevel=.3); cyl((8.5, y, top - 1.2), (8.5, y, top + 2.5), 2.4, 3.5, w, 20)
    else:
        cyl((0, y, top - 1), (0, y, top + .4), 3.6, 3.9, K, 6, smooth=False, bevel=.2); cyl((0, y, top + .4), (0, y, top + 9.6), 3.2, 3.9, w, 6, smooth=False)
        for i in range(6): a = i / 6 * math.tau + math.tau / 12; cyl((math.cos(a) * 3.1, y + math.sin(a) * 3.1, top + .4), (math.cos(a) * 4., y + math.sin(a) * 4., top + 9.6), .3, .3, K, 6)
        cyl((0, y, top + 9.4), (0, y, top + 11.6), 4.2, 1, K, 6, smooth=False, bevel=.2); ball((0, y, top + 12), .8, P, 2)


def bench(v):
    W1 = wood('#a06c3c', 'x', seed=3); I = painted('#2c3242', rust=.2, gloss=.3, metal=.6, wear=.7)
    for x in (-10.4, 10.4):
        box(x - .8, x + .8, 0, 1.5, 0, 6.4, I, .3); box(x - .8, x + .8, 6, 7.4, 0, 14.4, I, .3); box(x - .8, x + .8, 0, 7, 5, 6.2, I, .3); box(x - .9, x + .9, -.5, 6.4, 9, 10, I, .35); box(x - .7, x + .7, -.2, 1, 6, 9.4, I, .2)
    for i in range(3): box(-13.4, 13.4, -.2 + i * 2.2, 1.7 + i * 2.2, 6.2, 7.2, W1, .25); box(-13.4, 13.4, 5.6 + i * .25, 6.5 + i * .25, 8.6 + i * 2.2, 10.5 + i * 2.2, W1, .25)


# --- Greenery ------------------------------------------------------------------------------------------------------------
TREES = [('#22683e', '#74cc70'), ('#5c702a', '#bcd058'), ('#245a66', '#6cbcb8'), ('#2a7040', '#8ad468'), ('#6a7e28', '#d0e664'), ('#c0608e', '#ffd0e4')]


def tree(v):
    v %= 6; B = wood('#5c4030', 'z', seed=2); rnd = random.Random(v); L = leaf(*TREES[v], v); cl = []
    if v == 2:    # a fir
        cyl((0, 3, 0), (0, 3, 40), 2.3, .6, B)
        for i in range(8):
            z = 11 + i * 4.9; r = 13.4 * (1 - i / 8.6); n = max(3, int(r * 1.1))
            for k in range(n): an = k / n * math.tau + i; cl.append((math.cos(an) * r * .62, 3 + math.sin(an) * r * .62, z - r * .12, r * .44, 2.7))
        leaves(cl, 7000, 1.9, L, v, .7); return
    cyl((0, 3, -.3), (0, 3, 24), 3., 1.9, B, 12)
    for i in range(5): an = i / 5 * math.tau + v; cyl((math.cos(an) * 3.9, 3 + math.sin(an) * 3, -.2), (0, 3, 4), .9, 1.4, B, 8)
    for i in range(7):
        an = i / 7 * math.tau + v; rr = rnd.uniform(9.5, 12); z = rnd.uniform(27, 32); x, y = math.cos(an) * rr, 3 + math.sin(an) * rr * .85; r = rnd.uniform(5., 6.6)
        cl.append((x, y, z, r, r * .72)); cyl((0, 3, 17), (x * .7, 3 + (y - 3) * .7, z - 1), 1.1, .5, B, 8)
    for i in range(5): an = i / 5 * math.tau + v * 2; rr = rnd.uniform(5.4, 7.6); r = rnd.uniform(5.2, 6.8); cl.append((math.cos(an) * rr, 3 + math.sin(an) * rr * .85, rnd.uniform(36, 40), r, r * .72))
    cl.append((rnd.uniform(-2.5, 2.5), 3, 44, 5.8, 4.4))
    for c in cl: ball(c[:3], (c[3] * .8, c[3] * .8, c[4] * .78), plain(shadeleaf(TREES[v][0]), .9), 3)    # the dark inside of a clump
    leaves(cl, 6500, 2.7, L, v, .35)


def shadeleaf(h): return '#' + ''.join(f'{int(int(h[i:i + 2], 16) * .5):02x}' for i in (1, 3, 5))


def bush(v):
    L = leaf(*[('#2a6a40', '#7ccc6a'), ('#566e2a', '#b4d45c')][v % 2], v); rnd = random.Random(v)
    leaves([(-4.6, 3, 4, 4.4, 4), (4.4, 3.2, 3.8, 4.4, 3.8), (0, 4.4, 5.8, 5, 4.8), (.6, 1, 3.4, 4.4, 3.2)], 2600, 1.8, L, v)
    if v % 3 == 0:
        for i in range(9): an = rnd.uniform(0, 6.3); ball((math.cos(an) * rnd.uniform(2, 7), 1 - rnd.uniform(0, 1.5), rnd.uniform(4, 9)), .95, plain(['#ff8ac0', '#ffe07a', '#ffffff'][i % 3], .5), 2)


def planter(v):
    S = plain('#84766c', .85); L = leaf('#1e5034', '#66ae5a', 9); rnd = random.Random(v)
    box(-12.4, 12.4, 0, 10, 0, 7, S, .7); box(-13, 13, -.6, 10.6, 6, 7.8, S, .5); box(-11.4, 11.4, 1, 9, 7.4, 8, plain('#1c1512', .9), 0)
    for i in range(3): box(-10.6 + i * 7.4, -4.2 + i * 7.4, -.2, .4, 1.4, 4.8, S, .2)
    leaves([(-8, 5, 10.4, 3.9, 3.4), (-2.6, 5, 11.6, 3.9, 4), (3, 5, 11, 4, 3.6), (8.4, 5, 10.4, 3.6, 3.4)], 2300, 1.8, L, v)
    for i in range(11): ball((rnd.uniform(-10, 10), rnd.uniform(1, 4), rnd.uniform(11.4, 15)), 1., plain(['#ff7ab0', '#ffd86a', '#ffffff', '#c88aff'][(i + v) % 4], .5), 2)


def cone(v):
    O = plain('#f0641e', .5); cyl((0, 3.4, .8), (0, 3.4, 10), 2.8, .7, O); cyl((0, 3.4, 4.2), (0, 3.4, 6.4), 2.16, 1.66, plain('#f4f0e6', .5)); box(-3.8, 3.8, 0, 7, 0, 1.1, O, .4)


def bollard(v):
    P = painted('#4a5164', rust=.3, gloss=.3, metal=.5, wear=.7); cyl((0, 2.6, 0), (0, 2.6, 9.6), 2.4, 2.1, P); cyl((0, 2.6, 6), (0, 2.6, 7.6), 2.5, 2.45, glow('#ffc838', .35)); ball((0, 2.6, 10), (2.5, 2.5, 1.7), P)


# name: (build, variants, canvas width, height, anchor x, anchor y)
PROPS = {
    'car': (car, range(8), 48, 38, 24, 34),
    'carup': (car_up, range(8), 28, 60, 14, 55),
    'wagon': (wagon, range(4), 100, 62, 50, 56),
    'metro': (metro, range(5), 138, 178, 69, 112),   # 0, 1 along the picture; 2, 3, 4 down it
    'container': (container, range(5), 52, 44, 26, 40),
    'dumpster': (dumpster, range(6), 36, 34, 18, 30),
    'trash': (trash, range(2), 18, 28, 9, 24),
    'crate': (crate, range(3), 20, 36, 10, 32),
    'barrel': (barrel, range(3), 18, 30, 9, 26),
    'hydrant': (hydrant, range(1), 16, 22, 8, 18),
    'vending': (vending, range(3), 22, 38, 11, 34),
    'phone_booth': (phone, range(1), 22, 44, 11, 40),
    'stall': (stall, range(4), 46, 50, 22, 45),
    'lamp': (lamp, range(2), 28, 60, 11, 55),
    'bench': (bench, range(1), 32, 26, 16, 22),
    'tree': (tree, range(6), 64, 68, 24, 62),
    'bush': (bush, range(6), 26, 22, 13, 18),
    'planter': (planter, range(4), 32, 32, 16, 27),
    'cone': (cone, range(1), 14, 20, 7, 16),
    'bollard': (bollard, range(1), 12, 18, 6, 14),
    # What the gangs build and what the night drops
    'lookout': (lookout, range(7), 52, 84, 26, 77),
    'mortar': (mortar, range(7), 50, 48, 25, 38),
    'radio': (radio, range(7), 44, 92, 22, 84),
    'stash': (stash, range(7), 52, 44, 26, 37),
    'shrine': (shrine, range(4), 42, 58, 18, 53),
    'van': (van, range(2), 58, 46, 25, 41),
    'ufo': (ufo, range(3), 30, 24, 15, 16),
    'chest': (chest, range(2), 24, 24, 12, 21),
    'boat': (boat, range(1), 48, 36, 24, 30),
    # What happens on the street
    'supply': (supply, range(1), 30, 30, 13, 24),
    'chute': (chute, range(1), 44, 50, 22, 39),
    'truck': (truck, range(1), 74, 60, 34, 53),
    'atm': (atm, range(1), 28, 42, 11, 36),
    'claw': (claw, range(2), 36, 50, 15, 44),
    'dealer': (dealer, range(1), 36, 44, 13, 38),
    # Thrown and summoned, drawn by their middle
    'tub': (tub, range(2), 32, 26, 16, 22),
    'clowncar': (clowncar, range(2), 30, 32, 15, 27),
    'cow': (cow, range(2), 30, 28, 14, 23),
    'scooter': (scooter, range(2), 24, 26, 13, 22),
    'fridge': (fridge, range(2), 30, 46, 12, 35),
    'disco': (disco, range(4), 24, 34, 12, 24),
    'coffin': (coffin, range(2), 38, 36, 19, 28),
    'cardbox': (cardbox, range(4), 34, 32, 17, 28),
    # House fronts, put together by gfx/city
    'f_win': (f_win, range(8), 13, 16, 6, 13),
    'f_pan': (f_pan, range(8), 13, 14, 6, 11),
    'f_box': (f_box, range(3), 14, 10, 7, 6),
    'f_ac': (f_ac, range(1), 10, 11, 5, 5),
    'f_shut': (f_shut, range(1), 18, 13, 9, 11),
    'f_door': (f_door, range(3), 14, 19, 7, 16),
    'f_gar': (f_gar, range(2), 46, 21, 23, 18),
    'f_shop': (f_shop, range(6), 12, 18, 6, 16),
    'f_sdoor': (f_sdoor, range(1), 14, 19, 7, 16),
    'f_awn': (f_awn, range(1), 8, 10, 4, 18),
    'f_cor': (f_cor, range(1), 12, 7, 6, 5),
    'f_esc': (f_esc, range(1), 32, 29, 16, 17),
    'f_pipe': (f_pipe, range(1), 5, 12, 2, 6),
    # Rooftops
    'roof_ac': (roof_ac, range(3), 36, 28, 17, 24),
    'roof_vent': (roof_vent, range(2), 16, 22, 7, 18),
    'roof_chimney': (roof_chimney, range(3), 22, 34, 9, 30),
    'roof_stair': (roof_stair, range(2), 34, 38, 14, 33),
    'roof_tank': (roof_tank, range(2), 40, 52, 14, 47),
    'roof_sky': (roof_sky, range(2), 28, 26, 12, 22),
    'roof_dish': (roof_dish, range(2), 24, 26, 11, 22),
    'roof_mast': (roof_mast, range(2), 18, 42, 8, 37),
    'roof_solar': (roof_solar, range(1), 40, 28, 17, 24),
    'roof_garden': (roof_garden, range(3), 32, 28, 14, 24),
    'roof_laundry': (roof_laundry, range(2), 44, 24, 20, 19),
    'roof_pipe': (roof_pipe, range(2), 68, 18, 32, 14),
    # Night Plaza
    'portal': (portal, range(1), 72, 86, 32, 76),
    'gate': (gate, range(2), 132, 148, 58, 136),
    'chains': (chains, range(1), 60, 84, 30, 2),
    'fountain': (fountain, range(1), 64, 54, 30, 48),
    'statue': (statue, range(1), 40, 32, 17, 26),
    'locker': (locker, range(1), 46, 56, 20, 50),
    'mirror': (mirror, range(1), 34, 56, 14, 50),
    'board': (board, range(1), 54, 56, 23, 50),
    'workshop': (workshop, range(1), 50, 56, 21, 50),
    'merchant': (merchant, range(1), 60, 66, 25, 58),
    'lantern_string': (lantern_string, range(5), 62, 48, 28, 42),
    'neon': (neon, range(4), 40, 56, 17, 51),
    'billboard': (billboard, range(4), 54, 60, 24, 54),
}
import depths  # noqa: E402  the rooms below the city
PROPS.update(depths.PROPS)
import marks  # noqa: E402  the landmarks of the city
PROPS.update(marks.PROPS)
import pound  # noqa: E402  Animal Control's trailer and the Shelter
PROPS.update(pound.PROPS)
import importlib, traceback  # noqa: E402
for _m in ('trees', 'plants', 'homely', 'outland', 'sights'):    # the open world: what grows there, and what people left there
    try: PROPS.update(importlib.import_module(_m).PROPS)
    except ModuleNotFoundError as e:
        if e.name != _m: raise
    except Exception: traceback.print_exc()
