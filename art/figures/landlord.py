"""The Landlord: a boar as wide as a door in an ivory suit, a crimson waistcoat with gold buttons and a watch chain, a wine
red coat with a white fur collar over his shoulders, a silk hat, a monocle, a cigar, tusks, a cane. In phase two coat and
jacket are gone: a pinstripe shirt, red braces, rolled sleeves, the cane a hot iron rod. He looks half at the viewer.
Joints as in gfx/boss_landlord; what he throws is laid over it by the game."""
import math
import bpy
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, lean=0, hp=0, jaw=0, lx=10, ly=0, rx=-10, ry=0, nx=30, ny=-40, ca=.15, fx=-24, fy=-50, wb=0, wr=0, hat=0, coat=0, rage=0)
PIG, PIG2, DARK, SUIT, SHIRT, RED, WINE, FURC = '#dc8490', '#eda0a8', '#a44c60', '#e6dcc8', '#a4b8d8', '#c22a38', '#7a1c3c', '#f4eef6'
TAU = math.tau


def norm(q, v):
    q = dict(q); q['coat'] = int(q['coat'] >= 1); return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'notes', 'coins', 'smash', 'locks', 'rush', 'dust', 'smoke', 'fly')}


def P(x, y, d=0): return fig.at(x - 2, y - 2, d)


def tube(S, a, b, r0, r1, col):
    a, b = V(a), V(b); n = max(2, int((b - a).length / .6))
    for i in range(n + 1): t = i / n; r = r0 + (r1 - r0) * t; S.blob(a.lerp(b, t), (r, r, r), col)
    return S


