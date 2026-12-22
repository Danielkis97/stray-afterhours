"""Mother Murk, the First Nest: a lamprey's neck with a round mouth of teeth that rears out of a sac full of glowing eggs.
Joints as in gfx/boss_broodmother (head() there is the same curve); the poses come from the game (poses.cjs)."""
import math, random
import bpy
import kit, fig
from fig import V
from mathutils import Matrix
BASE = dict(bob=0, lean=0, rear=0, hx=0, hy=0, hp=0, jaw=.12, arm=0, reach=0, sac=0, ph=0, rage=0)
HIDE, DARK, BELLY, SAC, ROOT, LIT = '#2f8b9c', '#0c2c3c', '#e6cda6', '#a85c38', '#4a2220', '#eebb74'
P = fig.at; TAU = math.tau; ball, cyl, plain, glow = kit.ball, kit.cyl, kit.plain, kit.glow


def norm(q, v):
    q = {k: x for k, x in q.items() if k in BASE and k != 'rage'}; q['ph'] = round(q['ph'] % TAU, 3); return q


def never(n, v):
    """Phase one has no moves 3 to 5 and no phase change, phase two no bile: nobody ever sees those pictures."""
    return n.startswith(('wind3', 'wind4', 'wind5', 'rel3', 'rel4', 'rel5', 'go5', 'shift') if v == 0 else ('wind1', 'rel1'))


def ring(c, R, r, mat, rot=(0, math.pi / 2, 0), n=48):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=12, location=c, rotation=rot); o = bpy.context.object; o.data.materials.append(mat); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return o


def bez(a, b, c, d, t): u = 1 - t; return a * u ** 3 + b * 3 * u * u * t + c * 3 * u * t * t + d * t ** 3


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; bob = p['bob']; hx, hy = 44 + p['hx'] + p['lean'], -92 - p['rear'] * 26 + p['hy'] + bob * .6
    slime = fig.cloth(None, rough=.2, wrinkle=.35, scale=.35, gloss=.75); hide = fig.cloth(None, rough=.24, wrinkle=.16, scale=.45, gloss=.6)
    clutch(p, rage, bob, slime); neck(p, rage, bob, hx, hy, hide); mouth(p, rage, hx, hy); arms(p, bob, hide)


