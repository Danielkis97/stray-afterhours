"""Madame Nine, the Fortune Teller: a ghostly cat seated on a trail of mist, nine bushy tails fanned out behind her, a
velvet shawl with a gold fringe, a velvet collar with a bell, a crystal ball between her paws. A plum scarf over the back of
the head with gold coins on the brow, a stone between the eyes; in phase two the scarf has burned away and the face is
lit from inside. Flames, waves and sigils are laid over the render at run time (gfx/boss_madamenine fx). Joints as in the game."""
import math
import bpy
from mathutils import Matrix
import kit, fig
from fig import V, bend
BASE = dict(bob=0, lean=0, hem=0, nx=16, ny=-66, fx=26, fy=-70, bx=22, by=-60, ball=1, tf=1, tl=0, tw=0, hp=0, jaw=0, scarf=1, hot=0, shut=0, rage=0)
named = True


def norm(q, v, n):
    o = {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'glow', 'fade', 'claw', 'wave', 'ring', 'lives', 'curse', 'seance', 'veil', 'blaze')}
    o['jaw'] = round(q['jaw'] * 2) / 2; o['hp'] = round(q['hp'], 2); shift = n.startswith('shift')      # phase one starts the change with the scarf on, the fire takes it
    o['scarf'] = int((q['veil'] < .5) if shift else not v); o['hot'] = int(q['blaze'] > .5 or (v and not shift)); o['shut'] = int(n == 'idle6'); return o


def inside(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def edge(p, poly):
    def seg(a, b):
        ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay; t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy))); return math.hypot(p[0] - ax - dx * t, p[1] - ay - dy * t)
    return min(seg(a, b) for a, b in zip(poly, poly[1:] + poly[:1]))


def P(x, y, d=0): return fig.at(x, y - 6, d)


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; ct, st = math.cos(p['lean']), math.sin(p['lean'])
    SP, SP2, PALE = ('#4870c8', '#2c4c9c', '#b8d4f4') if rage else ('#7a74c4', '#56509e', '#d0ccf0')
    def F(x, y): dx, dy = x, y + 50; return dx * ct - dy * st, -50 + dx * st + dy * ct + p['bob']
    def Q(x, y, d=0): return P(*F(x, y), d)
    fig.EMIT = .22      # she is a ghost: the fur gives off a little of its own light
    # ---- nine tails fanned out behind her, bushy, pale at the tips
    T = fig.Skin()
    for k in (0, 8, 1, 7, 2, 6, 3, 5, 4):
        a = -2.3 + (k - 4) * .2 * p['tf'] - p['tl'] * .3; L = 54 + (4 - abs(k - 4)) * 3; n = 36; x, y = F(-10, -56); d = 6 + (k - 4) * 1.6 + (5 if k % 2 else 0); pts = []
        for i in range(n + 1):
            t = i / n; a += (math.sin(p['tw'] + k * .8 + t * 4) * .03 + (.022 if t > .45 else -.012)) * (-1 if k < 4 else 1) * (0 if k == 4 else 1)
            pts.append((x, y, 2.6 + 3.4 * math.sin(math.pi * t ** .75), t)); x += math.cos(a) * L / n; y += math.sin(a) * L / n
        for (x0, y0, r0, t0), (x1, y1, r1, t1) in zip(pts[4::2], pts[6::2]):
            col = fig.lin(SP).lerp(fig.lin(PALE), max(0, min(1, (t0 - .62) / .3))); T.limb(P(x0, y0, d), P(x1, y1, d), r0 * .64, r1 * .64, col, 1.7)
    T.build(.4, strands=17000, width=.38, seed=3, length=1., var=.5)
    # ---- the mist trail she floats on
    M = fig.Skin()
    for i in range(0, 35, 2):
        t = i / 34; x, y = F(-1 - t * t * 16 - p['hem'] * t * 12 + math.sin(t * 5) * 2 * t, -52 + t * 44 - t * t * 8); r = 15 * (1 - t) ** 1.3 + .8
        M.blob(P(x, y, 0), (r, r * .9, r * .8), fig.lin(SP2).lerp(fig.lin(SP), t), 2.6)
    M.build(.6, strands=7000, width=.5, seed=4, length=1.3, var=.6)
    gold = fig.metal('#e8b83a', .22); velvet = fig.cloth(None, rough=.45, wrinkle=.25, scale=.2, gloss=.5)
    def arm(sx, sy, hx, hy, D, far):
        s = F(sx, sy); h = F(hx, hy); ex, ey = bend(*s, *h, 19, 19, 1)[:2]; A = fig.Skin(); A.limb(P(*s, D), P(ex, ey, D), 4.4, 3.6, SP, 1.4).limb(P(ex, ey, D), P(*h, D), 3.5, 3.1, SP, 1.4).blob(P(*h, D), (4.4, 3.8, 3.8), PALE, 1.2); A.build(.4, strands=1600, width=.36, seed=7 + far, length=.8)
        b = (ex + (h[0] - ex) * .7, ey + (h[1] - ey) * .7); u = V((h[0] - ex, 0, -(h[1] - ey))).normalized() * .9; c = P(*b, D); kit.cyl(c - u, c + u, 4.1, 4.1, gold, 24, .4)
    arm(-2, -94, p['fx'], p['fy'], 8, 1)
    # ---- the body: a slender seated cat, the pale ruff down the front
    B = fig.Skin(); B.blob(Q(0, -62), (16, 13, 15), SP, 1.6)
    for i in range(9): t = i / 8; B.blob(Q(1 + t * 6, -66 - t * 26), (13 - t * 2.5, 11 - t * 2, 12), SP, 1.6)
    for i in range(7): t = i / 6; B.blob(Q(10 + t * 4, -72 - t * 22, -5), (6 + t * 2, 6, 7), PALE, 2.2)
    B.blob(Q(-8, -84), (8, 11.5, 12), SP, 1.4)      # the hump of the back under the shawl
    # the shawl: the painter's outline, worn on both sides, a short velvet pile instead of fur
    SH = [(-10, -102), (6, -101), (2, -86), (-12, -64), (-15, -80)]
    def shawl(v):
        x, y = v.x, fig.show(v) + 6; y -= p['bob']; dx, dy = x, y + 50; bx, by = dx * ct + dy * st, -50 - dx * st + dy * ct
        if inside((bx, by), SH): return 1.
        return max(0., 1 - edge((bx, by), SH) / 1.5)
    B.paint(shawl, 0, '#4a205e', fur=.22)
    B.build(.5, strands=9000, width=.4, seed=5, length=1., var=.5)
    # ---- the shawl over the shoulders and down the back to a point, a gold fringe on its lower edge
    for (a, b) in (((3, -88), (-12, -66)), ((-12, -66), (-16, -80))):
        for k in range(10): t = k / 9; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; c = Q(x, y, -13.6); kit.cyl(c, c + V((-.4, 0, -3.2)), .45, .3, gold, 6)
    R = fig.Skin().chain([Q(7 + math.cos(a) * 9.5, -100 + math.sin(a) * 1.2, math.sin(a) * 9) for a in [j / 12 * math.tau for j in range(13)]], [2.3] * 13, '#9c223c'); R.build(.35, mat=velvet, relax=3)
    kit.ball(Q(15, -96, -8), 3, gold, 3)
    # ---- the crystal ball and its little gold stand
    if p['ball'] > .05:
        c = Q(p['bx'], p['by'], -12); r = 9 * p['ball']; kit.ball(c, r, kit.glass('#3a86ae', '#5ad87a' if not rage else '#5af0ff', .5), 4); kit.ball(c, r * .45, kit.glow('#c8ff6a' if not rage else '#c8f4ff', 1.6), 3)
        if -72 < p['by'] < -50: kit.cyl(c + V((-6, 0, -r * .95)), c + V((6, 0, -r * .95)), 2, 2, gold, 16, .4)
    n0 = set(bpy.data.objects); m0 = len(fig.MARKS); hx, hy = F(12, -113); C = head(p, hx, hy, SP, SP2, PALE, gold); fig.grown(C, 1.28, n0, m0)
    arm(8, -90, p['nx'], p['ny'], -14, 0); fig.tidy()
    fig.EMIT = 0


