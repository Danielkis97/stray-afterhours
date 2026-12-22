"""Birds, bugs, drones, the bin mimic and the sewer gator. Frames and timing follow gfx/flyers and gfx/oddities."""
import math, random
import bpy, bmesh
import fig, kit
from fig import V, up, lin
from mathutils import Matrix
TAU = math.tau; P = lambda x, y, d=0: V((x, d, -y))
ball, cyl, box, plain, glow = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow


def eye(p, c, lit, big=True): fig.mark(p, dict(rows=['ooo', 'oIW'] if big else ['oI'], pal=dict(I=('#ff5a3a' if lit else c)[1:])))


def turned(a):
    R = Matrix.Rotation(a, 4, 'Z')
    for i, (v, *r) in enumerate(fig.MARKS): fig.MARKS[i] = (R @ v, *r)
    kit.turn(a)


def pitched(a, c):
    M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation(-c)
    for o in bpy.data.objects:
        if not o.get('keep'): o.matrix_world = M @ o.matrix_world
    for i, (v, *r) in enumerate(fig.MARKS): fig.MARKS[i] = (M @ v, *r)


def feather(a, b, w, n, mat, curve=.12):
    """One flat feather from quill to tip; n is the side it shows."""
    d = b - a; s = d.cross(n).normalized(); nn = s.cross(d).normalized(); bm = bmesh.new(); L = []; R = []
    for t, k in ((0, .35), (.3, .85), (.7, 1), (.9, .75), (1, .2)): q = a + d * t - nn * (t * t * d.length * curve); L.append(bm.verts.new(q - s * w * k)); R.append(bm.verts.new(q + s * w * k))
    for i in range(4): bm.faces.new((L[i], R[i], R[i + 1], L[i + 1]))
    o = kit.obj('feather', bm, mat); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .22; return o


BIRDS = dict(
    pigeon=dict(w=52, h=44, body=4.3, head=3, wing=11, beak=2.2, alt=14, eye='#ff7a3a', c='#a3a4bd', wc='#b6b8d0', tip='#44445c', neck='#3fa08c', neck2='#a06ad0', breast='#c4c4da', tail='#62627e', beakc='#4a4250',
                atk=[dict(flap=1, glow=1), dict(flap=-.5, glow=1, pitch=.3), dict(flap=-1, pitch=.8, beak=1, drop=1), dict(flap=.5, pitch=.3)]),
    seagull=dict(w=60, h=46, body=4.5, head=3.1, wing=14, beak=3.4, alt=14, eye='#ffd23a', c='#fafbff', wc='#b6bed2', tip='#2c2c3a', breast='#ffffff', tail='#fafbff', beakc='#ffc83a', spot=1,
                 atk=[dict(flap=1, glow=1, beak=1), dict(flap=.2, glow=1, pitch=.4, beak=1), dict(flap=-1, pitch=.9, beak=1, drop=1), dict(flap=.6, pitch=.2)]),
    crow=dict(w=56, h=44, body=4.3, head=3, wing=12.5, beak=3.4, alt=14, eye='#ff3a3a', c='#322c52', wc='#2c2a52', tip='#191830', breast='#383258', tail='#1e1c32', beakc='#3a3444', gloss=1,
              atk=[dict(flap=1, beak=1, glow=1), dict(flap=.6, beak=1, glow=1), dict(flap=-1, pitch=.7, drop=1), dict(flap=.4)]),
    bomber=dict(w=56, h=50, body=4.6, head=3.1, wing=12, beak=2.2, alt=18, eye='#ffd23a', c='#8d9e78', wc='#9fb088', tip='#49523c', breast='#b9c4a0', tail='#59664c', beakc='#4a4250', bomb=1,
                atk=[dict(flap=.8, glow=1), dict(flap=0, glow=1), dict(flap=.8, drop=1, fx=1), dict(flap=0)]),
)


