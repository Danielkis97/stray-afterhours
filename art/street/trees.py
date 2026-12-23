"""The trees of the open world: woods, orchards, frost, beach, marsh and the giant hollow tree of Whisper Woods.

Crowns are built from clumps. Every leaf card takes the normal and the tone of its clump, so a crown reads as leaf clusters
with a lit side and a dark underside, not as noise. Trunks are one skin pulled along a curve, with ridges and a flared foot.
"""
import math, random
import bpy
from mathutils import Matrix, Vector
import kit
from kit import *

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector
SUN = V((-.62, -.4, .74)).normalized()


# --- the shadow on the ground --------------------------------------------------------------------------------------
# A crown forty units up throws its shadow far out of the picture, where it would be cut off in a straight line. So crowns
# throw none on the ground; a low stand-in that the camera never sees throws it instead, close to the foot.
_plain_render = kit._render


def _render(path, *a, **k):
    if path.endswith('.s'):
        for o in bpy.data.objects:
            if o.get('ground') is not None: o.hide_render = not o['ground']
    _plain_render(path, *a, **k)


kit._render = _render


def nocast(o): o['ground'] = 0; return o


def shadow(clumps, k=.24, squeeze=.94):
    """The stand-in: the wood that stands so far and the clumps of the crown, pressed down to a quarter of their height."""
    m = plain('#808080')
    bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or o.get('keep') or o.get('ground') is not None or max((o.matrix_world @ q.co).z for q in o.data.vertices) < 14: continue
        nocast(o)
        if o.name.startswith('limb'):
            c = bpy.data.objects.new('stand', o.data); bpy.context.scene.collection.objects.link(c); c.matrix_world = Matrix.Diagonal((1, 1, k, 1)) @ o.matrix_world; c['ground'] = 1; c.hide_render = True; c.visible_camera = False
    for c in clumps: o = ball((c[0] * squeeze, 3 + (c[1] - 3) * .9, c[2] * k), (c[3] * .95, c[4] * .9, 1.6), m, 2); o['ground'] = 1; o.hide_render = True; o.visible_camera = False


# --- materials ------------------------------------------------------------------------------------------------------
def leafmat(rough=.55, ao=5., depth=.72, spec=.25):
    """Colour comes with the leaves; the corners between the clumps go dark and violet."""
    key = ('leafmat', rough, ao, depth)
    if key in MATS: return MATS[key]
    g = N('leafmat'); a = g.n('ShaderNodeAttribute'); a.attribute_name = 'tone'; c = a.outputs['Color']
    b = g.mix(g.mul(g.step(g.ao(ao), .55, .08), depth), c, g.mix(1., c, (.16, .13, .3), 'MULTIPLY'))
    g.set('Base Color', b); g.set('Roughness', rough); g.set('Specular IOR Level', spec)
    MATS[key] = g.m; return g.m


def bark(dark, mid, light, moss=None, top=None, scale=1., low=9., seed=0, amount=.5, patch=0.):
    """Bark in long streaks. moss creeps up from the foot, top covers whatever looks at the sky (snow, moss)."""
    key = ('bark', dark, mid, light, moss, top, scale, low, seed, amount, patch)
    if key in MATS: return MATS[key]
    g = N('bark'); st = g.noise(.62 * scale + seed * .013, 5, .62, (1.25, 1.25, .16))
    b = g.mix(g.step(st, .36, .52), rgb(dark), rgb(mid)); b = g.mix(g.step(st, .56, .7), b, rgb(light))
    geo = g.n('ShaderNodeNewGeometry'); wp = g.n('ShaderNodeSeparateXYZ'); g.link(geo.outputs['Position'], wp.inputs[0])
    nz = g.n('ShaderNodeSeparateXYZ'); g.link(geo.outputs['Normal'], nz.inputs[0])
    if moss:
        h = g.step(wp.outputs['Z'], low, 0.); nn = g.noise(.3 + seed * .01, 4, .6)
        m = g.step(g.mul(g.mul(h, .75), g.mul(nn, .75), 'ADD'), 1.26 - amount * .5, 1.36 - amount * .5)
        b = g.mix(m, b, g.mix(g.noise(1.3, 3), shade(rgb(moss), .45), rgb(moss)))
    b = g.mix(g.mul(g.step(g.ao(2.6), .85, .25), .75), b, (.012, .008, .022))
    if top and patch: k = g.noise(.34 + seed * .003, 3, .55); b = g.mix(g.step(g.mul(g.mul(nz.outputs['Z'], .5), g.mul(k, .8), 'ADD'), 1.02 - patch * .3, 1.06 - patch * .3), b, g.mix(g.step(g.noise(1.1, 2), .4, .6), shade(rgb(top), .5), rgb(top)))
    elif top: b = g.mix(g.step(g.mul(nz.outputs['Z'], g.mul(g.noise(.5, 3), .5), 'ADD'), .62, .8), b, rgb(top))
    g.set('Base Color', b); g.set('Roughness', .85); g.set('Specular IOR Level', .2); g.bump(st, .5, .6)
    MATS[key] = g.m; return g.m


# --- wood -----------------------------------------------------------------------------------------------------------
def curve(pts, n=6):
    """Catmull-Rom through the points."""
    p = [V(q) for q in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(n):
            t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]


def limb(pts, r0, r1, mat, seg=14, n=6, ridge=.0, k=5, flare=0., fl=.16, twist=0., lump=0., seed=0, pw=1., cap=.8):
    """One skin along a curve: r0 to r1, ridges round it, a flared foot. Returns the points of the curve."""
    P = curve(pts, n); rnd = random.Random(seed); m = len(P); vs, fs = [], []
    t = (P[1] - P[0]).normalized(); u = t.orthogonal().normalized(); ph = rnd.uniform(0, 6)
    for i, p in enumerate(P):
        d = (P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized(); w = d.cross(u); f = i / (m - 1)
        r = r0 + (r1 - r0) * f ** pw; r *= 1 + flare * max(0., 1 - f / fl) ** 2 + rnd.uniform(-lump, lump)
        for j in range(seg):
            a = j / seg * tau; q = r * (1 + ridge * (1 + 2.2 * flare * max(0., 1 - f / fl) ** 2) * sin(a * k + ph + twist * f)); vs.append(p + (u * cos(a) + w * sin(a)) * q)
    for i in range(m - 1):
        for j in range(seg): fs.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    vs.append(P[-1] + d * r1 * cap); e = len(vs) - 1; fs += [((m - 1) * seg + j, (m - 1) * seg + (j + 1) % seg, e) for j in range(seg)]
    me = bpy.data.meshes.new('limb'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.update()
    o = bpy.data.objects.new('limb', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return P


def roots(n, r, l, mat, a0=0., y=3., z=4., th=1.9, seed=0, k=.62, x=0.):
    """Roots that run out of the foot and into the ground."""
    rnd = random.Random(seed + 77)
    for i in range(n):
        a = a0 + i / n * tau + rnd.uniform(-.25, .25); q = l * rnd.uniform(.75, 1.2); c, s = cos(a), sin(a) * k; b = rnd.uniform(-.3, .3)
        limb([(x + c * r * .5, y + s * r * .5, z), (x + c * (r + q * .3), y + s * (r + q * .3), z * .42), (x + cos(a + b * .5) * (r + q * .7), y + sin(a + b * .5) * k * (r + q * .7), .5), (x + cos(a + b) * (r + q), y + sin(a + b) * k * (r + q), -1.2)], th, th * .42, mat, 9, 4, lump=.08, seed=seed + i)


# --- leaves ---------------------------------------------------------------------------------------------------------
def tone(T, t):
    """A colour out of a row of tones, dark to light."""
    x = min(max(t, 0.), .999) * (len(T) - 1); i = int(x); f = x - i; f = f * f * (3 - 2 * f); a, b = T[i], T[i + 1]
    return tuple(p + (q - p) * f for p, q in zip(a, b))


def tones(*h): return [rgb(x) for x in h]


class Cards:
    """Many small leaves in one mesh, each with its own colour and the normal of the clump it grows on."""
    def __init__(s): s.v, s.f, s.n, s.c = [], [], [], []

    def leaf(s, p, d, n, l, w, c, nn=None, mid=.45, bend=0.):
        d = d.normalized(); q = n.cross(d)
        if q.length < 1e-4: q = n.orthogonal()
        q.normalize(); f = d.cross(q); i = len(s.v); m = p + d * l * mid + f * bend * l
        s.v += [p, m - q * w * .5, p + d * l, m + q * w * .5]; s.f.append((i, i + 1, i + 2, i + 3)); s.n += [nn or n] * 4; s.c += [c] * 4

    def disc(s, p, n, r, c, nn=None, k=6, a0=0.):
        u = n.orthogonal().normalized(); w = n.cross(u); i = len(s.v)
        s.v += [p + (u * cos(a0 + j / k * tau) + w * sin(a0 + j / k * tau)) * r for j in range(k)]; s.f.append(tuple(range(i, i + k))); s.n += [nn or n] * k; s.c += [c] * k

    def core(s, c, r, col, face, seg=14, rings=8, knob=None):
        """An ellipsoid in the same mesh."""
        i = len(s.v)
        for a in range(rings + 1):
            th = pi * a / rings
            for b in range(seg): ph = b / seg * tau; d = V((sin(th) * cos(ph), sin(th) * sin(ph), cos(th))); n = V((d.x / r[0], d.y / r[1], d.z / r[2])).normalized(); w = knob(d) if knob else 0.; s.v.append(V(c) + V((d.x * r[0], d.y * r[1], d.z * r[2])) * (1 + w)); s.n.append(face(n)); s.c.append(col(n, w) if knob else col(n))
        for a in range(rings):
            for b in range(seg): s.f.append((i + a * seg + b, i + (a + 1) * seg + b, i + (a + 1) * seg + (b + 1) % seg, i + a * seg + (b + 1) % seg))

    def build(s, mat, cast=False):
        me = bpy.data.meshes.new('cards'); me.from_pydata(s.v, [], s.f); me.polygons.foreach_set('use_smooth', [True] * len(s.f))
        a = me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c in s.c for x in (*c, 1.)])
        me.normals_split_custom_set_from_vertices([n.normalized() for n in s.n]); me.update()
        o = bpy.data.objects.new('cards', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
        return o if cast else nocast(o)


def foliage(cl, T, size=2.6, dens=1., seed=0, jit=.09, wild=.3, hang=.5, wide=.62, body=.15, lift=0., petal=False, mat=None, core=.84, out=1.06, gain=.82, mid=.17, crown=None, knobs=.13):
    """Leaves on the shells of the clumps (x, y, z, rx, ry, rz[, tone offset]), over a core that carries the same light and
    shade. body: how much the whole crown is lit as one form; core 0: an airy crown one can look through; knobs: how lumpy a clump is."""
    rnd = random.Random(seed); C = Cards()
    x0, x1 = min(c[0] - c[3] for c in cl), max(c[0] + c[3] for c in cl); z0, z1 = min(c[2] - c[5] for c in cl), max(c[2] + c[5] for c in cl); y0, y1 = min(c[1] for c in cl), max(c[1] for c in cl)
    mx, my, mz = crown or ((x0 + x1) / 2, (y0 + y1) / 2, z0 + (z1 - z0) * .4)
    for c in cl:
        x, y, z, rx, ry, rz = c[:6]; off = c[6] if len(c) > 6 else 0.
        b = V(((x - mx) / max(1, x1 - x0) * 2, (y - my) / max(1, y1 - y0) * 1.2, (z - mz) / max(1, z1 - z0) * 2)); base = mid + lift + off + body * b.dot(SUN) * 1.4
        h0, h1, h2 = (rnd.uniform(0, 6) for _ in range(3)); fq = .62 * (rx + rz) / 2 / size ** .5; knob = lambda d: knobs * (sin(d.x * fq * 1.3 + h0) * sin(d.z * fq * 1.4 + h1) + .7 * sin((d.x - d.z) * fq * 1.7 + d.y * 3 + h2))
        lit = lambda n, w=0.: max(.09, base + gain * n.dot(SUN) - .22 * max(0., -n.z) + w * 1.5)
        face = lambda n: (n * .75 + V((0, -.2, .45))).normalized()
        if core: C.core((x, y, z), (rx * core, ry * core, rz * core), lambda n, w: tone(T, lit(n, w) - .16), face, 18, 11, knob)
        for _ in range(int(dens * 9. * (rx * ry + rx * rz + ry * rz) / (size * size * wide))):
            while True:
                d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))
                if d.length > .01: break
            d.normalize()
            if d.y > .5 and rnd.random() < .75: continue      # nobody ever sees the far side
            w = knob(d); r = rnd.uniform(.84, out) * (1 + w); p = V((x + d.x * rx * r, y + d.y * ry * r, z + d.z * rz * r)); n = V((d.x / rx, d.y / ry, d.z / rz)).normalized()
            f = (n + V((rnd.uniform(-wild, wild), rnd.uniform(-wild, wild), rnd.uniform(-wild, wild)))).normalized()
            g = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * .7 + V((n.x, n.y, 0)) * .7 + V((0, 0, -1)) * hang * 1.6; g = g - f * g.dot(f)
            if g.length < .01: g = f.orthogonal()
            t = lit(n, w) + rnd.uniform(-jit, jit) - (out - r / (1 + w)) * 1.1; s = size * rnd.uniform(.75, 1.25)
            if petal: C.disc(p, f, s * .5, tone(T, t), face(n), 6, rnd.random())
            else: C.leaf(p - g.normalized() * s * .4, g, f, s, s * wide, tone(T, t), face(n), .4, .06)
    return C.build(mat or leafmat())


