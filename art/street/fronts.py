"""The parts a house front is put together from (gfx/city paintBuilding): windows, doors, shop windows, awnings, cornices.

Everything grey is tinted by the game with the house's trim colour, everything that glows white with its window light;
colours stay as they are. z runs up the wall (PX units are one pixel on screen), -y towards the street."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from plaza import tube, paw

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin
PX = 1.1918


def grey(k=.62, rough=.6): return plain('#' + f'{int(k * 255):02x}' * 3, rough)


def _window(hw, v, sill):
    """0, 1 dark; 2 plain, 3 curtains, 4 blinds, 5 plant, 6 cat, 7 television."""
    H = 9.2 * PX; F = grey(.74); D = grey(.4); K = plain('#120e1c', .8)
    if v < 2:
        box(-hw, hw, -.25, 0, 0, H, plain('#141b30', .15), 0)
        for a, b in (((-hw, 5), (hw * .5, H)), ((-hw * .2, 0), (hw, 5.4))):
            if v == 0: tube([(a[0], -.3, a[1]), (b[0], -.3, b[1])], .55, plain('#51628c', .3), 4)
        if v: [box(q * hw - (2 if q > 0 else 0), q * hw + (0 if q > 0 else 2), -.6, -.2, 0, H, plain('#4c3a52', .9), .2) for q in (-1, 1)]; tube([(-hw + 2, -.3, 4), (hw - 2, -.3, 8)], .5, plain('#51628c', .3), 4)
    else:
        for i in range(4): box(-hw, hw, -.25, 0, i * H / 4, (i + 1) * H / 4, glow('#ffffff', (.56, .68, .8, .92)[i]), 0)
    if v == 3:
        for q in (-1, 1):
            for i in range(3): x = q * (hw - .5 - i * .9); cyl((x, -.5, 0), (x, -.5, H), .55, .55, glow(('#e0584a', '#b03a3c', '#e0584a')[i], .75), 8)
        box(-hw, hw, -.8, -.3, H - 1.6, H, glow('#b03a3c', .7), .1)
    if v == 4:
        for i in range(5): box(-hw, hw, -.7, -.3, .4 + i * 2 * PX, .4 + i * 2 * PX + 1.1, glow('#ffffff', .36), 0)
        tube([(hw - 1.2, -.9, H), (hw - 1.2, -.9, 2)], .18, K, 4)
    if v == 5:
        cyl((-hw + 2.2, -.7, 0), (-hw + 2.2, -.7, 2.2), .9, 1.2, plain('#c0643c', .7), 10)
        for a in range(7): t = -1.2 + a * .4; ball((-hw + 2.2 + sin(t) * 2.2, -.7, 2.8 + cos(t) * 3), (.8, .4, 1.1), plain('#3f8a4a', .7), 2)
    if v == 6:
        ball((.4, -.5, 1.9), (1.7, .4, 2.3), K, 3); ball((.4, -.6, 4.8), (1.35, .4, 1.25), K, 3); tube([(1.8, -.5, .6), (3, -.5, 1.2), (3, -.5, 3.4)], .45, K, 6)
        for q in (-1, 1): cyl((.4 + q * .8, -.6, 5.4), (.4 + q * 1.1, -.6, 7), .6, .1, K, 4, smooth=False)
    if v == 7: box(-hw, hw, -.3, -.2, 0, H, glow('#3a62b8', .75), 0); box(-2.2, 2.2, -.8, -.4, 2.6, 6.4, glow('#b8dcff', 1.2), .2); box(-.4, .4, -.7, -.4, 1, 2.6, K, 0); box(-3, 3, -.8, -.3, 0, 1, K, 0)
    for x0, x1, z0, z1 in ((-hw - 1.3, -hw, -.6, H + 1.3), (hw, hw + 1.3, -.6, H + 1.3), (-hw - 1.3, hw + 1.3, H, H + 1.4)): box(x0, x1, -1.2, 0, z0, z1, F, .25)
    if v not in (4, 7): box(-.3, .3, -.75, -.2, 0, H, D, 0); box(-hw, hw, -.75, -.2, H * .56, H * .56 + .6, D, 0)
    if sill: box(-hw - 2, hw + 2, -2.2, 0, -1.6, -.3, grey(.84), .3); box(-hw - 1.7, hw + 1.7, -1.7, 0, H + 1.3, H + 2.3, F, .25)
    else: box(-hw - 1.3, hw + 1.3, -1.2, 0, -1.3, 0, F, .2)


def f_win(v): _window(3.5, v, True)
def f_pan(v): _window(4.6, v, False)


def f_box(v):
    W = wood('#8a5a38', 'x', seed=70); C = (('#ff7aa8', '#ffd25c', '#ffffff'), ('#ff5a4a', '#ffb0a0', '#ffe07a'), ('#b08aff', '#7ad0ff', '#ffffff'))[v]; rnd = random.Random(v)
    box(-6, 6, -3.2, 0, 0, 2.6, W, .3)
    for i in range(16): ball((rnd.uniform(-5.4, 5.4), rnd.uniform(-3.2, -.4), 2.6 + rnd.uniform(0, 1.2)), rnd.uniform(.7, 1.1), plain(('#3f7a42', '#5a9a4c')[i % 2], .8), 2)
    for i in range(8): ball((-5.2 + i * 1.5, rnd.uniform(-3.2, -1), 3.8 + rnd.uniform(0, .9)), .8, plain(C[i % 3], .6), 2)
    for i in range(3): x = -4 + i * 3.6; tube([(x, -3.1, 2.4), (x + .3, -3.5, 1.2), (x, -3.5, -.2)], .4, plain('#4a8a46', .8), 5)


def f_ac(v):
    S = plain('#c8ccd6', .4, .3); K = plain('#22242e', .6); box(-4.4, 4.4, -4, 0, 0, 5.4, S, .4)
    for i in range(4): box(-3.6, 1, -4.2, -3.8, .9 + i * 1.1, 1.5 + i * 1.1, K, 0)
    ball((2.8, -4.1, 3.6), .5, glow('#5affa0', 1.2), 2); tube([(3.6, -2, 0), (3.8, -1, -2.4)], .3, K, 5); box(-3.6, -2.8, -3, 0, -1.2, 0, K, 0); box(2.8, 3.6, -3, 0, -1.2, 0, K, 0)


def f_shut(v):
    M = grey(.66); H = 9.6 * PX
    for q in (-1, 1):
        x = q * 6.6; box(x - 1.6, x + 1.6, -1, 0, -.4, H + .6, M, .2)
        for i in range(8): box(x - 1.1, x + 1.1, -1.5, -.8, .5 + i * 1.35, 1.3 + i * 1.35, grey(.8), .1)


def f_door(v):
    """Wood, steel, red; a lamp above, a step below."""
    F = grey(.66); c = ('#8a5434', '#44647a', '#a83a3e')[v]; L = wood(c, 'z', seed=71) if v == 0 else plain(c, .4); S = grey(.78); Au = plain('#ffd05a', .2, .8); K = plain('#14121c', .5); H = 11.6 * PX
    box(-6.4, 6.4, -3, 0, 0, 1.1, S, .3); box(-5.4, -4, -1.4, 0, 1, H + 1.4, F, .25); box(4, 5.4, -1.4, 0, 1, H + 1.4, F, .25); box(-6, 6, -1.8, 0, H, H + 1.7, F, .3)
    box(-4, 4, -.5, 0, 1, H, L, .1); box(-2.4, 2.4, -.7, -.4, H - 5.2, H - 1.4, glow('#ffd08a', .95), .2); box(-.25, .25, -.8, -.5, H - 5.2, H - 1.4, K, 0)
    if v == 1: box(-3, 3, -.9, -.4, 2, 3.4, plain('#8a98a8', .3, .6), .1); box(-3.2, 3.2, -.9, -.4, 5.6, 6.2, Au, .1)
    else: box(-3, -.4, -.8, -.4, 2, 6, L, .3); box(.4, 3, -.8, -.4, 2, 6, L, .3)
    ball((2.9, -1, 6.8), .65, Au, 2); tube([(0, 0, H + 3.6), (0, -2, H + 4.2), (0, -2.6, H + 3.2)], .35, K, 6); cyl((0, -2.6, H + 3.4), (0, -2.6, H + 2.4), .6, 1.7, K, 12); ball((0, -2.6, H + 2.2), 1.1, glow('#ffe2a0', 1.5), 2)


def f_gar(v):
    """Roller door, 40 or 28 pixels wide."""
    w = (20, 14)[v]; F = grey(.58); H = 13.4 * PX; S = plain('#7c8496', .4, .4); Y = plain('#f0c440', .5); K = plain('#17171f', .6); n = 8
    for q in (-1, 1): box(q * w - 1.2, q * w + 1.2, -1.8, 0, 0, H + 2, F, .3)
    box(-w - 2, w + 2, -2.6, 0, H, H + 2.6, F, .4); z0 = 2.4; d = (H - z0) / n
    for i in range(n): prism([(-w + 1, z0 + i * d), (w - 1, z0 + i * d), (w - 1, z0 + (i + 1) * d - .25), (-w + 1, z0 + (i + 1) * d - .25)], -.9, 0, S, .35)
    box(-w + 1, w - 1, -.2, 0, 0, H, K, 0); m = int(w / 2) + 1
    box(-w + 1, w - 1, -1.2, 0, .2, 2.4, K, .1)
    for i in range(m): x = -w + 1.4 + i * 4; x < w - 3 and prism([(x, .3), (x + 2, .3), (x + 2.8, 2.3), (x + .8, 2.3)], -1.4, -1, Y, 0)
    box(-3, 3, -1.4, -.8, 3, 4, K, .1); tube([(0, 0, H + 4.8), (0, -2, H + 5.2), (0, -2.8, H + 4.2)], .35, K, 6); cyl((0, -2.8, H + 4.4), (0, -2.8, H + 3.4), .6, 1.8, K, 12); ball((0, -2.8, H + 3.2), 1.1, glow('#ffe2a0', 1.5), 2)


def f_shop(v):
    """Twelve pixels of shop window: bread, bottles, screens, flowers, clothes, fruit."""
    F = grey(.56); H = 13 * PX; g = lambda c, p=.85: glow(c, p); rnd = random.Random(v); W = g('#c89058', .5)
    for i in range(4): box(-6, 6, -.1, 0, i * H / 4, (i + 1) * H / 4, g('#ffffff', (.34, .44, .54, .64)[i]), 0)
    if v == 0:
        for z in (2.4, 6.8): box(-5.4, 5.4, -1.4, -.1, z - .6, z, W, 0); [ball((-4.2 + i * 2.1, -1, z + .9), (1, .5, .85), g(('#f0a850', '#d8843a', '#ffcf7a')[(i + int(z)) % 3], .9), 2) for i in range(5)]
        for i in range(3): cyl((-3 + i * 3, -.8, 11), (-2 + i * 3, -.8, 14), .6, .6, g('#e0984a', .8), 8)
    elif v == 1:
        for z in (2.4, 7.6):
            box(-5.4, 5.4, -1.4, -.1, z - .6, z, W, 0)
            for i in range(6): x = -4.6 + i * 1.85; c = g(('#4ad88a', '#ff6a5a', '#ffd25c', '#5ab8ff', '#d87aff')[(i * 2 + int(z)) % 5], .95); cyl((x, -.9, z), (x, -.9, z + 2.4), .68, .68, c, 8); cyl((x, -.9, z + 2.4), (x, -.9, z + 3.8), .4, .25, c, 8)
    elif v == 2:
        K = plain('#14141e', .4)
        for x, z, w, h, c in ((-2.6, 2, 2.6, 4.4, '#4aa8ff'), (2.9, 2, 2.2, 3.6, '#ff5ac8'), (-2.2, 8, 3, 4.6, '#5affc0'), (3.2, 7.4, 2, 3.6, '#ffd25c')): box(x - w, x + w, -1.2, -.2, z, z + h, K, .2); box(x - w + .5, x + w - .5, -1.4, -1.1, z + .6, z + h - .5, g(c, 1.05), 0); box(x - w + 1, x + .4, -1.5, -1.3, z + h * .5, z + h - 1, g('#ffffff', 1.1), 0)
    elif v == 3:
        for x, c, e in ((-3.8, '#ff6a9a', '#ffffff'), (0, '#ffd24a', '#ff8a3a'), (3.8, '#a88aff', '#ff9ad0')):
            cyl((x, -1, 2), (x, -1, 5), 1.1, 1.5, plain('#8a98b0', .3, .6), 12)
            for i in range(9): ball((x + rnd.uniform(-1.7, 1.7), -1 + rnd.uniform(-.4, .4), 6 + rnd.uniform(0, 3.4)), .75, g(c if i % 3 else e, .95), 2); ball((x + rnd.uniform(-1.6, 1.6), -.7, 5.6 + rnd.uniform(0, 2)), .8, g('#3f8a4a', .6), 2)
    elif v == 4:
        for x, c in ((-2.8, '#ff5a6a'), (2.8, '#4ac8d8')): K = g('#f0d8c0', .7); ball((x, -1, 12.4), (.9, .7, 1.1), K, 2); frustum((x - 2.2, x + 2.2, -1.5, -.4), 3.4, (x - .9, x + .9, -1.4, -.5), 8, g(c, .9), .3); box(x - 1.5, x + 1.5, -1.5, -.4, 7.8, 11, g(c, 1), .5); cyl((x, -1, 2), (x, -1, 3.6), .3, .3, plain('#2a2a34'), 6); cyl((x - 1.7, -1, 13), (x + 1.7, -1, 13), .4, .4, g('#ffd25c', .9), 8)
    else:
        for z, n, c in ((2, 5, '#ff9a3a'), (2 + 5.4, 5, '#ff4a4a')):
            box(-5.4, 5.4, -1.6, -.1, z - .4, z + .5, W, 0)
            for r in range(3):
                for i in range(n - r): ball((-4 + r + i * 2, -1.1, z + 1.3 + r * 1.35), 1., g(c if (i + r) % 4 else '#9ae04a', .9), 2)
    box(-7, 7, -2, 0, 0, 1.6, F, .3); box(-7, 7, -1.6, 0, H, H + 1.8, F, .3)
    for x in (-6, 6): box(x - .6, x + .6, -1.7, 0, 1, H + .4, F, .2)
    tube([(-4.8, -1.75, 4), (-1.2, -1.75, 12)], .22, g('#ffffff', .8), 4)


def f_sdoor(v):
    F = grey(.5); H = 13 * PX; G = lambda p: glow('#ffffff', p); K = plain('#16141e', .5)
    for i in range(4): box(-5.4, 5.4, -.2, 0, i * H / 4, (i + 1) * H / 4, G((.46, .56, .66, .76)[i]), 0)
    for q in (-1, 1):
        x = q * 2.8
        for a, b, c, d in ((x - 2.7, x - 1.9, 1, H), (x + 1.9, x + 2.7, 1, H), (x - 2.7, x + 2.7, 1, 2.6), (x - 2.7, x + 2.7, H - 1, H)): box(a, b, -1, 0, c, d, K, .1)
        tube([(q * .9, -1.5, 5), (q * .9, -1.5, 9)], .35, plain('#ffd05a', .2, .8), 6); tube([(x - 1.4, -.5, 4), (x + 1, -.5, 10)], .25, G(1), 4)
    box(-7, 7, -2.6, 0, 0, 1, grey(.8), .3); box(-7, -5.4, -1.8, 0, 0, H + 1.8, F, .25); box(5.4, 7, -1.8, 0, 0, H + 1.8, F, .25); box(-7, 7, -1.8, 0, H, H + 1.8, F, .3); paw(0, -1.2, 11, .62, glow('#ff5ab8', 1.3))


def f_awn(v):
    """Eight pixels of awning, endless sideways."""
    M = grey(.86, .85); n = 48; z1, z0, y0 = 20.4, 16.6, -4.2; bm = bmesh.new(); rows = []
    for i in range(n + 1):
        x = -12 + i * .5; b = abs(sin((x / 4) * pi)) ; rows.append([bm.verts.new(p) for p in ((x, 0, z1 + b * .25), (x, y0 * .5, (z1 + z0) / 2 + b * .3), (x, y0, z0 + b * .2), (x, y0 - .15, z0 - 1.4 - b * .9))])
    for a, b in zip(rows, rows[1:]):
        for k in range(3): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    o = obj('awn', bm, M, smooth=False); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .35


def f_cor(v):
    """Twelve pixels of cornice, endless sideways."""
    M = grey(.8, .7); box(-20, 20, -3, 0, 3.6, 5, M, .35); box(-20, 20, -2.1, 0, 2.4, 3.7, M, .3); box(-20, 20, -.9, 0, -.9, 0, M, .25)
    for i in range(-5, 6): box(i * 4 - 1.1, i * 4 + 1.1, -1.8, 0, .7, 2.5, M, .25)


def f_esc(v):
    I = plain('#4a5268', .5, .3); D = plain('#343a4c', .6); R = plain('#8a4a34', .8); h = 16 * PX
    for i in range(14): box(-13.6 + i * 2, -12.6 + i * 2, -7, 0, -.8, 0, I, .1)
    for y in (-7, -.6): box(-14, 14, y, y + .6, -1, .1, D, .1)
    for x in (-13.8, -4.6, 4.6, 13.8): cyl((x, -6.8, 0), (x, -6.8, 7.2), .62, .62, I, 6)
    for z in (3.6, 7.2): cyl((-13.8, -6.8, z), (13.8, -6.8, z), .62, .62, I, 6); [cyl((q * 13.8, -6.8, z), (q * 13.8, 0, z), .4, .4, I, 6) for q in (-1, 1)]
    for q in (-1, 1): cyl((q * 12, 0, -6), (q * 12, -6, -.8), .45, .45, D, 6)
    for y in (-3.8, -1.2): cyl((-9, y, 0), (7, y, h), .45, .45, D, 6)
    for i in range(1, 9): t = i / 9; box(-9 + 16 * t - .9, -9 + 16 * t + .9, -3.8, -1.2, h * t - .2, h * t + .3, I, 0)
    cyl((10.6, -5, 0), (10.6, -5, 2.6), 1, 1.4, plain('#c0643c', .7), 10)
    for a in range(6): ball((10.6 + cos(a) * 1.2, -5 + sin(a), 3.6 + a % 3 * .6), 1, plain('#4a8a46', .8), 2)


def f_pipe(v):
    """Twelve pixels of drainpipe, endless upwards."""
    S = grey(.55, .5); cyl((0, -1.2, -40), (0, -1.2, 60), 1.05, 1.05, S, 14)
    for i in range(-2, 4): z = 5 + i * 12 * PX; box(-2, 2, -1.8, 0, z, z + 1, grey(.4), .2); cyl((0, -1.2, z + 1), (0, -1.2, z + 2), 1.35, 1.35, S, 14)
