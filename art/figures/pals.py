"""The Lost Ones: eight street animals that can be freed from the pound wagon and tag along. Six frames of walking, four of what they do."""
import math, random
import bpy, bmesh
import fig, kit, quads, flyers
from fig import V
from flyers import turned, pitched
from sewer import ring
from mathutils import Matrix
TAU = math.tau; ball, cyl, box, plain, glow = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow
sin, cos = math.sin, math.cos; SOFT = '#2a1a16'


def scaled(k):
    M = Matrix.Scale(k, 4)
    for o in bpy.data.objects:
        if not o.get('keep'): o.matrix_world = M @ o.matrix_world
    for i, (v, *r) in enumerate(fig.MARKS): fig.MARKS[i] = (M @ v, *r)


def cloth(col): return fig.cloth(None, wrinkle=.18, rough=.75)


def eye(p, c=SOFT, big=True, shut=False):
    """Friends look at you with dark, wet eyes and a spark in them."""
    fig.mark(p, dict(rows=['...', 'ooo'] if shut else ['oWo', 'oIo', '.o.'] if big else ['oW', 'oo'], pal=dict(I=c[1:])))


def bandana(a, b, r, col, dots='#fff4e0'):
    """A cloth round the neck between two points, with its corner hanging down in front."""
    c = a.lerp(b, .5); ax = (b - a).normalized(); Z = fig.Skin().limb(c - ax * .9, c + ax * .9, r, r * .96, col); t = c + V((r * .45, -r * .72, -r * .35)); Z.limb(t, t + V((.9, -.4, -r * .85)), r * .5, .35, col).limb(t + V((-r * .5, 0, .2)), t + V((.7, -.4, -r * .6)), r * .3, .3, col)
    Z.build(.22, mat=cloth(col), relax=3); [ball(t + V((dx, -r * .42, dz)), .42, plain(dots, .6), 2) for dx, dz in ((-.8, -.6), (.9, -.9), (.3, -2.2))]


def biscuit(P, hd, rh, sh, rc, hip, rb, p):
    bandana(P(sh[0] + .3, sh[1] - rc * .35), P(hd[0] - rh * .15, hd[1] + rh * .35), rc * .86, '#e0382e')


def gran(P, hd, rh, sh, rc, hip, rb, p):
    S = fig.Skin(); C = '#ff6a9a'; h = P(*hd); S.blob(h + V((-rh * .25, 0, rh * .22)), (rh * 1.02, rh * 1.06, rh * .98), C); S.limb(h + V((-.2, -rh * .75, -rh * .45)), h + V((rh * .15, -rh * .5, -rh * 1.05)), rh * .34, rh * .26, C); S.limb(h + V((rh * .1, -rh * .55, -rh * 1.05)), h + V((-.8, -rh * .9, -rh * 1.7)), rh * .26, .3, C)
    S.build(.22, mat=cloth(C), relax=3)
    for k in range(7): t = k * 2.4; q = h + V((-rh * .25 + cos(t) * rh * .62, -rh * (.55 + .3 * sin(k)), rh * (.55 + .42 * sin(t)))); ball(q, .42, plain('#fff4e0', .6), 2)
    G = plain('#ffd25c', .2, .8); e = h + V((rh * .56, -rh * .98, rh * .22)); ring(e, rh * .42, .24, G, 'Z', 24).rotation_euler = (math.pi / 2, 0, 0); cyl(e + V((-rh * .4, 0, 0)), e + V((-rh * 1.1, .4, .3)), .2, .2, G, 6)
    a, b = P(hip[0] + 5, hip[1] - .8), P(sh[0] + .4, sh[1] - .3); Z = fig.Skin().limb(a, b, rb * .98, rc * 1.12, '#7a5ad0'); Z.paint(lambda v: 1 if (v.x - a.x) % 2.6 < .8 else 0, 0, '#c8b0ff'); Z.build(.26, mat=cloth(0), relax=3)


