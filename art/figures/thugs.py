"""The street gang on two legs. The joints of every frame come from the game (joints.cjs), the bodies are modelled."""
import json, math, os
import bpy
import fig, kit
from fig import V
from mathutils import Matrix
TAU = math.tau; HERE = os.path.dirname(os.path.abspath(__file__)); DATA = json.load(open(os.path.join(HERE, 'thugs.json')))
ball, cyl, box, plain, glow, metal = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow, fig.metal
# They are seen in three-quarter view: forward (FD) is right and towards the viewer, SD is their far side.
FA = .55; FD = V((math.cos(FA), -math.sin(FA), 0)); SD = V((math.sin(FA), math.cos(FA), 0)); UP = V((0, 0, 1)); NEAR = V((0, -1, 0))
DEPTH = dict(SA=-3.4, EA=-5.4, HA=-6.4, SB=3.2, EB=3.4, HB=.5, LA=-2.2, KA=-2.9, FA=-3, LB=2.2, KB=2.2, FB=2.2)

RAT, COON = dict(ear='round', snout=6.2, mz=(.5, .2)), dict(ear='point', snout=4.6, mz=(.5, .28))
WHO = dict(
    slinger=dict(RAT, fur='#8d84a8', light='#c9c0da', inner='#f29ab0', nose='#f08aa0', hand='#f29ab0', top='#5f9a48', leg='#50506a', shoe='#8a6444', eye='#ff5a5a', tail='rat'),
    skater=dict(ear='point', snout=5, mz=(.52, .34), fur='#e0a868', light='#fff0d0', inner='#f5a5ae', nose='#1a1020', hand='#e0a868', top='#34304a', arm='fur', leg='#4a72c8', shoe='#f6f2ea', eye='#6a4420', tail='dog'),
    tagger=dict(RAT, fur='#9c90b4', light='#c9c0da', inner='#f29ab0', nose=None, hand='#f29ab0', top='#ffb03e', leg='#3c4674', shoe='#f0404e', eye='#ffd23a', tail='rat'),
    hypeman=dict(COON, fur='#948da2', light='#fbf6fb', inner='#4a4452', nose='#14101c', hand='#3a3444', top='#ff4a9a', leg='#3a3a54', shoe='#fbf8f0', eye='#ffd23a', tail='ring', mask=1),
    bruiser=dict(COON, fur='#8a8398', light='#fbf6fb', inner='#4a4452', nose='#14101c', hand='#3a3444', top='#f2eee4', arm='fur', leg='#4c4c70', shoe='#3a3038', eye='#ff5a3a', tail='ring', mask=1),
    catcher=dict(ear=None, human=1, fur='#f0c09a', light='#f0c09a', hand='#4a4a5c', top='#93a0b8', leg='#8490a8', shoe='#3a3038', eye='#3a2810'),
    shaman=dict(RAT, fur='#9088a8', light='#c9c0da', inner='#f29ab0', nose='#f08aa0', hand='#f29ab0', top='#6a4c8a', leg='#54407a', shoe='#5a4640', eye='#8cf05a', tail='rat'),
    sniper=dict(ear=None, beak=1, fur='#343050', light='#343050', hand='#343050', top='#5c7a58', leg='#48603f', shoe='#2c2830', eye='#ff3a3a', tail='crow'),
    officer=dict(ear=None, human=1, fur='#e8b892', light='#e8b892', hand='#2a2e44', top='#32447a', leg='#2c3458', shoe='#1e1e2a', eye='#3a2810'),
)


def shade(h, k): return tuple(x * k for x in kit.rgb(h))


class C:
    """One frame: the joints in space, and points given relative to the head or the torso."""
    def __init__(c, kind, i):
        d = DATA[kind]; c.k = kind; c.w = WHO[kind]; c.B = d['build']; c.j = d['frames'][i]; c.p = c.j['p']; c.atk = c.j['atk']; c.H = c.at('H', 0)
        c.R = Matrix.Rotation(c.p['tilt'], 3, 'Y'); c.r = c.B['hrx']; c.rz = c.B['hry']; c.A = V((c.j['u'][0], 0, -c.j['u'][1])); c.P0 = c.at('P', 0)

    def at(c, n, d=None): x, y = c.j[n]; return V((x, DEPTH.get(n, 0) if d is None else d, -y))
    def h(c, f, s, u): return c.H + c.R @ (FD * f + SD * s + UP * u)       # on the head: forward, to the far side, up
    def t(c, f, s, u): return c.P0 + c.A * u + FD * f + SD * s              # on the torso: the same, up from the hips
    def on(c, v): q = v - c.P0; return q.dot(FD), q.dot(SD), q.dot(c.A)


