"""What grows and lies about in the open world: undergrowth, mushrooms, stone, ice, the farm, the shore and the gardens.

Origin (0,0,0) is the middle of the foot, so a thing stands the same way round for whoever walks in front of it or behind it.
Nothing may reach below z = 0: there is no ground in the picture that would hide it.
FOOT says how much of the ground a thing blocks, centred on that origin: a radius, a [width, depth] box, or 0 to walk over it.
"""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *

tau, pi, cos, sin = math.tau, math.pi, math.cos, math.sin; V = Vector
SUN = V((-.62, -.42, .78)).normalized()      # where the light comes from
EYE = V((0, -cos(EL), sin(EL)))              # where the viewer is
UP = V((0, 0, 1))
clamp = lambda x, a=0., b=1.: max(a, min(b, x))
lerp = lambda a, b, f: a + (b - a) * f


# --- materials -----------------------------------------------------------------------------------------------------
def ramp_node(g, fac, cols, k=1.):
    r = g.n('ShaderNodeValToRGB'); e = r.color_ramp.elements; n = len(cols)
    while len(e) < n: e.new(.5)
    for i, c in enumerate(cols): e[i].position = i / (n - 1); e[i].color = (*shade(rgb(c), k), 1)
    g.link(fac, r.inputs[0]); return r.outputs[0]


def height(g):
    s = g.n('ShaderNodeSeparateXYZ'); g.link(g.n('ShaderNodeNewGeometry').outputs['Position'], s.inputs[0]); return s.outputs['Z']


def facing(g, d=SUN, lo=-.35, hi=1.):
    """How far a face looks towards d, 0 to 1."""
    x = g.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); g.link(g.n('ShaderNodeNewGeometry').outputs['Normal'], x.inputs[0]); x.inputs[1].default_value = d
    r = g.n('ShaderNodeMapRange'); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; g.link(x.outputs['Value'], r.inputs[0]); return r.outputs[0]


def toned(*ramp, rough=.6, foot=3.2, ao=4., dark=.85):
    """Few clear tones: the colour follows the 'tone' painted on the mesh (0 dark, 1 light) and sinks into the dark at the foot."""
    key = ('toned', ramp, rough, foot, ao, dark)
    if key in MATS: return MATS[key]
    g = N('toned'); b = ramp_node(g, g.n('ShaderNodeAttribute', attribute_name='tone').outputs['Fac'], ramp); k = shade(rgb(ramp[0]), .22)
    if ao: b = g.mix(g.mul(g.step(g.ao(ao), .75, .12), dark), b, k)
    if foot: b = g.mix(g.mul(g.step(height(g), foot, 0), .85), b, k)
    g.set('Base Color', b); g.set('Roughness', rough); g.set('Specular IOR Level', .25)
    MATS[key] = g.m; return g.m


def flat(col, rough=.6, spec=.3):
    """One clean colour: petals, berries, anything of two or three pixels."""
    key = ('flat', col, rough)
    if key in MATS: return MATS[key]
    g = N('flat'); g.set('Base Color', rgb(col)); g.set('Roughness', rough); g.set('Specular IOR Level', spec); MATS[key] = g.m; return g.m


