"""Chairman Fatcat: ginger tom, pinstripe suit, top hat, cigar, cane and golden gun. Joints and poses as in gfx/boss_fatcat."""
import math
import kit, fig
from fig import V, up, bend, lin
from mathutils import Matrix
BASE = dict(bob=0, lean=0, hx=0, hy=0, jaw=0, lx=-15, ly=0, rx=15, ry=0, nx=-42, ny=-36, ca=-.06, cg=34, spin=-1, fx=40, fy=-58, ga=-1.1, gun=1, tx=-12, ty=-38, ta=-.42, two=1, rc=0, mg=0, fl=0, toss=0, kind=0, tw=0, puff=0, jk=1, rush=0, seed=0, rage=0)
FUR, CREAM, SUIT, SHIRT, RED, GOLD, PINK = '#f59a3c', '#fff4e2', '#2a2a4c', '#eceaf2', '#d8222c', '#ffd04a', '#f08c96'
P = lambda x, y, d=0: V((x, d, -y))


def norm(q, v):
    """What the picture depends on: without the effects the game paints on top, and without what the other phase holds."""
    return {k: x for k, x in q.items() if k not in ('seed', 'fl', 'toss', 'kind', 'rush', 'puff', 'mg') and k not in (('tx', 'ty', 'ta', 'two') if not v else ('nx', 'ny', 'ca', 'cg', 'spin', 'ga', 'gun'))}


