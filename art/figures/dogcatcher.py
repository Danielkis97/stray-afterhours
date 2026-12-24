"""The Dogcatcher: Animal Control, still on the clock. A man like a barrel in a green uniform with rolled sleeves and tan
leather gauntlets, a peaked cap, mirrored glasses, a moustache like a broom; a net cannon in one hand, the catch pole in
the other. In phase two the cap is gone, his face is red, his collar torn, and a beacon burns on his shoulder. He looks
half at the viewer. Joints as in gfx/bossrig (paintDogcatcher); flashes, sparks and light are laid over it by the game."""
import math, random
import bpy
import kit, fig
from fig import V, bend, at as P
from mathutils import Matrix
UNI, UNI2, UNID, TRO, SKIN, SKIN2, HOT, HOT2, BOOT, TAN, TAN2, HAIR, ROPE, SHIRT = '#3f7048', '#5a8f5c', '#28503a', '#435a74', '#e2a272', '#f0bc90', '#d25a40', '#ee8460', '#1c2032', '#8e5228', '#b06e38', '#5a3420', '#d0b27a', '#e6e6ee'
TAU = math.tau; DROP = ('seed', 'mg', 'fl', 'zap', 'sr', 'sb', 'hit', 'rush'); POLE = 86


def norm(q, v): return {k: round(x, 4) for k, x in q.items() if k not in DROP}


def tube(S, a, b, r0, r1, col):
    a, b = V(a), V(b); n = max(2, int((b - a).length / .6))
    for i in range(n + 1): t = i / n; r = r0 + (r1 - r0) * t; S.blob(a.lerp(b, t), (r, r, r), col)
    return S


def leather(gloss=.5): return fig.cloth(None, rough=.42, wrinkle=.12, scale=.35, gloss=gloss)
def uniform(): return fig.cloth(None, rough=.72, wrinkle=.55, scale=.2)


def build(pose):
    fig.GRIME = .2; p = dict(pose); rage = p['rage']; bob, lean = p['bob'], p['lean']; brass, steel = fig.metal('#ffc83c'), fig.metal('#a8b8d0')
    nS, fS = (-23 + lean, -72 + bob), (22 + lean, -73 + bob); nH = bend(*nS, p['nx'], p['ny'], 19, 19, 1); u = (math.sin(p['pa']), -math.cos(p['pa'])); two = p['two'] > .5
    fT = (nH[2] + u[0] * 24, nH[3] + u[1] * 24) if two else (p['fx'], p['fy']); fH = bend(*fS, *fT, 19, 19, 1)
    fr = torso(p, rage, lean, bob, brass)
    leg(9 + lean * .3, -36 + bob, p['rx'], p['ry'], 4); leg(-9 + lean * .3, -36 + bob, p['lx'], p['ly'], -5)
    # Hands in front of the belly stand out from it, hands beside it hang where the shoulder is.
    over = lambda x, y: -14 - 22 * fig.smooth(-34, -14, x) * (1 - fig.smooth(24, 36, x)) * fig.smooth(-112, -96, y)
    nD = over(nH[2], nH[3]); fD = nD if two else min(-6, over(fH[2], fH[3]) + 8)
    arm(fS, fH, fD, 11, brass); arm(nS, nH, nD, 12, brass, patch=True)
    if p['sling'] > .5: cannon(6 + lean * .6, -58 + bob, .75, 26, p['rc'], steel, brass)
    else: cannon(fH[2], fH[3] - 5, p['ca'], fD - 5, p['rc'], steel, brass)
    pole(p, nH, u, nD - 5, steel, brass)
    n0, m0 = set(bpy.data.objects), len(fig.MARKS); fig.grown(face(p, 4 + lean * 1.2 + p['hx'], -95 + bob + p['hy'], rage, brass), 1.24, n0, m0); fig.tidy()