def fingers(P, hd, rh, sh, rc, hip, rb, p):
    h = P(*hd); C = '#1fb89a'; S = fig.Skin().blob(h + V((-rh * .22, 0, rh * .52)), (rh * .82, rh * .86, rh * .62), C); S.build(.22, mat=cloth(C), relax=2)
    for k in range(12): t = k / 12 * TAU; ball(h + V((-rh * .22 + cos(t) * rh * .8, sin(t) * rh * .84, rh * .36)), (.62, .62, .85), plain('#12806c', .8), 2)
    ball(h + V((-rh * .3, 0, rh * 1.32)), .95, plain('#fff4e0', .9), 2)


def duchess(P, hd, rh, sh, rc, hip, rb, p):
    a, b = P(sh[0] + .4, sh[1] - rc * .4), P(hd[0] - rh * .25, hd[1] + rh * .45); c = a.lerp(b, .55); ax = (b - a).normalized(); Q = ax.to_track_quat('Z', 'Y'); r = rc * .98
    for k in range(18): ball(c + Q @ V((cos(k / 18 * TAU) * r, sin(k / 18 * TAU) * r, 0)), .62, plain('#fdf6ff', .08), 2)
    ball(c + V((r * .55, -r * .86, -r * .5)), .95, plain('#ff4f7a', .05), 2); h = P(*hd) + V((-rh * .1, 0, rh * .82)); G = plain('#ffd25c', .15, .9)
    cyl(h, h + V((0, 0, .9)), rh * .5, rh * .54, G, 20); [cyl(h + V((cos(t) * rh * .48, sin(t) * rh * .48, .7)), h + V((cos(t) * rh * .56, sin(t) * rh * .56, 2.4)), .42, .1, G, 6) for t in (k / 6 * TAU for k in range(6))]; ball(h + V((rh * .35, -rh * .45, .6)), .5, plain('#5af0ff', .05), 2)


B = quads.QUADS
CALM = dict(glow=0)
HOUND = {k: v for k, v in B['bulldog'].items() if k not in ('collar', 'stud', 'atk')}
SETS = dict(
    biscuit=dict(HOUND, fur='#edc98e', dark='#a5683a', light='#fff6e4', paw='#fff6e4', eye=SOFT, extra=biscuit, pat='belly patch', atk=[dict(crouch=.6, head=.3, tail=1), dict(crouch=1, head=.5, tail=2), dict(reach=1, head=.2, u=.25), dict(reach=.8, u=.75)]),
    gran=dict({k: v for k, v in B['possum'].items() if k != 'atk'}, eye=SOFT, rh=4.3, snout=4.2, extra=gran, atk=[dict(rear=.4, head=-.2), dict(rear=.7, head=-.5), dict(rear=.5, head=-.2, jaw=.3), dict(crouch=.2)]),
    fingers=dict({k: v for k, v in B['bandit'].items() if k not in ('atk', 'sack')}, eye='#5af0d0', fur='#b8b0c8', rh=4.9, snout=3, extra=fingers, atk=[dict(crouch=.6, head=.6), dict(crouch=.9, head=1, tail=1), dict(crouch=.6, head=.8, tail=2), dict(rear=.4, tail=1)]),
    duchess=dict({k: v for k, v in B['ghostcat'].items() if k != 'atk'}, w=52, h=42, eye='#2a8aff', fur='#fbf2ec', dark='#e2cfc8', light='#ffffff', paw='#ffffff', inner='#f5a5b4', nose='#f08aa0', hair=2.1, tail='bushy', tailLen=13, rb=4.9, rc=4.8, rh=5, snout=1.1, len=11, leg=4.8, legR=1.2, earSize=.75, extra=duchess, pat='belly',
                 atk=[dict(arch=.6, puff=.6, jaw=.5, tail=1), dict(arch=1, puff=1, jaw=1, tail=2), dict(arch=.8, puff=1, jaw=1, tail=1), dict(arch=.3, puff=.4)]),
)
for k, d in SETS.items(): B[k] = d


