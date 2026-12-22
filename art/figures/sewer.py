"""What lives in the Depths: the sludge, the drain lamprey and the brood nest. Four frames of moving, four of the move, like gfx/oddities."""
import math, random
import bpy
import fig, kit
from fig import V, up, lin
from flyers import turned, pitched, feather
from mathutils import Matrix
TAU = math.tau; ball, cyl, plain, glow = kit.ball, kit.cyl, kit.plain, kit.glow
SLIME = lambda: fig.cloth(None, rough=.3, wrinkle=.2, scale=.25, gloss=.45)


def ring(c, R, r, mat, ax='X', n=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=10, location=c, rotation=(0, math.pi / 2, 0) if ax == 'X' else (0, 0, 0)); o = bpy.context.object; o.data.materials.append(mat); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return o


def sludge(i):
    """A heap of living slime that has swallowed half the street; it rears up and slaps with a whole arm of itself."""
    a = i - 4; f = i % 4; s = (0, .9, 1.7, .9)[f] if a < 0 else 0; rise = (2.5, 6, 1, 0)[a] if a >= 0 else 0; lean = (-2.5, -1, 4.5, 2)[a] if a >= 0 else 0
    G, D, L = '#7cc83a', '#2f6a2a', '#d4f56a'; w = 11 + s - rise * .35; h = 13 - s * 1.2 + rise; S = fig.Skin(); rnd = random.Random(7)
    S.blob((0, 0, 1.4), (w + 4, 9, 2.2), D); S.blob((0, 0, 4.4), (w + 1.5, 9, 6.4), G); S.blob((lean * .5, 0, h * .56), (w * .86, 8, h * .5), G); S.blob((lean, -.6, h - .6), (7.6 - rise * .15, 6.8, 6), G); S.blob((-w * .5, -1, 7), (6, 6, 5), G); S.blob((w * .55, -1.6, 5.6), (5.4, 6, 4.6), G)
    for k in range(9): t = k / 9 * TAU + .3; r = w + 2.4 + (k % 3); S.limb((math.cos(t) * w * .8, math.sin(t) * 7, 2.6), (math.cos(t) * r, math.sin(t) * 10, 1.5), 3, 2 + (k % 2) * .5, G)
    for k in range(6): x = -7 + k * 2.9; z = 4 + rnd.random() * 5; S.limb((x + lean * .5, -6.2, z), (x + lean * .4, -7.4, z - 3 - rnd.random() * 2), 1.4, .9, L if k % 2 else G)
    if a >= 0: # the arm: back, up, down on you, dragging home
        e = ((-9, -3, h + 3), (5, -4, h + 8), (19, -5, 3.4), (15, -5, 2.6))[a]; m = ((-8, -2, h - 1), (2, -3, h + 3), (12, -4, h - 1), (9, -4, 7))[a]; S.chain([V((lean * .6, -2, h * .62)), V(m), V(e)], (3.6, 3, 3.9), G); [S.limb(e, V(e) + V((3.6 * math.cos(q), -1, 2.6 * math.sin(q))), 1.7, .9, L) for q in (-.8, .1, 1)]
    else: S.chain([V((w * .6, -3, 9)), V((w + 2, -5, 8.4 + s)), V((w + 3.6, -6, 4.6 + s))], (2.8, 2.5, 2.7), G); S.chain([V((-w * .6, -3, 9)), V((-w - 1.4, -5, 7.6)), V((-w - 2.4, -6, 4))], (2.7, 2.3, 2.5), G)
    S.paint(lambda p: .75 * fig.smooth(5, 0, p.z), 0, D); S.paint(lambda p: .7 * fig.smooth(h - 3, h + 3.5, p.z), 0, L); o = S.build(.34, mat=SLIME(), relax=5); fr = fig.front(o)
    hx = lean + .6; hz = h - .4
    mw = 3.4 if a < 0 else 4.4; mh = 1.1 + (.6 if f == 2 else 0) if a < 0 else 2.6; y = fr(hx + .6, -(hz - 4.2), .1); ball((hx + .6, y + .6, hz - 4.2), (mw, 1.2, mh), plain('#12240e', .5), 3)
    for k in range(4): x = hx + .6 - mw * .66 + k * mw * .44; cyl((x, y - .7, hz - 4.2 + mh * .85), (x + .1, y - .8, hz - 4.2 + mh * .85 - 1.5), .5, .06, plain('#f4f0d0', .3), 6)
    for (x, z, r) in ((hx - 2.4, hz + .9, 2.7), (hx + 3.3, hz + .2, 1.95)): y = fr(x, -z, -r * .35); ball((x, y, z), (r, r, r), plain('#fdf8dc', .12), 3); fig.mark(V((x + .5, y - r, z)), dict(rows=['oo', 'oo'] if r > 2 else ['o', 'o'], pal=dict(o='e8241c' if a >= 0 else '14101c')))
    b = plain('#e8e0c4', .5); cyl((-8.4, -6.6, 6), (-5, -7.6, 9.6), .75, .75, b, 10); [ball(q, (1.15, 1.15, 1.15), b, 2) for q in ((-8.8, -6.6, 5.4), (-8, -6.7, 5.4), (-5.2, -7.6, 10.2), (-4.5, -7.6, 9.6))]     # a bone
    q = V((6.6, -7.6, 4.6)); cyl(q, q + V((2, -.8, 2.8)), 1.6, 1.6, plain('#d83a4a', .25, .5), 18, .2); cyl(q + V((2, -.8, 2.8)), q + V((2.1, -.85, 3)), 1.5, 1.5, plain('#dfe4f0', .2, .9), 18, .1)              # a can
    for k in range(7): t = rnd.random() * TAU; ball((math.cos(t) * w * .8, -6.4 + rnd.random(), 2 + rnd.random() * 6), (.7, .7, .7), glow('#e8ff8a', 1.4), 2)
    turned(-.12)