def torso(p, rage, lean, bob, brass):
    tx = 1 + lean * .6; skin = fig.fur_mat(.5, .1); H = fig.Skin().blob(P(lean * .3, -37 + bob, 1), (21.5, 17, 10), TRO); H.build(.6, mat=fig.cloth(None, rough=.7, wrinkle=.6, scale=.22), relax=5)
    B = fig.Skin(); B.blob(P(tx, -53 + bob), (26.6, 22, 21), UNI).blob(P(tx + lean * .2, -68 + bob, 1), (25, 17, 16), UNI).limb(P(-20 + lean, -73 + bob, 2), P(20 + lean, -74 + bob, 2), 10, 10, UNI)
    X = lambda v: v.x - lean * .8; Y = lambda v: fig.show(v) - bob; f = lambda v: v.y < 0; w0, h0 = (11.5, 27) if rage else (7, 12)
    B.paint(lambda v: .75 if f(v) and abs(X(v) - 4) < .55 and Y(v) < -38 else 0, 0, UNID)
    for x0, w in ((-17, 12), (11, 11)):      # breast pockets: a dark seam, a lighter flap
        B.paint(lambda v, x0=x0, w=w: 1 if f(v) and x0 <= X(v) <= x0 + w and -67 <= Y(v) <= -63 else 0, 0, UNI2)
        B.paint(lambda v, x0=x0, w=w: .85 if f(v) and x0 - .6 <= X(v) <= x0 + w + .6 and -67.6 <= Y(v) <= -53.6 and (min(abs(X(v) - x0), abs(X(v) - x0 - w)) < .6 or min(abs(Y(v) + 62.6), abs(Y(v) + 54.2)) < .6) else 0, 0, UNID)
    V_ = lambda v, g=0.: f(v) and -84 < Y(v) < -80 + h0 + g and abs(X(v) - 4) < (w0 + g) * (1 - max(0, (Y(v) + 80) / (h0 + g)))
    B.paint(lambda v: 1 if V_(v, 1.7) else 0, 0, UNI2); B.paint(lambda v: 1 if V_(v) else 0, 0, HOT if rage else SHIRT); body = B.build(.62, mat=uniform(), relax=6); fr = fig.skin(body)
    front = lambda x, y, l=0.: (lambda a, b: P(a, b, fr(a, b, l)))(x + lean * .8, y + bob)
    for k in range(4): kit.ball(front(4, -60 + k * 6.6, .4), (1.5, .9, 1.5), brass, 2)
    for x in (-11, 16.5): kit.ball(front(x, -63.4, .4), (1.3, .8, 1.3), brass, 2)
    for s in (-1, 1):      # the collar: two wings, torn apart in phase two
        C = fig.Skin()
        for k in range(6): t = k / 5; C.blob(front(4 + s * (w0 + 1.2 - t * (w0 - 2)), -82 + t * (h0 * .7), .3), (3.4 - t * 1.4, 1.5, 3.2), UNI2)
        C.build(.5, mat=uniform(), relax=2)
    if rage:
        rnd = random.Random(4)
        for k in range(26): x, y = 4 + rnd.uniform(-5, 5) * (1 - k / 40), -74 + rnd.uniform(0, 14); q = front(x, y, .2); kit.cyl(q, q + V((rnd.uniform(-1, 1), -.8, -1.6)), .42, .1, kit.plain(HAIR, .7), 5)
    N = fig.Skin().limb(front(12, -71.6, .3), front(20, -71.2, .3), 1.9, 1.9, SHIRT); N.build(.4, mat=fig.cloth(None, rough=.5, wrinkle=.02), relax=1)      # the name tape
    for k in range(4): q = front(12.4 + k * 2.4, -71.5, 2.2); kit.ball(q, (.75, .5, .9), kit.plain('#2a2c44', .7), 1)
    c = front(-11, -72.4, .8)      # the badge: a brass star with a red heart
    for k in range(5): a = k / 5 * TAU + math.pi / 2; kit.cyl(c, c + V((math.cos(a) * 5.4, -.4, math.sin(a) * 5.4)), 2.5, .5, brass, 8)
    kit.ball(c + V((0, -1, 0)), (3, 1.5, 3), brass, 3); kit.ball(c + V((0, -2.3, 0)), (1.5, .8, 1.5), kit.painted('#d8343a', 0, .1, .4), 2)
    # belt, buckle, pouches with a dog biscuit in one of them, the leash coiled at the hip
    R = [P(tx + math.cos(a) * 24.6, -36.5 + bob, -math.sin(a) * 20.6) for a in [k / 40 * TAU for k in range(41)]]; fig.Skin().chain(R, [2.6] * 41, BOOT).build(.55, mat=leather(), relax=2)
    q = P(tx + 4, -36.5 + bob, -23.4); kit.box(q.x - 4.6, q.x + 4.6, q.y - 1, q.y + 1, q.z - 3.6, q.z + 3.6, brass, .7); kit.box(q.x - 2.4, q.x + 2.4, q.y - 1.5, q.y, q.z - 1.6, q.z + 1.6, kit.plain('#4a2a14', .5), .3)
    for x, w in ((-15, 9), (15.5, 8.6)):
        q = P(x + lean * .4, -33.4 + bob, -17.6 - (abs(x) < 15.2) * .6); kit.box(q.x - w / 2, q.x + w / 2, q.y - 4, q.y + 3, q.z - 5.4, q.z + 5, kit.painted('#2e3450', 0, .3, .35, coat=.4, wear=.4), 1.3); kit.box(q.x - w / 2 - .5, q.x + w / 2 + .5, q.y - 4.7, q.y + 3, q.z + 1.2, q.z + 5.5, kit.painted('#424a6c', 0, .3, .35, coat=.4, wear=.4), 1); kit.ball(q + V((0, -5, 1.6)), (1.2, .8, 1.2), brass, 2)
    q = P(-16 + lean * .4, -41.5 + bob, -17); b = kit.plain('#f6e2b4', .6); kit.cyl(q + V((-1, 0, -4)), q + V((1.4, 0, 4)), 1.5, 1.5, b, 12)
    for s in (-1, 1): kit.ball(q + V((1.4 + s * 1.5, 0, 4.6 - s * .4)), 1.8, b, 2)
    for j, r in ((0, 6.4), (1, 5.2)): fig.Skin().chain([P(25 + lean * .3 + math.cos(a) * r * .74, -27 + bob + math.sin(a) * r, -12 - j * 2.4) for a in [k / 20 * TAU for k in range(21)]], [1.35] * 21, ROPE).build(.4, mat=fig.cloth(None, rough=.8, wrinkle=.3, scale=.6), relax=1)
    # radio on the near shoulder strap; the beacon of phase two
    q = P(-13 + lean, -80 + bob, -15); kit.box(q.x - 3, q.x + 3, q.y - 2, q.y + 2, q.z - 5, q.z + 4.4, kit.painted('#2a2e42', 0, .2, .4), 1); kit.cyl(q + V((-1.8, 0, 4)), q + V((-1.8, 0, 12)), .8, .6, kit.plain('#10121e', .5), 8); kit.ball(q + V((1.4, -2.2, 2.6)), .9, kit.glow('#6aff8a', 1.6), 2)
    for k in range(3): kit.box(q.x - 1.7, q.x + 1.7, q.y - 2.5, q.y - 1.9, q.z - 1 - k * 1.5, q.z - .4 - k * 1.5, kit.plain('#8a94b4', .4), 0)
    if rage:
        b = P(-26 + lean, -80 + bob, -2); kit.cyl(b, b + V((0, 0, 3.4)), 6, 5.6, kit.painted('#2a2e42', 0, .2, .4), 24, .5); kit.ball(b + V((0, 0, 5)), (5, 5, 5.6), kit.glow('#e83434', .5), 3); kit.cyl(b + V((0, 0, 9.6)), b + V((0, 0, 11)), 1.8, 1.2, fig.metal('#d8e0f0'), 14)
        fig.Skin().chain([front(-24 + k * 5.4, -83 + k * 6, .5) for k in range(9)], [1.7] * 9, BOOT).build(.45, mat=leather(), relax=1)      # the strap that holds it
    return fr


