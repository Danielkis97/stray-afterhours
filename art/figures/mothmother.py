"""Mother Moth, the Lamp Eater: a giant moth, dusty patterned wings with eyespots, a white ruff, a furry body, glossy
compound eyes, feathery antennae, a lamp glowing through her belly. Joints as in gfx/boss_mothmother; poses from the game."""
import math, random
import bpy, bmesh
import kit, fig
from fig import V
from pigeonqueen import blade
BASE = dict(bob=0, lean=0, wa=.9, wb=.7, ws=1, cu=0, ant=0, eye=0, rage=0)
S, C, CY = 1.32, (0, -84), -76
FORE = [(0, -3), (40, -12), (60, -13), (62, -4), (50, 12), (26, 16), (4, 10)]
HIND = [(0, 3), (26, 8), (34, 20), (28, 32), (12, 30), (2, 16)]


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
    if d > r - 2.8: return fig.lin('#6aa8e8') if -2.9 < math.atan2(v - cv, u - cu) < -.9 else fig.lin('#16121f')
    return fig.lin('#fff6e0') if math.hypot(u - cu + .8, v - cv + .8) < .6 else fig.lin('#c8b08a')


def fore(u, v, eye, up):
    s = spot(u, v, 36, 2, 5, eye, up)
    if s: return s
    c = mixc('#4e3a24', '#9a7a52', (u - 6) / 14) if u < 20 else fig.lin('#9a7a52')
    t = (v + 11) / 26; u0 = 44 - 16 * t; z = (abs(((v + 11) / 1.35) % 2 - 1) - .5) * 3.2
    if 0 <= t <= 1:
        if abs(u - u0 - z) < .7: c = fig.lin('#f2e8cc')
        elif 0 < u - u0 - z < 5.5: c = c * .72
        elif -6 < u - u0 - z < 0: c = mixc('#7a5e3c', '#9a7a52', (u0 + z - u) / 6)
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
    c = mixc('#6a3626', '#c27652', (u + v) / 30); t = (u - 4) / 26
    if 0 <= t <= 1 and abs(v - 8 - math.sin(t * math.pi) * 18) < 1.1: c = c * .66
    if edge((u, v), HIND) < 1.4 and u + v > 26: c = fig.lin('#e6c8a0')
    return c