def build(pose):
    p = {**BASE, **pose}; LINEN = '#aab0c6'; bob, lean = p['bob'], p['lean']; cx, cy = lean * .4, -44 + bob; RX, RY, RZ = 34, 27, 31
    rage = p['rage']; pin = fig.cloth('#7878a8', 4.6); lin_ = fig.cloth(None, rough=.75, wrinkle=.55, scale=.22); gold = fig.metal(GOLD); dark = kit.painted('#20222f', 0, .3, .3, coat=.5, wear=.3)
    # --- legs, spats, shoes
    Tr = fig.Skin(); Tr.limb(P(-13 + cx, -22 + bob * .5, 0), P(p['lx'], -12 - p['ly'], -3), 11, 8, SUIT); Tr.limb(P(13 + cx, -22 + bob * .5, 2), P(p['rx'], -12 - p['ry'], 1), 11, 8, SUIT)
    for x, y, d in ((p['lx'], p['ly'], -3), (p['rx'], p['ry'], 1)):
        Sh = fig.Skin().limb(P(x - 2, -4.6 - y, d), P(x + 9, -3.9 - y, d - 5), 4.9, 4.4, '#15151f'); Sh.paint(P(x - 1, -11.5 - y, d - 2), (9.5, 14, 7), SHIRT, .12); Sh.limb(P(x - 2, -8 - y, d), P(x - 1, -12.5 - y, d), 6.2, 7, SHIRT); Sh.build(.6, mat=fig.cloth(None, rough=.3, wrinkle=.05, gloss=.6), relax=3)
        for k in (0, 1): kit.ball(P(x + 3.6 - k * .6, -7.2 - y - k * 3, d - 5.6), .75, gold, 2)
    # --- the body: one huge ball in pinstripe, shirt front between the lapels
    TOP = LINEN if rage else SUIT; B = fig.Skin(); B.blob(P(cx, cy), (RX, RY, RZ), TOP); B.blob(P(-24 + lean, -63 + bob, 1), (13, 12, 11), TOP); B.blob(P(25 + lean, -63 + bob, 3), (12, 12, 11), TOP); B.limb(P(cx, -66 + bob), P(6 + lean, -76 + bob), 20, 15, TOP)
    if rage: B.paint(lambda v: 1 if -v.z > cy + 15 else 0, 0, '#34345a')
    vx, top = cx + 5, cy - RZ
    Tr.build(.9, mat=pin, relax=4); ball = fig.front(B.build(.8, mat=lin_ if rage else pin, relax=8))
    if rage: shirt(cx, cy, vx, top, ball, gold)
    else: suit(cx, cy, vx, top, ball, gold)
    # --- money bags
    for x, d in ((34 + cx, 5), (-34 + cx, -9)):
        y = bob * .4; G = fig.Skin(); G.blob(P(x, -11 + y, d), (11, 10, 11), '#d8ac62'); G.limb(P(x, -18 + y, d), P(x, -25 + y, d), 6, 2.9, '#d8ac62')
        for k in range(7): a = k / 7 * math.tau; G.limb(P(x, -25 + y, d), P(x + math.cos(a) * 5, -31 + y, d + math.sin(a) * 4), 2, 1.1, '#c99c58')
        G.build(.6, mat=fig.cloth(None, rough=.9, wrinkle=.7, scale=.3), relax=4); kit.cyl(P(x, -24.2 + y, d), P(x, -26 + y, d), 3.6, 3.6, kit.plain('#7a3c1c', .7), 24, .5); kit.label('$', x, d - 11.6, -(-11.5 + y), 17, kit.plain('#0f7a2c', .6), bold=.03)
    # --- tail with rings
    T = fig.Skin(); x, y, th = -22 + cx, -20 + bob, math.pi * 1.04; pts = [P(x, y, 12)]; rs = [6.4]
    for i in range(13): a = i / 13; x += math.cos(th) * 5; y += math.sin(th) * 5; th += .16 + math.sin(p['tw'] + a * 4) * .18 * (.3 + a); pts.append(P(x, y, 12)); rs.append(6.4 - a * 2.4)
    for i in range(13): T.limb(pts[i], pts[i + 1], rs[i], rs[i + 1], CREAM if i > 10 else '#a84812' if i % 3 == 1 else FUR, 4.5)
    T.build(.6, 9000, .42, seed=5)
    # --- arms, cuffs, paws
    nS, fS = (-29 + lean, -62 + bob), (29 + lean, -62 + bob); two = rage and p['two'] > .5; td = math.cos(p['ta']), math.sin(p['ta']); nH = bend(*nS, *((p['tx'], p['ty']) if rage else (p['nx'], p['ny'])), 18, 18, 1); fT = (nH[2] + td[0] * 22 - td[1] * 4, nH[3] + td[1] * 22 + td[0] * 4) if two else (p['fx'], p['fy']); fH = bend(*fS, *fT, 18, 18, -1 if fT[1] < fS[1] - 12 else 1)
    for S0, J, d0, d1 in ((nS, nH, -4, -28 if rage else -20), (fS, fH, 2, -30 if two else -14)):
        A = fig.Skin(); a, b, c = P(*S0, d0), P(J[0], J[1], (d0 + d1) / 2), P(J[2], J[3], d1); u = (c - b).normalized()
        if rage:      # sleeves rolled up over ginger forearms
            e = (b - a).normalized(); A.limb(a, b, 10.8, 9.4, LINEN).blob(b, 9.6, LINEN); A.limb(b + u * 2.4 - e, b + u * 3.2, 9.8, 9.4, '#c4c9da'); A.build(.7, mat=lin_, relax=4); fig.Skin().limb(b, c, 8, 6.6, FUR, 1.8).build(.5, 3000, .36, seed=9)
        else:
            A.limb(a, b, 10.5, 9, SUIT).limb(b, c - u * 7, 8.6, 7.4, SUIT); A.build(.7, mat=pin, relax=4); kit.cyl(c - u * 7.5, c - u * 4, 7, 7, kit.plain(SHIRT, .5), 32, .7); kit.ball(c - u * 5.5 + V((0, -7, 0)), (1.3, .7, 1.3), gold, 2)
        W = fig.Skin(); W.blob(c, (6.4, 6.2, 6), FUR, 1.8, u); side = V((0, -1, 0)).cross(u)
        for k in (-1, 0, 1): W.blob(c + u * 3.6 + side * k * 3.1 + V((0, -2.6, 0)), 2.7, CREAM, .9, u)
        W.build(.4, 2600, .34, seed=7)
    # --- head
    X, Y = 6 + lean * 1.1 + p['hx'], -90 + bob + p['hy']; D = -10; H = fig.Skin(); st = '#b04a14'
    H.blob(P(X, Y, D), (20, 17, 16.5), FUR, 2.6, (0, .3, -1)); H.blob(P(X + 2, Y + 8, D - 3), (17, 13, 9), FUR, 3, (0, 0, -1))
    H.blob(P(X - 16, Y + 5, D - 2), (7.5, 8, 6.5), FUR, 6, (-1, .2, -.55)); H.blob(P(X + 18, Y + 5, D - 2), (7, 8, 6.5), FUR, 6, (1, .2, -.55))
    fy = D - 16.2
    H.blob(P(X - 2, Y + 7.6, fy), (6.6, 5, 5.2), CREAM, 1.6, (-1, 0, -.5)); H.blob(P(X + 7.6, Y + 7.6, fy), (6.6, 5, 5.2), CREAM, 1.6, (1, 0, -.5)); H.blob(P(X + 3, Y + 13.5, fy + 3.4), (6, 4, 3.6), CREAM, 2.4); H.blob(P(X + 3, Y + 1.5, fy + 1), (4, 4.5, 4), FUR, .8, (0, 0, 1))
    if rage:      # furious brows, pulled down to the nose
        for s_ in (-1, 1): x = X + 2.8 + s_ * 3; H.limb(P(x, Y - 3.6, fy - .6), P(x + s_ * 13, Y - 10.2, fy + 4), 2.9, 2.5, '#a84812', 1)
    else:
        H.blob(P(X - 6, Y - 6.6, fy + 3.2), (7, 4, 2.6), FUR, 1, (-1, 0, .1)); H.blob(P(X + 11.5, Y - 6.6, fy + 3.2), (7, 4, 2.6), FUR, 1, (1, 0, .1))      # heavy brows
    for e0, e1 in (((X - 12, Y - 9), (X - 16.5, Y - 25)), ((X + 15, Y - 9), (X + 21, Y - 25))): a, b = P(*e0, D + 1), P(*e1, D + 2); H.limb(a, a.lerp(b, .5), 7, 4.4, FUR, 1.6).limb(a.lerp(b, .5), b, 4.4, .8, FUR, 1.2); m = a.lerp(b, .34) + V((0, -5.6, 0)); H.paint(m, (3.4, 3.8, 6.2), PINK, .3, .7)
    for k in (-5, 0, 5): H.paint(P(X + 1.5 + k, Y - 13, D - 12), (1.15, 14, 6.5 - abs(k) * .3), st, .3)
    for s, x0 in ((-1, X - 17), (1, X + 20)):
        for dy in (0, 5.5): H.paint(lambda v, s=s, x0=x0, dy=dy: (1 - fig.smooth(1., 1.7, abs(-v.z - (Y + 1 + dy + (v.x - x0) * s * -.12)))) * (1 if (v.x - x0) * s > -7 else 0), 0, st)
    for x in (X - 5.2, X + 11.2): H.paint(P(x, Y + 1.2, fy), (6.4, 9, 2.6), '#f6b670', .5, .5)
    jaw = p['jaw']
    if jaw >= 1: H.blob(P(X + 3, Y + 13 + jaw * 1.5, fy + 4.6), (8, 4.4, 3.8), CREAM, 2)
    H.build(.55, 26000, .36, seed=11)
    if jaw >= 1:
        o = P(X + 3, Y + 11.6 + jaw * .7, fy - 1.2); kit.ball(o, (6.4, 3.4, 1.6 + jaw * .75), kit.plain('#3a0a16', .6), 3); kit.ball(o + V((0, -2.6, -.4 - jaw * .5)), (3.8, 1.8, 1 + jaw * .22), kit.plain('#e0566a', .4), 3)
        for x, m in ((X - 1.6, kit.plain('#fffaf0', .3)), (X + 7.4, gold)): q = P(x, Y + 10.6, fy - 4); kit.cyl(q, q + V((0, 0, -2.6 - jaw * .25)), 1.25, .25, m, 10)
    N = fig.Skin(); N.limb(P(X + 1.2, Y + 2.9, fy - 4.4), P(X + 5, Y + 2.9, fy - 4.4), 1.5, 1.5, PINK).limb(P(X + 3.1, Y + 3, fy - 4.6), P(X + 3.1, Y + 5, fy - 4.4), 1.4, .7, PINK); N.build(.3, mat=kit.plain(PINK, .25), relax=3)
    # --- cigar
    c0, c1 = P(X + 9, Y + 11 + p['jaw'] * .5, fy - 3), P(X + 24, Y + 9 + p['jaw'] * .5, fy - 9); u = (c1 - c0).normalized(); kit.cyl(c0, c1, 2, 2.2, kit.wood('#8a5226', 'x'), 20, .3); kit.cyl(c0 + u * 4, c0 + u * 6.6, 2.35, 2.4, gold, 20); kit.cyl(c1, c1 + u * 1.6, 2.1, 1.7, kit.plain('#b8b0b8', .9), 20); kit.ball(c1 + u * 1.5, 1.7, kit.glow('#ff5a1a' if rage else '#ff7a2a', 5 if rage else 3), 2)
    # --- top hat
    tl = Matrix.Rotation(-.05, 3, 'Y'); o = P(X + 1, Y - 13.5, D + 1); ax = tl @ V((-.02, -.1, 1)); ax.normalize(); kit.cyl(o, o + ax * 1.7, 20.5, 20.2, dark, 48, .8); kit.cyl(o + ax * 1.4, o + ax * 21, 12.6, 14.2, dark, 48, 1.1); kit.cyl(o + ax * 1.7, o + ax * 6.4, 13, 13.4, kit.painted(RED, 0, .2, .35, wear=.1), 48, .3)
    # --- cane
    if rage: tommy(nH, td, p['rc'], gold, dark)
    elif p['spin'] >= 0:
        a, h = p['spin'], P(nH[2], nH[3] - 5, -20); e = V((math.cos(a) * 30, -math.sin(a) * 30, 0)); e.z = -math.sin(a) * 4; kit.cyl(h - e, h + e, 1.8, 1.8, dark, 18); kit.ball(h + e, 4, gold); kit.ball(h - e, 2.3, gold)
    else: cane(nH, p, gold, dark)
    if p['gun'] and not rage: golden(fH, p, gold)
    for s in (-1, 1):
        for k, dy in enumerate((-1.5, 1.5, 4.5)): a = P(X + 2.8 + s * 8, Y + 7.5 + k * .6, fy - 4); kit.cyl(a, a + V((s * 15, 4, -dy * 1.1)), .42, .2, kit.glow('#fff4e0', .35), 6)
    eyes(X, Y, fy - 1, p)


