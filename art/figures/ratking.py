"""Big Cheese, the Rat King: a hulking rat in a royal mantle with ermine, a crown, a cheese medallion and a sceptre.
Joints as in gfx/boss_ratking; the poses come from the game (poses.cjs)."""
import math
import bpy
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, lean=0, sq=1, hx=0, hy=0, jaw=0, lx=-16, ly=0, rx=15, ry=0, nx=-37, ny=-30, sa=-.08, sg=28, fx=36, fy=-38, wheel=0, wa=0, tw=0, cw=0, flare=0, ct=0, rage=0)
FUR, BELLY, PINK, CAPE, ERM, GOLD, CHEESE = '#9d8fb2', '#fff2dc', '#f090a0', '#d8264a', '#ffffff', '#ffcc40', '#ffc62e'
P = fig.at; TAU = math.tau


def norm(q, v):
    """What the picture depends on: effects out, a wheel that is not held has no turn."""
    q = {k: x for k, x in q.items() if k not in ('seed', 'glow', 'hit', 'dust', 'blaze')}; q['wheel'] = int(q['wheel'] > .5)
    if not q['wheel']: q['wa'] = 0
    return q


def objs(): return list(bpy.data.objects)


def moved(M, n0):
    for o in objs():
        if o not in n0: o.matrix_world = M @ o.matrix_world


def cheese(): return kit.painted(CHEESE, 0, .15, .35, coat=.35, wear=.15)


def holes(o, pts):
    for p, r in pts: kit.cut(o, kit.ball(p, r, kit.plain('#d08a10', .6), 2))


def build(pose):
    p = {**BASE, **pose}; rage, bob, lean, sq = p['rage'], p['bob'], p['lean'], p['sq']; gold = fig.metal(GOLD); velvet = fig.cloth(None, rough=.6, wrinkle=.45, scale=.2); dark = kit.plain('#14121c', .6)
    ry = 27 * sq; rx = 28 * (1 + (1 - sq) * .6); cy = -10 - ry + bob; top = cy - ry; cx = lean * .5; nS, fS = (-23 + lean, top + 15), (23 + lean, top + 15)
    nH = bend(*nS, p['nx'], p['ny'], 19, 19, 1); fH = bend(*fS, p['fx'], p['fy'], 19, 19, -1 if p['fy'] < fS[1] - 10 else 1)
    # --- body: a heavy pear with a pale belly
    B = fig.Skin(); B.blob(P(cx, cy), (rx, 23, ry), FUR, 2.4, (0, 0, -1)); B.blob(P(*nS, 0), (11, 11, 10), FUR, 2.4).blob(P(*fS, 2), (10, 11, 10), FUR, 2.4)
    for s, x, d in ((-1, -13 + cx * .5, -7), (1, 13 + cx * .5, -3)): B.blob(P(x, -12 + bob * .5, d), (12, 13, 11), FUR, 2.4, (s * .4, 0, -1))
    B.paint(P(cx + 3, cy + 2, -24), (16, 22, ry * 1.02), BELLY, .15, 1.6); front = fig.skin(B.build(.8, 12000, .42, seed=3))
    claw = kit.plain('#fff4dc', .3)
    for x, l, d in ((p['lx'], p['ly'], -12), (p['rx'], p['ry'], -8)):
        F = fig.Skin().limb(P(x - 2, -4.2 - l, d), P(x + 7, -3.2 - l, d - 5), 4.4, 3.4, PINK, 0); tips = [(x + 12.5, -3 - l, d - 4), (x + 11, -2.2 - l, d - 8), (x + 7.6, -2 - l, d - 10.5)]
        for t in tips: F.limb(P(x + 6, -3 - l, d - 5), P(*t), 2.2, 1.7, PINK, 0)
        F.build(.45, mat=fig.fur_mat(.5, .1), relax=3)
        for t in tips: a = P(*t); u = (a - P(x + 6, -3 - l, d - 5)).normalized(); kit.cyl(a + u * 1.1, a + u * 3.8 + V((0, 0, -.6)), .95, .12, claw, 8)
    # --- tail: thick, ringed, bandaged
    T = fig.Skin(); x, y, th = -26 + cx, -9 + bob * .5, math.pi; pts = [P(x, y, 10)]; rs = [5.4]
    for i in range(16): a = i / 16; x += math.cos(th) * 4.8; y += math.sin(th) * 4.8; th += .12 + math.sin(p['tw'] + a * 4.5) * .2 * (.4 + a) + p['flare'] * .05; pts.append(P(x, y, 10)); rs.append(5.4 - a * 3.6)
    for i in range(16): T.limb(pts[i], pts[i + 1], rs[i] + (.7 if i in (7, 8) else 0), rs[i + 1] + (.7 if i == 7 else 0), ERM if i in (7, 8) else PINK, 0)
    T.paint(lambda v: max((1 - fig.smooth(.5, 1., abs((v - pts[i]).dot((pts[i + 1] - pts[i]).normalized()))) if (v - pts[i]).length < 7 else 0) for i in range(16) if i not in (7, 8, 9)) * .55, 0, '#a8405c'); T.build(.5, mat=fig.fur_mat(.45, .1), relax=3)
    mantle(p, cx, cy, rx, ry, top, lean, nS, fS, front, velvet, dark)
    # --- the chain with its wedge of cheese
    mx, my = cx + 3, cy + 6 * sq
    for x0, y0, x1, y1 in ((cx - 11, top + 22, mx - 2, my - 6), (cx + 17, top + 22, mx + 3, my - 6)):
        for k in range(9): t = k / 8; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + math.sin(t * math.pi) * 1.6; kit.ball(P(x, y, front(x, y, 2.2)), (1.6, 1, 1.45), gold, 2)
    d = front(mx, my, 1.6); z = P(0, my, d - 3).z; w = kit.prism([(mx - 10, z + 7.6), (mx + 11.5, z + 3.2), (mx - 5.4, z - 10.4)], d - 3.6, d, cheese(), .8); holes(w, (((mx - 3, d - 3.8, z + 1), 2.2), ((mx + 4.4, d - 3.6, z + 2.4), 1.5), ((mx - 4.6, d - 3.6, z - 5.4), 1.6), ((mx - 7, d - 3.6, z + 4.8), 1.3)))
    for S, J, d0, d1 in ((fS, fH, 4, -12), (nS, nH, -5, -24)): arm(S, J, d0, d1, gold, claw)
    if p['wheel']: wheel(P(fH[2] + 2, fH[3] - 12, -15), p['wa'])
    X, Y = 10 + lean * 1.2 + p['hx'], top - 6 + p['hy']; head(X, Y, p, gold, dark, claw); crown(X, Y, p, gold, velvet, dark); sceptre(nH, p, gold)