# --- what grows at the foot ----------------------------------------------------------------------------------------
GRASS = tones('#14283a', '#1f4a3c', '#2f6e42', '#5a9a4c')


def tufts(n, r0, r1, T=GRASS, h=3.4, y=3., k=.62, seed=0, front=.6, w=1.1):
    """Blades of grass that hide where the wood meets the ground."""
    rnd = random.Random(seed + 5); C = Cards()
    for _ in range(n):
        a = rnd.uniform(pi, tau) if rnd.random() < front else rnd.uniform(0, tau); r = rnd.uniform(r0, r1); p = V((cos(a) * r, y + sin(a) * r * k, -.2)); o = rnd.uniform(.05, .3)
        for i in range(rnd.randint(4, 6)):
            d = V((rnd.uniform(-.55, .55), rnd.uniform(-.5, .1), 1)); l = h * rnd.uniform(.6, 1.15); C.leaf(p + V((rnd.uniform(-1.3, 1.3), rnd.uniform(-.7, .7), 0)), d, V((0, -1, .4)), l, w, tone(T, .35 + o + l / h * .35 - d.x * .25), V((-.2, -.3, 1)), .3)
    return C.build(leafmat(.7, 2., .5), True)


def litter(n, r, T, size=2., y=3., k=.6, seed=0, dx=3., petal=False, r0=3.):
    """Fallen leaves or petals."""
    rnd = random.Random(seed + 9); C = Cards()
    for _ in range(n):
        a = rnd.uniform(0, tau); q = r0 + (r - r0) * rnd.random() ** .8; p = V((cos(a) * q + dx * q / r, y + sin(a) * q * k - 1, rnd.uniform(.25, .6))); s = size * rnd.uniform(.7, 1.2); c = tone(T, rnd.uniform(.35, .95)); u = V((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 1)).normalized()
        if petal: C.disc(p, u, s * .5, c, None, 5, rnd.random())
        else: C.leaf(p, V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)), u, s, s * .6, c)
    return C.build(leafmat(.7, 1.2, .4), True)


def dome(n, x, y, z, W, D, H, r, seed=0, flat=.8, jit=.12, low=-.12):
    """Clumps spread over a dome: broad below, one on the top."""
    rnd = random.Random(seed); out = []
    for i in range(n):
        u = low + (1 - low) * (i + .5) / n; q = math.sqrt(max(0, 1 - max(0, u) ** 2)); a = i * 2.39996 + seed; s = r * rnd.uniform(.85, 1.18) * (1 - .16 * max(0, u))
        out.append((x + cos(a) * W * q * (1 + rnd.uniform(-jit, jit)), y + sin(a) * D * q, z + H * u + rnd.uniform(-1, 1), s, s * .85, s * flat))
    return out


# --- the woods ------------------------------------------------------------------------------------------------------
def oak(v):
    """Broad old oaks: a dome, a leaning one with a long low arm, and a split one with a hole in its crown."""
    T = [tones('#0f2430', '#1a4438', '#2f7040', '#56a04a', '#a6cf62'), tones('#1c2a30', '#37482c', '#5f722e', '#939c3c', '#d2cc62'), tones('#0f2238', '#16424a', '#227060', '#45a07a', '#92d49a')][v]
    B = bark(*[('#2a1c26', '#5c4238', '#8c6a50'), ('#2c2028', '#64503e', '#96805c'), ('#241c2a', '#50403e', '#80685a')][v], moss='#4a7440', seed=v, amount=.3)
    if v == 0:
        limb([(0, 3, -1), (.4, 3, 14), (-.4, 3, 28), (0, 3, 40)], 5, 3.4, B, 20, 7, .07, 6, .55, .3, .8, seed=1); roots(7, 4.6, 8, B, .2, seed=1, th=2.1)
        cl = dome(17, 0, 4, 50, 21, 9, 17, 8.2, 3) + [(0, 2, 53, 10, 8, 8)]
        for e in ((-19, 3, 47), (18, 3, 48), (-9, 0, 50), (10, 1, 50)): limb([(0, 3, 29), (e[0] * .45, e[1], 38), e], 2.1, .9, B, 9, 4)
    elif v == 1:
        limb([(-1, 3, -1), (-3, 3, 13), (-1.4, 3, 27), (3, 3, 40)], 5.2, 3.2, B, 20, 7, .09, 5, .6, .3, 1.6, seed=2); roots(6, 5, 9, B, .7, seed=2, th=2.3)
        limb([(-2, 2.6, 24), (8, 1, 30), (17, 0, 32), (24, 0, 37)], 2.5, 1., B, 10, 5, lump=.06, seed=3); limb([(0, 3, 32), (-9, 3, 42), (-16, 3, 50)], 2.4, .9, B, 9, 5)
        cl = dome(11, -7, 4, 56, 15, 8, 13, 7.6, 5) + dome(6, 21, 1, 41, 8, 4, 5, 5.8, 8) + [(-6, 2, 57, 9, 7, 7)]
        for z, a in ((13.5, 0),): nocast(ball((-3.4, -1.8, 14), (1.9, 1.2, 3), plain('#0c0812', 1), 3))
    else:
        limb([(0, 3, -1), (0, 3, 12), (.4, 3, 21)], 5.6, 4.4, B, 20, 6, .08, 6, .5, .4, .6, seed=4); roots(8, 5, 7, B, .1, seed=4, th=2.2)
        limb([(-1, 3, 18), (-6, 3, 32), (-13, 3, 46)], 3.4, 1.6, B, 12, 6, .05); limb([(1.4, 3, 18), (6, 3, 34), (12, 3, 52)], 3.4, 1.5, B, 12, 6, .05); limb([(4, 2.6, 30), (1, 1, 42), (-1, 1, 50)], 1.5, .8, B, 8, 4)
        cl = dome(9, -15, 3, 49, 11, 7, 9, 7.2, 2) + dome(11, 12, 4, 56, 13, 8, 13, 7.4, 6)
    shadow(cl); foliage(cl, T, 2.9, 1., v); tufts(16, 6, 12, seed=v)
    if v == 1: litter(16, 18, T, 1.9, seed=v)


def birch(v):
    """Slim and white: a straight one, a pair, and a leaning one in gold."""
    T = [tones('#163040', '#2c5a44', '#5a8c42', '#9cc04c', '#dcea84'), tones('#1a3a3a', '#38704a', '#6ca650', '#aed268', '#e8f4a4'), tones('#3a2a30', '#8a5a28', '#c88c2c', '#f0c044', '#fff09a')][v]
    B = bark('#77758c', '#cfcdd8', '#f6f4f0', moss='#5a6a5a', seed=v, amount=.1, low=5); K = plain('#1c1826', .9); rnd = random.Random(v + 3)
    def marks(P, r):
        for i, p in enumerate(P[2:-3]):
            if i % 2 == 0: continue
            x = rnd.choice((-1, 1)) * rnd.uniform(.1, .75) * r; ball((p.x + x, p.y - math.sqrt(max(.1, r * r - x * x)) + .1, p.z), (rnd.uniform(.9, 1.5), .5, rnd.uniform(.4, .75)), K, 2)
        for q in (0, 1): ball((P[q].x + (q - .5) * r, P[q].y - r, P[q].z + 1.5), (1.2, .6, 1.4), K, 2)
    if v == 0:
        P = limb([(0, 3, -1), (.6, 3, 20), (-.4, 3, 42), (.4, 3, 66)], 2.5, 1.2, B, 14, 7, flare=.45, fl=.12, seed=1); marks(P, 2.3); cl = [(0, 3, 70.6, 5, 4.6, 5.2), (-4.6, 2.6, 65, 5.6, 5, 5), (4.6, 2, 63, 5.6, 5, 5), (-6.6, 2, 55, 6, 5, 5), (1, -.6, 56, 6, 5, 5.2), (7.4, 2.4, 53, 5.6, 5, 5), (-3, 0, 47, 5.8, 5, 4.6), (6, 2, 45, 4.6, 4, 4)]
        for e in ((-7, 3, 50), (7, 3, 47)): limb([(0, 3, 34), (e[0] * .5, 3, 41), e], 1., .5, B, 8, 4)
    elif v == 1:
        P = limb([(-1, 3, -1), (-3.4, 3, 18), (-6, 3, 38), (-9, 3, 56)], 2.3, 1., B, 14, 7, flare=.4, fl=.12, seed=2); marks(P, 2.1); P = limb([(1.6, 2.4, -1), (3.6, 2.4, 16), (5, 2.4, 40), (8, 2.4, 62)], 2.1, 1., B, 14, 7, flare=.4, fl=.12, seed=3); marks(P, 2.)
        cl = [(-9.6, 3, 60, 5, 4.6, 4.6), (-12, 2, 53, 5, 4.6, 4.2), (-6, 1, 52, 5, 4.4, 4.2), (-9, 1, 45, 4.4, 4, 3.8), (8, 3, 70, 5.2, 4.6, 5), (4, 2, 63, 5.2, 4.6, 4.6), (11.4, 2, 61, 5.4, 4.6, 4.6), (7, .4, 55, 5.4, 4.6, 4.4), (12, 2, 51, 4.4, 4, 3.8)]
    else:
        P = limb([(-5, 3, -1), (-3.4, 3, 20), (.6, 3, 42), (6, 3, 62)], 2.5, 1.1, B, 14, 7, flare=.45, fl=.12, seed=4); marks(P, 2.3)
        for a, e in ((26, (-9, 2, 45)), (34, (-6, 3, 58)), (32, (12, 1, 43))): q = min(P, key=lambda p: abs(p.z - a)); limb([q, (q.x * .4 + e[0] * .6, 3, a + (e[2] - a) * .4), e], 1.1, .5, B, 8, 4)
        cl = [(7, 3, 67, 5.6, 4.8, 5), (1.6, 2, 61, 5, 4.6, 4.4), (11.6, 2, 58, 5.2, 4.4, 4.4), (-6.6, 3, 61, 4.6, 4, 4), (-9.6, 2, 49, 5.2, 4.4, 4), (-4, 0, 52, 4, 3.6, 3.6), (12.6, 1, 46, 4.8, 4, 3.6), (4.4, -.4, 50, 4.6, 4, 4)]
    shadow(cl); foliage(cl, T, 2.3, 1.1, v, core=.74, hang=.9, wild=.4); tufts(10, 3, 8, seed=v + 20)
    if v == 2: litter(20, 14, T, 1.8, seed=v)


def maple(v):
    """Maples in their last week: a deep red dome and an orange flame with three crowns."""
    T = [tones('#2a0f2a', '#6a1530', '#b02434', '#e0483a', '#ff9a5c'), tones('#3a1428', '#8a2f22', '#d2601e', '#f79430', '#ffd66a')][v]; B = bark('#241826', '#4e3a40', '#80625a', moss='#4a7440', seed=v + 5, amount=.2)
    if v == 0:
        limb([(0, 3, -1), (-1, 3, 13), (.6, 3, 25), (0, 3, 36)], 3.9, 2.6, B, 18, 7, .07, 5, .5, .3, 1., seed=11); roots(6, 3.8, 6, B, .5, seed=11, th=1.6)
        cl = dome(14, 0, 3.6, 46, 17.5, 8, 15, 7.2, 11, .82) + [(0, 2, 48, 9, 7, 7)]
        for e in ((-15, 3, 43), (15, 3, 44), (-6, 0, 45), (8, 0, 46)): limb([(0, 3, 24), (e[0] * .5, e[1], 34), e], 1.7, .7, B, 9, 4)
    else:
        limb([(1, 3, -1), (.6, 3, 10), (-.6, 3, 20)], 4., 3., B, 18, 6, .07, 5, .5, .4, .5, seed=12); roots(6, 3.8, 6, B, .2, seed=12, th=1.6)
        limb([(-.6, 3, 18), (-7, 3, 29), (-13, 3, 42)], 2.1, 1., B, 10, 5); limb([(0, 3, 18), (1, 3, 38), (0, 3, 56)], 2.3, 1., B, 10, 5); limb([(.4, 2.6, 20), (8, 2, 28), (14, 2, 36)], 2., .9, B, 10, 5)
        cl = dome(6, -13, 3, 45, 7, 5, 8, 5.8, 3) + dome(9, 1, 4, 57, 9.6, 6, 13, 6.2, 5) + dome(5, 15, 2, 39, 6, 4, 6, 5.2, 8)
    shadow(cl); foliage(cl, T, 3., 1., v + 30, wide=.7, wild=.36); tufts(10, 5, 10, seed=v + 30); litter(26, 17, T, 2.2, seed=v)