def bird(kind, pose):
    b = BIRDS[kind]; p = {**dict(flap=0, pitch=0, beak=0, glow=0, fx=0, bob=0, drop=0), **pose}; B, H = b['body'], b['head']; y = -b['alt'] + p['bob']; S = fig.Skin(); C = P(0, y)
    fl = (-1, 0, -.15); S.blob(P(-.3, y), (B * 1.25, B * .82, B * .86), b['c'], 1.2, fl, rot=Matrix.Rotation(-.12, 3, 'Y')); S.blob(P(B * .55, y + B * .12), (B * .85, B * .8, B * .86), b['breast'], 1.2, fl); S.limb(P(-B * .8, y - .2), P(-B * 1.5, y + .1), B * .55, B * .25, b['c'], 1.2)
    hx, hy = B * 1.05 + p['beak'] * .5, y - B * .85; nk = b.get('neck', b['c']); S.limb(P(B * .5, y - B * .3), P(hx - .2, hy + H * .3), B * .62, H * .78, nk, 1.1); S.blob(P(hx, hy), (H, H * .9, H * .94), b['c'], .5, (-1, 0, -.2))
    if 'neck2' in b: S.paint(P(B * .75, y - B * .2, 0), (B * .8, B, B * .34), b['neck2'], .4)
    S.build(.26, 2600, .42, seed=3, var=.4, mat=None)
    mat = lambda c: plain(c, .35 if b.get('gloss') else .6); W, TT = mat(b['wc']), mat(b['tip'])
    for s in (-1, 1):      # arm, secondaries along it, long primaries fanned from the wrist
        th = p['flap'] * .95 + .12; L = b['wing']; r = P(B * .35, y - B * .35, s * B * .62); d1 = V((-.12, s * math.cos(th), math.sin(th))).normalized(); w = r + d1 * L * .42; th2 = th + p['flap'] * .3 - .1; d2 = V((-.5, s * math.cos(th2), math.sin(th2))).normalized(); n = d1.cross(V((1, 0, 0))) * -s; n.normalize()
        A = fig.Skin().limb(r, w, 1.7, 1.3, b['wc'], .8).limb(w, w + d2 * L * .25, 1.3, .6, b['wc'], .8); A.build(.25, 500, .4, var=.4)
        for i in range(7): q = r.lerp(w, i / 6); feather(q, q + V((-1, 0, 0)) * L * .52 + d1 * L * .06, L * .085, n, W)
        for i in range(6): t = i / 5; dd = (V((-1, 0, 0)) * (1 - t) * .95 + d2 * (.35 + t * .9)).normalized(); feather(w + d2 * t * L * .16, w + d2 * t * L * .16 + dd * L * (.56 + t * .14), L * .075, n, TT if i > 1 else W)
        for i in range(5): q = r.lerp(w, i / 4) + n * .35; feather(q, q + V((-1, 0, 0)) * L * .26, L * .08, n, W)
    for i in range(5): a = (i - 2) * .2; q = P(-B * 1.25, y + .1); feather(q, q + V((-math.cos(a), math.sin(a), -.12)) * B * 1.45, B * .26, V((0, 0, 1)), mat(b['tail']))
    m = plain(b['beakc'], .3); o = p['beak']; bx = hx + H * .75; c = P(bx, hy + .3); cyl(c + V((0, 0, .35)), c + V((b['beak'] + .4, 0, .35 + o * .9 - .3)), H * .36, .12, m, 14); cyl(c + V((0, 0, -.45)), c + V((b['beak'] * .85, 0, -.5 - o * 1.5)), H * .28, .1, m, 14)
    if b.get('spot'): ball(c + V((b['beak'] * .62, -.45, -.5 - o * .9)), .6, plain('#f03030', .4), 2)
    if b.get('spot') and o > .5: cyl(c + V((b['beak'] * .5, -2.2, -.2)), c + V((b['beak'] * .9, 2, .6)), .6, .6, plain('#ffd84a', .5), 4, smooth=False); cyl(c + V((b['beak'] * .8, -1.6, .5)), c + V((b['beak'] * .5, 2.2, -.3)), .55, .55, plain('#ffc83a', .5), 4, smooth=False)
    for s in (-1, 1):
        f = P(-.5, y + B * .78, s * B * .4); t = f + (V((1.4, 0, -2.2)) if p['drop'] else V((-1.9, 0, -.5))); cyl(f, t, .42, .4, plain('#ff8060', .5), 8)
        for k in (-.5, 0, .5): cyl(t, t + (V((1.3, k * 1.4, -.5)) if p['drop'] else V((-1.2, k, .1))), .34, .12, plain('#ff8060', .5), 6)
    if b.get('bomb'):
        g0 = P(hx + .1, hy - .5); cyl(g0 + V((0, -H * .98, 0)), g0 + V((0, H * .98, 0)), .5, .5, plain('#4a2c1c')); kit.cyl(g0 + V((-.2, 0, .3)), g0 + V((.35, 0, .2)), H * 1.04, H * 1.04, plain('#5a3420', .7), 28, .15)
        e = P(hx + H * .42, hy - H * .26, -H * .78); cyl(e, e + V((.5, -.8, .05)), 1.5, 1.6, fig.metal('#ffc860'), 20); fig.mark(e + V((.5, -.8, 0)), dict(rows=['gggg', 'gBWg', 'gBBg', '.gg.'], pal=dict(g='b87a2a', B='ff5a3a' if p['glow'] else '6ad0ff')))
        c = P(-.3, y + B * 1.05 + 2.6 + (6 if p['fx'] else 0)); ball(c, 2.7, kit.painted('#34364a', 0, .2, .25, coat=.6)); cyl(c + V((0, 0, 2.4)), c + V((.2, 0, 3.5)), .8, .8, fig.metal('#c8ccd8'), 12); ball(c + V((.5, 0, 4.1)), .7, glow('#ffb03a', 3), 2)
        if not p['fx']: cyl(c + V((0, -2.6, 1)), P(-.3, y, -B * .8), .3, .3, plain('#5a3420'), 6)
    else: eye(P(hx + H * .34, hy - H * .22, -H * .86), b['eye'], p['glow'])
    if b.get('extra'): b['extra'](P, hx, hy, H, y, B)
    if p['pitch']: pitched(p['pitch'], C)
    turned(-.42)