def lamprey(i):
    """A fat ribbed eel with rings of teeth. It coils, goes off like a cork, then lies there gasping."""
    a = i - 4; f = i % 4; flat = a in (1, 2); coil = 1 if a == 0 else 0; C, D, Be = '#3f98a8', '#123a4c', '#e0c8a8'; pts, rs = [], []; n = 13
    for k in range(n):
        t = k / (n - 1); x = -25 + 38 * t + coil * (1 - t) * 13; wav = 0 if flat else math.sin(t * 7.2 - f * TAU / 4) * (3.4 + coil * 2.2) * (1 - t * .55)
        pts.append(V((x, wav, 4.6 + (1.2 if flat else math.sin(t * 6 - f * TAU / 4 + 1) * .7) + coil * t * t * 4))); rs.append(1 + 4 * min(1, t * 1.7) ** .8 - (.7 if a == 3 and 4 < k < 9 else 0))
    S = fig.Skin().chain(pts, rs, C); S.paint(lambda p: .85 * fig.smooth(.35, -.5, (p.z - 4.6) / 5), 0, Be); S.paint(lambda p: .55 if (p.x + 40) % 3.1 < 1. else 0, 0, D); S.paint(lambda p: .5 * fig.smooth(3.4, 5, p.z - 3.4), 0, D)
    S.build(.3, mat=fig.cloth(None, rough=.14, wrinkle=.12, scale=.3, gloss=.5), relax=3); fin = plain('#7ae8d8', .3)
    for k in range(2, n - 2): p = pts[k]; r = rs[k]; feather(p + V((0, 0, r - .3)), p + V((-3.4, 0, r + 3.6 - abs(k - 6) * .3)), 1.5, V((0, -1, 0)), fin, .1)
    feather(pts[0] + V((1, 0, 0)), pts[0] + V((-5, 0, 3.4)), 2.2, V((0, -1, 0)), fin); feather(pts[0] + V((1, 0, 0)), pts[0] + V((-5, 0, -2.4)), 1.8, V((0, -1, 0)), fin)
    for k in range(5): p = pts[-3] + V((-k * 1.7, -rs[-3] + .25, 1.2)); ball(p, (.55, .4, .7), plain('#08141c', .5), 2)     # gill holes
    op = (4.3, 4.5, 4.4, 4.4)[f] if a < 0 else (5.2, 6.6, 6.6, 5)[a]; h = pts[-1] + V((rs[-1] + .6, 0, 0)); gum = plain('#e8486e', .16); iv = plain('#fffbe6', .22)
    L0 = set(bpy.data.objects); cyl(V((-5, 0, 0)), V((0, 0, 0)), rs[-1] * .95, op * .98, plain('#2f7f90', .2), 36, .4); ring((0, 0, 0), op, 1.35, gum); cyl(V((.1, 0, 0)), V((-2.6, 0, 0)), op, op * .5, plain('#4a0818', .95, 0), 32); ball((.1, 0, 0), (.35, op * .62, op * .62), plain('#0c0206', 1.), 3)
    for R, m, l in ((op * .95, 11, op * .5), (op * .5, 7, op * .3)):
        for k in range(m): q = k / m * TAU + (f if a >= 0 else 0) * .2; p = V((.5 if R > op * .8 else -.5, math.cos(q) * R, math.sin(q) * R)); cyl(p, p + V((1.1, -math.cos(q) * l, -math.sin(q) * l)), op * .19, .05, iv, 7)
    T = Matrix.Translation(h) @ Matrix.Rotation((-.55 if coil else .28 if a == 3 else 0), 4, 'Y') @ Matrix.Rotation(-.8, 4, 'Z')
    for o in bpy.data.objects:
        if o not in L0: o.matrix_world = T @ o.matrix_world
    e = pts[-1] + V((-1.8, -rs[-1] + .2, 2.6)); ball(e, (1.35, .9, 1.35), plain('#eaff7a', .1), 3); fig.mark(e + V((0, -1, 0)), dict(rows=['oIo', '.o.'], pal=dict(I='ff5a3a' if a >= 0 else 'eaff7a')))
    turned(-.2)