def leg(hx, hy, fx, lift, D):
    k = bend(hx, hy, fx, -8 - lift, 15, 15, -1); m = fig.cloth(None, rough=.7, wrinkle=.7, scale=.22); L = tube(tube(fig.Skin(), P(hx, hy, D), P(k[0], k[1], D - 1), 11, 9, TRO), P(k[0], k[1], D - 1), P(k[2], k[3], D), 8.8, 7.4, TRO); L.build(.55, mat=m, relax=4)
    K = fig.Skin().blob(P(k[0] + 1, k[1], D - 8), (5.8, 3.6, 5.8), '#2c3348').blob(P(k[0] + 1, k[1], D - 10.4), (3.4, 2, 3.4), '#49546e'); K.build(.45, mat=leather(.3), relax=2)
    B = tube(fig.Skin(), P(k[2], k[3] - 5, D), P(k[2], k[3] + 3, D), 7.8, 7, BOOT).blob(P(fx + 2, -4.8 - lift, D - 2), (9, 7.6, 4.8), BOOT).blob(P(fx + 8, -4.2 - lift, D - 4), (6.4, 6.6, 4), '#2a3048'); B.paint(lambda v: 1 if fig.show(v) > -1.9 - lift else 0, 0, '#0a0b14'); B.build(.5, mat=leather(.7), relax=3)
    for j in range(3): q = P(k[2] + 2 + j * 1.4, k[3] - 2 + j * 2.4, D - 7.6 - j * .9); kit.cyl(q + V((-2.2, .4, 0)), q + V((2.2, .4, .5)), .6, .6, kit.plain(ROPE, .7), 6)


