"""Duchess Coo, Queen of the Rooftops: a great pigeon on the wing, barred flight feathers, an iridescent throat, a pink
feather boa, pearls and a society hat. Joints as in gfx/boss_pigeonqueen; the poses come from the game (poses.cjs)."""
import math, random
import bpy, bmesh
import kit, fig
from fig import V
from mathutils import Matrix
BASE = dict(bob=0, tilt=0, hp=0, jaw=0, wa=1.25, wb=1., ws=1, ta=0, ft=0, sx=1, slip=0, ruff=0, rage=0)
GREY, SLATE, LIGHT, PALE, BAR, PINK, ROSE, FOOT, BEAK = '#9496bc', '#5c5c80', '#b4b6d6', '#f6f4ff', '#2a2840', '#ee3f92', '#ff8fc0', '#e2525e', '#f0a83a'
YAW = {1: 0, .6: -53, .45: -63, -1: -180, -.45: -243}      # spinning: the painter squeezes her sideways, here she turns
TAU = math.tau


def norm(q, v): return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'fb', 'gust', 'whirl', 'drop', 'rush', 'dust', 'blaze')}


def P(x, y, d=0): return fig.at(x + 6, y - 8, d)


def rot(x, y, cx, cy, a): c, s = math.cos(a), math.sin(a); return cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c


def plume_mat():
    key = ('plume',)
    if key in kit.MATS: return kit.MATS[key]
    g = kit.N('plume'); a = g.n('ShaderNodeAttribute', attribute_name='col').outputs['Color']; g.set('Base Color', g.mix(g.mul(g.step(g.ao(3), .85, .2), .75), a, (.010, .008, .03))); g.set('Roughness', .5); g.set('Sheen Weight', .35); g.set('Specular IOR Level', .35)
    g.bump(g.noise(1.1, 3, .6), .25, 1.); kit.MATS[key] = g.m; return g.m


def blade(a, b, w, n, cols, curve=.08, notch=0, seed=0):
    """A feather: quill, vane, rounded tip. cols: t -> colour; n: the side it shows; barbs run out from the quill."""
    d = b - a; L = d.length; s = d.cross(n).normalized(); nn = s.cross(d).normalized(); bm = bmesh.new(); col = bm.verts.layers.float_color.new('col'); rows = []; N = max(8, int(L / 1.6)); rnd = random.Random(seed)
    for i in range(N + 1):
        t = i / N; k = min(1, .35 + t * 3) * (1 - max(0, (t - .78) / .22) ** 2.2 * .86); fray = 1 - (rnd.random() < notch) * .25; row = []
        for j in (-1, -.5, 0, .5, 1):
            v = bm.verts.new(a + d * (t - abs(j) * .03) + s * w * k * j * (fray if abs(j) == 1 else 1) - nn * (t * t * L * curve + abs(j) ** 2 * w * .22)); c = fig.lin(cols(t)) * ((1.14, 1.0, 1.35, .96, .84)[int(j * 2 + 2)] * (1 + (.07 if i % 2 else -.07) * (j != 0))); v[col] = (*c, 1); row.append(v)
        rows.append(row)
    for r, q in zip(rows, rows[1:]):
        for j in range(4): bm.faces.new((r[j], r[j + 1], q[j + 1], q[j]))
    o = kit.obj('blade', bm, plume_mat(), smooth=True); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .3; return o


