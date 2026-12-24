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
    for x in (-10.4, 10.4): frustum((x - .8, x + .8, .2, 1.4), 3.4, (x - .8, x + .8, -.8, .6), 11, P, .2)
    box(-14, 14, -.7, .6, 11.2, 12.8, P, .3); box(-14, 14, 11.4, 12.6, 12.4, 14.4, P, .3)
    for x in (-14.8, 13): box(x, x + 1.8, 2.4, 9, 7.4, 9.4, S, .3)
    frustum((-13.6, 13.6, -.6, 12.4), 12.6, (-13.4, 13.4, 0, 12.4), 13.4, K, .2)
    if v % 2:
        bag = plain('#3a3a52', .3)
        frustum((-13.6, -.4, 1, 13), 12.8, (-13.6, -.4, 4, 13), 15, L, .4)
        for x, y, r in ((4, 4, 3.9), (10, 5.4, 3.5)): ball((x, y, 13.6), (r, r * .9, r * .95), bag); cyl((x, y, 16.6), (x + .4, y, 19), .7, 1.5, plain('#ff8a3a', .5))
        box(10.4, 13, 1, 2, 12.4, 17, wood('#8a6a44', 'z'), .1)
    else:
        for a, b in ((-13.6, -.3), (.3, 13.6)):
            frustum((a, b, -.8, 12.4), 13, (a + .3, b - .3, 1, 12.4), 15.2, L, .5); box((a + b) / 2 - 2, (a + b) / 2 + 2, -1.2, -.4, 13, 13.9, S, .2)
            for x in (a + 4, b - 4): box(x - .5, x + .5, 1, 12, 14.9, 15.7, L, .2)


def trash(v):
    P = plain('#a8b2c8', .4, .3); D = plain('#737d96', .5, .3); K = plain('#101117'); B = plain('#34344a', .35); y = 4.6
    cyl((0, y, .3), (0, y, 10.6), 3.9, 4.4, K if v % 2 else D)
    for i in range(10): a = (i + .5) / 10 * math.tau; cyl((math.cos(a) * 4.1, y + math.sin(a) * 4.1, .8), (math.cos(a) * 4.8, y + math.sin(a) * 4.8, 10.4), .75, .75, P, 8)
    for z, r in ((.7, 4.6), (10.4, 5.3)): cyl((0, y, z - .7), (0, y, z + .7), r, r, P, bevel=.2)
    if v % 2:
        ball((-.6, y, 10.8), (4.6, 4.4, 3.4), B); cyl((-1, y, 13.4), (-1.4, y, 16.4), .7, 1.6, plain('#ff8a3a', .5)); box(1.8, 5.2, 1.4, 2.6, 10.6, 14.6, plain('#f6d27a', .7), .1)
    else:
        cyl((0, y, 11), (0, y, 12.4), 5.7, 5.3, P, bevel=.3); cyl((0, y, 12.4), (0, y, 14), 4.8, 2.4, D); cyl((-2, y, 14.4), (2, y, 14.4), .8, .8, P)


def crate(v):
    v %= 3; a0 = ['#a06a3c', '#8a6040', '#a8783e'][v]; b0 = ['#d8a060', '#c08c58', '#e0b468'][v]
    W1 = wood(a0, 'x', seed=v); W2 = wood(b0, 'x', seed=v + 4); W3 = wood(b0, 'z', seed=v + 6); K = plain('#1a1014')

    def one(cx, cy, z, s, h, slant):
        """Dark boards behind a light frame, every joint a clear line."""
        a, b = cx - s, cx + s; n = 3; f = 1.9; box(a + .5, b - .5, cy + .7, cy + 2 * s - .5, z + .2, z + h - .6, K, 0)
        for i in range(n): q = h / n; d = 2 * s / 4; box(a + .4, b - .4, cy + .1, cy + .9, z + i * q + .4, z + (i + 1) * q - .4, W1, .1)
        for i in range(4): box(a + .2, b - .2, cy + i * d + .4, cy + (i + 1) * d - .3, z + h - .9, z + h, W2 if i % 3 == 0 else W1, .12)
        for x in (a, b - f): box(x, x + f, cy - .6, cy + .5, z, z + h, W3, .15)
        for zz in (z, z + h - f): box(a, b, cy - .5, cy + .5, zz, zz + f, W2, .15)
        if slant: l = math.hypot(2 * s - 2 * f, h - 2 * f) / 2; br = box(-l, l, 0, .7, -1., 1., W2, .12); br.matrix_world = Matrix.Translation((cx, cy - .5, z + h / 2)) @ Matrix.Rotation(-slant * math.atan2(h - 2 * f, 2 * s - 2 * f), 4, 'Y')
    one(0, 0, 0, 7.5, 13, 1 if v != 1 else -1)
    if v == 2: one(-1.4, 2.6, 13, 5, 8.4, 0)