def roach(i):
    atk = i >= 4; f = i % 4; t = 1 if f % 2 else -1; sh = kit.painted('#a4521f', 0, .3, .2, coat=.8, wear=.1); leg = plain('#7a3e1c', .4); hd = kit.painted('#6a3214', 0, .2, .25, coat=.5)
    ball((-.4, 0, 3.5), (5.6, 3.7, 1.9), kit.painted('#7a3a16', 0, .3, .3))
    for s in (-1, 1): q = ball((0, 0, 0), (5.6, 1.95, 1.7), sh); q.matrix_world = Matrix.Translation((-.8, s * 1.7, 4.4)) @ Matrix.Rotation(s * (.75 if atk and f < 3 else 0), 4, 'Z') @ Matrix.Rotation(.45 if atk and f < 3 else 0, 4, 'Y')
    if atk and f < 3:
        for s in (-1, 1):
            for k in range(3): feather(V((1, s * 1, 5.4)), V((-7 + k, s * (3 + k * 2), 8.5 + k * .8 + f)), 1.1, V((0, 0, 1)), plain('#ffd9a0', .3))
    ball((4.6, 0, 4.1), (2, 2.6, 1.5), sh); ball((6.6, 0, 3.4), (1.4, 1.5, 1.2), hd)
    for s in (-1, 1):
        for k, x in enumerate((-2.4, 1, 3.8)): g = t * (1 if (k + (s > 0)) % 2 else -1); a = V((x, s * 1.6, 3)); kn = V((x - .6 + g * .6, s * 4.4, 3.9)); e = V((x - 1.6 + (k - 1) * 1.6 + g * 1.4, s * 6, 0)); cyl(a, kn, .75, .6, leg, 8); cyl(kn, e, .6, .4, leg, 8)
        a = V((7.4, s * .6, 4)); m = a + V((2, s * 1.3, 2.6)); cyl(a, m, .5, .45, leg, 6); cyl(m, m + V((2.2, s * 1.2, -.2 + (f % 2) * .9)), .45, .35, leg, 6)
    fig.mark(V((7, -1.3, 3.7)), dict(rows=['I'], pal=dict(I='ff5a3a' if atk else 'fff0b0'))); turned(-.45)