def cane(nH, p, gold, dark):
    hx, hy, u = nH[2], nH[3], (math.sin(p['ca']), -math.cos(p['ca'])); bt, tp = P(hx - u[0] * p['cg'], hy - u[1] * p['cg'], -25), P(hx + u[0] * (50 - p['cg']), hy + u[1] * (50 - p['cg']), -25); kit.cyl(bt, tp, 1.7, 1.8, dark, 18); kit.ball(tp, 4, gold); kit.cyl(tp - (tp - bt).normalized() * 6, tp - (tp - bt).normalized() * 3, 2.5, 2.6, gold, 18, .4); kit.cyl(bt, bt.lerp(tp, .07), 2, 2, gold, 18, .4)


def golden(fH, p, gold):
    a = p['ga']; M = Matrix.Translation(P(fH[2] - math.cos(a) * p['rc'], fH[3] - 3 - math.sin(a) * p['rc'], -20)) @ Matrix.Rotation(a, 4, 'Y'); n0 = set(bpy_objs())
    kit.box(-3, 17, -1.9, 1.9, .6, 4.6, gold, .6); kit.cyl((17, 0, 2.8), (19, 0, 2.8), 1.7, 1.7, gold, 20, .3); kit.cyl((18.4, 0, 2.8), (19.2, 0, 2.8), 1, 1, kit.plain('#08080c'), 16); kit.cyl((1.5, 0, 1.2), (7.5, 0, 1.2), 3.2, 3.2, gold, 12, .4); kit.prism(((-3, 1), (1.6, 1), (.2, -8), (-5, -8)), -1.5, 1.5, kit.wood('#8a3c1c', 'z'), .5); kit.box(16, 17, -.4, .4, 4.6, 6, gold, .1)
    for o in bpy_objs():
        if o not in n0: o.matrix_world = M @ o.matrix_world