def flight(base): return lambda t: BAR if .44 < t < .55 or .64 < t < .74 or t > .9 else base


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; ruff = max(p['ruff'], rage); slip = max(p['slip'], rage); n0 = set(bpy.data.objects); m0 = len(fig.MARKS)
    def F(x, y): a, b = rot(x, y, 0, -70, p['tilt']); return a, b + p['bob']
    Hd = lambda x, y: F(*rot(x, y, 20, -100, p['hp'])); q = lambda T, x, y, d=0: P(*T(x, y), d)
    # --- body: a deep chest, a pale belly, small feathers all over
    B = fig.Skin(); B.limb(q(F, -15, -68), q(F, 7, -70), 14.5, 20, GREY, 2.6); B.blob(q(F, 12, -74), (14, 15, 16), GREY, 2.4); B.limb(q(F, -15, -68), q(F, -27, -66), 12, 6, SLATE, 2.6)
    B.paint(q(F, 9, -55, -13), 21, PALE, .45); body = B.build(.7, strands=5200, width=.66, seed=3, var=.55); skin = fig.skin(body)
    if ruff > .05:
        rnd = random.Random(6)
        for k in range(46):      # every feather on end
            a = -math.pi * 1.0 + k / 45 * math.pi * 1.55; c, s = math.cos(a), math.sin(a); L = (6 + rnd.random() * 8) * ruff; d = rnd.uniform(-10, 8); r = 1 - abs(d) * .012
            blade(q(F, c * 22 * r, -70 + s * 16 * r, d), q(F, c * (25 + L) * r, -70 + s * (19 + L) * r, d * 1.35 - 1), 2.5, V((0, -1, .15)), lambda t, k=k: (GREY, SLATE, LIGHT)[k % 3] if t < .75 else BAR, 0, 0, k)
    # --- tail fan
    for k in range(7):
        a = math.pi * .86 + (k - 3) * .1 + p['ta'] * .75; L = 33 - abs(k - 3) * 1.8; bx, by = -21, -66 + (k - 3) * 1.1; d = 3 - k * 1.2
        blade(q(F, bx, by, d), q(F, bx + math.cos(a) * L, by - math.sin(a) * L, d - 2), 4.1, V((.1, -1, .3)), lambda t, k=k: BAR if .74 < t < .93 else (LIGHT if k % 2 else GREY), .05, 0, k)
    # --- feet
    for x, d in ((10, 7), (0, -7)):
        f = p['ft']; s = -f if f < 0 else 0; up = f if f > 0 else 0; kx, ky = x + (s * 8 if f < 0 else 2), -44 - up * 3; fx, fy = x + (s * 18 if f < 0 else 5 - f * 3), -40 - (up * 5 if f > 0 else -f * -4); G = fig.Skin().limb(q(F, x, -54, d), q(F, kx, ky, d), 4, 2.5, GREY).limb(q(F, kx, ky, d), q(F, fx, fy, d), 2.3, 1.9, FOOT)
        for tx, ty, td in ((7, -.6, -2.5), (7, 1.6, 2), (4.5, 4, -.5), (-3.5, 1.5, 0)):
            t = q(F, fx + tx * (1.3 if f < 0 else 1), fy + ty, d + td); r = q(F, fx, fy, d); G.limb(r, t, 1.6, 1.15, FOOT); kit.cyl(t, t + (t - r).normalized() * 2.6 + V((0, 0, -.7)), .95, .12, kit.plain('#2c2234', .3), 8)
        G.build(.4, mat=fig.cloth(None, rough=.45, wrinkle=.3, scale=.7, gloss=.3), relax=2)
    neck(q, F, Hd); head(q, Hd, p, rage); finery(q, F, Hd, p, skin, slip)
    wing(F, 2, -86, p['wb'], p['ws'], True, ruff); wing(F, -6, -84, p['wa'], p['ws'], False, ruff)
    yaw = YAW[min(YAW, key=lambda k: abs(k - p['sx']))]
    if yaw:
        c = P(*F(2, -70)); M = Matrix.Translation(c) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Translation(-c)
        for o in bpy.data.objects:
            if o not in n0: o.matrix_world = M @ o.matrix_world
        for i in range(m0, len(fig.MARKS)): fig.MARKS[i] = (M @ fig.MARKS[i][0], *fig.MARKS[i][1:])