def moth(i):
    atk = i >= 4; f = i % 4; fl = (1, .35, -.45, .35)[f] + (.3 if atk else 0); z = 10; B = fig.Skin().limb((-3.6, 0, z - 1), (0, 0, z), 1.5, 2, '#a8946c', 1.4).limb((0, 0, z), (2.6, 0, z + .4), 2.3, 1.8, '#e8dcb8', 2).blob((4, 0, z + .5), 1.7, '#b8a47c', .8); B.paint(lambda v: 1 if v.x < -.6 and v.x % 1.7 < .7 else 0, 0, '#6a5438'); B.build(.25, 900, .34, var=.2, length=.6)
    W = fig.Skin(); n = 0
    for s in (-1, 1):
        a = fl * .85 + .1; D = V((0, s * math.cos(a), math.sin(a)))
        def wing(root, pts, seed):
            g = kit.N('wing'); g.set('Base Color', g.mix(g.step(g.noise(.35, 3), .35, .65), kit.rgb('#d9c394'), kit.rgb('#fff0cc'))); g.set('Roughness', .8); bm = bmesh.new(); bm.faces.new([bm.verts.new(root + V((x, 0, 0)) + D * r * 1.2) for x, r in pts]); o = kit.obj('w', bm, g.m); o.modifiers.new('t', 'SOLIDIFY').thickness = .25; return o
        r = V((.6, s * 1, z + .6)); wing(r, ((1.8, 0), (4, 4), (4.6, 9), (3, 11.2), (-1.4, 10.4), (-4, 6), (-2, 0)), 1); wing(r + V((0, 0, -.5)), ((-1, 0), (-2.6, 5.5), (-5, 8), (-7.4, 6.4), (-6.6, 2.6), (-2.6, 0)), 2)
        N = V((1, 0, 0)).cross(D) * s
        N = N if N.z > 0 else -N
        for k, (R, c, l) in enumerate(((2.1, '#6a4a2a', 0), (1.55, '#ffb03a' if not atk else '#ff7a3a', .15), (1, '#5af0ff' if not atk else '#ff3a2a', .9))):
            for side in (-1, 1): c0 = r + V((.4, 0, 0)) + D * 8 + N * side * (.2 + k * .07); cyl(c0, c0 + N * side * .08, R, R, glow(c, l) if l else plain(c), 20)
        for q in range(5): a0 = V((5.2, s * .6, z + 1.6)) + V((.5, s * .42, .55)) * q; cyl(a0, a0 + V((.5, s * .42, .55)), .26, .2, plain('#8a744c'), 6); cyl(a0 + V((-.6, s * .9, .1)), a0 + V((.6, -s * .5, .2)), .18, .18, plain('#8a744c'), 6)
    fig.mark(V((4.9, -1.3, z + .8)), dict(rows=['oI'], pal=dict(I='ff5a3a' if atk else 'ffffff'))); turned(-.75)


def rotor(c, r, f, col='#c8d0e4'):
    cyl(c - V((0, 0, .8)), c + V((0, 0, .5)), .7, .6, plain('#2a2e3c', .4), 14)
    for k in (0, 1): a = f * .9 + k * math.pi; e = c + V((math.cos(a) * r, math.sin(a) * r, .2)); feather(c + V((0, 0, .2)), e, .75, V((0, 0, 1)), plain(col, .35), 0)
    g = kit.N('blur'); g.set('Base Color', (.7, .8, 1)); g.set('Alpha', .22); cyl(c + V((0, 0, .1)), c + V((0, 0, .16)), r, r, g.m, 32)