def barrel(v):
    col = ['#b03628', '#2c62b0', '#d09a28'][v % 3]; P = painted(col, rust=.6, grime=.7, gloss=.32, coat=.3, seed=60 + v); K = plain('#101117'); S = plain('#a8aebb', .35, .9); y = 5.4
    cyl((0, y, 0), (0, y, 14.4), 5.1, 5.1, P, 40)
    for z in (.4, 4.9, 9.6, 14.2): cyl((0, y, z - .45), (0, y, z + .45), 5.55, 5.55, P, 40, bevel=.25)
    cyl((0, y, 14.2), (0, y, 14.75), 4.6, 4.6, painted(col, rust=.9, grime=.7, seed=63 + v), 40)
    cyl((1.8, y - 1.4, 14.4), (1.8, y - 1.4, 15.4), 1, 1, S, 14); cyl((-2, y + 1.6, 14.4), (-2, y + 1.6, 15.2), .6, .6, S, 10)
    if v % 3 == 0:
        pass    # its sign is a stamp (pack.py)


def hydrant(v):
    P = painted('#cf3226', rust=.3, grime=.6, gloss=.28, coat=.6, seed=70); S = painted('#d8dce4', grime=.5, gloss=.25, metal=.8); y = 3.6
    cyl((0, y, 0), (0, y, 1.4), 3.7, 3.7, P, bevel=.3); cyl((0, y, 1.2), (0, y, 9.4), 2.6, 2.5, P); cyl((0, y, 8.8), (0, y, 10), 3.4, 3.4, P, bevel=.3)
    ball((0, y, 10), (2.7, 2.7, 2.5), P); cyl((0, y, 12), (0, y, 13.6), .9, .8, S, 6)
    for s in (-1, 1): cyl((s * 2, y, 6.6), (s * 4.4, y, 6.6), 1.5, 1.5, P, bevel=.2); cyl((s * 4.4, y, 6.6), (s * 5.2, y, 6.6), 1.1, 1.1, S, 6)
    cyl((0, y - 2, 6), (0, y - 3.8, 6), 1.8, 1.8, P, bevel=.2); cyl((0, y - 3.8, 6), (0, y - 4.4, 6), 1.2, 1.2, S, 6)


# --- Street fixtures ---------------------------------------------------------------------------------------------------
def vending(v):
    """The body; the glowing front (name, cans, one that fell) is drawn in pixels in pack.py."""
    P = plain(['#e0382e', '#2f80e0', '#eba51e'][v % 3], .3); D2 = plain(['#8e1c22', '#1a4a94', '#a8680e'][v % 3], .5); K = plain('#14161e', .35); S = plain('#c4ccda', .3, .6); H = 28.4; D = 8.
    box(-8.2, 8.2, 0, D, .8, H, P, .7); box(-7.6, 7.6, .4, D - .4, 0, 1, K, 0); box(-7.6, 7.6, 1.4, D - 1.2, H - .1, H + .3, D2, 0)
    for i in range(3): box(-5.6 + i * 4, -3.2 + i * 4, 2.6, D - 2.4, H + .1, H + .6, K, 0)
    box(5.2, 7.2, -.3, .3, 12.6, 19.6, S, .2); box(5.6, 6.8, -.5, 0, 17, 18.8, glow('#5affb0', 1.2), 0); box(5.6, 6.8, -.5, 0, 13.4, 14.6, K, 0)