def quad(kind, i):
    f = [dict(u=i / 6, tail=sin(i / 6 * TAU)) for i in range(6)] + SETS[kind]['atk']; quads.quad(kind, f[i])


flyers.BIRDS['pip'] = dict(flyers.BIRDS['pigeon'], body=4.6, head=3.5, wing=10.5, alt=12, eye=SOFT, c='#8fc0ee', wc='#a8d0f6', tip='#3a5a9a', neck='#5ae0c0', neck2='#ff9ad0', breast='#e6f2ff', tail='#4a6cae', beakc='#ff9a3a')


def pip(i):
    """The postbird: cap, satchel, and a letter that is always for somebody else."""
    fl = (0, .6, 1, .4, -.4, -.9); pose = dict(flap=fl[i], bob=sin(i / 6 * TAU) * .8) if i < 6 else (dict(flap=1), dict(flap=.2, pitch=.35), dict(flap=-1, pitch=.5, drop=1), dict(flap=.6))[i - 6]
    b = flyers.BIRDS['pip']; b['extra'] = lambda P, hx, hy, H, y, body: _post(P, hx, hy, H, y, body); flyers.bird('pip', pose); scaled(1.15)


def _post(P, hx, hy, H, y, b):
    N = plain('#24386e', .5); G = plain('#ffd25c', .2, .8); t = P(hx - .3, hy - H * .62); cyl(t, t + V((-.2, 0, 1.9)), H * .8, H * .98, N, 28, .3); cyl(t + V((0, 0, -.1)), t + V((0, 0, .6)), H * .84, H * .84, G, 28); ball(t + V((H * .7, 0, .1)), (H * .62, H * .66, .3), plain('#10182e', .12), 3); ball(t + V((H * .72, -.4, 1.2)), .55, G, 2)
    s = P(.2, y + b * .9, -b * .85); box(s.x - 2.6, s.x + 2.6, s.y - 1.1, s.y + .7, s.z - 2.2, s.z + 1.7, plain('#a5622e', .5), .4); box(s.x - 2.7, s.x + 2.7, s.y - 1.35, s.y - .9, s.z - .2, s.z + 1.8, plain('#7a4220', .5), .3); box(s.x - 1.4, s.x + 1.9, s.y - .6, s.y - .2, s.z + 1.2, s.z + 3, plain('#fff8e8', .7), .1); ball(s + V((0, -1.5, .2)), .45, G, 2)
    cyl(s + V((-2, 0, 1.6)), P(-1, y - b * .8, 0), .35, .35, plain('#7a4220', .5), 6)