def drone(i):
    atk = i - 3 if i >= 4 else 0; atk = min(3, atk); f = i % 4; z = 15 - math.sin(f * 1.6) * .8; lit = atk > 0; hull = kit.painted('#5d6a8c', 0, .4, .3, coat=.4); dk = kit.painted('#2c3040', 0, .3, .4)
    for x in (-1, 1):
        for y in (-1, 1): e = V((x * 7.6, y * 5.2, z + 2)); cyl(V((x * 2.5, y * 2, z + .5)), e, 1, .75, dk, 12); cyl(e - V((0, 0, 1.2)), e + V((0, 0, .9)), 1.2, 1.1, hull, 16, .2); rotor(e + V((0, 0, 1.5)), 4.4, f + x + y)
    ball((0, 0, z), (5.6, 4.2, 3.4), hull); box(-4, 3, -2.6, 2.6, z + 1.8, z + 3.6, dk, .7); box(-5.8, -4.6, -2, 2, z - .8, z + .6, kit.plain('#ffb03a', .4), .2)
    cyl((2.6, -1.5, z - .4), (6.2, -2.6, z - .6), 2.2, 2, dk, 24, .3); cyl((5.9, -2.5, z - .6), (6.5, -2.7, z - .62), 1.6, 1.6, glow('#ff3a3a' if lit else '#5af0ff', 2.5), 24)
    cyl((-1.5, 0, z - 3.6), (4.6, 0, z - 4), 1.9, 1.7, dk, 20, .4)
    for a in range(4): t = a * math.pi / 2 + i * .7; cyl((4, math.cos(t) * .85, z - 4 + math.sin(t) * .85), (8, math.cos(t) * .75, z - 4.2 + math.sin(t) * .75), .42, .42, fig.metal('#a8b0c8'), 8)
    if lit: ball((9 + atk * .8, 0, z - 4.2), (2.2 + atk * .3, 1.3, 1.3), glow('#ffc84a', 4), 2); ball((9, 0, z - 4.2), 1, glow('#ffffff', 5), 2)
    for x in (-5.4, 4.2): ball((x, -3.1, z + 1.6), .55, glow('#ff3a4a' if f % 2 else '#4aff8a', 2), 2)
    turned(-.35)


def spotlight(i):
    lit = i >= 4; f = i % 4; z = 22 - math.sin(f * 1.4) * .8; hull = kit.painted('#a0683a', 0, .4, .35, coat=.3); dk = kit.painted('#33303c', 0, .3, .4); st = fig.metal('#d8deec')
    box(-6, 6, -2.6, 2.6, z - 1.4, z + 1.8, hull, 1.1); box(-4, 4, -2.8, 2.8, z - .3, z + .5, kit.plain('#ffd23a', .4), .1)
    for x in (-1, 1): e = V((x * 9, 0, z + 1.8)); cyl((x * 5, 0, z + .4), e, 1, .8, dk, 12); cyl(e - V((0, 0, 1)), e + V((0, 0, 1)), 1.3, 1.2, hull, 16, .2); rotor(e + V((0, 0, 1.5)), 5.4, f + x)
    for x in (-1, 1): cyl((x * 4.6, 0, z - 1), (x * 4.6, 0, z - 4.4), .6, .6, dk, 10)
    c = V((0, 0, z - 4.2)); cyl(c + V((0, .3, 1.8)), c + V((0, -.8, -2.6)), 2.8, 4.4, st, 32, .4); cyl(c + V((0, -.8, -2.6)), c + V((0, -.95, -3.1)), 4.6, 4.6, dk, 32, .2); cyl(c + V((0, -.95, -3)), c + V((0, -1., -3.3)), 3.9, 3.9, glow('#fff6c8', 3.4 if lit else 1.4), 32)
    for a in range(4): t = a * TAU / 4 + .5; cyl(c + V((math.cos(t) * 3, math.sin(t) * 3, .6)), c + V((math.cos(t) * 4, math.sin(t) * 4, -2)), .3, .3, dk, 6)
    ball((5.4, -2.8, z + .2), .6, glow('#ff3a4a' if f % 2 else '#ffb03a', 2), 2); turned(-.25)