def build(kind, i):
    c = C(kind, i); w, B, p = c.w, c.B, c.p; cl = fig.cloth(None, wrinkle=.35, scale=.35)
    L = fig.Skin(); lr = B['legR']; L.blob(c.P0 + V((0, 0, -.4)), (B['hip'] * .98, B['hip'] * .82, 3.2), w['leg'])
    for s in 'AB':
        a, k, f = c.at('L' + s), c.at('K' + s), c.at('F' + s); L.limb(a, k, lr + .75, lr + .35, w['leg']).limb(k, f + V((0, 0, .9)), lr + .35, lr + .25, w['leg'])
        pt = p['fa' if s == 'A' else 'ga']; d = V((math.cos(pt), -.3, -math.sin(pt)))
        S = fig.Skin().limb(f + V((-.8, 0, -.1)), f + d * B.get('foot', 4.6) * .9, 2.1, 1.85, w['shoe']).limb(f + V((-.5, 0, .4)), f + V((-.3, 0, 1.6)), 1.9, 1.8, w['shoe'])
        S.paint(lambda v, f=f, d=d: 1 if (v - f).dot(V((-d.z, 0, d.x))) < -1.05 else 0, 0, '#fff6e6' if kind in ('skater', 'tagger', 'hypeman') else '#15131c')
        S.build(.28, mat=fig.cloth(None, rough=.45, wrinkle=.08), relax=3)
    L.build(.32, mat=cl, relax=4); torso(c, cl)
    bare = w.get('arm') == 'fur'; ar = B['armR']; col = w['fur'] if bare else w['top']
    for s in 'AB':
        a, e, q = c.at('S' + s), c.at('E' + s), c.at('H' + s, -5 if s == 'B' and kind in ('bruiser', 'officer') else None)
        K = fig.Skin().limb(a, e, ar + .55, ar + .3, col, 1).limb(e, q, ar + .3, ar, col, 1)
        if bare: K.blob(a, ar + 1, col, 1); K.build(.28, 900, .34, var=.35, seed=4)
        else: K.build(.3, mat=cl, relax=4)
        if s == 'A': c.ha = q
        else: c.hb = q
        u = (q - e).normalized(); n = u.cross(NEAR); G = fig.Skin().blob(q + u * .4, (2.05, 1.9, 1.9), w['hand'], .2)
        for k in (-1, 0, 1): G.limb(q + u * 1.3 + V((0, -.3, 0)) + n * k * .95, q + u * 2.4 + V((.2, -.5, -.2)) + n * k * .9, .78, .55, w['hand'], .1)
        G.build(.22, relax=3)
    tail(c); head(c); DRESS[kind](c)


def torso(c, cl):
    w, B, kind = c.w, c.B, c.k; T = fig.Skin(); ch, hp, to = B['chest'], B['hip'], B['torso']; top = w['top']
    T.blob(c.t(0, 0, to * .68), (ch * 1.02, ch * .86, to * .42), top, rot=Matrix.Rotation(c.p['lean'] + B.get('stoop', 0), 3, 'Y'))
    T.limb(c.t(0, 0, 1.4), c.t(0, 0, to * .6), hp * .92, ch * .88, top); T.limb(c.at('SA'), c.at('SB'), B['armR'] + 1, B['armR'] + 1, top)
    def strip(hw):
        def f(v): a, s, u = c.on(v); return 1 if a > ch * .3 and abs(s) < hw else 0
        return f
    if kind == 'bruiser': T.paint(lambda v: 1 if c.on(v)[2] > to * .84 and abs(c.on(v)[1]) > 1.8 else 0, 0, w['fur'])
    if kind == 'skater': T.paint(strip(2.1), 0, '#f6f2ea')
    if kind == 'hypeman': T.paint(strip(1.9), 0, '#2a2838')
    if kind in ('slinger', 'tagger'): T.paint(lambda v: 1 if c.on(v)[2] < 1.6 else 0, 0, shade(top, .6)); T.paint(strip(.42), 0, shade(top, .45))
    if kind == 'tagger':
        for a, s, u, q, col in ((1, -3, 3, 1.5, '#ff5ab0'), (1, 2.4, 6.4, 1.3, '#4ae0ff'), (.6, -4.5, 7, 1.3, '#8cf05a')): T.paint(c.t(ch * .7 * a, s, u), q, col, .2)
    if kind == 'catcher': T.paint(lambda v: 1 if c.on(v)[2] > to * .55 and not abs(abs(c.on(v)[1]) - 2.4) < .7 else 0, 0, '#e8ecf4')
    if kind == 'officer': T.paint(lambda v: 1 if to * .2 < c.on(v)[2] < to * .92 else 0, 0, '#1e2644')
    T.build(.3, mat=cl, relax=5)


