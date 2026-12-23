"""Sergeant Silverback, Riot Squad: a gorilla on his knuckles, a great silver back, a dark leathery face with a heavy brow
and fangs under a riot helmet, chest plate, pads, shield, baton. In phase two the helmet and the shield are gone: a wild
crest, burning eyes, a launcher. Joints as in gfx/boss_silverback; poses from the game."""
import math, random
import bpy
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, up=0, fwd=0, hx=0, hy=0, jaw=0, lx=-20, ly=0, rx=-6, ry=0, nx=30, ny=-4, fx=48, fy=-4, ba=-1.35, sh=0, gun=0, gas=0, rc=0, drop=0, hot=0, hat=1, rage=0)
FUR, SILVER, SKIN, SKIN2, NOSE, NAVY, YEL, RUB = '#3a3b56', '#a4a9c8', '#5b5364', '#80748a', '#2c2634', '#2c4a86', '#ffcc2e', '#26262f'
named = True      # norm is told which frame it looks at: the helmet and the shield go in the middle of the phase change
TAU = math.tau


def norm(q, v, n=''):
    q = dict(q); shift = n.startswith('shift'); q['hot'] = int(bool(v) or q['zap'] > .6); q['gun'] = int(v and q['gun'] > .5); q['gas'] = int(q['gas'] > 0); q['drop'] = round(q['drop'], 3) if shift or not v else 1; q['hat'] = int(q['drop'] < .5)
    if not q['gun']: q['rc'] = round(q['rc'], 2)
    return {k: x for k, x in q.items() if k not in ('seed', 'zap', 'fl', 'dust', 'rush', 'swing', 'toss', 'beat')}


def P(x, y, d=0): return fig.at(x - 10, y, d)


def hard(): return fig.cloth(None, rough=.34, wrinkle=.06, scale=.3, gloss=.55)
def hide(): return fig.cloth(None, rough=.5, wrinkle=.55, scale=.55, gloss=.12)