def arm(S, J, d0, d1, gold, claw):
    a, b, c = P(*S, d0), P(J[0], J[1], (d0 + d1) / 2), P(J[2], J[3], d1); u = (c - b).normalized()
    fig.Skin().limb(a, b, 8.6, 7.4, FUR, 2).limb(b, c, 7.2, 5.4, FUR, 1.8).build(.6, 3800, .4, seed=8); kit.cyl(c - u * 8, c - u * 5, 6.7, 6.3, gold, 32, .7)
    for k in (-1, 0, 1): kit.ball(c - u * 6.5 + V((k * 3.2, -6.2 + abs(k) * .9, 0)), 1.15, kit.glow(('#3ad0ee', '#ff3a5a', '#6ae06a')[k + 1], .7), 2)
    side = V((0, -1, 0)).cross(u); H = fig.Skin().blob(c, (5.6, 5.4, 5.3), PINK, 0); tips = []
    for k in (-1, 0, 1): q = c + u * 2.6 + side * k * 2.9 + V((0, -2.8, 0)); t = q + u * 3.4 + V((0, -1.6, 0)); H.limb(q, t, 2.2, 1.7, PINK, 0); tips.append(t)
    H.build(.4, mat=fig.fur_mat(.5, .1), relax=3)
    for t in tips: kit.cyl(t + u * .8, t + u * 3.4 + V((0, -.8, 0)), .95, .1, claw, 8)


def tick(q, dark, k=1.): kit.ball(q, (.95 * k, .9 * k, 1.9 * k), dark, 2)


