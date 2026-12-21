"""Scrapjaw, the Junkyard Brute: a scrap robot welded out of a car. A rusty hulk with patch panels, a car door for a
chest plate, a tyre round the waist, an oil drum of rockets on the back, a circular saw and a crane claw, the front of
an old car for a head with headlight eyes and a crusher jaw. Joints as in gfx/boss_scrapjaw; poses from the game."""
import math
import kit, fig
from fig import V, bend
from mathutils import Matrix
BASE = dict(bob=0, lean=0, sq=0, jaw=0, hp=0, lx=14, ly=0, rx=-16, ry=0, sx=30, sy=-52, cx=-6, cy=-54, cl=.4, spin=0, saw=1, pod=0, fire=0, lit=0, open=0, rage=0)
EL = math.radians(14)


def norm(q, v):
    q = dict(q); q['fire'] = int(q['fire'] > 0); q['lit'] = int(q['laser'] > 0); q['spin'] = round(q['spin'] % (math.tau / 16), 3)
    return {k: round(x, 4) for k, x in q.items() if k not in ('seed', 'fly', 'laser', 'la', 'thrust', 'heat', 'vent', 'steam', 'dust')}


def P(x, y, d=0): return fig.at(x - 4, y - 2, d)


def plate(pts, d0, d1, mat, bevel=.6):
    """A flat part with this outline in the picture, from depth d0 to d1."""
    dm = (d0 + d1) / 2; prof = [(P(x, y, dm).x, P(x, y, dm).z) for x, y in pts]; return kit.prism(prof, d0, d1, mat, bevel)