def lit(*ramp, power=.36, base=.08, lo=-.25, hi=1.3):
    """It glows, but keeps its form: shade, body and light side each have their own glowing tone.
    The game lights the picture and then adds the glow once more, so a power above .4 burns out to white there."""
    key = ('lit', ramp, power, base, lo, hi)
    if key in MATS: return MATS[key]
    g = N('lit'); c = ramp_node(g, facing(g, lo=lo, hi=hi), ramp); g.set('Emission Color', c); g.set('Emission Strength', power)
    g.set('Base Color', shade(rgb(ramp[len(ramp) // 2]), base)); g.set('Roughness', .45); MATS[key] = g.m; return g.m


def snow():
    key = ('snow',)
    if key in MATS: return MATS[key]
    g = N('snow'); b = ramp_node(g, facing(g, lo=-.35, hi=1.), ('#4c5aa6', '#7c92d8', '#bccdf4', '#eaf2ff', '#ffffff'))
    b = g.mix(g.mul(g.step(g.ao(3), .8, .2), .6), b, rgb('#5a68b0')); b = g.mix(g.mul(g.step(height(g), 1.6, 0), .55), b, rgb('#4a569c'))
    g.set('Base Color', b); g.set('Roughness', .7); g.bump(g.noise(.8, 3), .12); MATS[key] = g.m; return g.m


def rockm(col, top=None, much=.5, wet=0., seed=0, foot=3.5):
    """Stone: broad patches of two tones, dark cracks, bright worn edges; whatever lies on it (moss, snow, weed) covers what looks up."""
    key = ('rockm', col, top, much, wet, seed)
    if key in MATS: return MATS[key]
    g = N('rockm'); c = rgb(col)
    b = g.mix(g.step(g.noise(.19 + seed * .004, 4), .38, .62), shade(c, .62), tuple(min(1, x * 1.12) for x in c))
    b = g.mix(g.mul(g.step(g.noise(.75, 3), .62, .72), .45), b, shade(c, .42))
    b = g.mix(g.mul(g.step(facing(g), .5, .05), .6), b, shade(c, .3)); b = g.mix(g.mul(g.step(facing(g), .62, .98), .6), b, tuple(min(1, x * 1.25 + .08) for x in c))    # planes that turn away are darker, those that face the light paler
    b = g.mix(g.mul(g.step(g.ao(.8, True), .8, .35), .75), b, tuple(min(1, x * .9 + .16) for x in c))
    b = g.mix(g.mul(g.step(g.ao(3), .85, .25), .8), b, shade(c, .12))
    if top:
        up = g.n('ShaderNodeSeparateXYZ'); g.link(g.n('ShaderNodeNewGeometry').outputs['Normal'], up.inputs[0])
        m = g.mul(up.outputs['Z'], g.mul(g.mul(g.noise(.32 + seed * .01, 4), .5, 'SUBTRACT'), 0., 'ADD'), 'ADD')
        t = g.mix(g.step(g.noise(.9, 3), .4, .62), rgb(top[0]), rgb(top[1])); b = g.mix(g.step(m, 1.02 - much, 1.12 - much), b, t)
    b = g.mix(g.mul(g.step(height(g), foot, 0), .8), b, shade(c, .1))
    g.set('Base Color', b); g.set('Roughness', .85 - wet * .6); g.set('Specular IOR Level', .3 + wet * .5)
    if wet: g.set('Coat Weight', wet); g.set('Coat Roughness', .12)
    g.bump(g.noise(.9, 5), .16); MATS[key] = g.m; return g.m


def bark(col, seed=0): return wood(col, 'z', seed=seed)


# --- shapes --------------------------------------------------------------------------------------------------------
class Fol:
    """Leaves, blades and petals as cards. Each carries the normal of the form it belongs to, so a whole clump is lit as one body,
    and a tone, so the light side is made of light leaves: a few big shapes instead of noise."""
    def __init__(s, seed=0): s.v = []; s.f = []; s.t = []; s.n = []; s.rnd = random.Random(seed)

    def poly(s, pts, nr, t):
        nr = nr if isinstance(nr, list) else [nr] * len(pts); t = t if isinstance(t, list) else [t] * len(pts)
        g = (pts[2] - pts[0]).cross(pts[3 if len(pts) > 3 else 1] - pts[1 if len(pts) > 3 else 0])
        if len(pts) == 3: g = (pts[1] - pts[0]).cross(pts[2] - pts[0])
        if g.dot(EYE) < 0: pts, nr, t = pts[::-1], nr[::-1], t[::-1]      # towards the viewer, or Cycles would turn the normals round
        i = len(s.v); s.v += [V((p.x, p.y, max(p.z, .02))) for p in pts]; s.f.append(list(range(i, i + len(pts)))); s.t += [clamp(x) for x in t]; s.n += nr

    def leaf(s, p, nr, size, tone, lit_by=None, rot=None, thin=.32, droop=.18):
        q = nr.to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(s.rnd.uniform(0, tau) if rot is None else rot, 3, 'Z')
        s.poly([p + q @ V(c) for c in ((-size * .5, 0, 0), (0, -size * thin, size * .08), (size * .6, 0, -size * droop), (0, size * thin, size * .08))], lit_by or nr, tone)

    def clump(s, c, r, n, size, tone=0., var=.1, keep=None, tight=.8, gain=.75, wild=.45, loose=1.05):
        """A cushion of leaves. tone shifts it lighter or darker, var is how much single leaves differ."""
        c = V(c); r = r if isinstance(r, tuple) else (r, r, r); rnd = s.rnd
        for _ in range(n):
            d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); p = V((c.x + d.x * r[0], c.y + d.y * r[1], c.z + d.z * r[2]))
            p = c + (p - c) * rnd.uniform(tight, loose); nr = V((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
            if p.z < .3 or (keep and not keep(p)): continue
            t = .12 + gain * clamp(nr.dot(SUN) * .75 + .25) + tone + rnd.uniform(-var, var)
            s.leaf(p, (nr + V((rnd.uniform(-wild, wild), rnd.uniform(-wild, wild), rnd.uniform(-wild * .5, wild)))).normalized(), size * rnd.uniform(.75, 1.2), t, nr)

    def sheet(s, p, d, l, w, t0=.3, t1=.8, bend=1., cup=0., k=6, m=2, prof=None, edge=0., side=None, pull=(0, 0, -1), wave=0.):
        """A long leaf: leaves p along d, gives way towards pull, and shows the viewer its broad side (or lies along side)."""
        q = V(p); d = V(d).normalized(); prof = prof or (lambda f: min(1, .45 + f * 2.2) * (1 - f ** 2.6)); s0 = V(side) if side is not None else d.cross(EYE); rows = []; keep = None
        if s0.length < .05: s0 = V((1, 0, 0))
        for i in range(k + 1):
            f = i / k; sd = s0 - d * s0.dot(d); sd = sd.normalized() if sd.length > .03 else V((1, 0, 0)); nn = sd.cross(d)
            if keep is None: keep = -1 if nn.dot(EYE + UP * .5) < 0 else 1
            nn *= keep; ww = w * .5 * max(prof(f), .02)
            rows.append([(q + sd * ww * u + nn * (cup * ww * u * u + wave * sin(f * 9 + u * 2)), (nn - sd * (cup * u * 1.3 * keep)).normalized(), lerp(t0, t1, f) + edge * (abs(u) - .5)) for u in [-1 + 2 * j / m for j in range(m + 1)]])
            q = q + d * (l / k); d = (d + V(pull) * (bend / k)).normalized()
        for a, b in zip(rows, rows[1:]):
            for j in range(m):
                c = (a[j], a[j + 1], b[j + 1], b[j]); s.poly([x[0] for x in c], [(x[1] + UP * .25).normalized() for x in c], [x[2] for x in c])
        return rows[-1][m // 2][0]

    def done(s, mat):
        me = bpy.data.meshes.new('fol'); me.from_pydata(s.v, [], s.f); me.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', s.t)
        for p in me.polygons: p.use_smooth = True
        me.normals_split_custom_set_from_vertices([tuple(n) for n in s.n]); o = bpy.data.objects.new('fol', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return o


def body(c, r, seed, mat, cuts=16, p=30., rough=(.8, 1.), sub=5, extra=(), smooth=False, turn_=0., noise_=0.):
    """A stone: a ball cut flat by many planes. A small p rounds the edges off. It ends at the ground."""
    rnd = random.Random(seed); pl = [(V(n).normalized(), d) for n, d in extra]
    for i in range(cuts): z = 1 - 2 * (i + .5) / cuts; a = i * 2.39996 + rnd.uniform(-.5, .5) + seed; q = math.sqrt(1 - z * z); pl.append((V((cos(a) * q, sin(a) * q, z + rnd.uniform(-.2, .2))).normalized(), rnd.uniform(*rough)))
    r = r if isinstance(r, tuple) else (r, r, r); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); ca, sa = cos(turn_), sin(turn_)
    for v in bm.verts:
        d = v.co.normalized(); d = V((d.x, d.y, d.z * .3)).normalized() if d.z < 0 else d; k = sum(max(0, d.dot(n) / h) ** p for n, h in pl) ** (-1 / p); x, y, z = d.x * k * r[0], d.y * k * r[1], d.z * k * r[2]
        if noise_: q = 1 + noise_ * sin(x * .9 + seed) * sin(y * 1.1 + z * .8 + seed * 2); x *= q; y *= q
        v.co = V((c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, max(0, c[2] + z)))
    return obj('body', bm, mat, smooth=smooth)


def blanket(c, r, seed, mat, cuts=16, rough=(.8, 1.), thick=1.6, lo=.3, hi=.75, extra=(), turn_=0., seed2=0):
    """Snow on the stone of the same seed: thick where it looks up, gone at the sides."""
    o = body(c, r, seed, mat, cuts, 9., rough, 5, extra, True, turn_); me = o.data; me.update(); ns = [n.vector.copy() for n in me.vertex_normals]
    for v, n in zip(me.vertices, ns):
        w = n.z + .16 * sin(v.co.x * .8 + seed2 + v.co.y * .5) + .08 * sin(v.co.x * 1.9 + seed2 * 2); f = clamp((w - lo) / (hi - lo)); f = f * f * (3 - 2 * f); v.co += (n * .5 + UP * .7) * thick * f - n * 1.3 * (1 - f); v.co.z = max(v.co.z, .02)
    return o


def lathe(c, prof, mat, seg=40, tilt=(0, 0), ribs=0, rib=0., axis=None, sq=1.):
    """A turned shape from (radius, height) pairs, leaning by tilt; sq makes it shallow, which looks more like a view from the side."""
    bm = bmesh.new(); rows = []; M = Matrix.Rotation(tilt[0], 3, 'Y') @ Matrix.Rotation(tilt[1], 3, 'X') if axis is None else V(axis).to_track_quat('Z', 'Y').to_matrix()
    for r, z in prof:
        row = []
        for i in range(seg): a = i / seg * tau; k = r * (1 - rib * abs(sin(a * ribs / 2))); p = M @ V((cos(a) * k, sin(a) * k, z)); row.append(bm.verts.new((c[0] + p.x, c[1] + p.y * sq, c[2] + p.z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); return obj('lathe', bm, mat, smooth=True)


def curve(pts, n=6):
    """A smooth line through the points."""
    p = [V(x) for x in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []
    for i in range(1, len(p) - 2):
        for j in range(n): t = j / n; a, b, c, d = p[i - 1:i + 3]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]


def hose(pts, r0, r1, mat, seg=12, n=6, knots=0., seed=0, ground=False, prof=None):
    """A round limb along a line, thinner towards its end; knots make it gnarled."""
    pts = curve(pts, n); bm = bmesh.new(); rows = []; rnd = random.Random(seed); m = len(pts); ph = [rnd.uniform(0, tau) for _ in range(4)]
    for i, p in enumerate(pts):
        f = i / (m - 1); d = (pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)]).normalized(); q = d.to_track_quat('Z', 'Y').to_matrix(); r = prof(f) if prof else lerp(r0, r1, f)
        row = []
        for j in range(seg): a = j / seg * tau; k = r * (1 + knots * (sin(a * 2 + f * 9 + ph[0]) * .6 + sin(a * 3 + f * 17 + ph[1]) * .4)); x = p + q @ V((cos(a) * k, sin(a) * k, 0)); row.append(bm.verts.new((x.x, x.y, max(x.z, 0) if ground else x.z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); return obj('hose', bm, mat, smooth=True)


def bloom(p, r, col, mid=None, face=None, n=5, puff=.5, wide=.62, spin=0., mr=.42):
    """A small open flower, turned to the viewer: n petals round a middle."""
    p = V(p); q = V(face or (EYE + SUN * .35)).normalized().to_track_quat('Z', 'Y').to_matrix(); m = col if not isinstance(col, str) else flat(col)
    for i in range(n):
        a = i / n * tau + spin; o = ball((0, 0, 0), (r * .5, r * wide * .62, r * .22 * puff * 2), m, 2); o.matrix_world = Matrix.Translation(p) @ (q @ Matrix.Rotation(a, 3, 'Z')).to_4x4() @ Matrix.Translation((r * .52, 0, 0))
    if mid: ball(p + q @ V((0, 0, r * .2)), r * mr, mid if not isinstance(mid, str) else flat(mid), 2)


def tufts(seed, at, mat, l=5.6, n=6, w=1.6):
    """Small blades that settle a thing into the ground."""
    F = Fol(seed)
    for j, (x, y) in enumerate(at):
        k = l * (1.12, .8, 1.)[j % 3]; F.clump((x, y, 0), (3.2, 1.6, 1.4), 26, 2.2, -.1, .12)
        for i in range(n): a = lerp(-1.05, 1.05, (i + F.rnd.random() * .5) / (n - .5)); F.sheet((x + a * 1.6, y - .3, 0), (sin(a), -.12, cos(a)), k * F.rnd.uniform(.72, 1.1), w, .12, (.86 if i % 2 else .5) + F.rnd.uniform(-.1, .1), .5, k=4, pull=(a * .7, 0, -.8), prof=lambda f: min(1, .7 + f) * (1 - f ** 2.2))
    return F.done(mat)


def pebbles(seed, spots, mat):
    for i, (x, y, r) in enumerate(spots): body((x, y, r * .3), (r, r * .85, r * .75), seed + i, mat, 9, 20., sub=3)


TURF = lambda: toned('#0c2a24', '#1f623a', '#46a04c', '#a4e070', foot=2.2, ao=1.6, dark=.5)
TURF2 = lambda: toned('#1c2c18', '#44642a', '#82a03e', '#d8dc70', foot=2.2, ao=1.6, dark=.5)
GRASS = lambda: toned('#0c2a24', '#1d5a38', '#3f944a', '#92d468', foot=2.4)
GRASS2 = lambda: toned('#1c2c18', '#3c5a28', '#749038', '#c4cc64', foot=2.4)
MOSS = ('#2c6238', '#6cae4a')


# --- undergrowth ---------------------------------------------------------------------------------------------------
def frond(F, p, d, l, w, tone=0., bend=1.2, n=5, pull=None):
    """A feathered leaf, broad side to the viewer: a pale rib and leaflets that stand apart like teeth."""
    q = V(p); d = V(d).normalized(); st = l / n; pull = V(pull or (d.x * .5, 0, -1))
    for i in range(n):
        f = i / n; sd = d.cross(EYE); sd = sd.normalized() if sd.length > .05 else V((1, 0, 0)); nn = sd.cross(d); nn = nn if nn.dot(EYE) > 0 else -nn; k = w * (.62 + f if f < .38 else 1.22 * (1 - f) ** .8)
        nl = (nn * .6 + UP * .5 + d * .2).normalized(); t = .3 + tone + .3 * f
        for sg in (-1, 1): lo = t + (.26 if sd.x * sg < 0 else -.12); a = q + d * st * .05; tip = q + sd * sg * k + d * st * .55; F.poly([a, tip - d * st * .26, tip + d * st * .12, a + d * st * .66], nl, [lo - .1, lo + .08, lo + .1, lo - .04])
        F.poly([q - sd * .36 + nn * .2, q + sd * .36 + nn * .2, q + d * st * 1.05 + sd * .26 + nn * .2, q + d * st * 1.05 - sd * .26 + nn * .2], nl, t + .42)
        q = q + d * st; d = (d + pull * (bend / n)).normalized()


def fern(v):
    M = toned(*[('#0a2a24', '#1a6038', '#44a24a', '#b0e878'), ('#122e1c', '#2f7038', '#6eb044', '#d8f280'), ('#0a2a34', '#185a5c', '#3a9a8a', '#a0ecc8'), ('#2c2814', '#665e28', '#aa9c3a', '#f2dc74')][v], foot=2., ao=0); F = Fol(v)
    def fan(x, y, l, w, angles, tone=0., bend=1.1, lean=0.):
        for i, a in enumerate(sorted(angles, key=lambda a: (abs(a) > .9, abs(a)))): F.rnd.random(); frond(F, (x + sin(a) * .8, y + (.8 - abs(a) * .9) + i * -.12, .7), (sin(a + lean), -.12, cos(a + lean)), l * (1.04 - .1 * abs(a)), w, tone + (.08 if i % 2 else -.04), bend)
    if v == 0: fan(0, .4, 12.6, 2.6, (-1.36, -.86, -.4, .06, .52, 1.02, 1.44), bend=.95)
    elif v == 1:
        fan(0, .4, 15.6, 2.6, (-.86, -.4, .04, .46, .9), bend=.8); g = flat('#b8d85c')
        for x, h in ((-4.6, 7), (4.4, 5.6)): hose([(x * .3, -2, 0), (x * .8, -2.2, h * .6), (x, -2.3, h), (x + 1.3, -2.4, h + 1.5), (x + 2.4, -2.4, h + .3), (x + 1.5, -2.5, h - .4)], .7, .6, g, 8, 5)
    elif v == 2: fan(1.8, .4, 13.4, 2.6, (-1.3, -.86, -.44, 0, .5, 1.1), bend=1.25, lean=-.1)
    else: fan(3.6, 1.8, 10, 2.3, (-.5, .1, .7, 1.3), -.1, .9); fan(-3., -1, 10.8, 2.4, (-1.3, -.72, -.16, .4, 1.), 0, .9)
    F.done(M); ball((0, 0, .5), (2.6, 1.6, 1), flat('#101a18'), 2)


def spots(cl, n, gap, seed=0, low=1.5):
    """Places on the visible side of the clumps, spread out as the viewer sees them."""
    rnd = random.Random(seed); out = []; cl = [(V(c), r) for c, r in cl]
    for _ in range(4000):
        if len(out) >= n: break
        i = rnd.randrange(len(cl)); c, r = cl[i]; d = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); p = V((c.x + d.x * r[0], c.y + d.y * r[1], c.z + d.z * r[2])); nr = V((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
        if p.z < low or nr.dot(EYE) < .45 or any(j != i and sum(((p[k] - e[k]) / q[k]) ** 2 for k in range(3)) < 1 for j, (e, q) in enumerate(cl)): continue
        x, y = p.x, p.y + p.z * KZ
        if all((x - a) ** 2 + (y - b) ** 2 > gap * gap for a, b, _, _ in out): out.append((x, y, p, nr))
    return sorted([(p, nr) for _, _, p, nr in out], key=lambda q: -q[0].y)


def core(cl, col, k=.84):
    for c, r in cl: ball(c, tuple(x * k for x in r), flat(col, .95), 3)


def shrub(v):
    rnd = random.Random(v + 4); F = Fol(v)
    M = toned(*[('#0e3028', '#1f6440', '#48a254', '#a2de70'), ('#10302c', '#1c5a48', '#3a9068', '#84d49a'), ('#16341c', '#2f6e34', '#6cb048', '#c8ea7c'), ('#0e2c30', '#1e5650', '#3f8c70', '#8ccca0'), ('#4a1a20', '#a03a26', '#e07a2c', '#ffcc58')][v], foot=2.8)
    cl = [[((-5.6, .5, 5), (5.8, 5, 5)), ((5.4, 1, 4.4), (5.4, 4.6, 4.4)), ((.6, 2.4, 8.6), (6.2, 5, 5.4)), ((.8, -2.6, 3.4), (4.8, 3, 3.3))],
          [((-4.4, 1.4, 8.4), (6, 5, 7.2)), ((5.6, .6, 4.6), (5.2, 4.6, 4.4)), ((-1.6, -2.4, 3.4), (5.4, 3, 3.2)), ((3, 2.4, 9), (4, 4, 4))],
          [((0, 1, 7), (9.6, 6.4, 7)), ((-7, -1, 3.4), (4, 3.4, 3.2)), ((7, -1, 3.2), (4, 3.4, 3))],
          [((-6.4, 1, 4.4), (5, 4.4, 4.2)), ((0, 2, 9), (5.2, 4.6, 5)), ((6, 1.4, 6.4), (5.2, 4.6, 5.4)), ((-1, -2, 3.6), (4.6, 3.2, 3.4)), ((6, -2, 2.8), (3.6, 2.8, 2.6))],
          [((-7.6, 1, 6.4), (4.2, 3.6, 3)), ((-2.6, 1.6, 11.4), (4.6, 4, 3.2)), ((4.4, 2, 10.4), (4.6, 4, 3)), ((8.6, 1, 5.6), (3.8, 3.4, 2.6)), ((.6, -1.6, 6.2), (4.2, 3, 2.8))]][v]
    core(cl, ['#0b221e', '#0b2220', '#10260f', '#0b2022', '#3a1218'][v], .8)
    for c, r in cl: F.clump(c, r, int(15 * r[0] * r[2] ** .8), 3.5, var=.2, loose=1.16, tight=.86)
    F.done(M)
    if v == 1:
        for p, nr in spots(cl, 7, 5.4, 3, 3):
            for dx, dz in ((0, 0), (1.6, .4), (.6, -1.4)): ball(p + V((dx, -.5, dz)), 1.05, flat('#e8283c', .25), 2); ball(p + V((dx - .3, -1.3, dz + .5)), .38, flat('#ffc0b0', .2), 2)
    if v in (2, 3):
        c1, c2, m = (('#ffffff', '#dfe6ff', '#ffd23a') if v == 2 else ('#ff6ab4', '#ffa6d6', '#ffe89a'))
        for i, (p, nr) in enumerate(spots(cl, 13 if v == 2 else 15, 4.5 if v == 2 else 4.1, 5, 2)): bloom(p + nr * .5, 1.75 if v == 2 else 2., (c1, c2)[i % 2], m, n=5, spin=i)
    if v == 4:
        B = bark('#6a4a3c', 3)
        for x, z, t in ((-7.4, 6, -1), (-2.4, 10, -.4), (4.4, 9, .4), (8.4, 5, 1)): hose([(t * 1.6, -1, 0), (x * .45, -1.6, z * .45), (x, -1, z)], 1.05, .6, B, 8, 4)
        for x, y in ((-8, -3), (-4, -4.4), (3, -4), (8.6, -2.6), (10, .4)): Fx = Fol(int(x) + 9); Fx.leaf(V((x, y, .3)), V((.1, -.2, 1)).normalized(), 2.6, .75); Fx.done(toned('#a03a26', '#e07a2c', '#ffcc58', foot=0, ao=0))


def mound(c, r, h, seed, mat, wob=.12, sharp=.8):
    """A heap that runs out flat into the ground: snow, sand. The foot is uneven, the crown a little off the middle."""
    rnd = random.Random(seed); ph = [rnd.uniform(0, tau) for _ in range(5)]; ox, oy = rnd.uniform(-.18, .18), rnd.uniform(-.1, .1); bm = bmesh.new(); n = 60; rows = []
    for i in range(1, 19):
        f = i / 18; row = []
        for j in range(n):
            a = j / n * tau; e = 1 + wob * (sin(a * 2 + ph[0]) + .7 * sin(a * 3 + ph[1]) + .4 * sin(a * 5 + ph[2])); x = cos(a) * f * e + ox * (1 - f); y = sin(a) * f * e + oy * (1 - f)
            z = (cos(pi * f) * .5 + .5) ** sharp * (1 + wob * (sin(x * 5 + ph[3]) * .8 + sin(y * 6 + x * 3 + ph[4]) * .6) * (1 - f)); row.append(bm.verts.new((c[0] + x * r[0], c[1] + y * r[1], max(0, c[2] + z * h))))
        rows.append(row)
    top = bm.verts.new((c[0] + ox * r[0], c[1] + oy * r[1], c[2] + h * (1 + wob * (sin(ox * 5 + ph[3]) * .8 + sin(oy * 6 + ox * 3 + ph[4]) * .6))))
    for a, b in zip(rows, rows[1:]):
        for j in range(n): bm.faces.new((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]))
    for j in range(n): bm.faces.new((top, rows[0][j], rows[0][(j + 1) % n]))
    return obj('mound', bm, mat, smooth=True)


def snowbush(v):
    F = Fol(v); M = toned('#0a2430', '#164a50', '#2f7e70', '#7cc4a0', foot=2.)
    if v == 0:
        cl = [((-5.4, .4, 4.8), (6, 5, 5)), ((5.6, .8, 4.2), (5.4, 4.6, 4.4)), ((.4, 2.2, 8), (6.2, 5, 5.2)), ((.6, -2.6, 3), (4.8, 3, 3.1))]; core(cl, '#081c24')
        for c, r in cl: F.clump(c, r, int(26 * r[0] * r[2] ** .8), 2.7, var=.12); body((c[0] - .3, c[1] + .3, c[2] + r[2] * .58), (r[0] * .82, r[1] * .8, r[2] * .56), int(c[0] * 3) + 20, snow(), 12, 5., (.86, 1), smooth=True); body((c[0] - r[0] * .5, c[1] - r[1] * .3, c[2] + r[2] * .5), (r[0] * .4, r[1] * .4, r[2] * .36), 7, snow(), 10, 5., sub=4, smooth=True)
        drift(4, 12, -4, 4)
    elif v == 1:    # a young juniper: three skirts, each with its own load
        for z, r, h in ((3, 8.6, 4), (8, 6.6, 4), (13, 4.4, 3.6), (17.4, 2.3, 2.6)):
            n = max(5, int(r * 1.5)); lathe((0, 0, z - 1), [(r * .7, 0), (r * .2, h)], flat('#081c24'), 20)
            for k in range(n): a = k / n * tau + z; c = (cos(a) * r * .66, sin(a) * r * .6, z); F.clump(c, (r * .4, r * .36, 2.2), 90, 2.4, .02, .1)
            for k in range(max(3, n // 2)): a = k / max(3, n // 2) * tau + z * 1.3 + .4; body((cos(a) * r * .56, sin(a) * r * .5, z + 1.7), (r * .36, r * .32, 1.5), int(z) + k, snow(), 10, 5., (.9, 1), 4, smooth=True)
        body((0, 0, 20.4), (1.7, 1.6, 1.6), 5, snow(), 10, 5., sub=4, smooth=True); drift(9, 10, -2.6, 3.6)
    else:           # winterberry: red twigs, red berries, snow in every fork
        B = plain('#a83c48', .6); B2 = plain('#74283c', .7); R = flat('#ff3a44', .25)
        for i in range(7):
            a = (-1.2, -.78, -.4, 0, .36, .8, 1.22)[i]; y = (.6, 1.4, 0)[i % 3]; l = (14, 17, 18.4, 20, 18, 17, 13.6)[i]; e = V((sin(a) * l * .84, y, 1 + cos(a) * l)); m = V((sin(a) * l * .3, y * .4, cos(a) * l * .6 + 1)); hose([(sin(a) * 1.5, 0, 0), m, e], .85, .5, (B, B2)[i % 2], 8, 5)
            sg = -1 if i % 2 else 1; k = m.lerp(e, .3); t = k + V((sg * 2.7, -.6, 2.4)); hose([k, k + V((sg * 1.4, -.3, .7)), t], .5, .4, B2, 6, 3); ball(t + V((0, -.3, .6)), 1.1, R, 2); ball(e + V((0, -.4, .6)), 1.25, R, 2); ball(e + V((-.4, -1.4, 1)), .4, flat('#ffc0b0', .2), 1)
            body(m.lerp(e, .6) + V((0, .2, 1)), (2, 1.4, 1), i, snow(), 9, 5., sub=3, smooth=True)
        drift(8, 10, -2, 4.4)
    F.done(M)


def tuft(F, x, y, l, w, n, wide, lean=0., bend=.5, tone=0., pull=None):
    """Two layers: dark blades behind, and a few bright ones in front that make the shape."""
    for layer in (0, 1):
        for i in range(n + 1 - layer):
            a = lerp(-wide, wide, (i + (.5 if layer else 0)) / n) + F.rnd.uniform(-.07, .07); k = l * (1.04 - .3 * abs(a) / max(wide, .1) * (1 if wide > .6 else .3)) * F.rnd.uniform(.84, 1.06) * (.94 if layer else 1)
            F.sheet((x + a * 2.6, y + .8 - layer * 1.6, 0), (sin(a + lean), -.1, cos(a + lean)), k, w, .06 + layer * .1, (.42 if layer == 0 else .86) + tone + F.rnd.uniform(-.1, .1), bend, k=6, pull=pull or (a * .9, 0, -.8), prof=lambda f: min(1, .7 + f) * (1 - f ** 2.2))


def grassclump(v):
    F = Fol(v + 3)
    if v == 0: tuft(F, 0, 0, 17.4, 2., 6, .8, bend=.7); F.done(TURF())
    elif v == 1:
        tuft(F, 0, 0, 10.6, 1.9, 5, .75); F.done(TURF2()); G = Fol(5)
        for x, h, l in ((-5.4, 10.4, -.5), (-2, 13.6, -.15), (1.6, 11.8, .1), (5, 13, .4)):
            hose([(x * .4, 0, 0), (x * .75, 0, h * .6), (x, 0, h)], .42, .38, flat('#9a9450'), 6, 3); G.clump((x + l, -.1, h), (1.2, 1, 2.6), 46, 1.7, .12, .16)
        G.done(toned('#6a5a34', '#b89c58', '#f0dca0', foot=0, ao=0))
    elif v == 2: tuft(F, -3.4, 0, 17, 1.8, 4, .5, .12, .8, pull=(1., 0, -.5)); tuft(F, 2.4, -1, 9, 1.8, 3, .45, .3, .7, pull=(1., 0, -.5)); F.done(TURF2())
    else: tuft(F, 4.4, 1.4, 11, 1.9, 4, .7, .12, .6); tuft(F, -3., -.8, 15, 2., 4, .66, -.1, .6); F.done(TURF())


def flowers(v):
    F = Fol(v); rnd = F.rnd; n = 9; sp = []
    for i in range(n): a = i * 2.39996; r = math.sqrt((i + .4) / n); sp.append((cos(a) * r * 9.6, sin(a) * r * 4.6 + .4))
    sp.sort(key=lambda p: -p[1]); low = v in (0, 4)
    for i in range(46): a = rnd.uniform(0, tau); r = math.sqrt(rnd.random()); x, y = cos(a) * r * 9.6, sin(a) * r * 4.6; F.sheet((x, y, 0), (rnd.uniform(-.7, .7), rnd.uniform(-.5, .2), 1), rnd.uniform(3, 5.4), 1.5, .05, .6 + rnd.uniform(-.2, .2), 1., k=4)
    F.clump((0, .4, .6), (10, 4.8, 1.8), 130, 2.6, -.12, .12); F.done((GRASS, GRASS2)[v == 1]()); G = flat('#3c8a48')
    for i, (x, y) in enumerate(sp):
        h = 4.2 + ((i * .618) % 1) * 2.6 + (0 if low else 1.8); hose([(x, y, 0), (x + .2, y, h)], .4, .35, G, 6, 2); p = V((x + .2, y - .3, h))
        if v == 0: bloom(p, 2., ('#ffffff', '#c8d2f4')[i % 2], '#ffc42e', n=6, spin=i, mr=.45)
        elif v == 1: bloom(p, 2.1, ('#ff4236', '#c01c38')[i % 2], '#2a1424', n=4, wide=.95, spin=i, mr=.34)
        elif v == 2: bloom(p, 1.9, ('#5a8cff', '#86b4ff')[i % 2], '#f0f4ff', n=5, spin=i, mr=.36)
        elif v == 3: tulip(p, 1.35, ('#a85cff', '#c98aff')[i % 2], 2.4, '#ffb02e')
        elif v == 4: bloom(p, 1.8, ('#ffd62e', '#e8a41e')[i % 2], '#a8501c', n=5, wide=.85, spin=i, mr=.36)
        else: tulip(p, 1.6, ('#ff74b0', '#ffaccf')[i % 2], 3.2)


def tulip(p, r, col, h, mid=None):
    """A cup of three petals on its stalk."""
    lathe(p, [(r * .4, 0), (r, h * .3), (r * 1.02, h * .6), (r * .7, h)], flat(col), 14); ball(p + V((-r * .4, -r * .75, h * .55)), (r * .42, r * .3, h * .36), flat('#fff0f8' if not mid else '#ecd6ff'), 2)
    if mid: ball(p + V((0, -.1, h)), r * .42, flat(mid), 2)


def reed(v):
    F = Fol(v + 7); rnd = F.rnd; n = (17, 15, 16, 20)[v]; H = (25, 24, 22, 15)[v]; sk = (0, -.16, .1, 0)[v]
    for i in range(n): a = lerp(-1, 1, (i * .618 + .1) % 1); F.sheet((a * 5.4, rnd.uniform(-2, 2.4), 0), (a * .3 + sk + rnd.uniform(-.07, .07), rnd.uniform(-.12, .1), 1), H * rnd.uniform(.66, 1.05), 1.7, .1, .72 + rnd.uniform(-.24, .2) - a * .1, .5 + rnd.random() * .7, k=7, pull=(a + sk * 2, 0, -.7))
    F.done(toned('#0e2c2c', '#23594a', '#4f9660', '#aad884', foot=4.) if v != 2 else toned('#22301c', '#4c6430', '#8c9c44', '#dcdc84', foot=4.)); C = plain('#8a5230', .8); C2 = flat('#c88a50'); G = flat('#6a9a54')
    if v == 2:
        P = Fol(3)
        for x, h, l in ((-6, 23, -1.6), (-1.6, 28, -.8), (3, 25.6, .9), (6.8, 21, 1.8)):
            hose([(x * .5, 0, 0), (x * .8, 0, h * .6), (x, 0, h)], .5, .4, G, 6, 3)
            for k in range(3): P.clump((x + l * k * .7, -.2, h - 1.5 + 2.4 * (1 - k * .55) * (k < 2)), (1.7 - k * .3, 1.2, 2.5 - k * .5), 50, 2., .1, .15)
        P.done(toned('#5a4468', '#a884a0', '#ecd0cc', '#fff4e4', foot=0, ao=0))
    else:
        for x, h, l in (((-4.6, 21, -.6), (.6, 26, .3), (5, 22.4, .9)), ((-7, 22, -2.6), (-1.6, 25, -1.6), (4.4, 12, 3.4)), ((-6.4, 15, -.8), (1, 24.6, .4), (6, 17, 1)))[(0, 1, 0, 2)[v]]:
            t = V((x, -.6, h)); d = V((l * .18, 0, 1)).normalized(); hose([(x * .5, 0, 0), (x * .85, -.4, h * .6), t], .5, .45, G, 6, 3); cyl(t, t + d * 6, 1.5, 1.5, C, 14, .6); cyl(t + d * 6, t + d * 8.6, .5, .15, G, 6); cyl(t + V((-.85, -1.1, .6)), t + V((-.85, -1.1, 0)) + d * 5.2, .4, .4, C2, 6)
    ball((0, 0, .2), (7, 3.6, .9), flat('#0c1a22'), 2)
    for x, y, l in ((-6, -3.6, 3.4), (2.6, -4.2, 4.4), (7.6, -2.2, 2.2)): box(x - l / 2, x + l / 2, y - .5, y + .5, .05, .2, flat('#6aa0c4', .3), 0)


def pad(x, y, r, a, M, z=.25):
    """A leaf on the water: round, with its notch, a pale rim and a few veins."""
    F = Fol(int(x * 7 + y)); n = 22
    for i in range(n):
        t0, t1 = (a + .26 + (tau - .52) * q / n for q in (i, i + 1)); e = lambda t, k, h: V((x + cos(t) * r * k, y + sin(t) * r * k, z + h)); vein = -.2 if i % 5 == 2 else 0; li = .14 * cos(t0 - 2.5)
        F.poly([e(t0, 0, 0), e(t0, .78, .05), e(t1, .78, .05)], UP, .46 + vein + li); F.poly([e(t0, .78, .05), e(t0, 1, .5), e(t1, 1, .5), e(t1, .78, .05)], UP, .86 + li)
    F.done(M)


def lotus(p, r, c1, c2, mid='#ffd23a'):
    F = Fol(2); p = V(p)
    for ring, (n, l, up, t) in enumerate(((8, 1., .42, .35), (6, .78, 1.1, .8))):
        for i in range(n): a = i / n * tau + ring * .4 + .2; F.sheet(p + V((cos(a) * .3, sin(a) * .3, .3)), (cos(a), sin(a), up), r * l * 1.2, r * .72, t - .2, t + .25, -.6, .2, 4, prof=lambda f: (.5 + f) * (1 - f ** 4) + .05)
    F.done(toned(c1, c2, '#ffffff', foot=0, ao=0)); ball(p + V((0, -.2, r * .42)), r * .26, flat(mid), 2)


def lily(v):
    M = toned('#0e3a34', '#1f6e4a', '#4aa85a', '#b0e27a', foot=0, ao=0)
    for i, (x, y, r, a) in enumerate((((-4.2, .3, 4.3, -.6), (3.8, 1.5, 3.6, 2.6), (4.6, -3, 2.1, 1)), ((-1, 0, 5, .7), (6.4, -1.4, 2.6, 3.6)), ((-5.8, -1, 2.9, .2), (.2, 1.2, 3.6, 4.4), (6.2, -.6, 2.7, 2)), ((-3.4, .6, 4.6, 4.8), (4.8, -.4, 3.8, .6)), ((-6.2, 1.8, 2.5, 5), (-1.6, -2, 2.8, 3), (3, 1.6, 3.5, .8), (7.2, -2.4, 1.8, 2)))[v]): pad(x, y, r, a, M, .25 + i * .1)
    if v == 1: lotus((-1.4, .2, .4), 3.9, '#e0509a', '#ff9ccc')
    if v == 3: lotus((4.4, .4, .5), 3.6, '#8c9cf0', '#e4eaff'); ball((-6.2, 2.4, 1), .9, flat('#ff9ccc'), 2)


def vine(v):
    F = Fol(v + 2); M = toned(*[('#0c2c26', '#1f6640', '#4aa452', '#b4ec7c'), ('#0c2a30', '#1f6058', '#46a07a', '#a8ecb4')][v], foot=2., ao=2.4, dark=.6)
    if v == 0:
        W = wood('#b08256', 'z', seed=5); box(-3.4, 3.4, -2.4, 2.4, 0, 27, W, .5); prism([(-3.4, 26.8), (3.4, 26.8), (3.2, 28.4), (1.2, 29.6), (.2, 28.6), (-1.4, 31.6), (-3.2, 30)], -2.4, 2.4, W, .2); cyl((0, -2.6, 25), (0, -3, 25), .8, .8, flat('#2a1c1c'), 10)
        bands = (((4.6, 3.4), (2.6, 6), (-.6, 8.4), (-4, 10.6)), ((4.4, 13.6), (1.8, 16), (-1.4, 18.4), (-4.4, 21))); ends = ((-5, 7.6), (-5.4, 17.8), (5, 11))
    else:
        S = rockm('#a29eb8', seed=2); box(-6, 6, -4, 4, 0, 4, S, .8); box(-6, 6, -4, 4, 25, 28.6, S, .8)
        for i, z in enumerate((4, 11, 18)): lathe((0, 0, z), [(4.4, 0), (4.3, 7)], S, 24, sq=.75)
        bands = (((-5, 3.4), (-2.8, 6), (.4, 8.6), (4, 11)), ((-4.4, 14.4), (-1.6, 17), (1.8, 19.6), (4.8, 22.4))); ends = ((5.2, 8), (5.6, 19), (-5.4, 11.4))
    for band in bands:
        hose([(x, -3.4, z) for x, z in band], .6, .5, bark('#5a4434'), 7, 4)
        for i, (x, z) in enumerate(band):
            for k in range(2): F.clump((x + k * (band[min(i + 1, 3)][0] - x) * .5, -3.4, z + k * (band[min(i + 1, 3)][1] - z) * .5), (1.9, 1.2, 1.9), 15, 3.1, .08, .2, wild=.6, loose=1.2)
    for x, z in ends: F.clump((x, -2.6, z), (1.5, 1, 2.2), 13, 3., .02, .18, wild=.6)
    for x, y, r in ((-5, -2.6, 3), (5, -2, 3.2), (.4, -4, 2.6)): F.clump((x, y, .8), (r, r * .6, 2), 34, 3., .02, .18, wild=.6)
    F.done(M); mossfoot(v, 6, 40)
    if v == 1:
        for x, z in ((-3, 7), (3.8, 12.4), (-1.8, 18.4), (4.8, 24)): bloom((x, -5, z), 2.1, '#c88aff', '#fff0b0', n=5, wide=.9, spin=x)


# --- mushrooms -----------------------------------------------------------------------------------------------------
CAPS = {'dome': [(.62, -.04), (1, .02), (1.02, .12), (.92, .36), (.68, .58), (.34, .7), (.02, .74)], 'bell': [(.7, -.1), (1.02, -.08), (.94, .16), (.78, .56), (.54, .96), (.24, 1.2), (.02, 1.26)],
        'flat': [(.5, -.06), (.98, .02), (1.06, .14), (.92, .34), (.6, .5), (.24, .57), (.02, .58)], 'cone': [(.7, -.06), (1, 0), (.86, .24), (.5, .74), (.26, 1.24), (.02, 1.62)], 'pin': [(.6, -.3), (.96, -.1), (1, .26), (.8, .62), (.4, .84), (.02, .9)]}
SHRO = {'cyan': ('#083e74', '#0c84b8', '#22d4e8', '#c0fff4'), 'violet': ('#34148c', '#6a26d8', '#a452ff', '#e8c4ff'), 'amber': ('#7a2408', '#d0500c', '#ff961c', '#ffe48c'), 'green': ('#0c5a30', '#22982a', '#70e030', '#e4ffa0'), 'pink': ('#7a0e54', '#d02084', '#ff52a8', '#ffd0e8')}


SQ = .6      # caps are shallow, so one sees them more from the side


def mush(x, y, h, r, hue, shape, lean=0., spots=(), power=.36, stem=.3, bulge=0., ring_=False):
    """One glowing mushroom: a pale stalk that catches the light of its own cap, and a cap with a bright rim."""
    R = SHRO[hue]; t = V((x + lean, y, h)); hose([(x, y, 0), (x + lean * .3, y, h * .5), t], 0, 0, toned_stem(hue), 14, 5, prof=lambda f: r * stem * (1.25 - .45 * f + bulge * (1 - f) ** 2)); ang = lean * .035
    lathe(t, [(a * r, b * r) for a, b in CAPS[shape]], lit(*R, power=power), 40, (ang, 0), sq=SQ); lathe(t, [(r * .98, -.1 * r), (r * 1.07, -.02 * r), (r * 1.0, .07 * r)], lit(R[2], R[3], power=power), 40, (ang, 0), sq=SQ)
    if ring_: lathe(t + V((-lean * .25, 0, -h * .28)), [(r * stem * 1.7, 0), (r * stem * 1.1, r * .18)], flat('#e4dcf0'), 20)
    prof = CAPS[shape]
    for a, f, s in spots:    # angle, how far down the cap, size
        i = int(f * (len(prof) - 1.01)); q = f * (len(prof) - 1.01) - i; (r0, z0), (r1, z1) = prof[-1 - i], prof[-2 - i]; rr, zz = lerp(r0, r1, q) * r, lerp(z0, z1, q) * r; ball(t + V((cos(a) * rr + ang * zz, sin(a) * rr * SQ, zz)), (s, s, s * .6), lit(R[3], '#ffffff', power=.46), 2)


def toned_stem(hue):
    key = ('stem', hue)
    if key in MATS: return MATS[key]
    g = N('stem'); b = g.mix(g.step(height(g), 3., 0), rgb('#cfc6de'), rgb('#3a3450')); b = g.mix(g.mul(g.step(g.ao(3), .9, .3), .6), b, shade(rgb(SHRO[hue][1]), .8)); g.set('Base Color', b); g.set('Roughness', .6); MATS[key] = g.m; return g.m


def mossfoot(seed, r, n=70, cols=('#0c2a24', '#1d5436', '#3c8a46', '#86c860')):
    F = Fol(seed); F.clump((0, 0, 0), (r, r * .55, 1.5), n, 2.4, -.05, .15); F.done(toned(*cols, foot=1.2)); ball((0, 0, 0), (r * .92, r * .5, .8), flat('#0b1c1c'), 2)


def shroom(v):
    S = ((-1.9, .5, .75), (-.7, .75, .6), (-2.8, .8, .5))
    if v == 0: mush(-1.4, .4, 7, 3.6, 'cyan', 'bell', -.6, ((-1.6, .55, .7),)); mush(3.2, -.6, 4.4, 2.5, 'cyan', 'bell', .6); mush(-4, -2, 2.4, 1.6, 'cyan', 'bell', -.3)
    elif v == 1: mush(.8, 1, 7.4, 4.8, 'violet', 'flat', .6, ((-2.2, .5, .75), (-1.1, .62, .7), (-3.2, .6, .6))); mush(-3.6, -1.6, 3.6, 2.7, 'violet', 'flat', -.5); mush(3.6, -2.6, 2.4, 1.7, 'violet', 'flat', .4)
    elif v == 2: mush(-2.4, 0, 4.6, 3.5, 'amber', 'dome', -.3, S, stem=.42); mush(2.9, .6, 6.4, 3.3, 'amber', 'dome', .4, S[:2], stem=.4); mush(1.4, -2.6, 2, 1.9, 'amber', 'dome', 0, stem=.45)
    elif v == 3: [mush(x, y, h, r, 'green', 'pin', l, stem=.36) for x, y, h, r, l in ((-3.6, .8, 6.2, 1.5, -.9), (-1.2, 1.4, 9, 1.8, -.3), (1.6, 1, 7.4, 1.6, .5), (4, 0, 5, 1.5, 1.), (-2.2, -1.6, 4, 1.4, -.5), (1.2, -2, 3.2, 1.5, .3))]
    else: mush(0, .8, 7, 3, 'pink', 'cone', -.4, ((-1.7, .75, .65),)); mush(-3.8, -.8, 3.6, 2.2, 'pink', 'cone', -.7); mush(3.6, -1, 4.6, 2.3, 'pink', 'cone', .6)
    mossfoot(v, 6)


def bigshroom(v):
    if v == 0:
        mush(0, 1, 22, 13, 'cyan', 'flat', 1.2, [(a, f, s) for a, f, s in ((-1.9, .5, 1.5), (-1., .64, 1.7), (-2.7, .66, 1.4), (-.1, .56, 1.2), (.9, .5, 1.1), (2.2, .52, 1.2), (-1.5, .8, .9))], .34, .2, .5, True); mush(-9, -3, 7, 4.6, 'cyan', 'flat', -.8, ((-1.6, .5, .8),)); mush(9.4, -3.4, 4.4, 3, 'cyan', 'flat', .8)
    elif v == 1:
        mush(1, 1, 17, 9.4, 'violet', 'bell', -.8, [(-1.7, .42, 1.2), (-.7, .62, 1.3), (-2.6, .66, 1.1), (-1.5, .74, 1.), (-2.2, .3, .8)], .34, .24, .4); t = V((.2, 1, 17))
        for i in range(15): a = i / 15 * tau; p = t + V((cos(a) * 9.4, sin(a) * 9.4 * SQ, -.4)); l = 1.8 + 1.8 * ((i * .618) % 1); cyl(p, p - UP * l, .55, .4, lit('#b46cff', '#f2d8ff', power=.4), 6); ball(p - UP * l, .7, lit('#f2d8ff', '#ffffff', power=.46), 2)
        mush(-10, -2, 8, 4.2, 'violet', 'bell', -1, ((-1.6, .6, .8),)); mush(10, -3, 5, 3, 'violet', 'bell', .6)
    elif v == 2:
        mush(-1.6, 1, 14, 11.6, 'amber', 'dome', 0, [(-1.9, .32, 1.7), (-.8, .42, 1.5), (-2.8, .5, 1.6), (-1.4, .6, 1.8), (-.3, .62, 1.3), (-2.3, .68, 1.2), (1.2, .3, 1.2), (2.8, .4, 1.1)], .34, .36, .5, True); mush(9.6, -2.6, 8, 5, 'amber', 'dome', .8, ((-1.8, .5, .9), (-.8, .55, .8)), stem=.36); mush(-9.8, -4, 3, 2.7, 'amber', 'dome', -.3, stem=.4)
    else:           # storeys of caps on one stalk
        for z, r, l in ((8, 10.5, -1.2), (18, 8.4, 1), (27, 5.6, -.4)): mush(0 if z == 8 else l * .3, 1, z, r, 'green', 'flat', l, [(-1.9, .55, 1.1), (-.9, .6, 1.2), (-2.8, .6, 1.)] if z < 20 else ((-1.7, .5, .9),), .34, .26 if z == 8 else .24)
        mush(11, -2.6, 6, 3.4, 'green', 'pin', .8, stem=.36); mush(-11, -3, 4, 2.6, 'green', 'pin', -.4, stem=.36); mush(8, -4.6, 3, 2, 'green', 'pin', .4, stem=.36)
    mossfoot(v, 12, 190)


# --- stone ---------------------------------------------------------------------------------------------------------
STONE = '#8e8aa6'


def rock(v):
    M = rockm(STONE, seed=v); P = rockm('#7a7692', seed=9)
    if v == 0: body((0, 0, 2.6), (9.2, 5.8, 9.4), 3, M, 13); tufts(1, ((-8.4, -3.4), (8.6, -2.8)), GRASS())
    elif v == 1: body((0, .6, 1.6), (10.2, 6, 4.6), 7, M, 14, extra=[((.1, -.1, 1), .72)]); body((-1.6, .8, 5), (7.8, 4.8, 4.2), 8, rockm('#9a96b0', seed=3), 13, extra=[((-.1, -.1, 1), .7)]); pebbles(3, ((8.8, -4, 1.9),), P)
    elif v == 2: body((-3, .8, 3), (7.4, 5.4, 11), 12, M, 13, turn_=.4); body((6, -1.4, 1.6), (5, 4, 5.4), 15, P, 12); tufts(4, ((-9, -2.6), (2, -4.4)), GRASS(), 4.8)
    elif v == 3: body((-1, .4, 3), (7, 5, 15), 21, M, 13, extra=[((.7, 0, .7), .72)]); pebbles(5, ((7.4, -1.6, 2.8), (-7.8, -2.6, 2), (9.8, .8, 1.6)), P)
    else: body((-5.6, .6, 1.8), (5, 4.2, 5), 31, M, 12); body((3.4, 1.4, 2.4), (5.8, 4.4, 6.4), 33, rockm('#9a96b0', seed=5), 12); body((-.4, -3, 1), (3.6, 2.6, 3), 35, P, 11); tufts(6, ((8.8, -2.4),), GRASS(), 4.8)


def boulder(v):
    M = rockm(STONE, MOSS, .16, seed=v + 3); P = rockm('#7a7692', seed=9)
    if v == 0: body((-1, 1, 7), (18.4, 9.4, 20), 41, M, 17); body((14, -5, 2), (6.4, 4.4, 6), 44, P, 12); tufts(1, ((-15, -6), (-4, -9), (7, -8.4), (20, -5.4)), GRASS())
    elif v == 1:     # split down the middle
        body((-8.6, 1, 7), (11, 8.6, 23), 52, M, 14, extra=[((1, .1, .25), .8)], turn_=.1); body((9.4, 0, 5), (10, 8, 18), 55, M, 14, extra=[((-1, -.1, .2), .78)], turn_=-.1); F = Fol(3)
        for i in range(9): F.sheet((.6 + F.rnd.uniform(-1, 1), -3, 0), (F.rnd.uniform(-.4, .4), -.1, 1), F.rnd.uniform(8, 13), 1.6, .1, .8, .9)
        F.done(GRASS()); tufts(2, ((-17, -5.4), (.6, -7), (18, -5)), GRASS()); pebbles(8, ((-7, -9, 2.6),), P)
    else: body((-3, 2, 4), (17.4, 9.4, 13.6), 61, M, 16, extra=[((.1, -.1, 1), .8)]); body((2, 1.6, 15.4), (12.4, 7.4, 10), 64, rockm('#9a96b0', MOSS, .16, seed=6), 14, turn_=.3); body((16, -3, 2.6), (6.6, 5, 8), 67, P, 12); tufts(5, ((-18, -5), (-7, -8), (8, -8)), GRASS())


def mossrock(v):
    M = rockm('#7c7e96', MOSS, .52, seed=v + 11); M2 = rockm('#6c6e88', MOSS, .5, seed=v + 4)
    if v == 0: body((0, 1, 6), (15, 8.4, 14), 71, M, 15); T = ((-13, -5.4), (2, -8.4))
    elif v == 1: body((-6, 1.4, 4), (10, 7.6, 11), 76, M, 14); body((7.4, 0, 6.4), (9, 7.4, 16), 78, M2, 14); body((-1, -6, 1.4), (5, 3, 4), 79, M, 11); T = ((-14.6, -4), (15, -4.4), (6, -7.4))
    else: body((0, 1, 3), (16, 8, 8), 84, M, 15, extra=[((0, 0, 1), .8)]); body((-3, 2, 9.6), (9.4, 6.4, 9.4), 85, M2, 13); T = ((-13.4, -5.6), (-1, -7.6), (15.4, -3.4))
    tufts(v, T, GRASS())
    if v == 0: mush(11, -6, 6.4, 2.4, 'cyan', 'dome', .4, ((-1.8, .5, .5),)); mush(14.6, -5.4, 3.4, 1.7, 'cyan', 'dome', .4)
    if v == 2: Q = Fol(8); [frond(Q, (8, -6, .5), (sin(a), -.12, cos(a)), 9, 2.1, 0, 1.2) for a in (-1.2, -.6, 0, .6, 1.2)]; Q.done(toned('#0a2a24', '#1a6038', '#44a24a', '#b0e878', foot=1., ao=0))


def snowrock(v):
    M = rockm('#767c9e', seed=v + 2); S = snow()
    def one(c, r, sd, cuts=14, t=2., **k): body(c, r, sd, M, cuts, **k); blanket(c, r, sd, S, cuts, thick=t, seed2=sd, **{q: w for q, w in k.items() if q in ('extra', 'turn_')})
    if v == 0: one((0, 1, 4), (12.6, 7.4, 12), 91)
    elif v == 1: one((-3.4, 1, 5), (8.4, 6.4, 15), 95, extra=[((.6, 0, .8), .8)]); one((8, -1, 2.4), (5.4, 4.4, 6.6), 97, 12, 1.6)
    elif v == 2: one((0, 1, 2), (14, 7, 7), 104, extra=[((0, 0, 1), .8)]); one((3, 1.6, 7.4), (8, 5.6, 7.6), 108, 12, 1.8)
    else: one((-6, 0, 3), (7, 5.6, 8.4), 107, 12, 1.8); one((4.6, 1.6, 4.4), (7.4, 6, 12), 109, 13)
    drift(v, 13.6, -4.6, 5.4)


def drift(seed, x, y, h=4., n=4, mat=None):
    """Snow blown against the foot of a thing, one long soft ridge with a wavy edge."""
    for i in range(n): f = i / (n - 1) * 2 - 1; k = (i * .618 + seed * .31) % 1; mound((f * x * .72, y * (1 - f * f * .5), 0), (x * (.42 + .14 * k), 3.6 - abs(f) * .6), h * (.55 + .5 * k) * (1 - .35 * abs(f)), seed * 7 + i, mat or snow(), .1)


def searock(v):
    M = rockm('#4c5676', wet=.55, seed=v + 5, foot=5.); B = flat('#d8d4c8'); B2 = flat('#8c8a98'); W = toned('#142a1c', '#33552a', '#6c7f34', '#b4b456', rough=.3, foot=0, ao=2.); F = Fol(v)
    hung = [((-2, .6, 9), (17, 9, 13), 113, 15), ((-5, 1, 11), (12, 9, 17), 117, 14), ((3, 1, 7), (16, 9, 10), 122, 15)][v]; body(*hung[:3], M, hung[3]); c, r = hung[0], hung[1]
    [body(*a, M, 12) for a in ([((14, -4, 3), (6.4, 5, 6), 115)], [((10, -1, 6), (9, 7, 9), 119), ((0, -7, 2), (5, 3.4, 3.6), 120)], [((-12, -1, 7), (7, 6, 12), 124)])[v]]; rnd = random.Random(v)
    for i in range(12):     # barnacles sit in two colonies above the weed
        a, z = (((-.6, 11), (.5, 9)), ((-.1, 10), (-.72, 14.5)), ((.45, 10), (-.45, 11.6)))[v][i // 6]; dx, dz = ((0, 0), (3, .7), (1.2, 3.4), (-2.2, 2.7), (-3.2, -.8), (4.4, 3.8))[i % 6]; a += dx / r[0]; z += dz; s = (1.35, 1.15, 1.25)[i % 3]; k = math.sqrt(max(.05, 1 - ((z - c[2]) / r[2]) ** 2)) * .93; p = V((c[0] + sin(a) * r[0] * k, c[1] - cos(a) * r[1] * k, z)); d = V((sin(a) * .5, -1, .5)).normalized(); cyl(p - d, p + d * s * .5, s * 1.1, s * .75, B, 10); ball(p + d * s * .6, (s * .4, s * .4, s * .4), B2, 1)
    for a, z, l, n in (((-1.0, 12, 11, 4), (.1, 14, 12, 5), (.8, 11, 9, 3)), ((-.8, 17, 14, 4), (.2, 15, 12, 4)), ((-.2, 12, 11, 5), (.9, 10, 9, 3)))[v]:
        for i in range(n * 2): q = a + (i - n) * .075; k = math.sqrt(max(.05, 1 - ((z - c[2]) / r[2]) ** 2)); F.sheet((c[0] + sin(q) * r[0] * k, c[1] - cos(q) * r[1] * k - .4, z), (sin(q) * .5, -.8, .1), l * (.62 + .5 * ((i * .618) % 1)), 1.7, .9 - .4 * (i % 2), .12 + .3 * (i % 2), 3.4, k=9, wave=.3, prof=lambda f: 1 - f ** 5)
    F.done(W)
    for x, y, l in (((-15, -6, 5), (4, -10, 7), (18, -6, 3)), ((-12, -7, 5), (9, -9, 6)), ((-15, -7, 5), (8, -9.6, 8)))[v]: F2 = Fol(3); F2.sheet((x - l / 2, y, .2), (1, .1, 0), l, 1.3, .5, .9, 0, k=5, side=(0, 1, 0)); F2.done(toned('#4a7a9c', '#a8d8ec', foot=0, ao=0))


def standing(v):
    """Old stones somebody set up. The paw is a spiral with four toes, and at night it can just be seen."""
    M = rockm('#8a86a2', MOSS, .22, seed=v + 21); G = lit('#1c9c84', '#46ecc0', '#a4ffe4', power=.4, base=.2); ex = [((0, -1, .06), .98), ((0, 1, 0), .9), ((1, 0, .05), .84), ((-1, 0, .05), .84)]
    if v == 0: body((0, 0, 21), (9.4, 5, 24), 131, M, 14, 34., (.92, 1.04), extra=ex + [((-.5, 0, 1), .93)]); c = (-.2, 27); s = 1.; y = -5.05
    elif v == 1: body((-1, 0, 17), (9.6, 5, 22), 136, M, 14, 34., (.92, 1.04), extra=ex + [((.9, 0, 1), .74)], turn_=0); c = (-1.8, 23); s = 1.; y = -5.05; body((8.6, -3.6, 1.6), (4.4, 3, 3.2), 137, rockm('#7a7692', seed=9), 11)
    else: body((-3.4, .6, 19), (7.8, 4.6, 25), 141, M, 14, 34., (.92, 1.04), extra=ex); body((7, -.6, 9), (5, 4, 13.6), 143, rockm('#7a7692', MOSS, .22, seed=5), 13, 34., (.92, 1.04), extra=ex); c = (-3.4, 28); s = .92; y = .6 - 4.6 - .05
    pts = [V((c[0] + cos(t) * q * s, y, c[1] + sin(t) * q * s * 1.12)) for t, q in ((2.2 + i / 30 * tau * 1.55, .7 + i / 30 * 3.5) for i in range(31))]; hose(pts, .62, .62, G, 8, 1)
    for dx, dz in ((-4.6, 5.4), (-1.7, 7.6), (1.7, 7.6), (4.6, 5.4)): ball((c[0] + dx * s, y, c[1] + dz * s * 1.05), (1.05, .5, 1.3), G, 2)
    if v == 1:
        for x, z in ((3, 12), (-6, 9)): ball((x, y, z), (.9, .4, 1.1), G, 2)
    if v == 2: hose([V((7 + cos(t) * q, -4.6, 13 + sin(t) * q * 1.1)) for t, q in ((i / 16 * tau * 1.2, .5 + i / 16 * 2.2) for i in range(17))], .5, .5, G, 8, 1)
    tufts(v, ((-8.6, -4), (0, -6.4), (9, -4)), GRASS())


# --- cold ----------------------------------------------------------------------------------------------------------
def icem(power=.25, deep='#1a4aa0'):
    """Clear ice as a cartoonist sees it: every facet its own blue, deeper towards the foot, with a cold light of its own."""
    key = ('icem', power, deep)
    if key in MATS: return MATS[key]
    g = N('icem'); c = ramp_node(g, facing(g, lo=-.45, hi=1.1), (deep, '#2f7cd0', '#6cc4f4', '#c8f2ff', '#f4feff')); c = g.mix(g.mul(g.step(height(g), 9, 0), .6), c, rgb(deep)); edge = g.mul(g.step(g.ao(.7, True), .8, .4), .8); c = g.mix(edge, c, rgb('#f0fcff'))
    g.set('Base Color', g.mix(.72, c, (0, .01, .03))); g.set('Emission Color', c); g.set('Emission Strength', power); g.set('Roughness', .12); g.set('Specular IOR Level', .6); MATS[key] = g.m; return g.m


def crystal(p, d, l, r, seed, mat, sides=6, tip=.34, squash=.8):
    """A six-sided crystal with a slanted point, growing out of the ground."""
    rnd = random.Random(seed); p = V(p); d = V(d).normalized(); q = d.to_track_quat('Z', 'Y').to_matrix(); bm = bmesh.new(); rot = rnd.uniform(0, tau); rows = []
    for z, k in ((-.12, .8), (l * .45 / l, 1.), (1 - tip, .92)):
        row = []
        for i in range(sides): a = rot + i / sides * tau; w = p + q @ V((cos(a) * r * k, sin(a) * r * k * squash, z * l + (rnd.uniform(-.06, .06) * l if z > .6 else 0))); row.append(bm.verts.new((w.x, w.y, max(w.z, 0))))
        rows.append(row)
    top = bm.verts.new(p + q @ V((rnd.uniform(-.25, .25) * r, 0, l)))
    for a, b in zip(rows, rows[1:]):
        for i in range(sides): bm.faces.new((a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]))
    for i in range(sides): bm.faces.new((rows[-1][i], rows[-1][(i + 1) % sides], top))
    bm.faces.new(rows[0][::-1]); return obj('crystal', bm, mat, .25, seg=1)


def iceshard(v):
    M = icem()
    for i, (x, y, dx, dy, l, r) in enumerate((
            ((0, 1, 0, .1, 40, 5), (-5, -.5, -.42, -.1, 25, 3.8), (5.4, 0, .4, -.05, 28, 4), (-8.4, -2, -.8, -.2, 13, 2.8), (8.6, -2.4, .7, -.3, 13, 2.8), (1, -4, .1, -.4, 12, 3)),
            ((-2, 1, -.32, 0, 38, 5.2), (4.4, .6, .2, 0, 27, 4.4), (8.6, -1, .75, -.1, 16, 3), (-7, -2, -.6, -.3, 14, 3), (1, -3.6, .1, -.5, 13, 3)),
            ((-6, .8, -.14, 0, 31, 4.2), (1.4, 1.4, .02, .1, 36, 4.4), (8, .4, .22, 0, 25, 3.8), (-2.4, -2.6, -.2, -.3, 17, 3.2), (5, -3.4, .3, -.4, 12, 2.8)),
            ((2, .8, .5, 0, 34, 5.4), (-5, .4, -.35, 0, 22, 4.4), (-9.4, -1.6, -.9, -.2, 13, 2.8), (0, -3.4, -.1, -.5, 15, 3.4), (9, -2.6, .9, -.3, 14, 2.8)))[v]): crystal((x * .92, y, 0), (dx * .9, dy, 1), l, r * .96, v * 10 + i, M)
    drift(v + 3, 12.4, -3, 4.)


def spike(x, y, z, l, r, mat):
    hose([(x, y, z), (x + .1, y, z - l * .5), (x, y, z - l)], 0, 0, mat, 9, 4, prof=lambda f: max(.08, r * (1 - f) ** .8 * (1 + .12 * sin(f * 16))))


def icicles(v):
    M = icem(); S = snow()
    if v == 0:      # an old washing beam nobody took in before the frost
        W = bark('#6a4c40', 3); H = 25
        for x in (-15, 14): cyl((x, 0, 0), (x + .4, 0, H + 2), 1.9, 1.6, W, 10, .3, False); mound((x, -.6, 0), (5.4, 3), 4, int(x) + 30, S); hose([(x, 0, H - 7), (x + (4.5 if x < 0 else -4.5), 0, H - .6)], .9, .9, W, 8, 2)
        cyl((-18, 0, H), (17.6, 0, H + .4), 1.7, 1.7, wood('#7a5a48', 'x', seed=4), 12, .3, False)
        for i, l in enumerate((5, 9, 14, 8, 17, 11, 6, 13, 19, 10, 15, 7, 9, 4)): spike(-16.4 + i * 2.5, -.6 - (i % 2) * .5, H - .6, l, 1.35 if l > 9 else 1.05, M)
        for i in range(9): body((-16 + i * 4, .1, H + 2), (3.2, 2, 1.7 + .7 * ((i * .618) % 1)), i + 40, S, 10, 5., sub=4, smooth=True)
        for x, l in ((-6, 4), (4, 5.6), (9.4, 3)): spike(x, -1.4, 0, -l, 1.3, M); mound((x, -1.6, 0), (3.6, 2), 1.8, 7, S)
    else:           # a pipe of the ice factory that burst and froze as it ran
        P = painted('#b0563a', .5, .6, .4, .4, seed=61); C = plain('#8c96ac', .3, .8); hose([(-17, 1, 0), (-17, 1, 14), (-16, 1, 19.4), (-11, 1, 21), (2, 1, 21), (11, 1, 21)], 2.5, 2.5, P, 16, 6)
        for a, b in (((-17, 1, 5), (-17, 1, 7)), ((-9, 1, 21), (-7, 1, 21)), ((9.4, 1, 21), (12, 1, 21))): cyl(a, b, 3.5, 3.5, C, 18, .3)
        cyl((0, 1, 23), (0, 1, 27), .8, .8, C, 8); hose([(cos(i / 12 * tau) * 3.6, 1 + sin(i / 12 * tau) * 3.6, 27.4) for i in range(13)], .8, .8, painted('#d83a30', .2, .4, .3, seed=62), 8, 1); cyl((-3.6, 1, 27.4), (3.6, 1, 27.4), .6, .6, C, 6)
        hose([(11, 1, 20.6), (13.6, .6, 20), (14.4, 0, 15), (14, -.6, 7), (13.4, -.8, 0)], 0, 0, icem(.25, '#2456b4'), 18, 6, prof=lambda f: 2.2 + .7 * sin(f * 13) * f + f * 1.8, ground=True); [spike(12.4 + i * 1.6, -2.6, 16 - i * 2, 11 - i * 2, 1.2, M) for i in range(3)]; mound((12.6, -1, 0), (7, 4.4), 3.4, 9, S)
        for i, l in enumerate((9, 14, 6, 11, 16, 8, 12, 15, 7)): spike(-13.6 + i * 2.8, -.8, 20, l, 1.3 if l > 9 else 1.05, M)
        for i in range(6): body((-13 + i * 4.4, 1.2, 23.2), (3.2, 2, 1.5), i + 50, S, 10, 5., sub=4, smooth=True)
        mound((-15.4, 0, 0), (5, 3.6), 4, 53, S); mound((-3, -1, 0), (8, 3), 2.6, 54, S); [spike(x, -1.4, 0, -l, 1.2, M) for x, l in ((-5, 4), (3, 5))]


def snowpile(v):
    S = snow()
    if v == 0: mound((-1.6, .6, 0), (13.4, 6.4), 9.4, 3, S, sharp=.6); mound((8, -1, 0), (8.4, 5), 6, 5, S); mound((-9, -2, 0), (6.4, 3.8), 3.6, 7, S); ball((13.4, -4, .8), 1.1, S, 2); ball((3, -5, .7), .9, S, 2)
    elif v == 1: mound((-5, .8, 0), (10.4, 6), 11.6, 11, S, sharp=.62); mound((7, -.4, 0), (9.4, 5), 8, 13, S); mound((-1, -3, 0), (7, 3.4), 4, 16, S); crystal((10, -2, 1), (.45, -.1, 1), 12, 2.2, 4, icem()); crystal((13, -2.4, 0), (.9, -.1, 1), 7, 1.6, 5, icem())
    elif v == 2:        # somebody gave up digging
        mound((-1, .8, 0), (14, 6), 7, 12, S); mound((8, .6, 0), (8.4, 5.4), 9, 18, S, sharp=.62); W = wood('#c88a50', 'z', seed=2); R = painted('#e03a30', .1, seed=3); hose([(-5.4, -1.4, 5), (-9.4, -.4, 21)], .95, .95, W, 8, 2); cyl((-12, -.4, 21), (-7, -.4, 21.4), 1.1, 1.1, R, 8); prism([(-7.4, 1), (-2.6, 2), (-3.4, 8), (-5, 9), (-7.4, 7.6)], -3.6, -2.8, R, .4); mound((-6, -3.8, 0), (6.6, 2.8), 4, 21, S)
    else:
        mound((4, .8, 0), (12, 6), 9.6, 24, S, sharp=.6); mound((-7, -.4, 0), (9, 5), 6, 27, S); B = bark('#6a4c40', 3)
        hose([(-1, -4, 1), (-7, -4.6, 5), (-11, -3.4, 11)], 1.1, .6, B, 8, 5); hose([(-7, -4.6, 5), (-6, -4.4, 10.6)], .8, .5, B, 7, 3); hose([(-9.4, -4, 8), (-13.6, -4, 9)], .6, .4, B, 7, 2); mound((2, -4, 0), (7, 2.6), 3, 29, S)


def iceblock(v):
    """A block of clear ice from the old factory, and what was in the water when it froze."""
    X, Y, Z = 12.5, 4, 29; back = N('iceback'); c = ramp_node(back, back.step(height(back), 0, Z), ('#3a8ad0', '#1c5298', '#143c80', '#2a6cb4')); back.set('Base Color', c); back.set('Emission Color', c); back.set('Emission Strength', .1)
    box(-X + .6, X - .6, Y - .8, Y, .2, Z - .4, back.m, 0); box(-X + .6, X - .6, -Y + .6, Y, .1, .8, back.m, 0); [box(x, x + .5, -Y + .6, Y, .2, Z - .4, back.m, 0) for x in (-X + .4, X - .9)]
    y = -1.; L0 = set(bpy.data.objects)
    if v == 0:      # what the cat left of a fish
        B = flat('#fff8e4'); hose([(-5, y, 0), (6, y, 0)], .8, .8, B, 8, 2); ball((-7, y, 0), (3.6, 1.2, 3.8), B, 3); ball((-7.6, y - 1.1, .9), (1.1, .5, 1.2), flat('#141a3c'), 2); prism([(-11, -1), (-7.4, -2.2), (-7.4, -1.2), (-10, -.4)], y - 1.4, y, flat('#141a3c'), 0)
        for x, l in ((-1.8, 5.2), (1., 4.6), (3.8, 3.4)): prism([(x - .7, l), (x + .7, l), (x + .7, -l), (x - .7, -l)], y - .5, y + .5, B, .1)
        prism([(5.4, 0), (9.6, 5), (8.4, 0), (9.6, -5)], y - .5, y + .5, B, .2); at = (.4, 13.4, -.42, 1.1)
    elif v == 1:    # a boot
        B = flat('#c0502c'); D = flat('#5a2430'); prism([(-4.6, 9), (2.4, 9), (2.2, -.6), (7.6, -3), (8.4, -5.6), (7.8, -7), (-4.6, -7)], y - 1.8, y + 1.8, B, .9); prism([(-5, -6.6), (8.6, -6.6), (8.6, -8.6), (-1, -8.6), (-1.4, -7.8), (-2, -8.6), (-5, -8.6)], y - 2.1, y + 2, D, .2); box(-5.2, 3, y - 2.2, y + 2.1, 7.2, 9.6, flat('#f0c890'), .5)
        for z in (4.4, 1.6, -1.2): box(-1, 3 + max(0, -z) * .8, y - 2.4, y - 1.6, z, z + 1.1, flat('#ffe8b0'), 0)
        at = (-1.6, 13.4, -.12, 1.22)
    elif v == 2:    # an umbrella
        R = flat('#ff5470'); W = flat('#ffe4ea')
        for i in range(6): a0, a1 = pi - i * pi / 6, pi - (i + 1) * pi / 6; prism([(0, 9.4)] + [(cos(lerp(a0, a1, q / 4)) * 9.6, sin(lerp(a0, a1, q / 4)) * 9.2) for q in range(5)] + [(cos((a0 + a1) / 2) * 8.4, sin((a0 + a1) / 2) * 7.4 - .4)], y - .8, y + .8, (R, W)[i % 2], .1)
        for i in range(6): a0, a1 = pi - i * pi / 6, pi - (i + 1) * pi / 6; prism([(cos(a0) * 9.6, sin(a0) * 9.2), (0, 9.4), (cos(a1) * 9.6, sin(a1) * 9.2), (cos(a1) * 9.6 * .92, 0), (cos(a0) * 9.6 * .92, 0)], y - .6, y + .6, (R, W)[i % 2], .1)
        cyl((0, y, 9), (0, y, 11), .6, .3, flat('#fff0c0'), 8); hose([(0, y - .4, 1), (0, y - .4, -8), (.8, y - .4, -10), (2.6, y - .4, -10), (3.2, y - .4, -8.4)], .8, .8, flat('#ffd070'), 8, 4); at = (0, 12.6, .2, 1.04)
    elif v == 3:    # an alarm clock, ten past ten for ever
        G = flat('#ffb42e'); D = flat('#2a2450'); cyl((0, y + 2, 0), (0, y - 1.4, 0), 7.4, 7.4, G, 32, .4); cyl((0, y - 1.3, 0), (0, y - 1.8, 0), 5.8, 5.8, flat('#fff8ec'), 32); cyl((0, y - 1.8, 0), (0, y - 2.3, 0), .9, .9, D, 10)
        for x, z in ((-2.7, 2.3), (3, 2.9)): hose([(0, y - 2.1, 0), (x, y - 2.1, z)], .65, .5, D, 6, 2)
        for s in (-1, 1): ball((s * 5.4, y, 7.4), (3.2, 2, 2.6), G, 2); hose([(s * 4, y, -5.6), (s * 6, y, -8.8)], .9, .7, G, 8, 2)
        hose([(-2, y, 9.6), (0, y, 11), (2, y, 9.6)], .6, .6, flat('#ffe0a0'), 6, 3); at = (0, 13., .1, 1.24)
    else:           # a rubber duck
        G = flat('#ffd22e'); ball((1, y, -3), (8, 3, 5.6), G); ball((-3.6, y - .2, 5), (4.8, 2.8, 4.7), G); prism([(6, -3), (11, 2.6), (9, -4)], y - 1.4, y + 1.4, G, .4); ball((3, y - 2.5, -2.4), (4, 1, 2.6), flat('#ffaa1e'), 2); prism([(-7.4, 5.6), (-12, 4.6), (-11.4, 3), (-7, 2.8)], y - 1.6, y + .4, flat('#ff6a2a'), .5); ball((-5, y - 2.7, 6.4), (1, .6, 1.3), flat('#1c1c40'), 2); ball((-5.3, y - 3.2, 6.9), .4, flat('#ffffff'), 1); at = (.7, 12.4, .1, 1.02)
    x, z, r, s = at; M = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(-r, 4, 'Y') @ Matrix.Diagonal((s, .75, s * 1.08, 1))
    for o in bpy.data.objects:
        if o not in L0: o.matrix_world = M @ o.matrix_world
    # The skin of the block: mostly clear, white along the edges, two hard streaks of light across the front.
    g = N('iceskin'); t = g.t; tr = g.n('ShaderNodeBsdfTransparent'); mx = g.n('ShaderNodeMixShader'); up = g.n('ShaderNodeSeparateXYZ'); g.link(g.n('ShaderNodeNewGeometry').outputs['Normal'], up.inputs[0])
    edge = g.step(g.ao(1.1, True), .82, .5); f = g.mul(g.mul(edge, .8), g.mul(g.step(up.outputs['Z'], .4, .8), .62), 'ADD'); f = g.mul(f, .03, 'ADD'); g.set('Base Color', rgb('#d8f4ff')); g.set('Roughness', .08); g.link(f, mx.inputs[0]); g.link(tr.outputs[0], mx.inputs[1]); g.link(g.b.outputs[0], mx.inputs[2]); g.link(mx.outputs[0], t.nodes['Material Output'].inputs[0])
    box(-X, X, -Y, Y + .2, 0, Z, g.m, 1.)
    for a in (((-9, -3.4, 0), (7, 3), 4.4), ((4, -4, 0), (8, 2.6), 2.8), ((11.4, -2.6, 0), (4.4, 3), 4.4)): mound(*a, 5, snow())
    mound((-5.6, .6, Z), (6.4, 3.2), 2.6, 8, snow()); mound((6, 1.6, Z), (5, 2), 1.6, 9, snow())



# --- farm ----------------------------------------------------------------------------------------------------------
def sunhead(p, r, face, seed=0):
    """A sunflower's head: two rings of petals round a dark plate with a lighter eye."""
    F = Fol(seed); p = V(p); face = V(face).normalized(); q = face.to_track_quat('Z', 'Y').to_matrix(); n = 13
    for ring in (0, 1):
        for i in range(n): a = (i + ring * .5) / n * tau; d = q @ V((cos(a), sin(a), .12 + ring * .2)); F.sheet(p + d * r * .46 + face * ring * .3, d, r * (.66 - ring * .14), r * .36, .3 + ring * .3, .72 + ring * .28 - .12 * sin(a), 0, k=3, side=q @ V((-sin(a), cos(a), 0)), prof=lambda f: (.6 + 1.2 * f) * (1 - f ** 3))
    F.done(toned('#c05a10', '#f0981c', '#ffd034', '#fff07c', foot=0, ao=0)); cyl(p - face * .4, p + face * .9, r * .54, r * .5, flat('#4a2418'), 20); cyl(p + face * .85, p + face * 1.15, r * .28, r * .24, flat('#8a4c24'), 16); ball(p - face * .8, r * .4, flat('#3c7a3c'), 2)


def sunflower(v):
    F = Fol(v + 1); G = plain('#4c8a3e', .6); M = toned('#0e3026', '#256438', '#569e44', '#b4dc68', foot=3.)
    for i, (x, y, h, r, tx, dz) in enumerate((((3, 2, 36, 6.4, .2, .4), (-6.4, 0, 28, 5.8, -.4, .45), (8.6, -1.4, 21, 5, .45, .5)), ((-3.6, 1, 37, 6.6, -.25, .4), (6.6, 0, 27.6, 5.8, .35, .45), (-9, -2, 16, 3.6, -.5, .7)), ((-7.4, 2, 33, 5.6, -.3, .4), (.6, .6, 27, 6, .05, .42), (8, 1.6, 35, 5.6, .3, .4), (5.4, -2.4, 14, 4.4, .5, .1)))[v]):
        top = V((x, y - 1.6, h)); hose([(x * .55, y, 0), (x * .8, y + .4, h * .55), (x, y + .6, h - 1.6), top], .95, .75, G, 8, 4); sunhead(top + V((0, -.8, 0)), r, (tx, -1, dz), i)
        for k, sg in enumerate((-1, 1, -1)):
            z = h * (.2 + k * .2)
            if h - z > r * .8 + 4: F.sheet((x * lerp(.55, .95, z / h), y - .3, z), (sg, -.35, .7), 7.4 - k * .8, 5., .25, .8, 1.7, .15, 6, prof=lambda f: math.sqrt(max(0, sin(pi * min(1, f * .86 + .14)))) * (1.1 - .5 * f))
    F.done(M); tufts(v, ((-7, -3), (1, -4), (9, -3)), GRASS(), 4.6)


def moonflower(v):
    """They open when the moon does."""
    C = [('#1c3cc0', '#4c80ff', '#9cc4ff', '#f0f8ff'), ('#1450b4', '#38a0f4', '#8cdcff', '#f0ffff'), ('#3a34c8', '#7870ff', '#b8b0ff', '#f4f0ff'), ('#1c58c4', '#50a8ff', '#a4dcff', '#f4ffff')][v]; F = Fol(v); L = Fol(v + 5); S = flat('#3f8478')
    P = N('moonpetal'); c = ramp_node(P, P.n('ShaderNodeAttribute', attribute_name='tone').outputs['Fac'], C); P.set('Base Color', shade(rgb(C[1]), .12)); P.set('Emission Color', c); P.set('Emission Strength', .36)
    def open_(p, r, face, n=5):
        p = V(p); face = V(face).normalized(); q = face.to_track_quat('Z', 'Y').to_matrix()
        for i in range(n): a = i / n * tau + pi / 2; d = q @ V((cos(a), sin(a), .22)); sd = q @ V((-sin(a), cos(a), 0)); F.sheet(p, d, r * 1.14, r * .84, -.1, .8 + .2 * d.dot(SUN), -.1, .1, 6, side=sd, prof=lambda f: sin(pi * min(1, .14 + f * .86)) ** .8 + .02); F.sheet(p + face * .15, d, r * .8, r * .2, .5, 1.1, -.1, 0, 3, side=sd)
        ball(p + face * r * .24, r * .2, lit('#ffc83c', '#fff0a0', power=.46), 2)
    def bud(p, d, l): F.sheet(p, d, l, l * .55, .2, .8, 0, .2, 4, prof=lambda f: sin(pi * min(1, .15 + f * .85)) + .05)
    for x, y, h, r, tx in (((0, 1, 19, 5.4, -.2), (-6, -1, 11, 3.6, -.6), (6.2, -1.2, 9, 3.4, .6)), ((-3.4, .6, 15, 4.6, -.4), (4.4, 1, 20, 4.6, .3), (1.6, -2.4, 6.4, 3.4, .1)), ((1, .4, 17, 6, .1),), ((-5, .6, 20, 3.8, -.4), (0, 1.4, 15, 3.8, 0), (5.4, 0, 19, 3.8, .4), (-1.4, -2.4, 7.4, 3.6, -.1)))[v]:
        t = V((x, y - 1, h)); hose([(x * .35, y * .5, 0), (x * .7 + .5, y, h * .6), t], .6, .5, S, 7, 4); open_(t, r, (tx, -1, .85))
    if v == 2: [(hose([(0, 0, 0), (x * .8, 0, h * .6), (x, -.6, h)], .5, .45, S, 7, 4), bud((x, -.6, h - .5), (x * .05, -.2, 1), 5.4)) for x, h in ((-6, 13), (6.6, 10))]
    for i in range(9): a = lerp(-1.5, 1.5, i / 8); L.sheet((a, -.6, 0), (a, F.rnd.uniform(-.5, .2), .9), L.rnd.uniform(6, 9), 2.8, .2, .75, 1.6, .2, 6)
    F.done(P.m); L.done(toned('#0c2a34', '#1c565a', '#3e8c80', '#92d8b8', foot=2.2))


def wheat(v):
    """A stand of ripe wheat, 32 px of a field: the ears of one tile lean into the next."""
    F = Fol(v + 40); rnd = F.rnd; E = Fol(v + 50); box(-16, 16, -2, 5.6, 0, 11, flat('#3a2420', .95), 0)
    for row, (y, h, n) in enumerate(((5, 17, 10), (1.6, 16, 11), (-1.6, 14.6, 10), (-4, 13, 11))):
        for i in range(n):
            x = -16 + 32 * (i + .5 + rnd.uniform(-.28, .28)) / n; hh = h + rnd.uniform(-1.8, 1.8); ln = .8 + rnd.uniform(-.7, .9) + (.6 if v == 1 else 0); t = V((x + ln, y, hh)); d = V((.28 + ln * .16, -.12, 1)).normalized()
            F.sheet((x, y, 0), (ln / hh, 0, 1), hh, 1.1, .1, .8 + rnd.uniform(-.15, .1), .05, k=4, prof=lambda f: 1); tn = rnd.uniform(-.14, .14) + row * .02
            for k in range(4):      # grains in pairs up the ear, awns on top
                q = t + d * (k * 1.45 - .6)
                for sg in (-1, 1): E.leaf(q + V((sg * .62, -.3, 0)), V((sg * .5 - .1, -1, .5)).normalized(), 2.1, .42 + tn + k * .09 - sg * .12, None, 1.2 * sg + pi / 2, .42)
            E.sheet(t + d * 4.6, d, 2.6, .8, .7 + tn, .95, .3, k=2)
            if i % 3 == 0: F.sheet((x, y - .4, hh * .5), (rnd.choice((-1, 1)), -.3, .8), 5.5, 1.3, .35, .85, 1.8, k=5)
    F.done(toned('#4a2c20', '#8a5a2a', '#cc9a40', '#f4d470', foot=5.)); E.done(toned('#7a4418', '#c8842a', '#f8c850', '#fff2a8', foot=0, ao=2.5, dark=.6))
    if v == 2:
        for x, y, h, c in ((-9, -5, 9, '#ff4a40'), (3.4, -5, 11.4, '#ff4a40'), (9.6, -4.6, 7.6, '#6a9cff')): hose([(x, y, 0), (x, y, h)], .4, .4, flat('#4a8a44'), 6, 2); bloom((x, y - .3, h), 2., c, '#2a1424' if c[1] == 'f' else '#f0f4ff', n=4 if c[1] == 'f' else 5, wide=.9, mr=.32)
    tufts(v, ((-12, -5), (-3, -5.4), (6, -5), (13, -5)), GRASS2(), 4.4)


def corn(v):
    F = Fol(v + 60); rnd = F.rnd; G = plain('#4e8c42', .6); T = Fol(4); C = Fol(5); box(-16, 16, 1.4, 5, 0, 18, flat('#0e2620', .95), 0)
    for row, (y, n, o) in enumerate(((3.6, 4, 0), (-1.6, 4, .5))):
        for i in range(n):
            x = -16 + 32 * (i + .28 + o * .9 * .5 + rnd.uniform(-.06, .06)) / n; h = (38 if row == 0 else 32) + rnd.uniform(-2.4, 2.4); hose([(x, y, 0), (x + .3, y, h)], 1., .6, G, 8, 2)
            for k in range(5):
                z = h * (.14 + k * .165); sg = 1 if (k + i + row) % 2 else -1; F.sheet((x, y - .4, z), (sg * .75, -.18 + rnd.uniform(-.15, .1), 1), rnd.uniform(10.5, 13) * (.74 if x * sg > 9 else 1), 2.5, .22, .78 + rnd.uniform(-.16, .16) - sg * .06, 2.2, .25, 8, prof=lambda f: min(1, .5 + f * 3) * (1 - f ** 2.2))
            for a in (-.55, -.2, .15, .5): T.sheet((x + .3, y - .2, h - .6), (a, -.1, 1), 6 - abs(a) * 3, 1.1, .3, .85, .5, k=3)
            if (i + row + v) % 2 == 0 or row == 1 and v == 2:
                z = h * .5; sg = 1 if i % 2 else -1; p = V((x + sg * 1.4, y - 1.4, z)); d = V((sg * .34, -.2, 1)).normalized(); cyl(p, p + d * 6.2, 1.5, .9, flat('#ffcf3a'), 10, .5); cyl(p + d * .8 + V((-.8, -.9, 0)), p + d * 4.6 + V((-.6, -.7, 0)), .5, .4, flat('#fff09a'), 6); C.sheet(p - d + V((sg * .8, -.2, 0)), d + V((sg * .3, 0, 0)), 5.6, 2.2, .4, .9, .3, .3, 4); C.sheet(p - d + V((-sg * .8, -.4, 0)), d - V((sg * .2, 0, 0)), 4.6, 2., .3, .8, .3, .3, 4)
    F.done(toned('#0c2c24', '#22633a', '#54a048', '#b8e070', foot=5.)); T.done(toned('#8a5a2c', '#d8a84c', '#ffe89c', foot=0, ao=0)); C.done(toned('#3a7a3c', '#8cc054', '#d8ec90', foot=0, ao=0)); tufts(v, ((-11, -4), (-2, -5), (7, -4), (14, -4.6)), GRASS(), 4.6)


def pump(x, y, r, h, col, seed=0, tilt=(0, 0), ribs=9, stem=True):
    M = N('pump'); c = [rgb(q) for q in col]; b = ramp_node(M, facing(M, lo=-.2, hi=1.), col); b = M.mix(M.mul(M.step(M.ao(1.6), .92, .55), .8), b, shade(c[0], .5)); b = M.mix(M.mul(M.step(height(M), 2.6, 0), .8), b, shade(c[0], .25)); M.set('Base Color', b); M.set('Roughness', .4)
    lathe((x, y, 0), [(r * a, h * z) for a, z in ((.4, .02), (.82, .1), (1, .34), (1, .56), (.86, .8), (.55, .96), (.2, .97), (.04, .9))], M.m, 72, tilt, ribs=ribs, rib=.17)
    if stem: hose([(x, y, h * .88), (x + .3, y, h + 1.2), (x + 1.8, y - .3, h + 2.6)], 1.1, .8, plain('#6c8a44', .7), 8, 4)


def vineleaf(F, x, y, s, a, t=.7): F.sheet((x, y, .3), (cos(a), sin(a), .7), s, s * .95, t - .3, t + .1, 1.3, .12, 5, prof=lambda f: math.sqrt(max(0, sin(pi * min(1, .1 + f * .9)))) * (1 + .22 * cos(f * 16)))


def pumpkin(v):
    O = ('#8a2c14', '#d8601c', '#ff9a30', '#ffcf70'); F = Fol(v); M = toned('#0e3026', '#1f6036', '#4a9c48', '#a4d868', foot=1.4); G = flat('#4a8a40')
    if v == 0: pump(0, 0, 8.4, 11, O); vineleaf(F, 6, -3, 5.6, -.3); vineleaf(F, -6.4, -2.6, 5, 3.4); hose([(1.8, -.3, 13), (6, -2, 9), (9, -3, 3), (10.4, -3.4, .5)], .5, .4, G, 6, 5)
    elif v == 1: pump(-3.8, .8, 6.6, 10.4, O); pump(5.4, -1, 5, 6.6, ('#8a3c14', '#e0801c', '#ffb83c', '#ffe48c'), 2); vineleaf(F, -8, -2.6, 4.6, 3.6); vineleaf(F, .6, -4, 4, -1.4)
    elif v == 2: pump(0, .4, 9.6, 7.6, ('#3e4a74', '#7486a8', '#aabccc', '#e4eef0'), 3, ribs=11); vineleaf(F, 7, -3.4, 5, -.2); vineleaf(F, -7, -3.6, 4.4, 3.5)
    else: pump(-4.8, 1.4, 5.6, 7.6, O); pump(4.8, 1.4, 5.8, 7, ('#6a2a1c', '#b84a20', '#ec7c2c', '#ffb464'), 4); pump(.2, -2.6, 4.4, 6, ('#8a3c14', '#e0801c', '#ffb83c', '#ffe48c'), 5); vineleaf(F, 8.4, -3, 4.4, -.4); vineleaf(F, -8.4, -2.6, 4, 3.6)
    F.done(M)


def cabbage(v):
    M = toned(*[('#0c3a2c', '#2a7c48', '#6cbc58', '#e0f8a4'), ('#2c1446', '#6a3084', '#b064b4', '#f4bce4'), ('#0e3640', '#2a7070', '#66b4a0', '#d4f8dc')][v], foot=1.2, ao=2., dark=.6); F = Fol(v); leaf_ = lambda f: math.sqrt(max(0, sin(pi * min(1, .16 + f * .84)))) * (1 + .1 * cos(f * 22))
    def head(x, y, s):
        for n, l, w, up, t, st in ((7, 8.8, 6.6, .28, .32, .3), (6, 5.6, 5.4, .8, .54, .1)):       # open leaves lying on the ground, then those that still hug the heart
            for i in sorted(range(n), key=lambda i: -sin(i / n * tau + st)): a = i / n * tau + st; d = (cos(a), sin(a) * .74, up); F.sheet((x + cos(a) * s * 1.2, y + sin(a) * s * .8, .4 + up * 1.4), d, l * s, w * s, t - .26, t + .16 + .12 * cos(a - 2.4), .5 - up, .3, 6, 4, leaf_, .5)
        ball((x, y, 3.2 * s), (3.3 * s, 2.7 * s, 3. * s), flat(('#b4e47c', '#c87ac8', '#a4dcc0')[v]), 3)
        for dx, w, t in ((-1.5, 4., .72), (1.9, 3.4, .5)): F.sheet((x + dx * s, y - 2.6 * s, 1.4 * s), (-dx * .16, .06, 1), 5.4 * s, w * s, t - .2, t + .24, -.6, -.3, 5, 4, leaf_, .3)
    head(0, .4, 1.) if v != 2 else (head(-4., .8, .76), head(4.8, -.6, .66)); F.done(M); ball((0, 0, 0), (6, 3.4, .6), flat('#1a1218'), 2)


# --- shore ---------------------------------------------------------------------------------------------------------
def shell(v):
    if v == 0:      # a scallop, open side down
        F = Fol(1); n = 7
        for i in range(n): a = lerp(.35, pi - .35, i / (n - 1)); F.sheet((0, -2, .4), (cos(a), sin(a), .55), 5.6, 2., .2, .62 + (.3 if i % 2 else 0), .9, .4, 5, prof=lambda f: .25 + f)
        F.done(toned('#a03a5c', '#ff8a9c', '#ffd8d0', foot=0, ao=0)); box(-1.5, 1.5, -2.8, -1.4, 0, 1.4, flat('#ffb0b0'), .3)
    elif v == 1: hose([V((cos(t) * r, sin(t) * r * .8, .9 + z)) for t, r, z in ((i / 22 * tau * 1.7 - .6, 3.2 * (1 - i / 26), i * .11) for i in range(23))], 1.9, .5, plain('#f0b070', .3), 10, 1); ball((2.9, -2, 1), (1.3, 1, 1.1), flat('#8a3c3a'), 2)
    elif v == 2:    # a turret, lying down
        for i in range(6): r = 2.3 * (1 - i / 6.6); x = -2.8 + i * 1.25; lathe((x, -.6 + i * .3, r * .95), [(r * .6, -.75), (r, -.2), (r * .9, .4), (r * .5, .8)], flat(('#fff0d8', '#d89a70')[i % 2]), 14, axis=(1, .24, 0))
    elif v == 3:    # a mussel, open like a butterfly
        for s in (-1, 1): F = Fol(3); F.sheet((s * .3, -2.2, .4), (s * .55, 1, .3), 5.8, 3.6, .3, .9, .5, .35, 5, 4, lambda f: math.sqrt(max(0, sin(pi * min(1, .1 + f * .9)))), .25); F.done(toned('#1c2c6c', '#4c70c8', '#b8d4ff', foot=0, ao=0))
        ball((0, .4, 1), 1., flat('#ffffff', .15), 2)
    else: lathe((0, 0, 0), [(3.8, .1), (3.9, .8), (3, 1.9), (1.2, 2.6), (.05, 2.7)], flat('#efe4d4'), 30); [ball((cos(a) * 1.9, sin(a) * 1.9, 2.1), (.75, .75, .5), flat('#a87c9c'), 2) for a in [i / 5 * tau + pi / 2 for i in range(5)]]


def starfish(v):
    c = (('#c83c1c', '#ff7a34', '#ffc470'), ('#5c2c9c', '#a060e0', '#e4b8ff'))[v]; F = Fol(v); r = 5.
    for i in range(5):
        a = pi / 2 + i / 5 * tau + (.16, -.3)[v]; d = V((cos(a), sin(a), 0)); s = V((-sin(a), cos(a), 0)); L = r * (1, .9)[i % 2 if v else 0]
        for sg in (-1, 1): F.poly([V((0, 0, 1.6)), d * L + V((0, 0, .5)), d * L * .5 + s * sg * 1.15 + V((0, 0, .1)), d * 1.4 + s * sg * 1.75 + V((0, 0, .1))], (UP + s * sg * .9).normalized(), .42 + .4 * (s * sg).dot(SUN))
        [ball(d * q + V((0, 0, 1.5 - q * .2)), .5, flat(c[2]), 1) for q in (1.6, 3.2)]
    F.done(toned(*c, foot=0, ao=0)); ball((0, 0, 1.4), .8, flat(c[2]), 2)


def coral(v):
    rnd = random.Random(v + 3); S = rockm('#6a6888', seed=2)
    if v == 0:      # a little red tree
        A = plain('#ff4a5c', .5); A2 = plain('#c02c50', .5); T = flat('#ffc8c0')
        def limb(p, d, l, r, n):
            e = p + d * l; m = (p + e) / 2 + V((rnd.uniform(-.6, .6), 0, 0)); hose([p, m, e], r, r * .82, A if d.x < .2 else A2, 9, 3)
            if n == 0: ball(e, r * .98, T, 2); return
            for s in (-1, 1): limb(e, (d + V((s * rnd.uniform(.5, .85), rnd.uniform(-.25, .2), .15))).normalized(), l * rnd.uniform(.72, .88), r * .84, n - 1)
        for x, dx in ((-2.4, -.45), (1.4, .1), (3.6, .7)): limb(V((x, 0, 1.4)), V((dx, 0, 1)).normalized(), 7.4 if dx == .1 else 6, 1.35, 2)
    elif v == 1:    # a sea fan
        P = plain('#a45cf0', .5); P2 = plain('#6a34b8', .5); L = 17
        hose([(0, 0, 1), (0, 0, 7)], 1.5, 1.1, P2, 8, 2)
        for i in range(9): a = lerp(-1.15, 1.15, i / 8); hose([(0, 0, 5), (sin(a) * L * .4, 0, 5 + cos(a) * L * .45), (sin(a * 1.1) * L * .72, 0, 5 + cos(a * 1.1) * L * (.98 - .08 * (i % 2)))], .85, .5, P if i % 2 else P2, 7, 4)
        for q in (.45, .7, .92): hose([(sin(a) * L * .7 * q, .2, 5 + cos(a) * L * .96 * q) for a in [lerp(-1.18, 1.18, k / 12) for k in range(13)]], .45, .45, P, 6, 1)
    else:           # a brain and three pipes
        g = N('brain'); w = g.n('ShaderNodeTexWave'); w.inputs['Scale'].default_value = .2; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 0; w.inputs['Detail Scale'].default_value = .55; g.link(g.co, w.inputs[0]); g.set('Base Color', g.mix(g.step(w.outputs[1], .3, .6), rgb('#c05a1c'), rgb('#ffc860'))); g.set('Roughness', .6); body((-3, 0, 4), (7.6, 5.6, 7.6), 5, g.m, 12, 6., (.94, 1), smooth=True)
        for x, y, h, r in ((5.4, 1, 17, 2.4), (8.6, -.6, 11, 2.), (3.4, -3.6, 7, 1.7)): lathe((x, y, 0), [(r * .8, 0), (r * .8, h * .6), (r, h * .94), (r * 1.1, h), (r * .7, h + .1), (r * .6, h - 1.4)], plain('#3cc4b4', .5), 20); cyl((x, y, h - 1.2), (x, y, h - .4), r * .72, r * .72, flat('#0e3444'), 14)
    body((0, 0, .6), (8.6, 4.6, 2.6), 8, S, 11, sub=4); F = Fol(2)
    for x, a in ((-8, 2.8), (8.4, .3), (4, -.6)): F.sheet((x * .7, -2, .5), (cos(a), sin(a) * .5, .5), 5, 1.8, .3, .8, 1.4, k=5)
    F.done(toned('#0c2a24', '#24583a', '#6c9c42', foot=0))


def ribbon(F, pts, w, t0, t1):
    """A wet strand lying along a line on the ground; its shine comes and goes."""
    p = curve(pts, 6); m = len(p) - 1; rows = []
    for i, q in enumerate(p): d = p[min(i + 1, m)] - p[max(i - 1, 0)]; s = V((-d.y, d.x, 0)); s = s.normalized() if s.length > .01 else V((0, 1, 0)); f = i / m; k = w * .5 * min(1, .35 + f * 5) * min(1, .15 + (1 - f) * 4); rows.append((q + s * k, q - s * k, lerp(t0, t1, .5 + .5 * sin(f * 9 + t0 * 20)), s))
    for (a, b, t, s), (c, d, u, _) in zip(rows, rows[1:]): F.poly([a, b, d, c], [(UP + s * .7).normalized(), (UP - s * .7).normalized(), (UP - s * .7).normalized(), (UP + s * .7).normalized()], [t, t - .1, u - .1, u])


def seaweed(v):
    c = (('#0c2e26', '#1f6a42', '#54a84e', '#c4ea74'), ('#2c1a18', '#744220', '#b87830', '#f4c868'), ('#34102c', '#862648', '#cc5062', '#ffa89c'))[v]; F = Fol(v + 4); rnd = F.rnd; n, w = ((6, 2.3), (5, 2.5), (8, 1.5))[v]; tips = []
    for i in range(n):
        f = i / (n - 1); y = lerp(3.8, -3.6, f); x = rnd.uniform(-2, 2); L = rnd.uniform(8.4, 10.4) * (1 - .35 * abs(f * 2 - 1)); ph = rnd.uniform(0, tau); am = (1.3, 1.1, 1.7)[v]; pts = [(x - L + 2 * L * k / 5, y + am * sin(ph + k * 1.7), .3 + .9 * sin(pi * k / 5) + i * .05) for k in range(6)]; ribbon(F, pts, w, .3 + .2 * (i % 2), .72 + .16 * (i % 2))
        if v == 1:
            for k, sg in ((1, 1), (3, -1), (4, 1)): p = V(pts[k]); e = p + V((2.8, sg * 2.2, .2)); ribbon(F, [p, p.lerp(e, .6) + V((0, sg * .3, .2)), e], 1.7, .5, .8); tips.append(e)
    F.done(toned(*c, rough=.25, foot=0, ao=1.4, dark=.7)); B = flat(c[3], .2)
    for p in tips[::2]: ball(p + V((0, 0, .6)), 1.05, B, 2)
    if v == 0:
        for x, y in ((-5, -1), (4.4, 1.6), (6.6, -2)): ball((x, y, 1.8), 1.1, B, 2)
    if v == 2: lathe((3, -1.6, 1.4), [(1.7, 0), (1.9, .5), (1.2, 1.4), (.05, 1.7)], flat('#f4e0cc'), 14); ball((3, -2.2, 2.6), .6, flat('#c8848c'), 1)


def driftwood(v):
    W = wood('#b0a49c', 'x', seed=v + 2); D = flat('#4a3c40'); L = flat('#e8dcc8')
    def end(p, d, r): cyl(V(p) - V(d) * .4, V(p) + V(d) * .3, r * .96, r * .9, L, 14); cyl(V(p) + V(d) * .25, V(p) + V(d) * .4, r * .5, r * .46, plain('#a08c80', .8), 12)
    if v == 0:
        hose([(-19, 1, 2.6), (-8, .4, 3.4), (4, -.4, 3.2), (18, .6, 2.4)], 3.4, 2., W, 16, 7, .1, 3, True); end((-19.2, 1, 2.6), (-1, 0, 0), 3.3)
        hose([(-5, .6, 5), (-8, 1, 9), (-13, 1, 12)], 1.5, .7, W, 10, 5, .1, 4); hose([(6, 0, 5), (10, .6, 8.4), (11, 1, 12)], 1.3, .6, W, 10, 5, .1, 5); hose([(13, -.6, 2.6), (19.4, -3, 3.4)], 1.1, .6, W, 8, 3)
    elif v == 1:    # a root the sea has worked on for years
        hose([(-18, 0, 1.6), (-10, 1, 4), (-4, 1, 8.6), (3, .6, 8), (9, 0, 3.6), (18, -.6, 1.4)], 0, 0, W, 16, 7, .16, 6, True, prof=lambda f: 1.1 + 2.8 * sin(pi * f) ** .8)
        for a in (((-6, 1, 8), (-10, 2, 13), (-8, 2, 16)), ((0, 1, 9), (3, 2, 14), (8, 2, 14.6)), ((-10, 0, 4), (-15, -3, 3), (-18.6, -4, 1)), ((8, 0, 4), (13, 2.4, 6), (18, 3, 7))): hose(a, 1.7, .55, W, 9, 5, .14, 7, True)
        ball((-.4, -2.7, 7.6), (1.7, .9, 1.3), D, 2)
    else:           # two pieces and a bit of a boat
        hose([(-19, 2.4, 1.8), (-4, 2, 3), (10, 1.4, 1.8)], 2.4, 1.7, W, 14, 6, .1, 8, True); end((10.4, 1.4, 1.9), (1, 0, 0), 1.7); hose([(-6, -4, 1.4), (5, -.6, 5.4), (15, 4, 8.6)], 1.8, 1.1, wood('#8c7c78', 'x', seed=7), 12, 6, .1, 9, True)
        P = wood('#6a8c98', 'x', seed=9); o = prism([(4, .3), (19, .3), (18, 1.3), (19.4, 2.4), (17.4, 3.4), (4.6, 3.4)], -4.6, -3.4, P, .2); [ball((x, -4.8, 2), .5, D, 1) for x in (6.4, 15)]
    for x, y, r in (((-13, -1.6, 7), (12, -2.4, 6)), ((-15, -1.4, 6), (15, -1.8, 6)), ((-12, .6, 8), (9, -4.4, 5)))[v]: mound((x, y, 0), (r, r * .36), 1.6, int(x) + 20, plain('#8a7656', .95))     # sand that has blown against it


# --- gardens -------------------------------------------------------------------------------------------------------
def flowerbed(v):
    X, Y = 16.4, 6.2; S = flat('#22161c', .95)
    if v in (0, 4):
        M = rockm('#a09cb8' if v == 0 else '#8e8aa6', seed=v); n = 7
        for y in (Y, -Y):
            for i in range(n): x = lerp(-X + 1.6, X - 1.6, i / (n - 1)); body((x, y, 1.8), (2.7, 1.9, 2.4 + .5 * ((i * .618) % 1)), i + int(y) + 20, M, 11, 16., (.86, 1), 4)
        for x in (-X, X):
            for y in (-2.6, 2.2): body((x, y, 1.8), (2, 2.6, 2.5), int(x + y) + 50, M, 11, 16., (.86, 1), 4)
    elif v == 1:
        from roof import brick
        B = brick('#a8483c', '#c8b8a8', .9, 3); [box(-X, X, y - 1.3, y + 1.3, 0, 4.2, B, .3) for y in (-Y, Y)]; [box(x - 1.3, x + 1.3, -Y, Y, 0, 4.2, B, .3) for x in (-X, X)]
    elif v == 2:
        for y in (-Y, Y): [cyl((x, y, 0), (x, y, 4 + 1.1 * ((i * .618) % 1)), 1.45, 1.45, bark('#9a6a44', i % 3), 12, .3) for i, x in enumerate([-X + 2.95 * k for k in range(12)])]
        for x in (-X, X): [cyl((x, y, 0), (x, y, 4.4), 1.45, 1.45, bark('#9a6a44', 1), 12, .3) for y in (-3.2, 0, 3.2)]
    else: P = plain('#e4e2f0', .6); [box(-X, X, y - .7, y + .7, .6, 3.6, P, .3) for y in (-Y, Y)]; [box(x - .7, x + .7, -Y, Y, .6, 3.6, P, .3) for x in (-X, X)]; [box(x - 1.2, x + 1.2, y - 1.2, y + 1.2, 0, 5.4, P, .5) for x in (-X, 0, X) for y in (-Y, Y)]
    box(-X + 1, X - 1, -Y + 1, Y - 1, 0, 2.8, S, 0); F = Fol(v); F.clump((0, .6, 3.4), (15, 5.4, 3.4), 520, 2.7, -.04, .16)
    pal = (('#ff5a6e', '#ffb0b8', '#ffffff'), ('#ffd23a', '#ff9a2e', '#fff4b0'), ('#7a8cff', '#b4a0ff', '#e8f0ff'), ('#ff7ac4', '#c86aff', '#ffd0ec'), ('#ff6a3a', '#ffd23a', '#e83a4a'))[v]; rnd = random.Random(v)
    for i in range(13): x = lerp(-13.4, 13.4, (i * .618) % 1); y = lerp(3.8, -3.8, i / 12); F.sheet((x, y, 2.6), (rnd.uniform(-.6, .6), -.1, 1), rnd.uniform(5, 7.4), 1.8, .2, .8, 1.1)
    F.done(toned('#0c2c24', '#1f6038', '#469a48', '#a0d868', foot=0, ao=3.))
    for i in range(19):
        x = lerp(-14, 14, (i * .618 + .1) % 1); y = lerp(4.4, -4, i / 18); h = 6.4 + 2.4 * ((i * .38) % 1) + (y + 4) * .22; c = pal[(i * 2 + i // 3) % 3]; p = V((x, y - .4, h))
        if v == 2 and i % 3 == 0:      # spires between the round heads
            for k in range(5): ball(p + V((.3 * (-1) ** k, 0, k * 1.3 - .4)), 1.35 - k * .2, flat((pal[1], pal[0])[k % 2]), 2)
        elif v == 1 and i % 2 == 0: tulip(p - UP * .6, 1.6, c, 3.2)
        elif v == 4: ball(p, (2.1, 1.9, 1.8), flat(c), 2); ball(p + V((-.5, -.6, 1.1)), (1.1, .9, .7), flat('#ffe8a0' if c != pal[1] else '#ffffff'), 2)
        else: bloom(p, 2.1, c, '#fff0a0' if c != '#ffd23a' else '#c85a1e', n=5, wide=.8, spin=i, mr=.36)


HEDGE = ('#0c2e2a', '#1c5a3c', '#3c8c48', '#8cc862'); HH = 14.3     # height: 12 px on the screen


def hedgewall(F, x0, x1, y0, y1, H, per, axis, seed=0):
    """Leaves all over a clipped block. Along its axis the pattern repeats every per units, so pieces join without a seam."""
    rnd = random.Random(seed); L = per
    def put(p, nr, t):
        a = rnd.uniform(0, tau); sz = 3.1 * rnd.uniform(.8, 1.2); w = V((rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), rnd.uniform(-.2, .4))); tn = t + rnd.uniform(-.19, .19)
        for k in range(-3, 4):
            q = p + V((k * L, 0, 0) if axis == 'x' else (0, k * L, 0))
            if x0 - 2 <= q.x <= x1 + 2 and y0 - 2 <= q.y <= y1 + 2: F.leaf(q, (nr + w).normalized(), sz, tn, nr, a)
    lo, hi = (y0, y1) if axis == 'x' else (x0, x1); W = hi - lo
    for _ in range(int(L * W * 1.5)):      # the top, brightest along the edge towards the light
        c = rnd.uniform(lo + .4, hi - .4); e = min(c - lo, hi - c); a = rnd.uniform(0, L); nr = V((0, 0, 1)); side = -1 if c - lo < hi - c else 1; b = max(0, 1 - e / 2.2)
        nr = (UP + (V((0, side, 0)) if axis == 'x' else V((side, 0, 0))) * b * .8).normalized(); put(V((a, c, H - b * .9)) if axis == 'x' else V((c, a, H - b * .9)), nr, .62 + (.24 if side < 0 else -.1) * b)
    for _ in range(int(L * H * 1.5)):      # the side one sees
        z = rnd.uniform(.4, H - .6); a = rnd.uniform(0, L); t = .1 + .34 * z / H
        if axis == 'x': put(V((a, lo, z)), V((0, -1, .25)).normalized(), t)
        else: [put(V((lo if sd < 0 else hi, a, z)), V((sd, 0, .25)).normalized(), t + .12) for sd in (-1, 1)]


def hedgeh(v):
    F = Fol(1); box(-60, 60, -4.6, 5, 0, HH - 1, flat('#0a201e', .95), .6); hedgewall(F, -20, 20, -5, 5, HH, 32, 'x', 5)
    if v == 1:
        for x, y, z in ((-9.6, -5.6, 9), (-5.4, -2, HH + .6), (-1, -5.8, 5.4), (3.4, 1.6, HH + .6), (6.6, -5.6, 10), (10.4, -1.6, HH + .6), (-10.6, 2.4, HH + .6)): bloom((x, y, z), 1.9, '#ffffff', '#ffd23a', n=5, wide=.8, spin=x)
    F.done(toned(*HEDGE, foot=4.4, ao=0))


def hedgev(v):
    F = Fol(1); box(-8.4, 8.4, -7.6, 60, 0, HH - 1, flat('#0a201e', .95), .6); hedgewall(F, -9, 9, -8, 24, HH, 16, 'y', 7); rnd = random.Random(3)
    for _ in range(330): x = rnd.uniform(-8.8, 8.8); z = rnd.uniform(.4, HH - .6); F.leaf(V((x, -8, z)), (V((rnd.uniform(-.4, .4), -1, .3 + rnd.uniform(-.2, .4)))).normalized(), 2.6 * rnd.uniform(.8, 1.2), .1 + .34 * z / HH + rnd.uniform(-.13, .13), V((0, -1, .25)).normalized())
    if v == 1:
        for x, y in ((-5, -5), (2.4, -1.6), (-1.6, 3.4), (6, 2)): bloom((x, y, HH + .6), 1.9, '#ffffff', '#ffd23a', n=5, wide=.8, spin=x)
    F.done(toned(*HEDGE, foot=4.4, ao=0))


def hedgeend(v):
    F = Fol(4); c = (0, 0, 8.4); r = (10.6, 8.6, 9.2); core([(c, r)], '#0a201e', .9); lathe((0, 0, 0), [(7.8, 0), (9.3, 4), (9.3, 8)], flat('#0a201e'), 24, sq=.8); F.clump(c, r, 1300, 2.6, .02, .13, tight=.93); rnd = F.rnd
    for _ in range(420): a = rnd.uniform(0, tau); z = rnd.uniform(.4, 7); k = lerp(.84, .98, z / 7); nr = V((cos(a), sin(a), .1)).normalized(); F.leaf(V((cos(a) * r[0] * k, sin(a) * r[1] * k, z)), (nr + V((rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), rnd.uniform(-.2, .4)))).normalized(), 2.6, .16 + .4 * clamp(nr.dot(SUN)) + rnd.uniform(-.12, .12), nr)
    F.done(toned(*HEDGE, foot=4.4, ao=0))


def topiary(v):
    """Clipped by somebody with patience: a cat, a duck, a bone and a rabbit."""
    F = Fol(v); M = toned('#0c302a', '#1c6440', '#48a04c', '#a8dc68', foot=0, ao=2.4); T = plain('#cc7246', .8); T2 = plain('#94482e', .8); bl = []; up = 9.4
    lathe((0, 0, 0), [(6.4, 0), (7.8, 6), (8.9, 6.1), (9.1, 9), (7.9, 9.1), (7.7, 8.2)], T, 32, sq=.62); lathe((0, 0, 0), [(6.9, 1.8), (7.3, 3.4)], T2, 32, sq=.62); lathe((0, 0, 7.6), [(7.7, 0), (7.6, .8)], flat('#1c2a20'), 24, sq=.62)
    e = lambda x, y, z, rx, ry, rz, t=0.: bl.append(((x, y, z + up), (rx, ry, rz), t)); cone = []
    if v == 0:
        e(1, 1, 7.4, 8.6, 6.4, 8.4); e(-1.4, -1.4, 13, 6, 5, 7.4, .04); e(-2, -2.6, 23.4, 7, 5.6, 6, .08); e(-4.6, -5, 2, 2.4, 2.4, 3); e(1, -5, 2, 2.4, 2.4, 3)
        [e(12 + q, 1.6, z, 2.3, 2.3, 2.6, .04) for q, z in ((-2.6, 1.6), (-.4, 4.4), (.4, 8.4), (-.6, 12.4), (-.8, 15.4))]; cone = [(-6.4, -2.4, 27.4, -8.4, 34.4, 3.), (2.2, -2.4, 27.4, 4.2, 34.4, 3.)]
    elif v == 1: cyl((1, 0, 7), (1, 0, 13), 1.4, 1.2, bark('#6a4a3c'), 8); e(1.6, 0, 9, 10.4, 6.4, 6.4); e(-5.6, -1, 21, 5.6, 5, 5.4, .06); e(-5, -.6, 14.4, 4.2, 4, 4.6, .02); cone = [(8.6, 0, 11, 14.6, 17, 3.6)]; e(4, -5, 9.6, 5.6, 2.4, 3.6, .12)
    elif v == 2: cyl((0, 0, 7), (0, 0, 22), 1.7, 1.3, bark('#6a4a3c'), 10); [e(sx * 9.6, 0, 20.4 + sz * 3.6, 4.9, 4.4, 4.7, .04 * sz) for sx in (-1, 1) for sz in (-1, 1)]; [e(x, 0, 20.4, 3.4, 3.6, 3.8) for x in (-6, -3, 0, 3, 6)]
    else: e(1, 1, 7.6, 8.4, 6.4, 8.2); e(-.6, -1.6, 17.6, 6.2, 5.2, 5.6, .06); e(8.6, 1, 4.4, 3.2, 3, 3, .14); e(-4, -5, 2, 2.6, 2.6, 2.8); e(2.8, -5, 2, 2.6, 2.6, 2.8); [e(lerp(a, b, k / 4), -1, 23 + k * 2.7, 2.3 - k * .1, 2, 2.6, .06) for a, b in ((-3.4, -5.4), (1.4, 4.6)) for k in range(5)]
    solid = [(V(c), r) for c, r, t in bl]
    inside = lambda p, me: any(i != me and ((p.x - c.x) / r[0]) ** 2 + ((p.y - c.y) / r[1]) ** 2 + ((p.z - c.z) / r[2]) ** 2 < .8 for i, (c, r) in enumerate(solid))
    for i, (c, r, t) in enumerate(bl): ball(c, tuple(q * .88 for q in r), flat('#0a2420', .95), 3); F.clump(c, r, int(30 * (r[0] * r[2] + r[0] * r[1] + r[1] * r[2]) / 3 + 40), 2.1, t + .07, .1, lambda p, i=i: not inside(p, i), tight=.92, wild=.35)
    for x0, y, z0, x1, z1, w in cone:      # ears and a tail
        n = 9
        for k in range(n): f = k / n; F.clump((lerp(x0, x1, f), y, lerp(z0, z1, f) + up), (w * (1 - f * .82), w * .7 * (1 - f * .7), w * .6), 46, 2., .12, .1, tight=.9, wild=.3)
        hose([(x0, y, z0 + up), (x1, y, z1 + up)], w * .8, .3, flat('#0a2420'), 8, 2)
    F.done(M); K = flat('#ffd23a', .3)
    if v == 1: prism([(-10, 20.6 + 9), (-14.6, 19.6 + 9), (-14, 18 + 9), (-9.6, 18 + 9)], -2.6, .4, flat('#ff9a3a'), .5)
    G = Fol(9); [G.sheet((x, -4.4, 8.6), (x * .06, -.7, .5), 4.4, 1.6, .2, .8, 2) for x in (-5, -2.6, 0, 2.8, 5.2)]; G.done(GRASS())


# name: (build, variants, canvas width, height, anchor x, anchor y)
PROPS = {
    'w_fern': (fern, range(4), 26, 20, 13, 15), 'w_shrub': (shrub, range(5), 32, 25, 14, 19), 'w_snowbush': (snowbush, range(3), 32, 26, 14, 20), 'w_grassclump': (grassclump, range(4), 20, 18, 9, 14),
    'w_flowers': (flowers, range(6), 26, 18, 12, 13), 'w_reed': (reed, range(4), 27, 36, 13, 31), 'w_lily': (lily, range(5), 22, 13, 11, 7), 'w_vine': (vine, range(2), 26, 32, 12, 27),
    'w_shroom': (shroom, range(5), 18, 17, 8, 13), 'w_bigshroom': (bigshroom, range(4), 38, 46, 17, 39),
    'w_rock': (rock, range(5), 29, 22, 13, 16), 'w_boulder': (boulder, range(3), 52, 42, 23, 31), 'w_mossrock': (mossrock, range(3), 42, 34, 18, 25), 'w_snowrock': (snowrock, range(4), 36, 28, 16, 20),
    'w_searock': (searock, range(3), 46, 37, 21, 26), 'w_standing': (standing, range(3), 30, 52, 13, 45),
    'w_iceshard': (iceshard, range(4), 35, 44, 16, 36), 'w_icicles': (icicles, range(2), 44, 34, 21, 28), 'w_snowpile': (snowpile, range(4), 38, 24, 17, 17), 'w_iceblock': (iceblock, range(5), 34, 39, 14, 30),
    'w_sunflower': (sunflower, range(3), 32, 44, 15, 39), 'w_moonflower': (moonflower, range(4), 24, 28, 12, 23), 'w_wheat': (wheat, range(3), 38, 33, 19, 27), 'w_corn': (corn, range(3), 40, 46, 20, 40),
    'w_pumpkin': (pumpkin, range(4), 27, 20, 12, 14), 'w_cabbage': (cabbage, range(3), 23, 17, 11, 11),
    'w_shell': (shell, range(5), 11, 9, 5, 5), 'w_starfish': (starfish, range(2), 13, 12, 6, 6), 'w_coral': (coral, range(3), 28, 27, 12, 22), 'w_seaweed': (seaweed, range(3), 27, 15, 13, 8), 'w_driftwood': (driftwood, range(3), 48, 21, 23, 15),
    'w_flowerbed': (flowerbed, range(5), 40, 26, 19, 17), 'w_hedgeh': (hedgeh, range(2), 32, 26, 16, 19), 'w_hedgev': (hedgev, range(2), 20, 35, 10, 25), 'w_hedgeend': (hedgeend, range(1), 27, 31, 12, 20), 'w_topiary': (topiary, range(4), 36, 50, 16, 41),
}

# For pack.py: a shadow ends in a curve instead of at the edge of the picture, and hedges keep to the plain pixel grid so that they join.
SHRINK = {
    'w_fern': {'reach': 12}, 'w_shrub': {'reach': 17}, 'w_snowbush': {'reach': 17}, 'w_grassclump': {'reach': 11}, 'w_flowers': {'reach': 13}, 'w_reed': {'reach': 13}, 'w_lily': {'dark': 0},
    'w_vine': {'reach': 13}, 'w_shroom': {'reach': 10}, 'w_bigshroom': {'reach': 20}, 'w_rock': {'reach': 15}, 'w_boulder': {'reach': 28}, 'w_mossrock': {'reach': 23}, 'w_snowrock': {'reach': 19},
    'w_searock': {'reach': 24}, 'w_standing': {'reach': 16}, 'w_iceshard': {'reach': 18}, 'w_icicles': {'reach': 22}, 'w_snowpile': {'reach': 20}, 'w_iceblock': {'reach': 19}, 'w_sunflower': {'reach': 16},
    'w_moonflower': {'reach': 11}, 'w_wheat': {'reach': 18}, 'w_corn': {'reach': 19}, 'w_pumpkin': {'reach': 14}, 'w_cabbage': {'reach': 11}, 'w_shell': {'reach': 6}, 'w_starfish': {'reach': 7},
    'w_coral': {'reach': 15}, 'w_seaweed': {'reach': 13}, 'w_driftwood': {'reach': 24}, 'w_flowerbed': {'reach': 20}, 'w_hedgeh': {'dark': 0, 'phase': (0, 0)}, 'w_hedgev': {'dark': 0, 'phase': (0, 0)}, 'w_hedgeend': {'reach': 14},
    'w_topiary': {'reach': 19},
}

# What of the ground it blocks, centred on the origin: a radius, a [width, depth] box, or 0 to walk over it.
FOOT = {
    'w_fern': 0, 'w_shrub': [22, 8], 'w_snowbush': [22, 8], 'w_grassclump': 0, 'w_flowers': 0, 'w_reed': 0, 'w_lily': 0, 'w_vine': 4, 'w_shroom': 0, 'w_bigshroom': 5,
    'w_rock': [18, 8], 'w_boulder': [36, 14], 'w_mossrock': [28, 12], 'w_snowrock': [24, 10], 'w_searock': [32, 13], 'w_standing': [18, 8],
    'w_iceshard': [18, 6], 'w_icicles': [36, 5], 'w_snowpile': 0, 'w_iceblock': [24, 12],
    'w_sunflower': [18, 5], 'w_moonflower': 0, 'w_wheat': 0, 'w_corn': [32, 8], 'w_pumpkin': [16, 7], 'w_cabbage': 0,
    'w_shell': 0, 'w_starfish': 0, 'w_coral': 5, 'w_seaweed': 0, 'w_driftwood': [36, 6],
    'w_flowerbed': [34, 14], 'w_hedgeh': [32, 10], 'w_hedgev': [18, 16], 'w_hedgeend': 9, 'w_topiary': 8,
}