def clutch(p, rage, bob, slime):
    """The sac: skin stretched over eggs, sinews across it, roots that hold it to the stone."""
    k = p['sac']; w, h = 37 + k * 3.5, 32 + k * 3; cy = -34 + bob * .8; S = fig.Skin(); S.step = 1.1
    S.blob(P(-44, cy), (w, 25 + k * 2, h), SAC); S.blob(P(-60, cy + 10, -4), (24 + k, 20, 20), SAC); S.blob(P(-24, cy + 8, -5), (23, 20, 21), SAC); S.blob(P(-50, cy - 21 - k * 2, 2), (20, 16, 15), SAC); S.blob(P(-38, -5, 0), (47, 27, 6), ROOT)
    for i in range(15):      # roots over the floor
        a = i / 15 * TAU + .1; r = 49 + (i % 3) * 5; c, s = math.cos(a), math.sin(a) * .56; S.chain([V((-38 + c * 32, s * 32, 9)), V((-38 + c * 42, s * 41, 4.6)), V((-38 + c * r, s * r, 1.2))], (6.2, 4.2, 1.4), ROOT)
    for i in range(9):       # sinews from the neck down over the sac
        x = -76 + i * 8.2; y0 = cy - 27 + abs(i - 4) * 4.2; S.chain([P(-18 - i * .8, cy - 20 + i, -14), P((x - 26) * .55 - 8, y0 + 4, -21 - k * 2), P(x, cy + 6, -25 - k * 2), P(x - 3, -7, -23)], (2.6, 1.5, 1.4, 2.6), '#6a3226')
    S.paint(lambda v: .55 * fig.smooth(38, 66, v.z), 0, LIT); S.paint(lambda v: .6 * fig.smooth(20, 4, v.z), 0, ROOT); o = S.build(1.15, mat=slime, relax=2); sk = fig.skin(o)
    col = ('#ff4a1c', '#ff6a2a', '#ff8a44') if rage else ('#ff9c24', '#ffb43a', '#ffcf66'); dark = plain('#4a0f0a' if rage else '#5a2408', .5); lid = plain('#6a2c1e', .25)
    for i, (x, y, r) in enumerate(((-58, 2, 9), (-38, 6, 9.6), (-70, -13, 6.6), (-48, -15, 8.2), (-28, -10, 7), (-63, 16, 7.2), (-46, 21, 6.4), (-26, 17, 6.6), (-60, -27, 5.6), (-42, -31, 6), (-77, 4, 5), (-75, 19, 4.4), (-17, 6, 4.6))):
        y = min(cy + y, -8); r *= 1 + k * .12; d = sk(x, y, r * .2); c = P(x, y, d); ball(c, (r, r * .72, r * 1.14), glow(col[i % 3], .6 + k * .45 + rage * .25), 4); ring(c + V((0, -r * .12, 0)), r * 1.04, .95, lid, (math.pi / 2 - .24, 0, 0), 36).scale = (1, 1.12, 1)
        q = i * 1.9 + p['ph']; ball(c + V((math.cos(q) * r * .2, -r * .62, math.sin(q) * r * .22)), (r * .45, .7, r * .55), dark, 3); ball(c + V((-r * .36, -r * .66, r * .55)), (r * .2, .45, r * .28), glow('#fff6d8', 1.8), 2)      # something turns over inside
        if rage and i % 2 == 0:      # shells split
            for j in range(5): a = j / 5 * TAU + i; e = c + V((math.cos(a) * r * 1.05, -1, math.sin(a) * r * 1.15)); cyl(e, e + V((math.cos(a) * 3.2, -2.4, math.sin(a) * 3.2)), 1.7, .12, plain('#ffd9a0', .3), 7)
    b = plain('#eadfc2', .45)        # what she has eaten sticks in the slime: a skull and ribs at the foot of the sac
    for i in range(4): s = P(-84 + i * 5, -3, -27); cyl(s, s + V((-1.6, -1, 8.5 - i)), 1.1, .5, b, 9)
    c = P(-9, -8, -31); ball(c, (6.4, 6, 5.8), b, 4); ball(c + V((2.4, -2.6, -3.8)), (4, 3.6, 3), b, 3); [ball(c + V((x, -5.2, .4)), (1.5, 1.2, 1.8), plain('#180c10', .8), 2) for x in (-1.4, 3.2)]; [cyl(c + V((.6 + j * 1.5, -5.6, -4.4)), c + V((.6 + j * 1.5, -5.7, -6.6)), .6, .4, b, 6) for j in range(4)]