def wingmat():
    key = ('wing',)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('wing'); a = g.n('ShaderNodeAttribute', attribute_name='col').outputs['Color']; n = g.noise(1.6, 4, .7); g.set('Base Color', g.mix(g.mul(n, .25), a, (.02, .015, .01))); g.set('Roughness', .82); g.set('Sheen Weight', .6); g.set('Sheen Roughness', .4); g.bump(g.noise(2.4, 3, .6), .25, 1.)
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


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; eye = max(p['eye'], rage); ct, st = math.cos(p['lean']), math.sin(p['lean'])
    def F(x, y): dx, dy = (x - C[0]) * S, (y - C[1]) * S; return C[0] + dx * ct - dy * st, CY + dx * st + dy * ct + p['bob']
    def q(x, y, d=0): a, b = F(x, y); return fig.at(a + 2, b - 4, d)
    def wing(rx, ry, a, far):
        d = (-math.sin(a), -math.cos(a)); n = (d[1], -d[0]); s = p['ws'] * (.92 if far else 1); r = F(rx, ry); sg = 1 if far else -1; deep = math.sqrt(max(0, 1 - min(1, s) ** 2)); D = 9 if far else -9
        W = lambda u, v: fig.at(r[0] + 2 + (d[0] * u * s + n[0] * v) * S, r[1] - 4 + (d[1] * u * s + n[1] * v) * S, D + sg * (u * deep * S + abs(v) * .12))
        up = (d[1], n[1]); sheet(HIND, hind, W, eye, up); sheet(FORE, fore, lambda u, v: W(u, v) + V((0, -.5 if not far else .5, 0)), eye, up)      # up: picture-vertical in the wing, for the slit pupils
        B = fig.Skin(); B.limb(W(0, 0), W(14, 1), 3.4, 1.6, '#5e462c', 3); B.build(.4, strands=500, width=.35, seed=11 + far, var=.6)
    wing(-2, -90, p['wb'], True)
    rnd = random.Random(3)
    for k in range(3):      # legs, dangling
        for far in (True, False):
            dz = 6 if far else -6; sx, sy = F(2 + k * 4 - (2 if far else 0), -76); kx, ky = sx + (4 + k * 3) * S, sy + 10 * S; fx, fy = kx + (-2 + k * 2) * S, ky + (12 - k * 2) * S; L = fig.Skin(); L.limb(fig.at(sx + 2, sy - 4, dz * .6), fig.at(kx + 2, ky - 4, dz), 1.9, 1.4, '#8e744c', 2).limb(fig.at(kx + 2, ky - 4, dz), fig.at(fx + 2, fy - 4, dz * 1.1), 1.4, .9, '#5e462c', 2); L.build(.3, strands=260, width=.25, seed=20 + k + far * 3, length=.6)
    # belly: furry segments curling forward, the lamp light in the gaps between them
    segs = []
    for i in range(6): t = i / 5; ang = 2.0 - p['cu'] * .9 * t; r = 8 + i * 6.4; segs.append((-6 + math.cos(ang) * r * .9 - 2, -78 + math.sin(ang) * r))
    B = fig.Skin()
    for i, (x, y) in enumerate(segs): B.blob(q(x, y), ((10.5 - i * 1.2) * S, (9.5 - i * 1) * S, (8 - i * .7) * S), ('#ae9266', '#8e744c')[i % 2], 1.6)
    B.blob(q(0, -84), (13 * S, 12 * S, 12 * S), '#8e744c', 2.4); B.build(.65, strands=6000, width=.45, seed=5, var=.6, length=.8)
    lamp = kit.glow('#ffd25c', 2.6)
    for i in range(1, 6):      # a ring of light in every gap, as wide as the belly there
        (x0, y0), (x1, y1) = segs[i - 1], segs[i]; m = q((x0 + x1) / 2, (y0 + y1) / 2); w = (10.5 - i * 1.2 + .4) * S; ang = math.atan2(y1 - y0, x1 - x0)
        R0 = __import__('mathutils').Matrix.Rotation(-ang, 3, 'Y');
        L = fig.Skin(); L.blob(m, (1.5, w * 1.02, w * .9), '#ffd25c', rot=R0 @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'Y')); L.build(.4, mat=lamp, relax=1)
    R = fig.Skin()
    for k in range(11): a = -2.5 + k * .38; R.blob(q(6 + math.cos(a) * 8, -88 + math.sin(a) * 7, -2 + (k % 3) * 2), (5.6 * S, 5.2 * S, 5 * S), '#fffaf0', 4)
    R.build(.6, strands=5200, width=.5, seed=7, length=1.2, var=.35)
    H = fig.Skin(); H.blob(q(16, -92), (8.5 * S, 8 * S, 7.5 * S), '#ae9266', 1.6); H.build(.5, strands=1800, width=.4, seed=9, var=.5)
    ec = q(20.5, -93, -7); eyem = kit.N('ceye'); eyem.set('Base Color', (.006, .005, .012)); eyem.set('Roughness', .14); eyem.set('Coat Weight', 1.); eyem.set('Coat Roughness', .05); eyem.bump(eyem.noise(3.2, 2, .4), .5, .6); kit.ball(ec, (5.4 * S, 5.6 * S, 6 * S), eyem.m, 4)
    fig.mark(ec + V((0, -5.6 * S, 0)), dict(rows=['.ww.', 'wW..'] if not rage else ['.ooo.', 'oyYyo', '.oyo.'], pal=dict(w='8a80b0', W='f0ecff', o='ff7a1a', y='ffb03a', Y='ffe08a')), -2 if not rage else 1, -3 if not rage else 1)
    pr = fig.Skin().chain([q(21, -85, -6), q(23, -83.5, -6), q(22.5, -81.5, -6), q(20.5, -82, -6), q(21, -84, -6)], [1, .9, .8, .7, .6], '#5e462c'); pr.build(.25, mat=kit.plain('#5e462c', .5), relax=1)
    for k, ox in ((0, 0), (1, -4)):      # feathery antennae
        x, y = F(18 + ox, -98); a = -1.9 + p['ant'] - k * .25; pts = []
        for j in range(31): pts.append(fig.at(x + 2, y - 4, -3 + k * 6)); a += .022; x += math.cos(a); y += math.sin(a)
        A = fig.Skin().chain(pts[::3], [.75] * len(pts[::3]), '#5e462c'); A.build(.25, mat=kit.plain('#5e462c', .5), relax=1); col = '#ccb28a' if not k else '#8e744c'
        for j in range(4, 30, 2):
            L = math.sin(j / 30 * math.pi) * 4.6; dvec = (pts[j + 1] - pts[j]).normalized(); side = dvec.cross(V((0, 1, 0))).normalized()
            for sgn in (1, -1): blade(pts[j], pts[j] + (side * sgn * .8 + dvec * .5).normalized() * L, .45, V((0, -1, 0)), lambda t, c=col: c, 0, 0, j)
    wing(0, -92, p['wa'], False)