def cherry(v):
    """Blossom clouds on dark wood: an umbrella, a bent one with shelves like a bonsai, and one that weeps."""
    T = [tones('#3e1e46', '#843a70', '#c8649a', '#f096ba', '#ffccdc'), tones('#46284e', '#94507e', '#d488ae', '#f6b8d0', '#ffe6ea'), tones('#38144a', '#7c2468', '#c04688', '#ec76ac', '#ffb8d2')][v]; B = bark('#1a1020', '#3c2834', '#664a50', seed=v + 8)
    def arm(*p, r=1.8, e=.7): limb(p, r, e, B, 10, 5, lump=.05, seed=v)
    if v == 0:
        limb([(0, 3, -1), (1.4, 3, 11), (-.4, 3, 24)], 3.7, 2.6, B, 18, 7, .08, 5, .6, .35, 1., seed=21); roots(6, 3.6, 6, B, .4, seed=21, th=1.6)
        arm((-.4, 3, 22), (-9, 3, 32), (-20, 3, 38), r=2.1); arm((-.4, 3, 22), (9, 3, 33), (21, 3, 40), r=2.1); arm((0, 3, 23), (-3, 3, 38), (-7, 3, 54)); arm((0, 3, 23), (5, 3, 38), (9, 3, 52)); arm((-9, 3, 32), (-12, 1, 40), (-13, 1, 47), r=1.2, e=.5); arm((9, 3, 33), (10, 0, 38), (13, -1, 40), r=1.2, e=.5)
        cl = [(-22, 3, 43, 7.4, 5.4, 4.4), (-14, 1.6, 47, 6.6, 5, 4.2), (23, 3, 45, 7.4, 5.4, 4.4), (15, .6, 43, 6, 4.6, 3.8), (-16, 5, 57, 7, 5.4, 4.6), (-7, 3, 60, 7.8, 5.6, 4.8), (3, 5, 64, 7.8, 5.6, 5), (11, 3, 58, 7.6, 5.6, 4.6), (19, 4, 54, 6.4, 5, 4.2), (1, 0, 53, 6.4, 5, 4.2)]
    elif v == 1:
        limb([(-9, 3, -1), (-6, 3, 9), (2, 3, 18), (4, 3, 29), (-3, 3, 40), (-4, 3, 53)], 3.9, 1.5, B, 18, 7, .08, 5, .6, .16, 1.4, seed=22); roots(6, 3.6, 6, B, .9, seed=22, th=1.6, x=-9)
        arm((3, 3, 21), (12, 2, 26), (22, 2, 28), r=2.); arm((3, 3, 32), (-9, 3, 37), (-19, 3, 38), r=1.8); arm((-3, 3, 41), (5, 3, 48), (13, 3, 50), r=1.6)
        cl = [(16, 1, 32, 6.4, 5, 3.6), (24, 2, 33, 7, 5.2, 3.8), (-13, 2, 42, 6.6, 5, 3.8), (-21, 3, 43, 7, 5.2, 4), (8, 2, 53, 6.4, 5, 3.8), (16, 3, 54, 6.8, 5, 4), (-10, 4, 60, 6.4, 5, 4), (-3, 2.6, 63, 7.2, 5.4, 4.6), (3, 4, 68, 5.6, 4.6, 3.8)]
    else:
        limb([(0, 3, -1), (-1.6, 3, 9), (.4, 3, 17)], 4., 3.2, B, 18, 6, .1, 5, .6, .5, 1., seed=23); roots(7, 3.8, 6, B, .1, seed=23, th=1.7)
        arm((0, 3, 15), (-6, 3, 32), (-14, 3, 48), r=2.4); arm((0, 3, 15), (6, 3, 34), (12, 3, 53), r=2.4); arm((-6, 3, 32), (-15, 3, 40), (-23, 3, 40), r=1.4, e=.5); arm((6, 3, 34), (15, 2, 42), (24, 2, 41), r=1.4, e=.5)
        cl = dome(8, -11, 3, 50, 11, 6, 9, 6.2, 4, .72) + dome(8, 11, 4, 54, 12, 6, 11, 6.4, 7, .72)
        rnd = random.Random(4); C = Cards()
        for x, y, z, l in ((-25, 3, 48, 26), (-20, 1, 45, 20), (-15, 0, 45, 14), (-10, -1, 46, 9), (9, -1, 48, 9), (14, 0, 48, 14), (20, 1, 48, 22), (25, 3, 50, 28), (27, 4, 50, 20)):
            lock(C, V((x, y, z)), l, T, .66 - (x + 26) * .0045 + rnd.uniform(-.08, .08), rnd, 3.8, 2., .08 * (1 if x > 0 else -1), True, .34, 1.15)
        C.build(leafmat())
    shadow(cl); foliage(cl, T, 2.5, 1.2, v + 40, petal=True, wild=.34, core=.86, jit=.13, gain=.9, mid=.12); tufts(9, 4, 9, seed=v + 40); litter(46, 20, T[2:], 1.7, seed=v, petal=True)


def lock(C, p, l, T, t, rnd, w=3.6, size=2.8, sway=0., petal=False, fade=.3, step=1.3):
    """A lock of twigs that hangs down like hair: lit on its left side, dark on the right, thinner and darker to the end."""
    n = max(3, int(l / step)); m = max(2, round(w / 1.3))
    for i in range(n):
        f = i / n; k = 1 - .72 * f ** 2.2
        for j in range(m):
            u = (j + .5) / m * 2 - 1; q = p + V((sway * l * f * f + u * w * .5 * k + rnd.uniform(-.25, .25), -f * 1.2 - (1 - u * u) * .8, -l * f + rnd.uniform(-.4, .4) - (1 - abs(u)) * 1.4)); c = tone(T, max(.06, t - fade * f - u * .15 + rnd.uniform(-.05, .05))); nn = V((-.2 + u * .5, -.55, .8))
            if petal: C.disc(q, V((rnd.uniform(-.4, .4), -1, .6)).normalized(), size * .5 * rnd.uniform(.85, 1.15), c, nn)
            else: C.leaf(q, V((u * .3 + rnd.uniform(-.3, .3), -.1, -1)), V((u * .4, -1, .5)), size * rnd.uniform(.9, 1.25), size * .5, c, nn, .4)


def strand(C, p, l, T, t, rnd, size=2.4, sway=0., petal=False, fade=.3, step=1.15):
    """A twig that hangs down, leaf by leaf: light where it leaves the crown, dark at the end."""
    n = int(l / step); ph = rnd.uniform(0, 6)
    for i in range(n):
        f = i / n; q = p + V((sway * l * f * f + sin(ph + f * 3) * .5, -f * 1.2, -l * f)); s = 1 if i % 2 else -1; k = tone(T, t - fade * f + rnd.uniform(-.06, .06)); nn = V((-.25, -.55, .8))
        if petal: C.disc(q + V((s * .5, 0, 0)), V((rnd.uniform(-.4, .4), -1, .6)).normalized(), size * .5 * rnd.uniform(.8, 1.15), k, nn)
        else: C.leaf(q, V((s * rnd.uniform(.3, .6), -.1, -1)), V((s * -.1, -1, .5)), size * rnd.uniform(.9, 1.2), size * .42, k, nn, .4)


def willow(v):
    """Curtains of leaves to the ground, parted before the trunk."""
    T = [tones('#0e2634', '#1f4a40', '#4a7c44', '#8cb450', '#d0de86'), tones('#10243c', '#1c4a56', '#38807a', '#74b898', '#bce8c4')][v]; B = bark('#241e2a', '#54483e', '#88765a', moss='#4a7440', seed=v + 12, amount=.35); rnd = random.Random(v + 60); C = Cards()
    if v == 0:
        limb([(0, 3, -1), (-2, 3, 14), (1, 3, 28), (0, 3, 42)], 5, 3., B, 20, 7, .1, 5, .6, .3, 1.8, seed=31); roots(8, 4.6, 8, B, .3, seed=31, th=2.); arms = [((0, 3, 28), (-9, 3, 42), (-18, 3, 52)), ((0, 3, 30), (9, 3, 43), (18, 3, 53)), ((0, 3, 34), (-3, 3, 48), (-4, 3, 60))]
        cl = [(-20, 3, 56, 8.4, 6.4, 5.4), (-11, 3, 61, 8.8, 6.6, 6), (0, 4, 65, 9.4, 7, 6.4), (11, 3, 61, 8.8, 6.6, 6), (20, 3, 56, 8.4, 6.4, 5.4), (-6, -1, 56, 7, 5.4, 4.6), (7, -1, 56, 7, 5.4, 4.6)]
        falls = [(-28, 30), (-25, 42), (-21, 46), (-17, 40), (-13.4, 31), (-10, 22), (-6, 14), (-1.5, 9), (3, 11), (7.4, 17), (11, 25), (14.6, 35), (18.4, 44), (22, 47), (26, 40), (29, 28)]; edge = lambda x: 58 - (abs(x) / 29) ** 2 * 9
    else:
        limb([(-10, 3, -1), (-8, 3, 11), (-1, 3, 24), (3, 3, 40)], 4.8, 2.8, B, 20, 7, .1, 5, .6, .3, 1.8, seed=32); roots(7, 4.4, 7, B, .3, seed=32, th=1.9, x=-10); arms = [((-2, 3, 24), (-12, 3, 38), (-20, 3, 46)), ((2, 3, 32), (12, 3, 46), (20, 3, 55)), ((2, 3, 34), (1, 3, 48), (0, 3, 58))]
        cl = [(-20, 3, 49, 8, 6, 5), (-12, 3, 55, 8, 6, 5.4), (-3, 3.6, 61, 8.4, 6.4, 5.6), (7, 4, 66, 9, 6.6, 6), (17, 3, 63, 8.6, 6.4, 5.6), (24, 3, 57, 6.6, 5.4, 4.8), (8, -1, 57, 7.4, 5.4, 4.6)]
        falls = [(-27, 24), (-24, 36), (-20, 40), (-16.5, 20), (-12, 13), (-7, 10), (-2, 13), (3, 19), (7, 27), (11, 36), (15, 46), (19, 50), (23, 46), (27, 38), (30, 26)]; edge = lambda x: 56 - ((x - 6) / 31) ** 2 * 11
    for a in arms: limb(a, 2., .9, B, 10, 5)
    for x in range(-24, 29, 5):     # the far side of the curtain, dark
        l = min(falls, key=lambda q: abs(q[0] - x))[1]; lock(C, V((x, 9, edge(x))), l * .86 + 3, T, .17, rnd, 6.4, 3.2, fade=.08)
    for i, (x, l) in enumerate(falls): lock(C, V((x, -1.6 + abs(x) * .1 + (i % 2) * .8, edge(x) + 1)), l * rnd.uniform(.92, 1.08), T, .6 + (.07 if i % 2 else -.09) - x * .007, rnd, 4.2, 2.9, x * .0012)
    C.build(leafmat()); shadow(cl); foliage(cl, T, 2.6, 1.1, v + 60, hang=1.2, wide=.5); tufts(14, 5, 12, seed=v + 60, h=4)


