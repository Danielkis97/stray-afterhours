"""Mother Moth, the Lamp Eater: she hangs in the air facing you, plum and gold wings spread on both sides with an eyespot
on each, a snow-white ruff, feathered antennae like a crown, clawed forelegs, and the street lamps she has eaten glowing
through her belly. Joints as in gfx/boss_mothmother; poses from the game."""
import math, random
import bpy, bmesh
import kit, fig
from fig import V
from pigeonqueen import blade
BASE = dict(bob=0, lean=0, wa=.9, wb=.7, ws=1, cu=0, ant=0, eye=0, rage=0)
S, C, CY, SW = 1.32, (0, -84), -76, 1.24      # SW: the wings' own size
def soft(pts, n=4):
    """A closed curve through all the points: wings have no corners."""
    out = []; m = len(pts)
    for i in range(m):
        a, b, c, d = pts[i - 1], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out
# The fore wing ends in a small hook and its rim swings in below it; the hind wing is round and runs out in a short tail.
FORE = soft([(0, -3), (14, -7.6), (28, -10.6), (42, -12.4), (54, -13.4), (61.5, -12.6), (62, -8.6), (58.6, -3), (58, 3), (54.5, 8.6), (47, 11.8), (39, 12.4), (31, 15.6), (20, 16.4), (10, 13.8), (3, 9)])
HIND = soft([(0, 3), (13, 3.6), (25, 6.6), (32.6, 13), (35, 21), (32.4, 27.6), (28, 31), (25.6, 36.4), (21, 37), (18.6, 32.4), (12, 29.6), (5.6, 23), (1.6, 13)])


def norm(q, v): return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'ring', 'lance', 'gust', 'moon', 'fall', 'swarm', 'rays', 'scales', 'lamp')}


def inside(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c


def edge(p, poly):
    def seg(a, b):
        ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay; t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy))); return math.hypot(p[0] - ax - dx * t, p[1] - ay - dy * t)
    return min(seg(a, b) for a, b in zip(poly, poly[1:] + poly[:1]))


def mixc(a, b, t): a, b = fig.lin(a), fig.lin(b); return a.lerp(b, max(0, min(1, t)))


def spot(u, v, cu, cv, r, eye, up):
    d = math.hypot(u - cu, v - cv)
    if d > r: return None
    if eye > .3:
        o = min(1, (eye - .3) / .7)
        if d > r - .9: return fig.lin('#e8d8b0')
        if d > r - 1.8: return fig.lin('#ffd25c')
        a = (u - cu) * up[0] + (v - cv) * up[1]; b = (u - cu) * up[1] - (v - cv) * up[0]
        if abs(b) < .55 and abs(a) < max(.6, (r - 2.2) * o): return fig.lin('#16080a')
        if math.hypot(u - cu + 1, v - cv + 1) < .7: return fig.lin('#fff6d0')
        return mixc('#ff7a1a', '#ffb03a', (r - 1.8 - d) / r)
    if d > r - .9: return fig.lin('#e8d8b0')
    if d > r - 1.8: return fig.lin('#e8b83a')
    if d > r - 2.8: return fig.lin('#6ad8ff') if -2.9 < math.atan2(v - cv, u - cu) < -.9 else fig.lin('#16121f')
    return fig.lin('#fff6e0') if math.hypot(u - cu + .8, v - cv + .8) < .6 else mixc('#3a2a6a', '#7a5ad0', d / r)