def head(p, X, Y, SP, SP2, PALE, gold):
    """In its own axes (a forwards, b towards the viewer's side, c up); she looks half at the viewer and nods with hp."""
    yaw = math.radians(63); n = -p['hp'] * .8 - p['lean'] * .5; f0, s = V((math.cos(yaw), -math.sin(yaw), 0)), V((-math.sin(yaw), -math.cos(yaw), 0)); up = V((0, 0, 1)); f, u = f0 * math.cos(n) + up * math.sin(n), up * math.cos(n) - f0 * math.sin(n)
    M = Matrix((f, s, u)).transposed(); C = P(X, Y, -10); H = lambda a, b, c: C + f * a + s * b + u * c; op = [0, 3.2, 6.4][int(p['jaw'] * 2 + .01)] if p['jaw'] <= 1 else 6.4; hot = p['hot']; INK = '#2a2654' if not p['rage'] else '#14224e'
    S = fig.Skin(); S.blob(H(-1, 0, 1.4), (12, 13, 11.6), SP, 1.2, rot=M).blob(H(4, 0, 6), (7.4, 9.4, 5.6), PALE if hot else SP, .8, rot=M)
    for k in (-1, 1):
        S.blob(H(2.6, k * 9, -4.4), (6.4, 5.4, 5.6), PALE, 3.4, s * k * .9 - u * .5, rot=M)      # cheek ruffs, brushed outwards
        S.blob(H(9.8, k * 3.2, -5.2), (3.9, 4, 3.3), PALE, .5, s * k - u * .4, rot=M)                                              # the two pads of the muzzle
        a, b = H(-1, k * 7.2, 8.4), H(-2.6, k * 13.4, 25.6); m = a.lerp(b, .5); S.limb(a, m, 6, 3.9, SP, 1).limb(m, b, 3.9, .55, SP, .8)
        q = a.lerp(b, .46) + f * 4.6 - s * k * .5; S.paint(q, (3.6, 3.8, 8), '#f090b8', .3, .35)
        S.paint(H(9.6, k * 5.4, 1.6), (4.6, 4.4, 3.6), INK, .55, .2)                                                                    # dark round the eyes: painted lids
    S.limb(H(10.4, 0, 3.6), H(12, 0, -2.6), 2.7, 2.1, PALE, .4)
    S.blob(H(8.2, 0, -9.4 - op * .8), (4.2, 4.2, 2.6), PALE, .8, rot=M)
    for k in (-1, 0, 1): S.paint(H(6.4, k * 3.1, 9.6), (4, .95, 4.4 - abs(k)), SP2, .3)                                   # three marks on the brow
    S.build(.4, strands=5200, width=.36, seed=9, length=.9, var=.35)
    N = fig.Skin(); N.limb(H(13.8, -1.3, -2.7), H(13.8, 1.3, -2.7), 1.05, 1.05, '#ff8ab8').limb(H(13.9, 0, -2.9), H(13.4, 0, -4.2), 1, .5, '#ff8ab8'); N.build(.25, mat=kit.plain('#ff8ab8', .3), relax=2)
    ink = kit.plain('#1a1030', .8)
    for k in (-1, 1): kit.cyl(H(13.4, 0, -5), H(12.4, k * 3.6, -6.9), .5, .35, ink, 6)                                         # the smile of a cat that knows
    if op:
        kit.ball(H(9.6, 0, -7.6 - op * .45), (3.4, 3.8, .8 + op * .5), kit.plain('#5a0c2c', .5), 3); kit.ball(H(11, 0, -8.2 - op * .62), (2.2, 2.2, .9), kit.plain('#e8607a', .4), 2)
    for k in (-1, 1): kit.cyl(H(12.2, k * 2.6, -6.6), H(12.6, k * 2.7, -9 - op * .25), .85, .15, kit.plain('#ffffff', .3), 8)     # fangs
    for k in (-1, 1):
        for j in range(3): a = H(12, k * 4.4, -4.4 - j * .8); kit.cyl(a, a + s * k * 13 + u * (2.4 - j * 2.6) - f * 3, .36, .16, kit.glow('#f4f0ff', .5), 5)
    if p['scarf']:      # a plum scarf over the back of the head, gold coins along its edge, a stone between the eyes
        K = fig.Skin(); K.blob(H(-4.4, 0, 2.2), (12.6, 14.6, 12.4), '#5a2474', .1, rot=M); K.limb(H(-9, 6, -6), H(-11, 9, -19), 7, 3, '#5a2474', .1).limb(H(-9, -6, -6), H(-10, -9, -17), 7, 3, '#4a205e', .1); K.build(.45, mat=fig.cloth(None, rough=.5, wrinkle=.3, scale=.22, gloss=.4), relax=4)
        pts = [H(-1.4 + 9.6 * math.cos(t), 14 * math.sin(t), 8.4 + 1.2 * math.cos(t)) for t in [(-1 + j / 12) * 1.35 for j in range(25)]]; B = fig.Skin(); B.chain(pts, [1.05] * 25, '#e8b83a'); B.build(.3, mat=gold, relax=2)
        for j in range(2, 23, 2):
            if j != 12: q = pts[j]; o = (q - H(-3, 0, 8)).normalized(); kit.cyl(q + o * .8 - u * 2.4, q + o * 1.5 - u * 2.4, 1.6, 1.6, gold, 12, .2)
        kit.ball(H(10.4, 0, 6.6), (1.9, 2.2, 2.7), kit.glow('#5af0ff', 1.4), 3)
        for k in (-1, 1): kit.ball(H(-.6, k * 13.6, -3.4), 1.9, gold, 2)
    else: kit.ball(H(10.6, 0, 7), (1.4, 1.7, 2.2), kit.glow('#c8faff', 3), 3)
    ring = [H(-1.6, 13.6 + 1.9 * math.cos(t), 17 + 1.9 * math.sin(t)) for t in [j / 10 * math.tau for j in range(11)]]; R = fig.Skin(); R.chain(ring, [.5] * 11, '#e8b83a'); R.build(.22, mat=gold, relax=1)
    pal = dict(k='0c0818', I='a8f04a', L='e4ffa8', W='ffffff', i='4aa82a') if not hot else dict(k='0a1030', I='5af0ff', L='c8faff', W='ffffff', i='2a8aff')
    if p['shut']: near, far = ['k.......', '.k....k.', '..kkkk..'], ['......k', 'k....k.', '.kkkk..']
    else: near, far = ['kk......', '.kkkkkk.', 'kLWkILkk', '.IIkIIk.', '.kiikik.', '..kkkk..'], ['.....kk', '.kkkkk.', 'kLWkIkk', 'kIIkIk.', '.iikik.', '..kkk..']
    fig.mark(H(12.4, 5.6, 1.4), dict(rows=near, pal=pal)); fig.mark(H(12.4, -5.4, 1.4), dict(rows=far, pal=pal)); return C
