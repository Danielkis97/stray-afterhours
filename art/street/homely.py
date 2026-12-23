"""What people and Strays put into the open world: fences, the Shelter garden, toys to collect, the playground, usable posts,
town life, the springs and the farm.

Most models here are built in "picture height": z is given in pixels on the screen, @px stretches it to real height at the end.
So a point (x, y, z) lands on column ax + x and row ay - (y + z), which keeps every edge on the pixel grid. LEAN tips everything
back a little without moving a single pixel of its outline: fronts catch more of the light and shadows stay short.
The toys are reliefs that face the camera: (column, row from below, depth) on an 11 x 10 pixel canvas."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *
from roof import stone

U = 1 / KZ; tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector
TR, DG = Matrix.Translation, Matrix.Diagonal
RX, RY, RZ = (lambda a: Matrix.Rotation(a, 4, 'X')), (lambda a: Matrix.Rotation(a, 4, 'Y')), (lambda a: Matrix.Rotation(a, 4, 'Z'))
SE, CE = math.sin(EL), math.cos(EL)
RB = Matrix(((1, 0, 0, 0), (0, SE * SE, -CE, 0), (0, SE * CE, SE, 0), (0, 0, 0, 1)))    # (right, up on the picture, towards the viewer)


LEAN = .2


def px(fn):
    M = DG((1, 1, U, 1)) @ Matrix(((1, 0, 0, 0), (0, 1, LEAN, 0), (0, 0, 1 - LEAN, 0), (0, 0, 0, 1)))
    def g(v):
        fn(v)
        for o in bpy.data.objects:
            if not o.get('keep') and o.type == 'MESH': o.data.transform(M)
    return g


class at:
    """Everything built inside is moved by the matrix."""
    def __init__(s, *m): s.m = m
    def __enter__(s): s.old = set(bpy.data.objects)
    def __exit__(s, *e):
        M = Matrix.Identity(4)
        for m in s.m: M = M @ m
        for o in bpy.data.objects:
            if o not in s.old and o.type == 'MESH': o.data.transform(M)


def relief(x, y, s, k=1.):
    """Inside @px: a plane that faces the camera, its origin s pixels above the anchor row, at depth y."""
    return at(DG((1, 1, 1 / U, 1)), TR((x, y, (s - y) * U)), RB, DG((k, k, k, 1)))


def flat(col, rough=.55, metal=0.):
    key = ('flat', col, rough, metal)
    if key in MATS: return MATS[key]
    g = N('flat'); g.set('Base Color', rgb(col)); g.set('Roughness', rough); g.set('Metallic', metal); MATS[key] = g.m; return g.m


def disc(x, y, z0, z1, r, k, m, r2=None, seg=32, bevel=0):
    o = cyl((0, 0, z0), (0, 0, z1), r, r if r2 is None else r2, m, seg, bevel); o.data.transform(TR((x, y, 0)) @ DG((1, k, 1, 1))); return o


def wire(pts, r, m, seg=8):
    """One smooth tube through the points; r may be a list."""
    pts = [V(p) for p in pts]; n = len(pts); bm = bmesh.new(); rings = []; up = V((0, 0, 1)); closed = (pts[0] - pts[-1]).length < 1e-4 and n > 3
    for i, p in enumerate(pts):
        t = (pts[1] - pts[-2]) if closed and i in (0, n - 1) else pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
        t = t.normalized() if t.length > 1e-6 else V((1, 0, 0)); a = up - t * up.dot(t)
        if a.length < .05: a = V((0, 1, 0)) - t * t.y
        if a.length < .05: a = V((1, 0, 0)) - t * t.x
        a.normalize(); up = a; b = t.cross(a); q = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([bm.verts.new(p + a * cos(k / seg * tau) * q + b * sin(k / seg * tau) * q) for k in range(seg)])
    for A, B in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return obj('wire', bm, m, smooth=True)


def oval(c, rx, ry, n=40, a0=0., a1=tau, plane='xy'):
    c = V(c); return [c + (V((cos(t) * rx, sin(t) * ry, 0)) if plane == 'xy' else V((cos(t) * rx, 0, sin(t) * ry))) for t in (a0 + (a1 - a0) * i / n for i in range(n + 1))]


def banded(pts, r, mats, per):
    """A tube whose colour changes every `per` points."""
    for i in range(0, len(pts) - 1, per): wire(pts[i:i + per + 1], r, mats[(i // per) % len(mats)])


def prismx(prof, x0, x1, m, bevel=.3):
    """A side profile (y, z) pulled along x."""
    with at(RZ(pi / 2)): prism(prof, -x1, -x0, m, bevel)


def slab(prof, d0, d1, m, bevel=.3):
    """For reliefs: a shape on the picture plane with some thickness."""
    bm = bmesh.new(); a = [bm.verts.new((x, y, d0)) for x, y in prof]; b = [bm.verts.new((x, y, d1)) for x, y in prof]; n = len(a)
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return obj('slab', bm, m, bevel)


def archp(w, h, x=0., z=0., n=12): return [(x - w, z)] + [(x - cos(i / n * pi) * w, z + h - w + sin(i / n * pi) * w) for i in range(n + 1)] + [(x + w, z)]


def pix(x, y, s, rows, pal):
    """Real pixels: rows of letters, the top left one at column x and height s."""
    with relief(x, y, s):
        for j, row in enumerate(rows):
            i = 0
            while i < len(row):
                n = i
                while n < len(row) and row[n] == row[i]: n += 1
                if row[i] != '.': box(i, n, -j - 1, -j, -.3, .3, pal[row[i]], 0)
                i = n


PAW = ('..XX.XX..', '..XX.XX..', 'XX.....XX', 'XX.XXX.XX', '..XXXXX..', '..XXXXX..', '...XXX...')


def orb(x, y, z, r, m, sub=3): return ball((x, y, z), (r, r * .7, r * .7), m, sub)     # looks round on the picture


def cloth(x0, x1, z0, z1, y, m, amp=.7, waves=1.5, ph=0., thick=.5):
    bm = bmesh.new(); n, k = 18, 6
    g = [[bm.verts.new((x0 + (x1 - x0) * i / n, y + sin(i / n * waves * tau + ph) * amp * (1 - j / k * .7), z0 + (z1 - z0) * j / k)) for j in range(k + 1)] for i in range(n + 1)]
    for i in range(n):
        for j in range(k): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    o = obj('cloth', bm, m, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; return o


# --- Fences: 0 = 32 px along the street, 1 = 16 px away from the viewer, 2 = the post for ends and corners ------------------
@px
def picket(v):
    W = plain('#f6f2ea', .6); R = plain('#b9b6cc', .7); prof = lambda c: [(c - 2.5, 0), (c + 2.5, 0), (c + 2.5, 10.2), (c, 13), (c - 2.5, 10.2)]
    if v == 0:
        for k in range(-5, 7): prism(prof(-12.5 + k * 8), -1, .6, W, .25)
        for z in (2.6, 7.2): box(-60, 60, .6, 2.2, z, z + 2, R, 0)
    elif v == 1:
        for z in (2.6, 7.2): box(.9, 3, 0, 16, z, z + 2, R, 0)
        for y in (12, 4): prismx(prof(y), -2, 1, W, .25)
    else:
        box(-3, 3, -2.4, 2.4, 0, 13, W, .3); frustum((-4, 4, -3, 3), 13, (-4, 4, -3, 3), 14.2, W, .2); frustum((-3.4, 3.4, -2.4, 2.4), 14.2, (-.8, .8, -.6, .6), 17, W, .1)


def bloom(x, y, z, c, r=1.1, heart='#ffe27a'):
    m = flat(c, .7); orb(x, y, z, r, m, 2); orb(x, y - .6, z + .4, r * .42, flat(heart), 1)


@px
def gatelet(v):
    """Always open: two posts, an arch with climbing roses, two short wings folded back."""
    W = plain('#fffaf0', .6); R = plain('#b9b6cc', .7); Au = plain('#ffcf5a', .3, .6); G = [plain(c, .85) for c in ('#4fae4a', '#6fcc5a', '#35863f')]; rnd = random.Random(3)
    for s in (-1, 1):
        x = s * 13; box(x - 2, x + 2, -1.8, 1.8, 0, 19, W, .3); box(x - 2.6, x + 2.6, -2.2, 2.2, 0, 2, R, .2)
        for z in (2.6, 7.2): box(min(s * 16.5, s * 14), max(s * 16.5, s * 14), .6, 2.2, z, z + 2, R, 0)
        for k, h in enumerate((8.4, 9.6, 11)): y = 9.6 - k * 3.4; prismx([(y - 1.4, 0), (y + 1.4, 0), (y + 1.4, h - 1.6), (y, h), (y - 1.4, h - 1.6)], s * 10 - 1, s * 10 + 1, W, .2)     # the wing
        for z in (2.6, 6.4): box(s * 10 - (0 if s < 0 else 1.9), s * 10 + (1.9 if s < 0 else 0), .6, 10.6, z, z + 1.6, R, 0)
    for y, r in ((-1.2, 1.15), (1.6, 1.)): wire([(cos(t) * 13, y, 18.6 + sin(t) * 9) for t in (i / 24 * pi for i in range(25))], r, W)
    for i in range(46): t = i / 45 * (pi + .5) - .25; ball((cos(t) * 13 + rnd.uniform(-1.2, 1.2), rnd.uniform(-2.4, 1.4), 18.6 + sin(t) * 9 + rnd.uniform(-1, 1.6)), (1.7, 1.2, 1.2), G[i % 3], 1)
    for i, c in enumerate(('#ff5a9a', '#fff0f4', '#ff8ab8', '#ff5a9a', '#fff0f4', '#ff8ab8', '#ff5a9a')): t = .06 + i / 6 * (pi - .12); bloom(cos(t) * 13.2, -3, 19 + sin(t) * 9.4 + (i % 2) * .8, c, 1.7, '#ffd23a')
    for s in (-1, 1): ball((s * 13, -2.6, 1), (2.8, 1, 1.4), G[1], 2); bloom(s * 13, -3.4, 2, '#ffd25c', 1.2, '#ff8a3a')


@px
def ranch(v):
    A = wood('#bb8450', 'x', seed=1); A2 = wood('#bb8450', 'y', seed=1); B = wood('#8a5a38', 'z', seed=2); T = plain('#dcae78', .8)
    def post(x, y, h, r): disc(x, y, 0, h, r * 1.06, .9, B, r, 10); disc(x, y, h - .2, h + .25, r * .72, .9, T, seg=10)
    if v == 0:
        for k in (-64, -32, 0, 32):
            post(k + 16, 0, 13, 2.9); cyl((k - 16, -.5, 10), (k + 16, -.5, 8.8), 1.15, 1.25, A, 10); cyl((k - 16, -.5, 3.6), (k + 16, -.5, 4.8), 1.25, 1.1, A, 10); ball((k - 5, -1.5, 9.7), (.9, .5, .6), B, 2)
    elif v == 1:
        post(0, 0, 13, 2.9); cyl((1.5, 0, 4), (1.5, 16, 4), 1.2, 1.2, A2, 10); cyl((-.6, 0, 9.4), (-.6, 16, 9.4), 1.5, 1.5, A2, 10)
    else: post(0, 0, 15.6, 3.5); [disc(0, 0, z, z + 1.2, 3.75, .92, plain(c, .9), seg=20) for z, c in ((10.4, '#ecd8a8'), (8.8, '#c4a670'))]


BAMBOO = ('#b9c45c', '#d2ca6e', '#9ab24e', '#c4c062')


@px
def bfence(v):
    def pole(x, y, h, r, i):
        m = plain(BAMBOO[i % 4], .4); D = plain('#6f8438', .6); disc(x, y, 0, h, r, .85, m, seg=14); disc(x, y, h - .1, h + .15, r * .62, .85, plain('#4a5a2c', .9), seg=14)
        for z in ((3.4 + (i * 2.7) % 4), (10.2 + (i * 1.9) % 3)): disc(x, y, z, z + .8, r * 1.07, .87, D, seg=14)
    H = (14.4, 13, 15, 13.6, 14.2, 12.6, 14.8, 13.4); X = plain('#e0cf86', .45); T = plain('#4a3428', .9)
    if v == 0:
        for k in range(-16, 24): pole(-14 + k * 4, .6, H[k % 8], 1.95, k)
        for z in (3.4, 10): cyl((-90, -1.9, z), (90, -1.9, z), 1., 1., X, 10)
        for k in range(-5, 7):
            for z in (3.4, 10): box(-14.9 + k * 16, -13.1 + k * 16, -3.2, -.8, z - 1.5, z + 1.5, T, .3)
    elif v == 1:
        for i, y in enumerate((14, 10, 6, 2)): pole(.6, y, H[i * 2 + 1], 1.95, i)
        for z in (3.4, 10): cyl((-1.9, 0, z), (-1.9, 16, z), 1., 1., X, 10)
        for z in (3.4, 10): box(-3.1, -.8, 5, 6.8, z - 1.5, z + 1.3, T, .3)
    else:
        pole(0, 0, 16.4, 3.2, 1); [disc(0, 0, z, z + 1.1, 3.6, .87, T, seg=16) for z in (3, 5, 10, 12)]


@px
def ropef(v):
    B = wood('#8d6a52', 'z', seed=5); W = plain('#f2ead6', .7); R = plain('#e6cf96', .9); R2 = plain('#b8975e', .9)
    def post(x, y, h=12, r=2.5): disc(x, y, 0, h - 2, r, .9, B, seg=14); disc(x, y, h - 2, h, r * 1.08, .9, W, seg=14); disc(x, y, h, h + 1.1, r * 1.08, .9, W, r * .5, 14); wire(oval((x, y, h - 3.2), r * 1.1, r, 20), .75, R)
    def line(p, q, sag, r): n = 24; banded([V(p).lerp(V(q), i / n) - V((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)], r, (R, R, R2), 1)
    if v == 0: [(post(k + 16, 0), line((k - 16, -1, 8.8), (k + 16, -1, 8.8), 5.2, .95)) for k in (-64, -32, 0, 32)]
    elif v == 1: post(0, 0); line((0, 0, 8.8), (0, 16, 8.8), 2.4, 1.2)
    else: post(0, 0, 14, 3.1); [wire(oval((0, 0, z), 3.5, 3.1, 24), .85, m) for z, m in ((4.6, R), (6.1, R2), (7.6, R))]


@px
def railing(v):
    I = plain('#4f7f92', .35, .3); D = plain('#355a6e', .4, .3); Au = plain('#ffcf5a', .25, .7); S = plain('#8d90a8', .8)
    if v == 0:
        for k in (-64, -32, 0, 32):
            box(k + 14, k + 18, -1.5, 1.5, 0, 12, I, .2); orb(k + 16, 0, 13.4, 1.9, Au); box(k + 13, k + 19, -2.2, 2.2, 0, 1.6, S, .2)
            for x in (-8, 0, 8): box(k + x - 1, k + x + 1, -.6, .6, 2, 10, D, 0)
            wire(oval((k - 4, -.4, 6), 2.6, 2.6, 24, plane='xz'), .55, D); wire(oval((k + 4, -.4, 6), 2.6, 2.6, 24, plane='xz'), .55, D)
        box(-90, 90, -1.1, 1.1, 9.4, 11.2, I, .2); box(-90, 90, -.8, .8, 2, 3.6, I, .1)
    elif v == 1:
        box(-3, 3, -2, 2, 0, 1.6, S, .2); box(-2, 2, -1.5, 1.5, 0, 12, I, .2); orb(0, 0, 13.4, 1.9, Au); box(-.9, .9, 0, 16, 2, 3.6, D, 0); box(-1.1, 1.1, 0, 16, 9.4, 11.2, I, 0); box(-1, 1, 7, 9, 2, 10, D, 0)
    else: box(-3.8, 3.8, -3, 3, 0, 2, S, .3); box(-2.6, 2.6, -2.1, 2.1, 0, 13, I, .3); box(-3.3, 3.3, -2.6, 2.6, 13, 14.2, D, .2); orb(0, 0, 16.4, 2.6, Au)


# --- Shelter garden ------------------------------------------------------------------------------------------------------
def gable(w, d0, d1, eave, ridge, over, mats, rows=3, thick=1.7):
    """Two slopes with overlapping rows of shingles; the gable faces the viewer."""
    for s in (-1, 1):
        for i in range(rows):
            a, b = i / rows, (i + 1) / rows + .04; X = lambda t: s * w * t; Z = lambda t: ridge + (eave - ridge) * t; k = i * .35
            prism([(X(a), Z(a) + k), (X(b), Z(b) + k), (X(b), Z(b) + k + thick), (X(a), Z(a) + k + thick)], d0 - over, d1 + over, mats[i % len(mats)], .3)


@px
def doghouse(v):
    K = plain('#171022', .95)
    if v == 0:
        W = wood('#eab46c', 'x', seed=3); Cr = plain('#fff3dc', .6); R = plain('#ee4a3c', .6); R2 = plain('#b82c36', .6); C = plain('#5fb8e8', .9)
        for i in range(4): box(-9.5, 9.5, 0, 10, i * 2.6, i * 2.6 + 2.55, W, .25)
        prism([(-9.5, 10), (9.5, 10), (0, 17.6)], 0, 10, W, .2); prism(archp(5.4, 10), -.7, .5, Cr, .2); prism(archp(4, 8.6), -1.1, .7, K, 0); ball((0, -1.4, .9), (4.2, 1.7, 1.3), C, 3)
        gable(13, 0, 10, 7.6, 17.4, 1.7, (R, R2, R)); box(-1.5, 1.5, -2, 12, 18.2, 20, R2, .4); box(-6, 6, -3, -2, 14.4, 20.4, plain('#8a4a2c', .8), .3)
        pix(-4, -3.4, 16, ('XX....XX', 'XXXXXXXX', 'XXXXXXXX', 'XX....XX'), {'X': flat('#fff6e4')})     # a bone over the door
    elif v == 1:       # a cat: ears, stripes, and the way in is a big yawn
        W = plain('#a08af0', .55); D = plain('#7460c8', .6); P = plain('#ff9ac4', .7); Cr = flat('#fff3dc', .6); C = plain('#ffcf5a', .9); I = flat('#1c1426')
        box(-11, 11, 0, 8, 0, 13, W, 1.6); [box(x - 1.1, x + 1.1, .8, 7.6, 12.8, 13.4, D, .2) for x in (-4.4, 0, 4.4)]
        for s in (-1, 1): prism([(s * 10.8, 12), (s * 10.4, 23), (s * 2.6, 13.4), (s * 3, 12)], 1.6, 4.6, W, .5); prism([(s * 9.4, 14.4), (s * 9.3, 19.4), (s * 5.4, 14.6)], 1.1, 2, P, .1)
        wire(oval((0, -.4, 4.7), 4.7, 4.7, 32, plane='xz'), .8, Cr); prism([(cos(i / 24 * tau) * 4.6, 4.7 + sin(i / 24 * tau) * 4.6) for i in range(24)], -.5, .6, K, 0); ball((0, -.9, 1.6), (3.7, 1.4, 1.4), C, 3)
        pix(-8, -1, 11, ('.KK..........KK.', 'KKWK........KKWK', 'KKKK........KKKK', '.KK....PP....KK.'), {'K': I, 'W': flat('#ffffff'), 'P': flat('#ff7ab0')}); pix(-11, -1, 5, ('CCC................CCC', '......................', 'CCC................CCC'), {'C': Cr})
    else:
        W = plain('#74ccf4', .55); W2 = plain('#58a8d8', .6); R = plain('#ffd24a', .55); R2 = plain('#eea52e', .55); Cr = plain('#fff8e8', .6)
        box(-8, 8, -2, 8, 0, 1.2, plain('#5fae58', .95), .4); box(-6, 6, 0, 7, 1, 9, W, .3); prism([(-6, 8.8), (6, 8.8), (0, 14.4)], 0, 7, W, .2); box(-6.2, 6.2, -.3, 7, 1, 2.4, W2, .1)
        gable(8.8, 0, 7, 7.2, 14.4, 1.2, (R, R2), 2, 1.5); wire(oval((0, -.4, 6.4), 3.1, 3.1, 24, plane='xz'), .7, Cr); prism([(cos(i / 20 * tau) * 3, 6.4 + sin(i / 20 * tau) * 3) for i in range(20)], -.6, .6, K, 0); ball((0, -.9, 4.4), (2.4, .8, 1), plain('#ff7ab0', .9), 2)
        cyl((4.4, 5, 10), (4.4, 5, 17), 1.2, 1.2, plain('#e85a4a', .6), 10); [bloom(x, -2.4, 2.4, c, 1.2) for x, c in ((-6.4, '#ff7ab0'), (6.4, '#fff0a0'))]


@px
def bowl(v):
    c, rim = (('#ff5146', '#ff8a7a'), ('#3f8cff', '#8fc0ff'), ('#ffc22e', '#ffe48a'))[v]; C = plain(c, .3); disc(0, 0, 0, 2.6, 5, .5, C, 4.6); disc(0, 0, 2.4, 3, 5, .56, plain(rim, .3)); m = flat(('#4cc4f8', '#7a4426', '#ffffff')[v], .3); disc(0, 0, 2.9, 3.2, 3.9, .5, m)
    if v == 1: [orb(x, y, 3.8 + z, 1.05, plain(('#b86a3a', '#8a4c2a', '#d08a4c')[i % 3], .8), 2) for i, (x, y, z) in enumerate(((-2, 0, 0), (0, .8, .4), (2, .2, 0), (-.8, -.9, .2), (1, -.8, .4)))]
    elif v == 0: box(-3, -1, 0, 1, 3.2, 3.4, flat('#e0f8ff', .3), 0)


def jumper(x, z, w, h, col, band, y=0.):
    """Hangs from its shoulders, sleeves spread a little."""
    m = plain(col, .9); q = w / 2; b = flat(band, .8); prism([(x - q, z), (x + q, z), (x + q, z - h), (x - q, z - h)], y - .8, y + .8, m, .3)
    for s in (-1, 1): prism([(x + s * (q - .5), z), (x + s * (q + 4.4), z - 5), (x + s * (q + 2.2), z - 7.6), (x + s * (q - .5), z - 4.4)], y - .7, y + .7, m, .3); prism([(x + s * (q + 4.4), z - 5), (x + s * (q + 5), z - 5.8), (x + s * (q + 2.8), z - 8.4), (x + s * (q + 2.2), z - 7.6)], y - .8, y + .8, b, .1)
    box(x - q, x + q, y - 1, y, z - h, z - h + 1.4, b, 0); box(x - q, x + q, y - 1, y, z - h * .6, z - h * .6 + 2, b, 0); box(x - 1.5, x + 1.5, y - 1.1, y, z - 1.2, z + .2, plain('#2a2034', .9), .1)


@px
def washing(v):
    P = wood('#b8824e', 'z', seed=6); L = plain('#f0ead8', .8); peg = flat('#ffd25c'); zl = lambda x: 28.4 - 2 * (1 - (x / 26) ** 2)
    for s in (-1, 1): box(s * 27 - 1.5, s * 27 + 1.5, -1.5, 1.5, 0, 30, P, .3); box(s * 27 - 2.6, s * 27 + 2.6, -2.6, 2.6, 28, 30, P, .3); ball((s * 27, 0, .6), (3, 2.2, 1.2), plain('#5a8a4a', .95), 2)
    wire([(x, 0, zl(x)) for x in range(-26, 27, 2)], .62, L)
    def hang(x, half): [box(x + s * half - .8, x + s * half + .8, -1.6, -.4, zl(x + s * half) - 1.4, zl(x + s * half) + 1.4, peg, .1) for s in (-1, 1)]
    def blanket(x0, x1, h, cols, ph=0.):
        z = min(zl(x0), zl(x1)) - .2; n = len(cols); [cloth(x0, x1, z - h * (i + 1) / n, z - h * i / n, 0, flat(c, .9), .9, 1.5, ph) for i, c in enumerate(cols)]; hang((x0 + x1) / 2, (x1 - x0) / 2 - 1.4)
    if v == 0: blanket(-24, -11, 18, ('#38b8b0', '#fff4dc', '#38b8b0', '#fff4dc', '#38b8b0', '#fff4dc')); jumper(-1, 26, 9, 14, '#f0483e', '#fff4dc'); hang(-1, 3); jumper(16, 27, 6, 9.4, '#8a7af0', '#ffe27a'); hang(16, 1.8)
    else: jumper(-17, 27, 6, 9.4, '#ffcf4a', '#f0783a'); hang(-17, 1.8); blanket(-8, 6, 17, ('#ff7ab0', '#ffb4d2', '#ff7ab0', '#ffb4d2', '#ff7ab0'), .6); jumper(16, 26.6, 8, 13, '#3f8cff', '#fff4dc'); hang(16, 2.6)


@px
def basket(v):
    A = plain(('#e0a860', '#d89a78')[v], .8); B = plain(('#b87a3c', '#a8624a')[v], .8); C = plain(('#ff6a7e', '#4a9af0')[v], .9); C2 = plain(('#ffa8b0', '#9accff')[v], .9); Cr = plain('#fff4e0', .9)
    disc(0, 0, 0, 5, 9, .62, B, 10.6)
    for i, (z, r) in enumerate(((1, 9.4), (3, 10.2), (5, 10.8))):     # three rows of willow; the front dips to climb in
        p = [V((q.x, q.y, q.z + i * (.35 + 1. * max(0, sin(k / 48 * tau)) - 1.1 * max(0, -sin(k / 48 * tau)) ** 4))) for k, q in enumerate(oval((0, 0, z), r, r * .62, 48))]; banded(p, 1.35, (A, B) if i % 2 else (B, A), 3)
    ball((0, 0, 4.4), (9, 5.2, 2.6), C, 4); ball((-.5, .4, 6), (6, 3.2, 1.4), C2, 3)
    if v == 0: ball((5.6, 2.2, 7.4), (3.4, 2, 1.7), Cr, 3)
    else: ball((-4.6, 1.8, 7.4), (3.6, 2.2, 1.7), plain('#ffd25c', .9), 3); [box(x, x + 1.4, -3.4, 2.4, 6.4, 7.5, flat('#fff4e0', .9), .4) for x in (1, 4)]


@px
def scratch(v):
    T = plain('#2fb0a4', .95); T2 = plain('#6ae4d2', .95); A = plain('#f4d498', .9); B = plain('#c08e54', .9); R = plain('#ff4a5a', .5); S = plain('#f4ead4', .8); Pk = plain('#ff8ab8', .95)
    box(-8, 8, -4, 4, 0, 2.4, T, .5); [disc(-2.6, 1, 2.4 + i * 1.9, 4.3 + i * 1.9, 2.9, .85, (A, B)[i % 2], seg=18) for i in range(8)]; [disc(5, 0, 2.4 + i * 1.9, 4.3 + i * 1.9, 2, .85, (A, B)[i % 2], seg=16) for i in range(3)]
    disc(5, 0, 7.6, 9.4, 4.4, .56, T, seg=26, bevel=.4); disc(5, 0, 9.3, 10.4, 3.5, .56, Pk, 3, 26); disc(-2.6, 1, 17.4, 19.6, 6.6, .56, T, seg=30, bevel=.5); wire(oval((-2.6, 1, 20), 5.6, 3.1, 30), 1.1, T2); disc(-2.6, 1, 19.4, 20.2, 5, .56, Pk, seg=28)
    wire([(3, -1, 18), (4, -2.6, 17.4), (4.4, -2.8, 14.6)], .6, S); orb(4.6, -2.8, 13.4, 2, R)


@px
def tunnel(v):
    c = [plain(q, .6) for q in ('#ff5146', '#ffc83a', '#3f8cff')]; K = plain('#140e20', .95); W = plain('#fff4e0', .6); r, h = 6.6, 5.2; n = 6
    with at(TR((0, 1, 0)), RZ(.62)):
        for i in range(n):
            x = -17 + i * 6; prof = [(sin(t) * r, h + cos(t) * h) for t in (k / 24 * tau for k in range(24))]; prismx(prof, x + .4, x + 5.6, c[i % 3], 1.1); prismx([(y * 1.05, h + (z - h) * 1.05) for y, z in prof], x + 5.4, x + 6.6, W, .2)
        prismx([(sin(t) * 5.6, h + cos(t) * 4.3) for t in (k / 24 * tau for k in range(24))], -17.6, -16.4, K, 0); wire([(-17.2, sin(t) * 6.2, h + cos(t) * 4.9) for t in (k / 32 * tau for k in range(33))], 1.05, W)


@px
def hoop(v):
    R = plain('#ff4a42', .4); W = plain('#fff8ec', .4); B = plain('#3f7ee0', .5); D = plain('#2c5ab0', .5); Y = plain('#ffcf3a', .5)
    disc(0, 0, 0, 2, 7, .62, D); disc(0, 0, 2, 3, 5.6, .6, B); [box(s * 1 - .1 - 1, s * 1 + .1 + 1, -.8, .8, 2.4, 9, Y, .2) for s in (0,)]; box(-3.6, 3.6, -1.1, 1.1, 6, 8, Y, .4)
    banded(oval((0, 0, 17.4), 7.4, 7.4, 48, pi / 8, tau + pi / 8, plane='xz'), 1.05, (R, W), 6)


@px
def pool(v):
    B = plain('#3f9af0', .3); Y = plain('#ffd23a', .3); P = plain('#ff7ab0', .3); W = glass('#4ac0f0', '#2a90c8', .0); L = flat('#d8f6ff', .2)
    disc(0, 0, 0, 5.2, 16.4, .55, flat('#46b8ec', .12), seg=48)
    for z, m, r in ((1.6, B, 17.4), (4.4, Y, 17.6)): wire(oval((0, 0, z), r, r * .55, 48), 1.75, m, 10)
    for i in range(8): t = i / 8 * tau + .2; ball((cos(t) * 17.8, sin(t) * 9.9, 5.4), (1.5, 1, 1), P, 2)
    for x, y, l in ((-9, -2.4, 4), (-3, 4, 5), (7, 4.4, 3), (1, -4.4, 3)): box(x - l / 2, x + l / 2, y - .5, y + .5, 5.1, 5.4, L, 0)
    m = [flat(q, .4) for q in ('#ff5146', '#fff8ec', '#3f8cff', '#fff8ec', '#ffc83a', '#fff8ec')]     # a beach ball
    for i in range(6):
        bm = bmesh.new(); g = [[bm.verts.new((sin(q) * cos(t) * 3.6 + 6.4, sin(q) * sin(t) * 2.6 - .4, 7.4 + cos(q) * 2.7)) for q in (j / 8 * pi for j in range(1, 8))] for t in ((i + a / 4) / 6 * tau + .3 for a in range(5))]
        [bm.faces.new((g[a][j], g[a + 1][j], g[a + 1][j + 1], g[a][j + 1])) for a in range(4) for j in range(6)]; obj('bb', bm, m[i], smooth=True)
    orb(6.4, -.6, 10, .9, m[1], 2)


# --- Toys to collect: 11 x 10 pixels each ----------------------------------------------------------------------------------
INKY = '#1c1426'


def dot(x, y, d, c=INKY, w=1., h=1.): return box(x, x + w, y, y + h, d - .6, d, flat(c, .4), 0)


def stick(a, b, r, c, r2=None, seg=12): return cyl(a, b, r, r if r2 is None else r2, flat(c), seg)


def rubberduck():
    Y = '#ffd61e'; ball((4.7, 2.9, 0), (4.7, 2.9, 2.6), flat(Y, .3), 4); stick((2, 4, 0), (.3, 6.4, 0), 1.7, Y, .4); ball((7, 7, .4), (2.8, 2.9, 2.4), flat(Y, .3), 4)
    slab([(9, 5.4), (11, 5.4), (11, 6.6), (9.4, 7.4)], .4, 1.8, flat('#ff7a1e', .4), .2); ball((3.8, 3.3, 2), (2.4, 1.5, 1.2), flat('#f29a12', .4)); dot(7, 7, 3.4); dot(5, 8, 2.8, '#fff6b0')


def tennis():
    ball((5, 5, 0), (5, 5, 3), flat('#c6ee2e', .8), 4)
    for y, q in zip(range(2, 8), (1, 2, 2, 2, 2, 1)): dot(q, y, 3.6, '#ffffff'); dot(9 - q, y, 3.6, '#ffffff')


def yarn():
    R, X, Y = 4.5, 4.5, 5.5; ball((X, Y, 0), (R, R, 3), flat('#ff4fa0', .9), 4); on = lambda a, b: (X + a, Y + b, math.sqrt(max(.03, 1 - (a * a + b * b) / R / R)) * 3 + .1)
    def strand(ox, oy, dx, dy, c): wire([on(ox + dx * k, oy + dy * k) for k in (i * .4 - 5 for i in range(26)) if (ox + dx * k) ** 2 + (oy + dy * k) ** 2 < (R * .97) ** 2], .5, flat(c, .9))
    for o, c in ((-2.6, '#ffb4d8'), (-.4, '#c42a7c'), (1.8, '#ffb4d8')): strand(o * .7, o * .7, .7, -.7, c)
    strand(2.6, 2.2, .6, .8, '#c42a7c'); wire([(4, .9, .6), (7, .55, 1), (11, .55, 1)], .55, flat('#ff4fa0', .9))


def bonetoy():
    m = flat('#fff2d4', .5); S = flat('#d8b48a', .6); box(2, 9, 3.6, 6.4, -1.2, 1.4, m, .5); [ball((x, y, 0), (1.95, 1.95, 1.7), m) for x in (2, 9) for y in (3, 6.9)]; box(3.6, 7.4, 3.6, 4.4, 1.3, 1.6, S, 0)


def fishtoy():
    ball((6.4, 4.8, 0), (4.6, 3.5, 2.2), flat('#2ecbd6', .35), 4); ball((6.6, 3.5, .6), (3.6, 1.9, 1.8), flat('#c8fbf2', .4)); O = flat('#ff7a3a', .5)
    slab([(3, 4.9), (.1, 9), (.1, .8)], -.6, .6, O, .3); slab([(4.4, 7.6), (8.4, 7.8), (5, 10)], -.6, .6, O, .3); slab([(5, 4), (6.6, 5), (4.4, 2)], 1.8, 2.6, O, .2)
    dot(8, 5, 2.6, '#ffffff', 2, 2); dot(9, 5, 3); dot(10, 3, 2.4, '#c23a4a')


MOUSE = ('....LL.LL..', 'T..LPPLPPG.', 'T..LPPGPPG.', 'T...LGGGG..', 'TT.LLGGGKG.', '.TLLGGGGGGN', '..LGGGGGDDN', '..GGGGDDDD.', '...PP..PP..')


def mouse():
    c = {'L': '#eeeafc', 'G': '#bdb8dc', 'D': '#8f88b8', 'P': '#ff8abc', 'T': '#ff6aa6', 'N': '#ff3f86', 'K': INKY}
    for r, row in enumerate(MOUSE): [dot(x, len(MOUSE) - 1 - r, 1.6, c[q]) for x, q in enumerate(row) if q != '.']


def frisbee():
    ball((5.5, 3.6, -1), (5.5, 3.1, 1.4), flat('#a81a3a', .4), 4); ball((5.5, 5, 0), (5.5, 3.3, 1.2), flat('#ff3f4a', .4), 4); wire(oval((5.5, 5, .8), 3.5, 1.9, 32), .62, flat('#ffe06a', .4)); ball((5.5, 5, .8), (1.6, .6, .7), flat('#ffffff', .4), 2)


def ropetoy():
    """A tug rope: striped, a blue knot near each end, frayed tips."""
    a, b = V((2.9, 2.7, 0)), V((8.1, 7.3, 0)); n = 4; d = (b - a).normalized(); w = V((d.y, -d.x, 0))
    for i in range(n): p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n); cyl(p, q, 1.3, 1.3, flat(('#fff6e4', '#ff4a4a')[i % 2], .9), 12)
    for p, e in ((a, -d), (b, d)): ball(p, (2.1, 2.1, 1.9), flat('#3f8cff', .9)); [cyl(p + e * 1.4, p + e * 3.3 + w * k * 1.3, .75, .75, flat(('#fff6e4', '#ff4a4a')[k == 0], .9), 8) for k in (-1, 0, 1)]


def car_toy():
    R = flat('#ff3b34', .3); slab([(0, 1.6), (11, 1.6), (11, 4.2), (9, 5.4), (7.8, 9), (2.6, 9), (1.4, 5.4), (0, 5)], -2, 1.6, R, .5); slab([(2.6, 5.4), (3.2, 7.8), (7.2, 7.8), (8, 5.4)], 1.4, 1.9, flat('#a8ecff', .2), 0); box(5, 5.9, 5.2, 8, 1.5, 2.2, R, 0)
    box(0, 11, 1.6, 2.6, 1.5, 1.9, flat('#c02030', .4), 0); dot(10, 3, 2.2, '#fff2a0')
    for x in (2.6, 8.4): ball((x, 1.7, 1.6), (1.75, 1.75, .9), flat('#241c30', .8), 3); ball((x, 1.7, 2.4), (.75, .75, .3), flat('#e8ecf8', .3), 2)


def chicken():
    Y = flat('#ffd02a', .35); ball((4.7, 4, 0), (2.7, 2.6, 2), Y, 4); cyl((5, 5, 0), (5.8, 8, .2), 1.5, 1.2, Y, 14); ball((6, 8, .4), (1.8, 1.6, 1.5), Y); slab([(4.4, 9), (4.4, 10), (5.4, 9.6), (6.2, 10), (7.2, 9.8), (7, 9)], 0, 1.2, flat('#ff2e3a', .4), .1)
    slab([(7.2, 8.6), (9.4, 7.8), (7.2, 7)], .4, 1.6, flat('#ff8a1e', .4), .1); dot(6, 8, 2.4); dot(7, 6, 1.6, '#ff2e3a'); ball((3.9, 4.2, 1.6), (1.5, 1.3, 1), flat('#f09a18', .5), 2)
    for x, s in ((3.8, -1), (5.8, 1)): wire([(x, 2, 0), (x + s * .5, .6, 0), (x + s * 2, .5, .4)], .58, flat('#ff8a1e', .4))


def bellball():
    G = flat('#ffc61e', .25, .2); D = flat('#4a1e10', .8); ball((5.5, 4.4, 0), (4.6, 4.4, 2.8), G, 4); wire([(5.5 + a, 4.5 - .5 * (1 - (a / 4.6) ** 2), math.sqrt(max(0, 1 - (a / 4.6) ** 2)) * 2.8) for a in (i * .46 - 4.6 for i in range(21))], .5, flat('#c8780e', .5))
    box(5, 6, 0, 2.4, 1.4, 2.9, D, 0); [box(x, x + 1, 1.6, 2.8, 2, 3, D, 0) for x in (3, 7)]; wire(oval((5.5, 9, .4), 1.5, 1., 20), .55, flat('#ff4a4a', .4)); box(4, 7, 8, 9, -.6, 1, flat('#ff4a4a', .4), .2); ball((3, 6.4, 2.2), (1.1, .8, .4), flat('#fff6c0', .2), 2)


def bear():
    B = flat('#d8904e', .9); L = flat('#ffe4b8', .9); [ball((x, 8.7, 0), (1.5, 1.4, 1), B, 3) for x in (2.2, 8.8)]; [ball((x, 1.1, 1.6), (1.6, 1.2, 1.4), B, 3) for x in (2.3, 8.7)]; [ball((x, 1., 2.9), (.8, .6, .5), L, 2) for x in (2.3, 8.7)]
    ball((5.5, 2.4, 0), (3.1, 2.6, 1.6), B); [ball((x, 3.1, .8), (1.2, 1.3, 1.2), B, 2) for x in (2, 9)]; ball((5.5, 6.3, .8), (3.9, 2.8, 2.), B, 4); ball((5.5, 5.4, 2.4), (1.6, 1.1, .8), L, 3); dot(5, 6, 3.6); dot(3, 6.6, 2.9); dot(7, 6.6, 2.9); slab([(3, 4), (8, 4), (8, 2.8), (5.5, 3.4), (3, 2.8)], 1.6, 2.6, flat('#ff3a4a', .6), .1)


def paperboat():
    W = flat('#ffffff', .9); S = flat('#a9c2f4', .9); slab([(3, 3.4), (5.5, 9.8), (5.5, 3.4)], -.4, .4, W, 0); slab([(5.5, 3.4), (5.5, 9.8), (8, 3.4)], -.4, .4, S, 0)
    slab([(0, 5), (5.5, 3.2), (5.5, .2), (2.2, .2)], .4, 1.6, W, 0); slab([(11, 5), (5.5, 3.2), (5.5, .2), (8.8, .2)], .4, 1.6, flat('#d0defc', .9), 0); wire([(0, 5, 1.7), (5.5, 3.2, 1.7), (11, 5, 1.7)], .35, flat('#7f9ade', .9))


def carrot():
    O = flat('#ff7e1e', .8); cyl((7.4, 6.6, 0), (.7, .7, 0), 2.7, .5, O, 18); ball((7.4, 6.6, 0), (2.6, 2.6, 2.4), O); [wire([(x - .9, y + 1.1, 1.8), (x, y, 2.4), (x + .5, y - .5, 2.2)], .42, flat('#c84e10', .8)) for x, y in ((4, 4.2), (2.6, 2.4))]
    G = flat('#3ccc4e', .8); [cyl((8, 7.4, 0), p, .9, 1.1, G, 10) for p in ((7.2, 9.4, 0), (9.6, 9.2, .4), (10.2, 7, 0))]; dot(5, 6, 3); dot(7, 5, 3)


def spintop():
    for (a, ra), (b, rb), c in (((.2, .5), (1.8, 1.9), '#ffd23a'), ((1.8, 1.9), (3.8, 3.9), '#3f8cff'), ((3.8, 3.9), (5.6, 5.5), '#ff3f4a'), ((5.6, 5.5), (6.8, 4.2), '#ffe06a'), ((6.8, 4.2), (7.8, 1.4), '#ff3f4a')): stick((5.5, a, 0), (5.5, b, 0), ra, c, rb, 28)
    stick((5.5, 7.4, 0), (5.5, 9.4, 0), .8, '#fff4dc'); ball((5.5, 9.2, 0), (1.1, .9, 1), flat('#3f8cff', .4), 2)


def robot():
    T = flat('#8fe4ea', .35); B = flat('#4f86e0', .35); D = flat('#5a5f7c', .4); box(3, 8, 5.8, 9, -1.4, 1.4, T, .3); box(5, 6, 9, 9.6, -.5, .5, D, 0); box(5, 6, 9.2, 10, -.5, .6, flat('#ff3a4a', .3), 0); dot(4, 7, 2, '#ffe23a'); dot(6, 7, 2, '#ffe23a'); box(4, 7, 6, 6.6, 1.2, 1.7, D, 0)
    box(2.2, 8.8, 1.8, 5.6, -1.4, 1.4, B, .3); dot(4, 3, 2, '#ff3a4a'); dot(6, 3, 2, '#ffe23a'); [box(a, a + 1.5, 2, 5.2, -.8, .8, T, .2) for a in (.4, 9.1)]; [box(a, a + 2, 0, 1.8, -1, 1.2, D, .2) for a in (3, 6)]


TOYS = (rubberduck, tennis, yarn, bonetoy, fishtoy, mouse, frisbee, ropetoy, car_toy, chicken, bellball, bear, paperboat, carrot, spintop, robot)


def toy(v):
    with at(RB, TR((-5, 0, 3))): TOYS[v]()


# --- Playground ------------------------------------------------------------------------------------------------------------
def quadb(p, m, th=1.):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(q) for q in p]); o = obj('quad', bm, m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = th; s.offset = 0; return o


@px
def slide(v):
    B = plain('#3f7ee8', .4); R = plain('#ff4a42', .25); Rd = plain('#ff7a68', .2); Y = plain('#ffc83a', .4); W = wood('#e0a868', 'x', seed=8); S = plain('#dfe4f4', .3, .4); y0, y1 = -5, 6
    for x in (-20, -7):
        for y in (y0, y1): box(x - 1.1, x + 1.1, y - 1.1, y + 1.1, 0, 31, B, .2)
    box(-21, -6, y0 - 1, y1 + 1, 18, 20, W, .3)
    box(-19, -8, y0 + .6, y0 + 1, 0, 18, plain('#2c2546', .9), 0)
    for z in (2, 6, 10, 14): box(-19, -8, y0 - 1, y0 - .5, z, z + 1.6, S, 0)      # the ladder on the near side
    for z in (22, 25.4): box(-20, -8, y1 - .5, y1 + .5, z, z + 1.6, Y, .2); box(-20.6, -19.4, y0, y1, z, z + 1.6, Y, .2)
    n = 6
    for i in range(n):    # a striped tent roof
        x0, x1 = -22 + i * 17 / n, -22 + (i + 1) * 17 / n; cx = -13.5; quadb([(x0, y0 - 2, 30), (x1, y0 - 2, 30), (cx, .5, 38)], (R, plain('#fff4e0', .6))[i % 2], .8)
    quadb([(-5, y0 - 2, 30), (-5, y1 + 1, 30), (cx, .5, 38)], plain('#c23238', .6), .8); quadb([(-22, y0 - 2, 30), (-22, y1 + 1, 30), (cx, .5, 38)], R, .8); orb(cx, .5, 38.6, 1.5, Y, 2)
    p = [(-7, 19.4), (-3, 18.6), (2, 14.6), (8, 8.8), (13, 4.6), (18, 2.4), (24, 2)]; ya, yb = -4.6, 4.6
    for (a, za), (b, zb) in zip(p, p[1:]): quadb([(a, ya, za), (b, ya, zb), (b, yb, zb), (a, yb, za)], Rd, .8)
    for y in (ya, yb): wire([(x, y, z + 1.4) for x, z in p], 1.25, R, 8)
    for x, z in ((5, 11), (17, 2.4)): [box(x - .9, x + .9, y - .7, y + .7, 0, z, B, .1) for y in (ya + .6, yb - .6)]


@px
def swing(v):
    F = plain('#36b48c', .35); F2 = plain('#2a8f78', .4); C = plain('#d4daea', .3, .4); Y = plain('#ffc83a', .4)
    for s in (-1, 1): cyl((s * 23, 7, 0), (s * 20, 0, 33), 1.15, 1.15, F2, 12); cyl((s * 23, -7, 0), (s * 20, 0, 33), 1.25, 1.25, F, 12); cyl((s * 22.2, -4.6, 11.6), (s * 22.2, 4.8, 11.6), .8, .8, F2, 8); ball((s * 23, -7, .6), (2.2, 1.6, 1), F2, 2); orb(s * 20.4, 0, 33.4, 2.1, Y)
    cyl((-20, 0, 33.4), (20, 0, 33.4), 1.35, 1.35, F, 14)
    for x, c in ((-9, '#ff4a42'), (9, '#3f8cff')):
        for s in (-1, 1): box(x + s * 4.5 - .55, x + s * 4.5 + .55, -.3, .3, 9, 32.6, C, 0); box(x + s * 4.5 - 1.5, x + s * 4.5 + 1.5, -1, 1, 31.6, 34.4, Y, .2)
        box(x - 6, x + 6, -2, 2, 7.4, 9.4, plain(c, .4), .5)


@px
def seesaw(v):
    Y = plain('#ffc83a', .4); R = plain('#ff4a42', .4); B = plain('#3f7ee8', .4); D = plain('#2c54a8', .5); W = plain('#fff4e0', .5); K = plain('#3a3448', .7)
    prism([(-5, 0), (5, 0), (1.6, 7.6), (-1.6, 7.6)], -3, 3, B, .4); cyl((0, -3.8, 7), (0, 3.8, 7), 1.5, 1.5, D, 14)
    with at(TR((0, 0, 8.4)), RY(-.17)):
        for i in range(6): x = -19.5 + i * 6.5; box(x + .05, x + 6.45, -2.8, 2.8, -.8, .9, (R, Y)[i in (1, 2, 3, 4)], .25)
        for s in (-1, 1):
            box(s * 15.4 - 2.8, s * 15.4 + 2.8, -3, 3, .8, 2, W, .5); wire([(s * 11, -2.4, .6), (s * 11, -2.4, 5.6), (s * 11, 2.4, 5.6), (s * 11, 2.4, .6)], .75, K); box(s * 11 - .8, s * 11 + .8, -2.6, 2.6, 5, 6.6, B, .3)


@px
def sandbox(v):
    W = wood('#f0a050', 'x', seed=9); W2 = wood('#e08a3c', 'y', seed=9); S = plain('#dcb464', .95); S2 = plain('#c09040', .95); Cs = plain('#fff0b4', .9); R = plain('#ff4a42', .35); B = plain('#3f8cff', .35)
    box(-18, 18, -7, 8, 0, 2.2, S, 0); [ball((x, y, 1.6), (r, r * .7, h), S, 3) for x, y, r, h in ((-9, 3, 6, 2.2), (5, -2, 7, 1.4), (11, 4, 5, 1.6))]; [ball((x, y, 2.4), (1.6, .8, .5), S2, 2) for x, y in ((-3, -3), (0, -4.6), (-14, -3.6), (3, 5))]
    box(-19.5, 19.5, 7, 9.6, 0, 4.4, W, .4); box(-19.8, -17, -8, 9, 0, 4.4, W2, .4); box(17, 19.8, -8, 9, 0, 4.4, W2, .4); box(-20, 20, -9.6, -7, 0, 4.4, W, .4)
    for s in (-1, 1): prism([(s * 20.4, 4.3), (s * 12.6, 4.3), (s * 12.6, 5.4), (s * 20.4, 5.4)], -9.8, -5.4, plain('#ffd25c', .6), .3)
    for x, y, h in ((-12.6, 3, 5), (-5.4, 3, 5), (-9, 2.4, 7.6)): disc(x, y, 2, 2 + h, 2.6, .8, Cs, 2.2, 14); [box(x + q - .5, x + q + .5, y - 1.4, y - .2, 2 + h, 3.4 + h, Cs, 0) for q in (-1.7, 1.7)]
    box(-10, -8, -.1, 1, 2, 5, flat('#6a4420', .9), .2); box(-9.5, -8.5, 1.4, 2.4, 9, 15, plain('#fff4e0'), 0); prism([(-8.6, 15), (-8.6, 11.6), (-4.6, 13.3)], 1.6, 2.2, R, 0)
    disc(5, 1, 2, 6.4, 2.2, .8, R, 3, 18); disc(5, 1, 6.3, 6.6, 2.4, .8, S2); wire(oval((5, .4, 6.2), 3, 3.6, 16, 0, pi, plane='xz'), .5, plain('#ffd25c', .4)); cyl((10, -3.6, 2.6), (13.6, 2, 7), .7, .7, B, 8); ball((9.6, -4.2, 2.6), (1.9, 1.7, 1), B, 2)


@px
def springer(v):
    S = plain('#c4cce4', .25, .5); D = plain('#5a5a78', .6); R = plain('#ff4a42', .35); K = flat('#1c1426', .5); W = flat('#ffffff', .4)
    box(-6, 6, -2.6, 2.6, 0, 1.4, D, .4); n = 60; wire([(cos(i / n * tau * 3) * 2.7, sin(i / n * tau * 3) * 2, 1.4 + i / n * 6) for i in range(n + 1)], .75, S, 8)
    if v == 0:     # a whale
        B = plain('#46a0f8', .35); L = plain('#e8f6ff', .35); ball((1, 0, 14), (9, 4, 5), B, 4); ball((2, -1, 12), (7.4, 3.8, 3.2), L, 4); cyl((-5, 0, 15), (-9, 0, 19.6), 3, 1.2, B, 14); [cyl((-9, 0, 19), (-9 + s * 2.8, -.4, 22.4), 1.6, .8, B, 10) for s in (-1, 1)]
        pix(4, -4.6, 16, ('WWK', 'WKK'), {'W': W, 'K': K}); pix(6, -4.6, 12, ('...K', 'KKK.'), {'K': K}); ball((-1, -4, 9.6), (2.4, 1, 1.3), B, 2)
    else:          # a bee
        Y = plain('#ffcf26', .35); ball((-1.6, 0, 13.6), (7.6, 4, 4.8), Y, 4)
        for x, w in ((-6, 1.), (-2, 1.1)): r = math.sqrt(1 - ((x + 1.6) / 7.6) ** 2); prismx([(cos(t) * 4.1 * r, 13.6 + sin(t) * 4.9 * r) for t in (i / 24 * tau for i in range(24))], x - w, x + w, K, .1)
        ball((6, -.3, 14.6), (4.4, 3.2, 3.6), Y, 4); pix(6, -4.4, 16, ('KW', 'KK', 'KK'), {'W': W, 'K': K}); pix(8, -4.4, 13, ('PP',), {'P': flat('#ff8a6a')})
        for x, z in ((5.6, 21), (9.4, 20.4)): cyl((6.6, 0, 17), (x, 0, z), .55, .55, K, 8); orb(x, 0, z + .4, 1.2, plain('#ff8a3a', .4), 2)
        for x, a in ((-4.6, -.35), (-.6, .2)):
            with at(TR((x, 0, 17.6)), RY(a)): ball((0, .4, 2.6), (2.2, 1, 3.2), plain('#dff6ff', .2), 3)
    x = 1.6 if v == 0 else 2.2; cyl((x, 0, 17), (x, 0, 21.6), .9, .9, R, 10); box(x - 2.6, x + 2.6, -.9, .9, 21, 22.8, R, .4)


@px
def climb(v):
    cs = ('#ff4a42', '#ffc83a', '#3f8cff', '#45c46a'); F = [plain(c, .35) for c in cs]; B = [plain(c, .5) for c in ('#8a2c3c', '#8a6a30', '#2c4a8a', '#2c6a48')]; R, k, H = 21, .56, 25; n = 8
    P = lambda t, e: V((cos(t) * cos(e) * R, sin(t) * cos(e) * R * k, sin(e) * H)); off = pi / 8
    E = (0, .62, 1.12)
    for i in range(n):
        t = i / n * tau + off; back = sin(t) > 0; m = (B if back else F)[i % 4]
        wire([P(t, e) for e in (0, .2, .42, .62, .85, 1.12)], .8 if back else 1.05, m); orb(*P(t, .62), 1.7 if not back else 1.2, plain('#eef2fc', .3) if not back else plain('#7a80a0', .4), 2)
        for j in (1, 2):
            t2 = t + tau / n; bk = sin((t + t2) / 2) > 0; wire([P(t, E[j]), P(t2, E[j])], .75 if bk else .95, (B if bk else F)[(i + j) % 4])
    orb(0, 0, 0, .1, F[0], 1)


# --- Posts one can use -----------------------------------------------------------------------------------------------------
@px
def stamp(v):
    W = wood('#e2a458', 'z', seed=10); W2 = wood('#a86a38', 'x', seed=11); L = wood('#f6c880', 'x', seed=12); Au = plain('#ffcf5a', .25, .6); K = plain('#33244a', .5); I = flat('#d63cff', .3); R = plain('#ff4a5a', .35); S = plain('#e4e8f6', .3, .3)
    box(-9, 10, -3, 4, 0, 2, W2, .4); box(-7, 8, -2, 3, 1.8, 13.6, W, .4); box(-5.6, 6.6, -2.5, -1.8, 1.4, 11, plain('#43285e', .7), .2); pix(-4, -2.8, 8, PAW, {'X': flat('#ff6ad4', .5)})
    prismx([(-5.4, 13.4), (5, 13.4), (5, 18), (-5.4, 14.8)], -9.6, 10.6, L, .4)
    with at(TR((0, -5.4, 14.8)), RX(math.atan2(3.2, 10.4))): box(-8.4, -.6, 1.2, 7, 0, 1.2, K, .3); box(-7.4, -1.6, 2.2, 6, 1, 1.5, I, 0); box(2, 3.4, .4, 9.6, 0, .3, W2, 0) if False else None
    box(1.6, 8.6, -4, .4, 15.8, 18.4, K, .5); box(1.2, 9, -4.4, .8, 18, 19.4, Au, .3); disc(5.1, -1.8, 19.2, 22.6, 1.5, .8, R, 1.3, 14); orb(5.1, -1.8, 24, 3, R)      # the stamp
    p = [V((9.2, -3.6, 17.4)), V((11, -5, 14.4)), V((11.2, -5, 10.6)), V((10, -4, 8.2)), V((8.4, -3, 9.4))]; pts = [p[i].lerp(p[i + 1], j / 2) for i in range(4) for j in range(2)] + [p[-1]]; [orb(*q, 1.05, (S, Au)[i % 2], 2) for i, q in enumerate(pts)]
    box(-8.8, -7.2, 3, 4.4, 17, 31, Au, .2); box(-8.8, -2.6, 3, 4.4, 30, 31.4, Au, .2); box(-6, -1, 2, 4, 21, 27, glow('#ffcf78', 1.9), .3); box(-4.5, -2.5, 1.7, 3, 22, 25, glow('#fff6d0', 2.8), .2); box(-7, 0, 1.4, 4, 19.8, 21, K, .2); box(-7, 0, 1.4, 4, 27, 28.6, K, .2)


@px
def signpost(v):
    P = wood('#96683e', 'z', seed=13); F = flat('#f0c88c', .85); E = plain('#a8703c', .8); G = plain('#5f9a4e', .95); S = stone('#8d8ca6', seed=1)
    box(-2, 2, -.6, 2.4, 0, 34, P, .3); frustum((-2.8, 2.8, -1.4, 3.2), 33.6, (-.8, .8, .4, 1.4), 36.4, plain('#d85a4a', .6), .2)
    for x, y, r in ((-3.4, -.8, 2), (3, -1.4, 1.7), (.2, -2, 1.5)): ball((x, y, .5), (r, r * .8, r * .7), S, 1)
    [ball((x, -2, .6), (1.6, 1, 1.4), G, 2) for x in (-5, 5)]
    def plank(x0, x1, z0, z1, tip):     # an even face, one pixel of darker edge: letters can be drawn straight on it
        m = (z0 + z1) / 2; t = 3.4
        def shape(q): return [(x0 + q, z0 + q), (x1 - q, z0 + q)] + ([(x1 + t - q * 1.4, m)] if tip > 0 else []) + [(x1 - q, z1 - q), (x0 + q, z1 - q)] + ([(x0 - t + q * 1.4, m)] if tip < 0 else [])
        prism(shape(0), -2, -.6, E, .1); prism(shape(1), -2.3, -1, F, 0)
    if v == 0: plank(-14, 14, 18, 32, 0); [box(x, x + 1.4, -2.7, -2, z, z + 1.4, flat('#8a5a34'), 0) for x in (-12.6, 11.2) for z in (19.2, 29.4)]
    elif v == 1: plank(-11, 13, 22, 32, 1); plank(-13, 11, 10, 20, -1)
    else: plank(-10, 13, 24.6, 33.4, 1); plank(-13, 10, 15.2, 24, -1); plank(-10, 13, 5.8, 14.6, 1)


@px
def notice(v):
    W = wood('#b5743c', 'z', seed=14); F = wood('#c98a4c', 'x', seed=15); C = plain('#e2b070', .95); R = plain('#35a08c', .6); R2 = plain('#268070', .6); G = plain('#5f9a4e', .95); rnd = random.Random(3)
    for s in (-1, 1): box(s * 15 - 1.6, s * 15 + 1.6, 0, 3, 0, 30, W, .3); ball((s * 15, -.6, .6), (3, 1.4, 1.5), G, 2)
    box(-15, 15, .4, 2.4, 8, 29, C, .1); box(-17, 17, -.6, 3, 6.6, 9, F, .3)
    for i in range(7): x = -18.2 + i * 5.2; prismx([(-1.8, 30), (1.4, 32.6), (5, 30), (5, 31.4), (1.4, 34.4), (-1.8, 32)], x, x + 5.1, (R, R2)[i % 2], .3)
    for x, z, w, h, c, a in ((-9.4, 21.4, 7, 9, '#fff6e0', .05), (0, 22.4, 8, 7, '#ffd0de', -.06), (9.4, 21.4, 7, 9, '#fff0a0', .04), (-7.4, 12.6, 9, 6, '#c4ecff', -.04), (3, 13.4, 7, 8, '#fff6e0', .07), (11, 12.4, 5, 5, '#ccf4c0', -.05)):
        with at(TR((x, 0, z)), RY(a)): box(-w / 2, w / 2, -.3, .4, -h / 2, h / 2, flat(c, .9), 0); orb(0, -.6, h / 2 - 1.1, .95, flat('#ff3f4a' if c != '#ffd0de' else '#3f7ee8', .3), 2)


@px
def boardrack(v):
    M = plain('#6f7896', .35, .3); D = plain('#4c5472', .4, .3); W = flat('#fff4e0', .5); T = plain('#8088a4', .3, .4); Au = plain('#ffcf5a', .3, .5)
    for s in (-1, 1): box(s * 24 - 1.6, s * 24 + 1.6, 1, 4, 0, 31, M, .3); box(s * 24 - 2.6, s * 24 + 2.6, -5, 6, 0, 2, D, .3); orb(s * 24, 2.4, 32.4, 2, Au)
    box(-24, 24, 1.6, 4, 26, 28.4, M, .3); box(-24, 24, 1.6, 4, 9, 11, M, .2); box(-24, 24, -4.6, 3, 0, 3.4, D, .4)
    cols = (('#ff4a42', '#ffd84a'), ('#ffc21e', '#e8307a'), ('#27c4a0', '#fff4e0'), ('#3f7cff', '#8ff0ff'), ('#b45aff', '#ffb0ea'))
    for i, (a, b) in enumerate(cols):
        x = -18 + i * 9; A, Bm = flat(a, .3), flat(b, .4); w = 3.5; prof = [(cos(t) * w, (12.2 if sin(t) > 0 else -12.2) + sin(t) * w * .95) for t in (k / 28 * tau + .001 for k in range(28))]
        with at(TR((x, -2.6, 18.6)), RX(-.1)):
            prism(prof, 0, 1.4, A, .3)
            if i == 0: [prism([(-3.4, z), (0, z + 3), (3.4, z), (3.4, z + 2.2), (0, z + 5.2), (-3.4, z + 2.2)], -.3, .3, Bm, 0) for z in (-5.6, -.8)]
            elif i == 1: prism([(cos(t) * 2.6, sin(t) * 2.6) for t in (k / 20 * tau for k in range(20))], -.3, .3, Bm, 0); box(-3.4, 3.4, -.3, .3, 4.6, 5.8, Bm, 0); box(-3.4, 3.4, -.3, .3, -5.8, -4.6, Bm, 0)
            elif i == 2: box(-1, 1, -.3, .3, -14, 14, Bm, 0)
            elif i == 3: prism([(1.6, 6.4), (-2.4, -.6), (-.2, -.6), (-1.6, -6.4), (2.6, 1), (.3, 1)], -.3, .3, Bm, 0)
            else: [prism([(cos(t) * 1.4 + q, sin(t) * 1.4 + z) for t in (k / 14 * tau for k in range(14))], -.3, .3, Bm, 0) for q, z in ((-1.4, 4.6), (1.4, 1.6), (-1.4, -1.4), (1.4, -4.6))]
            for z in (-9, 9): box(-2.4, 2.4, -1.6, 0, z - .9, z + .9, T, .2); [box(s * 2.6 - 1, s * 2.6 + 1, -2.6, -.6, z - 1.2, z + 1.2, W, .3) for s in (-1, 1)]


# --- Town life -------------------------------------------------------------------------------------------------------------
def parasol(x, y, z, r, h, cols, k=.56, n=8, drop=1.6):
    for i in range(n):
        bm = bmesh.new(); m = plain(cols[i % len(cols)], .7); rows = []
        for a in range(5):
            t = (i + a / 4) / n * tau + tau / n / 2; b = 1 - .05 * sin(a / 4 * pi); rows.append([bm.verts.new((x + cos(t) * r * q * b, y + sin(t) * r * k * q * b, z + h * (1 - q ** 1.5))) for q in (.02, .3, .6, .85, 1)] + [bm.verts.new((x + cos(t) * r * b, y + sin(t) * r * k * b, z - drop + .5 * sin(a / 4 * pi)))])
        [bm.faces.new((rows[a][j], rows[a + 1][j], rows[a + 1][j + 1], rows[a][j + 1])) for a in range(4) for j in range(5)]; o = obj('par', bm, m, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .5


def cup(x, y, z, c='#fffaf0', d='#7a4426'): disc(x, y, z, z + .5, 2, .7, flat(c, .3), seg=16); disc(x, y, z + .4, z + 2.8, 1.25, .8, flat(c, .3), 1.5, 14); disc(x, y, z + 2.7, z + 2.95, 1.1, .8, flat(d, .4), seg=12)


@px
def cafe(v):
    top, edge, ch, ch2 = (('#fff6e6', '#c8c4dc', '#3f86d8', '#2c62a8'), ('#ff6a5e', '#fff4e0', '#e0a050', '#a86a34'), ('#fff6e6', '#c8c4dc', '#e8574a', '#a83238'), ('#e8b468', '#a8703c', '#2fae98', '#207a70'))[v]; T = plain(top, .5); E = plain(edge, .5); C = plain(ch, .45); C2 = plain(ch2, .5); I = plain('#77779a', .4, .3)
    for s in (-1, 1):
        x = s * 12.4
        for a, b in ((-2.6, -2), (2.6, -2), (-2.6, 3), (2.6, 3)): box(x + a - .8, x + a + .8, b - .7, b + .7, 0, 5.6, C2, .1)
        box(x - 3.6, x + 3.6, -3, 4, 5.4, 7, C, .5); q = x + s * 3; box(q - .9, q + .9, -3, -1.6, 6, 14, C, .3); box(q - .9, q + .9, 2.6, 4, 6, 14, C, .3); box(q - .8, q + .8, -3, 4, 11, 14.4, C, .4)
    disc(0, 0, 0, 1, 3.2, .5, I); disc(0, 0, .8, 10, 1.1, .8, I, seg=12); disc(0, 0, 9.4, 10.6, 8.2, .62, E, seg=36); disc(0, 0, 10.5, 11.3, 8, .62, T, seg=36)
    if v == 1: [box(x - 1, x + 1, -4.4 + abs(x) * .22, 4.4 - abs(x) * .22, 11.2, 11.45, flat('#fff4e0', .8), 0) for x in (-5, -1, 3)]
    cup(-4, -1.4, 11.3, ('#ff9a4a', '#fffaf0', '#5ab8f0', '#fffaf0')[v]); cup(4, .4, 11.3, ('#5ad0c0', '#ffd25c', '#ffb83a', '#ff9ac8')[v])
    if v == 0: disc(0, 2, 11.3, 14, 1., .8, flat('#4aa8d8', .3), seg=12); bloom(-.6, 2, 15.6, '#ff6aa0', 1.4); bloom(1.3, 1.6, 14.8, '#ffd25c', 1.1)
    if v == 1: disc(.4, 1.6, 11.3, 14.4, 2.3, .8, plain('#4ab0a0', .25), 1.7, 16); orb(.4, 1.6, 15, .8, flat('#ffd25c'), 2); cyl((2.2, 1, 12.6), (3.8, .6, 14), .6, .4, plain('#4ab0a0', .25), 8)
    if v > 1:
        disc(0, 1, 11, 33, .95, .9, plain('#f0e6d0', .5), seg=12); parasol(0, 1, 28, 16.6, 8, (('#ff4f46', '#fff4e0'), ('#27b0a0', '#ffe9a8'))[v - 2]); orb(0, 1, 36.6, 1.5, plain('#ffcf5a', .3, .4), 2); box(-2, 1.4, -4.6, -2.4, 11.3, 12.6, flat('#ffd27a' if v == 2 else '#ff9ac0', .7), .4)


def crate_box(x0, x1, y0, y1, h, a, b, rows=2):
    A, B = wood(a, 'x', seed=20), wood(b, 'z', seed=21); box(x0 + .6, x1 - .6, y0 + .6, y1, 0, h - 1.6, plain('#3a2430', .9), 0); g = h / rows
    for i in range(rows): box(x0, x1, y0, y0 + 1.2, i * g + .2, (i + 1) * g - .3, A, .2); box(x0, x0 + 1.2, y0, y1, i * g + .2, (i + 1) * g - .3, A, .2); box(x1 - 1.2, x1, y0, y1, i * g + .2, (i + 1) * g - .3, A, .2); box(x0, x1, y1 - 1.2, y1, i * g + .2, (i + 1) * g - .3, A, .2)
    for x in (x0 - .2, x1 - 1.8): box(x, x + 2, y0 - .5, y0 + .8, 0, h, B, .2)


def fishy(x, y, z, l, c, belly, a=0.):
    """A fish lying on its side for the picture."""
    with relief(x, y, y + z), at(RZ(a)):
        ball((0, 0, 0), (l, l * .42, .9), flat(c, .25), 3); ball((l * .1, -l * .16, .4), (l * .7, l * .24, .7), flat(belly, .25), 3); slab([(-l * .75, 0), (-l * 1.35, l * .5), (-l * 1.35, -l * .5)], -.3, .5, flat(c, .3), .1); box(l * .45, l * .45 + 1, -.1, .9, .4, 1.4, flat(INKY), 0)


FISH = ('D.....DDDDD..', 'DD..DDDDDDDD.', 'DDDDDDDDDKDDD', 'DDDDWWWWWDDDD', 'DD..WWWWWWWW.', 'D.....WWWW...')


@px
def goods(v):
    if v == 0:
        crate_box(-13, 13, -5, 6, 7, '#5f9ad8', '#3f6fb0'); W = plain('#e8f8ff', .2); rnd = random.Random(5)
        for i in range(46): x, y = rnd.uniform(-11, 11), rnd.uniform(-3.4, 4.6); o = ball((x, y, 6.2 + y * .25 + rnd.random() * .8), (1.7, 1.3, 1), (W, plain('#a8dcf8', .15))[i % 2], 1)
        for x, y, t, c, b in ((-6, 3.4, 18, '#ff7a3a', '#ffd8b0'), (-13, -1, 13, '#2f6ad8', '#c4dcff'), (0, -2, 12, '#e84a6a', '#ffd0d4')): pix(x, y, t, FISH, {'D': flat(c, .3), 'W': flat(b, .3), 'K': flat(INKY)})
    elif v == 1:
        for x, c, c2, l in ((-6.8, '#ff8a1e', '#ffb04a', '#4ac04a'), (6.8, '#e8303a', '#ff5a4e', '#6ad04a')):
            crate_box(x - 6.2, x + 6.2, -4, 5, 6.6, '#e0a458', '#b87838')
            box(x - 5, x + 5, -2.8, 4, 6, 6.8, flat(('#b84c08', '#8a1020')[c2[1:3] == 'ff' and c[1] == 'e'], .8), 0)
            for i, (a, b) in enumerate(((-3.6, 2.8), (0, 3), (3.6, 2.8), (-3.6, -.8), (0, -.6), (3.6, -.8), (-1.8, 1.4), (1.8, 1.4))): orb(x + a, b, 6.8 + (i > 5) * 2, 2.15, flat((c, c2)[i % 2], .35), 3)
            for a, b in ((-1.4, 1), (2.4, 1), (-3.2, -1.2)): box(x + a, x + a + 1.4, b - 1.6, b - .8, 8.6, 9.8, flat(l), 0)
    elif v == 2:
        for i, (x, y, c, c2) in enumerate(((-8, 2, '#ffb81e', '#ffd86a'), (8, 2, '#8a4ae0', '#b488ff'), (0, -2, '#f03a2a', '#ff7a5a'))):
            S = plain('#dcc090', .95); disc(x, y, 0, 6.4, 5, .72, S, 4.6, 20, .6); wire(oval((x, y, 6.6), 4.7, 3.3, 24), 1.15, plain('#f4e0b8', .95)); cyl((x, y, 6.4), (x, y, 11.4), 3.9, .5, flat(c, .95), 18); orb(x - 1, y - 1.8, 8.8, 1., flat(c2, .95), 2); box(x - 1.6, x + 1.6, y - 4.2, y - 3.2, 2, 4.4, flat(c, .9), .2)
    elif v == 3:
        T = wood('#c98a4c', 'x', seed=22); box(-13, 13, -4, 5, 5, 7, T, .4); [box(x - 1, x + 1, y - 1, y + 1, 0, 5, wood('#8a5a38', 'z', seed=22), .2) for x in (-11.6, 11.6) for y in (-3, 4)]; prism([(-12, 5), (12, 5), (12, 2), (8, 3.4), (4, 2), (0, 3.4), (-4, 2), (-8, 3.4), (-12, 2)], -4.4, -3.8, plain('#c84a8a', .8), 0); Au = plain('#ffcf5a', .25, .6)
        for x, c, r, h in ((-8.4, '#ff6a4a', 3.2, 6), (0, '#5ad8ff', 2.6, 8), (8.4, '#ffd24a', 3.2, 6)): disc(x, 0, 7, 8, r * .7, .8, Au); ball((x, 0, 8 + h / 2), (r, r * .7, h / 2), glow(c, .85), 3); disc(x, 0, 7.4 + h, 8.8 + h, r * .62, .8, Au, r * .3); wire(oval((x, 0, 8.8 + h), 1.5, 1.7, 14, 0, pi, plane='xz'), .5, Au)
    elif v == 4:
        for x, y, r, h, c, b in ((-7.6, 2.6, 5, 11, '#d8683a', '#ffe0b0'), (4.6, 3.4, 4.2, 13, '#2f9ab8', '#ffe27a'), (10, -1.6, 3.6, 7, '#f0c04a', '#c8483a'), (-1, -2.6, 4, 7.6, '#fff0dc', '#3f7ee0')):
            m = plain(c, .3); ball((x, y, h * .42), (r, r * .75, h * .42), m, 4); disc(x, y, h * .7, h, r * .5, .75, m, r * .66, 20); disc(x, y, h - .2, h + .9, r * .76, .75, m, seg=20); disc(x, y, h + .8, h + 1, r * .5, .75, plain('#2a1a24', .9), seg=20)
            q = plain(b, .4); wire(oval((x, y, h * .46), r * .99, r * .75, 32), .85, q)
    else:
        W = wood('#c07a40', 'x', seed=23); box(-13, 13, -5, 6, 0, 3, W, .4); box(-12, 12, -4.6, 5.4, 3, 3.5, plain('#fff4e4', .9), .1); [box(x, x + 2.6, -5.6, -4.8, .6, 3.4, flat('#e8484a', .9), 0) for x in (-11, -5, 1, 7)]
        Y = plain('#ffc83a', .5); I = flat('#fff0a0', .6); H = flat('#e09a1c', .7); disc(-5.4, 1.4, 3.4, 9.4, 6.4, .66, Y, seg=32, bevel=.5); disc(-5.4, 1.4, 9.3, 9.6, 5.2, .66, plain('#ffdc6a', .5), seg=32); disc(-6, 2, 9.4, 13.6, 4, .66, plain('#e8483a', .4), seg=28, bevel=.4); disc(-6, 2, 13.5, 13.8, 3, .66, plain('#ff7a62', .4), seg=28)
        prism([(1.6, 3.5), (12, 3.5), (12, 10.4), (1.6, 6.4)], -3, 2.6, I, .3); quadb([(1.4, -3.2, 6.6), (12.2, -3.2, 10.7), (12.2, 2.8, 10.7), (1.4, 2.8, 6.6)], Y, .8); [ball((x, -3, z), (r, .4, r), H, 2) for x, z, r in ((5, 5.2, 1), (8.4, 5.4, 1.1), (10, 8, 1))]


@px
def cart(v):
    body, body2, s1, s2 = (('#d8443c', '#a82c38', '#f0483e', '#fff2dc'), ('#d8628c', '#a83e6c', '#9a5836', '#fff0dc'), ('#3f78d8', '#2c54a4', '#4a92f0', '#fff4e0'), ('#4f9a4a', '#35703a', '#ffa82e', '#fff2dc'))[v]
    B = plain(body, .5); B2 = plain(body2, .55); W = wood('#e8b070', 'x', seed=24); D = plain('#3a2c3c', .7); Au = plain('#ffcf5a', .25, .6); S = plain('#c8d0e4', .22, .6); Cr = flat('#fff6e4', .4)
    box(-17, 17, 0, 9, 3.6, 14, B, .5); [box(x - 4.4, x + 4.4, -.6, .4, 5.4, 12.4, B2, .3) for x in (-11.6, 0, 11.6)]; box(-17.4, 17.4, -.4, 9.4, 3, 4.6, B2, .3); box(-19, 19, -2.4, 10, 14, 16, W, .4)
    for x in (-11.6, 11.6):
        prism([(x + cos(t) * 5.4, 5.4 + sin(t) * 5.4) for t in (i / 28 * tau for i in range(28))], -2, -.6, D, .3); prism([(x + cos(t) * 3.7, 5.4 + sin(t) * 3.7) for t in (i / 28 * tau for i in range(28))], -2.3, -1.6, plain('#f0c070', .5), 0)
        for a in (0, pi / 2): box(x - (3.8 if a == 0 else .6), x + (3.8 if a == 0 else .6), -2.6, -2, 5.4 - (.6 if a == 0 else 3.8), 5.4 + (.6 if a == 0 else 3.8), D, 0)
        orb(x, -2.6, 5.4, 1.5, Au, 2)
    for x in (-17.4, 17.4): [box(x - .9, x + .9, y - .8, y + .8, 15.6, 32, wood('#a8703c', 'z', seed=25), .1) for y in (0, 9)]
    n = 8; w = 40 / n
    for i in range(n):
        m = plain((s1, s2)[i % 2], .7); x = -20 + i * w; quadb([(x, -2.6, 31.6), (x + w, -2.6, 31.6), (x + w, 10, 36), (x, 10, 36)], m, .7); prism([(x, 32), (x + w, 32), (x + w, 29.8)] + [(x + w / 2 + cos(k / 8 * pi) * w / 2, 29.8 - sin(k / 8 * pi) * 1.7) for k in range(1, 8)] + [(x, 29.8)], -3.1, -2.5, m, 0)
    for x in (-15, 15): ball((x, -3, 25.4), (1.7, 1.2, 1.6), glow('#ffd070', 2.), 2); disc(x, -3, 26.6, 27.8, 1.6, .8, D, .8, 10); box(x - .4, x + .4, -3.2, -2.6, 27.6, 29.4, D, 0)
    # The pot that steams, always on the left; the goods to its right; a big sign of what is sold on the roof.
    P = (S, plain('#d8784a', .3, .4), plain('#5a6078', .4, .3), plain('#d8784a', .3, .4))[v]; disc(-9.4, 2.4, 16, 22, 4.6, .7, P, seg=26, bevel=.3); wire(oval((-9.4, 2.4, 22), 4.6, 3.2, 28), .7, S); [box(-9.4 + q * 5.4 - .9, -9.4 + q * 5.4 + .9, 1.4, 3, 19, 20.4, D, .2) for q in (-1, 1)]
    top = V((0, 1, 34))
    if v == 0:
        disc(-9.4, 2.4, 21.8, 22.2, 3.9, .7, flat('#f0a040', .3)); [wire([(-12 + k * 1.5, .8, 22.4), (-11 + k * 1.5, 2, 23), (-11.6 + k * 1.5, 3.4, 22.4)], .5, flat('#fff0b0')) for k in range(3)]
        for x in (1, 9.4): disc(x, 0, 16, 19, 1.8, .75, flat('#ff4a42', .3), 3.3, 20); ball((x, 0, 19), (2.7, 1.8, 1), flat('#fff0b0', .6), 2); box(x + .4, x + 1.6, -1, 0, 19.4, 20.2, flat('#4ac04a'), 0)
        x, y, z = top; disc(x, y, z, z + 5.4, 3.4, .6, flat('#2f74e8', .3), 7.4, 28); box(x - 4.8, x + 4.8, y - 4.4, y - 3.2, z + 2.4, z + 3.6, Cr, 0); [ball((x + a, y - .6, z + 6), (2.2, 2, 1.5), flat('#fff0b0', .6), 3) for a in (-4, -1.2, 1.6, 4.2)]; [cyl((x + 1.6 + q * 1.8, y - 1, z + 5.6), (x + 7.4 + q * 1.6, y + .6, z + 12.4), .6, .75, flat('#c8783a'), 8) for q in (0, 1)]; box(x - 3.4, x - 1, y - 2.2, y - 1.2, z + 6.8, z + 8.2, flat('#4ac04a'), 0)
    elif v == 1:
        disc(-9.4, 2.4, 21.8, 22.2, 3.9, .7, flat('#5a2c1c', .3))
        for x, c in ((0, '#ff8ab8'), (5.4, '#fff6e4'), (10.8, '#8ad8f0')): m = flat(c, .3); disc(x, 0, 16, 20, 1.9, .8, m, seg=16); wire(oval((x + 2, -.2, 18), 1.2, 1.2, 12, -pi / 2, pi / 2, plane='xz'), .5, m); disc(x, 0, 19.9, 20.2, 1.4, .8, flat('#6a3420'), seg=14); orb(x, 0, 20.6, .9, Cr, 2)
        x, y, z = top; m = flat('#ff7ab0', .3); disc(x - .6, y, z, z + 8.4, 5, .6, m, 5.6, 28); wire(oval((x + 5.4, y - 1, z + 4.4), 3.2, 2.8, 20, -pi / 2, pi / 2, plane='xz'), 1., m); disc(x - .6, y, z + 8.2, z + 8.8, 4.8, .6, flat('#6a3420', .4), seg=28); [ball((x - .6 + a, y + b, z + 9.2), (1.7, 1.3, 1.2), Cr, 2) for a, b in ((-2, .6), (.6, -.8), (2.4, 1))]
        with relief(x - .6, y - 3.6, y + z + .8): [ball((s * 1.2, .8, 0), (1.5, 1.4, .5), Cr, 2) for s in (-1, 1)]; slab([(-2.6, .6), (2.6, .6), (0, -2.4)], -.4, .4, Cr, .1)
    elif v == 2:
        box(-13.6, -5.2, -.6, 5.4, 21.8, 22.6, plain('#3a4058', .5), .3); gold = '#f0a83a'
        for x, y, z in ((-9.4, 2.4, 23.2), (2, 0, 18.4), (9.6, .4, 18.4), (5.8, 3.6, 19.4)): fishy(x, y, z, 3.5, gold, '#ffd880')
        box(-2.6, 13.8, -1.6, 5, 16, 16.8, plain('#fff4e4', .7), .2)
        with relief(top.x - .6, top.y - 1, top.z + 5.6):
            g = flat('#f2a22e', .5); ball((1.4, 0, 0), (6.8, 4.4, 1.5), g, 4); slab([(-3.6, 0), (-9, 4.6), (-7.6, 0), (-9, -4.6)], -.6, .8, g, .3); slab([(0, 3.8), (4, 3.8), (.6, 6.2)], -.4, .6, g, .2); ball((5, 1.2, 1.4), (1.1, 1.1, .5), flat('#5a2a14'), 2)
            for a, b in ((-2, 1.4), (-2, -1.4), (.6, 0), (.6, 2.6), (.6, -2.6)): wire([(a + cos(t) * 1.3, b + sin(t) * 1.3, 1.5) for t in (k / 8 * pi - pi / 2 for k in range(9))], .4, flat('#b86a18'))
    else:
        rnd = random.Random(8); [orb(-9.4 + cos(t) * 3 * q, 2.4 + sin(t) * 2 * q, 22.4 + (1 - q) * 1.4, 1.35, flat(('#c8783a', '#e8a050', '#a85a2a')[i % 3], .5), 2) for i, (t, q) in enumerate((rnd.random() * tau, rnd.random() ** .5) for _ in range(16))]
        for x, c in ((0, '#ff4a42'), (5.6, '#fff6e4'), (11.2, '#ff4a42')): cyl((x, -.4, 16), (x, -.4, 20.4), .7, 2.3, flat(c, .7), 14); [orb(x + a, -.6, 21, 1.15, flat('#d88a44', .5), 2) for a in (-1.1, 1.1, 0)]
        with relief(top.x, top.y - 1, top.z + 5.8):     # an acorn
            ball((0, -1.4, 0), (4.6, 5, 1.8), flat('#e8923a', .35), 4); ball((-1.6, -.6, 1.5), (1, 1.8, .4), flat('#ffc880', .3), 2); ball((0, 3, .3), (5.8, 2.9, 2), flat('#8a5230', .8), 4); [ball((a, b, 2), (1., .7, .5), flat('#b87a48', .8), 2) for a, b in ((-3, 2.6), (0, 2.2), (3, 2.6), (-1.6, 4), (1.6, 4))]; cyl((0, 5, .3), (1.4, 7.6, .3), .9, .9, flat('#8a5230', .8), 10)


@px
def barrow(v):
    c, c2 = (('#3fa66a', '#2c7a54'), ('#e8574a', '#a83440'))[v]; C = plain(c, .4); C2 = plain(c2, .45); H = wood('#e0a458', 'x', seed=26); K = plain('#2c2638', .7); S = plain('#c8d0e4', .3, .5)
    for y in (-3.4, 3.4): cyl((-11, y * .5, 4), (17, y, 9.6), .85, .85, H, 10); cyl((15, y, 9.3), (18, y, 9.8), 1.1, 1.1, K, 10); box(8.2, 9.8, y - .7, y + .7, 0, 8, S, .1)
    prism([(-11.6 + cos(t) * 4.4, 4.4 + sin(t) * 4.4) for t in (i / 28 * tau for i in range(28))], -1.3, 1.3, K, .4); prism([(-11.6 + cos(t) * 2.4, 4.4 + sin(t) * 2.4) for t in (i / 24 * tau for i in range(24))], -1.6, 1.6, S, .1)
    frustum((-5, 7, -3.4, 3.4), 5.6, (-9.6, 11, -5.4, 5.6), 11.6, C, .4); wire([(-9.6, -5.4, 11.6), (11, -5.4, 11.6), (11, 5.6, 11.6), (-9.6, 5.6, 11.6), (-9.6, -5.4, 11.6)], .8, C2); box(-8.6, 10, -4.6, 4.8, 11, 11.8, plain('#5a3a2c', .95), 0)
    if v == 0:
        for x, y, z, r in ((-4.6, 1.6, 13.4, 4.2), (5, 2, 13.4, 4.2), (.6, -1.6, 13.6, 4.4)):
            [ball((x + a * r * .5, y - abs(a) * -.4, z), (r * .55, r * .62, r * .66), flat(('#ff8a1e', '#f06a14')[a != 0], .45), 3) for a in (-1, 1, 0)]; cyl((x, y, z + r * .55), (x + .8, y, z + r * 1.), .8, .6, flat('#4a9a3a'), 8)
    else:
        G = [plain(q, .8) for q in ('#4fae4a', '#6acc5a', '#3a8a42')]; rnd = random.Random(4); [ball((rnd.uniform(-8, 9), rnd.uniform(-3.6, 4), 12.4 + rnd.random() * 2.4), (2, 1.5, 1.5), G[i % 3], 2) for i in range(22)]
        for i, (x, y, z) in enumerate(((-7, -2, 14.6), (-2.6, -3, 14.8), (2, -2.6, 15.4), (6.8, -2.6, 14.6), (-4.6, 1.6, 16), (0, 2, 16.8), (4.6, 1.6, 16.6), (8.8, 1.6, 15))): bloom(x, y, z, ('#ff6aa8', '#ffd23a', '#ffffff', '#a88aff')[i % 4], 1.75, '#ffcf3a' if i % 4 != 1 else '#d8641e')


@px
def brazier(v):
    K = plain('#4a4660', .45, .4); H = glow('#ff7a1e', 1.7); Y = glow('#ffd25a', 2.4); D = plain('#241824', .9); rnd = random.Random(2)
    for x, y in ((-5, -2), (5, -2), (0, 3.4)): cyl((x * 1.25, y * 1.2, 0), (x * .8, y * .8, 10), .95, .95, K, 8)
    disc(0, 0, 8, 9.6, 5, .68, K); disc(0, 0, 9.4, 15.6, 4.4, .68, glow('#e84a14', 1.3), 5.6, 24)
    for i in range(10): t = i / 10 * tau + .1; cyl((cos(t) * 4.9, sin(t) * 3.4, 9), (cos(t) * 6.2, sin(t) * 4.2, 16), .62, .62, K, 6)
    wire(oval((0, 0, 16), 6.3, 4.3, 32), .95, K); disc(0, 0, 15, 15.6, 5.4, .68, D)
    for i in range(22): t = rnd.random() * tau; q = rnd.random() ** .5; ball((cos(t) * 4.6 * q, sin(t) * 3 * q, 16.2 + (1 - q) * 1.6), (1.5, 1.2, 1), (H, Y, H, D)[i % 4], 1)
    for x, h, r in ((-2.4, 4, 1.3), (2.2, 5, 1.4), (0, 7, 1.7)): cyl((x, 0, 16.6), (x + .4, 0, 17 + h), r, .3, H, 10); cyl((x, -.6, 16.6), (x + .2, -.6, 16.6 + h * .6), r * .6, .2, Y, 8)


@px
def mailbox(v):
    B = plain('#3f7ee8', .35); D = plain('#2c56ac', .4); W = flat('#fff8ea', .5); R = plain('#ff4a42', .4); K = plain('#171226', .9); P = wood('#a8703c', 'z', seed=27)
    box(-1.6, 1.6, 1.6, 4.4, 0, 9, P, .2); ball((0, .6, .5), (3.4, 1.8, 1.1), plain('#5f9a4e', .95), 2); prism([(-5.4, 8)] + [(-cos(t) * 5.4, 14 + sin(t) * 4.6) for t in (i / 14 * pi for i in range(15))] + [(5.4, 8)], -1, 7, B, .3); prism([(-6, 7.4), (6, 7.4), (6, 8.8), (-6, 8.8)], -1.6, 7.4, D, .2)
    box(-3.4, 3.4, -1.6, -.6, 15.4, 17, K, 0); pix(-4, -1.8, 13, ('LWWWWWWL', 'WLWWWWLW', 'WWLWWLWW', 'WWWLLWWW', 'WWWWWWWW'), {'W': W, 'L': flat('#7f8cc4')}); box(5.4, 6.6, 1.6, 3, 11, 19, R, .1); box(5.4, 6.8, -.6, 3, 16.4, 19, R, .1)


@px
def clock(v):
    I = plain('#2f6a6a', .35, .3); D = plain('#1f4a52', .4, .3); Au = plain('#ffcf5a', .25, .6); F = glow('#ffedb8', 1.25); K = glow('#120c1c', 0.); z = 38; R = 7.4
    disc(0, 0, 0, 2.4, 5.4, .7, D, 4.8); disc(0, 0, 2.4, 5, 3.4, .75, I, 2.2); disc(0, 0, 5, 30, 1.45, .85, I, seg=14); [disc(0, 0, a, a + 1.2, 2.3, .85, Au, seg=16) for a in (5, 16, 28.4)]
    [wire([(0, 0, 25), (s * 3.4, 0, 27), (s * 4.4, 0, 30.4)], .7, D) for s in (-1, 1)]; prism([(cos(t) * R, z + sin(t) * R) for t in (i / 40 * tau for i in range(40))], -1.8, 1.8, I, .5); prism([(cos(t) * 5.8, z + sin(t) * 5.8) for t in (i / 40 * tau for i in range(40))], -2.3, -1, F, 0)
    for i in range(4): t = i * pi / 2; x, q = cos(t) * 4.7, z + sin(t) * 4.7; box(x - .5, x + .5, -2.7, -2, q - .5, q + .5, K, 0)
    box(-.5, .5, -2.9, -2.2, z - .5, z + 4, K, 0); prism([(-.2, z - .7), (3.2, z - 2.6), (3.2, z - 1.4), (.3, z + .5)], -2.9, -2.2, K, 0); disc(0, 0, z + R - .4, z + R + 1.4, 3, .8, D, 2, 16); orb(0, 0, z + R + 3.2, 1.9, Au); frustum((-.7, .7, -.5, .5), z + R + 4, (-.1, .1, -.1, .1), z + R + 7, Au, 0)


def bike(x, y, c, extra=None, lean=0.):
    F = plain(c, .3); K = plain('#2a2436', .7); S = plain('#d4daea', .25, .5); T = plain('#7a4426', .6); a, b, r = -10.4, 10.4, 6.4
    with at(TR((x, y, 0)), RX(lean)):
        for q in (a, b): wire(oval((q, 0, r + .9), r, r, 36, plane='xz'), 1., K); orb(q, 0, r + .9, 1.3, S, 2); box(q - .35, q + .35, -.2, .2, 1.8, 12.6, plain('#8a90a8', .4, .3), 0)
        p = {'r': (a, 0, 7.3), 's': (-3.6, 0, 15), 'b': (-1.4, 0, 6), 'h': (7.4, 0, 16)}
        for i, j in ('rs', 'rb', 'bs', 'sh', 'bh'): cyl(p[i], p[j], .95, .95, F, 10)
        cyl(p['h'], (b, 0, 7.3), .95, .95, F, 10); cyl((7.4, 0, 15.6), (6.8, 0, 19), .8, .8, S, 8); wire([(4.4, -1.8, 19.4), (6.8, 0, 19.6), (5.4, 2.6, 19.6)], .85, K); cyl(p['s'], (-4.2, 0, 17), .7, .7, S, 8); ball((-4.6, 0, 17.6), (3, 1.7, 1), T, 3); prism([(-1.4 + cos(t) * 1.9, 6 + sin(t) * 1.9) for t in (i / 16 * tau for i in range(16))], -1, -.4, S, 0)
        for q in (a, b): wire([(q + cos(t) * (r + 1.5), 0, r + .9 + sin(t) * (r + 1.5)) for t in (pi * (.28 + .5 * i / 10) for i in range(11))], .7, F)
        if extra: extra()


@px
def bikes(v):
    def front():
        A = plain('#f0bc74', .8); box(9.4, 15, -2.6, 2.6, 15.4, 20, A, .5); box(9.2, 15.2, -2.9, 2.9, 19.2, 20.4, plain('#c98a4c', .8), .2); [bloom(11 + i * 1.7, (i % 2) * 1.4 - .8, 21.4 + (i % 2) * .8, ('#ff6aa8', '#ffd23a', '#ffffff')[i % 3], 1.5) for i in range(3)]
    if v == 0: bike(-1, 0, '#ff4a42', front)
    else: bike(3.4, 6, '#ffc21e'); bike(-3.4, 0, '#22b8a0')


@px
def ladder(v):
    L = wood('#e8b068', 'z', seed=28); R = wood('#f4cc8c', 'x', seed=28); a, b = V((0, -3, 0)), V((0, 5, 39))
    for i in range(7): p = a.lerp(b, (i + .75) / 7.3); w = 6.4 - i * .28; box(-w, w, p.y - .9, p.y + .5, p.z - .9, p.z + .9, R, .2)
    for s in (-1, 1): prismx([(-4, 0), (-2, 0), (6, 39), (4, 39)], s * 6 - 1.1, s * 6 + 1.1, L, .2) if False else quadrail(s, L)
    for s in (-1, 1): ball((s * 7, -3, .5), (1.7, 1.3, .8), plain('#4a4660', .7), 2)


def quadrail(s, m):
    x0, x1 = s * 7, s * 5
    bm = bmesh.new(); lo = [bm.verts.new((x0 + a, y, 0)) for a, y in ((-1.1, -4), (1.1, -4), (1.1, -2), (-1.1, -2))]; hi = [bm.verts.new((x1 + a, y, 39)) for a, y in ((-1.1, 4), (1.1, 4), (1.1, 6), (-1.1, 6))]
    bm.faces.new(lo); bm.faces.new(hi); [bm.faces.new((lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i])) for i in range(4)]; obj('rail', bm, m, .2)


def puddleduck(v):
    W = flat('#bfeeff', .3); W2 = flat('#5ab4e8', .3)
    with at(RB, TR((-5, 0, 3))): ball((5.5, 1.5, -1), (5.5, 1.5, 1), W2, 3); wire([(5.5 + cos(t) * 5, 1.5 + sin(t) * 1.1, .4) for t in (i / 24 * tau for i in range(25))], .5, W); ball((5, 1, 1.4), (4, .62, .6), W, 2)
    with at(RB, TR((-4.6, 1.2, 3)), DG((.92, .92, .92, 1))): rubberduck()


def hull(L, B, H, out, band, inn, sheer=2.6, tr=False):
    """An open boat: pointed at the right, pointed or cut off at the left."""
    n = 28; hw = lambda t: B * max(.0, 1 - abs(t) ** 2.6) ** .62 if (t > 0 or not tr) else B * (1 - .3 * abs(t) ** 2); zz = lambda t: H + sheer * t * t
    T = [-1 + 2 * i / n for i in range(n + 1)]; X = lambda t, k=1.: t * L * k
    def shell(rows, m, name):
        bm = bmesh.new(); g = [[bm.verts.new(p) for p in r] for r in rows]
        [bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1])) for i in range(len(g) - 1) for j in range(len(g[0]) - 1)]; o = obj(name, bm, m, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .6
    for y in (-1, 1): shell([[(X(t, .9), y * hw(t) * .8, 0), (X(t, .97), y * hw(t) * .96, zz(t) * .45)] for t in T], out, 'lo'); shell([[(X(t, .97), y * hw(t) * .96, zz(t) * .45), (X(t), y * hw(t), zz(t))] for t in T], band, 'hi')
    shell([[(X(t, .93), q * hw(t) * .86, 1.8 + 1.4 * abs(q) ** 3) for q in (-1, -.8, -.4, 0, .4, .8, 1)] for t in T], inn, 'floor')
    if tr: quadb([(-L, -hw(-1), zz(-1)), (-L, hw(-1), zz(-1)), (-L * .86, hw(-1) * .6, 0), (-L * .86, -hw(-1) * .6, 0)], band, .8)
    return hw, zz


def gunwale(L, hw, zz, m, r=.95, tr=False):
    n = 40
    for y in (-1, 1): wire([(t * L, y * hw(t), zz(t)) for t in (-1 + 2 * i / n for i in range(n + 1))], r, m)
    if tr: cyl((-L, -hw(-1), zz(-1)), (-L, hw(-1), zz(-1)), r, r, m, 8)


@px
def boatmoored(v):
    W = wood('#d89a58', 'x', seed=30); W2 = wood('#e8b474', 'y', seed=30); Cr = plain('#fff2dc', .5); K = plain('#3a2c3c', .8); Rp = plain('#f0dca8', .9)
    out, band, rim = (('#fff0dc', '#e8463c', '#ffd9a0'), ('#2c7f9a', '#3fc0b8', '#fff0dc'), ('#4a3f8a', '#6a5ac8', '#ffcf6a'))[v]; L, B, H = 25, 7, 7.4
    hw, zz = hull(L, B, H, plain(out, .5), plain(band, .45), W, tr=v != 1); wire([(24.6, 0, 8), (27, -1, 5.6), (28.6, -2, 1.6)], .7, Rp)
    if v == 0:
        gunwale(L, hw, zz, plain(rim, .5), tr=True)
        for x in (-14, -3, 8): box(x - 2, x + 2, -hw(x / L) + .6, hw(x / L) - .6, 5.2, 6.6, plain('#ffd898', .7), .3)
        for y in (-2.6, 2.4): cyl((-19, y * .7, 8), (10, y * 1.1, 8.4), .8, .8, plain('#fff2d4', .6), 10); ball((14, y * 1.15, 8.6), (4.4, 1.7, .7), plain('#3f8cff', .5), 3)
        wire([(17.4 + cos(t) * (1.4 + t * .1), sin(t) * (1 + t * .06), 5 + t * .06) for t in (i * .5 for i in range(28))], .6, Rp); disc(-18, 1, 3, 7, 1.7, .8, plain('#4aa8f0', .4), 2.1, 14)
    elif v == 1:
        gunwale(L, hw, zz, plain(rim, .5)); rnd = random.Random(12); G = [plain(q, .8) for q in ('#3f9a48', '#5cc05a', '#2f7a44')]
        for i in range(60): t = rnd.uniform(-.84, .84); y = rnd.uniform(-.8, .8) * hw(t); ball((t * L, y, 6.4 + rnd.random() * 1.2 + (1 - t * t) * 1.2), (2.2, 1.6, 1.3), G[i % 3], 2)
        cols = ('#ff5a9a', '#ffd23a', '#ffffff', '#a07aff', '#ff8a3a')
        for r, q in enumerate((.62, .1, -.42)):
            for i in range(11 - r % 2): t = (i - 5 + .5 * (r % 2)) / 6.2; k = (i // 2 + r) % 5; bloom(t * L, q * hw(t) + rnd.uniform(-.5, .5), 9.2 + (1 - t * t) * 2 + rnd.uniform(-.3, .5), cols[k], 1.75, '#ffcf3a' if k != 1 else '#e0661e')
    else:
        gunwale(L, hw, zz, plain(rim, .5), tr=True); C = [plain(q, .8) for q in ('#ff8a5a', '#fff0d0')]
        for i in range(5):       # a round tent over the sleeper
            x = -17 + i * 4.2; b = hw((x + 2) / L); bm = bmesh.new(); g = [[bm.verts.new((q, -cos(t) * (b + .2), zz(q / L) + sin(t) * 9.6)) for t in (k / 14 * pi for k in range(15))] for q in (x, x + 4.25)]; [bm.faces.new((g[0][j], g[1][j], g[1][j + 1], g[0][j + 1])) for j in range(14)]; o = obj('tilt', bm, C[i % 2], smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .6
        b = hw(4 / L); prismx([(-cos(t) * (b - .6), 6.2 + sin(t) * 8.6) for t in (k / 14 * pi for k in range(15))], 3.2, 3.6, plain('#2a1a34', .95), 0)
        ball((8, 0, 6), (7, 4.6, 2.2), plain('#4ab8d8', .9), 4); [box(x, x + 1.6, -4.2, 4.2, 6.4, 8.3, flat('#fff0d0', .9), .5) for x in (6, 10)]; ball((3.4, .6, 7.4), (2.6, 3.2, 1.6), Cr, 3)
        cyl((19, 0, 6), (19, 0, 21), .8, .8, W, 8); wire([(19, 0, 20.6), (16.6, -.6, 21.4), (15.6, -.8, 20)], .6, K); disc(15.6, -.8, 14, 15, 1.9, .8, K); ball((15.6, -.8, 16.8), (1.9, 1.4, 2), glow('#ffd070', 2.2), 3); disc(15.6, -.8, 18.4, 19.8, 2.1, .8, K, .8, 14)


@px
def mooring(v):
    I = plain('#565c80', .4, .4); R = plain('#f2dca4', .9); R2 = plain('#c09a5e', .9); disc(0, 0, 0, 1.4, 4.2, .7, I); disc(0, 0, 1, 8, 2.3, .75, I, seg=16); disc(0, 0, 7.6, 9.8, 4.4, .6, plain('#7a82ac', .35, .3), 4, 20, .4); [wire(oval((0, 0, z), 2.9, 2.2, 24), .8, m) for z, m in ((2.6, R), (4, R2), (5.4, R))]; wire([(2.6, -1, 2.6), (4.4, -2, .9), (5.4, -1, .6)], .7, R)


# --- Springs and farm ------------------------------------------------------------------------------------------------------
@px
def stonelantern(v):
    S = stone('#b4b2cc', seed=33); S2 = stone('#8a89a6', seed=34); M = plain('#6aa85a', .95); K = plain('#191226', .95); L = glow('#ffc45a', 2.2)
    disc(0, 0, 0, 2.4, 6, .55, S2, 5.4, 6); disc(0, 0, 2.2, 9, 2.4, .8, S, 2.1, 14); disc(0, 0, 9, 11, 3.2, .55, S2, 5.6, 6); disc(0, 0, 10.8, 12, 6, .55, S, seg=6)
    if v == 0: box(-3.2, 3.2, -1.6, 1.6, 12, 19.6, K, 0)
    else: box(-3.2, 3.2, -1.6, 1.6, 12, 19.6, L, 0); ball((0, -1.8, 14.6), (1.4, .5, 2.2), glow('#fff6cc', 3.2), 2)
    for x in (-4, 4): box(x - .9, x + .9, -2.2, 2.2, 12, 20, S, .1)
    box(-4.6, 4.6, -2.3, -1.4, 12, 13, S, 0); prism([(-9.4, 19.6), (9.4, 19.6), (10.4, 23), (7.6, 21.6), (3, 23.6), (1.6, 25), (-1.6, 25), (-3, 23.6), (-7.6, 21.6), (-10.4, 23)], -2.4, 2.6, S, .4); disc(0, 0, 24.6, 25.8, 2.2, .7, S2, seg=16); ball((0, 0, 27.6), (1.8, 1.1, 1.8), S, 3)
    for x, y, z, a, b in ((-5.6, -2.6, 20.8, 2.2, .7), (-3.6, -2.8, 1.4, 2.4, 1.2), (4.4, -2.4, .8, 2, .9)): ball((x, y, z), (a, .6, b), M, 2)


@px
def windchime(v):
    P = plain('#f0503f', .5); P2 = plain('#c03238', .55); K = plain('#6a4a5e', .7); S = stone('#83829e', seed=35); Cd = plain('#f0e6d0', .8)
    for s in (-1, 1): cyl((s * 11.6, 0, 0), (s * 10.6, 0, 38), 1.5, 1.3, P, 12); disc(s * 11.6, 0, 0, 2.2, 2.4, .8, S, seg=12)
    prism([(-14.6, 40), (-13.4, 37.4), (13.4, 37.4), (14.6, 40), (14, 41), (0, 39.8), (-14, 41)], -1, 1, K, .3); box(-11, 11, -.7, .7, 32, 34, P2, .2)
    for x, z, c, c2, sc in ((-6.4, 25.4, '#6ad4ff', '#ff7ab0', '#e4faff'), (0, 21.6, '#ff9ac8', '#ffe27a', '#ffe8f2'), (6.4, 25.4, '#ffe06a', '#5ae0b4', '#fff8d0')):
        box(x - .5, x + .5, -.4, .4, z + 3, 32.4, Cd, 0); ball((x, 0, z + 1), (2.9, 1.6, 2.5), flat(c, .15), 3); box(x - 2.6, x + 2.6, -1.6, -.8, z - 1, z + .4, flat(sc, .3), .1); box(x - .5, x + .5, -.4, .4, z - 4, z, Cd, 0); cloth(x - 1.6, x + 1.6, z - 12, z - 3.4, 0, flat(c2, .8), .5, .5, x)


@px
def bucket(v):
    W = [plain(q, .7) for q in ('#e8b470', '#d09a58')]; H = plain('#c8783a', .3, .5); Wt = flat('#7ad8f4', .15); Cr = flat('#fff8ec', .9)
    r, h, x0 = ((5.6, 6, -.6), (5.8, 5, 0))[v]
    for i in range(14): t0, t1 = i / 14 * tau, (i + 1) / 14 * tau; bm = bmesh.new(); k = .66; lo = [bm.verts.new((x0 + cos(t) * r * .88, sin(t) * r * .88 * k, 0)) for t in (t0, t1)]; hi = [bm.verts.new((x0 + cos(t) * r, sin(t) * r * k, h)) for t in (t0, t1)]; bm.faces.new((lo[0], lo[1], hi[1], hi[0])); o = obj('st', bm, W[i % 2]); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 1; s.offset = 0
    wire(oval((x0, 0, h * .3), r * .95, r * .64, 28), .6, H); wire(oval((x0, 0, h), r, r * .66, 28), .7, W[0])
    if v == 0: disc(x0, 0, h - 1, h - .4, r * .92, .66, Wt); box(x0 - 3.4, x0 - .4, 1, 2, h - .4, h - .2, flat('#e8fbff'), 0); disc(x0 + 1.4, -.6, h - .6, h + .6, 1.9, .7, W[1], seg=16); disc(x0 + 1.4, -.6, h + .5, h + .8, 1.2, .7, Wt, seg=14); cyl((x0 + 2.8, -.4, h + .4), (x0 + 8, 1.4, h + 2.6), .7, .7, W[0], 8)
    else:
        disc(x0, 0, h - 1.6, h - 1, r * .9, .66, plain('#8a5a38', .9))
        for x, y, c, c2 in ((-2.8, .8, '#ff8ab8', '#ffc4dc'), (2.8, .8, '#6ac0f4', '#b8e6ff'), (0, -1.2, '#fff8ec', '#d8d2e4')): cyl((x, y - 2.6, h + .8), (x, y + 2, h + .8), 1.9, 1.9, flat(c, .95), 18); cyl((x, y - 2.8, h + .8), (x, y - 2.5, h + .8), 1., 1., flat(c2, .95), 12)


@px
def bathstool(v):
    W = plain('#f0c07e', .7); D = plain('#c88a4a', .75); box(-5, 5, -2.6, 3, 5, 7, W, .5); [box(s * 3.6 - 1.1, s * 3.6 + 1.1, -2.2, 2.6, 0, 5.2, D, .2) for s in (-1, 1)]; box(-3, 3, -1.4, -.4, 1.6, 3.4, D, .2); box(-1.4, 1.4, -.4, .6, 6.9, 7.15, plain('#6a3e24', .9), 0)


@px
def well(v):
    S = [stone(c, seed=36 + i) for i, c in enumerate(('#b0aec8', '#8a88a8', '#c8c4d8'))]; W = wood('#a86c3a', 'z', seed=37); X = wood('#c98a4c', 'x', seed=37); R = plain('#e85a48', .6); R2 = plain('#b83a3e', .6); K = glow('#0a1428', 0); M = plain('#6aa85a', .95); Rp = plain('#f0dca8', .9)
    k = .62; r = 11
    for row in range(3):
        for i in range(12): t = (i + .5 * (row % 2)) / 12 * tau; o = box(-2.6, 2.6, -1.4, 1.4, .15, 3, S[(i * 2 + row) % 3], .5); o.data.transform(TR((cos(t) * r, sin(t) * r * k, row * 3.2)) @ RZ(math.atan2(sin(t) * k, cos(t)) + pi / 2))
    disc(0, 0, 0, 8.4, 9.6, k, plain('#2a2436', .9)); disc(0, 0, 8.4, 8.8, 9.6, k, flat('#1c3a68', .1)); ball((-3, 1.6, 8.8), (2.6, .7, .3), flat('#8fd0ff', .2), 2)
    for s in (-1, 1): box(s * 11 - 1.4, s * 11 + 1.4, -1, 1.8, 6, 28, W, .3)
    cyl((-10, .4, 20), (12.6, .4, 20), 1.1, 1.1, X, 12); cyl((-3, .4, 20), (3, .4, 20), 1.8, 1.8, Rp, 14); wire([(13, .4, 20), (14, .4, 20), (14, -.6, 17)], .7, plain('#4a4660', .4)); box(-.6, .6, -.4, .6, 13, 20, Rp, 0)
    disc(0, 0, 9.6, 13.6, 2.3, .75, X, 3, 16); wire(oval((0, 0, 13.6), 3, 2.2, 22), .6, plain('#d8a04a', .3, .5)); wire(oval((0, 0, 13.4), 2.8, 2.6, 14, 0, pi, plane='xz'), .5, plain('#4a4660', .4))
    for i in range(3):
        a, b = i / 3, (i + 1) / 3 + .05
        for s in (-1, 1): quadb([(-15 + a, .4 + s * 7 * a * .9, 33 - 6 * a + .5 * i), (15 - a, .4 + s * 7 * a * .9, 33 - 6 * a + .5 * i), (15, .4 + s * 7 * b * .9, 33 - 6 * b + .5 * i), (-15, .4 + s * 7 * b * .9, 33 - 6 * b + .5 * i)], (R, R2)[i % 2], 1.1)
    cyl((-15.4, .4, 33.6), (15.4, .4, 33.6), 1., 1., R2, 10); [ball((x, y, z), (a, .9, b), M, 2) for x, y, z, a, b in ((-8, -6.6, 1, 3, 1.4), (5, -7.4, .8, 3.4, 1.1), (-10.6, -4, 8.6, 2, 1), (8, -5.6, 5, 1.6, 1))]


STRAW = ('#ffd45e', '#e8ac34', '#fff0a0', '#c88a28')


def straws(n, seed, place, l=2.6, r=.42):
    rnd = random.Random(seed)
    for i in range(n):
        p, d = place(rnd); d = (V(d) + V((rnd.uniform(-.7, .7), rnd.uniform(-.7, .7), rnd.uniform(-.7, .7)))).normalized() * l * rnd.uniform(.6, 1.2); cyl(V(p) - d * .5, V(p) + d * .5, r, r, flat(STRAW[i % 4], .9), 4, smooth=False)


@px
def hay(v):
    Y = plain('#f2bf48', .95); R = plain('#e8574a', .8)
    if v == 0:
        box(-12, 12, -4, 7, 0, 11, Y, .9); straws(230, 1, lambda q: (((q.uniform(-11.6, 11.6), -4.1, q.uniform(.6, 10.6)), (1, 0, 0)) if q.random() < .6 else ((q.uniform(-11.6, 11.6), q.uniform(-3.6, 6.6), 11.1), (1, .3, 0))))
        for x in (-6, 6): box(x - .9, x + .9, -4.9, 7.5, -.1, 11.9, R, .3)
        straws(18, 2, lambda q: ((q.uniform(-14, 14), q.uniform(-6.4, -4.6), .4), (1, 0, 0)), 3)
    elif v == 1:
        r = 7.8; prism([(cos(t) * r, 7.9 + sin(t) * r) for t in (i / 40 * tau for i in range(40))], -4, 8, Y, .8); D = flat('#b87a22', .9); L = flat('#ffe48a', .9); wire([(cos(t) * (6.9 - t * .3), -4.4, 7.9 + sin(t) * (6.9 - t * .3)) for t in (i * .25 for i in range(84))], .62, D)
        wire([(cos(t) * (6. - t * .3), -4.3, 7.9 + sin(t) * (6. - t * .3)) for t in (i * .25 for i in range(72))], .5, L); straws(120, 3, lambda q: ((lambda t, y: ((cos(t) * r, y, 7.9 + sin(t) * r), (sin(t), 0, -cos(t))))(q.uniform(.1, pi - .1), q.uniform(-3, 7.6)))); [wire([(cos(t) * (r + .3), y, 7.9 + sin(t) * (r + .3)) for t in (i / 20 * pi for i in range(21))], .7, R) for y in (0, 4.4)]
    else:
        ball((0, 0, 1), (13, 6.4, 9), Y, 4); ball((3, 1, 3), (8, 5, 9.4), Y, 4)
        def pl(q): t, e = q.uniform(pi, tau), q.uniform(.05, 1.5); return (cos(t) * cos(e) * 12.6 + 1.4 * sin(e), sin(t) * cos(e) * 6.4, 1 + sin(e) * 10), (cos(t), 0, -1.3)
        straws(300, 4, pl, 3); S = plain('#d4daea', .3, .5); cyl((-13, -5.6, .4), (-6.6, -1.6, 19), .9, .9, wood('#c07a40', 'z', seed=38), 10); [box(-6.5 + a * 3, -5.5 + a * 3, -1.7, -1.2, 19.6, 26, S, 0) for a in (-1, 0, 1)]; box(-9.5, -2.5, -1.8, -1.2, 19, 20.4, S, .1)


@px
def beehive(v):
    K = plain('#2a1a14', .95); W = wood('#a86c3a', 'x', seed=39); Y = '#ffd42a'
    if v == 0:
        A, B = plain('#f2bc4a', .85), plain('#cc8a28', .85); box(-8, 8, -4, 5, 2.4, 4, W, .3); [box(x - 1, x + 1, y - .8, y + .8, 0, 2.6, W, .1) for x in (-6.6, 6.6) for y in (-3, 4)]
        for i, r in enumerate((6.9, 7.1, 6.9, 6.3, 5.4, 4.1, 2.4)): z = 5 + i * 2.05; disc(0, .6, z - 1.1, z + 1, r - .4, .66, B); wire(oval((0, .6, z), r - .5, (r - .5) * .66, 32), 1.25, (A, B)[i % 2])
        orb(0, .6, 19, 1.4, A, 2); prism(archp(2., 4, 0, 4), -5, -3, K, 0)
    else:
        c = [plain(q, .6) for q in ('#ffd45e', '#fff6e4', '#7accf0')]; box(-7.6, 7.6, -3.6, 5, 2, 3.6, W, .3); [box(x - 1, x + 1, y - .8, y + .8, 0, 2.4, W, .1) for x in (-6, 6) for y in (-2.8, 4)]
        for i in range(3): z = 3.4 + i * 4.8; box(-6.4, 6.4, -2.6, 3, z, z + 4.6, c[i], .3); box(-1.8, 1.8, -3, -2.4, z + 2, z + 3.2, plain('#8a6a4a', .8) if i else K, 0)
        frustum((-7.6, 7.6, -3, 3.4), 17.6, (-7, 7, -2.6, 3), 19.2, plain('#e8574a', .5), .3); box(-2.6, 2.6, -3.2, -2.4, 3.6, 5, K, 0)
    B = {'W': flat('#e8f8ff'), 'Y': flat(Y), 'K': flat('#2a1a14')}; pix(-10, -5, 21, ('.WW.', 'KYKY'), B); pix(7, -5, 12, ('.WW.', 'YKYK'), B)       # bees


@px
def scarecrow(v):
    P = wood('#a87040', 'z', seed=40); Sk = plain(('#ff8f26', '#f0d8a4')[v], .7); C, C2 = (('#e8483e', '#3f6fc8'), ('#4a8ae8', '#e8a83a'))[v]; Sh = plain(C, .9); H = plain(('#8a5a34', '#7a52c8')[v], .85); K = flat('#241626', .8); Y = '#ffd45e'; Bd = flat(('#ffd25c', '#fff4e0')[v], .9)
    box(-1.4, 1.4, -1, 1.4, 0, 30, P, .2); box(-15, 15, -.6, 1, 21.4, 23.4, P, .2); straws(26, 6, lambda q: ((q.uniform(-4, 4), q.uniform(-1.6, 1), .8), (0, 0, 1)), 2.4)
    frustum((-6.2, 6.2, -2.4, 2.6), 9.4, (-5, 5, -2.2, 2.4), 25, Sh, .8)
    for s in (-1, 1): prism([(s * 4, 25), (s * 13, 24.6), (s * 13, 19.6), (s * 4.4, 18.6)], -1.9, 2, Sh, .7); straws(16, 7 + s, lambda q: ((s * 14.4, q.uniform(-1.4, 1), 22 + q.uniform(-1.6, 1.4)), (s, 0, -.5)), 4, .5); box(min(s * 11, s * 12.6), max(s * 11, s * 12.6), -2.2, 2.2, 19.4, 25, Bd, .2)
    straws(30, 9, lambda q: ((q.uniform(-5.8, 5.8), q.uniform(-2.4, 1), 9), (0, 0, 1)), 4, .5); box(-6.2, 6.2, -2.8, 2.8, 14, 15.8, Bd, .3)
    if v == 0:
        for z in (17.6, 21): box(-1, 1, -3, -2, z, z + 1.8, Bd, .2)
        ball((0, -.4, 30), (5.8, 4, 4.8), Sk, 4); [ball((x, -.8, 30), (1.7, 3.9, 4.6), plain('#ffab4a', .6), 3) for x in (-3.2, 0, 3.2)]
        with relief(0, -4.8, 28.4): [slab([(s * 1.3, .4), (s * 3.6, .4), (s * 2.5, 2.8)], 0, .8, K, 0) for s in (-1, 1)]; slab([(-3.4, -1), (3.4, -1), (1.8, -3), (.6, -2.2), (-.6, -3), (-1.8, -2.2)], 0, .8, K, 0)
        disc(0, .4, 33.6, 34.8, 8.6, .36, H, seg=28); disc(0, .4, 34.6, 40, 4.8, .45, H, 3.2, 24, .5); disc(0, .4, 34.8, 36.8, 4.9, .47, Bd, 4.6, 24); cyl((3, -2.2, 36.4), (6.8, -2, 41), .8, .5, flat('#5ad070'), 8)
    else:
        ball((0, -.4, 30.4), (5.6, 4, 4.8), Sk, 4); [prism([(s * 5.4, 32), (s * 5.2, 39), (s * .8, 34)], -1.4, 1, Sk, .5) for s in (-1, 1)]; [prism([(s * 4.6, 33.4), (s * 4.5, 36.8), (s * 2.4, 34.4)], -1.9, -1, plain('#ff9ab8', .8), 0) for s in (-1, 1)]
        with relief(0, -4.8, 30.4): [ball((s * 2.4, .9, .2), (1.15, 1.15, .4), K, 2) for s in (-1, 1)]; slab([(-.9, -.4), (.9, -.4), (0, -1.6)], 0, .8, flat('#ff6a8a'), 0); [cyl((s * 2.6, -.8, .3), (s * 5.4, -.2, 0), .4, .4, K, 6) for s in (-1, 1)]
        box(-5, 5, -3.4, 3, 24.4, 26.6, plain('#ff5a6a', .9), .8); box(2, 4.4, -4, -2.6, 18.6, 25, plain('#ff5a6a', .9), .5); [box(x, x + 1.6, -2.9, -2, z, z + 3, flat(c), 0) for x, z, c in ((-4.4, 17, '#ffd25c'), (.6, 10.6, '#8af0c0'))]
        c = plain('#3a3454', .4); ball((11, 0, 27.4), (2.6, 1.7, 2), c, 3); orb(13, -.4, 30, 1.8, c); cyl((14.2, -.6, 29.8), (16.4, -.8, 29.4), .8, .2, flat('#ffc83a'), 8); cyl((9.4, 0, 27.4), (6.8, 0, 26), 1.2, .5, c, 8); box(13, 14, -2, -1.4, 30, 31, flat('#ffffff'), 0)      # nobody is afraid of it


@px
def crate2(v):
    crate_box(-9, 9, -3.6, 4.6, 7.4, '#d89a50', '#a8682e'); rnd = random.Random(v + 14); G = [flat(c, .85) for c in ('#4cc04a', '#7ade5a', '#2f9440')]
    if v == 0:
        for i in range(6):
            x = -6.6 + i * 2.7; a = (i % 2) * .8; cyl((x, 2.4 - a, 8.4 + a), (x + .2, -3.4 - a, 7.2), 1.5, .5, flat(('#ff7e1e', '#ff9a3a')[i % 2], .7), 12); orb(x, 2.4 - a, 8.4 + a, 1.45, flat(('#ff7e1e', '#ff9a3a')[i % 2], .7), 2)
            [cyl((x, 2.6 - a, 9 + a), (x + q * 1.4, 4 - a, 12 + (q == 0) * 1.4), .5, .8, G[(i + q) % 3], 7) for q in (-1, 0, 1)]
    elif v == 1:
        for i, (x, y, z, r) in enumerate(((-5.4, 1.8, 8, 3.2), (.4, 2.2, 8.4, 3.2), (5.8, 1.6, 8, 3.1), (-2.8, -1.6, 8.6, 3.1), (3.2, -1.6, 8.6, 3.1))):
            a, b = (('#7ade5a', '#d4ff9a') if i != 3 else ('#a050c8', '#e0a0f4')); orb(x, y, z, r * .8, flat(b, .7), 3); [ball((x + cos(t) * r * .55, y + sin(t) * r * .3 - .3, z + sin(t) * r * .42), (r * .55, r * .4, r * .42), flat(a, .8), 2) for t in (.3, 1.57, 2.84, 3.8, 5.6)]
    else:
        for i, (x, y, z) in enumerate(((-6, 2, 8), (-2, 2.4, 8.2), (2, 2.4, 8.2), (6, 2, 8), (-6, -1.8, 8), (-2, -1.6, 8.2), (2, -1.6, 8.2), (6, -1.8, 8), (-4, .4, 10.4), (0, .6, 10.8), (4, .4, 10.4))): orb(x, y, z, 2.35, flat(('#ff3a30', '#e8242e')[i % 2], .22), 3); [box(x - 1 + q, x + q, y - .6, y + .2, z + 1.5, z + 2.3, G[0], 0) for q in ((0, 1) if i > 7 else (0,))]


@px
def churn(v):
    def one(x, y, r, h, m, d):
        disc(x, y, 0, h * .56, r, .75, m, r * .98, 22, .3); disc(x, y, h * .56, h * .74, r * .98, .75, m, r * .5, 22); disc(x, y, h * .74, h * .88, r * .5, .75, m, r * .5, 20); disc(x, y, h * .88, h, r * .8, .6, d, r * .7, 20, .3); [disc(x, y, h * q, h * q + .9, r * 1.05, .76, d, seg=24) for q in (.06, .46)]; [wire([(x + s * r * .62, y, h * .8), (x + s * r * 1.02, y, h * .74), (x + s * r, y, h * .54)], .6, d) for s in (-1, 1)]
    M, D = plain('#e6ecfa', .3, .2), plain('#5a72b4', .35, .1); one(-1.8, 1.6, 4.3, 16.4, M, D); one(3.6, -2, 3, 10, M, plain('#e8574a', .4))


@px
def trough(v):
    S = stone('#a5a3bb', seed=41); S2 = stone('#87859f', seed=42); W = flat('#46a8e0', .1); L = flat('#c8f0ff', .2); M = plain('#6aa85a', .95)
    for x in (-11, 11): box(x - 2.4, x + 2.4, -3.4, 4, 0, 2.4, S2, .3)
    frustum((-14.6, 14.6, -3.6, 4), 2, (-16, 16, -4.6, 5), 8, S, .5); box(-14, 14, -2.8, 3.4, 7.6, 8.15, W, 0); [box(x, x + l, y, y + 1, 8.1, 8.3, L, 0) for x, y, l in ((-11, -.8, 5), (-3, 1.4, 6), (6, -.6, 5))]
    for a in ((-16, 16, -4.8, -2.8), (-16, 16, 3.4, 5.2), (-16, -14, -4.6, 5), (14, 16, -4.6, 5)): box(*a, 7.6, 9, S2 if a[0] == -16 and a[1] == 16 and a[2] > 0 else S, .3)
    [ball(p, r, M, 2) for p, r in (((-13, -4.4, 2.4), (2.6, .8, 1.6)), ((8, -4.8, 5.6), (1.8, .7, 1.2)), ((13.6, -3.8, .8), (2.4, 1, 1)))]


PROPS = {
    # Fences: every piece is exactly as wide (0) or as deep (1) as its step; 2 stands on the corner
    'w_picket': (picket, range(3), 32, 42, 16, 32), 'w_ranch': (ranch, range(3), 32, 42, 16, 32), 'w_bfence': (bfence, range(3), 32, 44, 16, 34), 'w_rope': (ropef, range(3), 32, 42, 16, 32), 'w_gatelet': (gatelet, range(1), 32, 40, 16, 34),
    # The Shelter's garden
    'w_doghouse': (doghouse, range(3), 42, 38, 16, 33), 'w_bowl': (bowl, range(3), 14, 11, 6, 7), 'w_washing': (washing, range(2), 70, 44, 31, 36), 'w_basket': (basket, range(2), 30, 25, 13, 17), 'w_scratch': (scratch, range(1), 24, 34, 10, 28),
    'w_tunnel': (tunnel, range(1), 48, 39, 20, 26), 'w_hoop': (hoop, range(1), 22, 34, 9, 28), 'w_pool': (pool, range(1), 44, 29, 20, 17), 'w_toy': (toy, range(16), 14, 12, 6, 11),
    # Playground
    'w_slide': (slide, range(1), 60, 54, 26, 45), 'w_swing': (swing, range(1), 60, 48, 26, 38), 'w_seesaw': (seesaw, range(1), 50, 28, 23, 21), 'w_sandbox': (sandbox, range(1), 48, 32, 22, 19), 'w_springer': (springer, range(2), 27, 30, 13, 25), 'w_climb': (climb, range(1), 54, 46, 24, 32),
    # Things to use
    'w_stamp': (stamp, range(1), 30, 41, 11, 37), 'w_signpost': (signpost, range(3), 38, 44, 17, 39), 'w_notice': (notice, range(1), 46, 44, 20, 38), 'w_boardrack': (boardrack, range(1), 61, 46, 28, 38),
    # Town life
    'w_cafe': (cafe, range(4), 42, 48, 18, 40), 'w_goods': (goods, range(6), 34, 29, 15, 21), 'w_cart': (cart, range(4), 54, 56, 22, 50), 'w_barrow': (barrow, range(2), 44, 28, 18, 22), 'w_brazier': (brazier, range(1), 20, 32, 9, 27), 'w_mailbox': (mailbox, range(1), 20, 31, 7, 27),
    'w_clock': (clock, range(1), 24, 60, 9, 54), 'w_bikes': (bikes, range(2), 51, 35, 22, 30), 'w_ladder': (ladder, range(1), 26, 52, 10, 46), 'w_puddleduck': (puddleduck, range(1), 14, 12, 6, 11), 'w_boatmoored': (boatmoored, range(3), 64, 36, 28, 26), 'w_mooring': (mooring, range(1), 14, 18, 6, 14), 'w_railing': (railing, range(3), 32, 42, 16, 32),
    # The springs and the farm
    'w_stonelantern': (stonelantern, range(2), 24, 38, 11, 32), 'w_windchime': (windchime, range(1), 35, 48, 16, 43), 'w_bucket': (bucket, range(2), 18, 18, 8, 13), 'w_bathstool': (bathstool, range(1), 16, 15, 7, 11), 'w_well': (well, range(1), 42, 48, 18, 38),
    'w_hay': (hay, range(3), 36, 36, 16, 25), 'w_beehive': (beehive, range(2), 24, 30, 11, 24), 'w_scarecrow': (scarecrow, range(2), 42, 52, 18, 46), 'w_crate2': (crate2, range(3), 27, 25, 11, 19), 'w_churn': (churn, range(1), 19, 26, 8, 21), 'w_trough': (trough, range(1), 43, 23, 18, 15),
}

# What of the ground a thing blocks, centred on the origin: a radius, a [width, depth] box, or 0 to walk over it.
FOOT = {
    'w_picket': [32, 5], 'w_picket:1': [6, 16], 'w_picket:2': [8, 7], 'w_ranch': [32, 5], 'w_ranch:1': [7, 16], 'w_ranch:2': [8, 8], 'w_bfence': [32, 6], 'w_bfence:1': [7, 16], 'w_bfence:2': [8, 8],
    'w_rope': [32, 5], 'w_rope:1': [6, 16], 'w_rope:2': [8, 7], 'w_railing': [32, 4], 'w_railing:1': [5, 16], 'w_railing:2': [8, 7], 'w_gatelet': 0,
    'w_doghouse': [22, 11], 'w_doghouse:2': [14, 8], 'w_bowl': 0, 'w_washing': 0, 'w_basket': 0, 'w_scratch': [15, 8], 'w_tunnel': [34, 12], 'w_hoop': [12, 7], 'w_pool': [36, 18], 'w_toy': 0,
    'w_slide': [42, 12], 'w_swing': 0, 'w_seesaw': [38, 6], 'w_sandbox': 0, 'w_springer': [12, 7], 'w_climb': [40, 20],
    'w_stamp': [16, 8], 'w_signpost': [8, 6], 'w_notice': [34, 5], 'w_boardrack': [52, 10],
    'w_cafe': [30, 9], 'w_goods': [28, 10], 'w_cart': [38, 12], 'w_barrow': [28, 9], 'w_brazier': [13, 8], 'w_mailbox': [10, 7], 'w_clock': 5, 'w_bikes': [34, 6], 'w_bikes:1': [38, 11], 'w_ladder': [14, 5], 'w_puddleduck': 0, 'w_boatmoored': 0, 'w_mooring': 4,
    'w_stonelantern': [13, 8], 'w_windchime': 0, 'w_bucket': [11, 7], 'w_bathstool': [10, 6], 'w_well': [26, 16], 'w_hay': [25, 11], 'w_hay:1': [16, 12], 'w_beehive': [15, 9], 'w_scarecrow': 4, 'w_crate2': [19, 9], 'w_churn': [11, 7], 'w_trough': [32, 10],
}

# For pack.py. phase 0: these are modelled on the pixel grid, and the seams of the fences need it. reach: where a long shadow fades out.
SHRINK = {
    'w_picket': {'phase': (0, 0)}, 'w_ranch': {'phase': (0, 0)}, 'w_bfence': {'phase': (0, 0)}, 'w_rope': {'phase': (0, 0)}, 'w_gatelet': {'phase': (0, 0)}, 'w_tunnel': {'phase': (0, 0)}, 'w_slide': {'phase': (0, 0)}, 'w_climb': {'phase': (0, 0)}, 'w_railing': {'phase': (0, 0)},
    'w_picket:2': {'reach': 14}, 'w_ranch:2': {'reach': 14}, 'w_bfence:2': {'reach': 14}, 'w_rope:2': {'reach': 14}, 'w_railing:2': {'reach': 14},
    'w_doghouse': {'phase': (0, 0), 'reach': 25}, 'w_bowl': {'phase': (0, 0), 'reach': 7}, 'w_washing': {'phase': (0, 0), 'reach': 38}, 'w_basket': {'phase': (0, 0), 'reach': 16}, 'w_scratch': {'phase': (0, 0), 'reach': 13}, 'w_hoop': {'phase': (0, 0), 'reach': 11}, 'w_pool': {'phase': (0, 0), 'reach': 23},
    'w_toy': {'phase': (0, 0), 'reach': 7}, 'w_swing': {'phase': (0, 0), 'reach': 33}, 'w_seesaw': {'phase': (0, 0), 'reach': 26}, 'w_sandbox': {'phase': (0, 0), 'reach': 25}, 'w_springer': {'phase': (0, 0), 'reach': 13}, 'w_stamp': {'phase': (0, 0), 'reach': 18}, 'w_signpost': {'phase': (0, 0), 'reach': 13},
    'w_notice': {'phase': (0, 0), 'reach': 25}, 'w_boardrack': {'phase': (0, 0), 'reach': 32}, 'w_cafe': {'phase': (0, 0), 'reach': 23}, 'w_goods': {'phase': (0, 0), 'reach': 18}, 'w_cart': {'phase': (0, 0), 'reach': 31}, 'w_barrow': {'phase': (0, 0), 'reach': 25}, 'w_brazier': {'phase': (0, 0), 'reach': 10},
    'w_mailbox': {'phase': (0, 0), 'reach': 12}, 'w_clock': {'phase': (0, 0), 'reach': 10}, 'w_bikes': {'phase': (0, 0), 'reach': 28}, 'w_ladder': {'phase': (0, 0), 'reach': 13}, 'w_puddleduck': {'phase': (0, 0), 'reach': 7}, 'w_boatmoored': {'phase': (0, 0), 'reach': 34}, 'w_mooring': {'phase': (0, 0), 'reach': 7},
    'w_stonelantern': {'phase': (0, 0), 'reach': 12}, 'w_windchime': {'phase': (0, 0), 'reach': 18}, 'w_bucket': {'phase': (0, 0), 'reach': 9}, 'w_bathstool': {'phase': (0, 0), 'reach': 8}, 'w_well': {'phase': (0, 0), 'reach': 23}, 'w_hay': {'phase': (0, 0), 'reach': 19}, 'w_beehive': {'phase': (0, 0), 'reach': 12},
    'w_scarecrow': {'phase': (0, 0), 'reach': 16}, 'w_crate2': {'phase': (0, 0), 'reach': 15}, 'w_churn': {'phase': (0, 0), 'reach': 10}, 'w_trough': {'phase': (0, 0), 'reach': 24},
}
