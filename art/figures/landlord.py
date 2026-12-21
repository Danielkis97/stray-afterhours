"""The Landlord: a vast pig in a white linen suit with coat tails, a red waistcoat with gold buttons and a watch chain, a
red cravat, a top hat with a gold band, a monocle, a cigar and a cane; in phase two the coat is gone, a blue pinstripe
shirt, red braces, rolled sleeves, the cane a red-hot iron rod. Eyes set pixel by pixel. Joints as in gfx/boss_landlord."""
import math
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, lean=0, hp=0, jaw=0, lx=10, ly=0, rx=-10, ry=0, nx=30, ny=-40, ca=.15, fx=-24, fy=-50, wb=0, wr=0, hat=0, coat=0, rage=0)
PIG, SUIT, SHIRT, RED = '#d07a84', '#d6cfbc', '#8ea2be', '#b8262e'


def norm(q, v):
    q = dict(q); q['coat'] = int(q['coat'] >= 1); return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'notes', 'coins', 'smash', 'locks', 'rush', 'dust', 'smoke', 'fly')}


def P(x, y, d=0): return fig.at(x - 2, y - 2, d)


def inside(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def tube(S, a, b, r0, r1, col):
    """A smooth limb: balls close together (Skin.limb spaces them wide, which shows as rings on white cloth)."""
    a, b = V(a), V(b); n = max(2, int((b - a).length / .5))
    for i in range(n + 1): t = i / n; r = r0 + (r1 - r0) * t; S.blob(a.lerp(b, t), (r, r, r), col)
    return S


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; coat = max(p['coat'], rage); bare = coat >= 1; hot = bare; ct, st = math.cos(p['lean']), math.sin(p['lean'])
    def F(x, y): dx, dy = x, y + 40; return dx * ct - dy * st, -40 + dx * st + dy * ct + p['bob']
    def Hd(x, y): c, s = math.cos(p['hp']), math.sin(p['hp']); dx, dy = x - 14, y + 88; return F(14 + dx * c - dy * s, -88 + dx * s + dy * c)
    def back(v):        # a world point back to body coordinates
        X, Y = v.x + 2, fig.show(v) + 2 - p['bob']; dy = Y + 40; return X * ct + dy * st, -40 - X * st + dy * ct
    linen = fig.cloth(None, rough=.55, wrinkle=.025, scale=.5); shirt = fig.cloth('#e8f2fc', 3., rough=.65, wrinkle=.15, scale=.35); gold = fig.metal('#e8b83a', .2); iron = fig.metal('#50505c', .4); hat = kit.plain('#16161e', .28)
    skin = lambda S, seed: S.build(.45, strands=900, width=.16, seed=seed, length=.35, var=.4)
    cloth = SHIRT if bare else SUIT
    def arm(sx, sy, hx, hy, D, far):
        s = F(sx, sy); h = (hx, hy + p['bob']); ex, ey = bend(*s, *h, 18, 18, 1 if far else -1)[:2]
        A = tube(fig.Skin(), P(*s, D), P(ex, ey, D), 7.5, 6.5, cloth)
        if bare: A.blob(P(ex, ey, D), (6.5, 6.5, 5.5), SHIRT); A.build(.45, mat=shirt, relax=12); L = fig.Skin().limb(P(ex, ey, D), P(*h, D), 5.6, 4.8, PIG).blob(P(*h, D), (5.2, 5, 4.8), PIG); skin(L, 3 + far)
        else:
            tube(A, P(ex, ey, D), P(*h, D), 6, 5, SUIT); A.build(.45, mat=linen, relax=12); c = (ex + (h[0] - ex) * .82, ey + (h[1] - ey) * .82); cf = fig.Skin().blob(P(*c, D), (5.4, 5.4, 5.4), '#f6f8fc'); cf.build(.4, mat=fig.cloth(None, rough=.6, wrinkle=.1), relax=3)
            L = fig.Skin().blob(P(*h, D), (5.2, 5, 4.8), PIG); skin(L, 3 + far)
    def leg(hx, fx, lift, D):
        h = F(hx, -30); fy = -5 - lift; kx, ky = bend(*h, fx, fy, 14, 14, 1)[:2]
        Lg = tube(tube(fig.Skin(), P(*h, D), P(kx, ky, D), 9, 7.5, cloth), P(kx, ky, D), P(fx, fy, D), 7, 6, cloth); Lg.build(.45, mat=shirt if bare else linen, relax=12)
        Sp = fig.Skin().blob(P(fx + 3, fy + 1, D), (8, 6.5, 4.5), '#f2f2ea'); Sp.build(.4, mat=fig.cloth(None, rough=.7, wrinkle=.15), relax=4)
        sh = [(fx + 1, fy + 3), (fx + 13, fy + 2), (fx + 13, fy + 6), (fx - 3, fy + 6)]; dm = D; kit.prism([(P(x, y, dm).x, P(x, y, dm).z) for x, y in sh], D - 6, D + 6, kit.plain('#0c0c10', .2), 1.2)
    # ---- coat tails, the far arm with the keys, the far leg
    if not bare:
        T = fig.Skin()
        for i in range(37): t = i / 36; T.blob(P(*F(-15 - t * 7, -58 + t * 37), 5), (6 + t * 3.4, 9 - t * 5, 4.5), SUIT)      # flaring out and thinning to the hem
        T.build(.45, mat=linen, relax=20)
    arm(-12, -84, p['fx'], p['fy'], 12, 1)
    k = (p['fx'] - 2, p['fy'] + p['bob'] + 6); R = fig.Skin().chain([P(k[0] + math.cos(a) * 6, k[1] + math.sin(a) * 6, 14) for a in [j / 16 * math.tau for j in range(17)]], [.8] * 17, '#e8b83a'); R.build(.25, mat=gold, relax=2)
    for j in range(7): a = j * .9 + math.pi * .3; b = (k[0] + math.cos(a) * 6, k[1] + math.sin(a) * 6); t = (b[0] + math.cos(a) * 7, b[1] + math.sin(a) * 7); kit.cyl(P(*b, 14), P(*t, 14), .9, .7, gold if j % 2 else iron, 8); kit.ball(P(*t, 14), 1.3, gold if j % 2 else iron, 2)
    leg(-8, p['rx'], p['ry'], 8)
    # ---- the body: vast and round, the coat over it, the waistcoat, the belly between
    B = fig.Skin(); B.blob(P(*F(2, -60)), (27, 22, 29), cloth)
    WC = [(4, -86), (22, -82), (28, -56), (22, -38), (6, -36)]; LAP = [(2, -90), (12, -86), (8, -64), (0, -70)]
    B.paint(lambda v: 1. if v.y < 0 and inside(back(v), WC) else 0., 0, SHIRT if bare else RED)
    if not bare: B.paint(lambda v: 1. if v.y < -10 and inside(back(v), LAP) else 0., 0, '#d4d0c2')
    B.build(.5, mat=shirt if bare else linen, relax=10)
    Bl = fig.Skin().blob(P(*F(16, -52), -6), (15, 15, 15), PIG); skin(Bl, 5); kit.ball(P(*F(22, -50), -20.6), (1, .4, .7), kit.plain('#5a2030', .7), 2)
    if bare:
        for x in (8, 20): a, b = F(x, -86), F(x + 4, -34); kit.cyl(P(*a, -21), P(*b, -21), 1.6, 1.6, kit.painted(RED, 0, .3, .4), 10)
    else:
        for j in range(3): kit.ball(P(*F(10 + j * 2, -80 + j * 8), -21.5), 1.3, gold, 2)
    for j in range(13): t = j / 12; a = F(4 + t * 24, -62 + math.sin(t * math.pi) * 9); kit.ball(P(*a, -21.4 + 6 * math.sin(t * math.pi)), .7, gold, 1)
    kit.cyl(P(*F(28, -62), -19), P(*F(28, -62), -20.5), 2.6, 2.6, gold, 20, .3)
    Cr = fig.Skin().blob(P(*F(15, -86), -12), (5, 3, 4.5), RED).blob(P(*F(15, -80), -13), (3.2, 2.4, 4), RED); Cr.build(.35, mat=fig.cloth(None, rough=.4, wrinkle=.2, gloss=.6), relax=3); kit.ball(P(*F(15, -84), -15.8), .8, gold, 2)
    # ---- the head: big, pink, jowly; floppy ears, a broad snout
    H = fig.Skin(); H.blob(P(*Hd(14, -98)), (17, 14, 15), PIG).blob(P(*Hd(20, -88), -3), (13, 11, 8), PIG).blob(P(*Hd(30, -96), -2), (8, 7, 7.5), PIG).blob(P(*Hd(37, -97), -2), (2.6, 5.2, 5.2), '#e0909a')
    rot = lambda a: Matrix.Rotation(a, 3, 'Y')
    H.blob(P(*Hd(-2, -108), 8), (6, 1.6, 4), PIG, rot=rot(.8)); H.blob(P(*Hd(4, -114), -10), (6, 1.6, 4.4), PIG, rot=rot(.9))
    skin(H, 7)
    for dy in (-2, 2): kit.ball(P(*Hd(39.5, -97 + dy), -2), (.6, .9, 1.1), kit.plain('#3a0e18', .8), 2)
    m = Hd(28, -88); jw = round(p['jaw'] * 5)
    fig.mark(P(*m, -14), dict(rows=['o' * 10] * (jw + 1), pal=dict(o='3a0a12')), -1, jw / 2) if jw else fig.mark(P(*m, -14), dict(rows=['MMM.......', '...MMMMMMM', '...lllll..'], pal=dict(M='3a0a12', l='7e3242')), -2, 0)
    c0 = (m[0] + 3, m[1] + 1); c1 = (m[0] + 13, m[1] + 4 - jw * .5); kit.cyl(P(*c0, -12), P(*c1, -12), 1.7, 1.7, kit.painted('#5c341e', 0, .4, .6), 12, .3); kit.ball(P(c1[0] + .8, c1[1], -12), (.9, 1.6, 1.6), kit.glow('#ff7a2a', 3), 2)
    # eyes pixel by pixel: heavy brows, little white eyes, hard pupils; red in phase two
    n = Hd(24, -104); f = Hd(15, -105); pal = dict(L='2a0c14', B='4a1220', W='f4ecdc', p='ff3a3a' if hot else '140a10', s='ffffff')
    fig.mark(P(*n, -16), dict(rows=['BBB.....', 'BBBBBB..', '...BBBBB', '......BB', '.LLLLLL.', '..WWpp..' if hot else '..WWsp..', '..WWpp..', '..WWWW..'], pal=pal), 0, -2)
    fig.mark(P(*f, -14), dict(rows=['BBB...', '...BB.', '.....B', '.LLLL.', '..WWp.', '..WWp.'], pal=pal), 0, -2)
    # the monocle on the near eye, a chain down to the waistcoat
    mc = P(n[0] - .5, n[1] + .5, -17); ring = kit.cyl(mc + V((0, .3, 0)), mc - V((0, .3, 0)), 5.3, 5.3, gold, 32, .2); kit.cut(ring, kit.cyl(mc + V((0, 1, 0)), mc - V((0, 1, 0)), 4.1, 4.1, gold, 32)); kit.cyl(mc + V((0, .1, 0)), mc - V((0, .1, 0)), 4.2, 4.2, kit.glass('#c8e4f4'), 32)
    for j in range(0, 12, 2): kit.ball(P(n[0] - 5 - j * .55, n[1] + 5 + j, -16 + j * .4), .6, gold, 1)
    # ---- the top hat: tall, black, a gold band (red in phase two); it jumps when he shouts and sits askew in phase two
    tilt = (-.25 if rage else 0) - p['hat'] * .15; lift = p['hat'] * 4 + 4
    def Ht(x, y): c, s = math.cos(tilt), math.sin(tilt); dx, dy = x - 12, y + 112; return Hd(12 + dx * c - dy * s, -112 - lift + dx * s + dy * c)
    ax = (V(P(*Ht(12, -136))) - V(P(*Ht(12, -110)))).normalized(); base = P(*Ht(12, -110)); top = P(*Ht(12, -136))
    kit.cyl(base - ax * .2, base + ax * 1.6, 16, 15.5, hat, 40, .8); kit.cyl(base + ax * 1.4, top, 10, 10.6, hat, 36, .6); kit.cyl(base + ax * 3, base + ax * 7, 10.3, 10.4, gold if not hot else kit.painted(RED, 0, .3, .5), 36, .2)
    leg(10, p['lx'], p['ly'], -8)
    # ---- the cane: dark wood with a gold knob, or a hot iron rod; a wrecking ball on a chain
    hand = (p['nx'], p['ny'] + p['bob']); cd = (math.sin(p['ca']), math.cos(p['ca'])); tip = (hand[0] + cd[0] * 40, hand[1] + cd[1] * 40); knob = (hand[0] - cd[0] * 7, hand[1] - cd[1] * 7)
    kit.cyl(P(*knob, -16), P(*tip, -16), 3.2 if hot else 2.2, 2.8 if hot else 1.8, iron if hot else kit.painted('#5c341e', 0, .3, .35), 16, .3); kit.ball(P(*knob, -16), 3.6, gold, 3)
    if p['wr'] > 0:
        L = 30 * p['wr']; b = (tip[0] + math.cos(p['wb']) * L, tip[1] + math.sin(p['wb']) * L); kk = 0
        while kk < L: x, y = tip[0] + math.cos(p['wb']) * kk, tip[1] + math.sin(p['wb']) * kk; kit.ball(P(x, y, -16), (1.1, 1.1, 1.1), iron, 1); kk += 2.4
        kit.ball(P(*b, -16), 9, iron, 4)
    arm(14, -84, p['nx'], p['ny'], -18, 0)