def bamboo(v):
    """A clump of canes: upright green, a golden fan, and a dense dark one with a broken cane."""
    T = [tones('#0f2a34', '#1f5a44', '#46904a', '#8cc455', '#d4ec8c'), tones('#1e2c30', '#4c6430', '#8c9a38', '#c8c850', '#f4f0a0'), tones('#0c2436', '#154a4c', '#2a7a62', '#5cb084', '#ace0ac')][v]
    c0 = [('#24583a', '#5aa04a', '#a4d868'), ('#6a5a26', '#c0a03c', '#f0dc78'), ('#173f44', '#2f7a64', '#6cb88c')][v]; B = bark(*c0, scale=.8, seed=v + 15); N = plain(['#b0dc78', '#f0d888', '#80c49c'][v], .5); K = plain(c0[0], .8); rnd = random.Random(v + 70); C = Cards(); tops = []
    canes = [[(-9.6, 3, -3, 50, 1.3), (-5.2, 4.6, -1.6, 62, 1.45), (-.8, 1.4, .4, 69, 1.55), (3.8, 4.6, 1.4, 58, 1.4), (8, 2, 3, 65, 1.5), (-3.2, -1, -1, 36, 1.2)],
             [(-4.4, 3, -14, 50, 1.4), (-2, 1.6, -7, 62, 1.5), (.4, 3.6, 1, 68, 1.6), (2.8, 1.6, 8, 63, 1.5), (5, 3, 14, 52, 1.4), (1.4, 0, 9, 33, 1.1)],
             [(-10, 3, -2, 56, 1.9), (-4.6, 1.4, -1, 66, 2.), (.8, 4, 0, 70, 2.), (9, 3, 2, 62, 1.9), (4.6, -.6, 0, 25, 2.1)]][v]
    for i, (x, y, lean, h, r) in enumerate(canes):
        stub = v == 2 and i == 4; f = lambda q: V((x + lean * q * q, y, h * q - (0 if stub else abs(lean) * .12 * q ** 3))); m = int(h / 8.4)
        limb([f(q / 5) - V((0, 0, 1 if q == 0 else 0)) for q in range(6)], r, r * (.95 if stub else .5), B, 12, 5, seed=i)
        ph = (i * .618) % 1
        for k in range(0 if ph > .2 else 1, m): p = f((k + ph) / m * .97); rr = r * (1 - .45 * (k + ph) / m) if not stub else r; cyl(p - V((0, 0, .3)), p + V((0, 0, .5)), rr * 1.22, rr * 1.22, N, 12); cyl(p - V((0, 0, 1.3)), p - V((0, 0, .3)), rr * 1.05, rr * 1.05, K, 12)
        if stub: ball(f(1), (r * .8, r * .8, .3), plain('#0c1a1c', 1), 2); continue
        for k in range(m):
            q = .5 + .5 * (k + .5) / m; p = f(q)
            if k % 2 and q < .85: continue
            for s in ((-1, 1) if q > .6 else (rnd.choice((-1, 1)),)):
                e = p + V((s * rnd.uniform(3, 6.4), rnd.uniform(-2.4, 1.6), rnd.uniform(1, 3.4))); e.x = min(15., max(-12.5, e.x)); limb([p, (p + e) / 2 + V((0, 0, .8)), e], .32, .2, B, 6, 3)
                for a in range(rnd.randint(4, 6)): g = V((s * rnd.uniform(.1, 1.2), rnd.uniform(-.6, .2), rnd.uniform(-1.1, .2))); C.leaf(p.lerp(e, rnd.uniform(.45, 1.05)), g, V((-.3 * s, -.7, .7)), rnd.uniform(4.6, 7), 1.7, tone(T, .5 + .22 * (q - .6) - s * .14 - g.z * .1 + rnd.uniform(-.13, .13)), V((-.3 - s * .2, -.4, .8)), .35, -.05)
        for a in range(6): g = V((rnd.uniform(-1, 1), rnd.uniform(-.7, .1), rnd.uniform(-.5, .7))); C.leaf(f(1.) + V((0, 0, -1)), g, V((0, -.7, .7)), rnd.uniform(4.4, 6.4), 1.6, tone(T, .74 - g.x * .2 + rnd.uniform(-.1, .1)), V((-.3, -.4, .8)), .35, -.05)
    C.build(leafmat(ao=3., depth=.5)); shadow([(-7, 3, 50, 7, 5, 5), (7, 3, 50, 7, 5, 5), (0, 3, 60, 8, 6, 5), (10, 5, 60, 5, 4, 5)])
    tufts(12, 5, 12, seed=v + 70); litter(10, 13, [rgb('#6a5a34'), rgb('#b8a060')], 3, seed=v)


SNOW = tones('#33427a', '#6276b0', '#98aad6', '#c0ceec', '#dce6f8')


def fir(v, snow=False):
    """Conifers in layers: a full one, a thin spire, an old one the storm has thinned, and a big one with a young one beside it."""
    T = [tones('#0a1c2c', '#12383e', '#1f5a4c', '#3c8460', '#86bc80'), tones('#0c1a34', '#163650', '#275a6c', '#4a8a8e', '#94c8b8'), tones('#121e28', '#263c34', '#44603c', '#728a4c', '#b4bc74'), tones('#081e2a', '#0f3a38', '#1c6048', '#3a8c54', '#8cc878')][v]
    if snow: T = [tuple(p * .75 + q * .25 for p, q in zip(c, rgb('#4a6a94'))) for c in T]
    B = bark('#1c141e', '#46343a', '#745a50', seed=v + 18, top='#e8f0fc' if snow else None); rnd = random.Random(v + 80); C = Cards(); S = Cards(); K = plain(['#0e2a30', '#0f2840', '#1a2a2c', '#0c2c2c'][v], 1)
    def grow(x0, z0, z1, R, n, droop=.42, k=.56, y=3., thin=0., pw=.9, size=3.4, tr=2.4):
        limb([(x0, y, -1), (x0, y, z1 * .5), (x0, y, z1)], tr, .5, B, 14, 5, flare=.5, fl=.12)
        for i in range(n):
            f = i / (n - 1); z = z0 + (z1 - z0 - 3) * f ** .92; r = R * (1 - f) ** pw + 2.; m = max(5, int(5 + r * .62)); a0 = rnd.uniform(0, 6)
            nocast(cyl((x0, y + 1, z - r * .2), (x0, y + 1, z + r * .5 + 2), r * .42, .4, K, 14))
            for j in range(m):
                a = -pi / 2 + (i % 2) * .5 / m * tau + j / m * tau + rnd.uniform(-.14, .14)
                if sin(a) > .75: continue
                q = r * rnd.uniform(.84, 1.14)
                if thin and rnd.random() < thin: q *= rnd.uniform(.25, .5)
                o = V((cos(a), sin(a) * k, 0)); w = V((-sin(a), cos(a) * k, 0)); g = droop * rnd.uniform(.8, 1.2); at = lambda s: V((x0, y, z)) + o * q * s + V((0, 0, q * (.2 * s - g * s ** 1.7))); lit = .1 + .2 * f + .3 * (o.x * SUN.x + o.y * SUN.y * 1.4) / .8; st = max(4, int(q / 1.5))
                for e in range(st):
                    s = .1 + .9 * (e + .5) / st; p = at(s); wd = (1.25 - s * .75) * (.6 + r * .06); t = max(.17, lit + .52 * s)
                    for h in (-1, 1):
                        for c in range(2): C.leaf(p, o * .8 + w * h * rnd.uniform(.35, 1.1) + V((0, 0, -.42 - .3 * s)), V((o.x * .4, -.45, .8)), size * wd * rnd.uniform(.8, 1.2), size * .5, tone(T, t + rnd.uniform(-.08, .08)), V((o.x * .7, o.y * .6 - .25, .8)), .4, .05)
                C.leaf(at(.93), o + V((0, 0, -.5)), V((o.x * .4, -.4, .8)), size, size * .5, tone(T, lit + .62), V((o.x * .6, -.3, .8)), .4)
                if snow:
                    for e in range(max(2, int(q / 3.2))):
                        s = .3 + .66 * (e + rnd.uniform(.3, .7)) / max(2, int(q / 3.2)); u = 1.0 + r * .06 * (1.15 - abs(s - .62)); p = at(s) + V((0, 0, .9)); S.core(p, (u * 1.45, u * 1.15, u * .72), lambda n: tone(SNOW, .3 + .6 * n.dot(SUN) + .1 * f + .22 * (o.x * SUN.x)), lambda n: n, 9, 5)
        for a in range(7): C.leaf(V((x0, y, z1 - 3)), V((cos(a * .9) * .5, -.2, rnd.uniform(-.2, 1))), V((0, -.6, .7)), 3.6, 1.6, tone(T, .5 - cos(a * .9) * .25), V((-.2, -.4, .8)))
        C.leaf(V((x0, y, z1 - 1)), V((0, 0, 1)), V((-.3, -.9, .1)), 5, 1.7, tone(T, .7), V((-.4, -.5, .6)), .3)
        if snow: S.core(V((x0, y - .3, z1 + 1.2)), (1.2, 1.1, 1.9), lambda n: tone(SNOW, .5 + .6 * n.dot(SUN)), lambda n: n, 9, 5)
        return [(x0, y, z0 + 4, R * .9, R * .5, 4), (x0 + 3, y + 2, (z0 + z1) / 2, R * .6, R * .4, 4), (x0 + 7, y + 4, z1 - 8, R * .32, R * .25, 4)]
    if v == 0: cl = grow(0, 27, 88, 17, 8)
    elif v == 1: cl = grow(0, 23, 87, 11.6, 9, .62, tr=2.)
    elif v == 2:
        cl = grow(0, 36, 88, 16.4, 7, .34, thin=.32, pw=.72, tr=2.7)
        for z, s, l in ((14, 1, 8), (20, -1, 9), (26, 1, 7)): limb([(0, 3, z), (s * l * .6, 2, z + 1), (s * l, 1.4, z - .6)], .9, .35, B, 7, 4)
    else: cl = grow(-4, 26, 86, 14.6, 8) + grow(12, 11, 46, 9, 6, y=-1, tr=1.4, size=2.8)
    C.build(leafmat(ao=4., depth=.7))
    if snow: S.build(leafmat(ao=1.6, depth=.25, spec=.4, rough=.4))
    shadow(cl)
    if snow: drift(9 if v != 3 else 13, 2 if v == 3 else 0, v)
    else: tufts(12, 3, 9, seed=v + 80); litter(16, 14, tones('#3a2a26', '#6a4a30', '#8a6438'), 1.8, seed=v)


def snowfir(v): fir(v, True)


def drift(r, x=0., seed=0, n=7):
    """Snow heaped round the foot."""
    rnd = random.Random(seed + 3); C = Cards()
    for i in range(n): a = pi + i / (n - 1) * pi if i < n - 2 else rnd.uniform(0, pi); q = r * rnd.uniform(.35, .75); u = r * rnd.uniform(.3, .46); C.core((x + cos(a) * q, 3 + sin(a) * q * .55, -.2), (u * 1.3, u * .8, u * .5), lambda n: tone(SNOW, .34 + .55 * n.dot(SUN)), lambda n: n, 14, 8)
    C.build(leafmat(ao=1.6, depth=.25, spec=.4, rough=.4), True)


def branches(p, d, l, r, n, rnd, out, spread=.75, up=.25, kink=.25, depth=.45, k=.72, side=.7):
    """A bare branch that forks into thinner ones: (points, r0, r1, last?) for each piece."""
    p, d = V(p), V(d).normalized(); P = [p]; q = p
    for i in range(3): d = (d + V((rnd.uniform(-kink, kink), rnd.uniform(-kink, kink) * depth, rnd.uniform(-kink, kink) * .6 + up * .22))).normalized(); q = q + d * l / 3; P.append(q)
    e = r * k; out.append((P, r, e if n else .34, not n))
    if not n: return
    for s in (-1, 1):
        w = rnd.uniform(.5, 1.15) * spread * s; branches(q, d * .8 + V((w * max(.35, abs(d.z)), rnd.uniform(-depth, depth), rnd.uniform(-.15, .4) + (s * (1 - abs(d.z)) * .6))), l * rnd.uniform(.6, .85), e, n - 1, rnd, out, spread, up, kink, depth, k, side)
    if n > 1 and rnd.random() < side: branches(P[2], d * .3 + V((rnd.choice((-1, 1)) * .9, rnd.uniform(-depth, depth), .25)), l * .5, e * .55, n - 2, rnd, out, spread, up, kink, depth, k, side)


def bare(starts, mat, x0, x1, top, snow=None, tries=220, **k):
    """Grows the branches many times and builds the growth that stays in the picture and fills it best."""
    best = None; flat = lambda p: V((p.x, p.y + p.z * KZ))
    for seed in range(tries):
        rnd = random.Random(seed); out = []; own = []
        for i, (p, d, l, r, n) in enumerate(starts): m = len(out); branches(p, d, l, r, n, rnd, out, **k); own += [i] * (len(out) - m)
        pts = [flat(q) for P, *_ in out for q in P]; over = sum(max(0, x0 - q.x) + max(0, q.x - x1) + max(0, q.y - top) for q in pts)
        ends = [flat(P[-1]) for P, _, _, last in out if last]; mids = [flat(P[0].lerp(P[-1], .5)) for P, *_ in out]
        near = sum(max(0., 6 - (a - b).length) for i, a in enumerate(ends) for b in ends[:i]) + sum(max(0., 5 - (a - b).length) for i, a in enumerate(mids) for b in mids[:i]); low = sum(max(0, 22 - q.y) for q in ends)
        score = (max(q.x for q in ends) - min(q.x for q in ends)) + (max(q.y for q in ends)) - over * 6 - near * 1.4 - low
        if best is None or score > best[0]: best = (score, seed, out)
    print('GROWTH', best[1], round(best[0], 1)); rnd = random.Random(1)
    for i, (P, r, e, last) in enumerate(best[2]):
        limb(P, r, e, mat, 11 if r > 1 else 8, 4, lump=.07, seed=i)
        d = (P[-1] - P[0]).normalized()
        if snow and abs(d.z) < .95: limb([a + V((-.25 * r, -.1, r * .72)) for a in P], r * .78, max(.42, e * .74), snow, 9, 4, lump=.16, seed=i + 90)
    return best[2]


