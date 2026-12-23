"""Madame Nine, the Fortune Teller: a ghostly cat seated on a trail of mist, nine bushy tails fanned out behind her, a
velvet shawl with a gold fringe, a velvet collar with a bell, a crystal ball between her paws. Her head is a hand-drawn
pixel stamp laid over the render at run time (gfx/boss_madamenine fx), so the face never changes. Joints as in the game."""
import math
import kit, fig
from fig import V, bend
BASE = dict(bob=0, lean=0, hem=0, nx=16, ny=-66, fx=26, fy=-70, bx=22, by=-60, ball=1, tf=1, tl=0, tw=0, rage=0)


def norm(q, v): return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'hp', 'jaw', 'glow', 'fade', 'claw', 'wave', 'ring', 'lives', 'curse', 'seance', 'veil', 'blaze')}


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
    arm(8, -90, p['nx'], p['ny'], -12, 0)
    fig.EMIT = 0