def build(pose):
    p = {**BASE, **pose}; rage = p['rage']; op = max(p['open'], rage); ct, st = math.cos(p['lean']), math.sin(p['lean']); HIP = (-2, -46 + p['bob'])
    def F(x, y): dx, dy = x, (y + 46) * (1 - p['sq'] * .08); return HIP[0] + dx * ct - dy * st, HIP[1] + dx * st + dy * ct
    rust = kit.painted('#8a4a26', rust=.9, grime=.8, gloss=.5, metal=.3, wear=.9, seed=1); steel = kit.painted('#5a6680', rust=.35, grime=.7, gloss=.35, metal=.6, wear=.9, seed=2); chrome = fig.metal('#d8e0ee', .14); rub = kit.plain('#1c1c22', .8)
    teal = kit.painted('#2e7e78', rust=.55, grime=.7, gloss=.3, metal=.2, wear=.9, seed=3); red = kit.painted('#c0302a', rust=.3, grime=.5, gloss=.2, metal=.2, coat=.4, wear=.8, seed=4); yel = kit.painted('#f0c020', rust=.2, grime=.5, gloss=.4, metal=.1, wear=.7, seed=5)
    glass = kit.painted('#2a4a64', 0, .2, .05, coat=1., wear=0)
    def T(pts): return [F(x, y) for x, y in pts]
    # --- exhaust stacks and the oil drum of rockets on the back
    for x, h in ((-26, 30), (-18, 24)): a, b = F(x, -98), F(x - 4, -98 - h); kit.cyl(P(*a, 6), P(*b, 6), 3.2, 2.8, steel, 16); kit.cyl(P(*b, 6), P(b[0] - .6, b[1] - 3, 6), 3.9, 3.9, chrome, 16, .3)
    pa = -p['pod'] * .9; pv = lambda x, y: F(-24 + (x + 24) * math.cos(pa) - (y + 104) * math.sin(pa), -104 + (x + 24) * math.sin(pa) + (y + 104) * math.cos(pa))
    a, b = pv(-48, -106), pv(-12, -106); drum = kit.painted('#3e5a7a', rust=.6, grime=.8, gloss=.3, metal=.4, wear=.9, seed=6); kit.cyl(P(*a, 4), P(*b, 4), 9, 9, drum, 28, .5)
    for t in (.12, .5, .88): c0, c1 = pv(-48 + 36 * t - .8, -106), pv(-48 + 36 * t + .8, -106); kit.cyl(P(*c0, 4), P(*c1, 4), 9.5, 9.5, steel, 28, .2)
    for k in range(8): c0, c1 = pv(-47 + k * 4.4, -98.6), pv(-45 + k * 4.4, -98.6); kit.cyl(P(*c0, -3.4), P(*c1, -3.4), 1.6, 1.6, yel if k % 2 else rub, 8)
    for k in range(4):
        if p['fire'] and k % 2 == 0: continue
        q0, q1 = pv(-43 + k * 8.4, -113), pv(-43 + k * 8.4, -122 - p['pod'] * 3); kit.cyl(P(*q0, 4), P(*q1, 4), 2.8, .9, red if k % 2 else chrome, 14, .3)
    # --- far arm, the crane claw
    arm(F, -16, -94, p['cx'], p['cy'] + p['bob'], 1, 14, rust, steel, chrome); hx, hy = p['cx'], p['cy'] + p['bob']; kit.ball(P(hx, hy, 14), (6, 5, 5), steel, 3)
    for k in (-1, 0, 1):
        a = math.pi / 2 + k * (.35 + p['cl'] * .45); bb = a - k * .7; m = (hx + math.cos(a) * 9, hy + math.sin(a) * 9); t = (m[0] + math.cos(bb) * 8, m[1] + math.sin(bb) * 8); dz = 14 + k * 3
        kit.cyl(P(hx, hy, dz), P(*m, dz), 2.6, 2.2, yel, 10, .3); kit.cyl(P(*m, dz), P(*t, dz), 2.2, .6, yel, 10, .3)
    leg(F, -12, p['rx'], p['ry'], p['bob'], 10, rust, steel, chrome, rub)
    # --- the hulk: a rust-red body welded from plates
    body = T([(-30, -48), (18, -46), (28, -72), (24, -102), (-22, -108), (-34, -82)]); plate(body, -13, 13, rust, 2.2)
    plate(T([(-22, -108), (10, -104), (12, -92), (-26, -94)]), -14.6, 14.6, steel, .8)
    plate(T([(-33, -84), (-14, -86), (-12, -60), (-29, -54)]), -14.2, -12.4, teal, .5)
    for k in range(9): a = F(-30 + k * 6, -50); kit.ball(P(*a, -13.4), .9, chrome, 2)
    for k in range(6): a = F(-20 + k * 6, -105); kit.ball(P(*a, -15), .9, chrome, 2)
    for x0, y0, x1, y1 in ((-14, -86, -12, -60), (-26, -94, 12, -92)): kit.cyl(P(*F(x0, y0), -13.6), P(*F(x1, y1), -13.6), .7, .7, kit.plain('#2a1a10', .7), 8)
    w = F(-6, -46); tyre = kit.cyl(P(w[0], w[1] - 4, 0), P(w[0], w[1] + 5, 0), 22, 22, rub, 40, 1.4); kit.cut(tyre, kit.cyl(P(w[0], w[1] - 8, 0), P(w[0], w[1] + 9, 0), 15, 15, rub, 32))
    for k in range(20): a = k / 20 * math.tau; c = P(w[0] + math.cos(a) * 22, w[1] + .5, math.sin(a) * 22); kit.box(c.x - .6, c.x + .6, c.y - .6, c.y + .6, c.z - 3.6, c.z + 3.6, kit.plain('#33333c', .7), .2)
    core = F(4, -74)
    if op < 1:
        o = op * 8; plate(T([(-12 + o, -54), (18 + o, -54), (22 + o, -80), (-6 + o, -86)]), -16.4, -13.6, red, .8); plate(T([(-2 + o, -70), (17 + o, -70), (20 + o, -82), (1 + o, -85)]), -17, -16.2, glass, .3)
        h = F(10 + o, -63); kit.box(P(*h, -17).x - .4, P(*h, -17).x + 4.6, P(*h, -17).y - 1, P(*h, -17).y + .6, P(*h, -17).z - 1.6, P(*h, -17).z + .2, chrome, .3)
        kit.ball(P(*F(6 + o, -76), -15.2), 2.6, kit.glow('#ff7a2a', 1.6), 2)
        for a, b in (((6, -84), (10, -77)), ((10, -77), (15, -74))): kit.cyl(P(*F(a[0] + o, a[1]), -17.3), P(*F(b[0] + o, b[1]), -17.3), .35, .35, kit.plain('#d8ecf8', .2), 6)
    else:
        r = 10; ring = kit.cyl(P(*core, -10), P(*core, -16), r + 3.4, r + 2.6, steel, 32, .6); kit.cut(ring, kit.cyl(P(*core, -5), P(*core, -20), r, r, steel, 32))
        kit.ball(P(*core, -11), (r * .95, 5, r * .95), kit.glow('#ff5a1a', 2.4), 3); kit.ball(P(*core, -14), (r * .66, 3, r * .66), kit.glow('#ffb03a', 3.2), 3); kit.ball(P(*core, -16), (r * .32, 1.6, r * .32), kit.glow('#fff6c8', 4), 3)
    kit.cyl(P(*F(-16, -96), 11), P(*F(-16, -96), 15), 9, 8, chrome, 28, .6)
    head(F, p, rage, rust, steel, chrome, rub, yel)
    leg(F, 8, p['lx'], p['ly'], p['bob'], -10, rust, steel, chrome, rub)
    c = F(10, -96); kit.cyl(P(*c, -11), P(*c, -16), 10, 9, chrome, 28, .6); kit.cyl(P(*c, -16), P(*c, -16.6), 3, 3, steel, 16)
    ex, ey = arm(F, 10, -94, p['sx'], p['sy'] + p['bob'], -1, -18, rust, steel, chrome); hx, hy = p['sx'], p['sy'] + p['bob']; kit.ball(P(hx, hy, -19), 6.5, steel, 3)
    if p['saw'] > .5:
        l = math.hypot(hx - ex, hy - ey) or 1; s = (hx + (hx - ex) / l * 8, hy + (hy - ey) / l * 8); c = P(*s, -24); ax = V((0, -1, 0)); blade = fig.metal('#e8eef8', .2)
        kit.cyl(c - ax * .4, c + ax * .4, 14, 14, blade, 48, .1); kit.cyl(c - ax * .8, c + ax * .8, 3.2, 3.2, rust, 16, .3)
        for k in range(16):
            a = p['spin'] + k / 16 * math.tau; t0 = P(s[0] + math.cos(a) * 13.6, s[1] + math.sin(a) * 13.6, -24); t1 = P(s[0] + math.cos(a + .18) * 17, s[1] + math.sin(a + .18) * 17, -24); t2 = P(s[0] + math.cos(a + .3) * 13.6, s[1] + math.sin(a + .3) * 13.6, -24); kit.prism([(t0.x, t0.z), (t1.x, t1.z), (t2.x, t2.z)], t0.y - .35, t0.y + .35, blade, .05)
        for k in range(3): a = p['spin'] * .7 + k / 3 * math.tau; kit.cyl(P(s[0] + math.cos(a) * 4, s[1] + math.sin(a) * 4, -24.7), P(s[0] + math.cos(a) * 11, s[1] + math.sin(a) * 11, -24.7), .8, .8, kit.plain('#3a3e4a', .5), 6)
    else:
        l = math.hypot(hx - ex, hy - ey) or 1; kit.ball(P(hx + (hx - ex) / l * 8, hy + (hy - ey) / l * 8, -22), 3.4, rust, 2)