def snowtree(v):
    """Bare, with a white line on the upper side of every branch."""
    B = bark('#1e1826', '#4c4252', '#7c7080', seed=v + 22, top='#bccbe8'); S = plain('#c6d4f0', .5)
    if v == 0:
        limb([(0, 3, -1), (-1, 3, 12), (.6, 3, 24)], 3.7, 2.6, B, 16, 6, .08, 5, .55, .35, 1., seed=41)
        bare([((.4, 3, 22), (-.8, 0, .7), 17, 2.1, 2), ((.4, 3, 22), (.75, -.1, .72), 17, 2.1, 2), ((.4, 3, 22), (-.1, .1, 1), 20, 2.2, 3)], B, -25, 30, 62, S, up=.2)
    else:
        limb([(-5, 3, -1), (-5, 3, 9), (-1, 3, 18), (0, 3, 30)], 3.8, 2.2, B, 16, 6, .08, 5, .55, .3, 1., seed=42)
        bare([((-1.5, 3, 17), (.95, -.1, .35), 17, 1.8, 2), ((0, 3, 22), (-.9, 0, .5), 16, 1.7, 2), ((0, 3, 28), (-.3, 0, 1), 16, 1.7, 2), ((0, 3, 28), (.55, .1, .9), 16, 1.7, 2)], B, -25, 30, 62, S, up=.14, spread=.65)
    roots(6, 3.4, 5, B, .3, seed=v + 41, th=1.5, x=-5 * v); shadow([]); drift(9, -5 * v, v + 4)


def dead(v):
    """Dead wood with a will of its own: one that claws at the sky, a hollow one, a snapped one with moss hanging from it."""
    B = bark(*[('#22182a', '#5c4c60', '#988890'), ('#1e2034', '#525876', '#9298b2'), ('#281c22', '#6a5446', '#a68a6c')][v], moss=[None, '#4a6a5a', '#4a7440'][v], seed=v + 25, amount=.15); rnd = random.Random(v); K = plain('#08060e', 1)
    if v == 0:
        limb([(3, 3, -1), (-2.4, 3, 9), (2.4, 3, 20), (-2, 3, 32), (1, 3, 42)], 4.4, 2., B, 18, 7, .16, 4, .7, .25, 5., .04, seed=51); roots(8, 4, 8, B, .2, seed=51, th=1.8, x=3)
        bare([((2, 3, 17), (1, 0, .35), 14, 1.7, 2), ((0, 3, 25), (-1, 0, .3), 15, 1.8, 2), ((-.5, 3, 38), (-.5, 0, 1), 13, 1.7, 2), ((.6, 3, 40), (.7, 0, .8), 14, 1.7, 2)], B, -25, 30, 62, spread=1., up=.55, kink=.5)
    elif v == 1:
        limb([(-1, 3, -1), (-1, 3, 10), (0, 3, 22), (-2, 3, 32)], 6.4, 4., B, 24, 7, .13, 6, .5, .3, 2., .03, seed=52); roots(8, 5.6, 7, B, .5, seed=52, th=2.)
        nocast(ball((-1.4, -2.6, 13.6), (2.9, 1.5, 5.6), K, 3)); limb([(-4.4, -2.2, 7), (-5, -2.4, 13), (-3.2, -1.8, 20)], .9, .6, B, 8, 5); limb([(1.8, -2.4, 7), (2.2, -2.6, 13), (.4, -1.8, 20.6)], .9, .6, B, 8, 5)
        bare([((-2, 3, 28), (-.85, 0, .6), 17, 2.9, 3), ((0, 3, 29), (.3, 0, 1), 19, 3., 3), ((3, 2, 22), (1, -.1, .3), 14, 1.9, 2)], B, -25, 30, 62, spread=.85, up=.35, kink=.42)
    else:
        limb([(-9, 3, -1), (-8, 3, 12), (-2, 3, 26), (4, 3, 42)], 5., 3.1, B, 20, 7, .12, 5, .6, .25, 2.4, .04, seed=53); roots(7, 4.4, 7, B, .1, seed=53, th=1.9, x=-9)
        for i in range(8): a = i / 8 * tau; cyl((4 + cos(a) * 2, 3 + sin(a) * 2, 40), (5.4 + cos(a) * 1.8, 3 + sin(a) * 1.4, 47 + 6 * max(0, cos(a - .6)) + rnd.uniform(-1, 3)), 1.2, .1, B, 6)
        ball((4.6, 2.6, 43.4), (2, 2, .9), plain('#d0a870', .9), 2)
        G = bare([((-4, 3, 24), (-.9, 0, .6), 15, 2., 2), ((1, 3, 32), (1, -.1, .35), 16, 1.9, 2), ((-6.6, 3, 15), (-1, -.2, .3), 8, 1.2, 0)], B, -25, 30, 60, spread=.8, up=.3, kink=.4)
        T = tones('#16302e', '#2f5a44', '#5a7c4c', '#94a868'); C = Cards()
        flat = sorted((g for g in G if abs(g[0][-1].x - g[0][0].x) > 5), key=lambda g: -abs(g[0][-1].x - g[0][0].x))[:4]
        for i, g in enumerate(flat):
            for q, l in ((1, 9 + i % 2 * 5), (2, 13 - i % 2 * 5)): c = g[0][q]; lock(C, V((c.x, c.y - .6, c.z)), min(l, c.z - 14), T, .7 - c.x * .006, rnd, 2.6, 2.2, fade=.3)
        C.build(leafmat())
    shadow([]); tufts(9, 5, 11, [tones('#1a2434', '#3a4440', '#6a6a4c', '#94906a'), tones('#1a2434', '#34444a', '#5a6a5c', '#8a9474'), GRASS][v], 3.6, seed=v + 90)


def frond(C, p, a, R, T, rise=.5, fall=1.1, w=6.5, lit=0., seed=0, k=.62, n=17, rib=None):
    """One palm leaf: a bent rib with blades on both sides."""
    rnd = random.Random(seed); o = V((cos(a), sin(a) * k, 0)); q = V((-sin(a), cos(a) * k, 0)); at = lambda s: p + o * R * s + V((0, 0, R * (rise * s - fall * s * s)))
    for i in range(n):
        s = .1 + .9 * i / (n - 1); b = at(s); t = (at(min(1, s + .05)) - at(s - .05)).normalized(); l = w * (sin(min(1, s * 1.5 + .22) * pi * .5)) * (1.15 - .75 * s ** 2.4)
        for h in (-1, 1):
            side = q * h; up = -.12 if h * q.y < 0 else .1; f = .46 + lit + .34 * (o.x * SUN.x + .3) + (.13 if side.dot(V((-.6, .4, 0))) > 0 else -.13) + .16 * sin(s * pi) - .2 * s * s
            C.leaf(b, side * 1. + t * .85 + V((0, 0, -.38 + up)), V((side.x * .3, -.5, .8)), l * rnd.uniform(.9, 1.1), 1.75, tone(T, f + rnd.uniform(-.05, .05) + (.05 if i % 2 else -.05)), V((side.x * .5 - .1, -.3 + side.y * .3, .8)), .35, -.06)
    C.leaf(at(.98), at(1) - at(.9), V((0, -.5, .8)), 4, 1.6, tone(T, .5 + lit), V((0, -.3, .8)))
    if rib: limb([at(s / 5) for s in range(6)], .55, .2, rib, 6, 3)


def palm(v):
    """Palms that lean with the sea wind: one alone, a crossing pair, and a stout one that has seen storms."""
    T = [tones('#0c2438', '#14504c', '#2a8456', '#6cbc5a', '#c8ec86'), tones('#0e2a3a', '#1c5644', '#44883e', '#94bc48', '#e4ee86'), tones('#0c2440', '#165058', '#2a8874', '#62bc90', '#b8ecb4')][v]; B = bark('#33262e', '#7c6250', '#b4967a', seed=v + 28, scale=.7); RB = plain('#5e7c3c', .7); N = plain('#4a3630', .85); CO = plain('#6a4226', .6); C = Cards(); rnd = random.Random(v + 100)
    def trunk(pts, r0, r1, seed):
        P = limb(pts, r0, r1, B, 14, 7, flare=.5, fl=.12, seed=seed)
        for i in range(1, len(P) - 1):
            f = i / (len(P) - 1); d = (P[i + 1] - P[i - 1]).normalized(); r = (r0 + (r1 - r0) * f) * 1.12; cyl(P[i] - d * .35, P[i] + d * .35, r, r * 1.1, N, 14)
        return P[-1]
    def crown(p, R, n, a0, s0, big=6.4):
        for i in sorted(range(n), key=lambda i: -sin(a0 + i / n * tau)):
            a = a0 + i / n * tau + rnd.uniform(-.12, .12); far = sin(a) > .2; frond(C, p + V((0, .5 if far else -.5, 0)), a, R * rnd.uniform(.9, 1.1) * (1.02 if abs(cos(a)) > .5 else .9), T, rnd.uniform(.5, .75) + (.25 if far else 0), rnd.uniform(.95, 1.2), big, -.14 if far else .02, s0 + i, rib=RB)
        for q in range(4): a = q / 4 * tau + a0; ball(p + V((cos(a) * 2, -1.4 + sin(a) * 1, -1.8)), 1.75, CO, 2)
    def star(x, R, n, a0, h=54): shadow([(x + cos(a0 + i / n * tau) * R * f, 3 + sin(a0 + i / n * tau) * R * f * .62, h, 4.6 - f * 2.8, 4.6 - f * 2.8, 2) for i in range(n) for f in (.15, .35, .5, .64, .77, .88, .97)])
    if v == 0: top = trunk([(-9, 3, -1), (-6, 3, 18), (0, 3, 38), (8, 3, 56)], 2.7, 1.6, 1); crown(top, 23, 10, .3, 0); star(8, 22, 10, .3)
    elif v == 1:
        a = trunk([(4, 4, -1), (1, 4, 14), (-5, 4, 30), (-11.4, 4, 42)], 2.2, 1.4, 2); b = trunk([(-3, 2, -1), (0, 2, 18), (7, 2, 38), (11, 2, 58)], 2.5, 1.5, 3); crown(a, 15, 8, .1, 20, 5.); crown(b, 19.5, 10, .5, 40, 5.8); star(-11.4, 14, 8, .1, 40); star(11, 19, 10, .5)
    else: top = trunk([(0, 3, -1), (1.6, 3, 12), (1, 3, 28), (-1, 3, 45)], 4.1, 2.6, 4); crown(top, 21, 13, .15, 60, 7.4); crown(top + V((0, 1, 5)), 13, 7, .5, 80, 5.6); star(-1, 20, 13, .15, 42)
    C.build(leafmat(ao=3., depth=.55)); x = {0: -9, 1: 0, 2: 0}[v]; S = plain('#c8ac84', .95)
    for i in range(5): a = pi + i / 4 * pi; ball((x + cos(a) * 4, 3 + sin(a) * 2.4, -.3), (3.4, 2, 1.3), S, 2)
    tufts(7, 4, 8, T, 4, seed=v, y=3) if v else None


def mangrove(v):
    """Standing on its own roots above the water."""
    T = [tones('#0c2230', '#173f3a', '#33683c', '#6c9444', '#b8c470'), tones('#14202c', '#2c4434', '#5a6c34', '#94963e', '#d8cc74')][v]; B = bark('#1e1822', '#503c38', '#86684e', moss='#3a5a4a', seed=v + 32, amount=.35, low=8); B2 = bark('#33262c', '#74564a', '#ae8c68', moss='#4a7452', seed=v + 33, amount=.3, low=6); rnd = random.Random(v + 110); y = 3
    if v == 0:
        limb([(0, y, 15), (-1, y, 24), (1, y, 31), (0, y, 38)], 3.8, 2.4, B, 16, 6, .1, 5, seed=61, lump=.04); arms = [((0, y, 28), (-10, y, 35), (-20, y, 39)), ((0, y, 30), (10, y, 37), (21, y, 41)), ((0, y, 34), (-2, y, 43), (-3, y, 50))]
        cl = dome(6, -17, 3, 42, 10, 6, 7, 6.4, 2, .72) + dome(6, 17, 3, 44, 10, 6, 7, 6.4, 5, .72) + dome(7, 0, 4, 49, 11, 6, 9, 6.8, 9, .75); foot = [(-25, 1), (-18, -5), (-9, -2), (-3, -8), (6, -4), (12, -9), (18, 0), (25, -4), (-12, 8), (13, 9)]; h = 18
    else:
        limb([(-6, y, 16), (-4, y, 24), (4, y, 31), (12, y, 38)], 3.8, 2., B, 16, 6, .1, 5, seed=62, lump=.04); arms = [((-3, y, 24), (-12, y, 32), (-19, y, 38)), ((10, y, 36), (17, y, 43), (20, y, 48)), ((5, y, 32), (2, y, 41), (1, y, 49))]
        cl = dome(6, -18, 3, 41, 8.6, 5, 7, 6, 3, .72) + dome(11, 10, 4, 47, 15, 7, 10, 7, 6, .74); foot = [(-26, -1), (-20, -6), (-14, 1), (-8, -8), (-1, -3), (5, -8), (12, -1), (-16, 8), (4, 8)]; h = 19
    x0 = 0 if v == 0 else -6
    for i, (x, q) in enumerate(foot): s = 1 if x > x0 else -1; limb([(x0 + s * .8, y + q * .1, h + rnd.uniform(-1, 4)), (x0 + (x - x0) * .5, y + q * .45, h - 1 + rnd.uniform(-2, 1.5)), (x0 + (x - x0) * .88, y + q * .85, h * .48), (x, y + q, -1.5)], 1.5, 1., B2 if q < -3 else B, 9, 6, lump=.08, seed=i)
    for i in range(4): x, q = foot[i * 2]; limb([(x0 + (x - x0) * .6, y + q * .5, h - 4), (x0 + (x - x0) * .5, y + q - 1, h * .4), (x0 + (x - x0) * .42 + 1, y + q - 1.5, -1.5)], .85, .6, B, 7, 5, seed=i + 40)
    for a in arms: limb(a, 1.9, .8, B, 10, 5)
    for x, z, l in ((-14, 37, 15), (-9, 36, 10), (13, 38, 17), (18, 41, 13)) if v == 0 else ((-14, 35, 12), (15, 41, 20), (19, 44, 14)): limb([(x, 2, z), (x + .6, 1.6, z - l * .5), (x, 1.4, z - l)], .45, .28, B, 6, 4)
    shadow(cl); foliage(cl, T, 2.7, 1.05, v + 110, wide=.7)
    C = Cards()
    for i, (x, q) in enumerate(foot[:8]): [C.leaf(V((x + rnd.uniform(-1.6, 1.6), y + q - .4, -.2)), V((rnd.uniform(-.5, .5), -.2, 1)), V((0, -1, .4)), rnd.uniform(1.6, 3), 1., tone(GRASS, rnd.uniform(.4, .9)), V((-.2, -.3, 1)), .3) for _ in range(4)]
    C.build(leafmat(.7, 2., .5), True)