def mantle(p, cx, cy, rx, ry, top, lean, nS, fS, front, velvet, dark):
    """Heavy folds behind him with an ermine hem, the two front edges, the collar. In tatters in phase two."""
    rage, fl = p['rage'], p['flare']; C = fig.Skin(); hem = []; lining = '#8a1228'; n = 17
    for k in range(n):
        u = k / (n - 1) - .5; torn = (0, 9, 3, 13, 0, 7, 16, 2, 10, 5, 14, 1, 8, 15, 3, 11, 2)[k] if rage else 0; bx = cx + u * (90 + fl * 34) + p['cw'] * 2.5 * (.6 + abs(u)); by = -4 - torn - fl * (16 + abs(u) * 44)
        a = P(cx + u * 48, top + 12, 8 + (k % 2) * 3); e = P(bx, by - 3, 15 + (k % 2) * 4 - abs(u) * 10); C.chain([a, a.lerp(e, .55) + V((0, 1.5, 0)), e], (5.4, 4.6, .8 if rage else 4.8), CAPE if k % 2 == 0 else lining); hem.append((e, torn))
    for s in (-1, 1):      # the front edges, laid over his sides
        for o in (9, 13.5, 18, 22.5):
            run = []
            for j in range(9):
                y = top + 11 + (ry * 1.62 - (4 if rage and o % 2 else 0)) * j / 8; x = cx + 3 + s * (o + (y - top) * .16)
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < .97: run.append(P(x, y, front(x, y, 1.6)))
            if len(run) > 1: C.chain(run, [3.4] * len(run), CAPE)
    for S, d in ((nS, -4), (fS, 3)): C.blob(P(S[0], S[1] + 1, d), (12.4, 13, 11), CAPE)
    C.build(.8, mat=velvet, relax=5); E = fig.Skin(); ticks = []
    if not rage or True:
        for k in range(n - 1):
            (a, ta), (b, tb) = hem[k], hem[k + 1]
            if rage and max(ta, tb) > 6: continue
            f = V((0, -1.6, .6)); E.limb(a + f, b + f, 5.4, 5.4, ERM, 1.1); ticks.append(a.lerp(b, .5) + V((0, -7.4, 1)))
    for s in (-1, 1):
        for j in range(8):
            y = top + 13 + ry * 1.5 * j / 8; y2 = top + 13 + ry * 1.5 * (j + 1) / 8; f = lambda y: cx + 3 + s * (10.5 + (y - top) * .16)
            if rage and j == (5 if s < 0 else 3): continue
            a, b = P(f(y), y, front(f(y), y, 2.4)), P(f(y2), y2, front(f(y2), y2, 2.4)); E.limb(a, b, 3.4, 3.4, ERM, 1.1)
            if j % 2: ticks.append(a + V((0, -4.2, 0)))
    for k in range(13):
        u = k / 12 - .5; x = cx + lean * .5 + u * 58; y = top + 11 + (1 - (2 * u) ** 2) * 9; d = front(min(max(x, cx - rx * .8), cx + rx * .8), y + 3, 4) if abs(u) < .42 else -8
        E.blob(P(x, y, d), (7.2, 6.4, 6.6), ERM, 1.5, (u, -.3, -1))
        if k % 2: ticks.append(P(x, y + 1, d - 7.2))
    E.build(.7, 9000, .42, seed=12, var=.22)
    for q in ticks: tick(q, dark)


def wheel(c, a):
    ax = V((.28, -.93, .22)).normalized(); s = ax.cross(V((0, 0, 1))).normalized(); t = s.cross(ax); o = kit.cyl(c - ax * 3.4, c + ax * 3.4, 11.4, 11.4, cheese(), 48, 1.2); kit.cyl(c - ax * 2.6, c + ax * 2.2, 11.8, 11.8, kit.plain('#e0861a', .5), 48, .6)
    holes(o, [(c + ax * 3.6 + (s * math.cos(a + k * TAU / 5) + t * math.sin(a + k * TAU / 5)) * (6.6 if k % 2 else 4.2), (2.3, 1.6, 2., 1.4, 1.9)[k]) for k in range(5)])