def arm(S, J, D, D0, brass, patch=False):
    a, e, h = P(*S, D0 - 12), P(J[0], J[1], (D + D0 - 12) / 2 + 2), P(J[2], J[3], D); w = (h - e).normalized(); m = fig.fur_mat(.5, .1); A = tube(tube(fig.Skin(), a, e, 10.6, 9, UNI), e, e + w * 2.4, 9, 8.6, UNI); A.build(.55, mat=uniform(), relax=5)
    tube(fig.Skin(), e + w * 1.6, e + w * 4.4, 9.1, 8.7, UNI2).build(.5, mat=uniform(), relax=2)      # the rolled cuff
    rage = arm.rage; tube(fig.Skin(), e + w * 2, h, 7.8, 6.2, HOT if rage else SKIN).build(.5, mat=m, relax=3); rnd = random.Random(int(D0)); o = V((0, -1, 0)); x = w.cross(o); x = x.normalized() if x.length > .2 else V((1, 0, 0)); L = (h - e).length
    for k in range(14): q = e + w * rnd.uniform(5, max(6, L - 7)) + x * rnd.uniform(-5, 5) + o * 6.4; kit.cyl(q, q + w * 1.8 + o * .5, .4, .1, kit.plain(HAIR, .7), 5)
    # the gauntlet: a wide cuff with a dark seam, thick fingers round whatever he holds
    kit.cyl(h - w * 8, h - w * 2.4, 8.6, 6.8, kit.painted(TAN, 0, .3, .3, wear=.3), 28, .7); kit.cyl(h - w * 8.4, h - w * 7, 8.9, 8.7, kit.plain('#7a4a22', .6), 28, .3); G = fig.Skin().blob(h, (6.8, 6.4, 6.4), TAN)
    for k in range(4): q = h + x * ((k - 1.5) * 3.2) + o * 4.2 + w * 1; G.limb(q - w * 2.6, q + w * 2.6, 2.1, 2.3, TAN2)
    G.limb(h - x * 5 + o * 2 - w, h - x * 3.4 + w * 4 + o * 5.4, 2.5, 2.2, TAN2); G.build(.42, mat=leather(.15), relax=2)
    if patch: q = a + V((-6, -7.4, -3)); d = V((-.55, -.8, .1)).normalized(); kit.cyl(q, q + d * 1.8, 4, 3.8, brass, 20, .3); kit.cyl(q + d * 1.8, q + d * 2.3, 2.5, 2.5, kit.painted('#d8343a', 0, .1, .4), 16)