def apple(v):
    """The orchard: a round one, and a crooked one with a basket under it."""
    T = [tones('#10283a', '#1e5040', '#3a8040', '#78b44a', '#c8e274'), tones('#14283a', '#2a5638', '#588638', '#9cb844', '#e2e67c')][v]; B = bark('#281c26', '#5e463c', '#947256', moss='#4a7440', seed=v + 35, amount=.25); R = plain('#e02c30', .3); R2 = plain('#ff6a4a', .3); rnd = random.Random(v + 120)
    if v == 0:
        limb([(0, 3, -1), (.8, 3, 9), (-.4, 3, 18), (0, 3, 28)], 3, 2.1, B, 16, 6, .07, 5, .5, .35, 1., seed=71); roots(5, 3, 4.4, B, .4, seed=71, th=1.3); cl = dome(11, 0, 3.6, 36, 13.6, 7, 11, 6.2, 13, .84) + [(0, 1, 38, 8, 6, 6)]
        for e in ((-10, 3, 32), (10, 3, 33)): limb([(0, 3, 17), (e[0] * .5, 3, 25), e], 1.4, .7, B, 8, 4)
    else:
        limb([(-3, 3, -1), (-4, 3, 7), (0, 3, 14), (1, 3, 20)], 3.1, 2.2, B, 16, 6, .08, 5, .5, .4, 1.4, seed=72); roots(5, 3, 4.4, B, .8, seed=72, th=1.3, x=-3); limb([(0, 3, 17), (-6, 3, 25), (-11, 3, 34)], 1.7, .8, B, 9, 5); limb([(1, 3, 18), (7, 3, 26), (12, 3, 31)], 1.7, .8, B, 9, 5); limb([(1, 3, 19), (2, 3, 30), (1, 3, 38)], 1.6, .8, B, 9, 5)
        cl = dome(6, -11, 3, 36, 6.6, 5, 7, 5.6, 5, .8) + dome(5, 13, 2, 33, 5.6, 4, 5, 5, 3, .8) + dome(6, 2, 4, 42, 7, 5, 7, 5.6, 7, .8)
    foliage(cl, T, 2.5, 1.05, v + 120); shadow(cl); hung = []
    for c in sorted(cl, key=lambda c: c[1]):
        for _ in range(9):
            a = rnd.uniform(-1.1, 1.1); d = V((sin(a) * .8, -cos(a) * .85, rnd.uniform(-.45, .35))); p = V((c[0] + d.x * c[3], c[1] + d.y * c[4] - .6, c[2] + d.z * c[5])); s = V((p.x, p.y + p.z * .84))
            if any(((s - V((o.x, o.y + o.z * .84))).length < 5.4) for o in hung) or any(e is not c and (V((p.x - e[0], 0)).x / e[3]) ** 2 + ((p.y - e[1]) / e[4]) ** 2 + ((p.z - e[2]) / e[5]) ** 2 < 1.05 for e in cl) or len(hung) > 12: continue
            hung.append(p); nocast(ball(p, (1.5, 1.4, 1.5), R, 2)); nocast(ball(p + V((-.5, -.9, .75)), .62, R2, 2))
    for x, y in ((-8, -3), (7, -4), (10, -1)) if v == 0 else ((-11, -3), (3, -5)): ball((x, y, .9), (1.4, 1.3, 1.2), R, 2); ball((x - .4, y - .7, 1.6), .55, R2, 2)
    if v == 1:
        W = plain('#b0803e', .8); W2 = plain('#7a5428', .85); x, y = 11, -2.4; cyl((x, y, 0), (x, y, 5), 3.6, 4.6, W, 18)
        for z in (1.4, 3.2, 4.8): cyl((x, y, z), (x, y, z + .6), 4. + z * .14, 4.05 + z * .14, W2, 18)
        for i in range(6): a = i / 6 * tau; q = 0 if i == 5 else 2.5; ball((x + cos(a) * q, y + sin(a) * q, 5.8 + (1 if i == 5 else 0)), 1.6, R, 2); ball((x + cos(a) * q - .5, y + sin(a) * q - .8, 6.7 + (1 if i == 5 else 0)), .55, R2, 2)
    tufts(10, 4, 10, seed=v + 120, h=3.)


def blossom(v):
    """A sapling in a garden: white on a stake, and lilac with two stems."""
    T = [tones('#3c4070', '#7c7cac', '#bcb4cc', '#e8dcd8', '#fff4e0'), tones('#30225e', '#66469c', '#9a74cc', '#c4a0ec', '#ecd8ff')][v]; G = tones('#143040', '#2a6a48', '#5aa050', '#a4d46a'); B = bark('#2c2028', '#64483e', '#98745a', seed=v + 38)
    if v == 0:
        limb([(0, 2, -1), (.5, 2, 8), (0, 2, 16)], 1.25, .8, B, 10, 5, flare=.4, fl=.2); W = wood('#a47a4c', 'z', seed=4); box(3, 4.4, 1, 2.4, -1, 15, W, .2); cyl((0, 1.6, 10), (4, 1.6, 10.6), .55, .55, plain('#d8c08a', .8), 8); cl = [(0, 2, 22.4, 4.8, 4.2, 4), (-5, 2, 18, 4.4, 3.8, 3.4), (5, 2, 18.6, 4.4, 3.8, 3.4), (0, .4, 16.8, 4.4, 3.6, 3.2)]
    else:
        limb([(-.6, 2, -1), (-2, 2, 8), (-5, 2, 15)], 1.1, .7, B, 10, 5, flare=.4, fl=.2); limb([(.4, 2, -1), (2, 2, 9), (4, 2, 17)], 1.1, .7, B, 10, 5, flare=.4, fl=.2); cl = [(-6, 2, 17, 4.2, 3.8, 3.4), (-2, 1, 14.4, 3.2, 2.8, 2.6), (4.6, 2.4, 22.4, 4.4, 3.8, 3.8), (1.4, 1, 19, 3.8, 3.4, 3.2), (7.4, 1, 17, 3.8, 3.4, 3)]
    shadow(cl); foliage(cl, G, 2., .5, v + 130, wide=.7, core=.8); foliage(cl, T, 1.9, .95, v + 131, petal=True, core=0, out=1.1, jit=.12); tufts(8, 2, 6, seed=v + 130, h=2.8, y=2); litter(12, 8, T[2:], 1.4, seed=v, petal=True, y=2, r0=2, dx=1)


# --- dead wood on the ground ----------------------------------------------------------------------------------------
def shroom(p, r, h, cap, stem='#e8dcc4', tilt=0., lit=0.):
    x, y, z = p; cyl((x, y, z - .4), (x + tilt, y, z + h), r * .34, r * .26, plain(stem, .6), 9); m = glow(cap, lit) if lit else plain(cap, .4); o = ball((x + tilt, y, z + h), (r, r, r * .62), m, 3)
    for w in o.data.vertices: w.co.z = max(w.co.z, z + h - r * .12)
    return o


def rings(p, r, d=(0, 0, 1), seed=0, k=(1, 1)):
    """A sawn face with its years."""
    p, d = V(p), V(d).normalized(); W = [plain(c, .85) for c in ('#5a4034', '#c89c66', '#a87a4a', '#d8b07a', '#a87a4a')]
    for i, q in enumerate((1.02, .88, .62, .42, .2)): cyl(p + d * i * .1, p + d * (i * .1 + .14), r * q, r * q, W[i], 22)


def ferns(x, y, n, l, T=GRASS, seed=0, a0=0., a1=tau):
    rnd = random.Random(seed); C = Cards()
    for i in range(n): frond(C, V((x, y, 0)), a0 + (a1 - a0) * i / max(1, n - 1), l * rnd.uniform(.8, 1.15), T, 1.1, 1.3, l * .3, .05, seed + i, n=8)
    return C.build(leafmat(.7, 1.6, .4), True)


def stump(v):
    B = bark('#2a1e2a', '#6e5444', '#a88462', moss='#4e7c44', seed=v + 42, amount=.36, low=7); y = 2.4; rnd = random.Random(v + 140)
    if v == 0: limb([(0, y, -1), (0, y, 3), (0, y, 6)], 5.6, 4.7, B, 24, 5, .06, 7, .25, .6, cap=0); rings((0, y, 5.8), 4.7); roots(7, 4.6, 3.6, B, .2, y, 3, 1.5, 81); shroom((5.8, -1, 0), 1.9, 2.2, '#e8883a'); shroom((3.6, -2.4, 0), 1.3, 1.2, '#f0a24a')
    elif v == 1:
        limb([(0, y, -1), (0, y, 2.4), (.3, y, 5)], 5.2, 4.2, B, 24, 5, .08, 6, .3, .6, cap=0); roots(6, 4.4, 3.6, B, .5, y, 3, 1.5, 82); cyl((.3, y, 4.6), (.3, y, 5.1), 3.6, 3.6, plain('#160e14', 1), 20); W = plain('#c89c66', .9)
        for i in range(12): a = i / 12 * tau; q = V((.3 + cos(a) * 3.7, y + sin(a) * 3.7, 3.6)); h = 2 + 6.4 * max(0, cos(a - 2.4)) ** 1.5 + rnd.uniform(0, 1.6); limb([q, q + V((cos(a) * .3, sin(a) * .3, h * .5)), q + V((cos(a) * .4, sin(a) * .3, h))], 1.25, .2, B if i % 3 else W, 7, 3, seed=i)
    else:
        limb([(0, y, -1), (0, y, 2), (0, y, 4)], 5.8, 5, B, 24, 5, .07, 7, .25, .6, cap=0); rings((0, y, 3.8), 5); roots(7, 4.8, 3.6, B, .7, y, 2.4, 1.5, 83); limb([(1.4, y, 4), (1.8, y, 6), (1, y, 8)], .6, .35, plain('#6a9a4a', .7), 7, 4)
        C = Cards(); T = tones('#1c5040', '#4a9a4c', '#a4d860', '#e0f49a')
        for a, l in ((-.5, 4), (3.5, 4), (1.2, 2.6), (5, 3)): C.leaf(V((1.2, y - .3, 7.6)), V((cos(a), -.3, sin(a) * .5 + .4)), V((0, -.7, .7)), l, 2.4, tone(T, .55 - cos(a) * .2), V((-.2, -.4, .8)), .45)
        C.build(leafmat(), True); shroom((-5, -1.8, 0), 1.6, 1.8, '#d8485a')
    tufts(7, 5.4, 8, seed=v + 140, h=2.6, y=y)