def mimic(i):
    atk = (1, 2, 3, 3)[i - 4] if i >= 4 else 0; f = i % 4; hop = 0 if atk else (0, 2, 3, 1)[f]; sq = 1 - (.06 if not atk and f == 0 else 0); op = (0, .4, 1, 1, .5)[atk if i < 7 else 4]; g = kit.painted('#3f9468', .25, .8, .4, wear=.9); g2 = kit.painted('#347a58', .3, .8, .4, wear=.9); z = hop; H = 17 * sq
    n = 20
    for k in range(n): a = k / n * TAU; c, s = math.cos(a), math.sin(a); cyl((c * 5.9, s * 5.2, z + 1.2), (c * 7, s * 6.2, z + H - .6), .75, .9, g, 8)
    cyl((0, 0, z + .4), (0, 0, z + H - .6), 6, 7.1, g2, 40); cyl((0, 0, z + .2), (0, 0, z + 1.6), 6.6, 6.7, g2, 40, .4); cyl((0, 0, z + H - 1.6), (0, 0, z + H), 7.7, 7.8, g, 40, .5); cyl((0, 0, z + H - .2), (0, 0, z + H + .1), 6.9, 6.9, plain('#4a0818', .6), 40)
    if op:
        iv = plain('#fffbe8', .3)
        for k in range(14): a = k / 14 * TAU; q = V((math.cos(a) * 6.6, math.sin(a) * 6, z + H)); cyl(q, q + V((-math.cos(a) * .6, -math.sin(a) * .6, 2.3 + (k % 2) * .9)), .95, .08, iv, 8)
        ball((0, 1, z + H - .6), (6, 5, 1.6), plain('#8a1030', .4), 3)
    M = Matrix.Translation((-7, 0, z + H + .6)) @ Matrix.Rotation(-op * 1.05, 4, 'Y'); L0 = set(bpy.data.objects); cyl((7, 0, 0), (7, 0, 1.5), 8, 7.4, g, 40, .5); cyl((7, 0, 1.2), (7, 0, 2.6), 6, 4.4, g, 40, .5); cyl((5, 0, 2.8), (9, 0, 2.8), .55, .55, fig.metal('#c8d0dc'), 10)
    if op:
        for k in range(12): a = k / 12 * TAU; q = V((7 + math.cos(a) * 6.6, math.sin(a) * 6.2, 0)); cyl(q, q + V((-math.cos(a) * .6, -math.sin(a) * .6, -2.6)), .95, .08, plain('#fffbe8', .3), 8)
    for o in bpy.data.objects:
        if o not in L0: o.matrix_world = M @ o.matrix_world
    if op > .8: T = fig.Skin().chain([V((1, -1, z + H + .4)), V((6, -4, z + H + 1.6)), V((10, -6, z + H - 2)), V((12 + atk, -7, z + H - 5.5))], (2, 1.9, 1.7, 1.1), '#ff4a7a'); T.build(.28, mat=plain('#ff4a7a', .25))
    ey = V((0, -7.6, z + H - 4.6)); fig.mark(ey, dict(rows=['oo.....oo', 'oIIo.oIIo', '.oIo.oIo.'], pal=dict(I='ff3a3a' if atk else 'ffd23a')))
    for s in (-1, 1): box(s * 3.4 - 1.5, s * 3.4 + 1.5, -5.4, -2.6, hop * .3, 1.4 + hop * .3, plain('#2a2e3a', .5), .5)
    turned(-.2)