def cannon(bx, by, a, D, rc, steel, brass):
    d = (math.cos(a), math.sin(a)); bx -= d[0] * rc; by -= d[1] * rc; s = 1 if d[0] >= 0 else -1; q = lambda t, y=0., o=0.: P(bx + d[0] * t - d[1] * y * s, by + d[1] * t + d[0] * y * s, D - t * .22 - o); rub = kit.painted('#262b40', 0, .3, .4, coat=.3, wear=.3)
    kit.cyl(q(-15), q(26), 7.6, 7.6, fig.metal('#7f93b4', .3), 32, .5); kit.cyl(q(-19), q(-13), 7, 8.4, rub, 28, 1); kit.ball(q(-19), (5, 5, 5), rub, 3); kit.cyl(q(-12), q(-10.4), 8.3, 8.3, brass, 28, .3); kit.cyl(q(3), q(6), 8.4, 8.4, brass, 28, .4); kit.cyl(q(15), q(17), 8.2, 8.2, rub, 28, .3)
    for k in range(5): kit.ball(q(4.5, -6 + k * 3, 8.2 * math.cos((k - 2) * .42)), .8, fig.metal('#fff0b0'), 1)
    red = kit.painted('#e23a34', .04, .25, .4, coat=.5, wear=.5); t0, t1 = q(-10, 11, 1), q(8, 11, 1); kit.cyl(t0, t1, 5, 5, red, 24, .4); kit.ball(t0, 5, red, 3); kit.ball(t1, 5, red, 3); kit.cyl(q(-3, 11, 1), q(-1, 11, 1), 5.3, 5.3, kit.plain('#fff2d8', .4), 24)      # the pressure bottle, its gauge
    kit.cyl(q(11, 11, 1), q(15, 7.5, 1), 1.5, 1.5, brass, 12); g = q(-5, -3, 8); kit.cyl(g, g + V((0, -2, .4)), 3.2, 3.2, brass, 20, .3); kit.cyl(g + V((0, -2, .4)), g + V((0, -2.3, .5)), 2.4, 2.4, kit.glow('#eafcff', .5), 16)
    kit.cyl(q(25), q(33.5), 8.4, 11.4, fig.metal('#9db0d0', .28), 36, .4); ax = (q(34) - q(33)).normalized(); e1 = ax.cross(V((0, 0, 1))); e1 = e1.normalized() if e1.length > .2 else V((1, 0, 0)); e2 = ax.cross(e1); c = q(33.6)
    fig.Skin().chain([c + e1 * math.cos(t) * 10.8 + e2 * math.sin(t) * 10.8 for t in [k / 26 * TAU for k in range(27)]], [1.5] * 27, '#262b40').build(.45, mat=leather(.4), relax=1); kit.cyl(c - ax * .6, c - ax * .2, 9.8, 9.8, kit.plain('#0a0a14', .9), 28)
    rope = kit.plain(ROPE, .8); kit.ball(c - ax * 2.6, (6.6, 6.6, 6.6), kit.plain('#8a6c3c', .9), 3)      # the net, packed into the bell
    for k in range(-2, 3):
        for e, o in ((e1, e2), (e2, e1)): r = math.sqrt(max(0, 1 - (k / 2.8) ** 2)) * 7; m = c + e * k * 2.7 + ax * 2.6; kit.cyl(m - o * r - ax * 1.8, m, .75, .75, rope, 6); kit.cyl(m, m + o * r - ax * 1.8, .75, .75, rope, 6)
    kit.box(q(5, 9).x - 1.6, q(5, 9).x + 1.6, q(5).y - 1.6, q(5).y + 1.6, q(5, 9).z - 2, q(5, 9).z + 2, rub, .5)