def neck(p, rage, bob, hx, hy, hide):
    a = P(-26, -28 + bob, -1); l = p['lean']; b = P(14 + l * .6, -10 + bob, -5); c = P(4 + l + p['hx'] * .5, (hy - 14) * .92, -2); d = P(hx, hy, -9) + V((-.75 * math.cos(p['hp']), .66, .75 * math.sin(p['hp']))) * 17; n = 19; pts, rs = [], []
    for i in range(n): t = i / (n - 1); v = bez(a, b, c, d, t); pts.append(v + V((math.sin(p['ph'] + t * 6) * 1.1 * math.sin(t * math.pi), 0, 0))); rs.append(21 - 8.5 * fig.smooth(0, .75, t) + 2.2 * fig.smooth(.8, 1, t) + (1.3 if i % 2 else 0) + math.sin(p['ph'] - t * 7) * .6)
    dirs = [(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(n)]; S = fig.Skin().chain(pts, rs, HIDE)
    def near(v): i = min(range(n), key=lambda i: (pts[i] - v).length_squared); return i, v - pts[i]
    def under(v):            # a pale belly down the inside of the curve, towards the viewer
        i, q = near(v); f = dirs[i]; s = V((f.z, -.75, -f.x)).normalized(); return .92 * fig.smooth(.34, .72, q.dot(s) / rs[i])
    def bands(v): i, q = near(v); t = i + q.dot(dirs[i]) / 5.2; return .62 if t % 2 < .62 else 0
    def back(v): i, q = near(v); f = dirs[i]; s = V((-f.z, .3, f.x)).normalized(); return .7 * fig.smooth(.35, .95, q.dot(s) / rs[i])
    S.paint(back, 0, DARK); S.paint(under, 0, BELLY); S.paint(bands, 0, DARK); o = S.build(1., mat=hide, relax=2); fin = plain('#ff7a5a' if rage else '#7af0d8', .25, .15)
    for i in range(3, n - 1):        # a torn comb down the back
        f = dirs[i]; s = V((-f.z, 0, f.x)).normalized(); q = pts[i] + s * (rs[i] - 1.5); L = 9 + 4 * math.sin(i / n * math.pi) + (i % 2) * 3; cyl(q, q + s * L - f * 5, 2.7, .25, fin, 8); cyl(q - f * 2.4, q + s * L * .55 - f * 5, 2, .3, plain('#1c5a6a', .3), 7)
    for i in range(6):               # gill holes behind the head, lit from inside
        j = n - 3 - i; f = dirs[j]; q = pts[j] + V((0, -rs[j] + .5, 0)) + V((-f.z, 0, f.x)) * 2.5; ball(q, (1.6, 1.1, 2.5), plain('#06141c', .6), 3); ball(q + V((.2, -.5, 0)), (.8, .8, 1.5), glow('#ff5a2a' if rage else '#7af0c8', 1.6), 2)


def mouth(p, rage, hx, hy):
    """The round mouth, built looking along x, then turned to the viewer and pitched."""
    op = 13.5 + p['jaw'] * 9; n0 = set(bpy.data.objects); gum = plain('#e0406a', .15); iv = plain('#fffbe4', .2); bone = plain('#f0e4c4', .3)
    S = fig.Skin().limb((-15, 0, 0), (-2, 0, 0), 14.5, op * 1.02, HIDE); S.blob((-10, 0, 7), (12, 14.5, 12), HIDE); S.paint(lambda v: .6 if v.x % 5 < 1.5 else 0, 0, DARK); S.paint(lambda v: .6 * fig.smooth(5, 16, v.z), 0, DARK); o = S.build(.85, mat=fig.cloth(None, rough=.24, wrinkle=.16, scale=.45, gloss=.6), relax=2); kit.cut(o, cyl(V((-1.2, 0, 0)), V((60, 0, 0)), 60, 60, gum, 24))
    ring((0, 0, 0), op, 3.1, gum); ring((.8, 0, 0), op + 2.4, 1.5, plain('#ff8aa0', .2)); cyl(V((.4, 0, 0)), V((-.6, 0, 0)), op, op * .96, plain('#5c0c24', .4), 48); ring((.6, 0, 0), op * .62, 1.5, plain('#b02450', .2)); ball((.7, 0, 0), (.7, op * .58, op * .58), plain('#1c020c', .95), 4); ball((1.2, 0, 0), (.5, op * .26, op * .26), glow('#ff4a1c' if rage else '#8af05a', 1.5 if p['jaw'] > .3 else .5), 3)
    for R, m, l, r in ((op * .97, 17, op * .4, 1.75), (op * .66, 12, op * .27, 1.25), (op * .42, 8, op * .17, .9)):
        for k in range(m):
            q = (k + (.5 if m == 12 else 0)) / m * TAU + p['ph'] * .06; c, s = math.cos(q), math.sin(q); e = V((1.6 if m == 17 else .9, c * R, s * R)); cyl(e, e + V((3.6 if m == 17 else 2.2, -c * l, -s * l)), r, .08, iv, 9)
    for k in range(22):              # barbels round the lip
        q = k / 22 * TAU; c, s = math.cos(q), math.sin(q); e = V((-1, c * (op + 2.6), s * (op + 2.6))); cyl(e, e + V((1.5 + (k % 2) * 1.4, c * (3.6 + (k % 3)), s * (3.6 + (k % 3)))), 1.25, .15, plain('#1f6274', .25), 7)
    for k in range(7):               # the crown: bone that has grown through the skin
        t = (k - 3) / 3; e = V((-11 + abs(t) * 2, -t * 13 - 1, 16.5 - abs(t) * 5.6)); L = 22 - abs(t) * 7 + (k % 2) * 4; m = e + V((-5, -t * 7, L * .5)); cyl(e, m, 3, 2, bone, 12); ball(m, (2, 2, 2), bone, 3); cyl(m, m + V((3.6, -t * 5, L * .5)), 2, .1, bone, 12); ring(e + V((-.5, 0, .8)), 3.1, .8, plain('#c89a4a', .25), (0, 0, 0), 18)
    eyes = []
    for i, (x, y, z, r) in enumerate(((-6, -13.4, 9, 3.6), (-12, -14, 3.6, 2.6), (-13.5, -12.6, 10.5, 2.1), (-5.5, -14.4, 1.6, 1.8))):
        ball((x, y, z), (r + 1, r * .8, r + 1), plain('#0a1c26', .4), 3); ball((x + .3, y - r * .45, z), (r, r * .8, r), glow('#ff5a2a' if rage else '#eaff7a', .9), 3); eyes.append((V((x + .4, y - r * 1.3, z)), i))
    M = Matrix.Translation(P(hx, hy, -9)) @ Matrix.Rotation(p['hp'], 4, 'Y') @ Matrix.Rotation(-.72, 4, 'Z')
    for o in list(bpy.data.objects):
        if o not in n0: o.matrix_world = M @ o.matrix_world
    pal = dict(o='1c0410' if rage else '10201c', I='ff5a2a' if rage else 'eaff7a', W='ffffff')
    for e, i in eyes: fig.mark(M @ e, dict(rows=['.III.', 'IWoII', 'IIoII', '.IoI.'] if i == 0 else ['WoI', 'IoI'], pal=pal))


def arms(p, bob, hide):
    """Two mantis hooks grown out of the neck, all sinew and blade."""
    claw = plain('#fff0cc', .18); edge = plain('#c8a05a', .3); a, r = p['arm'], p['reach']
    for d, off, col in ((13, 7, '#1c5a6c'), (-19, 0, HIDE)):
        s = P(8 + p['lean'] * .8 + off, -52 + bob, d * .5); e = P(26 + p['lean'] + off + r * 13 - a * 3, -44 - a * 25 + r * 5, d); w = P(48 + p['lean'] + off + r * 24 - a * 7, -58 - a * 38 + r * 26, d - 3); tip = w + (V((13 + r * 5, -2, -25 + a * 5)) if r < .5 or a > .6 else V((20, -2, -19)))
        G = fig.Skin().limb(s, e, 6, 4.4, col).limb(e, w, 4.8, 3.4, col).blob(e, (5.2, 5, 5.2), DARK).blob(w, (4.6, 4.4, 4.6), col); G.paint(lambda v: .5 if (v.x + v.z) % 6 < 1.6 else 0, 0, DARK); G.build(.7, mat=hide, relax=2); m = w.lerp(tip, .45) + V((6.5, 0, 3.5)); pts = [bez(w, w.lerp(m, .6), m, tip, i / 8) for i in range(9)]
        for i in range(8): t = i / 8; cyl(pts[i], pts[i + 1], 3.5 * (1 - t) + .2, 3.5 * (1 - t - .125) + .15, claw, 12); ball(pts[i], (3.5 * (1 - t) + .15,) * 3, claw, 2)
        for i in range(4): q = pts[i + 1]; cyl(q, q + V((-4.4, 0, -2.6)), 1.3 - i * .15, .1, claw, 7)          # barbs on the inside
        ring(w, 4.4, 1.2, edge, (0, .6, 0), 24)
        for i in range(3): q = e.lerp(s, .15 + i * .28); cyl(q, q + V((-3, -1, 6.5 - i)), 1.6, .15, edge, 8)