def fore(u, v, eye, up):
    s = spot(u, v, 36, 2, 5, eye, up)
    if s: return s
    c = mixc('#4a1e3e', '#a04a5e', (u - 6) / 16) if u < 22 else mixc('#a04a5e', '#d8824e', (u - 22) / 34)
    t = (v + 11) / 26; u0 = 44 - 16 * t; z = (abs(((v + 11) / 1.35) % 2 - 1) - .5) * 3.2
    if 0 <= t <= 1:
        if abs(u - u0 - z) < .7: c = fig.lin('#f2e8cc')
        elif 0 < u - u0 - z < 5.5: c = c * .72
        elif -6 < u - u0 - z < 0: c = mixc('#6a2a4a', '#a04a5e', (u0 + z - u) / 6)
    for a, b in (((11, -3.6), (56, -10)), ((12, -1.8), (60, -1)), ((10, .6), (48, 11)), ((6, 1.2), (30, 14))):
        dx, dy = b[0] - a[0], b[1] - a[1]; k = max(0, min(1, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.hypot(u - a[0] - dx * k, v - a[1] - dy * k) < .38: c = c * .62
    e = edge((u, v), FORE)
    if e < 2.2 and u > 30: c = fig.lin('#e8dcbc') if e < 1.1 else c * .8
    if math.hypot(u - 56, v + 8) < 3.4: c = mixc('#f2e8cc', c, math.hypot(u - 56, v + 8) / 3.4)
    return c


def hind(u, v, eye, up):
    s = spot(u, v, 20, 20, 8, eye, up)
    if s: return s
    c = mixc('#7a2a3a', '#f09a4a', (u + v) / 44); t = (u - 4) / 26
    if 0 <= t <= 1 and abs(v - 8 - math.sin(t * math.pi) * 18) < 1.1: c = c * .66
    if edge((u, v), HIND) < 1.5 and u + v > 26: c = fig.lin('#e6c8a0')
    return c


def wingmat():
    key = ('wing',)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('wing'); a = g.n('ShaderNodeAttribute', attribute_name='col').outputs['Color']; n = g.noise(1.6, 4, .7); g.set('Base Color', g.mix(g.mul(n, .1), a, (.05, .02, .04))); g.set('Roughness', .82); g.set('Sheen Weight', .6); g.set('Sheen Roughness', .4); g.bump(g.noise(2.4, 3, .6), .25, 1.)
    kit.MATS[key] = g.m; return g.m


def sheet(poly, colf, W, eye, up):
    us = [p[0] for p in poly]; vs = [p[1] for p in poly]; st = .5; bm = bmesh.new(); col = bm.verts.layers.float_color.new('col'); G = {}
    nu, nv = int((max(us) - min(us)) / st) + 2, int((max(vs) - min(vs)) / st) + 2
    for i in range(nu):
        for j in range(nv):
            u, v = min(us) + i * st, min(vs) + j * st
            if inside((u, v), poly) or edge((u, v), poly) < st * .75: q = bm.verts.new(W(u, v)); q[col] = (*colf(u, v, eye, up), 1); G[i, j] = q
    for i in range(nu - 1):
        for j in range(nv - 1):
            q = [G.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            if all(q) and inside((min(us) + (i + .5) * st, min(vs) + (j + .5) * st), poly): bm.faces.new(q)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    o = kit.obj('wing', bm, wingmat(), smooth=True); o.modifiers.new('t', 'SOLIDIFY').thickness = .25; return o


def reach(root, a, s):
    """How far a wing may stretch before it leaves the picture (the same rule as in the game's effects)."""
    c = math.cos(a); up = (root[1] + 164 - 13.2 * SW * math.sin(a)) / (61 * SW * c) if c > .05 else 9; return max(.5, min(s, up, 1.12 if math.sin(a) > .9 else 9))


def build(pose):
    fig.GRIME = .15; p = {**BASE, **pose}; rage = p['rage']; eye = max(p['eye'], rage); ct, st = math.cos(p['lean']), math.sin(p['lean']); rot = __import__('mathutils').Matrix.Rotation
    def F(x, y): dx, dy = (x - C[0]) * S, (y - C[1]) * S; return C[0] + dx * ct - dy * st, CY + dx * st + dy * ct + p['bob']
    def q(x, y, d=0): a, b = F(x, y); return fig.at(a + 2, b - 4, d)
    def wing(sd, a, D):      # sd -1: the wing on the left of the picture, 1: its mirror
        a = max(a, .1); r = F(sd * 6, -92); s = reach(r, a, p['ws']); d = (sd * math.sin(a), -math.cos(a)); n = (-sd * d[1] * -1, sd * d[0] * -1); n = (sd * math.cos(a), math.sin(a)); deep = math.sqrt(max(0, 1 - min(1, s) ** 2))
        W = lambda u, v: fig.at(r[0] + 2 + (d[0] * u * s + n[0] * v) * SW, r[1] - 4 + (d[1] * u * s + n[1] * v) * SW, D + u * deep * SW * .5 + abs(v) * .1)
        up = (d[1], n[1]); sheet(HIND, hind, lambda u, v: W(u, v) + V((0, 1.4, 0)), eye, up); sheet(FORE, fore, W, eye, up)
        E = fig.Skin().chain([W(0, -2.6), W(20, -8), W(40, -12), W(60, -13)], [3, 2.4, 1.8, .8], '#ffc85a'); E.build(.4, mat=fig.metal('#ffc85a', .35), relax=1)
    wing(1, p['wb'], 13); wing(-1, p['wa'], 10)
    # legs: two pairs hanging, the first pair held in front of her like arms, with claws
    horn = kit.plain('#3a1a34', .35); gold = fig.metal('#ffcc50', .25)
    for sd in (-1, 1):
        for k in (0, 1): a, b, c = q(sd * 5, -76, -4), q(sd * (15 + k * 3), -72 + k * 9, -8), q(sd * (9 + k * 4), -56 + k * 8, -10); kit.cyl(a, b, 1.9, 1.7, horn, 10); kit.ball(b, 2.1, horn, 2); kit.cyl(b, c, 1.6, .4, horn, 10)
        a, b, c = q(sd * 9, -86, -12), q(sd * 21, -76, -18), q(sd * 13 + 3, -66 - 4 * (1 - p['cu']), -26); L = fig.Skin().limb(a, b, 3.4, 2.8, '#5a2a4c', .8); L.build(.5, 500, .6, seed=30 + sd, var=.2); kit.cyl(b, c, 2.6, 1.8, horn, 12); kit.cyl(b.lerp(c, .4), b.lerp(c, .56), 2.7, 2.6, gold, 14)
        for j in (-1, 0, 1): kit.cyl(c, c + V((sd * j * 2.4 - sd * 1.2, -3, -6 + abs(j))), 1.4, .2, horn, 8)
    # belly: glass segments full of lamp light, dark furred rings between them
    segs = []
    for i in range(6): t = i / 5; ang = 2. - p['cu'] * .9 * t; r = 8 + i * 6.4; segs.append((-6 + math.cos(ang) * r * .9 - 2 + 4 * (1 - t), -78 + math.sin(ang) * r))
    for i, (x, y) in enumerate(segs): kit.ball(q(x, y, -3), ((10.6 - i * 1.5) * S, (9.4 - i * 1.3) * S, (6.6 - i * .5) * S), kit.glow(('#ff9a2a', '#ffb83a', '#ffd05a')[min(2, abs(i - 2))], .85), 4)
    R = fig.Skin()
    for i in range(1, 6):
        (x0, y0), (x1, y1) = segs[i - 1], segs[i]; m = V(q((x0 + x1) / 2, (y0 + y1) / 2, -3)); w = (10.4 - i * 1.45) * S; ax = (q(x1, y1) - q(x0, y0)).normalized(); o = ax.cross(V((0, 1, 0))).normalized(); u = ax.cross(o)
        for k in range(16): a = k / 16 * math.tau; R.blob(m + o * math.cos(a) * w + u * math.sin(a) * w * .92, (2.5, 2.5, 2.1), '#5a2246', .7)
    R.build(.55, 1500, .6, seed=6, var=.2); (x, y) = segs[-1]; kit.ball(q(x, y + 4, -3), 2.6, gold, 2)
    # thorax and the ruff, white as snow
    T = fig.Skin(); T.blob(q(0, -84, 1), (14 * S, 11 * S, 12 * S), '#8a4a5e', 1.6); T.build(.8, 2600, .7, seed=5, var=.2)
    G = fig.Skin()
    for row, (rx, ry, y0, d, n) in enumerate(((17, 9, -88, -12, 15), (13, 7, -91, -17, 12))):
        for k in range(n): a = math.pi * (-.12 + 1.24 * k / (n - 1)); G.blob(q(math.cos(a) * rx, y0 + math.sin(a) * ry, d - math.sin(a) * 4), (6.4 * S - row, 5.8 * S, 6.4 * S - row), '#fff8f4' if row else '#eee0ee', 2.6, (math.cos(a), -.3, -math.sin(a) * 1.2))
    for sd in (-1, 1): G.blob(q(sd * 17, -95, -4), (8 * S, 6 * S, 6 * S), '#fff8f4', 3, (sd, 0, .5))
    G.build(.8, 6400, .7, seed=7, var=.18, length=1.1); kit.ball(q(0, -79, -28), 3.4, kit.glow('#7af0ff', .9), 3); kit.cyl(q(0, -79, -25), q(0, -79, -27.6), 4.6, 4.4, gold, 24, .3)
    # the head: small and pale, all eyes
    c = q(2, -102, -16); yaw = rot(math.radians(16), 3, 'Z'); tl = rot(p['lean'] + p['ant'] * .15, 3, 'Y'); H = lambda x, y, z: c + tl @ (yaw @ V((x, y, z)))
    K = fig.Skin(); K.blob(H(0, 0, 0), (13, 11.5, 12), '#f0c8b0', .5).blob(H(0, -7, -7), (6, 6, 5.6), '#f8dcc8', .3).blob(H(0, 2, 7), (12, 9, 7), '#8a4a5e', 1.4, (0, .3, 1)); K.build(.55, 1500, .6, seed=9, var=.15)
    for sd in (-1, 1):
        e = H(sd * 8.4, -7, .6); kit.ball(e, (6.8, 5, 7.8), kit.painted('#3a1450' if not rage else '#7a1410', 0, .1, .08, coat=1., wear=0), 4); f = H(sd * 8.8, -13, 0)
        fig.mark(f, dict(rows=['.ww....', 'wWw....', '.w...a.', '....aAa', '.a.aAYa', '..aAYa.', '...aa..'], pal=dict(w='c8a8ff', W='ffffff', a='ff7a2a', A='ffb43a', Y='fff0a0')) if not rage else dict(rows=['..ooo..', '.oykyo.', 'oyWkYyo', 'oyYkYyo', 'oyYkYyo', '.oykyo.', '..ooo..'], pal=dict(o='ff4a1a', y='ff9a2a', Y='ffd05a', W='ffffff', k='2a0408')))
        kit.cyl(H(sd * 3, -12, -9), H(sd * 1.2, -13.5, -14), 1.7, .3, horn, 10)      # jaws
        # antennae: feathers, wide and swept like a crown
        x, z = sd * 5, 10; a = math.pi / 2 - sd * (.42 + p['ant'] * .3); pts = []
        for j in range(33): pts.append(H(x, -2 + j * .1, z)); a -= sd * .024; x += math.cos(a) * 1.12; z += math.sin(a) * 1.12
        A = fig.Skin().chain(pts[::3], [1.3] * len(pts[::3]), '#ffcc50'); A.build(.35, mat=gold, relax=1)
        for j in range(3, 32, 2):
            L = 2 + math.sin(j / 32 * math.pi) * 7.4; dv = (pts[min(j + 1, 32)] - pts[j]).normalized(); side = dv.cross(V((0, 1, 0))).normalized()
            for g in (1, -1): blade(pts[j], pts[j] + (side * g * .8 + dv * .6).normalized() * L, 1.05, V((0, -1, 0)), lambda t: '#f8d8c0' if t > .5 else '#c86a6a', 0, 0, j)
    n = 5
    for k in range(n): a = (k - 2) * .42; kit.cyl(H(math.sin(a) * 9, -8, 7.4 + math.cos(a) * 2.6), H(math.sin(a) * 12.4, -9, 9 + math.cos(a) * (9 if k == 2 else 6.4)), 1.7, .3, gold, 10); kit.ball(H(math.sin(a) * 9, -9.4, 7.6 + math.cos(a) * 2.6), 1.6, kit.glow('#7af0ff' if not rage else '#ff5a3a', .9), 2)      # a crown
    fig.tidy()