def arm(F, sx, sy, hx, hy, bendv, D, rust, steel, chrome):
    s = F(sx, sy); ex, ey = bend(*s, hx, hy, 24, 24, bendv)[:2]; kit.cyl(P(*s, D), P(ex, ey, D), 8, 7, rust, 20, 1); kit.cyl(P(ex, ey, D), P(hx, hy, D), 7, 6, steel, 20, 1)
    kit.cyl(P(ex - 2, ey + 3, D - 6 * (1 if D < 0 else -1)), P(hx - 2, hy + 2, D - 6 * (1 if D < 0 else -1)), 1.6, 1.6, chrome, 10); kit.ball(P(ex, ey, D), 5.6, chrome, 3); return ex, ey


def leg(F, hx, fx, lift, bob, D, rust, steel, chrome, rub):
    h = F(hx, -44); fy = -6 - lift + (bob + 6 if bob < -6 else 0); kx, ky = bend(*h, fx, fy, 24, 24, 1)[:2]
    kit.cyl(P(*h, D), P(kx, ky, D), 10, 8.5, rust, 22, 1); kit.cyl(P(kx, ky, D), P(fx, fy, D), 6.5, 5.5, steel, 20, 1); s = -1 if D < 0 else 1; kit.cyl(P(kx + 3, ky + 2, D - s * 6), P(fx + 3, fy - 4, D - s * 6), 2, 2, chrome, 12); kit.ball(P(kx, ky, D), 6, chrome, 3)
    plate([(fx - 11, fy - 2), (fx + 15, fy - 3), (fx + 17, fy + 4), (fx - 12, fy + 4)], D - 8, D + 8, steel, 1); plate([(fx - 12, fy + 3), (fx + 17, fy + 3), (fx + 16, fy + 7), (fx - 11, fy + 7)], D - 8.5, D + 8.5, rub, .8)


