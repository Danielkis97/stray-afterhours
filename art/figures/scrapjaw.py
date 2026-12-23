"""Scrapjaw, the Junkyard Brute: a robot somebody welded out of wrecks. His head is the front of a crushed taxi, the
bent bonnet his brow, the bumper with bulldozer teeth his jaw; wheels for shoulders, a car door over the furnace in his
chest, a drum of rockets on his back, a circular saw and a crane claw. Everything is built facing the viewer and then
turned, so the face can be read from far away. Joints as in gfx/boss_scrapjaw; poses from the game."""
import math
import bpy
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, lean=0, sq=0, jaw=0, hp=0, lx=14, ly=0, rx=-16, ry=0, sx=30, sy=-52, cx=-6, cy=-54, cl=.4, spin=0, saw=1, pod=0, fire=0, lit=0, open=0, rage=0)
TAU = math.tau


def norm(q, v):
    q = dict(q); q['fire'] = int(q['fire'] > 0); q['lit'] = int(q['laser'] > 0); q['spin'] = round(q['spin'] % (math.tau / 16), 3)
    return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'fly', 'laser', 'la', 'thrust', 'heat', 'vent', 'steam', 'dust')}


def P(x, y, d=0): return fig.at(x - 4, y - 2, d)


def plate(pts, d0, d1, mat, bevel=.6):
    dm = (d0 + d1) / 2; return kit.prism([(P(x, y, dm).x, P(x, y, dm).z) for x, y in pts], d0, d1, mat, bevel)


def placed(T, n0, m0):
    """Everything built since n0 and m0 is moved from its own axes to its place in the figure."""
    for o in bpy.data.objects:
        if o not in n0: o.matrix_world = T @ o.matrix_world
    fig.MARKS[m0:] = [(T @ q[0], *q[1:]) for q in fig.MARKS[m0:]]


