"""Gnasher, the Sewer King: a vast gator, wet scales and bone plates, a chain of bottle caps, a manhole cover chained to
his skull. Joints as in gfx/boss_gatorking; the poses come from the game (poses.cjs)."""
import math, random
import kit, fig
from fig import V
from mathutils import Matrix
BASE = dict(bob=0, rear=0, hp=0, jaw=.08, ts=0, tc=0, l1=0, l2=0, l3=0, l4=0, roll=0, rage=0)
HIDE, DARK, CREAM, GUM, TOOTH = '#2e7444', '#123a28', '#e6cf8c', '#d8566a', '#fff6dc'
P = fig.at; TAU = math.tau


def norm(q, v):
    q = {k: x for k, x in q.items() if k not in ('seed', 'spit', 'flood', 'dust', 'rush', 'whip', 'brk', 'blaze')}; q['roll'] = int(q['roll'] > .5); q['ts'] = round(q['ts'] % TAU, 3); return q


def turn(x, y, cx, cy, a): c, s = math.cos(a), math.sin(a); return cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c


def build(pose):
    p = {**BASE, **pose}; rage, bob, ra = p['rage'], p['bob'], -p['rear'] * .55; up = -1 if p['roll'] else 1; wet = fig.cloth(None, rough=.42, wrinkle=.16, scale=.5, gloss=.45); bone = kit.plain(TOOTH, .3)
    # The painter's own transforms: the whole body, the head on it, the two jaws on that. +4: where he stands.
    def T(x, y):
        if p['roll']: y = -46 - y
        a, b = turn(x, y, -24, -14, ra); return a + 4, b + (0 if y > -10 else bob)
    def back(v):       # from the picture to his own coordinates, so the scales stick to him
        x, y = turn(v.x - 4, fig.show(v) - bob, -24, -14, -ra); return (x, -46 - y if p['roll'] else y)
    Hd = lambda x, y: T(*turn(x, y, 26, -26, -p['hp'])); U = lambda x, y: Hd(*turn(x, y, 30, -25, -p['jaw'] * .34)); L = lambda x, y: Hd(*turn(x, y, 30, -22, p['jaw'] * .42))
    q = lambda F, x, y, d=0: P(*F(x, y), d)
    def scales(v):
        x, y = back(v); return .38 if (x + y * .9) % 6 < 1.05 or (x - y * .9) % 6 < 1.05 else 0
    # --- body, neck and tail in one skin
    B = fig.Skin(); B.limb(q(T, -34, -24), q(T, 24, -25), 16, 14.5, HIDE).limb(q(T, -30, -14.6, -5.5), q(T, 22, -15.4, -5.5), 9.6, 9, CREAM); B.blob(q(T, -23, -21, -9), (13, 10, 12.5), HIDE).blob(q(T, 20, -21, -9), (11, 9, 11.5), HIDE).limb(q(Hd, 14, -26), q(Hd, 28, -27), 14.6, 12, HIDE)
    x, y, th = -38, -22, math.pi; tail = []
    for i in range(13):
        a = i / 13; r0 = 12 - a * 10; nx, ny = x + math.cos(th) * 5, y + math.sin(th) * 5; tail.append((x, y, th, r0)); B.limb(q(T, x, y, 2), q(T, nx, ny, 2), r0, r0 - .7, HIDE if i % 2 else '#266238'); x, y = nx, ny; th += .03 + math.sin(p['ts'] + a * 3.2) * .13 * (.3 + a) + p['tc'] * .34
    B.paint(scales, 0, DARK); skin = fig.skin(B.build(.75, mat=wet, relax=5))
    # --- bone plates: a double comb along the spine, studs down the flanks
    K = fig.Skin(); col = '#1e5232'
    for k in range(10):
        x = -35 + k * 6.6; h = 9.5 if k % 3 == 1 else 7.4
        for d in (-4.5, 3): K.limb(q(T, x, -37.5, d), q(T, x - 1.6, -37.5 - h, d * 1.25), 3.1, .5, col if k % 2 else '#3f8a4c')
    for i, (x, y, th, r0) in enumerate(tail[:-1]):
        if i % 2 == 0: n = (-math.sin(th), math.cos(th)); K.limb(q(T, x + n[0] * (r0 - 2), y + n[1] * (r0 - 2), 1), q(T, x + n[0] * (r0 + 4.5 - i * .2), y + n[1] * (r0 + 4.5 - i * .2), 1), 3 - i * .12, .4, '#3f8a4c')
    for j, y in enumerate((-33.5, -27.5, -21.5)):
        for k in range(9):
            x = -33 + k * 6.4 + (j % 2) * 3.2; s = T(x, y); d = skin(*s, 0); K.blob(P(*s, d), (2.3 - j * .3, 1.5, 1.7 - j * .2), '#58a45a' if j == 0 else '#428c4e')
    K.build(.45, mat=wet, relax=2)
    # --- legs: short, thick, clawed; the far pair darker
    for x, lift, d, col, front in ((-16, p['l4'], 10, '#1f5434', 0), (27, p['l2'], 10, '#1f5434', 1), (-24, p['l3'], -13, HIDE, 0), (19, p['l1'], -13, HIDE, 1)):
        F = T if front or p['roll'] else (lambda x, y: (x + 4, y + (0 if y > -10 else bob))); k, f, ft = F(x, -16), F(x + 3, -5.4 - lift), F(x + 8, -3.6 - lift); G = fig.Skin().limb(P(*k, d), P(*f, d), 8, 5.6, col).limb(P(f[0] - 1, f[1] + 1.2, d), P(*ft, d - 1), 4.3, 3.4, col)
        for s in (-1, 0, 1): t = P(ft[0] + 4.6 - abs(s) * .8, ft[1] + .9 * up, d - 1 + s * 3.6); G.limb(P(*ft, d - 1 + s * 2), t, 2.2, 1.7, col); kit.cyl(t, t + V((3.4, s * .8 - .4, -.9 * up)), 1.25, .12, bone, 8)
        G.paint(scales, 0, DARK); G.build(.5, mat=wet, relax=3)
    weeds(T, tail, p, up); jaws(U, L, Hd, q, p, rage, wet, bone, scales); caps(Hd, skin); cover(U, q, p, rage, ra, up)