def head(F, p, rage, rust, steel, chrome, rub, yel):
    HX, HY = 27, -100; ch, sh = math.cos(p['hp']), math.sin(p['hp'])
    def Hd(x, y): x = HX + (x - HX) * 1.3; y = HY + (y - HY) * 1.3; dx, dy = x - 14, y + 100; return F(14 + dx * ch - dy * sh, -100 + dx * sh + dy * ch)
    T = lambda pts: [Hd(x, y) for x, y in pts]; jw = p['jaw'] * 9
    plate(T([(HX - 16, HY - 14), (HX + 12, HY - 12), (HX + 16, HY - 2), (HX + 14, HY + 4), (HX - 14, HY + 4)]), -12, 12, rust, 2)
    plate(T([(HX - 6, HY - 13), (HX + 8, HY - 12), (HX + 9, HY - 9.4), (HX - 6, HY - 10.4)]), -4, 4, yel, .3)
    if jw > 1: plate(T([(HX - 12, HY + 3), (HX + 14, HY + 3), (HX + 14, HY + 5 + jw), (HX - 12, HY + 5 + jw)]), -9, 9, kit.glow('#ff7a2a', .5) if jw > 4 else rub, .2)
    plate(T([(HX - 12, HY + 4 + jw), (HX + 14, HY + 4 + jw), (HX + 12, HY + 12 + jw), (HX - 10, HY + 12 + jw)]), -11, 11, steel, 1)
    a, b = Hd(HX - 12, HY + 11 + jw), Hd(HX + 13, HY + 11 + jw); kit.cyl(P(*a, -12), P(*b, -12), 2.6, 2.6, chrome, 18, .3)
    plate(T([(HX - 13, HY + 1), (HX + 15, HY + 1), (HX + 14, HY + 5), (HX - 12, HY + 5)]), -12.5, 12.5, chrome, .5)
    for k in range(7): t = Hd(HX - 10 + k * 3.8, HY + 5); kit.cyl(P(*t, -12.5), P(t[0] + 1, t[1] + 4, -12.5), 1.3, .2, chrome, 8)
    for k in range(6): t = Hd(HX - 8 + k * 3.8, HY + 4 + jw); kit.cyl(P(*t, -11.5), P(t[0] + 1, t[1] - 4, -11.5), 1.3, .2, chrome, 8)
    for k in range(6): a, b = Hd(HX - 9 + k * 4, HY + 7 + jw), Hd(HX - 9 + k * 4, HY + 10 + jw); kit.cyl(P(*a, -11.4), P(*b, -11.4), .6, .6, kit.plain('#14141a', .7), 6)
    hot = rage or p['lit']; lamp = kit.glow('#ff3a3a' if hot else '#ffb43a', 1.5 if hot else 1.2)
    for k, (x, y, r) in enumerate(((HX + 10, HY - 4, 4.4), (HX - 1, HY - 5, 3.6))):
        e = Hd(x, y); kit.cyl(P(*e, -11.5), P(*e, -14), r * 1.05, r, chrome, 24, .4); kit.ball(P(*e, -14), (r * .72, 1.4, r * .72), lamp, 3)
        fig.mark(P(e[0] - 1, e[1] - 1, -16), 'eye' if False else dict(rows=['W'], pal=dict(W='ffffff')))