def phone(v):
    """Somebody left in a hurry: the light is on and the receiver hangs on its cord."""
    P = plain('#c83434', .3); P2 = plain('#8e2028', .5); K = plain('#14101c', .5); S = plain('#c4ccda', .3, .6); H = 30.; D = 10.; u = 1 / .839
    box(-7.2, 7.2, 0, D, 0, 1.8, P2, .3); box(-6.2, 6.2, D - .8, D, 1, H - 3, P2, 0)
    for x in (-6.6, 6.6): box(x - .9, x + .9, -.2, .9, 1, H - 3, P, .15); box(x - .6, x + .6, D - 1.2, D, 1, H - 3, P2, 0); box(x - .3, x + .3, .8, D, 1, 4.4, P2, 0)
    box(-5.8, 5.8, D - 1.6, D - .9, 2, H - 4, glow('#ffd894', .8), 0)
    # the telephone and its hanging receiver are drawn in pack.py
    box(-6, 6, -.1, .8, 1.4, 4.6, P, .2); box(-6, 6, -.1, .7, 13.2, 14.4, P, .1)
    box(-7.6, 7.6, -.5, D + .4, H - 8.4, H, P, .4); frustum((-7, 7, 0, D), H - .1, (-4, 4, 2.6, D - 2.6), H + 2.4, P, .5)


def stall(v):
    """0: fruit, and a mouse that helps itself. 1: fish on ice, and somebody on the roof who is only resting. 2: steamed buns. 3: potions."""
    v %= 4; c = ['#d8443a', '#2f9a72', '#e89a24', '#7a4ccc'][v]; W1 = wood('#a87444', 'x', seed=v); WZ = wood('#6a4628', 'z', seed=v + 2); WD = wood('#8a5c36', 'x', seed=v + 5); K = plain('#1c1216', .9); D = 12.
    for x in (-15.6, 15.6):
        for y in (1, D - .5): box(x - 1, x + 1, y - .8, y + .8, 0, 32 if y > 5 else 28, WZ, .2)
    box(-15, 15, .8, 2, .6, 10, K, 0); [box(-15.2, 15.2, .1, 1.1, .8 + i * 3.2, 3.2 + i * 3.2, W1, .15) for i in range(3)]
    for i in range(3): box(-16.6, 16.6, -.8 + i * 2.5, 1.7 + i * 2.5, 9.8, 11.2, WD, .15); box(-15, 15, D - 1.4, D - .6, 11 + i * 4.2, 14.8 + i * 4.2, WZ, .1)
    box(-15, 15, D - 4, D - 1.2, 17.4, 18.6, W1, .1)
    jars = [['#f0b428', '#d8443a', '#7cc23c'], ['#8ad8f0', '#f6ecd2', '#f0a08a'], ['#f6ecd2', '#e07a30', '#c8482e'], ['#ff6ad0', '#5ad0ff', '#8aff9a']][v]
    for b in range(6): x = -12.6 + b * 5; cyl((x, D - 2.8, 18.6), (x, D - 2.8, 22), 1.5, 1.4, plain(jars[b % 3], .35), 12); cyl((x, D - 2.8, 22), (x, D - 2.8, 23), 1.1, 1.1, plain('#f6ecd2', .6), 10)
    for b in range(3):    # three trays on the counter; what lies in them is drawn in pack.py
        x0 = -15.6 + b * 10.5; box(x0, x0 + 10, -1, 6.4, 11, 13, WZ, .15); box(x0 + 1, x0 + 9, -.2, 5.6, 12.4, 13.2, plain('#d8f0fa', .3) if v == 1 else K, 0)
    A = plain(c, .75); B = plain('#f6e8cc', .75); n = 9; w = 4.    # awning with a scalloped hem
    for i in range(n):
        x = -18 + i * w; m = B if i % 2 else A; bm = bmesh.new(); pts = [(-1.2, 27.2), (-.4, 28.4), (5, 31.2), (D + .6, 33)]
        lo = [bm.verts.new((x, y, z)) for y, z in pts]; hi = [bm.verts.new((x + w, y, z)) for y, z in pts]
        for k in range(3): bm.faces.new((lo[k], hi[k], hi[k + 1], lo[k + 1]))
        s = obj('awn', bm, m).modifiers.new('s', 'SOLIDIFY'); s.thickness = .4
        box(x, x + w, -1.5, -1.1, 25.4, 27.4, m, 0); cyl((x + w / 2, -1.5, 25.5), (x + w / 2, -1.1, 25.5), w * .47, w * .47, m, 16)
    for x, g in ((-5.4, '#ffcf7a'), (5.2, '#ffb45c')): ball((x, -.4, 22.6), (1.7, 1.7, 1.8), glow(g, 1.5)); cyl((x, -.4, 24), (x, -.4, 25), 1.3, .9, K)
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 3000; l.color = (1, .76, .46); l.shadow_soft_size = 2
    o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (0, -2.4, 22.6)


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
    W1 = wood('#b87c46', 'x', seed=3); I = plain('#343a50', .4, .4)
    for x in (-10.4, 10.4):
        box(x - .9, x + .9, 0, 1.6, 0, 6.4, I, .3); box(x - .9, x + .9, 6.6, 8, 0, 15, I, .3); box(x - .9, x + .9, 0, 7, 4.8, 6, I, .3); box(x - 1, x + 1, -.6, 6.8, 9, 10.4, I, .35); box(x - .8, x + .8, -.4, .9, 6, 9.4, I, .2)
    for i in range(3): box(-13.4, 13.4, -.4 + i * 2.5, 1.3 + i * 2.5, 6.2, 7.3, W1, .2); box(-13.4, 13.4, 5.9 + i * .2, 6.7 + i * .2, 8.8 + i * 2.7, 10.7 + i * 2.7, W1, .2)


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
    # 0 and 3 are in flower: drawn in pack.py (BEDS)