def weeds(T, tail, p, up):
    rnd = random.Random(4); W = fig.Skin()
    for k in range(11):
        if k < 6: x, y, d = -32 + k * 7.2, -35 + (k % 2) * 3, -11 - (k % 3)
        else: x, y, d = tail[(k - 5) * 2][0], tail[(k - 5) * 2][1] - 2, -6
        a = P(*T(x, y), d); n = 4 + k % 3; pts = [a + V((math.sin(j * .9 + k + p['ts']) * 1.1 * (j > 0), -j * .35, -j * 2.5 * up)) for j in range(n)]; pts = [v for v in pts if fig.show(v) < 2]; n = len(pts)      # nothing hangs through the street
        if n < 2: continue
        for e in range(2): W.chain([v + V((e * 1.5 - .7, -e * .4, e * .8)) for v in pts], [1.15 - .8 * j / (n - 1) for j in range(n)], '#86c248' if e else '#4e9432')
    W.build(.35, mat=fig.cloth(None, rough=.35, wrinkle=.2, scale=.8, gloss=.5), relax=2)


def jaws(U, L, Hd, q, p, rage, wet, bone, scales):
    gum = kit.plain(GUM, .3); H = fig.Skin(); H.blob(q(U, 24, -30), (12.5, 13.5, 11.5), HIDE)
    for d in (-4.6, 4.6): H.limb(q(U, 27, -28.4, d), q(U, 63, -25.4, d * .8), 10, 5.6, HIDE); H.blob(q(U, 39, -36.5, d * 1.75), (7.2, 5.4, 5.8), '#3f8a4c'); H.blob(q(U, 62.5, -29.6, d * .62), (3.3, 2.9, 2.7), '#58a45a')
    for k in range(6): H.blob(q(U, 45 + k * 3, -34.6 + k * .75, (-3.4, 2.2)[k % 2]), (1.9, 1.7, 1.5), '#58a45a')      # knobs down the snout
    for k in range(5): H.blob(q(U, 34 + k * 6, -21.2 + k * .3, -12.6 + k * 1.2), (3.2, 1.8, 1.9), '#7a9c56')              # the bulges his teeth sit in
    H.limb(q(U, 33.5, -42.5 + (1 if rage else 0), -11), q(U, 46.5, -39 + (3 if rage else 0), -13), 2.3, 1.7, DARK)          # the brow
    H.paint(scales, 0, DARK); H.build(.6, mat=wet, relax=4)
    for d in (-3, 1.4): kit.ball(q(U, 65.4, -30.6, d), (1.4, 1.1, 1), kit.plain('#0c140e', .4), 2)
    J = fig.Skin()
    for d in (-4.2, 4.2): J.limb(q(L, 26, -18.6, d), q(L, 59.5, -16.8, d * .8), 7, 4, CREAM)
    J.blob(q(L, 26, -18, -3), (9, 9, 8), CREAM); J.build(.55, mat=wet, relax=4)
    if p['jaw'] > .18:
        kit.ball(q(Hd, 32, -22, 0), (7, 10, 4 + p['jaw'] * 5), kit.plain('#3c0814', .6), 3); Rf = fig.Skin().limb(q(U, 34, -19.6, -1), q(U, 59, -21, -1), 6.4, 4.4, GUM); Rf.build(.5, mat=gum, relax=3)
        Fl = fig.Skin().limb(q(L, 34, -21.8, -1), q(L, 56, -19.6, -1), 5.6, 3.4, '#b03a50'); Fl.build(.5, mat=gum, relax=3); fig.Skin().chain([q(L, 33, -24, -2), q(L, 43, -25.6 - p['jaw'] * 1.6, -3), q(L, 52, -23.4, -3)], (3.6, 3.6, 2.4), '#f48a98').build(.45, mat=gum, relax=3)
    for k in range(9):      # the upper row hangs over the lower jaw, the lower one stands between
        t = k / 8; big = k % 3 == 1; w = -12.4 + t * 4
        for d in (w, -w * .8) if p['jaw'] > .18 else (w,): a, b = q(U, 32.5 + t * 30, -20.2 - t * 1.1, d), q(U, 32.8 + t * 30, -20.2 - t * 1.1 + (7.4 if big else 5.2), d * 1.02); kit.cyl(a, b, 1.75 if big else 1.45, .16, bone, 10)
    for k in range(7):
        t = k / 6; w = -10.6 + t * 3.6
        for d in (w, -w * .8) if p['jaw'] > .18 else (w,): a, b = q(L, 36 + t * 21, -19.8 + t * .8, d), q(L, 36.2 + t * 21, -25.2 + t * .9, d * 1.02); kit.cyl(a, b, 1.35, .14, bone, 10)
    Y, y = ('b0ff6a', '58d030') if rage else ('ffe04a', 'd09a1c'); fig.mark(q(U, 41, -37, -14), dict(rows=['...oooooo..', '.ooWYYkYYo.', 'oWWYYYkYYYo', 'oWYYYYkYYyo', '.oyYYYkYyyo', '..oooooooo.'], pal=dict(o='08120c', k='08120c', W='ffffff', Y=Y, y=y)))