def head(X, Y, p, gold, dark, claw):
    rage, jaw, D = p['rage'], p['jaw'], -15; H = fig.Skin(); fl = (-.8, .2, -.35)
    H.blob(P(X, Y, D), (17, 15, 15), FUR, 2.2, fl); H.limb(P(X + 8, Y + 2, D - 7), P(X + 27, Y + 5.8, D - 11), 10.4, 5.6, FUR, 1.2); H.blob(P(X + 27.5, Y + 7, D - 11), (5.6, 5, 4.6), BELLY, .7, fl)
    H.blob(P(X + 14, Y + 8, D - 9), (12, 8.6, 4.6), BELLY, 1, fl); H.blob(P(X - 4, Y + 10, D - 4), (9, 9, 6.5), FUR, 4.2, (-.6, 0, -.9)); H.blob(P(X + 4, Y - 4, D - 11), (8, 5, 6), FUR, 1, fl)
    H.paint(lambda v: (1 - fig.smooth(.6, 1.1, abs(fig.show(v) - (Y - 4 + (v.x - X - 13) * .42)))) * (1 if X + 13 < v.x < X + 24 else 0), 0, '#ffb0b8', None, .1)      # the scar over his snout
    a, b = P(X + 3, Y - (10.5 if rage else 9.5), D - 12.4), P(X + 15.5, Y - (4.2 if rage else 7), D - 13.6); H.limb(a, b, 2.3, 1.9, '#5c5070', .9)                  # the brow
    H.build(.6, 15000, .38, seed=21)
    J = fig.Skin().limb(P(X + 7, Y + 10 + jaw * .8, D - 6), P(X + 23, Y + 11.6 + jaw * 1.8, D - 10), 5.4, 3.5, BELLY, .8); J.build(.5, 900, .34, seed=22)
    if jaw >= 1:
        q = P(X + 17, Y + 10.6 + jaw * .9, D - 12.4); u = V((1, 0, -.06 * jaw)); M = fig.Skin().limb(q - u * 7, q + u * 5, 1.8 + jaw * .5, 1.5 + jaw * .4, '#3a0a16'); M.build(.4, mat=kit.plain('#3a0a16', .5), relax=2); fig.Skin().limb(q - u * 5 + V((0, -2.2, -jaw * .4)), q + u * 4 + V((0, -2.2, -jaw * .5)), 1.6, 1.4, '#e0566a').build(.35, mat=kit.plain('#e0566a', .35), relax=2)
    for dx, d in ((23.4, -14.6), (27.6, -15.4)): q = P(X + dx, Y + 10, D + d + 1); kit.cyl(q, q + V((.4, -.4, -6.4 - rage)), 1.9, 1.5, claw, 4, .3, False)
    if rage:
        for k in range(4): q = P(X + 10.5 + k * 3, Y + 9.6, D - 16.4); kit.cyl(q, q + V((0, 0, -3)), 1.1, .12, claw, 8)
    kit.ball(P(X + 32.4, Y + 4.4, D - 12.5), (3.7, 3.6, 3.3), kit.painted(PINK, 0, 0, .2, coat=.9, wear=0), 3)
    for dy, u in ((-6, 13), (0, 14.5), (6, 12)): a = P(X + 27, Y + 7 + dy * .2, D - 15); kit.cyl(a, a + V((u, -3, -dy)), .42, .16, kit.glow('#f0eaf8', .35), 6); kit.cyl(a, a + V((-u * .8, -5, -dy - 2)), .36, .14, kit.glow('#f0eaf8', .3), 6)
    for x, y, d, r, ri in ((X + 11, Y - 14, D + 3, 9, 6.2), (X - 14, Y - 8, D - 5, 11.6, 8)):      # ears: deep bowls, the near one torn
        E = fig.Skin().blob(P(x, y, d), (r, 2.6, r), FUR, .9, (0, .5, .5)); E.paint(P(x, y, d - 2.6), (ri, 2.6, ri), PINK, .25, 0); o = E.build(.5, 1800, .34, seed=23); kit.ball(P(x + r * .12, y + r * .18, d - 2), (ri * .56, 1.2, ri * .62), kit.plain('#c85a74', .6), 3)
        if x < X: kit.cut(o, kit.ball(P(x - r * .92, y - r * .42, d), (3, 9, 2.2), dark, 2))
    r, R, h = ('ffe060', 'ff5a10', 'fffbe0') if rage else ('e83030', '6a0810', 'ff9a90'); fig.mark(P(X + 10.5, Y - 2.5, D - 15.5), dict(rows=['.ooooo..', 'oWhrrroo', 'oWhrRrro', 'ohrrRRro', '.orrRro.', '..oooo..'], pal=dict(o='140810', W='ffffff', h=h, r=r, R=R)))