def planter(v):
    S = plain('#84766c', .85); L = leaf('#1e5034', '#66ae5a', 9); rnd = random.Random(v)
    box(-12.4, 12.4, 0, 10, 0, 7, S, .7); box(-13, 13, -.6, 10.6, 6, 7.8, S, .5); box(-11.4, 11.4, 1, 9, 7.4, 8, plain('#1c1512', .9), 0)
    for i in range(3): box(-10.8 + i * 7.6, -4.4 + i * 7.6, -.4, .4, 1.4, 4.8, plain('#a4968a', .85), .3)
    leaves([(-8, 5, 10.4, 3.9, 3.4), (-2.6, 5, 11.6, 3.9, 4), (3, 5, 11, 4, 3.6), (8.4, 5, 10.4, 3.6, 3.4)], 2300, 1.8, L, v)
    # its flowers are drawn in pack.py (BEDS)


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
import moongate  # noqa: E402  the way up into the city
PROPS.update(moongate.PROPS)
import importlib, traceback  # noqa: E402
for _m in ('trees', 'plants', 'homely', 'outland', 'sights'):    # the open world: what grows there, and what people left there
    try: PROPS.update(importlib.import_module(_m).PROPS)
    except ModuleNotFoundError as e:
        if e.name != _m: raise
    except Exception: traceback.print_exc()