def tail(c):
    t = c.w.get('tail'); q = c.t(-c.B['hip'] * .75, 0, .6); sw = math.sin(c.j['FA'][0] * .35) * .05 + c.p['tail'] * .05
    if not t: return
    if t == 'crow':
        from flyers import feather
        for k in range(5): feather(q + V((0, (k - 2) * .6, 1)), q + V((-6.5 + abs(k - 2) * .5, (k - 2) * 1.7, -5.5)), 1.15, V((-.6, -.6, .5)), plain('#2c2848', .3))
        return
    n, seg, a, da, rf = dict(rat=(9, 1.75, 2.9, .17, lambda u: 1.15 - .8 * u), ring=(9, 1.5, 2.6, -.12, lambda u: 1.6 + math.sin(u * 2.8) * 1.5), dog=(6, 1.3, -2.3, .12, lambda u: 1.4 - .7 * u))[t]; S = fig.Skin(); pts = [q]; rs = [rf(0)]
    for k in range(n): pts.append(pts[-1] + V((math.cos(a) * seg, .35, -math.sin(a) * seg))); a += da + sw; rs.append(rf((k + 1) / n))
    for k in range(n): S.limb(pts[k], pts[k + 1], rs[k], rs[k + 1], ('#1c1826' if k // 2 % 2 else c.w['light']) if t == 'ring' else '#f29ab0' if t == 'rat' else c.w['fur'], 0 if t == 'rat' else .55)
    S.build(.24, 0 if t == 'rat' else 1500, .36, var=.4)


def head(c):
    w, r, rz = c.w, c.r, c.rz; S = fig.Skin(); F, Lt = w['fur'], w['light']; hair = 0 if w.get('human') else .75; fl = tuple(c.R @ (-FD * .8 - UP * .4)); mo = c.p['mo']
    S.blob(c.H, (r * .97, r * .95, rz), F, hair, fl); S.limb(c.h(-.5, 0, -rz * .5), c.at('N', 0), r * .5, r * .42, F, hair)
    if w.get('human'):
        S.blob(c.h(r * .12, 0, -rz * .42), (r * .8, r * .78, rz * .62), F, 0); S.blob(c.h(r, 0, -rz * .16), (1.25, 1.1, 1.3), '#f0a888', 0)
        for s in (-1, 1): S.blob(c.h(-.2, s * r * .95, -.6), (1.2, .7, 1.6), '#f0a888', 0)
        S.build(.26, mat=fig.fur_mat(.5, .1), relax=4); m = -rz * .55 - mo * .5; cyl(c.h(r * .92, -1.6, m), c.h(r * .92, 1.6, m), .34 + mo * .5, .34 + mo * .5, plain('#6a1c2a', .5), 10)
    elif w.get('beak'):
        S.build(.26, 1600, .36, var=.4); m = kit.painted('#8a7c84', 0, .3, .25, coat=.5); cyl(c.h(r * .78, 0, -.1), c.h(r * .78 + 8, 0, -1.8), 2.5, .25, m, 20); cyl(c.h(r * .72, 0, -1.6), c.h(r * .72 + 6, 0, -2.8 - mo * 2), 1.8, .2, m, 16); return
    else: muzzle(c, S, hair, fl, mo)
    fierce = c.p['eye'] == 1; hu = w.get('human'); col = ('#ff4a3a' if fierce and not hu else w['eye'])[1:]; u = rz * (.02 if hu else .22); lid = 'bbb' if hu else 'ooo'; pal = dict(I=col, k='14111f', b='6a4028')
    fig.mark(c.h(r * .74, -r * .52, u), dict(rows=[lid + 'o', 'oWIk', '.WIk'] if fierce else [lid, 'WIk', 'WIk'], pal=pal)); fig.mark(c.h(r * .8, r * .42, u), dict(rows=[lid[:2], 'Ik', 'Ik'], pal=pal))


def muzzle(c, S, hair, fl, mo):
    w, r, rz = c.w, c.r, c.rz; F, Lt = w['fur'], w['light']; sn, (m0, m1) = w['snout'], w['mz']; S.limb(c.h(r * .55, 0, -rz * .22), c.h(r * .72 + sn, 0, -rz * .36), r * m0, r * m1, F, hair * .4); S.blob(c.h(r * .45, 0, -rz * .5), (r * .62, r * .74, rz * .45), Lt, hair)
    S.paint(c.h(r * .9 + sn * .5, 0, -rz * .55), (sn * 1.25, r, rz * .34), Lt, .35); rnd = w['ear'] == 'round'
    for s in (-1, 1): S.blob(c.h(r * .1, s * r * .62, -rz * .35), (r * .42, r * .4, rz * .42), F if rnd else Lt, hair * 1.8, fl)
    if w.get('mask'): S.paint(c.h(r * .62, 0, rz * .16), (r * .9, r * 1.15, rz * .36), '#221c2c', .18); S.paint(c.h(r * .5, 0, rz * .66), (r * .75, r * .95, rz * .22), Lt, .3)
    for s in (-1, 1):
        if rnd: e = c.h(-r * .12, s * r * .72, rz * .98); S.blob(e, (r * .16, r * .46, r * .46), F, .15, rot=c.R @ Matrix.Rotation(-FA, 3, 'Z')); S.paint(e + FD * .9, (r * .22, r * .34, r * .34), w['inner'], .2)
        else: b0 = c.h(-r * .1, s * r * .58, rz * .62); t = c.h(-r * .28 - c.p['ear'] * .2, s * r * .82, rz * 1.72); S.chain([b0, b0.lerp(t, .55), t], (r * .36, r * .22, .25), F, hair); S.paint(b0.lerp(t, .45) + FD * 1.5, (1.5, r * .2, rz * .42), w['inner'], .3)
    J = fig.Skin().limb(c.h(r * .5, 0, -rz * .6), c.h(r * .6 + sn * .72, 0, -rz * .68 - mo * 2.2), r * m0 * .62, r * m1 * .66, Lt, .2); S.build(.27, 3000, .34, var=.35, seed=6); J.build(.22, 150, .25, var=.3)
    if w['nose']: ball(c.h(r * .72 + sn + r * m1 * .85, 0, -rz * .3), (1.05, 1.05, .95), plain(w['nose'], .4), 2)
    iv = plain('#fffbe8', .3)
    for s in (-1, 1):
        if rnd and w['nose']: q = c.h(r * .62 + sn * .9, s * .5, -rz * .5); cyl(q, q - UP * 1.9, .5, .4, iv, 6)
        elif mo > .4:
            for t in (.35, .85): q = c.h(r * .6 + sn * t, s * r * m1, -rz * .5); cyl(q, q - UP * 1.8, .5, .05, iv, 6)


# --- what each of them wears and carries ---------------------------------------------------------------------------
def wdir(c): a = c.p['wa']; return V((math.cos(a), 0, -math.sin(a)))


def hood(c, col, k=1.1):
    S = fig.Skin(); r, rz = c.r, c.rz; S.blob(c.h(-r * .26, 0, rz * .16), (r * k, r * k, rz * 1.08), col); S.limb(c.h(-r * .3, 0, -rz * .5), c.at('N', 0) + V((-.6, 0, -1)), r * .85, r * .7, col); o = S.build(.3, mat=fig.cloth(None, wrinkle=.4, scale=.4), relax=5)
    kit.cut(o, ball(c.h(r * .95, 0, -rz * .12), (r * .98, r * .98, rz * .98), plain('#000000')))


def bottle(p, u):
    g = kit.painted('#3fc06c', 0, 0, .12, coat=1, wear=0); cyl(p - u * 1.6, p + u * 2.4, 1.65, 1.65, g, 20, .4); cyl(p + u * 2.2, p + u * 3.4, 1.6, .75, g, 20); cyl(p + u * 3.2, p + u * 5.4, .72, .7, g, 14)
    cyl(p - u * .6, p + u * 1.4, 1.75, 1.75, plain('#fff2d0', .6), 20); cyl(p + u * 5.2, p + u * 6.2, .85, .85, metal('#ffd04a'), 12)


def slinger(c):
    hood(c, c.w['top']); e = c.p['e']
    for s in (-1, 1): a = c.t(c.B['chest'] * .92, s * 1.3, c.B['torso'] * .86); cyl(a, a + V((.3, 0, -3.4)), .26, .24, plain('#fff6e0'), 6)
    if 0 < e < 1: bottle(c.ha + V((e * 16, -1, 6 + math.sin(e * math.pi) * 10)), V((math.cos(e * 9), 0, math.sin(e * 9))))
    else: bottle(c.ha + V((.4, -1.2, 1)), V((.16, -.1, 1)).normalized())


def skater(c):
    r, rz = c.r, c.rz; g = plain('#7af03a', .6); st = metal('#e8eef8'); pk = kit.painted('#ff4a9a', 0, .2, .25, coat=.5)
    for k in range(9):      # the mohawk runs over the skull from the brow to the neck
        a = .5 + k * .26; b0 = c.h(r * .8 * math.cos(a), 0, rz * .84 * math.sin(a)); t = b0 + c.R @ (FD * math.cos(a) + UP * math.sin(a)) * (5.6 - abs(k - 3.5) * .4) - FD * (1 + c.p['cloth'])
        for s in (-1, 1): cyl(b0 + SD * s * .5, t + SD * s * .2, 1.3, .12, g, 8)
    for s in (-1, 1):
        for k in range(4): ball(c.t(c.B['chest'] * .8, s * 2.9, 2 + k * 2.1), .55, st, 2)
        ball(c.at('S' + 'AB'[s > 0]) + V((0, s * 1.5, 1.6)), .6, st, 2)
    o = box(-9.6, 9.6, -3.2, 2, 1.4, 2.8, pk, .6)
    for s in (-1, 1): q = box(-.2, 4, -3.2, 2, -.7, .7, pk, .6); q.matrix_world = Matrix.Translation((s * 9, 0, 2.1)) @ Matrix.Rotation(0 if s > 0 else math.pi, 4, 'Z') @ Matrix.Translation((0, 0 if s > 0 else 1.2, 0)) @ Matrix.Rotation(-.42, 4, 'Y')
    for x in (-6.8, 6.8):
        for y in (-3, 2): cyl((x, y - .7, .9), (x, y + .7, .9), 1.35, 1.35, plain('#fff6d8', .4), 16, .3)


def tagger(c):
    r, rz, sn = c.r, c.rz, c.w['snout']; m = '#b84ae0'; S = fig.Skin().limb(c.h(r * .5, 0, -rz * .36), c.h(r * .72 + sn * .85, 0, -rz * .46), r * .66, r * .36, m).blob(c.h(r * .1, 0, -rz * .5), (r * 1.02, r * 1.02, rz * .42), m)
    S.limb(c.h(r * .6, 0, -rz * .7), c.h(r * .8, 0, -rz * 1.2), 2.6, .9, m).limb(c.h(-r * .9, -1, -rz * .4), c.h(-r * 1.7, -1.4, -rz * .8 - c.p['cloth']), 1.2, .5, m)
    S.paint(lambda v: 1 if (v.x * 1.3 + v.z) % 3.6 < 1 and (v.x - v.z * 1.3) % 3.6 < 1.3 else 0, 0, '#ffe0ff'); S.build(.26, mat=fig.cloth(None, wrinkle=.3, scale=.5), relax=3)
    p = c.ha + V((.4, -1.2, .6)); s = metal('#dfe6f4'); cyl(p - UP, p + UP * 4.4, 1.75, 1.75, s, 20, .3); cyl(p + UP * .2, p + UP * 3.2, 1.85, 1.85, plain('#ff4aa8', .4), 20); cyl(p + UP * 4.3, p + UP * 5.2, 1.5, .8, s, 20); cyl(p + UP * 5, p + UP * 6.2, .75, .75, plain('#ffffff', .4), 12)
    S = fig.Skin().blob(c.h(-r * .2, 0, rz * .62), (r * .86, r * .86, rz * .52), '#3c4674').limb(c.h(-r * .9, 0, rz * .56), c.h(-r * 1.55, 0, rz * .34), 1.6, 1, '#3c4674'); S.build(.28, mat=fig.cloth(None, wrinkle=.1), relax=3)


def hypeman(c):
    r, rz = c.r, c.rz; g = metal('#ffcc3a', .15); s = metal('#dfe6f4'); ch, to = c.B['chest'], c.B['torso']
    for k in range(13): a = math.pi * k / 12; ball(c.t(ch * .86 + math.sin(a) * .5, math.cos(a) * 3.2, to * .88 - math.sin(a) * 4.6), .72, g, 2)
    q = c.t(ch * .95 + .6, 0, to * .88 - 5.6); cyl(q, q + FD * .8, 1.7, 1.7, g, 20, .2)
    S = fig.Skin().blob(c.h(-r * .14, 0, rz * .6), (r * .9, r * .9, rz * .56), '#ffd23a').limb(c.h(r * .4, 0, rz * .62), c.h(r * 1.35, 0, rz * .58), 2, 1.5, '#ff4a9a'); S.build(.28, mat=fig.cloth(None, wrinkle=.1, rough=.5), relax=3)
    h = c.ha + V((-.6, -.8, 5.2)); on = c.p['e'] > 0; box(h.x - 7.4, h.x + 6.6, h.y - 2.4, h.y + 2.4, h.z - 3.8, h.z + 4, kit.painted('#5a5e7c', 0, .3, .3, coat=.4), .7)
    for x in (-5.4, 4.6): cyl(h + V((x, 0, 4)), h + V((x, 0, 6)), .5, .5, s, 8)
    cyl(h + V((-5.6, 0, 6)), h + V((4.8, 0, 6)), .65, .65, s, 10)
    for x in (-4.2, 3.4):
        q = h + V((x, -2.4, -.7)); k = 1.18 if on and c.atk % 2 else 1; cyl(q, q + V((0, -.6, 0)), 2.7 * k, 2.6 * k, s, 24); cyl(q + V((0, -.5, 0)), q + V((0, -.8, 0)), 2.1 * k, 2 * k, plain('#16141e', .6), 24); ball(q + V((0, -.9, 0)), .95, glow('#ffd23a', 3) if on else s, 2)
    box(h.x - 2, h.x + 1.2, h.y - 2.9, h.y - 2.2, h.z + 1.4, h.z + 3, glow('#ff4ad0', 2 if on else 1), .1)


def bruiser(c):
    q = c.hb + V((1.8, -2.4, 0)); ax = V((.86, -.5, .1)).normalized(); g = kit.painted('#b4bccb', .12, .5, .3, metal=.4, wear=.8); s = metal('#e8eef8'); cyl(q, q + ax, 8.4, 8, g, 40, .4); cyl(q + ax * .8, q + ax * 1.8, 6.4, 5, g, 40, .4); cyl(q + ax * 1.6, q + ax * 2.2, 2.2, 2, s, 20, .2)
    a = ax.cross(UP).normalized(); b = ax.cross(a)
    for k in range(10): t = k / 10 * TAU; v = a * math.cos(t) + b * math.sin(t); cyl(q + ax + v * 5.6, q + ax * .9 + v * 7.4, .4, .35, g, 6)
    hp, ar = c.B['hip'], c.B['armR']; cyl(c.t(0, 0, 1.2), c.t(0, 0, 2.6), hp * 1.02, hp * 1.02, plain('#5a3420', .5), 28, .2); ball(c.t(hp * .95, 0, 1.9), (1.2, 1.2, .9), metal('#ffcc3a'), 2)
    u = (c.ha - c.at('EA')).normalized(); cyl(c.ha - u * 2.8, c.ha - u * 1.2, ar + .7, ar + .7, plain('#1e1a26', .5), 20, .2); n = u.cross(NEAR)
    for t in (-.8, 0, .8): v = NEAR * math.cos(t) + n * math.sin(t); cyl(c.ha - u * 2 + v * (ar + .5), c.ha - u * 2 + v * (ar + 1.9), .5, .06, s, 8)


def catcher(c):
    r, rz = c.r, c.rz; col = '#4a78d8'; S = fig.Skin().blob(c.h(-r * .06, 0, rz * .56), (r * 1.06, r * 1.04, rz * .62), col); S.limb(c.h(r * .62, -r * .42, rz * .4), c.h(r * .62, r * .42, rz * .4), 1.5, 1.5, col).limb(c.h(r * 1.35, -r * .25, rz * .28), c.h(r * 1.35, r * .25, rz * .28), 1.25, 1.25, col).limb(c.h(r * .7, 0, rz * .38), c.h(r * 1.4, 0, rz * .28), 2, 1.5, col)
    S.paint(lambda v: 1 if (v - c.H).dot(c.R @ FD) > r * .98 and (v - c.H).dot(c.R @ UP) < rz * .55 else 0, 0, shade(col, .45)); S.build(.27, mat=fig.cloth(None, wrinkle=.08, rough=.5), relax=3); ball(c.h(r * .96, 0, rz * .82), (1, 1, 1.2), metal('#ffd23a'), 2)
    fig.Skin().blob(c.h(-r * .42, 0, -rz * .05), (r * .72, r * .99, rz * .62), '#7a4a2a', .6).build(.28, 800, .34, var=.5); fig.Skin().limb(c.h(r * .98, -2, -rz * .36), c.h(r * 1.05, 2, -rz * .36), 1, 1, '#7a4a2a', .6).build(.22, 200, .3)
    for s in (-1, 1): ball(c.t(c.B['chest'] * .9, s * 2.4, c.B['torso'] * .56), .7, metal('#ffcc3a'), 2)
    e = c.p['e']; d = wdir(c)
    if e <= 0: d = (d + V((-.18, .55, 0))).normalized()      # at rest the net is behind the head
    h = c.ha + V((0, -1.2, 0)); cyl(h - d * 5, h + d * 15, .75, .75, metal('#dfe6f4'), 12); cyl(h - d * 3, h + d, 1.05, 1.05, plain('#e8a03a', .6), 12)
    if e <= 0 or e >= 1.2: net(h + d * 18.6, d, 4.2, 6)


def net(q, d, R, deep):
    n = 18; s = d.cross(NEAR).normalized(); rim = [q + d * math.cos(k / n * TAU) * R * .96 + s * math.sin(k / n * TAU) * R for k in range(n)]; m = plain('#fff6e6', .8); tip = q + V((-1, 1.5, -deep)); sag = V((0, .5, -.6))
    for k in range(n): cyl(rim[k], rim[(k + 1) % n], .55, .55, metal('#dfe6f4'), 8)
    for k in range(0, n, 2):
        mid = rim[k].lerp(tip, .55) + sag; cyl(rim[k], mid, .28, .26, m, 5); cyl(mid, tip, .26, .22, m, 5)
        for t in (.3, .6): cyl(rim[k].lerp(tip, t) + sag * .7, rim[(k + 2) % n].lerp(tip, t) + sag * .7, .24, .24, m, 5)


def shaman(c):
    col = c.w['top']; hood(c, col, 1.14); S = fig.Skin(); sw = c.p['cloth']; a = c.at('N', 0) + V((-1.5, 0, -1.6))
    for k in range(9): y = (k - 4) * 1.15; x = -4.6 - sw * 1.6 - (4 - abs(k - 4)) * .6; S.chain([a + V((-1, y * .55, 0)), a + V((-3.4 - sw * .4, y, -6)), V((x, y * 1.15, 3.4 + (k % 2) * 1.8))], (1.7, 1.5, .7), col)
    S.build(.3, mat=fig.cloth(None, wrinkle=.6, scale=.45), relax=4); b = plain('#fff4d4', .5)
    for k in range(9): t = math.pi * k / 8; ball(c.t(c.B['chest'] * .9 + math.sin(t) * .4, math.cos(t) * 3, c.B['torso'] * .9 - math.sin(t) * 3), (.65, .65, .85), b, 2)
    d = wdir(c); h = c.ha + V((0, -1.4, 0)); k = V((.4, 0, 0)); fig.Skin().chain([h - d * 9, h - d * 2 + k, h + d * 4 - k, h + d * 9], (.8, .9, .85, 1), '#a87a4a').build(.2, mat=plain('#a87a4a', .7))
    q = h + d * 12.4; fig.Skin().blob(q + V((0, 0, .5)), (3, 2.7, 2.6), '#fff4d4').limb(q + V((.5, -.4, -1)), q + V((2.2, -1, -2)), 1.6, 1.1, '#fff4d4').build(.24, mat=b)
    for s in (-.75, 1.15): ball(q + V((1.1 + s, -2.2, .5)), (.85, .7, .95), glow('#8cf05a', 1.6 + c.p['e'] * 3), 2)
    for s in (-1, 1): cyl(q + V((s * 1.6 - .3, 0, 2)), q + V((s * 3.6 - .3, .3, 5.2)), .8, .1, plain('#d8c8a0', .6), 8)
    cyl(h + d * 8, h + d * 9.6, 1.3, 1.3, plain('#c83a3a', .7), 10)
    for x, e in ((-1, '#c83a3a'), (1, '#ffd23a')): cyl(h + d * 8.6 + V((x, -1, 0)), h + d * 8.6 + V((x * 1.6 - sw, -1.2, -4.4)), .5, .2, plain(e, .7), 6)


def sniper(c):
    r, rz = c.r, c.rz; col = c.w['top']; hood(c, col, 1.12); g = metal('#e8b04a'); a = c.at('N', 0); S = fig.Skin()
    for s in (-1, 1): e = c.h(r * .72, s * r * .46, rz * .24); cyl(e, e + FD * 1.5 + SD * s * .2, 2.4, 2.3, g, 20, .2); cyl(e + FD * 1.3, e + FD * 1.75, 1.7, 1.7, glow('#ff4a3a', 2.2 if c.p['eye'] == 1 else 1.1), 20)
    S.limb(a + V((-1, -2.5, -2)), c.t(-1, -3.6, 3), 3.4, 3.2, col).limb(a + V((1, 2.5, -2)), c.t(1, 3, 3.4), 3.2, 3, col)
    for f, s, u, q, k in ((3, -4, 8, 2.4, '#3c5440'), (0, -6, 5, 2.2, '#8a9a5c'), (4, -2, 4, 1.8, '#8a9a5c'), (-3, -4, 8, 2, '#3c5440')): S.paint(c.t(f, s, u), q, k, .2)
    S.build(.3, mat=fig.cloth(None, wrinkle=.5, scale=.4), relax=5)
    d = wdir(c); n = V((-d.z, 0, d.x)); h = c.ha + V((0, -1.6, 0)); m = kit.painted('#5a5e7c', 0, .2, .25, coat=.4); wd = kit.wood('#c87a38', 'x')
    cyl(h + d * 3, h + d * 17, .75, .62, m, 14); cyl(h + d * 16, h + d * 18.4, 1.05, 1.05, m, 14, .2); cyl(h - d * 2.5 + n * .1, h + d * 6, 1.35, 1.2, m, 14, .3); cyl(h + d * 2, h + d * 9, 1.25, .95, wd, 12); cyl(h - d * 2, h - d * 8 - n * 1.6, 1.1, 1.9, wd, 12, .3)
    cyl(h - d * .5 + n * 2.5, h + d * 5.5 + n * 2.5, .9, 1.1, m, 16, .2); cyl(h + d * 5.4 + n * 2.5, h + d * 5.8 + n * 2.5, .85, .85, glow('#5af0ff', 1.6), 16)


def clear(name, col, alpha):
    g = kit.N(name); g.set('Base Color', col); g.set('Alpha', alpha); g.set('Roughness', .06); g.set('Coat Weight', 1.); return g.m


def officer(c):
    r, rz = c.r, c.rz; col = '#4460b0'; S = fig.Skin().blob(c.h(-r * .08, 0, rz * .22), (r * 1.2, r * 1.2, rz * 1.06), col).limb(c.h(-r * .5, 0, -rz * .4), c.h(-r * .6, 0, -rz * .7), r * .9, r * .8, col); gold = metal('#ffcc3a'); v = plain('#2a3868', .5); ch, to = c.B['chest'], c.B['torso']
    kit.cut(S.build(.28, mat=kit.painted(col, 0, .2, .2, coat=.8, wear=.2), relax=3), ball(c.h(r * 1.05, 0, -rz * .46), (r * 1.02, r * .98, rz * .84), plain('#000000'))); ball(c.h(r * .95, 0, rz * .86), (1.2, 1.2, 1.4), gold, 2)
    ball(c.h(r * .3, 0, rz * .06), (r * 1.06, r * 1.06, rz * .74), clear('visor', (.35, .75, 1), .3))
    for s in (-1, 1): q = c.t(ch * .86, s * 2.5, 3); cyl(q, q + UP * 2.2, 1.35, 1.35, v, 6, .3); ball(c.at('S' + 'AB'[s > 0]) + V((0, s * .6, .9)), (2.9, 2.7, 2.2), kit.painted(col, 0, .2, .3, coat=.5), 3)
    ball(c.t(ch * .98, -1.8, to * .78), (.9, .9, 1.1), gold, 2); n0 = set(bpy.data.objects); fr = kit.painted('#dfe8f8', 0, .2, .3); box(-.45, .45, -5, 5, -11, 10.5, clear('shield', (.55, .85, 1), .42), .4); box(-.7, .7, -5, 5, 1.5, 4.5, plain('#2c4ab0', .4), .1)
    for a in ((-5.4, -4.6, -11.2, 10.7), (4.6, 5.4, -11.2, 10.7), (-5.2, 5.2, 10.2, 11), (-5.2, 5.2, -11.4, -10.6)): box(-.6, .6, *a, fr, .2)
    M = Matrix.Translation(c.hb + V((3, -2.6, -1))) @ Matrix.Rotation(-FA, 4, 'Z')
    for o in bpy.data.objects:
        if o not in n0: o.matrix_world = M @ o.matrix_world
    h = c.ha + V((1, -1.2, 1)); dk = plain('#24283a', .5); box(h.x - 1.6, h.x + 4.4, h.y - .9, h.y + .9, h.z - .3, h.z + 1.9, plain('#ffd23a', .4), .3); box(h.x - 1.4, h.x + .4, h.y - .8, h.y + .8, h.z - 2.6, h.z, dk, .3); cyl(h + V((4.3, 0, .8)), h + V((5.4, 0, .8)), .7, .7, dk, 12); ball(h + V((5.7, 0, .8)), .7, glow('#5af0ff', 3 if c.p['e'] > 0 else 1), 2)


DRESS = dict(slinger=slinger, skater=skater, tagger=tagger, hypeman=hypeman, bruiser=bruiser, catcher=catcher, shaman=shaman, sniper=sniper, officer=officer)
FIGS = {k: (88, 80, 40, 72, range(len(DATA[k]['frames'])), lambda i, k=k: build(k, i)) for k in WHO}