def crown(X, Y, p, gold, velvet, dark):
    rage, ct = p['rage'], p['ct']; n0 = set(objs()); n = 10
    kit.cyl((0, 0, 1.6), (0, 0, 9), 12.2, 12.8, gold, 48, .7); kit.cyl((0, 0, 7.6), (0, 0, 9.8), 13.2, 13.2, gold, 48, .5); fig.Skin().blob((0, 0, 11), (11.4, 11.4, 8), CAPE).build(.6, mat=velvet, relax=3)
    for k in range(n):
        a = (k + .5) / n * TAU + .31; x, y = math.cos(a) * 12.6, math.sin(a) * 12.6; big = k % 2 == 1; t = 12 if big else 8.5
        if rage and k in (8, 3): continue
        kit.cyl((x, y, 8.6), (x * 1.1, y * 1.1, 9 + t), 3.5, .5, gold, 4, .3, False); kit.ball((x * 1.11, y * 1.11, 9.6 + t), 2.1 if big else 1.5, kit.glow('#ff3a5a', .8) if big else gold, 2)
    for a, c in ((-2.2, '#3ad0ee'), (-1.5, '#ff3a5a'), (-.8, '#6ae06a'), (-2.8, '#ffd0f0'), (-.2, '#c88aff')): q = V((math.cos(a), math.sin(a), 0)) * 12.7; kit.cyl(q + V((0, 0, 4.9)) - q * .02, q * 1.05 + V((0, 0, 4.9)), 2.7, 2.5, gold, 16, .2); kit.ball(q * 1.05 + V((0, 0, 4.9)), (1.9, 1.9, 2.1), kit.glow(c, .9), 2)
    if rage:
        z, a = 10, -1.15
        for k in range(6): q = V((math.cos(a), math.sin(a), 0)) * 13.4; a2 = a + (.12 if k % 2 else -.1); q2 = V((math.cos(a2), math.sin(a2), 0)) * 13.4; kit.cyl(q + V((0, 0, z)), q2 + V((0, 0, z - 1.6)), .62, .5, dark, 6); z -= 1.6; a = a2
    E = fig.Skin()
    for k in range(20): a, b = k / 20 * TAU, (k + 1) / 20 * TAU; E.limb(V((math.cos(a) * 12.8, math.sin(a) * 12.8, 0)), V((math.cos(b) * 12.8, math.sin(b) * 12.8, 0)), 3.4, 3.4, ERM, 1)
    E.build(.6, 2600, .36, seed=31, var=.22)
    for k in range(7): a = -2.9 + k * .42; tick(V((math.cos(a) * 16, math.sin(a) * 16, -.3)), dark, .85)
    moved(Matrix.Translation(P(X - 1 + ct * 12, Y - 13 + ct * 8, -15)) @ Matrix.Rotation(-.1 + ct, 4, 'Y'), n0)


def sceptre(J, p, gold):
    """Built upright along z from the butt, then leaned; on top a fat wedge of cheese in a gold cup."""
    n0 = set(objs()); L = 56; kit.cyl((0, 0, 0), (0, 0, L), 2.2, 2.2, kit.wood('#9a5a2a', 'z'), 20); kit.ball((0, 0, 0), 3.4, gold)
    for t in (.12, .5, .9): kit.cyl((0, 0, L * t - 1.6), (0, 0, L * t + 1.6), 3.1, 3.1, gold, 24, .5)
    kit.cyl((0, 0, L - 1), (0, 0, L + 3), 2.6, 7.4, gold, 32, .5); kit.ball((0, -7, L + 1.6), 1.6, kit.glow('#6ae06a', .9), 2)
    o = kit.prism([(-12, L + 3), (12, L + 3), (8.6, L + 20.5)], -5.2, 5.2, cheese(), 1.1); holes(o, [((x, -5.4, L + z), r) for x, z, r in ((-4, 7, 2.6), (5, 9.4, 2.2), (6.4, 15, 1.6), (1.4, 5.4, 1.2), (-8, 5.2, 1.2))])
    c = P(J[2], J[3], -25); moved(Matrix.Translation(c) @ Matrix.Rotation(p['sa'], 4, 'Y') @ Matrix.Translation((0, 0, -p['sg'])), n0)