# More room than the tables above give: (left, top, right, low) in pixels. Without it the outline stopped at the edge of the
# frame, or the shadow of the large things ended in a straight line.
ROOM = {
    'atm': (0, 2, 0, 0), 'billboard': (0, 0, 12, 0), 'board': (0, 2, 12, 0), 'bollard': (0, 2, 0, 0), 'claw': (0, 0, 12, 0), 'container': (0, 0, 2, 2), 'crate': (0, 2, 0, 0),
    'd_bed': (0, 0, 0, 2), 'd_crates': (0, 0, 0, 2), 'd_fire': (0, 0, 0, 2), 'd_gold': (0, 0, 0, 2), 'd_pipe': (0, 2, 0, 0), 'd_rubble': (0, 0, 0, 2), 'd_shroom': (0, 0, 0, 2),
    'd_tent': (0, 0, 0, 2), 'dealer': (0, 0, 10, 0), 'gate': (0, 0, 28, 0), 'locker': (0, 0, 12, 0), 'lookout': (0, 2, 0, 0), 'm_gong': (0, 0, 12, 0), 'm_sluice': (0, 0, 10, 0),
    'm_speaker': (0, 0, 10, 0), 'm_wreck': (0, 2, 0, 2), 'merchant': (2, 0, 12, 0), 'mirror': (0, 0, 10, 0), 'phone_booth': (0, 0, 10, 0), 'portal': (0, 0, 34, 0), 'scooter': (0, 2, 2, 0),
    'shrine': (0, 0, 12, 0), 'stall': (0, 0, 12, 0), 'vending': (0, 0, 10, 0), 'w_apple': (0, 0, 0, 2), 'w_bamboo': (2, 0, 0, 2), 'w_basket': (2, 2, 0, 2), 'w_bathhouse': (0, 0, 10, 0),
    'w_bathstool': (0, 2, 0, 0), 'w_beachbar': (0, 0, 10, 0), 'w_bigshroom': (2, 0, 0, 2), 'w_bikes': (2, 2, 0, 0), 'w_boardrack': (2, 2, 0, 0), 'w_boulder': (2, 2, 0, 2), 'w_bowl': (2, 2, 0, 0),
    'w_bucket': (2, 0, 0, 2), 'w_cabbage': (2, 2, 2, 2), 'w_cafe': (0, 2, 0, 0), 'w_cherry': (0, 0, 0, 2), 'w_churn': (2, 2, 0, 2), 'w_coral': (2, 0, 0, 2), 'w_corn': (2, 2, 2, 2),
    'w_crate2': (0, 2, 0, 0), 'w_crypt': (2, 0, 0, 0), 'w_dead': (0, 0, 0, 2), 'w_driftwood': (0, 2, 0, 2), 'w_farmhouse': (0, 0, 10, 0), 'w_fern': (2, 0, 2, 0), 'w_fir': (2, 0, 0, 0),
    'w_flowerbed': (2, 0, 0, 2), 'w_flowers': (2, 2, 0, 2), 'w_goods': (2, 2, 0, 0), 'w_grassclump': (2, 2, 2, 0), 'w_hay': (0, 2, 0, 2), 'w_heater': (0, 0, 10, 0), 'w_hoop': (2, 0, 0, 0),
    'w_house': (2, 2, 0, 0), 'w_iceblock': (2, 0, 0, 0), 'w_icefactory': (2, 0, 0, 0), 'w_iceshard': (2, 2, 0, 2), 'w_icicles': (2, 2, 0, 2), 'w_lighthouse': (2, 0, 2, 0), 'w_lily': (0, 2, 0, 0),
    'w_log': (0, 0, 0, 2), 'w_mailbox': (2, 0, 0, 0), 'w_moonflower': (0, 2, 0, 2), 'w_mooring': (0, 0, 0, 2), 'w_mossrock': (2, 2, 0, 2), 'w_pool': (2, 2, 0, 0), 'w_puddleduck': (2, 2, 0, 2),
    'w_pumpkin': (2, 2, 0, 2), 'w_reed': (2, 0, 2, 2), 'w_rock': (2, 2, 0, 2), 'w_scratch': (2, 0, 0, 0), 'w_searock': (2, 2, 0, 2), 'w_seaweed': (0, 2, 0, 2), 'w_shell': (2, 2, 2, 2),
    'w_shroom': (2, 0, 0, 2), 'w_shrub': (0, 2, 0, 2), 'w_signpost': (2, 2, 0, 0), 'w_silo': (2, 0, 0, 0), 'w_snowbush': (2, 2, 0, 2), 'w_snowfir': (2, 0, 0, 2), 'w_snowpile': (2, 2, 0, 2),
    'w_snowrock': (2, 2, 0, 2), 'w_springer': (2, 2, 0, 0), 'w_stamp': (2, 2, 0, 2), 'w_standing': (2, 0, 0, 2), 'w_stonelantern': (2, 0, 0, 0), 'w_stump': (2, 2, 0, 2),
    'w_sunflower': (0, 0, 0, 2), 'w_swing': (2, 0, 0, 0), 'w_teahouse': (2, 0, 0, 0), 'w_topiary': (2, 0, 0, 0), 'w_toy': (2, 2, 0, 2), 'w_trough': (0, 2, 0, 0), 'w_tyres': (2, 0, 0, 0),
    'w_vine': (0, 2, 0, 2), 'w_washing': (2, 0, 0, 0), 'w_willow': (0, 0, 0, 2), 'w_windchime': (2, 2, 0, 0), 'w_windmill': (0, 0, 0, 2), 'w_witchhut': (0, 2, 0, 0), 'w_wreck': (2, 0, 0, 2),
    'wagon': (0, 0, 12, 0), 'workshop': (0, 0, 12, 0),
}
def _wider(p, r):
    fn, variants, w, h, ax, ay = p; size = lambda a: (a[0] + r[0] + r[2], a[1] + r[1] + r[3], a[2] + r[0], a[3] + r[1])
    return (fn, variants, {v: size(a) for v, a in w.items()}, h, ax, ay) if isinstance(w, dict) else (fn, variants) + size((w, h, ax, ay))
for _n, _r in ROOM.items():
    if _n in PROPS: PROPS[_n] = _wider(PROPS[_n], _r)