def pole(p, J, u, D, steel, brass):
    hx, hy = J[2], J[3]; shaft = fig.metal('#b4c2dc', .25); rope = fig.cloth(None, rough=.8, wrinkle=.35, scale=.6); wrap = kit.painted('#262b40', 0, .3, .5)
    if p['spin'] >= 0:      # whirling over his head: a flat circle, near end lower and closer
        e = lambda a, k=1.: P(hx + math.cos(a) * 44 * k, hy - 8 + math.sin(a) * 12 * k, D + 5 - math.sin(a) * 40 * k); a, b = e(p['spin']), e(p['spin'] + math.pi); kit.cyl(a, b, 2.1, 2.1, shaft, 16); kit.cyl(e(p['spin'], .22), e(p['spin'] + math.pi, .22), 3, 3, wrap, 16, .3); kit.ball(b, 3.4, brass, 3); d = (a - b).normalized(); kit.cyl(a - d * 6, a, 3.3, 3.3, brass, 18, .4); s = d.cross(V((0, 0, 1))).normalized()
        fig.Skin().chain([a + d * (7 - math.cos(t) * 7) + s * math.sin(t) * 6 for t in [k / 22 * TAU for k in range(23)]], [1.6] * 23, ROPE).build(.42, mat=rope, relax=1); return
    q = lambda t, x=0., o=0.: P(hx + u[0] * t - u[1] * x, hy + u[1] * t + u[0] * x, D - o); b, t = -p['pg'], POLE - p['pg']; kit.cyl(q(b), q(t), 2.2, 2.2, shaft, 16); kit.cyl(q(-10), q(10), 3, 3, wrap, 18, .4); kit.ball(q(b), (3.3, 3.3, 3.3), brass, 3); kit.cyl(q(b), q(b + 5), 2.9, 2.9, brass, 16, .3); kit.cyl(q(t - 8), q(t), 3.5, 3.5, brass, 18, .4)
    for k in (-13, 13, t - 14): kit.cyl(q(k - 1), q(k + 1), 2.8, 2.8, brass, 16, .2)
    fig.Skin().chain([q(t + 9.4 - math.cos(a) * 9.6, math.sin(a) * 7.6) for a in [k / 26 * TAU for k in range(27)]], [1.75] * 27, ROPE).build(.42, mat=rope, relax=1); kit.ball(q(t + .4), (2.6, 2.6, 2.6), kit.plain('#8a6c3c', .8), 2)
    fig.Skin().chain([q(t - 7, 2.6), q(t - 20, 3.6, 1), q(24, 3.4, 1), q(12, 3, 1)], [.8] * 4, ROPE).build(.4, mat=rope, relax=0)      # the cord that pulls it tight


def lens(near, rage, g):
    """Mirrored glass, set pixel by pixel: sky above, a dark street, the light of a window below; a glint runs across."""
    R = ['.kkkkkkkkk.', 'kwLLLLLLLLk', 'kLwwLLLLLLk', 'kLLLLLLLAAk', 'kAAAAAAAAAk', 'kBBBBBBBBBk', '.kBBCCCCBk.', '..kkCCCkk..', '....kkk....'] if near else ['.kkkkkk.', 'kLLLLLwk', 'kLLLLwLk', 'kALLLLLk', 'kAAAAAAk', 'kBBBBBBk', '.kBCCBk.', '..kkkk..']
    if g >= 0: k = round(g * (len(R[0]) + 5)) - 1; R = [''.join('W' if c not in 'k.' and i + j in (k, k + 1) else c for i, c in enumerate(r)) for j, r in enumerate(R)]
    return dict(rows=R, pal=dict(k='1a1420', W='ffffff', w='fff0e0', L='ff6a4a', A='d8302c', B='7a1220', C='ffb05a') if rage else dict(k='141826', W='ffffff', w='f2ffff', L='6fe0f8', A='2aa6d4', B='174a78', C='ffc46a'))