def nest(i):
    """An egg sac glued to the stone with slime and rubbish. It breathes, and when it hatches the crown opens."""
    a = i - 4; p = (0, .5, 1, .5)[i % 4] if a < 0 else (1.2, 2, 2.4, 1)[a]; S = fig.Skin(); W, D, Lg = '#b0703c', '#4a2418', '#ecc07a'; rnd = random.Random(3)
    S.blob((0, 0, 4), (15 + p * .4, 11, 6), D); S.blob((0, 0, 14), (12 + p, 9.5 + p * .6, 12 + p * .6), W); S.blob((-1, 0, 24 + p), (7.4, 6.6, 6), W)
    for k in range(10): t = k / 10 * TAU + .2; r = 19 + (k % 3) * 2.2; S.chain([V((math.cos(t) * 11, math.sin(t) * 8, 6)), V((math.cos(t) * 15.5, math.sin(t) * 11, 2.6)), V((math.cos(t) * r, math.sin(t) * 13, .7))], (2.7, 1.9, .8), D)
    for k in range(7): x = -10 + k * 3.4; S.chain([V((x * .35, -5.4, 27 + p)), V((x * .9, -9.6 - p * .5, 17)), V((x * 1.15, -9.4, 7))], (1.1, .85, 1.2), D)     # sinews over the sac
    S.paint(lambda q: .6 * fig.smooth(16, 27, q.z), 0, Lg); o = S.build(.36, mat=fig.cloth(None, rough=.2, wrinkle=.6, scale=.4, gloss=.8), relax=4); fr = fig.front(o)
    for k, (x, z, r) in enumerate(((-6.8, 12, 3.7), (4.6, 9.4, 4.2), (0, 18.6, 4.3), (8.6, 17, 3), (-7.4, 20.4, 2.7), (-1.4, 6, 2.8))): # eggs in the skin, lit from inside, something dark moving in them
        r += p * .25; y = fr(x, -z, -r * .25); ball((x, y, z), (r, r * .8, r * 1.2), glow(('#ff9a2a', '#ffb23a', '#ffc85a')[k % 3], .55 + p * .28), 3); ring((x, y - r * .1, z), r * 1.02, .5, plain('#5a2c1a', .3), 'Z').rotation_euler = (math.pi / 2, 0, 0)
        q = k * 1.7 + i * .8; ball((x + math.cos(q) * r * .25, y - r * .68, z + math.sin(q) * r * .3), (r * .42, .5, r * .5), plain('#5a1408', .5), 2); ball((x - r * .35, y - r * .72, z + r * .55), (r * .2, .3, r * .26), glow('#fff6d0', 1.6), 2)
    top = V((-1, 0, 29.4 + p)); op = p * .9 if a >= 0 else .5
    for k in range(9): t = k / 9 * TAU; q = V((math.cos(t), math.sin(t) * .85, 0)); cyl(top + q * 3.6, top + q * (3.6 + op * 2.2) + V((0, 0, 4.4 - op * .7)), 1.35, .1, plain('#d8904a', .25), 8)
    ball(top + V((0, 0, .2)), (3.5, 3, 1.1), glow('#d4ff6a', .7 + p * .4), 3)
    for k in range(8): x = -11 + k * 3.1; z = 13 + rnd.random() * 10; y = fr(x * .8, -z, .2); cyl((x * .8, y, z), (x * .8, y - .3, z - 3.2 - rnd.random() * 2.4 - p * .4), .75, .5, plain('#a4e84a', .1), 8); ball((x * .8, y - .3, z - 5 - p * .4), (.85, .8, 1.1), plain('#c8ff6a', .08), 2)
    b = plain('#ece4c8', .5); ball((13.4, -9, 3), (2.5, 2.3, 2.3), b, 3); [ball((13.4 + s, -11.1, 3.1), (.65, .4, .75), plain('#120c10', .8), 2) for s in (-.9, .9)]; cyl((-15, -10, 1.4), (-9, -11.4, 1.6), .7, .7, b, 8); [ball(q, (1.1, 1, 1), b, 2) for q in ((-15.3, -10, 1.9), (-8.8, -11.5, 2.1), (-15.2, -10, .9))]
    turned(-.08)


FIGS = dict(sludge=(62, 48, 28, 42, range(8), sludge), lamprey=(76, 40, 40, 33, range(8), lamprey), nest=(64, 62, 32, 54, range(8), nest))