def tommy(nH, d, rc, gold, dark):
    """The tommy gun, built along its barrel and turned into the paws."""
    M = Matrix.Translation(P(nH[2] - d[0] * rc, nH[3] - d[1] * rc, -31)) @ Matrix.Rotation(math.atan2(d[1], d[0]), 4, 'Y'); n0 = set(bpy_objs()); wd = kit.wood('#a85a26', 'x'); st = kit.painted('#6a7494', 0, .25, .25, coat=.6, wear=.6)
    kit.prism(((-24, 2), (-23, -8), (-7, -3), (-6, 2.6)), -2.2, 2.2, wd, .9); kit.box(-8, 22, -2.6, 2.6, -2.6, 3.4, st, .8); kit.box(-4, 14, -1.2, 1.2, 3.2, 4.2, dark, .3); kit.cyl((3, 0, 3.6), (3, 0, 6), 1.1, 1.3, gold, 14, .2)
    kit.cyl((21, 0, .6), (40, 0, .6), 1.9, 1.7, st, 18); kit.cyl((39, 0, .6), (45, 0, .6), 2.7, 2.7, st, 18, .3); kit.box(43, 44, -.4, .4, 2.6, 5, gold, .1)
    for x in range(23, 38, 3): kit.cyl((x, 0, .6), (x + 1.2, 0, .6), 2.9, 2.9, dark, 18, .2)
    kit.cyl((11, -3.6, -7), (11, 3.6, -7), 7.6, 7.6, dark, 40, .6); kit.cyl((11, -4.2, -7), (11, -3.4, -7), 5.4, 5.8, gold, 32, .2); kit.cyl((11, -4.5, -7), (11, -4, -7), 3.6, 3.8, dark, 28, .2); kit.ball((11, -4.4, -7), (1.2, .7, 1.2), gold, 2)
    kit.prism(((-1, -2), (3.4, -2), (2, -10), (-2.6, -10)), -1.7, 1.7, wd, .6); kit.prism(((20, -1), (24.4, -1), (23.4, -8), (19.4, -8)), -1.7, 1.7, wd, .6)
    for o in bpy_objs():
        if o not in n0: o.matrix_world = M @ o.matrix_world