def wheel(c, ax, r, w, rub, chrome, dark):
    """A tyre with tread and a hub cap, its axle along ax."""
    ax = ax.normalized(); u = ax.cross(V((0, 0, 1))); u = u.normalized() if u.length > .1 else V((1, 0, 0)); o = ax.cross(u); kit.cyl(c - ax * w, c + ax * w, r, r, rub, 40, 2.2)
    for k in range(18): a = k / 18 * TAU; q = c + (u * math.cos(a) + o * math.sin(a)) * r; kit.cyl(q - ax * w * .9, q + ax * w * .9, 1.3, 1.3, rub, 6)
    kit.cyl(c + ax * w, c + ax * (w + .8), r * .66, r * .62, chrome, 32, .4); kit.cyl(c + ax * (w + .7), c + ax * (w + 1.2), r * .46, r * .44, dark, 28, .2); kit.ball(c + ax * (w + 1), r * .24, chrome, 3)
    for k in range(5): a = k / 5 * TAU; q = c + (u * math.cos(a) + o * math.sin(a)) * r * .46 + ax * (w + 1.1); kit.ball(q, 1.1, chrome, 1)


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; op = max(p['open'], rage); ct, st = math.cos(p['lean']), math.sin(p['lean']); HIP = (-2, -46 + p['bob'])
    def F(x, y): dx, dy = x, (y + 46) * (1 - p['sq'] * .08); return HIP[0] + dx * ct - dy * st, HIP[1] + dx * st + dy * ct
    m = dict(rust=kit.painted('#a2502c', rust=.6, grime=.45, gloss=.45, metal=.25, wear=.7, seed=1), steel=kit.painted('#7484a4', rust=.2, grime=.4, gloss=.35, metal=.5, wear=.9, seed=2), chrome=fig.metal('#e6ecf8', .16), rub=kit.plain('#2a2a34', .75), dark=kit.plain('#1a1a22', .5),
             teal=kit.painted('#2f9a90', rust=.35, grime=.4, gloss=.3, metal=.2, wear=.8, seed=3), red=kit.painted('#d8342e', rust=.15, grime=.3, gloss=.2, metal=.2, coat=.6, wear=.6, seed=4), yel=kit.painted('#ffc21e', rust=.22, grime=.3, gloss=.3, metal=.1, coat=.4, wear=.6, seed=5), glass=kit.painted('#4a86b0', 0, .1, .05, coat=1., wear=0))
    # --- exhaust stacks and the drum of rockets behind the far shoulder
    for x, h in ((-27, 32), (-19, 26)): a, b = F(x, -98), F(x - 3, -98 - h); kit.cyl(P(*a, 12), P(*b, 12), 3.6, 3.2, m['chrome'], 16); kit.cyl(P(*b, 12), P(b[0] - .6, b[1] - 3, 12), 4.4, 4.4, m['steel'], 16, .3)
    pa = -p['pod'] * .9; pv = lambda x, y: F(-24 + (x + 24) * math.cos(pa) - (y + 104) * math.sin(pa), -104 + (x + 24) * math.sin(pa) + (y + 104) * math.cos(pa))
    a, b = pv(-50, -106), pv(-12, -106); kit.cyl(P(*a, 9), P(*b, 9), 10, 10, m['teal'], 28, .5)
    for t in (.1, .5, .9): c0, c1 = pv(-50 + 38 * t - 1, -106), pv(-50 + 38 * t + 1, -106); kit.cyl(P(*c0, 9), P(*c1, 9), 10.7, 10.7, m['chrome'], 28, .2)
    for k in range(4):
        if p['fire'] and k % 2 == 0: continue
        q0, q1 = pv(-44 + k * 8.6, -114), pv(-44 + k * 8.6, -124 - p['pod'] * 3); kit.cyl(P(*q0, 8), P(*q1, 8), 3.2, 3.2, m['red'] if k % 2 else m['yel'], 16, .3); q2 = pv(-44 + k * 8.6, -129 - p['pod'] * 3); kit.cyl(P(*q1, 8), P(*q2, 8), 3.2, .4, m['chrome'], 16)
    # --- the hulk, built upright facing the viewer, then turned and leaned
    n0, m0 = set(bpy.data.objects), len(fig.MARKS); hulk(m, op)
    placed(Matrix.Translation(P(*HIP, 0)) @ Matrix.Rotation(p['lean'], 4, 'Y') @ Matrix.Rotation(math.radians(16), 4, 'Z') @ Matrix.Diagonal((1, 1, 1 - p['sq'] * .08, 1)), n0, m0)
    leg(F, -14, p['rx'] - 3, p['ry'], p['bob'], 5, m); leg(F, 15, p['lx'] + 4, p['ly'], p['bob'], -8, m)
    # --- shoulders on wheels, the crane claw, the saw
    for s, d in ((-31, -13), (33, -16)): wheel(P(*F(s, -95), d), V((s * .014, -1, .2)), 12.6, 5, m['rub'], m['chrome'], m['red'])
    claw(F, p, m); saw(F, p, m)
    n0, m0 = set(bpy.data.objects), len(fig.MARKS); head(p, m, rage or p['lit']); c = F(9, -104)
    placed(Matrix.Translation(P(*c, -14)) @ Matrix.Rotation(p['lean'] + p['hp'], 4, 'Y') @ Matrix.Rotation(math.radians(24), 4, 'Z') @ Matrix.Scale(1.14, 4), n0, m0); fig.tidy()