def log(v):
    B = bark('#2a1e2a', '#6a5042', '#a07c5c', seed=v + 45, top='#5a8c48', moss='#4e7c44', amount=.35, low=5, patch=(.72, .5, .2)[v]); y = 2.; rnd = random.Random(v + 150)
    if v == 0:
        a, b = V((-15, y + 2.6, 4.4)), V((14, y - 2, 4.2)); d = V((1, -.62, .16)).normalized(); limb([a, (a + b) / 2 + V((0, .6, .3)), b], 4.6, 4.2, B, 24, 7, .05, 7, lump=.02, seed=1, cap=0); rings(b - d * .4, 4.2, d); limb([(-5, y, 7), (-7, y - 1, 10.6), (-10, y - 1, 12.4)], 1.4, .9, B, 9, 4, cap=0); rings((-10, y - 1, 12.4), .9, (-.8, 0, .6))
        for x, q, r in ((3.4, 7.6, 2.2), (6.6, 7.2, 1.6), (.4, 8, 1.4)): shroom((x, y - 1.6, q - .4), r, 1.8, '#e8883a')
    elif v == 1:
        a, b = V((15, y + 2.4, 4.8)), V((-13, y - 2.4, 5)); limb([a, (a + b) / 2, b], 4.3, 5.2, B, 24, 7, .06, 7, lump=.02, seed=2, cap=0); d = V((-1, -.7, .16)).normalized(); cyl(b - d * 1.4, b + d * .5, 5.1, 5., plain('#b88a56', .85), 26); cyl(b, b + d * .8, 3.8, 3.8, plain('#0a060c', 1), 26); ferns(9, -2.8, 6, 6, seed=3, a0=pi - .2, a1=tau + .2)
        for x in (-4.4, -.6, 3.4): cyl((x, y - 4.6, 5.4 - abs(x) * .1), (x, y - 4.8, 6 - abs(x) * .1), 1.7, 2, plain('#f0b878', .5), 14)
    else:
        limb([(-16, y + 1, 4), (-6, y, 4.2), (1, y, 4)], 3.4, 3.8, B, 22, 6, .06, 6, seed=3, cap=.2); limb([(5, y - .6, 3.4), (10, y - 1.4, 3.2), (16, y - 2.4, 2.4)], 3.4, 2.2, B, 20, 6, .06, 6, seed=4, cap=.3); W, W2 = plain('#d8ac72', .9), plain('#a87a4a', .9)
        for i in range(9): a = i / 9 * tau; h = rnd.uniform(1.6, 3.6); q = V((.8, y + cos(a) * 2.4, 4 + sin(a) * 2.4)); cyl(q, q + V((h, -.2, 0)), 1.2, .15, W if i % 2 else W2, 6); q = V((5.2, y - .6 + cos(a) * 2.1, 3.4 + sin(a) * 2.1)); cyl(q, q - V((h * .6, 0, 0)), 1.1, .15, W2 if i % 2 else W, 6)
        for x, z, e in ((-10, 7, (-13, y, 14)), (11, 5, (15, y - 1, 11)), (-4, 7, (-3, y, 11))): limb([(x, y, z), ((x + e[0]) / 2, y, z + (e[2] - z) * .6), e], 1.1, .4, B, 8, 4)
        shroom((-7, y - 4.4, 0), 1.8, 2, '#d8485a'); shroom((-10, y - 4, 0), 1.2, 1.3, '#d8485a')
    tufts(12, 9, 16, seed=v + 150, h=3, y=y - 1, k=.32, front=.9)


# --- the hollow tree --------------------------------------------------------------------------------------------------
def lampat(x, y, z, col=(1, .62, .28), power=900., size=1.2):
    """Light from a window or a lantern on the bark round it; the ground pass leaves it out."""
    l = bpy.data.lights.new('spot', 'POINT'); l.energy = power; l.color = col; l.shadow_soft_size = size; o = bpy.data.objects.new('spot', l); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); nocast(o)


def hoop(c, r, w, mat, a0=0., a1=tau, n=30, d=(0, -1, 0), k=1.):
    """A ring that looks along d."""
    c, d = V(c), V(d).normalized(); u = V((0, 0, 1)).cross(d).normalized(); q = d.cross(u); P = [c + u * cos(a0 + (a1 - a0) * i / n) * r + q * sin(a0 + (a1 - a0) * i / n) * r * k for i in range(n + 1)]
    for i in range(n): cyl(P[i], P[i + 1], w, w, mat, 8); ball(P[i + 1], w, mat, 2)
    return P


def window(x, y, z, r, turnx=0., box_=True, seed=0, col='#ffc454'):
    """A round lit window with a frame, a cross and a flower box."""
    F = plain('#6a4630', .7); d = V((turnx, -1, .1)).normalized(); c = V((x, y, z)); cyl(c + d * -3, c + d * .6, r * 1.05, r * 1.05, F, 26); cyl(c + d * .5, c + d * .9, r, r, glow(col, 1.35), 26); hoop(c + d * 1., r, .85, plain('#8c6040', .7), d=d)
    u = V((0, 0, 1)).cross(d).normalized(); q = d.cross(u)
    for w in (u, q): cyl(c + d * 1.1 - w * r, c + d * 1.1 + w * r, .42, .42, F, 6)
    if box_:
        b = c - q * (r + 1.6) + d * 1.8; cyl(b - u * r * 1.05, b + u * r * 1.05, 1.2, 1.2, plain('#8c5a38', .8), 8); rnd = random.Random(seed); C = Cards(); T = tones('#1f5a3c', '#4a9a4c', '#a4d860')
        for i in range(16): C.leaf(b + u * rnd.uniform(-r, r) + V((0, -.6, .6)), V((rnd.uniform(-.6, .6), -.4, rnd.uniform(-.3, 1))), V((0, -.8, .6)), 2.2, 1.3, tone(T, rnd.random()), V((-.2, -.5, .7)))
        C.build(leafmat())
        for i in range(4): ball(b + u * (i - 1.5) * r * .55 + V((0, -1.2, 1.5 + (i % 2) * .5)), .95, plain(('#ff7ab0', '#ffe07a', '#ffffff', '#ff9a5a')[(i + seed) % 4], .5), 2)
    lampat(*(c + d * 5), power=420)


def lantern(x, y, z, l, col='#ffb04a', s=1.):
    K = plain('#241a26', .5); cyl((x, y, z + 3), (x, y, z - l), .62, .62, plain('#a88c60', .8), 6); z -= l; cyl((x, y, z), (x, y, z - 1.6 * s), .5 * s, 2.7 * s, K, 12); ball((x, y, z - 4 * s), (2.4 * s, 2.4 * s, 2.7 * s), glow(col, 1.7), 3); cyl((x, y, z - 6.2 * s), (x, y, z - 7.2 * s), 1.8 * s, 1.5 * s, K, 12)
    for i in range(4): a = i / 4 * tau + .78; cyl((x + cos(a) * 2.5 * s, y + sin(a) * 2.5 * s, z - 1.4 * s), (x + cos(a) * 1.8 * s, y + sin(a) * 1.8 * s, z - 6.4 * s), .3, .3, K, 5)
    lampat(x, y - 1, z - 4 * s, power=700)


