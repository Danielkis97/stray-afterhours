"""Four-legged enemies. The poses are those of gfx/critters (same joints, same timing), the bodies are modelled."""
import math
import kit, fig
from fig import V, up, bend, lin
from mathutils import Matrix
TAU = math.tau
Q0 = dict(u=0, crouch=0, reach=0, jaw=0, head=0, tail=0, glow=0, arch=0, rear=0, puff=0, fx=0)

BITE = [dict(crouch=.7, glow=1, head=.3, tail=1), dict(crouch=1, glow=1, head=.35, jaw=.3), dict(reach=1, jaw=1, u=.25), dict(reach=.7, jaw=.7, u=.75)]
RAT = dict(w=44, h=30, len=12, leg=4.6, rb=4.4, rc=3.6, rh=3, snout=3.4, legR=.85, width=.85, ear='round', tail='rat', tailLen=13, hair=.9, muz=(.6, .2), arch=1, nose='#f08aa0')
# Build and joints follow gfx/critters; pat: which markings the coat has.
QUADS = dict(
    rat=dict(RAT, eye='#ff4a5a', fur='#8d84a8', light='#c9c0da', paw='#f5a6b6', bare='#ee93a8', earc='#8d84a8', inner='#f29ab0', pat='belly', atk=[dict(rear=.5, glow=1, jaw=.4), dict(rear=.8, glow=1, jaw=1, head=-.4), dict(reach=1, jaw=1, head=.4), dict(reach=.4, jaw=.2)]),
    goldrat=dict(RAT, eye='#40e0ff', fur='#ffc83a', light='#ffe694', paw='#ffd864', bare='#f0b030', earc='#ffc83a', inner='#ffe694', nose='#c87a20', pat='', metal='#ffc02c', atk=[dict(crouch=.6, glow=1), dict(crouch=.9, glow=1, tail=2), dict(reach=.6), dict()]),
    plaguerat=dict(RAT, w=48, h=32, len=13, rb=4.8, rc=3.9, rh=3.2, eye='#c8ff4a', fur='#76885c', dark='#4c5a44', light='#aeb886', paw='#c79a96', bare='#bd8e8c', earc='#a87a80', inner='#d48a94', nose='#6a8a3a', pat='belly saddle', sores=1, hair=1.1, atk=[dict(head=.5, jaw=.5, glow=1), dict(head=.7, jaw=1, glow=1), dict(head=.7, jaw=1, fx=1), dict(head=.2)]),
    hound=dict(w=60, h=40, len=18, leg=9.5, rb=4.6, rc=5.8, rh=4.1, snout=4.6, legR=1.5, width=.78, ear='point', tail='whip', tailLen=10, eye='#ffd23a', fur='#b06e3c', dark='#3e2830', light='#f0c48c', paw='#f4cc94', nose='#14101c', hair=1.5, pat='belly saddle mask', collar='#d8303c', stud='#dfe6f4', atk=BITE),
    chihuahua=dict(w=38, h=30, len=8, leg=5.2, rb=2.8, rc=3, rh=3.5, snout=2, legR=.75, width=.85, ear='point', earSize=1.35, tail='curl', tailLen=6, eye='#ffb03a', fur='#e8b47a', light='#fff0d4', paw='#fff0d4', dark='#c88a54', inner='#f5a5ae', nose='#14101c', hair=.35, pat='belly', sweater='#e03448', atk=[dict(jaw=1, glow=1, head=-.3), dict(glow=1), dict(reach=1, jaw=1), dict(jaw=.6)]),
    bulldog=dict(w=62, h=42, len=14, leg=6.2, rb=6, rc=7.8, rh=5.6, snout=2.4, legR=2, width=.95, ear='tiny', tail='stub', tailLen=4, eye='#ff4a3a', fur='#b58562', dark='#6a4638', light='#fff0dc', paw='#fff0dc', nose='#14101c', hair=.45, pat='belly patch', collar='#2a2836', stud='#ffd04a', jowls=1, muz=(.72, .6), atk=[dict(crouch=.8, glow=1, head=.4), dict(crouch=1, glow=1, head=.5, puff=.6), dict(reach=1, head=.5, jaw=.4), dict(reach=.5)]),
    k9=dict(w=60, h=40, len=17, leg=9.2, rb=4.5, rc=5.3, rh=4, snout=4.6, legR=1.45, width=.78, ear='point', tail='bushy', tailLen=10, eye='#ffd23a', fur='#c08a50', dark='#33272c', light='#e8c08a', paw='#dba868', nose='#14101c', hair=1.6, pat='belly saddle darkmask', vest='#2f4c9c', atk=[dict(crouch=.6, glow=1, head=.2, tail=1), dict(crouch=.9, glow=1, head=.25), dict(reach=1, jaw=1, u=.25), dict(reach=.6, jaw=.6, u=.75)]),
    possum=dict(w=50, h=34, len=13, leg=4.8, rb=4.8, rc=3.9, rh=3.3, snout=4, legR=1, width=.85, ear='round', earc='#2c2632', inner='#f29ab0', tail='rat', tailLen=14, eye='#14101c', fur='#b3afc2', dark='#7c788e', light='#ffffff', paw='#f5bcc6', bare='#f2c2cc', legc='#453e50', nose='#f08aa0', hair=1.8, muz=(.6, .22), arch=1, pat='belly face', atk=[dict(crouch=.4, jaw=1, glow=1, puff=.6), dict(crouch=.5, jaw=1, glow=1, puff=1), dict(reach=.8, jaw=1, puff=.6), dict()]),
    bandit=dict(w=58, h=36, len=12, leg=5.4, rb=4.9, rc=4.3, rh=3.7, snout=2.8, legR=1.1, width=.88, ear='point', earSize=.75, tail='bushy', tailLen=13, rings=1, eye='#ffd23a', fur='#aaa2b6', dark='#262030', light='#f4eef4', paw='#3a3444', legc='#3a3444', nose='#14101c', hair=1.7, pat='belly robber', sack='#d0ac70', atk=[dict(glow=1, crouch=.3), dict(glow=1, reach=.4), dict(reach=1, u=.25), dict(reach=.6, u=.75)]),
    skunk=dict(w=48, h=38, len=11, leg=4.6, rb=4.7, rc=3.9, rh=3.3, snout=2.8, legR=1, width=.85, ear='round', earSize=.75, earc='#34303e', inner='#5a5266', tail='plume', tailLen=15, eye='#ffffff', fur='#3d3848', dark='#2a2632', light='#ffffff', paw='#2c2836', nose='#f08aa0', hair=1.9, pat='stripe', atk=[dict(puff=.6, glow=1, tail=1), dict(puff=1, glow=1, tail=-1), dict(puff=1.2, glow=1, fx=1), dict(puff=.4)]),
    ghostcat=dict(w=48, h=38, len=12, leg=6.4, rb=3.8, rc=3.8, rh=3.5, snout=1.7, legR=1, width=.82, ear='point', tail='curl', tailLen=14, eye='#5af0ff', fur='#a4d4f4', dark='#6c9ee0', light='#f0fbff', paw='#dff4ff', inner='#5af0ff', nose='#5af0ff', hair=1.3, muz=(.62, .45), pat='belly tabby', emit=.35, atk=[dict(crouch=.8, glow=1, tail=1), dict(crouch=1, glow=1, tail=-1), dict(reach=1, jaw=1, rear=.2), dict(reach=.4)]),
)