def thimble(i):
    """A hedgehog with a thimble for a helmet. Curled up, he is the hardest ball in the city."""
    a = i - 6; f = i / 6; Sp, St, Cr = plain('#6a4630', .55), plain('#f0d8a8', .45), '#f2d2a4'; rnd = random.Random(4)
    if a in (0, 1, 2):
        c = V((0, 0, 8.6)); r = 6.4; ball(c, r, plain('#8a5a3a', .7), 4); rot = a * .7
        for k in range(230):
            z = 1 - 2 * (k + .5) / 230; t = k * 2.39996; q = math.sqrt(1 - z * z); n = V((cos(t) * q, sin(t) * q, z)); n = Matrix.Rotation(rot, 3, 'Y') @ n; n = (n + V((rnd.random() - .5, rnd.random() - .5, rnd.random() - .5)) * .22).normalized(); e = c + n * (r + 2.7); cyl(c + n * (r - .8), c + n * (r + 1.5), .52, .36, Sp, 6); cyl(c + n * (r + 1.5), e, .36, .04, St, 6)
        d = Matrix.Rotation(rot, 3, 'Y') @ V((.75, -.62, .2)); ball(c + d * (r + .4), (1.8, 1.5, 1.6), plain(Cr, .7), 3); ball(c + d * (r + 2), .7, plain('#1a1018', .2), 2); scaled(1.25); turned(-.3); return
    bob = abs(sin(f * TAU)) * .7 if a < 0 else 0; S = fig.Skin(); S.blob((-1, 0, 6.4 + bob), (7, 5.4, 4.9), '#8a5a3a', .3).blob((3.6, -.2, 5.2 + bob), (4.2, 4.2, 3.9), Cr, .4).limb((5, -.3, 5 + bob), (9.6, -.4, 3.9 + bob), 2.7, 1, Cr, .2)
    S.blob((0, -.2, 3.6 + bob), (6, 4.9, 2.6), Cr, .4)
    for s in (-1, 1): S.blob((2.7, s * 3.6 - .3, 8.8 + bob), (.8, 1.5, 1.6), '#c88a62', .1)
    for x, s, ph in ((-3.6, -1, 0), (-3.4, 1, .5), (3, -1, .5), (3.2, 1, 0)): sw = sin((f + ph) * TAU) * 1.7 if a < 0 else 0; up = max(0, cos((f + ph) * TAU)) * 1. if a < 0 else 0; S.limb((x, s * 2.9, 3.2), (x + sw, s * 3.3, 1 + up), 1.3, .9, Cr, .1).limb((x + sw, s * 3.3, .8 + up), (x + sw + 1.4, s * 3.5, .7 + up), .9, .7, '#e8a888', 0)
    S.build(.25, 900, .3, seed=2, var=.4); ball((10.4, -.4, 4.1 + bob), .95, plain('#1a1018', .15), 3)
    for k in range(250):
        z = rnd.random(); t = rnd.random() * TAU; q = math.sqrt(max(0, 1 - z * z)); n = V((cos(t) * q, sin(t) * q, z));
        if n.x > .55 + z * .15 or n.z < .08: continue
        p0 = V((-1.4 + n.x * 6.6, n.y * 5.2, 6 + bob + n.z * 4.7)); d = (V((n.x * .8 - .55, n.y, n.z + .25))).normalized(); L = 2.6 + rnd.random() * .9; cyl(p0, p0 + d * L * .6, .5, .34, Sp, 6); cyl(p0 + d * L * .6, p0 + d * L, .34, .04, St, 6)
    T = plain('#c8d0e4', .2, .9); h = V((3.7, -.2, 8.6 + bob)); cyl(h, h + V((-.5, 0, 3.6)), 2.9, 2.2, T, 26, .2); ball(h + V((-.5, 0, 3.6)), (2.2, 2.2, .8), T, 3); cyl(h, h + V((0, 0, .7)), 3.25, 3.25, plain('#ffd25c', .2, .8), 26)
    for k in range(20): t = k * 2.4; ball(h + V((-.25 + cos(t) * 2.62, sin(t) * 2.62, 1.2 + (k % 3) * .75)), .26, plain('#6a7290', .4), 1)
    eye(V((6.3, -3.1, 6.6 + bob))); ball((4.8, -3.7, 4.7 + bob), (.9, .3, .6), plain('#ff9a9a', .8), 2); scaled(1.25); turned(-.3)