def gator(i):
    atk = (1, 2, 3, 3)[i - 4] if i >= 4 else 0; f = i % 4; sink = -2.4 if atk == 1 else 0; rise = (0, 0, 5, 2)[atk] if i < 7 else 1; z = 4.6 + sink + rise; S = fig.Skin(); G, D, Bl = '#62b05a', '#2f6a3e', '#f0f0b4'; ja = (.6, .75)[atk == 2] if atk >= 2 else .08
    S.limb((-10, 0, z), (2, 0, z + .4), 3.6, 4.3, G).limb((2, 0, z + .4), (10, 0, z + .2), 4.3, 3.1, G); S.blob((0, 0, z - .3), (10, 5.2, 3.3), G); pts = [V((-10, 0, z))]; rs = [3.4]
    for k in range(7): pts.append(pts[-1] + V((-3.3, math.sin(f * TAU / 4 + k * .75) * 1.5, -.35 if k < 5 else .1))); rs.append(3.3 - k * .42)
    S.chain(pts, rs, G); S.paint(lambda v: 1 if v.z < z - 1.5 and abs(v.y) < 3.6 and v.z > z - 4 and -13 < v.x < 11 else 0, 0, Bl); S.paint(lambda v: .6 if (v.x + .6 * abs(v.y)) % 4.4 < 1.5 and v.z > z - .6 else 0, 0, D)
    for k, (x, s) in enumerate(((-7.5, -1), (-7.5, 1), (6.5, -1), (6.5, 1))): a = math.sin(f * TAU / 4 + (k % 3) * 2.2) * 2; q = V((x, s * 4, z - .6)); kn = V((x - 1 + a * .4, s * 6.4, z - 1)); e = V((x + a, s * 6.6, max(.8, .8 + rise * .4))); S.limb(q, kn, 2.1, 1.6, G).limb(kn, e, 1.5, 1.1, G).limb(e, e + V((1.8, s * .3, -.1)), 1.1, .7, D)
    hz = z + .6 + (rise * .3); S.blob((11.5, 0, hz), (3.4, 3.2, 2.5), G); up_ = V((math.cos(ja * .55), 0, math.sin(ja * .55))); S.limb((12, 0, hz + .3), V((12, 0, hz + .3)) + up_ * 9.6, 2.5, 1.5, G); tp = V((12, 0, hz + .3)) + up_ * 9.8; S.blob(tp + V((-.2, 0, .5)), (1.5, 1.8, 1.3), G); S.blob((11.4, -1.9, hz + 2.1), 1.5, G).blob((11.4, 1.9, hz + 2.1), 1.5, G)
    S.build(.3, mat=fig.cloth(None, rough=.35, wrinkle=.55, scale=1.1), relax=4); dn = V((math.cos(ja * .8), 0, -math.sin(ja * .8))); J = fig.Skin().limb((11.2, 0, hz - 1.3), V((11.2, 0, hz - 1.3)) + dn * 9.8, 2.1, 1.1, Bl); J.paint(lambda v: 0, 0, G); J.build(.28, mat=fig.cloth(None, rough=.4, wrinkle=.2))
    for k in range(15): x = 8 - k * 2.4; q = V((x, 0, z + 4 - max(0, -x - 8) * .16 - max(0, x - 4) * .12)); w = pts[min(7, max(0, int((-x - 10) / 3.3)))].y if x < -10 else 0; [cyl(V((x, w + s * (1.5 if x > -14 else .3), q.z - .7)), V((x - .5, w + s * (1.5 if x > -14 else .3), q.z + 1.2)), .95, .1, plain(D, .5), 6) for s in (-1, 1)]
    iv = plain('#fffbe8', .3); U = V((12, 0, hz + .3)); L0 = V((11.2, 0, hz - 1.3))
    for k in range(6):
        for s in (-1, 1):
            t = 2.6 + k * 1.3; q = U + up_ * t + V((0, s * (1.9 - k * .14), -1.5 + k * .14)); cyl(q, q + V((0, 0, -1.5)), .48, .05, iv, 6)
            if ja > .3: q = L0 + dn * t + V((0, s * (1.5 - k * .12), 1.2 - k * .1)); cyl(q, q + V((0, 0, 1.4)), .45, .05, iv, 6)
    if ja > .3: T = L0 + dn * 4.5 + V((0, 0, 1)); ball(T, (4.4, 1.2, .6), plain('#ff5a78', .3), 3)
    fig.mark(V((11.8, -3.2, hz + 2.6)), dict(rows=['ooo', 'oIo'], pal=dict(I='ff5a3a' if atk else 'ffd23a'))); turned(-.24)


FL = (1, .3, -.6, -1, -.3, .6)
FIGS = {k: (b['w'], b['h'], round(b['w'] * .48), b['h'] - 3, [dict(flap=x, bob=math.sin(i / 6 * TAU) * .8) for i, x in enumerate(FL)] + [dict(a, fx=1 if k == 'bomber' and j == 2 else 0) for j, a in enumerate(b['atk'])], lambda p, k=k: bird(k, p)) for k, b in BIRDS.items()}
FIGS.update(roach=(36, 26, 16, 23, range(8), roach), moth=(40, 36, 19, 33, range(8), moth), drone=(44, 34, 20, 31, range(8), drone), spotlight=(46, 42, 23, 39, range(8), spotlight), mimic=(50, 54, 22, 48, range(8), mimic), gator=(82, 42, 42, 36, range(8), gator))