def hulk(m, op):
    """Hips at the origin, z up, the front towards -y."""
    kit.prism([(-19, 6), (19, 6), (31, 32), (30, 57), (-30, 57), (-31, 32)], -15, 15, m['rust'], 2.6); kit.box(-33, 33, -16.6, 16, 49, 60, m['steel'], 1.6); kit.box(-24, 24, -14, 12, 58, 64, m['dark'], 1.4)
    kit.prism([(-29, 26), (-15, 26), (-13, 47), (-28, 47)], -17, -14, m['teal'], .7); kit.box(-32.4, -30, -9, 9, 26, 46, m['yel'], .5)
    for k in range(7): kit.ball(V((-27 + k * 9, -17, 54.5)), 1.5, m['chrome'], 2)
    for z in (30, 43): kit.ball(V((-26, -17.4, z)), 1.1, m['chrome'], 2); kit.ball(V((-17, -17.4, z)), 1.1, m['chrome'], 2)
    wheel(V((0, 0, 3)), V((0, 0, 1)), 22, 5.6, m['rub'], m['dark'], m['dark'])      # a tyre for a belt
    for x0, z0, x1, z1 in ((-22, 14, -18, 24), (20, 12, 26, 26)): kit.cyl(V((x0, -14, z0)), V((x1, -15.4, z1)), 1.6, 1.6, m['yel'], 10)      # cables
    c = V((6, 0, 29))
    if op < 1:      # the car door, sliding off as he heats up
        o = op * 9; kit.prism([(-9 + o, 10), (21 + o, 10), (24 + o, 34), (18 + o, 47), (-4 + o, 47), (-9 + o, 34)], -20, -15, m['red'], 1.2); kit.prism([(-5 + o, 33), (20 + o, 33), (15.6 + o, 44), (-2 + o, 44)], -20.6, -19.6, m['glass'], .4)
        kit.box(-6 + o, 1 + o, -21.6, -19.6, 27, 29.4, m['chrome'], .5); kit.cyl(V((-8 + o, -20.4, 20)), V((21.6 + o, -20.4, 20)), 1., 1., m['chrome'], 10); kit.cyl(V((2 + o, -20.8, 43)), V((9 + o, -20.8, 35)), .6, .6, kit.plain('#f2fbff', .2), 6); kit.cyl(V((9 + o, -20.8, 35)), V((13 + o, -20.8, 41)), .5, .5, kit.plain('#f2fbff', .2), 6)
        kit.ball(V((-3 + o, -19.6, 16)), (4, 1, 3.4), m['teal'], 2)
    else:
        r = 11.5; ring = kit.cyl(c + V((0, -13, 0)), c + V((0, -20, 0)), r + 4, r + 3, m['steel'], 36, .8); kit.cut(ring, kit.cyl(c + V((0, -8, 0)), c + V((0, -26, 0)), r, r, m['steel'], 36))
        for k in range(8): a = k / 8 * TAU; kit.ball(c + V((math.cos(a) * (r + 2), -20, math.sin(a) * (r + 2))), 1.3, m['chrome'], 2)
        kit.ball(c + V((0, -13, 0)), (r * .97, 5, r * .97), kit.glow('#ff4a12', 2.), 3); kit.ball(c + V((0, -16, 0)), (r * .7, 3.6, r * .7), kit.glow('#ff9a2a', 2.4), 3); kit.ball(c + V((0, -18.4, 0)), (r * .36, 2, r * .36), kit.glow('#fff2b0', 3), 3)
        for k in range(3): kit.cyl(c + V((-7 + k * 7, -20.4, -11)), c + V((-7 + k * 7, -20.4, 11)), 1.3, 1.3, m['dark'], 10)      # the furnace grate


def arm(F, sx, sy, hx, hy, bendv, D, m):
    s = F(sx, sy); ex, ey = bend(*s, hx, hy, 26, 26, bendv)[:2]; a, e, h = P(*s, D + 4), P(ex, ey, D), P(hx, hy, D - 2); u = (h - e).normalized()
    kit.cyl(a, e, 8, 7.4, m['rust'], 22, 1); kit.ball(e, 7.6, m['steel'], 3); kit.cyl(e + V((0, -7, 0)), e + V((0, -8.6, 0)), 4, 3.6, m['chrome'], 20, .4); kit.cyl(e, h, 6.4, 7.6, m['yel'], 22, 1)
    for t in (.36, .7): q = e.lerp(h, t); kit.cyl(q - u * 1.6, q + u * 1.6, 7.8, 7.8, m['dark'], 22, .3)
    kit.cyl(a.lerp(e, .3) + V((-5, -7, 0)), e.lerp(h, .3) + V((-4, -7, 0)), 1.7, 1.7, m['chrome'], 10); return ex, ey