def face(p, X, Y, rage, brass):
    """Built in its own axes (a forwards, b towards the viewer's side, c up), turned to the viewer."""
    yaw = math.radians(64); f, s = V((math.cos(yaw), -math.sin(yaw), 0)), V((-math.sin(yaw), -math.cos(yaw), 0)); M = Matrix((f, s, V((0, 0, 1)))).transposed(); C = P(X - 1, Y - 2, -12); H = lambda a, b, c: C + f * a + s * b + V((0, 0, c)); skin = fig.fur_mat(.48, .1)
    SK, SK2 = (HOT, HOT2) if rage else (SKIN, SKIN2); j = min(5, p['jaw']); op = 0 if j < .9 else 1 + j * 1.05; c = p['cap']; shade = '#a03a34' if rage else '#b8785a'
    S = fig.Skin(); S.blob(H(-2, 0, 3), (12.4, 12.4, 12.6), SK, rot=M).blob(H(1.4, 0, -7.4 - op * .3), (11.4, 12.6, 8.6), SK, rot=M).blob(H(5.4, 0, -13 - op), (6.8, 8, 4.4), SK, rot=M).limb(H(-3, 0, -10), P(3 + p['lean'], -79 + p['bob'], -6), 9.4, 11, SK)
    for k in (-1, 1): S.blob(H(6.4, k * 6.8, -4.6), (5, 4.6, 4.2), SK2, rot=M).blob(H(3, k * 9, -11 - op * .5), (6, 4.6, 5), SK, rot=M)      # cheeks and jowls
    S.limb(H(10.4, -7, 5.8), H(10.4, 7, 5.8), 2.6, 2.6, SK)
    L = lambda v: ((v - C).dot(f), (v - C).dot(s), (v - C).z)
    def beard(v): a, b, z = L(v); return .16 * fig.smooth(-5.5, -9.5, z + abs(b) * .08) * fig.smooth(-9, -3, a) * (1 if z > -21 - op else 0)
    S.paint(beard, 0, shade); S.build(.45, mat=skin, relax=4)
    N = fig.Skin().limb(H(11, 0, 3), H(15, 0, -2), 2.4, 3.6, SK2).blob(H(16, 0, -2.6), (3.6, 4, 3.6), SK2, rot=M); [N.blob(H(13.4, k * 3.4, -3.4), (2.6, 2.2, 2.3), SK2, rot=M) for k in (-1, 1)]; N.paint(H(17.6, 0, -2.6), 3.4, '#ff8a6a' if not rage else '#ffa080', .8); N.build(.4, mat=skin, relax=2)
    for k in (-1, 1): E = fig.Skin().blob(H(-2.6, k * 13, -.6), (3, 1.9, 4.2), SK, rot=M).blob(H(-1.8, k * 14.2, -.2), (1.5, .9, 2.4), shade, rot=M); E.build(.4, mat=skin, relax=1)
    hair = kit.plain(HAIR, .7); W = fig.Skin()      # the broom: two wings that hang over the mouth; sideburns, eyebrows
    for k in (-1, 1): W.chain([H(14.6, 0, -6), H(13.6, k * 4.4, -6.5), H(11, k * 8.6, -8), H(7.4, k * 12, -11.4)], [2.5, 2.9, 2.5, 1.1], HAIR, 1.6)
    W.build(.42, 1500, .6, seed=3, length=.9, var=.4).visible_shadow = False; Q = fig.Skin()      # it throws no dark patch on the chin
    for k in (-1, 1): Q.limb(H(-1, k * 12, 4), H(.6, k * 12.2, -5), 2.2, 1.7, HAIR, 1.2)
    if c > .2 or rage: [Q.blob(H(-5, k * 9.6, 5), (7.4, 4.4, 6.4), HAIR, 1.6, (-.6, 0, -1), rot=M) for k in (-1, 1)]; Q.blob(H(-10.6, 0, 4), (5, 9.4, 8), HAIR, 1.6, (-.4, 0, -1), rot=M)
    else: Q.blob(H(-9.6, 0, 1), (5.4, 10, 8), HAIR, 1.4, (-.4, 0, -1), rot=M)
    Q.build(.45, 900, .6, seed=9, length=.9, var=.4)
    for k in (-1, 1):
        B = fig.Skin().limb(H(13.4, k * 1.8, 7.8 if not rage else 6.6), H(10.9, k * 8.8, 9.6 if not rage else 10.6), 1.9, 1.4, HAIR, 1.); B.build(.4, 160, .5, seed=5, length=.8, var=.3)
    if op:
        kit.ball(H(9.8, 0, -11.6 - op * .55), (6, 6.8, 1 + op * .6), kit.plain('#4a0a18', .5), 3); w = kit.plain('#fff6e4', .3)
        for k in range(-2, 3): kit.cyl(H(14.4 - abs(k) * .5, k * 2.1, -10.4), H(14.4 - abs(k) * .5, k * 2.1, -12.4), 1.15, 1.1, w, 8)
        if op > 3: kit.ball(H(12, 0, -12.4 - op * .85), (3.6, 4.4, 1.5), kit.plain('#e8607a', .35), 2)
    else: kit.cyl(H(12.6, -4, -11.6), H(12.8, 4, -11.4), .8, .8, kit.plain('#5a1e1c', .8), 8)
    if rage:
        for a, b in (((9.6, 8.4, 13), (10.6, 6.4, 10.6)), ((10.6, 6.4, 10.6), (9.6, 8.6, 9.4))): fig.Skin().limb(H(*a) , H(*b), .8, .8, '#a02430').build(.4, mat=skin, relax=0)      # a vein at the temple
        for k in range(5): q = H(-7 + k * 3, -3 + (k % 2) * 6, 15 - abs(k - 2) * .8); d = (f * (-.5 + (k % 3) * .3) + V((0, 0, 1)) + s * ((k % 2) - .5)).normalized(); kit.cyl(q - d * 2, q + d * 6, .9, .15, hair, 7)      # what is left on top
    # the glasses: a bar, two dark rims, arms to the ears
    dark = kit.plain('#141826', .35); kit.cyl(H(14, -4, 4.8), H(14, 4, 4.8), .9, .9, brass, 10)
    for k in (-1, 1): kit.cyl(H(11.4, k * 10.6, 4), H(-1, k * 13.4, 2.6), 1, 1, dark, 10); g = fig.Skin().blob(H(12.4, k * 6.2, 2), (1.6, 5.2, 4.4), '#174a78' if not rage else '#7a1220', rot=M @ Matrix.Rotation(k * -.32, 3, 'Z')); g.build(.4, mat=leather(.9), relax=1)
    fig.mark(H(14, 6.4, 1.8), lens(True, rage, p['glint'])); fig.mark(H(14, -6.2, 1.8), lens(False, rage, p['glint']))
    if c < 1: cap(H, M, C, c, brass)
    return C