def shelly(i):
    """A tortoise older than the street, wearing a traffic cone. She pulls in her head and the shell takes it."""
    a = i - 6; f = i / 6; inn = (0.5, 1, 1, .5)[a] if a >= 0 else 0; bob = abs(sin(f * TAU)) * .5 if a < 0 else -.9 * inn; Sk, Sd = '#a8cf6a', '#5f8f3e'; S = fig.Skin(); z = 7.4 + bob
    for x, s, ph in ((-5.4, -1, 0), (-5.2, 1, .5), (5, -1, .5), (5.2, 1, 0)):
        sw = sin((f + ph) * TAU) * 1.9 if a < 0 else 0; up = max(0, cos((f + ph) * TAU)) * 1.3 if a < 0 else 0; k = 1 - inn * .55; S.limb((x * k, s * 4.4 * k, 5), (x * k + sw, s * 6.2 * k, 1.5 + up), 2.5, 2.1, Sk).limb((x * k + sw, s * 6.2 * k, 1.2 + up), (x * k + sw + .9, s * 6.4 * k, 1 + up), 2, 1.6, Sk)
    hx = 13.2 - inn * 6.4; hz = 11.4 + bob - inn * 4 + (sin(f * TAU) * .6 if a < 0 else 0); S.limb((6, 0, 6.4 + bob), (hx - 1, 0, hz - 1), 2.3, 2, Sk).blob((hx, 0, hz), (3.6, 3.1, 3), Sk).blob((hx + 2, 0, hz - .7), (2.2, 2.4, 1.9), Sk).limb((-8.4, 0, 4.6), (-11.6 + inn * 2, 0, 3.4), 1.3, .3, Sk)
    S.paint(lambda p: .5 * max(0, sin(p.x * 2.1) * sin(p.z * 2.3 + p.y)) ** 2, 0, Sd); S.build(.26, mat=fig.cloth(None, rough=.55, wrinkle=.3, scale=.4), relax=3)
    ball((0, 0, z - .6), (10, 8.2, 3), plain('#e8c98a', .5), 4); ball((0, 0, z), (9.8, 7.9, 7.2), plain('#8a5a32', .3), 5); ring((0, 0, z - .2), 9.6, 1.05, plain('#c88a48', .35), 'Z', 48).scale = (1, .82, 1)
    pl = [V((0, 0, 1))] + [V((cos(k / 6 * TAU + .3) * .72, sin(k / 6 * TAU + .3) * .72, .66)) for k in range(6)] + [V((cos(k / 11 * TAU) * .97, sin(k / 11 * TAU) * .97, .2)) for k in range(11)]
    for k, n in enumerate(pl):
        n = n.normalized(); q = V((n.x * 9.7, n.y * 7.8, n.z * 7.1)); m = V((n.x / 9.7, n.y / 7.8, n.z / 7.1)).normalized(); r = (3.3, 3, 1.9)[0 if k == 0 else 1 if k < 7 else 2]; lit = inn > .9
        cyl(V((0, 0, z)) + q * .97, V((0, 0, z)) + q + m * .75, r, r * .72, glow('#7affc8', 1.5) if lit else plain(('#d8944a', '#c07a38')[k % 2], .28), 6, .25, smooth=False); cyl(V((0, 0, z)) + q + m * .7, V((0, 0, z)) + q + m * .95, r * .45, r * .36, glow('#d8fff0', 2) if lit else plain('#f0bc6a', .3), 6, 0, smooth=False)
    c = V((-1, 0, z + 7.4)); O, W = plain('#ff6a1e', .35), plain('#fdf6ea', .4); box(c.x - 3.3, c.x + 3.3, -3.3, 3.3, c.z - .2, c.z + .8, O, .3); cyl(c + V((0, 0, .6)), c + V((-.5, 0, 9)), 2.5, .6, O, 26); cyl(c + V((-.15, 0, 3)), c + V((-.3, 0, 5.2)), 2.02, 1.5, W, 26); cyl(c + V((-.36, 0, 6.4)), c + V((-.44, 0, 7.6)), 1.25, .96, W, 26)
    if inn < .9: eye(V((hx + 1.2, -2.9, hz + .9))); fig.mark(V((hx + 3, -2.2, hz - 1.4)), dict(rows=['oo'], pal=dict(o='3a5a2a')))
    turned(-.3)