def claw(F, p, m):
    hx, hy = p['cx'], p['cy'] + p['bob']; arm(F, -29, -90, hx, hy, 1, -14, m); D = -19; kit.ball(P(hx, hy, D), 7, m['steel'], 3)
    for k in (-1, 0, 1):
        a = math.pi / 2 + k * (.42 + p['cl'] * .5); bb = a - k * .8; c = (hx + math.cos(a) * 10, hy + math.sin(a) * 10); t = (c[0] + math.cos(bb) * 10, c[1] + math.sin(bb) * 10); dz = D - 2 - abs(k) * 2
        kit.cyl(P(hx, hy, dz), P(*c, dz), 3.2, 2.9, m['chrome'], 12, .3); kit.ball(P(*c, dz), 3.3, m['red'], 2); kit.cyl(P(*c, dz), P(*t, dz), 3, .5, m['chrome'], 12, .3)


def saw(F, p, m):
    hx, hy = p['sx'], p['sy'] + p['bob']; ex, ey = arm(F, 28, -90, hx, hy, -1, -20, m); l = math.hypot(hx - ex, hy - ey) or 1; s = (hx + (hx - ex) / l * 8, hy + (hy - ey) / l * 8); D = -31
    kit.ball(P(hx, hy, -24), 7.4, m['steel'], 3)
    if p['saw'] <= .5: kit.cyl(P(*s, -24), P(*s, -33), 3.6, 3, m['chrome'], 16, .3); return
    c = P(*s, D); ax = V((0, -1, 0)); blade = fig.metal('#f0f4ff', .24); kit.cyl(P(*s, -23), c, 4, 4, m['dark'], 16); kit.cyl(c - ax * .5, c + ax * .5, 14, 14, blade, 48, .1); kit.cyl(c - ax * .5, c + ax * .9, 9, 8.4, m['steel'], 32, .2); kit.cyl(c, c + ax * 2, 4.4, 3.8, m['red'], 20, .4); kit.ball(c + ax * 2, 1.6, m['chrome'], 2)
    for k in range(14):
        a = p['spin'] + k / 14 * TAU; q = lambda r, b: (lambda w: (w.x, w.z))(P(s[0] + math.cos(b) * r, s[1] + math.sin(b) * r, D)); kit.prism([q(13.4, a), q(18.4, a + .2), q(13.4, a + .36)], c.y - .5, c.y + .5, blade, .05)


def leg(F, hx, fx, lift, bob, D, m):
    h = F(hx, -44); fy = -8 - lift + (bob + 6 if bob < -6 else 0); kx, ky = bend(*h, fx, fy, 24, 24, -1 if hx > 0 else 1)[:2]; a, k, f = P(*h, D), P(kx, ky, D - 3), P(fx, fy, D)
    kit.cyl(a, k, 9.6, 8.4, m['rust'], 22, 1); kit.ball(k, 8, m['steel'], 3); kit.cyl(k + V((0, -7, 0)), k + V((0, -9, 0)), 4.6, 4, m['yel'], 20, .4); kit.cyl(k, f, 7, 8.6, m['steel'], 22, 1); kit.cyl(a.lerp(k, .4) + V((6, -7, 0)), k.lerp(f, .5) + V((5, -7, 0)), 1.8, 1.8, m['chrome'], 10)
    c = P(fx + 2, fy + 5, D - 4); kit.box(c.x - 13, c.x + 13, c.y - 9, c.y + 9, c.z - 5, c.z + 4, m['dark'], 2.4); kit.box(c.x - 11.6, c.x + 11.6, c.y - 10.4, c.y + 6, c.z - 1, c.z + 6, m['yel'], 1.8)
    for j in range(4): x = c.x - 8.4 + j * 5.6; kit.box(x - 1.5, x + 1.5, c.y - 10.9, c.y - 9.8, c.z - .4, c.z + 5, m['dark'], .2)      # hazard stripes on the boots