def quad(kind, pose):
    q = QUADS[kind]; p = {**Q0, **pose}; rh, sn, L, leg, rb, rc = q['rh'] * 1.18, q['snout'] * 1.1, q['len'], q['leg'], q['rb'], q['rc']; W = q['width']
    bob = abs(math.sin(p['u'] * TAU * 2)) * .7; by = -leg - rb * .55 + bob + p['crouch'] * leg * .32 - p['rear'] * leg * .5; reach = p['reach'] * L * .28
    hip = (-L / 2 + reach * .6 - p['crouch'] * 2, by + p['rear'] * leg * .2); sh = (L / 2 + reach, by - p['arch'] * 2 - p['rear'] * leg * .9 + p['crouch'] * 1.5)
    P = lambda x, y, d=0: V((x, d, -y)); S = fig.Skin(); TL = fig.Skin(); F, Lt = q['fur'], q['light']; D = q.get('dark', F); bare = q.get('bare', F); pat = q['pat'].split(); pf = p['puff'] * .9; h = q['hair'] * (1 + p['puff'] * .8); dy = rc * W * .55; fig.EMIT = q.get('emit', 0)
    mz = q.get('muz', (.5, .33)); es = q.get('earSize', 1)
    # Trunk: a deep chest, a tucked waist, strong thighs.
    mid = ((hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2)
    S.blob(P(sh[0] - 1.2, sh[1] + rc * .12), (rc * 1.12, rc * W, rc * 1.02), F, h, (-1, 0, -.5)); S.blob(P(hip[0] + .6, hip[1] - .2), (rb * 1.1 + pf, rb * W * .95 + pf, rb * .95 + pf), F, h, (-1, 0, -.4))
    if q.get('arch'): S.blob(P(mid[0] - 1, mid[1] - rb * .25), (L * .42, rb * W * .95, rb * .95), F, h, (-1, 0, -.3))
    S.limb(P(sh[0] - 2, sh[1] - .4), P(hip[0] + 1, hip[1] - .5), rc * .8, rb * .74, F, h); S.limb(P(sh[0], sh[1] - rc * .45), P(hip[0], hip[1] - rb * .4), rc * .45, rb * .42, F, h * 1.2)
    # Head on a strong neck, stop, muzzle, jaw that drops open.
    hd = (sh[0] + rh * .85 + reach * .3, sh[1] - rc * .75 - rh * .35 + p['head'] * 2 - p['rear'] * 1.5); a = p['head'] * .35; d = (math.cos(a), math.sin(a))
    S.limb(P(sh[0] - 1, sh[1] - rc * .15), P(hd[0] - rh * .35, hd[1] + rh * .2), rc * .74, rh * .74, F, h * 1.5); S.blob(P(*hd), (rh, rh * .86, rh * .9), F, h * .55, (-1, 0, 0)); S.blob(P(hd[0] - rh * .1, hd[1] + rh * .4), (rh * .8, rh * .95, rh * .6), F, h, (-1, 0, -.6))
    st = (hd[0] + rh * .5, hd[1] + rh * .12); sp = (hd[0] + d[0] * (rh * .7 + sn * .75), hd[1] + d[1] * sn * .7 + rh * .24)
    S.limb(P(*st), P(*sp), rh * mz[0], rh * mz[1], F, h * .2)
    ja = .2 + p['jaw'] * .75; jr = (hd[0] + rh * .25, hd[1] + rh * .55); jt = (jr[0] + math.cos(ja + a) * (rh * .4 + sn * .8), jr[1] + math.sin(ja + a) * (rh * .4 + sn * .8) * .75)
    J = fig.Skin().limb(P(*jr), P(*jt), rh * mz[0] * .68, rh * mz[1] * .62, Lt, .3)
    # Ears: thin leaves, folded back when it leaps.
    for s in (-1, 1):
        b = P(hd[0] - rh * .25, hd[1] - rh * .6, s * rh * .5); t = b + V((-rh * .35 - p['reach'] * 1.8, s * rh * .25, rh * 1.15 - p['reach'] * 1.2)); c = q.get('earc', D)
        if q['ear'] == 'round':
            R = Matrix.Rotation(-.75 - s * .35, 3, 'Z'); e = b + V((-rh * .15, s * rh * .2, rh * .35)); r = rh * .5 * es; S.blob(e, (r * .35, r, r), c, .15, rot=R.transposed())
            if s < 0: S.paint(e + V((.5, -.5, 0)), (r * .55, r * .75, r * .75), q['inner'], .3)
            continue
        if q['ear'] == 'tiny': t = b + V((-rh * .25, s * rh * .35, rh * .42))
        else: t = b + (t - b) * es
        S.chain([b, b.lerp(t, .5) + V((.3, 0, 0)), t], (rh * .3 * max(1, es), rh * .24 * max(1, es), .22), c, h * .3)
        if 'inner' in q and s < 0: S.paint(b.lerp(t, .42) + V((.5, -.5, 0)), (rh * .3 * es, rh * .32, rh * .5 * es), q['inner'], .3)
    # Legs: thigh or shoulder, shank, pastern, paw with toes.
    T = leg + 1.4
    for front, far, ph, rx, ry in ((0, 1, .5, hip[0] + .5, hip[1] + rb * .2), (1, 1, 0, sh[0] - .8, sh[1] + rc * .35), (0, 0, 0, hip[0] - .5, hip[1] + rb * .2), (1, 0, .5, sh[0] + .2, sh[1] + rc * .35)):
        sw = math.sin((p['u'] + ph) * TAU); lift = max(0, math.cos((p['u'] + ph) * TAU)) * leg * .34; fx, fy = rx + sw * L * .27 + (1 if front else -1), -lift
        if front and p['rear']: fx, fy = rx + 3 + p['rear'] * 3, -leg * p['rear'] * .9
        if not front: fx -= p['crouch'] * 1.5
        y = (1 if far else -1) * dy; r = q['legR']; ky = bend(rx, ry, fx - (0 if front else 1.6), fy - (1.2 if front else leg * .34), T * .5, T * .5, 1 if front else -1)
        S.limb(P(rx, ry, y * .85), P(ky[0], ky[1], y), r * (1.7 if front else 2.25), r * 1.02, F, h * .7); S.limb(P(ky[0], ky[1], y), P(ky[2], ky[3], y), r * 1.02, r * .72, q.get('legc', F), h * .35)
        ft = (fx, fy - .9)
        if not front: S.limb(P(ky[2], ky[3], y), P(fx - .2, fy - .9, y), r * .75, r * .72, q.get('legc', F), .3)
        S.limb(P(ft[0] - .3, ft[1], y), P(ft[0] + 1.5, ft[1] + .1, y), r * .82, r * .78, q['paw'], .15)
        S.paint(P(fx + .4, fy - .6, y), (3.2, r * 1.6, leg * .36), q['paw'], .4) if not q.get('bare') else S.paint(P(fx + .4, fy - .8, y), (3, r * 1.8, leg * .55), q['paw'], .2, .1)
    # Tail
    tr = (hip[0] - rb * .75, hip[1] - rb * .3); a0 = 2.75 - p['tail'] * .25; pts = [P(*tr)]; rs = [1.25]; n = 6; x, yy = tr
    for i in range(n): x += math.cos(a0) * q['tailLen'] / n; yy -= -math.sin(a0) * q['tailLen'] / n * (-1 if i > 1 else .2) * -1; a0 += .16 + math.sin(p['tail'] * 2 + i * .5 + p['u'] * TAU) * .2; pts.append(P(x, yy, math.sin(p['u'] * TAU + i * .6) * .8)); rs.append(1.2 - i * .13)
    kind_t = q['tail']
    if kind_t == 'whip': S.chain(pts, rs, F, h * .7)
    else:
        n = dict(rat=10, plume=8, bushy=12, curl=8, stub=2)[kind_t]; a = dict(curl=-2.6, plume=-2.2, stub=-2.6).get(kind_t, 3.); da = dict(rat=.12, curl=.36, plume=.3, stub=0).get(kind_t, .16); x, yy = tr; pts = [P(*tr)]; rs = []; cs = []
        for i in range(n):
            t = i / n; x += math.cos(a) * q['tailLen'] / n; yy += math.sin(a) * q['tailLen'] / n; a += da + math.sin(p['tail'] * 2 + t * 3 + p['u'] * TAU) * .16; pts.append(P(x, yy, math.sin(p['u'] * TAU + t * 3) * t * 2))
        R = dict(rat=lambda t: 1.15 - t * .85, plume=lambda t: 1.5 + math.sin(min(1, t * 1.15) * math.pi * .72) * 2.3 + pf, bushy=lambda t: .9 + math.sin(t * math.pi) * 1.5 + pf, curl=lambda t: 1.15 - t * .25, stub=lambda t: 1.6 - t * .5)[kind_t]
        for i in range(n):
            t = i / n; c = bare if kind_t == 'rat' else (D if i // 3 % 2 else Lt) if q.get('rings') else D if kind_t == 'bushy' and t > .45 else Lt if kind_t == 'plume' and t > .3 else F
            (S if kind_t != 'rat' else TL).limb(pts[i], pts[i + 1], R(t), R((i + 1) / n), c, 0 if kind_t == 'rat' else h * (.75 if q.get('rings') else 1.5 if kind_t in ('plume', 'bushy') else .6))
        if kind_t == 'rat': TL.build(.2, mat=fig.metal(q['metal']) if 'metal' in q else None)
    # Coat: a dark saddle, pale belly, mask and brows.
    if 'saddle' in pat: S.paint(lambda v: fig.smooth(.22, .42, (v.z - (-(hip[1] + (sh[1] - hip[1]) * max(0, min(1, (v.x - hip[0]) / L))))) / rc + .12 * math.sin(v.x * .9)) * (1 if v.x < sh[0] + 2 else 0), 0, D)
    if 'belly' in pat: S.paint(P(mid[0], mid[1] + rb * 1.05), (L * .55, rb, rb * .62), Lt, .5); S.paint(P(sh[0] + rc * .75, sh[1] + rc * .45), (rc * .6, rc, rc * .8), Lt, .5)
    if 'darkmask' in pat: S.paint(P(sp[0], sp[1]), (sn * 1.1, rh, rh * .8), D, .4)
    elif 'stripe' not in pat: S.paint(P(sp[0], sp[1] + .6), (sn * .95, rh, rh * .42), Lt, .4)
    if 'face' in pat: S.paint(P(hd[0] + rh * .45, hd[1] + rh * .1), (rh * 1.25, rh * 1.3, rh * 1.1), Lt, .25)
    if 'patch' in pat: S.paint(P(mid[0] - 1, mid[1] - 2, -rb), (L * .36, rb, rb * .75), D, .25); S.paint(P(hd[0] + rh * .3, hd[1] - rh * .2, -rh * .6), (rh * .75, rh * .8, rh * .8), D, .25); S.paint(P(sh[0] + rc * .5, sh[1]), (rc * .7, rc * 1.1, rc), Lt, .3)
    if 'robber' in pat: S.paint(P(hd[0] + rh * .5, hd[1] - rh * .78), (rh * .9, rh * 1.2, rh * .4), Lt, .3); S.paint(P(hd[0] + rh * .35, hd[1] - rh * .05), (rh * 1.3, rh * 1.4, rh * .6), D, .15)
    if 'stripe' in pat: S.paint(lambda v: 1 if v.x < sh[0] + rh * 1.6 and v.y > -rb * .62 and -v.z < mid[1] - rb * .25 else 0, 0, Lt); S.paint(P(hd[0] + rh * .7, hd[1] - rh * .5, 0), (rh * .9, rh * .3, rh * .6), Lt, .2)
    if 'tabby' in pat: S.paint(lambda v: (1 if (v.x * 1.0) % 4.2 < 1.5 and -v.z < mid[1] + 1 and hip[0] - 3 < v.x < sh[0] + 1 else 0), 0, D)
    if 'mask' in pat: S.paint(P(hd[0] + rh * .95, hd[1] - rh * .12), (rh * .75, rh * .3, rh * .5), D, .4); S.paint(P(hd[0] - .3, hd[1] - rh * .95), (rh, rh, rh * .5), D, .5)
    if 'metal' in q: S.build(.28, mat=fig.metal(q['metal'])); J.build(.2, mat=fig.metal(q['metal']))
    else: S.build(.28, 5200 if rb > 4.4 else 3600, .26, seed=3, var=.35); J.build(.2, 300, .2, var=.3)
    # Nose, teeth, tongue, eyes, collar
    kit.ball(P(sp[0] + rh * .27, sp[1] - rh * .12), (rh * .2, rh * .24, rh * .18), kit.plain(q['nose'], .55), 2)
    if p['jaw'] > .15:
        ivory = kit.plain('#fff6e0', .3); m0 = P(*st)
        for s in (-1, 1):
            for t, l in ((.95, 1.7), (.62, 1.0), (.36, .9)): c = P(st[0] + (sp[0] - st[0]) * t, st[1] + (sp[1] - st[1]) * t + rh * .2, s * rh * .26); kit.cyl(c, c + V((.2, 0, -l)), .42, .05, ivory, 8)
            c = P(jr[0] + (jt[0] - jr[0]) * .92, jr[1] + (jt[1] - jr[1]) * .92, s * rh * .14); kit.cyl(c, c + V((.1, 0, 1.4)), .36, .05, ivory, 8)
        kit.ball(P(jr[0] + (jt[0] - jr[0]) * .55, jr[1] + (jt[1] - jr[1]) * .55 - rh * .2), (sn * .45, rh * .22, .35), kit.plain('#e0506a', .3), 2)
    if q.get('collar'):
        a, b = P(sh[0] - .2, sh[1] - rc * .3), P(hd[0] - rh * .3, hd[1] + rh * .2); c = a.lerp(b, .55); ax = (b - a).normalized(); R = rc * .8 + .25; kit.cyl(c - ax * .75, c + ax * .75, R, R * .97, kit.painted(q['collar'], 0, .3, .4, wear=.3), 32, .2); Q = ax.to_track_quat('Z', 'Y').to_matrix()
        for i in range(12): e = Q @ V((math.cos(i * TAU / 12), math.sin(i * TAU / 12), 0)); kit.cyl(c + e * (R - .1), c + e * (R + 1.5), .5, .06, fig.metal(q['stud'], .2), 10)
    if q.get('sores'):
        for x, y in ((hip[0] + 1, hip[1] - 2), (mid[0] + 1, mid[1] - .6), (sh[0] - 2, sh[1] - 1.8)): kit.ball(P(x, y, -rb * W * .78), (1.15, .8, 1.05), kit.glow('#8cf05a', 1.1), 2)
    if q.get('sweater'):
        a, b = P(hip[0] + 1.6, hip[1] - .1), P(sh[0] + .2, sh[1]); Z = fig.Skin().limb(a, b, rb * 1.06, rc * 1.2, q['sweater']); Z.paint(lambda v: 1 if (v.x - a.x) % 2.4 < .7 else 0, 0, '#fff0dc'); Z.build(.25, mat=fig.cloth(None, wrinkle=.15), relax=3)
        c = b + V((rc * .55, 0, rc * .6)); kit.cyl(c, c + V((.9, 0, .9)), rc * .85, rc * .8, kit.plain('#fff0dc', .8), 24, .4)
    if q.get('vest'):
        a, b = P(hip[0] + 4, hip[1] - .6), P(sh[0] - 2, sh[1] - .2); Z = fig.Skin().limb(a, b, rb * .98, rc * 1.06, q['vest']); Z.paint(lambda v: 1 if abs(v.z - b.z - rc * .12) < .62 else 0, 0, '#e8f0ff'); Z.build(.26, mat=fig.cloth(None, wrinkle=.1, rough=.45), relax=3)
        c = a.lerp(b, .55) + V((0, 0, rc * .95)); kit.box(c.x - 2, c.x + 2, -1.6, 1.6, c.z - .6, c.z + .7, kit.plain('#12182c', .4)); on = p['glow'] > .5; kit.ball(c + V((0, 0, 1.2)), (1.6, 1.3, 1.1), kit.glow(('#3a8aff' if p['crouch'] > .8 else '#ff3a4a') if on else '#dfe8f8', 2.2 if on else .5), 2)
    if q.get('sack'):
        c = P(hip[0] + 2.2, hip[1] - rb - 1.6, -1); Z = fig.Skin().blob(c, (4.3, 3.8, 3.7), q['sack']).limb(c + V((2.4, 0, 2.2)), c + V((4.6, 0, 3.7)), 1.5, .9, q['sack']).limb(c + V((4.6, 0, 3.7)), c + V((6, 0, 4.4)), .9, 1.5, q['sack']); Z.build(.26, mat=fig.cloth(None, rough=.9, wrinkle=.5, scale=.5), relax=3); kit.cyl(c + V((4.2, 0, 3.4)), c + V((4.9, 0, 3.9)), 1.3, 1.3, kit.plain('#8a3a24', .7), 16)
        for dx, dz in ((-1.6, 1.4), (1, -.4)): kit.ball(c + V((dx, -3.5, dz)), .75, kit.glow('#8cf05a', 1.6), 2)
    if q.get('jowls'):
        Z = fig.Skin()
        for s in (-1, 1): Z.blob(P(sp[0] - rh * .05, sp[1] + rh * .3, s * rh * .42), (rh * .42, rh * .34, rh * .46), Lt, .2)
        Z.blob(P(sp[0] + rh * .05, sp[1] + rh * .62), (rh * .42, rh * .5, rh * .24), Lt, .2); Z.build(.25, 200, .2, var=.2)
        for s in (-1, 1): c = P(sp[0] + rh * .3, sp[1] + rh * .55, s * rh * .34); kit.cyl(c, c + V((.1, 0, 1.7)), .5, .08, kit.plain('#fff6e0', .3), 8)
    if q.get('extra'): q['extra'](P, hd, rh, sh, rc, hip, rb, p)
    e = V((hd[0] + rh * .56, -rh * .72, -(hd[1] - rh * .22))); fig.mark(e, dict(rows=['oWoo', 'oIIo', '.oo.'] if rh > 4.4 else ['oWo', 'oIo', '.o.'], pal=dict(I=q['eye'][1:])) if q.get('extra') else dict(rows=['oooo', 'oIIW', '.oIo' if p['glow'] else '.ooo'] if rh > 4.4 else ['ooo', 'oIW', '.oo'], pal=dict(I=(q['eye'] if not p['glow'] else '#ff5a3a')[1:])))
    turn = Matrix.Rotation(-.36, 4, 'Z'); fig.EMIT = 0
    for i, (v, *r) in enumerate(fig.MARKS): fig.MARKS[i] = (turn @ v, *r)
    kit.turn(-.36)


def frames(kind): return [dict(u=i / 6, tail=math.sin(i / 6 * TAU)) for i in range(6)] + QUADS[kind]['atk']