def echo(i):
    """A bat with headphones two sizes too large. She hears the wave before it knows it is coming."""
    a = i - 6; f = i / 6; fl = (1, .55, -.2, -.9, -.45, .4)[i] if a < 0 else (.9, 1, .7, .2)[a]; y = 15 - fl * .9; Fu, Lt, Mb = '#8a5ad8', '#e8d0ff', '#c04a9a'; S = fig.Skin(); S.blob((0, 0, y), (4.4, 4, 5), Fu, 1.3).blob((1, -1.6, y - .4), (3, 2.8, 3.8), Lt, 1.3); H = V((1.6, -.8, y + 6.4)); S.blob(H, (4.6, 4.2, 4.2), Fu, .8).blob(H + V((1.8, -2.4, -1.4)), (2.2, 1.9, 1.6), Lt, .3)
    for s in (-1, 1): e = H + V((-1.2, s * 2.7, 3)); S.chain([e, e + V((-.6, s * 1.6, 3.4)), e + V((-1, s * 2.6, 6.8))], (2.1, 1.9, .3), Fu, .3); S.paint(e + V((.9, s * 1 - .6, 2.8)), (1.4, 1.5, 3), '#ff9ad0', .4); S.limb((-.6, s * 1.3, y - 4), (-1.2, s * 1.5, y - 6.6), .8, .4, '#4a2a6a', 0)
    S.build(.26, 2600, .32, seed=5, var=.35)
    for s in (-1, 1): # leather between long fingers
        th = fl * .95 + .15; d = V((-.1, s * cos(th), sin(th))); r = V((-.4, s * 3, y + 2.4)); w = r + d * 7.2 + V((0, 0, 1.4)); th2 = th - .25 + fl * .25; tips = []
        for k, (out, back) in enumerate(((16.5, 0), (15, 7), (9.5, 9))): tips.append(r + V((-1 - k, s * cos(th2) * out, sin(th2) * out - back * (.65 + .35 * cos(th2)))))
        base = V((-1, s * 2.6, y - 3.4)); K = plain('#5a2f8a', .5); cyl(r, w, .95, .75, K, 10); [cyl(w, t, .6, .22, K, 8) for t in tips]; bm = bmesh.new(); pts = [w] + tips + [base, r]; vs = []
        for j, q in enumerate(pts): vs.append(bm.verts.new(q))
        def web(p, q, o, n=5): # each web hangs in a bow between its two bones
            L = [bm.verts.new(p.lerp(q, t / n) + (o - p.lerp(q, t / n)) * sin(t / n * math.pi) * .2) for t in range(n + 1)]; c = bm.verts.new(o); [bm.faces.new((c, L[t], L[t + 1])) for t in range(n)]
        web(tips[0], tips[1], w); web(tips[1], tips[2], w); web(tips[2], base, w); web(base, r, w, 2); bm.verts.ensure_lookup_table(); [bm.verts.remove(v) for v in vs]; o = kit.obj('web', bm, plain('#ff6ab8', .55)); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .3
    K = plain('#1c2438', .3); C = glow('#5af0ff', 1.8 if a < 0 else 3.2)
    ring(H + V((-.6, 0, .6)), 4.9, .7, plain('#f4f0ff', .25), 'X', 40)
    for s in (-1, 1): p = H + V((-.4, s * 4.1, -.2)); cyl(p, p + V((0, s * 1.7, 0)), 2.6, 2.3, K, 24, .2); cyl(p + V((0, s * 1.6, 0)), p + V((0, s * 1.95, 0)), 1.6, 1.6, C, 20)
    ball(H + V((3.2, -3.4, -.7)), (.9, .7, .6), plain('#ff7ab0', .4), 2); op = a in (1, 2)
    ball(H + V((2.6, -3.7, -2.3)), (1.7 if op else .9, .6, 1.5 if op else .4), glow('#5af0ff', 2.2) if op else plain('#2a1030', .6), 2)
    for x, yy in ((.2, -4), (3.9, -3)): eye(H + V((x, yy, .9)), '#3a1a5a', True, shut=a in (1, 2))
    turned(-1.1)


def _q(k): q = SETS[k]; return (q['w'] + 10, q['h'] + 12, round(q['w'] * .46) + 6, q['h'] + 6, range(10), lambda i, k=k: quad(k, i))


FIGS = {k: _q(k) for k in SETS}
FIGS.update(pip=(64, 60, 31, 52, range(10), pip), thimble=(48, 42, 22, 35, range(10), thimble), shelly=(48, 46, 22, 38, range(10), shelly), echo=(60, 52, 30, 45, range(10), echo))