def head(p, m, hot):
    """The front of a taxi: neck at the origin, face towards -y, z up."""
    jw = p['jaw'] * 9; Y = -15
    kit.prism([(-19, -3), (19, -3), (20, 9), (17, 15), (-17, 15), (-20, 9)], Y, 12, m['yel'], 2.2)      # wings and nose
    kit.prism([(-15, 15), (15, 15), (11.4, 25), (-11.4, 25)], -5, 11, m['yel'], 1.6); kit.prism([(-13, 16), (13, 16), (10, 23.4), (-10, 23.4)], -5.8, -4.6, m['glass'], .4); kit.cyl(V((-7, -6.2, 22)), V((1, -6.2, 17)), .7, .7, kit.plain('#f2fbff', .2), 6)
    kit.box(-9, 9, -2, 5, 25, 31.4, kit.glow('#ffe9a0', 1.1) if not hot else kit.glow('#ff5a3a', 1.6), 1.); [kit.box(x - 1.3, x + 1.3, -2.6, -1.8, 26.4, 30, m['dark'], .2) for x in (-6, -2, 2, 6)]      # the roof sign
    for k in range(10): x = -17.1 + k * 3.8; kit.box(x - 1.9, x + 1.9, Y - .5, Y + .6, 9.8 + (k % 2) * 1.9, 11.7 + (k % 2) * 1.9, m['dark'], .1)      # chequered band
    kit.box(-15, 15, Y - .8, Y + 2, -4, 1.6, m['dark'], .6)
    for k in range(7): x = -12 + k * 4; kit.cyl(V((x, Y - 1.6, 2.4)), V((x + .4, Y - 2, -3.8)), 1.9, .3, m['chrome'], 10)      # upper teeth
    kit.cyl(V((-17, Y - 1, 2.6)), V((17, Y - 1, 2.6)), 1.6, 1.6, m['chrome'], 14, .3)
    if jw > 1: kit.box(-13, 13, -10, 4, -6 - jw, -2, kit.glow('#ff6a1a', 1.2 if jw > 4 else .5), .4)
    z = -8 - jw; kit.prism([(-20, z + 3.6), (20, z + 3.6), (17, z - 6.6), (-17, z - 6.6)], Y - 3, 8, m['steel'], 1.6); kit.cyl(V((-21, Y - 3, z + 1.4)), V((21, Y - 3, z + 1.4)), 2.8, 2.8, m['chrome'], 20, .6)      # the bumper is his jaw
    for k in range(6): x = -12.5 + k * 5; kit.cyl(V((x, Y - 3.6, z + 2.6)), V((x + .3, Y - 4, z + 8.6)), 2.1, .3, m['chrome'], 10)
    kit.box(-6.4, 6.4, Y - 4.2, Y - 2.6, z - 5.4, z - 1.6, kit.plain('#f4f0dc', .5), .4)
    for s in (-1, 1):
        kit.cyl(V((s * 18.6, -2, 0)), V((s * 18.6, -2, z)), 2, 2, m['dark'], 12)
        e = V((s * 10.8, Y - .6, 6)); kit.cyl(e + V((0, 2, 0)), e + V((0, -1.4, 0)), 6.4, 6, m['chrome'], 30, .6); kit.ball(e + V((0, -1, 0)), (5.2, 1.6, 5.2), kit.glow('#ff2a22' if hot else '#ffb02a', 1.1), 3)
        T = Matrix.Translation(V((s * 10.6, Y - 1.4, 11.2))) @ Matrix.Rotation(s * -.42, 4, 'Y'); b = kit.box(-9.4, 9.4, -3.4, 5, -1.7, 1.9, m['yel'], .8); b.matrix_world = T @ b.matrix_world      # bent bonnet: his brow
        kit.box(s * 20 - 1.6, s * 20 + 1.6, -6, -2, 9, 11, m['dark'], .3); kit.box(s * 24 - 2.6, s * 24 + 2.6, -6.6, -4, 8, 14, m['chrome'], .8)      # mirrors for ears
        I, O = ('ffd0b0', 'ff3a22') if hot else ('fff4c0', 'ffb42a'); W = 'ffffff'
        fig.mark(e + V((s * -1, -3, -.6)), dict(rows=['kk....k', 'kIkkkIk', '.IIkkI.', '.OIkkI.', '..OIO..'] if s < 0 else ['k....kk', 'kIkkkIk', '.IkkII.', '.IkkIO.', '..OIO..'], pal=dict(k='1a0c10', I=I, O=O, W=W)))