def build(pose):
    fig.GRIME = .15; p = {**BASE, **pose}; rage, up, bob, f = p['rage'], p['up'], p['bob'], p['fwd']; L = lambda a, b: a + (b - a) * up
    hip = (-16 + f * .4, -36 + bob * .5); sh = (L(12, -2) + f, L(-74, -100) + bob); hd = (L(34, 12) + f + p['hx'], L(-80, -118) + bob + p['hy']); nS, fS = (sh[0] + L(4, 8), sh[1] + 2), (sh[0] - L(6, 2), sh[1] - 2)
    nH = bend(*nS, p['nx'] + f, p['ny'], 31, 31, 1 if nS[1] > p['ny'] or p['gun'] else -1); fH = bend(*fS, p['fx'] + f, p['fy'], 31, 31, -1 if p['fy'] < fS[1] - 10 else 1); gun = p['gun']
    # --- body: hips to shoulders, the hump of the back in silver
    back = (L(-8, -12) + f * .6, L(-66, -78) + bob); B = fig.Skin(); B.limb(P(*hip, 0), P(sh[0] - 2, sh[1] + 6, 0), 19, 25, FUR, 2.6); B.blob(P(sh[0] + L(0, 1), sh[1] + L(14, 17), -3), (L(20, 25), 25, L(20, 25)), FUR, 2.6).blob(P(*back, 0), (23, 24, 18.5), SILVER, 2.8, rot=Matrix.Rotation(L(-.5, -1.2), 3, 'Y'))
    X, Y = hd[0] + 4, hd[1] + 2; B.limb(P(sh[0] - 2, sh[1] + 2, 0), P(X - 5, Y + 3, 0), 16, 12, FUR, 3); B.paint(P(back[0] - 3, back[1] - 4, -4), 24, SILVER, .3); front = fig.skin(B.build(.8, strands=6000, width=.9, seed=2, var=.3)); strap = fig.Skin()
    for x0, y0, x1, y1 in ((back[0] - 17, back[1] + 21, sh[0] - 2, sh[1] - 6), (back[0] - 14, back[1] - 12, back[0] + 14, back[1] + 26)): strap.chain([P(x, y, front(x - 10, y, .4)) for x, y in [(x0 + (x1 - x0) * k / 9, y0 + (y1 - y0) * k / 9) for k in range(10)]], [1.7] * 10, '#1c1c28')
    strap.build(.5, mat=hard(), relax=1); x, y = back[0] + .5, back[1] + 3.5; q = P(x, y, front(x - 10, y, 2)); kit.cyl(q, q + V((0, -1.6, 0)), 3.6, 3.2, fig.metal('#ffcc40'), 8, .3)
    # --- chest plate with the yellow band, belt, canisters
    ch = (sh[0] + L(6, 10), sh[1] + L(16, 26)); sl = L(.35, 0); C = fig.Skin(); C.blob(P(*ch, -13), (15.5, 14.5, 17), NAVY, rot=Matrix.Rotation(L(.4, 0), 3, 'Y')); C.blob(P(ch[0] - 2, ch[1] + 11, -12), (12, 13, 9), '#223a6c')
    def band(v):
        x, y = v.x + 10 - ch[0], fig.show(v) - ch[1]; t = y - x * sl + 1
        if abs(t) < 3.6: return 1
        return 0
    C.paint(band, 0, YEL); C.paint(lambda v: 1 if abs(fig.show(v) - ch[1] - (v.x + 10 - ch[0]) * sl + 1) < 1.5 and int((v.x + 110 - ch[0]) // 3) % 2 else 0, 0, '#1c2c54'); C.build(.55, mat=hard(), relax=3)
    b = (hip[0] + 8, hip[1] - 4); G = fig.Skin(); ring = [P(b[0] + math.cos(a) * 19, b[1] - 1 - math.cos(a) * 3 - math.sin(a) * 1.5, math.sin(a) * 20.5) for a in [k / 18 * TAU for k in range(19)]]; G.chain(ring, [3.2] * 19, RUB); G.build(.6, mat=hard(), relax=2)
    if not p['gas']:
        for k in (-7, 0, 7): can(P(b[0] + k, b[1] - 2.5, -22.5 + abs(k) * .2), P(b[0] + k + .5, b[1] + 6.5, -22.5 + abs(k) * .2))
    head(p, X, Y)
    leg(hip, p['rx'], p['ry'], 11); leg(hip, p['lx'], p['ly'], -12)
    arm(fS, fH, (15, 20, 14) if not gun else (10, -18, -30), 3); arm(nS, nH, (-19, -26, -25) if not gun else (-19, -31, -31), 4)
    if not gun: baton(p, fH, 14)
    else: launcher(p, fH)
    if p['gas']: can(P(fH[2] - 2, fH[3] - 6, 13), P(fH[2] + 3, fH[3] - 16, 13))
    if p['drop'] < 1: shield(p, nH)
    for o in bpy.data.objects:
        if o.name.startswith('fur'): o.visible_shadow = False      # single hairs would throw black specks on the coat
    bpy.context.view_layer.update(); ray = V((0, math.cos(fig.EL), -math.sin(fig.EL))); dg = bpy.context.evaluated_depsgraph_get()
    def seen(q):
        o = q - ray * 300
        for _ in range(12):
            hit, at, _n, _i, ob, _m = bpy.context.scene.ray_cast(dg, o, ray)
            if not hit or (q - at).dot(ray) < 7: return True
            if not ob.hide_render: return False
            o = at + ray * .01      # the tools that cut the helmet are not in the picture
        return True
    fig.MARKS[:] = [m for m in fig.MARKS if seen(m[0])]      # an arm in front of an eye hides it


def can(a, b):
    d = (b - a).normalized(); g = kit.painted('#6cb03e', .1, .3, .5, coat=.3, wear=.5); kit.cyl(a, b, 3.1, 3.1, g, 18, .5); kit.cyl(a + (b - a) * .4, a + (b - a) * .62, 3.2, 3.2, kit.plain('#f4ecd0', .4), 18); kit.cyl(a - d * 2, a, 1.5, 1.9, fig.metal('#b8c4d8'), 12)


def arm(S, J, D, seed):
    a, e, h = P(*S, D[0]), P(J[0], J[1], D[1]), P(J[2], J[3], D[2]); A = fig.Skin(); A.limb(a, e, 13.4, 11.4, FUR, 2.6).limb(e, e.lerp(h, .7), 12.6, 9.4, FUR, 3); A.build(.7, strands=3000, width=.85, seed=seed, var=.3)
    fd = (h - e).normalized(); w = fd.cross(V((0, 1, 0))); w = w.normalized() if w.length > .2 else V((1, 0, 0)); o = V((0, -1, 0)); F = fig.Skin(); F.limb(e.lerp(h, .66), h, 7.4, 7.6, SKIN).blob(h + fd * .6, (8.4, 7.6, 7.2), SKIN)
    for k in range(4): c = h + w * ((k - 1.5) * 4) + o * 4.6; F.limb(c - fd * 3.4, c + fd * 3.6, 2.4, 2.7, SKIN2).blob(c + fd * 3.8, (2.7, 2.8, 2.7), '#8c80a0')
    F.limb(h + w * 7 - fd * 3 + o * 2, h + w * 7.6 + fd * 2.4 + o * 5, 2.5, 2.2, SKIN2)
    F.build(.45, mat=hide(), relax=2); s = -1 if D[0] < 0 else 1
    R = Matrix.Rotation(-.3, 3, 'Y'); H = fig.Skin(); c = a + V((1, s * 3.5, 3)); H.blob(c + V((0, s * .5, -2.4)), (14.4, 13, 9.4), '#1c305e', rot=R).blob(c + V((0, s * 1.2, 1.6)), (12.8, 12.4, 9), NAVY, rot=R).blob(c + V((-.6, s * 2, 5.4)), (9, 9.4, 6.6), '#3a5ea4', rot=R); H.paint(lambda v: 1 if -7.4 < (v - c).z + (v - c).x * .3 < -5 else 0, 0, YEL); H.build(.5, mat=hard(), relax=2)
    for k in (-1, 0, 1): q = c + V((k * 6.6, s * (13.6 - abs(k) * 1.6), 2.2 - k * 2)); kit.ball(q, (1.3, 1.1, 1.3), fig.metal('#c8d4ea'), 2)


def leg(hip, fx, lift, d):
    kn = bend(*hip, fx, -6 - lift, 22, 22, -1); T = fig.Skin(); T.limb(P(*hip, d * .7), P(kn[0], kn[1], d * 1.25), 12.5, 10, '#2a3f70').limb(P(kn[0], kn[1], d * 1.25), P(fx, -9 - lift, d), 10, 7.6, '#2a3f70'); T.build(.65, mat=fig.cloth(None, rough=.7, wrinkle=.9, scale=.22), relax=3)
    K = fig.Skin(); K.blob(P(kn[0] + 3, kn[1], d * 1.25 - 5), (6.6, 6.4, 6.6), RUB).blob(P(kn[0] + 4, kn[1] - .5, d * 1.25 - 8), (4.4, 4.4, 4.6), '#3c3c4a'); K.build(.5, mat=hard(), relax=2)
    F = fig.Skin(); F.limb(P(fx - 3, -4.6 - lift, d), P(fx + 9, -4 - lift, d - 1), 5.4, 4.4, SKIN)
    for k in range(4): F.limb(P(fx + 8, -3.4 - lift, d - 4 + k * 2.4), P(fx + 15 - abs(k - 1) * 1.2, -2.4 - lift, d - 5.2 + k * 3), 2.4, 1.9, SKIN2)
    F.limb(P(fx + 2, -3 - lift, d - 4), P(fx + 6, -2.2 - lift, d - 9), 2.5, 2, SKIN2); F.build(.45, mat=hide(), relax=2)


def head(p, X, Y):
    n0 = set(bpy.data.objects); m0 = len(fig.MARKS); C = face(p, X, Y); K = 1.24; T = Matrix.Translation(C) @ Matrix.Scale(K, 4) @ Matrix.Translation(-C)
    for o in bpy.data.objects:
        if o not in n0: o.matrix_world = T @ o.matrix_world
    fig.MARKS[m0:] = [(T @ q[0], *q[1:]) for q in fig.MARKS[m0:]]


def face(p, X, Y):
    """The head is built in its own axes (a forwards, b towards the viewer's side, c up) and looks half at the viewer."""
    yaw = math.radians(60); f, s = V((math.cos(yaw), -math.sin(yaw), 0)), V((-math.sin(yaw), -math.cos(yaw), 0)); M = Matrix((f, s, V((0, 0, 1)))).transposed(); C = P(X + 1, Y - 3, -17); H = lambda a, b, c: C + f * a + s * b + V((0, 0, c))
    j = min(7, p['jaw']); op = 0 if j <= .5 else min(9, j * 1.25 + 1); hat = p['hat']
    S = fig.Skin(); S.blob(H(-4, 0, 3), (14, 13.5, 14), FUR, 2.2, rot=M).limb(H(-6, 0, 0), H(-17, 2, -8), 13, 14, FUR, 2.6).blob(H(6, 0, 9.4), (8.4, 10.4, 6.6), FUR, 1.6, rot=M)
    for k in (-1, 1): S.blob(H(-1.5, k * 11, -6), (7.5, 5, 10), '#7d819e', 3.6, (-.3, 0, -1), rot=M)
    S.blob(H(5, 0, -19.5 - op), (6, 7.6, 4), '#7d819e', 3)
    if not hat:      # the crest: spikes of hair, swept back
        for k in range(8):
            for b in ((-5.4, 0, 5.4) if k % 2 else (-2.8, 2.8)):
                a = 6 - k * 2.5; l = (8.5 + 4 * math.sin(k / 7 * math.pi)) * (1 - abs(b) * .05); q = H(a, b, 14.6 - abs(b) * .5 - max(0, k - 3) * .9); d = f * (-.75 - k * .07) + V((0, 0, 1 - k * .12)) + s * (b * .05); d.normalize(); m = q + d * l * .5 - f * .6; e = q + d * l - f * 2
                kit.cyl(q - d * 3, m, 3.4, 2.3, kit.plain('#4a4b6a', .75), 9); kit.cyl(m, e, 2.3, .12, kit.plain('#6e7090' if k % 3 else '#a4a9c8', .7), 9)
    S.build(.6, strands=2200, width=.85, seed=7, var=.3)
    F = fig.Skin(); F.blob(H(7, 0, 0), (6.5, 11, 9), SKIN, rot=M).blob(H(13, 0, -10.4), (8.6, 10.6, 5.6), SKIN2, rot=M)                          # face and muzzle
    for k in (-1, 1): F.limb(H(10, k * 10, 7.6), H(14.6, k * 1.4, 4.2), 3.1, 3.3, SKIN2).limb(H(7.6, k * 9.6, -2.6), H(13, k * 5.6, -6), 3.3, 3, SKIN2)      # the brow comes down to the nose; cheekbones
    F.limb(H(14, 0, 3), H(18, 0, -3.4), 2.7, 3.2, SKIN)
    for k in (-1, 1): F.blob(H(18.6, k * 3.7, -4.6), (3.3, 3.4, 2.9), NOSE)
    F.blob(H(19.8, 0, -4.4), (2.8, 2.8, 2.6), NOSE).limb(H(18.6, -6, -13), H(20.8, 0, -12.4), 2.1, 2.2, SKIN2).limb(H(20.8, 0, -12.4), H(18.6, 6, -13), 2.2, 2.1, SKIN2)
    for k in (-1, 1): F.paint(H(13, k * 5.6, 1), 4.2, '#0e0a14', .5)
    F.build(.45, mat=hide(), relax=4)
    for k in (-1, 1): kit.ball(H(21.2, k * 3.4, -5), (1.35, 1.35, 1.1), kit.plain('#08050a', .6), 2)      # nostrils
    J = fig.Skin(); J.blob(H(10.5, 0, -17 - op), (9, 9.8, 4), SKIN, rot=M).limb(H(17.6, -6.4, -15.4 - op), H(20.2, 0, -15.6 - op), 2, 2.1, SKIN2).limb(H(20.2, 0, -15.6 - op), H(17.6, 6.4, -15.4 - op), 2.1, 2, SKIN2); J.build(.45, mat=hide(), relax=3)
    w = kit.plain('#fff2d0', .3)
    for k in (-1, 1): kit.cyl(H(20.4, k * 5.4, -15.4 - op), H(21.6, k * 6.4, -9.8 - op * .9), 1.7, .3, w, 10)      # the tusks of the lower jaw
    if op:
        kit.ball(H(13.4, 0, -14.2 - op * .5), (7, 7, 1 + op * .56), kit.plain('#5a0c1c', .5), 3); kit.ball(H(16, 0, -15.6 - op * .8), (4.2, 4.2, 1.5), kit.plain('#e8607a', .35), 2)
        for k in (-1, 1): kit.cyl(H(20, k * 4.6, -13.4), H(20.6, k * 4.8, -13.4 - min(op, 6.4)), 1.6, .25, w, 10)
        for k in (-1.5, -.5, .5, 1.5): kit.cyl(H(20.8, k * 2, -13.6), H(20.8, k * 2, -13.6 - min(op, 2.4)), 1, .9, w, 8)
    else: [kit.cyl(H(20, k * 7, -14.6), H(22.8, 0, -13.9), .95, .95, kit.plain('#120a12', .8), 8) for k in (-1, 1)]
    c = kit.plain('#d8a0a4', .6)      # three claw marks over the near brow and cheek: somebody got that close once
    for k in (0, 1, 2): kit.cyl(H(13.4 - k * 1.2, 5.4 + k * 1.9, 8.8), H(14.4 - k * 1.5, 6.6 + k * 1.7, -5 + k), .42, .3, c, 6)
    if hat: helmet(H, M, C)
    I, e = ('ff5a3a', 'b01c1c') if p['hot'] else ('ffc23a', 'c8701a'); pal = dict(k='0a0610', I=I, e=e, W='fffbe8')
    fig.mark(H(16, 5.6, 1.2), dict(rows=['kkk.....', 'kIIkk...', 'eIWIIkk.', '.eIIIIIk', '..eIIIk.', '....kk..'], pal=pal)); fig.mark(H(16, -5.6, 1.2), dict(rows=['....kkk', '..kkIIk', '.kIIWIe', 'kIIIIe.', '.kIIe..', '..kk...'], pal=pal)); return C


def helmet(H, M, C):
    N = fig.Skin(); N.blob(H(-3.4, 0, 9), (17, 16, 14.5), '#24407c', rot=M); n = N.build(.5, mat=hard(), relax=4); kit.cut(n, kit.box(-200, 200, -200, 200, -200, H(0, 0, 8.6).z, kit.plain(RUB), 0))
    ring = lambda r, c, lo=0, hi=TAU, n=30, ra=1.: [H(-3.4 + math.cos(lo + (hi - lo) * k / n) * 17 * r * ra, math.sin(lo + (hi - lo) * k / n) * 16 * r, c) for k in range(n + 1)]
    fig.Skin().chain(ring(1.03, 8.8), [1.6] * 31, '#131c38').build(.5, mat=hard(), relax=2)
    # the face shield, pushed up: a curved pane that stands off the front of the dome
    lo, hi = -1.05, 1.15; G = fig.Skin()
    for i in range(5): G.chain(ring(1.1 + i * .008, 10.6 + i * 1.35, lo, hi, 18), [.95] * 19, '#16284e')
    G.build(.45, mat=hard(), relax=1)
    for q, col, w in ((ring(1.13, 16.9, lo, hi, 18), '#8fd4ff', .75), (ring(1.15, 13.4, .1, .62, 8), '#5ea8e4', .9), (ring(1.15, 11.6, .3, .5, 4), '#5ea8e4', .8)): fig.Skin().chain(q, [w] * len(q), col).build(.4, mat=hard(), relax=1)
    gold = fig.metal('#ffcc40'); q = H(13.4, 3, 18.4); d = (q - H(-3.4, 0, 9)).normalized(); kit.cyl(q - d, q + d * 1.2, 3, 2.5, gold, 6, .3)      # the sergeant's badge
    for k in (-1, 1): kit.ball(H(-1, k * 17, 12), (2.6, 2.6, 2.6), fig.metal('#b8c4d8'), 2)
    base = H(-3, 0, 24.4); kit.box(base.x - 7, base.x + 7, base.y - 3, base.y + 3, base.z - 2, base.z - .4, kit.plain('#d8dce8', .3), .4)
    for k, col in ((-1, '#ff3434'), (1, '#3a78ff')): kit.ball(base + V((k * 3.5, 0, .4)), (3.3, 3, 2.9), kit.glow(col, 1.1), 3)


def baton(p, J, D):
    a = p['ba']; d = (math.cos(a), math.sin(a)); x, y = J[2] - d[0] * (4 + p['rc']), J[3] - d[1] * (4 + p['rc']); q = lambda t, dd=0: P(x + d[0] * t, y + d[1] * t, D - 7 + dd); r = kit.plain('#1a1a22', .35)
    kit.cyl(q(-4), q(34), 2.5, 2.4, r, 18, .4); kit.ball(q(-4.5), 3.1, r, 2); st = fig.metal('#c8d4ea')
    for k in range(5): kit.cyl(q(13 + k * 4.4), q(14.8 + k * 4.4), 3, 3, kit.plain('#ffcc2e' if k % 2 == 0 else '#34343f', .4), 18)
    kit.cyl(q(34), q(39), 3, 2.6, st, 16, .4); kit.ball(q(41.5), 2.9, kit.glow('#8af4ff', 1.3), 3)


def launcher(p, J):
    x, y = J[2] - 16 - p['rc'], J[3] + 2; q = lambda a, b, d=-36: P(x + a, y + b, d); r = kit.plain('#23232d', .35); o = kit.painted('#ff8a2a', .05, .3, .4, coat=.3, wear=.6); kit.cyl(q(-2, .5), q(36, -1), 4.1, 3.6, r, 20, .5); kit.cyl(q(33, -1), q(38, -1), 4.6, 4.6, o, 20, .5); kit.cyl(q(8, -5), q(24, -5.6), 3.2, 3, o, 18, .5)
    kit.ball(q(13, -11), (5.6, 5, 5), kit.painted('#6ec0e8', 0, .1, .9, coat=1., wear=.1), 3); kit.cyl(q(13, -7), q(13, -4.4), 2, 2, r, 12); rnd = random.Random(2)
    for k in range(5): kit.ball(q(13 + rnd.uniform(-3, 3), -10.5 + rnd.uniform(-2, 2), -40), 1.5, kit.plain('#ff5a3a', .4), 2)
    kit.cyl(q(-2, .5), q(-12, 5), 3, 4, r, 14, .6)


def shield(p, J):
    """The riot shield: clear, curved, a rubber edge and a yellow band; flung away in the phase change."""
    import bpy, bmesh
    ex, ey, wx, wy = J; k = p['sh']; dr = p['drop']; c = [(ex + wx) / 2 + 6 + k * 8, (ey + wy) / 2 - k * 6]; a = (math.atan2(wy - ey, wx - ex) - math.pi / 2) * (1 - k)
    if dr > 0: c = [c[0] - dr * 40, c[1] + dr * 28 - math.sin(dr * math.pi) * 30]; a += dr * 2.4
    w, h, D = 25, 60, -40; ca, sa = math.cos(a), math.sin(a); R = lambda x, y, o=0: P(c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, D + (x / (w / 2)) ** 2 * 5 + (x * .35) - o)
    key = ('shield',)
    if key not in kit.MATS:
        g = kit.N('shield'); g.set('Base Color', kit.rgb('#3f8fd0')); g.set('Roughness', .12); g.set('Alpha', .82); g.set('Coat Weight', 1.); kit.MATS[key] = g.m
    NX, NY = 20, 48; bm = bmesh.new(); G = [[bm.verts.new(R(-w / 2 + w * i / NX, -h / 2 + h * j / NY)) for i in range(NX + 1)] for j in range(NY + 1)]
    for j in range(NY):
        for i in range(NX):
            t = (j * h / NY + i * w / NX * 1.3) % 46; q = bm.faces.new((G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i])); q.material_index = 1 if 9 < t < 18 else 2 if 20.5 < t < 23 else 0
    o = kit.obj('shield', bm, kit.MATS[key], smooth=True); o.data.materials.append(kit.plain('#7cc0ee', .25)); o.data.materials.append(kit.plain('#b8e4ff', .25))
    E = fig.Skin(); pts = [R(-w / 2 + w * i / 8, -h / 2) for i in range(9)] + [R(w / 2, -h / 2 + h * j / 12) for j in range(1, 13)] + [R(w / 2 - w * i / 8, h / 2) for i in range(1, 9)] + [R(-w / 2, h / 2 - h * j / 12) for j in range(1, 13)]; E.chain(pts, [1.7] * len(pts), '#1c2748')
    E.build(.5, mat=hard(), relax=1)
    for ts, col in (((0, 4), NAVY), ((1, 2, 3), YEL)):
        E = fig.Skin()
        for t in ts: E.chain([R(-w / 2 + w * i / 8, -9 + t * 1.6, .5) for i in range(9)], [1.05] * 9, col)
        E.build(.5, mat=hard(), relax=1)
    for x0 in (-1, 1):
        for y0 in (-1, -.34, .34, 1): c0 = R(x0 * (w / 2 - .2), y0 * (h / 2 - .8), 1.6); kit.ball(c0, 1.2, fig.metal('#c8d4ea'), 2)