def caps(Hd, skin):
    cols = ('#ffcc3a', '#e8323c', '#dfe8f4', '#3a9ae8')
    for k in range(8):
        x, y = Hd(7 + math.sin(k / 7 * math.pi) * 4, -38.5 + k * 3.9); d = skin(x, y, .2); c = P(x, y, d); n = V((.28, -.9, .5 - k * .13)).normalized(); m = fig.metal(cols[k % 4]); kit.cyl(c - n * .5, c + n * 1.4, 3.7, 3.1, m, 14, .25, False); kit.cyl(c + n * 1.3, c + n * 1.8, 2.3, 2.2, kit.plain(('#b8261c', '#fff2dc', '#c8303c', '#fff2dc')[k % 4], .3), 18)
        if k < 7: x2, y2 = Hd(7 + math.sin((k + .5) / 7 * math.pi) * 4, -38.5 + k * 3.9 + 1.9); kit.ball(P(x2, y2, skin(x2, y2, .5)), (1, .8, 1.2), fig.metal('#8a94a8'), 2)


def cover(U, q, p, rage, ra, up):
    """The manhole cover: cast iron, a raised grid, brass bolts, rust; a bite out of it in phase two."""
    n0 = set(__import__('bpy').data.objects); iron = kit.painted('#7a86a0', .35, .6, .3, metal=.35, wear=.9); brass = fig.metal('#ffcc3a'); R = 14.5; o = kit.cyl((0, 0, 0), (0, 0, 3), R, R, iron, 56, .6); rim = kit.cyl((0, 0, 2.6), (0, 0, 4), R, R - .4, iron, 56, .4); parts = [o, rim]; kit.cut(rim, kit.cyl((0, 0, 2), (0, 0, 6), R - 2.2, R - 2.2, iron, 48))
    for i in range(-3, 4):
        for j in range(-3, 4):
            if i * i + j * j < 11: parts.append(kit.box(i * 3.4 - 1.2, i * 3.4 + 1.2, j * 3.4 - 1.2, j * 3.4 + 1.2, 2.8, 3.8, iron, .25))
    for a in (.5, 2.4, 3.9, 5.6): c = V((math.cos(a) * (R - 1.1), math.sin(a) * (R - 1.1), 3.8)); parts.append(kit.cyl(c, c + V((0, 0, 1.2)), 1.5, 1.3, brass, 6, .2))
    if rage:
        for part in parts:
            for a, r in ((-.55, 5.4), (-.2, 4)): kit.cut(part, kit.ball((math.cos(a) * (R + 1), math.sin(a) * (R + 1), 2), r, iron, 3))
    a = ra - p['hp'] - p['jaw'] * .34; M = Matrix.Translation(q(U, 22.5, -44, 0)) @ Matrix.Rotation(a * up - .06, 4, 'Y') @ (Matrix.Rotation(math.pi, 4, 'X') if up < 0 else Matrix.Identity(4)) @ Matrix.Rotation(.5 * up, 4, 'X')
    for ob in list(__import__('bpy').data.objects):
        if ob not in n0: ob.matrix_world = M @ ob.matrix_world
    st = fig.metal('#c4ccdc')
    for x0, y0, x1, y1 in ((11, -42, 13, -27), (34, -42, 35, -27)):       # the chains that hold it on
        for k in range(6): t = k / 5; kit.ball(q(U, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, -10 - math.sin(t * 2) * 4), (1.2, .9, 1.7) if k % 2 else (.8, 1.2, 1.5), st, 2)