def wing(F, sx, sy, a, s, far, ruff):
    """An arm and a fan of flight feathers, the leading one longest; it closes towards straight back (as in the painter)."""
    rnd = random.Random(9 + far); sg = 1 if far else -1; D = 12 * sg; n = 8 if far else 9; back = math.pi / 2 + .25; dr = lambda t: (-math.sin(t), -math.cos(t)); d0 = dr(a); arm = 12 + 14 * min(1, s); ex, ey = sx + d0[0] * arm, sy + d0[1] * arm; gap = back - a; spread = gap * .85 if abs(gap) >= .62 else math.copysign(.62, gap or 1); fwd = 0 if far else max(0, min(1, -a / .9)); spread += (-1.05 - spread) * fwd; spread = spread if abs(spread) > .5 else math.copysign(.5, spread)      # thrown forward, the near wing opens downwards and leaves her face free
    N = V((0, -1, .25)); out = lambda l: D + sg * l * .3
    def row(m, l0, w, depth, col, bars, frac):
        for k in range(m - 1, -1, -1):
            t = k / (m - 1); fa = a + spread * t * frac + (rnd.random() - .5) * .14 * ruff; d = dr(fa); bx, by = ex + (sx - ex) * t * .9, ey + (sy - ey) * t * .9; L = l0 * (1 - t * .48) * s; c = col[k % len(col)]; dd = depth + k * .28
            blade(P(*F(bx, by), out(arm * (1 - t)) + dd), P(*F(bx + d[0] * L, by + d[1] * L), out(arm * (1 - t) + L) + dd), w * (1 - t * .2), N, flight(c) if bars else (lambda t, c=c: c if t < .8 else LIGHT if not far else GREY), .05, .12 * ruff, k)
    dim = far; row(n, 49 if far else 55, 5.2, 0, ('#565678', '#66668a') if dim else (GREY, '#7e7fa4'), True, 1); row(n, 30, 4.6, -1.6, ('#6a6a90', '#5c5c80') if dim else (LIGHT, '#a2a4c8'), False, 1); row(7, 17, 4, -3, ('#74749a',) if dim else ('#9a9cc2', GREY), False, 1)
    A = fig.Skin().limb(P(*F(sx, sy), D), P(*F(ex, ey), out(arm) - 1), 6.2, 4.2, SLATE if dim else GREY, 2.6); A.blob(P(*F(sx, sy), D * .8), (7.5, 5.5, 7), SLATE if dim else GREY, 2.6); A.build(.6, strands=900, width=.6, seed=5, var=.8)


def neck(q, F, Hd):
    a, b = q(F, 12, -80), q(Hd, 21, -103); K = fig.Skin(); cols = ('#7a52d8', '#a24ee0', '#c456e0', '#7a5ee0', '#2f9ab0', '#18b88c', '#20c48e', '#2a9a90')
    for i in range(8): K.limb(a.lerp(b, i / 8), a.lerp(b, (i + 1) / 8), 13 - i * .62, 12.4 - i * .62, cols[i], 2.2)
    K.build(.6, strands=2600, width=.6, seed=8, var=.9)


def head(q, Hd, p, rage):
    H = fig.Skin(); H.blob(q(Hd, 25, -110), (10.8, 9.6, 10.2), GREY, 1.5); H.blob(q(Hd, 20, -104), (7.5, 8, 7), GREY, 1.5); H.paint(q(Hd, 31, -105, -6), 6, LIGHT, .5); H.build(.5, strands=1900, width=.5, seed=2, var=.45)
    j = p['jaw']; K = fig.Skin(); K.limb(q(Hd, 33, -111.4), q(Hd, 43.5, -109.4), 3.4, 1.5, BEAK).limb(q(Hd, 43.5, -109.4), q(Hd, 46.6, -107.4), 1.5, .7, '#c87a24'); K.build(.35, mat=fig.cloth(None, rough=.3, wrinkle=.1, scale=.6, gloss=.5), relax=2)
    L = fig.Skin(); L.limb(q(Hd, 32.5, -106.6 + j), q(Hd, 43 - j, -106.2 + j * 4.4), 2.5, .9, '#d08a2c'); L.build(.35, mat=fig.cloth(None, rough=.3, wrinkle=.1, scale=.6, gloss=.5), relax=2)
    if j > .3: kit.ball(q(Hd, 34, -108 + j * .8), (4, 2.4, 2.2 + j), kit.plain('#7a1830', .5), 2); kit.ball(q(Hd, 38, -107.4 + j * 2), (3.4, 1.3, .9), kit.plain('#f06a84', .35), 2)
    for d in (-2, 2): kit.ball(q(Hd, 34.6, -113.6, d), (3.4, 2.2, 2.3), kit.plain('#fbf6ff', .5), 2)
    O, d, k = ('ff5a9a', 'c02a6a', 'fff0a0') if rage else ('ff8a1a', 'c85a10', '16101c')
    if p['sx'] != -.45:
        rows = ['..rrrrr..', '.rooooor.', 'roWOOOOor', 'roOOkkOor', 'roOOkkOor', 'roOOOOdor', '.rooooor.', '..rrrrr..']
        rows = ['..rrrrrr.', '.roookkoo', 'rooWOOoor'] + rows[3:] if rage else ['.oooorr..', 'roooooor.', 'rooOOOOor'] + ['roWOkkOor'] + rows[4:]
        fig.mark(q(Hd, 27, -111.5, 10 if p['sx'] == -1 else -10), dict(rows=rows, pal=dict(r='d8d0e4', o='16101c', W='ffffff', O=O, d=d, k=k)))