def giant(v):
    """The hollow tree of Whisper Woods. Somebody lives in it, on five floors."""
    B = bark('#33242e', '#7c5e4e', '#b8926c', moss='#5a9450', seed=50, amount=.45, low=46, scale=.5); BR = bark('#2e202a', '#70544a', '#a88462', moss='#5a9450', seed=51, amount=.5, low=13, scale=.6); BB = bark('#2c2028', '#6a5046', '#9c7a5e', seed=52, scale=.6); rnd = random.Random(77); y = 3
    # The trunk: a twisted column with deep ridges and a wide foot.
    limb([(0, y, -2), (-1, y, 16), (1.5, y, 40), (-1, y, 66), (0, y, 92), (0, y, 108)], 21, 19, B, 72, 9, .075, 9, .55, .26, 1.6, .006, seed=60)
    R = lambda z: 20.6 * (1 + .55 * max(0., 1 - z / 28.6) ** 2); front = lambda x, z: y - math.sqrt(max(1., R(z) ** 2 - x * x))
    # Roots: two that hold the door between them, the others where they please, one with a gate under it.
    for i, (a, l, th, h) in enumerate(((-2.28, 40, 6.2, 15), (-.92, 40, 6.2, 15), (-2.95, 50, 6.6, 17), (-.2, 52, 6.4, 17), (3.5 - tau, 38, 5, 13), (.32, 44, 5, 13), (2.5, 40, 5, 12), (.9, 34, 5, 12), (-2.62, 32, 4.2, 9), (-.55, 34, 4.2, 9))):
        k = .72; c, q = cos(a), sin(a) * k; w = rnd.uniform(-.14, .14)
        limb([(c * 15, y + q * 17, h + 5), (c * 25, y + q * 26, h * .5), (cos(a + w) * (25 + l * .4), y + sin(a + w) * k * (25 + l * .4), h * .24), (cos(a + w * 2) * (25 + l * .75), y + sin(a + w * 2) * k * (25 + l * .75), 1.2), (cos(a + w * 3.5) * (25 + l), y + sin(a + w * 3.5) * k * (25 + l), -2)], th, 1.2, BR, 18, 7, .08, 5, .25, .2, 1., .03, seed=i)
        p = V((cos(a + w) * (25 + l * .45), y + sin(a + w) * k * (25 + l * .45), h * .2)); e = a + (.5 if i % 2 else -.5); limb([p, p + V((cos(e) * l * .2, sin(e) * k * l * .2, -.6)), p + V((cos(e + .2) * l * .42, sin(e + .2) * k * l * .42, -h * .2 - 2))], th * .5, .8, BR, 12, 5, seed=i + 20)
    # Branches.
    arms = [((-6, y, 88), (-28, 1, 103), (-52, 0, 108), (-70, 1, 116)), ((-6, y, 98), (-22, 4, 122), (-40, 5, 142)), ((0, y, 100), (-3, 5, 132), (2, 6, 164)), ((6, y, 98), (24, 4, 120), (44, 5, 140)), ((7, y, 90), (30, 0, 103), (54, -1, 110), (72, 0, 118)), ((2, -8, 98), (6, -12, 114), (14, -12, 126)), ((-4, -8, 98), (-12, -12, 112), (-20, -11, 124))]
    for i, a in enumerate(arms): limb(a, (7, 7.4, 8.4, 7.2, 6.6, 4.6, 4.6)[i], 2, BB, 18, 7, .06, 5, .3, .3, 1., .03, seed=i + 40)
    # The crown: seven domes of leaves, light on the left shoulder, night on the right.
    T = tones('#0c2034', '#143c3e', '#245e44', '#468a48', '#86ba54', '#cede78'); cl = []; F = Cards(); rnd2 = random.Random(5)
    for n, x, q, z, W, D, H, r, o in ((17, -55, 3, 119, 24, 8, 17, 8.4, .02), (17, 57, 3, 121, 24, 8, 17, 8.4, -.02), (17, -33, 6, 142, 24, 9, 19, 9.6, .03), (17, 36, 6, 143, 24, 9, 19, 9.6, -.02), (20, 1, 8, 157, 29, 10, 23, 10, .02), (12, -18, -6, 128, 19, 6, 13, 8.8, 0), (12, 21, -6, 129, 19, 6, 13, 8.8, 0), (9, 1, -9, 141, 15, 5, 13, 8.8, .02)):
        F.core((x, q + 2, z + H * .3), (W * .98, D, H * .82), lambda n: tone(T, .1 + .12 * n.z), lambda n: n, 20, 12)
        for c in dome(n, x, q, z, W, D, H, r, n + int(x), .8, .2): e = rnd2.choice((.62, .8, 1, 1, 1.12)); cl.append((c[0], c[1], c[2], c[3] * e * rnd2.uniform(1, 1.3), c[4] * e, c[5] * e * rnd2.uniform(.85, 1.05), o))
        for i in range(7): t = rnd2.uniform(-.3, pi + .3); cl.append((x + cos(t) * (W + 4), q + 1, z + max(-3, sin(t) * (H + 3)), rnd2.uniform(3.6, 5.4), 3.6, rnd2.uniform(3, 4.4), o))
    F.build(leafmat()); foliage(cl, T, 3.1, 1., 91, body=.2, gain=.84, mid=.13); C = Cards()
    # Vines, with buds that shine a little.
    for i, (x, q, z, l) in enumerate(((-72, 0, 113, 26), (-64, -2, 111, 17), (-40, -3, 114, 15), (-30, -8, 124, 22), (34, -8, 124, 20), (42, -3, 114, 13), (66, -2, 112, 18), (75, 0, 114, 30), (-12, -12, 126, 11), (12, -12, 126, 13))):
        lock(C, V((x, q, z)), l, T, .62 - x * .0022, rnd, 3.4, 2.8, fade=.22)
        if i in (0, 3, 4, 7): ball((x, q - 2, z - l - 1), (1.3, 1.3, 1.7), glow('#9af0d8', 1.2), 2)
    C.build(leafmat())
    # The door: round, blue, with a window, between two lamps and three steps.
    W = wood('#8a5c3a', 'x', seed=3); D = wood('#2f7a80', 'z', seed=4); GO = plain('#f0b848', .25, .9); dz = 14.5; dy = front(0, 4) - 3; cyl((0, dy + 9, dz), (0, dy, dz), 15.4, 15.4, W, 44); hoop((0, dy, dz), 14.6, 1.9, wood('#a8744a', 'x', seed=5), n=40); cyl((0, dy + 1, dz), (0, dy - .6, dz), 12.8, 12.8, D, 44)
    for x in (-8, -4, 0, 4, 8): h = math.sqrt(12.4 ** 2 - x * x); box(x - .22, x + .22, dy - .9, dy - .4, dz - h, dz + h, plain('#16383e', .8), 0)
    for z in (-6.5, 7): h = math.sqrt(12.4 ** 2 - z * z); box(-h, h * .2, dy - 1.4, dy - .5, dz + z - .8, dz + z + .8, plain('#3a3442', .4, .7), .2)
    cyl((0, dy - .4, dz + 3), (0, dy - 1.2, dz + 3), 4.2, 4.2, glow('#ffc454', 1.4), 24); hoop((0, dy - 1.2, dz + 3), 4.2, .7, W, n=24); cyl((-4, dy - 1.4, dz + 3), (4, dy - 1.4, dz + 3), .4, .4, W, 6); cyl((0, dy - 1.4, dz - 1), (0, dy - 1.4, dz + 7), .4, .4, W, 6); ball((8.6, dy - 1.8, dz - 1), 1.35, GO, 2)
    S = [plain(c, .85) for c in ('#7c7a90', '#8c88a0', '#6c6a82')]
    for i, (w, d, z) in enumerate(((14, 6.5, 2.2), (12.5, 13, 1.2), (10, 19.5, .5))): o = cyl((0, 0, 0), (0, 0, z), w, w * .95, S[i], 26, .3); o.scale = (1, .38, 1); o.location = (rnd.uniform(-1, 1), dy - d + 2, 0)
    for s in (-1, 1): p = V((s * 17.6, dy + .5, 27)); limb([p + V((-s * 1.5, 4, 0)), p + V((s * .8, 0, 2.4)), p + V((s * 2.4, -2, .6))], .8, .5, BB, 8, 5); lantern(p.x + s * 2.4, p.y - 2, 28, 1.4, '#ffb04a', .95)
    lampat(0, dy - 9, 16, power=1500)
    # Windows, one for every floor.
    for i, (x, z, r) in enumerate(((-9.5, 45, 4.6), (9.6, 53, 4.2), (-7, 72, 4.4), (-14.5, 92, 3.2))): window(x, front(x, z) - 1.2, z, r, x * .035, i != 3, i)
    # The balcony on the right, with a door behind it, and the ladder.
    PL = wood('#b07c50', 'x', seed=6); PO = plain('#d0a070', .7); bx, bz = 21, 66; by = front(17, bz) + 1; cyl((bx, by, bz - 1.4), (bx, by, bz), 11, 11.4, PL, 32); hoop((bx, by, bz - .7), 11.4, .75, W, d=(0, -.02, -1), n=36)
    for q, e in ((-7, -5), (0, -7), (7, -3)): limb([(bx + q * .3 - 6, by + 5, bz - 15), (bx + q * .7 - 2, by + e * .4, bz - 9), (bx + q, by + e, bz - 1.4)], 1.3, .9, BB, 9, 5)
    ax, az = 13, bz + 8.6; ay = front(ax, az) - .6; cyl((ax, ay + 6, az), (ax, ay, az), 6.6, 6.6, W, 30); box(ax - 6.6, ax + 6.6, ay, ay + 6, bz, az, W, .2); cyl((ax, ay + .2, az), (ax, ay - .5, az), 5, 5, glow('#ffb84a', 1.25), 26); box(ax - 5, ax + 5, ay - .5, ay + .2, bz + .2, az, glow('#ffb84a', 1.25), 0); box(ax - .5, ax + .5, ay - .9, ay - .4, bz, az + 5, W, .1); box(ax - 5, ax + 5, ay - .9, ay - .4, az - 1.6, az - .7, W, .1)
    P = [V((bx + cos(a) * 10.6, by + sin(a) * 10.6, bz)) for a in (-2.75, -2.3, -1.85, -1.1, -.62, -.1, .4)]
    for i, p in enumerate(P):
        cyl(p, p + V((0, 0, 6.6)), .75, .75, PO, 7); ball(p + V((0, 0, 7.2)), 1.05, PO, 2)
        if i and i != 3: cyl(P[i - 1] + V((0, 0, 5.4)), p + V((0, 0, 5.4)), .65, .65, PO, 6); cyl(P[i - 1] + V((0, 0, 2.8)), p + V((0, 0, 2.8)), .4, .4, PO, 6)
    lampat(bx - 2, by - 5, bz + 7, power=900)
    RO = plain('#e4c890', .8); RU = plain('#c49460', .7); lx, ly = bx + 1.2, by - 11; sway = lambda f: V((lx + sin(f * 2.6) * 1.6 + f * 11, ly - .8 - f * 7, bz * (1 - f) + .6))
    for s in (-1, 1): limb([sway(f / 6) + V((s * 3.4, 0, 0)) for f in range(7)], .55, .55, RO, 7, 5)
    for i in range(12): p = sway((i + .7) / 12.4); cyl(p + V((-3.8, -.2, 0)), p + V((3.8, -.2, 0)), .8, .8, RU, 8)
    # A stovepipe, crooked like everything else.
    K = plain('#4a4658', .5, .6); K2 = plain('#6a6680', .4, .6); limb([(-15, front(-15, 80) + 3, 80), (-22, front(-15, 80), 81), (-24, front(-15, 80), 86), (-24, front(-15, 80), 96)], 1.9, 1.9, K, 14, 6); q = front(-15, 80); cyl((-24, q, 95), (-24, q, 96.4), 2.6, 2.6, K2, 14); cyl((-24, q, 98), (-24, q, 101), 3.6, .4, K2, 14)
    for a in (0, 2.1, 4.2): cyl((-24 + cos(a) * 1.8, q + sin(a) * 1.8, 96), (-24 + cos(a) * 1.8, q + sin(a) * 1.8, 98.4), .3, .3, K, 5)
    # Mushrooms: shelves up the left side, a few at the foot that sing at night.
    for a, z, r in ((-2.86, 31, 4.4), (-2.8, 43, 3.6), (-2.9, 58, 4), (-2.74, 63.5, 2.8), (-.34, 36, 4), (-.28, 43, 3)):
        p = V((cos(a) * R(z) * 1.02, y + sin(a) * R(z) * 1.02, z)); o = ball(p, (r, r, r * .42), plain('#e09a50', .5), 3); cyl(p - V((0, 0, r * .16)), p - V((0, 0, r * .3)), r * .97, r * .8, plain('#f4dcae', .6), 20)
    for x, q, r, h in ((-33, -27, 2.6, 4.4), (-37.4, -25, 1.8, 2.8), (-29.6, -29, 1.6, 2.4), (42, -23, 2.4, 4), (46, -21, 1.6, 2.6), (-52, -12, 1.8, 2.6)): shroom((x, q, 0), r, h, '#4ad8c4', '#c8f4e8', lit=.45)
    # Lanterns along the branches, all at different heights.
    for x, q, z, l, c, u in ((-62, -3, 110, 13, '#ffb04a', 1.15), (-47, -4, 105, 21, '#ff8a4a', 1.25), (-38, -4, 104, 5, '#ffd070', 1.1), (33, -4, 101, 15, '#ffb04a', 1.2), (50, -5, 106, 24, '#ffd070', 1.25), (64, -4, 111, 12, '#ff8a4a', 1.15)): lantern(x, q, z, l, c, u)
    # The owl that owns the left branch.
    O = plain('#a88460', .8); O2 = plain('#ecd8b0', .8); ox, oy, oz = -31, front(-15, 72) + 2, 73; limb([(-14, oy + 3, 66), (-24, oy + 1, 69.6), (-32, oy, 72.4), (-39, oy, 76)], 2.6, .9, BB, 11, 6, lump=.06, seed=70); ball((ox, oy, oz + 4), (3.4, 3, 4.6), O); ball((ox, oy - 1.6, oz + 3), (2.4, 2, 3.2), O2, 2); ball((ox, oy, oz + 8.6), (3.2, 2.8, 2.8), O)
    for s in (-1, 1): ball((ox + s * 1.5, oy - 2.3, oz + 9), (1.35, .8, 1.35), O2, 2); ball((ox + s * 1.5, oy - 2.9, oz + 9), .7, glow('#ffc83a', 1.6), 2); cyl((ox + s * 2, oy, oz + 10.6), (ox + s * 3, oy, oz + 13), .9, .1, O, 7)
    cyl((ox, oy - 2.8, oz + 8), (ox, oy - 3.6, oz + 7.2), .5, .1, plain('#f0a83a', .4), 6)
    C = Cards(); IV = tones('#123630', '#256044', '#4a9650', '#98cc62')
    for pts in (((-19, 4), (-15, 26), (-17.5, 48), (-12, 62), (-15, 82)), ((-15, 26), (-7, 34), (-2, 58), (2, 86)), ((19, 6), (16, 28), (18, 44), (13, 58)), ((3, 34), (1, 46), (5, 62))):
        path = curve([V((x, 0, z)) for x, z in pts], 9)
        for p in path:
            for i in range(5):
                x = p.x + rnd.gauss(0, 1.7); z = p.z + rnd.uniform(-2, 2); y0 = front(max(-19.4, min(19.4, x)), z) - 1.6; n = V((x / 20, -1, .35)).normalized(); C.leaf(V((x, y0, z)), V((rnd.uniform(-.8, .8), -.2, -1)), n, rnd.uniform(2.4, 3.4), 2.1, tone(IV, .55 - x * .012 + rnd.uniform(-.2, .2)), V((x / 30 - .2, -.5, .75)))
    C.build(leafmat())
    # Moss, ferns, grass and fallen leaves round the foot.
    shadow([(-46, 4, 112, 26, 14, 4), (38, 6, 112, 28, 16, 4), (0, 12, 120, 30, 16, 4), (54, 0, 108, 20, 10, 4)], .2)
    tufts(46, 34, 66, seed=61, h=4.6, k=.66, y=1, front=.8); ferns(-26, -29, 6, 10, seed=5, a0=pi - .3, a1=tau + .3); ferns(30, -29, 6, 10, seed=6, a0=pi - .3, a1=tau + .3); ferns(-60, -10, 6, 9, seed=7, a0=pi - .3, a1=tau + .3); ferns(58, -12, 5, 9, seed=8, a0=pi - .3, a1=tau + .3); litter(60, 68, T[2:], 2.4, seed=9, r0=34, dx=0)


# For pack.py (literals only): softer shadows, so that a dense wood does not drown in them, and leaves that keep their edges.
SHRINK = {'w_oak': {'dark': .66, 'smooth': .012}, 'w_birch': {'dark': .66, 'smooth': .012}, 'w_maple': {'dark': .66, 'smooth': .012}, 'w_cherry': {'dark': .66, 'smooth': .012}, 'w_willow': {'dark': .66, 'smooth': .012}, 'w_bamboo': {'dark': .66, 'smooth': .012}, 'w_fir': {'dark': .66, 'smooth': .012}, 'w_snowfir': {'dark': .66, 'smooth': .012},
          'w_snowtree': {'dark': .66, 'smooth': .012}, 'w_dead': {'dark': .66, 'smooth': .012}, 'w_palm': {'dark': .66, 'smooth': .012}, 'w_mangrove': {'dark': .66, 'smooth': .012}, 'w_apple': {'dark': .66, 'smooth': .012}, 'w_blossom': {'dark': .66, 'smooth': .012}, 'w_stump': {'dark': .66, 'smooth': .012}, 'w_log': {'dark': .66, 'smooth': .012},
          'w_giant': {'dark': .66, 'smooth': .012, 'colors': 64, 'apart': .025}}
FOOT = {'w_oak': 7, 'w_birch': 5, 'w_maple': 6, 'w_cherry': 6, 'w_willow': 7, 'w_bamboo': 8, 'w_fir': 5, 'w_snowfir': 6, 'w_snowtree': 6, 'w_dead': 7, 'w_palm': 5, 'w_mangrove': 11, 'w_apple': 5, 'w_blossom': 3, 'w_giant': 34, 'w_stump': 6, 'w_log': [32, 8]}
PROPS = {
    'w_oak': (oak, range(3), 76, 86, 35, 78),
    'w_birch': (birch, range(3), 48, 78, 21, 71),
    'w_maple': (maple, range(2), 66, 78, 28, 70),
    'w_cherry': (cherry, range(3), 76, 78, 34, 70),
    'w_willow': (willow, range(2), 80, 82, 36, 74),
    'w_bamboo': (bamboo, range(3), 45, 76, 21, 69),
    'w_fir': (fir, range(4), 50, 88, 23, 81),
    'w_snowfir': (snowfir, range(4), 50, 88, 23, 81),
    'w_snowtree': (snowtree, range(2), 65, 74, 30, 67),
    'w_dead': (dead, range(3), 66, 77, 28, 68),
    'w_palm': (palm, range(3), 67, 80, 30, 73),
    'w_mangrove': (mangrove, range(2), 72, 78, 35, 67),
    'w_apple': (apple, range(2), 56, 62, 24, 55),
    'w_blossom': (blossom, range(2), 30, 34, 13, 29),
    'w_giant': (giant, range(1), 196, 230, 94, 176),
    'w_stump': (stump, range(3), 23, 20, 10, 15),
    'w_log': (log, range(3), 46, 24, 21, 18),
}