def inside(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def build(pose):
    fig.GRIME = .2; p = {**BASE, **pose}; rage = p['rage']; bare = max(p['coat'], rage) >= 1; ct, st = math.cos(p['lean']), math.sin(p['lean'])
    def F(x, y): dx, dy = x, y + 40; return dx * ct - dy * st, -40 + dx * st + dy * ct + p['bob']
    def back(v): X, Y = v.x + 2, fig.show(v) + 2 - p['bob']; dy = Y + 40; return X * ct + dy * st, -40 - X * st + dy * ct
    linen = fig.cloth(None, rough=.55, wrinkle=.12, scale=.3); shirt = fig.cloth('#e8f2fc', 4., rough=.65, wrinkle=.2, scale=.3); velvet = fig.cloth(None, rough=.6, wrinkle=.35, scale=.2); gold = fig.metal('#ffcc40'); iron = fig.metal('#5c5c6e', .4)
    cloth, mat = (SHIRT, shirt) if bare else (SUIT, linen); skin = fig.fur_mat(.5, .1)
    # ---- the body faces the viewer: a barrel with shoulders
    B = fig.Skin(); B.blob(P(*F(3, -56)), (29, 23, 27), cloth).blob(P(*F(3, -72), 1), (27, 19, 19), cloth)
    WC = [(-7, -92), (19, -92), (25, -60), (21, -30), (-3, -30), (-11, -60)]
    B.paint(lambda v: 1. if v.y < 0 and inside(back(v), WC) else 0., 0, SHIRT if bare else RED); body = B.build(.7, mat=mat, relax=8); fr = fig.skin(body)
    front = lambda x, y, l=0: (lambda q: P(q[0], q[1], fr(q[0] - 2, q[1] - 2, l)))(F(x, y))
    if bare:
        for s in (-1, 1): fig.Skin().chain([front(5 + s * (8 + abs(k - 4) * .5), -88 + k * 6.6, .5) for k in range(9)], [1.7] * 9, RED).build(.5, mat=linen, relax=1); kit.ball(front(5 + s * 9, -38, 1.6), (1.8, .8, 1.8), gold, 2)
        T = fig.Skin().limb(front(6, -84, 1.4), front(3, -62, 1.4), 2.4, 3.8, RED).blob(front(6, -86, 1.8), (3.4, 2.4, 2.8), RED); T.build(.45, mat=velvet, relax=2)      # the tie, pulled loose
    else:
        for s in (-1, 1):      # lapels
            L = fig.Skin()
            for k in range(8): t = k / 7; L.blob(front(5 + s * (7 + t * 7 + 4 * math.sin(t * math.pi)), -88 + t * 34, .4), (4.6 - t * 2.6, 1.6, 4.4), '#fff6e4')
            L.build(.5, mat=linen, relax=3)
        for k in range(4): kit.ball(front(6 + k * .3, -70 + k * 10, .6), (1.7, .9, 1.7), gold, 2)
        for k in range(15): t = k / 14; kit.ball(front(-6 + t * 26, -54 + math.sin(t * math.pi) * 7, .8), (1.25, .8, 1.1), gold, 2)
        q = front(21, -53, 1); kit.cyl(q, q + V((0, -1.4, 0)), 3.4, 3.2, gold, 20, .3); kit.cyl(q + V((0, -1.4, 0)), q + V((0, -1.7, 0)), 2.3, 2.3, kit.plain('#fffbe8', .3), 16)
        Cr = fig.Skin().blob(front(6, -88, 2), (6.4, 3, 4), RED).blob(front(6, -81, 2), (4.4, 2.6, 5), RED); Cr.build(.45, mat=velvet, relax=3); kit.ball(front(6, -86, 5.4), (1.7, 1, 1.7), kit.glow('#7af0c8', .7), 2)
    # ---- the coat over his shoulders and its fur collar
    if not bare:
        C = fig.Skin(); n = 13; sw = p['lean'] * -46
        for k in range(n): u = k / (n - 1) - .5; a = F(3 + u * 50, -84); e = (3 + u * 92 + sw, -9 - abs(u) * 5 + (k % 2) * 2); m = ((a[0] + e[0]) / 2 + (6 if u > 0 else -6) * abs(u) * 2, (a[1] + e[1]) / 2); C.chain([P(*a, 9 + (k % 2) * 3), P(*m, 14 + (k % 2) * 3), P(*e, 16 + (k % 2) * 4)], (6, 5.4, 5.2), WINE if k % 2 == 0 else '#5a122c')
        for s in (-1, 1): C.blob(P(*F(3 + s * 25, -84), 0), (13, 14, 11), WINE).limb(P(*F(3 + s * 29, -80), -4), P(*F(3 + s * 33 + sw * .3, -44), 6), 9, 8, WINE)
        C.build(.9, mat=velvet, relax=5); E = fig.Skin()
        for k in range(15): u = k / 14 - .5; x = 4 + u * 60; y = -96 + (1 - (2 * u) ** 2) * 9; E.blob(front(x, y + 6, 3) if abs(u) < .3 else P(*F(x, y + 2), -11 + abs(u) * 16), (7.4, 6.6, 6.8), FURC, 1.7, (u * 1.4, -.3, -1))
        for s in (-1, 1):
            for k in range(6): x, y = 5 + s * (23 + k * .5), -84 + k * 8.4; E.blob(P(*F(x, y), -20 + k * 1.3), (5.4 - k * .25, 4.8, 5.4), FURC, 1.7, (s * .3, -.3, -1))
        E.build(.8, 5200, .7, seed=12, var=.2)
    keys(p, gold, iron)
    leg(F, -9, p['rx'], p['ry'], 3, cloth, mat); leg(F, 13, p['lx'], p['ly'], -7, cloth, mat)
    arm(F, -21, -83, p['fx'], p['fy'], p, -15, 1, bare, cloth, mat, skin, gold); cane(p, gold, iron, bare); arm(F, 27, -83, p['nx'], p['ny'], p, -20, 0, bare, cloth, mat, skin, gold)
    n0, m0 = set(bpy.data.objects), len(fig.MARKS); fig.grown(face(p, F, bare, gold, skin), 1.2, n0, m0); fig.tidy()


def arm(F, sx, sy, hx, hy, p, D, far, bare, cloth, mat, skin, gold):
    s = F(sx, sy); h = (hx, hy + p['bob']); ex, ey = bend(*s, *h, 21, 21, 1 if far else -1)[:2]; a, e, c = P(*s, D + 7), P(ex, ey, D + 1), P(*h, D - 2); u = (c - e).normalized()
    A = tube(fig.Skin(), a, e, 9.4, 8, cloth)
    if not bare: tube(A, e, c - u * 5, 7.8, 6.6, cloth)
    A.build(.6, mat=mat, relax=6)
    if bare:
        R = tube(fig.Skin(), e - u * 1.5, e + u * 3, 8.4, 8, '#dfeaf8'); R.build(.5, mat=mat, relax=3); L = tube(fig.Skin(), e + u * 2, c - u * 3, 7.2, 6, PIG); L.paint(lambda v: 1 if (v - e).dot(u) > 4 and (int((v - e).dot(u) / 2.2) % 3 == 0) else 0, 0, '#5a4a86'); L.build(.5, mat=skin, relax=3)      # rolled sleeve, ink on the arm
    else: kit.cyl(c - u * 7, c - u * 3.6, 6.6, 6.4, kit.plain('#f8faff', .5), 28, .6); kit.ball(c - u * 5.2 + V((0, -6.4, 0)), 1.4, gold, 2)
    w = u.cross(V((0, 1, 0))); w = w.normalized() if w.length > .2 else V((1, 0, 0)); o = V((0, -1, 0)); H = fig.Skin().blob(c, (6.6, 6.2, 6.2), PIG)
    for k in range(3): q = c + w * ((k - 1) * 4) + o * 4 + u * 1.4; H.limb(q - u * 2, q + u * 2.4, 2.5, 2.7, PIG2)
    H.limb(c - w * 5 + o * 2, c - w * 5.4 + u * 3.6 + o * 4, 2.5, 2.2, PIG2); H.build(.45, mat=skin, relax=2)
    for k, g in ((0, '#ff4a5a'), (2, '#5ad0ff')): q = c + w * ((k - 1) * 4) + o * 6.8 + u * .4; kit.ball(q, (1.9, 1.1, 1.6), gold, 2); kit.ball(q + o * .9, 1., kit.glow(g, .8), 2)


def leg(F, hx, fx, lift, D, cloth, mat):
    h = F(hx, -32); fy = -6 - lift; kx, ky = bend(*h, fx, fy, 14, 14, 1 if hx > 0 else -1)[:2]; L = tube(tube(fig.Skin(), P(*h, D), P(kx, ky, D), 11.5, 9.4, cloth), P(kx, ky, D), P(fx, fy, D), 9.2, 7.6, cloth); L.build(.6, mat=mat, relax=6)
    S = fig.Skin().blob(P(fx + 3, fy + 2, D - 3), (9.4, 8, 4.6), '#16131e').blob(P(fx + 8, fy + 2.6, D - 5), (6.6, 6.4, 3.8), '#16131e'); S.paint(lambda v: 1 if fig.show(v) < fy - .6 else 0, 0, '#fbf6ec'); S.build(.45, mat=fig.cloth(None, rough=.2, wrinkle=.03, gloss=.9), relax=3)


def keys(p, gold, iron):
    k = (p['fx'] - 2, p['fy'] + p['bob'] + 8); kit_ring = [P(k[0] + math.cos(a) * 6.4, k[1] + math.sin(a) * 6.4, -22) for a in [j / 18 * TAU for j in range(19)]]; fig.Skin().chain(kit_ring, [1.1] * 19, '#ffcc40').build(.4, mat=gold, relax=1)
    for j in range(5):
        a = math.pi * (.16 + j * .17); b = (k[0] + math.cos(a) * 6.4, k[1] + math.sin(a) * 6.4); t = (b[0] + math.cos(a) * 11, b[1] + math.sin(a) * 11); m = gold if j % 2 else iron; kit.cyl(P(*b, -22), P(*t, -23), 1.15, 1.15, m, 8); kit.ball(P(*b, -22.6), (2.3, 1, 2.3), m, 2)
        for o in (0, 3): x, y = t[0] - math.cos(a) * o, t[1] - math.sin(a) * o; kit.cyl(P(x, y, -23), P(x - math.sin(a) * 3, y + math.cos(a) * 3, -23), .9, .9, m, 6)


def cane(p, gold, iron, bare):
    hand = (p['nx'], p['ny'] + p['bob']); cd = (math.sin(p['ca']), math.cos(p['ca'])); long = min(40, (2.5 - hand[1]) / cd[1]) if cd[1] > .1 else 40      # a blow ends in the street, not below the picture
    tip = (hand[0] + cd[0] * long, hand[1] + cd[1] * long); knob = (hand[0] - cd[0] * 8, hand[1] - cd[1] * 8); D = -23
    kit.cyl(P(*knob, D), P(*tip, D), 3.2 if bare else 2.4, 3 if bare else 2, iron if bare else kit.painted('#6a2c1a', 0, .3, .3, coat=.6), 16, .3); kit.ball(P(*knob, D), 4.6, gold, 3); kit.cyl(P(hand[0] - cd[0] * 5, hand[1] - cd[1] * 5, D), P(hand[0] - cd[0] * 3.6, hand[1] - cd[1] * 3.6, D), 3.6, 3.6, gold, 16, .3); kit.cyl(P(tip[0] - cd[0] * 4, tip[1] - cd[1] * 4, D), P(*tip, D), 2.6, 2.4, gold if not bare else iron, 14, .3)
    if p['wr'] > 0:
        L = 30 * p['wr']; wb = max(p['wb'], math.acos(max(-1., min(1., (92 - tip[0]) / L)))) if math.cos(p['wb']) > 0 else p['wb']      # the ball stays inside the picture: it hangs lower instead
        b = (tip[0] + math.cos(wb) * L, tip[1] + math.sin(wb) * L); k = 0
        while k < L - 6: x, y = tip[0] + math.cos(wb) * k, tip[1] + math.sin(wb) * k; kit.ball(P(x, y, D), (1.5, 1.5, 1.5), iron, 2); k += 3
        kit.ball(P(*b, D), 9.6, iron, 4)
        for j in range(6): a = j / 6 * TAU; q = P(b[0] + math.cos(a) * 6, b[1] + math.sin(a) * 6, D - 7.6); kit.ball(q, (1.4, 1, 1.4), fig.metal('#9a9ab0'), 2)


def face(p, F, bare, gold, skin):
    """Built in its own axes (a forwards, b towards the viewer's side, c up), turned to the viewer."""
    yaw = math.radians(66); R = Matrix.Rotation(p['lean'] + p['hp'], 3, 'Y'); f, s, u = R @ V((math.cos(yaw), -math.sin(yaw), 0)), R @ V((-math.sin(yaw), -math.cos(yaw), 0)), R @ V((0, 0, 1)); M = Matrix((f, s, u)).transposed(); c0 = F(8, -104); C = P(*c0, -12); H = lambda a, b, c: C + f * a + s * b + u * c
    op = 0 if p['jaw'] <= .05 else 1 + p['jaw'] * 6; hot = bare
    S = fig.Skin(); S.blob(H(-2, 0, 3), (13, 14, 13), PIG, rot=M).limb(H(7, 0, -4), H(14.5, 0, -5.4), 9, 7.6, PIG).blob(H(6, 0, -14 - op), (10, 11, 5.6), PIG, rot=M)
    for k in (-1, 1): S.blob(H(3, k * 9.5, -8.5), (9, 7.4, 8.6), PIG, rot=M).limb(H(7, k * 11.5, 9.6), H(12.2, k * 2.4, 6.2), 2.5, 2.9, DARK)      # jowls; a brow that comes down on the snout
    S.blob(H(17.6, 0, -5.4), (2.8, 7.6, 6.2), PIG2, rot=M)
    for k in (-1, 1): S.paint(H(10.6, k * 7, 2.6), 4.4, '#7a2c44', .5)
    for a in (12.4, 14.8): S.paint(lambda v, a=a: .55 if abs((v - C).dot(f) - a - abs((v - C).dot(s)) * .25) < .6 and -3 < (v - C).dot(u) < 1.5 and abs((v - C).dot(s)) < 5 else 0, 0, DARK)
    S.build(.5, mat=skin, relax=4)
    for k in (-1, 1): kit.ball(H(20.2, k * 3, -5), (1.4, 1.6, 2.3), kit.plain('#3a0c1c', .6), 2)
    W = fig.Skin()      # white side whiskers
    for k in (-1, 1): W.blob(H(-1, k * 13, -5), (6, 3.6, 9), FURC, 2.6, (-.4, 0, -1), rot=M)
    W.build(.5, 900, .7, seed=5, var=.2)
    for k in (-1, 1):      # ears: broad at the root, folded over
        E = fig.Skin(); E.chain([H(-3, k * 10, 12), H(-1, k * 16.5, 14.5), H(4, k * 20, 9)], (5.4, 4.6, 1.2), PIG).blob(H(.8, k * 16, 12.6), (2.2, 3, 3), DARK); E.build(.5, mat=skin, relax=3)
        kit.cyl(H(13, k * 7.4, -12), H(17, k * 11, -1.6), 2.3, .4, kit.plain('#fff2d0', .3), 12); kit.cyl(H(13.6, k * 8, -10.4), H(14.4, k * 8.7, -8.2), 2.6, 2.5, gold, 14)      # tusks in gold
    kit.ball(H(2.4, 19.4, 7), (1.3, 1.3, 2.4), gold, 2)
    if op:
        kit.ball(H(10.6, 0, -12.6 - op * .5), (7.4, 7.6, .8 + op * .56), kit.plain('#5a0c1c', .5), 3); w = kit.plain('#fff2d0', .3)
        for k in (-1.5, -.5, .5, 1.5): kit.cyl(H(16, k * 2.8, -12.2), H(16, k * 2.8, -12.2 - min(op, 2.6)), 1.3, 1.1, gold if k == .5 else w, 8)
    else: [kit.cyl(H(13, k * 7.4, -13.4), H(16, 0, -12.8), .8, .8, kit.plain('#4a1020', .8), 8) for k in (-1, 1)]
    q0, q1 = H(13.4, -4, -13.4 - op * .4), H(22, -15, -15 - op * .5); d = (q1 - q0).normalized(); kit.cyl(q0, q1, 2.5, 2.3, kit.painted('#7a4426', 0, .4, .6), 14, .3); kit.cyl(q0 + d * 5, q0 + d * 6.6, 2.7, 2.7, gold, 14); kit.ball(q1, 2.2, kit.glow('#ff7a2a', 2.4), 2)
    # the monocle on the near eye, its chain
    m = H(16.4, 7, 2.6); fig.Skin().chain([m + s * math.cos(a) * 6 + u * math.sin(a) * 6 for a in [k / 22 * TAU for k in range(23)]], [.95] * 23, '#ffcc40').build(.35, mat=gold, relax=1)
    for k in range(9): t = k / 8; kit.ball(m + s * (5.6 + t * 6) - u * (2 + t * 15 - math.sin(t * math.pi) * -2) - f * t * 8, .75, gold, 1)
    I, e = ('ff4a34', 'a81a1c') if hot else ('ffd23a', 'b4602a'); pal = dict(k='2a0814', I=I, e=e, W='fffbf0', w='ffffff')
    fig.mark(H(13.4, 7, 2.6), dict(rows=['kkk.....', 'kwwkkk..', '.kWIIIk.', '.kWIkIwk', '.kWIIeWk', '..kWWWk.'], pal=pal)); fig.mark(H(13.4, -7, 2.6), dict(rows=['....kkk', '..kkwwk', '.kIIIWk', 'kwIkIWk', 'kWeIIWk', '.kWWWk.'], pal=pal))
    # the hat: silk, tall, a broad band; it jumps when he shouts and sits askew in phase two
    tilt = R @ Matrix.Rotation((-.22 if p['rage'] else -.06) - p['hat'] * .15, 3, 'Y'); ax = tilt @ V((0, 0, 1)); b = H(-3.5, 0, 14.6 + p['hat'] * 4); silk = kit.painted('#2c2440', 0, .1, .2, coat=1., wear=.1)
    kit.cyl(b, b + ax * 1.7, 16.6, 16, silk, 44, .8); kit.cyl(b + ax * 1.5, b + ax * 22, 11, 12.4, silk, 40, .7); kit.cyl(b + ax * 2.6, b + ax * 7.4, 11.5, 11.8, gold if not hot else kit.painted(RED, 0, .3, .5), 40, .2); q = b + ax * 5 + V((-1, -11.8, 0)); kit.ball(q, (2.6, 1.2, 2.6), kit.glow('#ff3a5a' if not hot else '#ffd23a', .8), 2)
    return C