def cap(H, M, C, c, brass):
    """A peaked cap; in the change of phase it flies off, turning over."""
    n0 = set(bpy.data.objects); T = fig.Skin().blob(H(-2.4, 0, 14.4), (17.6, 17.2, 5.4), UNI, rot=M).blob(H(1.4, 0, 16.6), (13, 13.6, 4.6), UNI2, rot=M).blob(H(-2, 0, 11), (14, 13.8, 5), UNI, rot=M); T.build(.5, mat=uniform(), relax=4)
    ring = lambda r, z, n=36: [H(-2 + math.cos(a) * 14 * r, math.sin(a) * 13.8 * r, z) for a in [k / n * TAU for k in range(n + 1)]]
    for z in (8.2, 9.8): fig.Skin().chain(ring(1.02, z), [1.5] * 37, '#1c2032').build(.45, mat=leather(.4), relax=1)
    fig.Skin().chain([H(-2 + math.cos(a) * 14.8, math.sin(a) * 14.6, 8 + .6) for a in [-1.15 + k / 16 * 2.3 for k in range(17)]], [1] * 17, '#ffc83c').build(.4, mat=brass, relax=0)      # the gold cord
    Z = fig.Skin(); [Z.chain([H(11.4 + i * 2.6 - (b / 10.6) ** 2 * (7 - i * .5), b * (1 - i * .06), 8.6 - i * .55) for b in [-10.6 + k * 1.93 for k in range(12)]], [1.35] * 12, '#2a3354') for i in range(5)]; Z.build(.42, mat=leather(1.), relax=2)      # the peak
    b = H(14.6, 0, 14); d = (f_ := (H(1, 0, 0) - H(0, 0, 0))) + V((0, 0, .25)); d.normalize(); kit.cyl(b - d, b + d * 1.4, 4.4, 4, brass, 6, .4); q = b + d * 2; pw = kit.plain('#7a2a1c', .5); r = M @ V((0, 1, 0))      # the badge, a paw behind bars
    kit.ball(q - V((0, 0, .8)), (1.7, 1.2, 1.4), pw, 2); [kit.ball(q + r * (k * 1.5) + V((0, 0, 1.2 - abs(k) * .5)), .75, pw, 1) for k in (-1, 0, 1)]
    if c > 0:
        o = H(-1, 0, 11); R = Matrix.Translation(o + V((-c * 28, -6, c * 36 - c * c * 25))) @ Matrix.Rotation(-c * 2.4, 4, 'Y') @ Matrix.Translation(-o)
        for x in bpy.data.objects:
            if x not in n0: x.matrix_world = R @ x.matrix_world


arm.rage = 0
_build = build


def build(pose): arm.rage = pose['rage']; _build(pose)