def suit(cx, cy, vx, top, ball, gold):
    RZ = 31
    Sf = fig.Skin(); n = 17
    for j in range(n):
        y = top + 1 + j * 1.9; hw = 11.5 * (1 - j / n); Sf.chain([P(vx + hw * k, y, ball(vx + hw * k, y, .2)) for k in (-1, -.5, 0, .5, 1)], (1.5,) * 5, SHIRT)
    Sf.build(.45, mat=fig.cloth(None, rough=.6, wrinkle=.1), relax=14)
    La = fig.Skin()
    for s in (-1, 1):
        a = [(vx + s * (13 - 12.5 * t), top + 2 + 33 * t) for t in (0, .25, .5, .75, 1)]
        for k in (0, 1, 2): La.chain([P(x + s * k * (2.3 - i * .45), y, ball(x + s * k * (2.3 - i * .45), y, 1.3)) for i, (x, y) in enumerate(a)], (1.6,) * 5, '#3c3c66')
    La.build(.45, mat=fig.cloth(None, rough=.7, wrinkle=.05), relax=9)
    Ti = fig.Skin(); Ti.blob(P(vx, top + 5.5, ball(vx, top + 6, 2)), (3.4, 2, 2.8), RED)
    for k in range(16): y = top + 8 + k * 1.4; Ti.limb(P(vx - .9 - k * .16, y, ball(vx, y, 2)), P(vx + .9 + k * .16, y, ball(vx, y, 2)), 1.5, 1.5, RED)
    Ti.limb(P(vx - 2, top + 30, ball(vx, top + 30, 1.6)), P(vx, top + 33, ball(vx, top + 33, 1.4)), 1.5, .8, RED).limb(P(vx + 2, top + 30, ball(vx, top + 30, 1.6)), P(vx, top + 33, ball(vx, top + 33, 1.4)), 1.5, .8, RED)
    Ti.build(.4, mat=fig.cloth(None, rough=.3, wrinkle=.1, gloss=.5), relax=8); kit.ball(P(vx, top + 15, ball(vx, top + 15, 3.4)), (1.5, .8, 1.5), gold, 2)
    for y in (cy + 8, cy + 16): kit.ball(P(vx, y, ball(vx, y, .5)), (1.7, 1, 1.7), gold, 2)
    Pk = fig.Skin()
    for k in range(5): x = cx - 21.5 + k * 1.6; Pk.limb(P(x, cy - 12, ball(x, cy - 12, .8)), P(x, cy - 15 - (0, 1.6, .4, 1.2, 0)[k], ball(x, cy - 15, 1)), 1.2, .9, RED)
    Pk.build(.3, mat=fig.cloth(None, wrinkle=.1), relax=2)
    for k in range(27):    # watch chain
        u = k / 26; x, y = cx - 15 + u * 33, cy + 2 + math.sin(u * math.pi) * 8.5; kit.ball(P(x, y, ball(x, y, 1)), (1, .7, .75), gold, 2)
    w = P(cx + 20, cy + 4, ball(cx + 20, cy + 4, 1)); dr = V((.55, -.8, 0)); kit.cyl(w, w + dr * 1.6, 4, 3.8, gold, 24, .3); kit.cyl(w + dr * 1.5, w + dr * 1.8, 3, 3, kit.plain('#fff8e0', .3), 24)