def fluff(pts, rs, cols, seed, n):
    K = fig.Skin()
    for i, (v, r) in enumerate(zip(pts, rs)): K.blob(v, (r, r, r), cols[i % len(cols)], 4.4, (0, 0, -.4))
    K.build(.7, strands=n, width=.5, seed=seed, length=.95, var=.75)


def finery(q, F, Hd, p, skin, slip):
    # the boa: a thick feathered ring round the neck, one end thrown over her back
    ring = []
    for k in range(15): a = k / 15 * TAU; ring.append(q(F, 14 + math.cos(a) * 14.5, -86 - math.sin(a) * 6 - math.cos(a), math.sin(a) * 14.5))
    fluff(ring, [4.5] * 15, (ROSE, PINK), 4, 6500); tail = []
    for k in range(7): x, y = F(1 - k * 3.7, -90 + k * 4.6); tail.append(P(x, y, skin(x, y, 2.5) if k else -8))
    fluff(tail, [4.8 - k * .32 for k in range(7)], (PINK, ROSE), 5, 2600)
    pearl = kit.plain('#fffaff', .12)
    for k in range(11): t = k / 10; x, y = F(4 + t * 25, -77 + math.sin(t * math.pi) * 8.5); kit.ball(P(x, y, skin(x, y, 1.4)), 1.95, pearl, 2)
    # the hat: a wide pink brim, a band of pearls, one cyan stone, a long white plume; askew in phase two
    def Tr(x, y): x, y = rot(x, y, 24, -119, slip * .55); return Hd(x + slip * 3.5, y + slip * 2.5)
    R = Matrix.Rotation(p['tilt'] + p['hp'] + slip * .55, 3, 'Y') @ Matrix.Rotation(.16, 3, 'X'); felt = fig.cloth(None, rough=.6, wrinkle=.25, scale=.3)
    W = fig.Skin(); W.blob(q(Tr, 24.5, -120.6), (15.5, 14, 1.7), PINK, rot=R); W.blob(q(Tr, 24, -124.5), (8.4, 8, 5.2), PINK, rot=R); W.blob(q(Tr, 24, -127.6), (7.6, 7.2, 4.2), ROSE, rot=R); W.build(.45, mat=felt, relax=3); c = q(Tr, 24, -123.2)
    for k in range(22): a = k / 22 * TAU; kit.ball(c + R @ V((math.cos(a) * 8.7, math.sin(a) * 8.3, 0)), 1.25, pearl, 2)
    g = c + R @ V((3.4, -8.9, .4)); kit.ball(g, (2.5, 1.5, 2.5), fig.metal('#ffcc40'), 2); kit.ball(g + V((0, -.9, 0)), (1.75, 1.4, 1.75), kit.glow('#5af0ff', 2.2), 2)
    for k, (dx, dy, w) in enumerate(((-34, -15, 3.6), (-30, -8, 3.2), (-25, -20, 3))):
        a = q(Tr, 19, -124, -4 + k * 3); m = q(Tr, 19 + dx * .45, -125 + dy * 1.15, -5 + k * 3); e = q(Tr, 19 + dx, -124 + dy, -5 + k * 3); tint = ('#ffffff', '#ffe6f4', '#f2ecff')[k]; blade(a, m, w * .8, V((0, -1, .3)), lambda t, c=tint: c, .04, .5, k); blade(m + (a - m) * .12, e, w, V((0, -1, .3)), lambda t, c=tint: c, .16, .5, k + 7)