def shirt(cx, cy, vx, top, ball, gold):
    """Phase two: the jacket is off. Red braces, the collar torn open, the tie hanging loose, belt and buckle."""
    Br = fig.Skin(); Ti = fig.Skin(); Bt = fig.Skin(); Co = fig.Skin()
    for x0, x1 in ((cx - 16, cx - 11.5), (cx + 21, cx + 17)):
        for k in range(30): t = k / 29; x, y = x0 + (x1 - x0) * t, top + 4 + 42 * t; Br.limb(P(x - 1.3, y, ball(x - 1.3, y, .8)), P(x + 1.3, y, ball(x + 1.3, y, .8)), 1.3, 1.3, RED)
    Br.build(.4, mat=fig.cloth(None, rough=.5, wrinkle=.1), relax=5)
    for k in range(40): x = cx - 30 + k * 1.54; y = cy + 17 - (x - cx) ** 2 * .0016; Bt.limb(P(x, y - 1, ball(x, y - 1, .9)), P(x, y + 1.4, ball(x, y + 1.4, .9)), 1.5, 1.5, '#2a1a1e')
    Bt.build(.45, mat=fig.cloth(None, rough=.35, wrinkle=.08, gloss=.5), relax=6); q = P(vx, cy + 17, ball(vx, cy + 17, 2)); kit.box(q.x - 4.4, q.x + 4.4, q.y - .8, q.y + .8, q.z - 3.6, q.z + 3.6, gold, .7); kit.box(q.x - 2.4, q.x + 2.4, q.y - 1.2, q.y, q.z - 1.8, q.z + 1.8, kit.plain('#2a1a1e', .4), .3)
    for x0, x1 in ((cx - 11.5, 0), (cx + 17, 0)): kit.ball(P(x0, cy + 12, ball(x0, cy + 12, 1.4)), (1.8, 1, 1.8), gold, 2)
    F = fig.Skin()
    for j in range(6): y = top + 2 + j * 1.7; h = 6.5 * (1 - j / 6); F.chain([P(vx - h, y, ball(vx - h, y, .6)), P(vx, y, ball(vx, y, .9)), P(vx + h, y, ball(vx + h, y, .6))], (1.6,) * 3, CREAM, 1.6)
    F.build(.45, 900, .36, seed=3)
    for s in (-1, 1): Co.chain([P(vx + s * 10, top - 1, ball(vx + s * 10, top + 3, 1.5)), P(vx + s * 7.5, top + 7, ball(vx + s * 7.5, top + 7, 2)), P(vx + s * 3.4, top + 12, ball(vx + s * 3.4, top + 12, 2))], (2.6, 2.4, .8), '#d4d8e6')
    Co.build(.4, mat=fig.cloth(None, rough=.6, wrinkle=.1), relax=4); Ti.blob(P(vx + 1, top + 12, ball(vx + 1, top + 12, 2.4)), (3.2, 2, 2.6), RED)
    for k in range(13): y = top + 14.5 + k * 1.4; x = vx + 1 + k * .42; Ti.limb(P(x - 1 - k * .16, y, ball(x, y, 2)), P(x + 1 + k * .16, y, ball(x, y, 2)), 1.5, 1.5, RED)
    Ti.build(.4, mat=fig.cloth(None, rough=.3, wrinkle=.1, gloss=.5), relax=7)
    for y in (cy + 4, cy + 11): kit.ball(P(vx - 2, y, ball(vx - 2, y, .5)), (1.1, .7, 1.1), kit.plain('#c8c8d8', .4), 2)


def bpy_objs(): import bpy; return list(bpy.data.objects)


def eyes(X, Y, d, p):
    wide = p['jaw'] > 3 or p['rage']; rows = [".oooooooo.", "oWWYYkkYYo", "oWYYYkkYYo", "oYYYYkkYYo", "oYYYYkkYYo", ".oyyykkyo.", "..oooooo.."] if wide else ["oooooooooo", "oooooooooo", "oWWYYkkYYo", "oWYYYkkYYo", ".oyyykkyo.", "..oooooo.."]; pal = dict(o='160a10', k='160a10', Y='e8e44c', y='b0a830')
    if p['rage']: pal.update(Y='ff5a36', y='c8401e')
    f = math.sin(fig.EL) * d   # marks are given where they show, so undo the tilt of the camera
    for x in (X - 6, X + 12.4): fig.mark(V((x, d, -(Y - 2.8))), dict(rows=rows, pal=pal), 0, 0)
