"""The three who came with rules 4 (game/newfoes): the Toll Collector, the Runaway Cart, the Counted Sheep. Four frames of walking, four of the move."""
import math, random
import fig, kit
from fig import V
from flyers import turned
from sewer import ring
TAU = math.tau; ball, cyl, box, plain, glow, painted = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow, kit.painted
sin, cos = math.sin, math.cos


def barrier(a, b, r, lamp, on):
    """The pole of a barrier from a to b: red and white, thick at its foot, a lamp at the tip."""
    a, b = V(a), V(b); n = 7
    for k in range(n): cyl(a.lerp(b, k / n), a.lerp(b, (k + 1) / n), r * (1.15 - .3 * k / n), r * (1.15 - .3 * (k + 1) / n), plain('#e8303a' if k % 2 else '#fff6ea', .35), 16)
    ball(b, r * 1.5, glow('#ff4a3a' if on else '#b02a2a', 2.6 if on else .9), 3)


def tollman(i):
    """A heron in uniform: far too long legs, a coat with two rows of buttons, a peaked cap, a satchel of caps and a barrier of his own."""
    a = i - 4; f = i % 4; hot = a >= 0; q = f / 4 * TAU; s = 0 if hot else sin(q); up = (0, .6, -1.4, -.4)[a] if hot else abs(cos(q)) * .9; lean = (-1.2, -2, 3.2, 1.4)[a] if hot else sin(q) * .4
    Co, Cd, Fe, Fl, Go = '#2f6a8c', '#1c3a58', '#c4d0e6', '#8496bc', plain('#ffce4a', .22, .75); L = plain('#f0a040', .45); z = 15 + up
    for sd in (-1, 1):       # legs like stilts, the knee bends backwards
        ft = V((sd * 2.6 + s * sd * 4, -.6 + s * sd * 1.5, .7 + max(0, s * sd) * 2.6)); hp = V((sd * 2 + lean * .2, 0, z)); kn = hp.lerp(ft, .5) + V((-2.2, .4, .6)); cyl(hp, kn, 1.25, .95, L, 12); cyl(kn, ft, .95, .75, L, 12); ball(kn, 1.35, L, 2)
        for t in (-.7, 0, .7): cyl(ft, ft + V((cos(t) * 3.6, -1 + sin(t) * 2.2, -.3)), .75, .35, L, 8)
    S = fig.Skin(); ch = V((lean * .6, 0, z + 10)); S.blob((0, 0, z + 2), (5.4, 4.6, 4.4), Co).limb((0, 0, z + 3), ch, 5.2, 5.4, Co).limb((-2, 1, z + 1), (-6.4 - s * .6, 1.6, z - 4.6), 3.2, 1.2, Co).limb((1, -1, z + 1), (2.4, -1.6, z - 3), 4, 2.6, Co)      # the coat with its tail
    hr = (V((9, -4.4, z + 12)), V((9.4, -4, z + 16)), V((13, -6, z + 4)), V((11, -6, z + 6)))[a] if hot else V((6.4, -5.8, z + 7.6 + s * .4)); hl = V((-8, -5, z + 14)) if a in (0, 1) else V((-7.4, -4.6, z + 1 - s))
    for s0, e, h in ((ch + V((4.8, -1, 1)), ch.lerp(hr, .5) + V((3, 0, -2.6)), hr), (ch + V((-4.8, -1, 1)), ch.lerp(hl, .5) + V((-3.4, 0, -1)), hl)): S.limb(s0, e, 2.5, 2, Co).limb(e, h, 2, 2.1, Co).blob(h, (2.3, 2.1, 2.1), '#fff6ea')
    S.paint(lambda p: .7 if p.y > 1.4 else 0, 0, Cd); S.paint(lambda p: .6 * fig.smooth(z - 1, z - 6, p.z), 0, Cd); S.build(.3, mat=fig.cloth(None, rough=.65, wrinkle=.4, scale=.3), relax=4)
    for k in range(4): [ball((lean * .15 * k + sd * 2, -5.3 - (.3 if k > 1 else 0), z + 2.4 + k * 2.6), .8, Go, 2) for sd in (-1, 1)]
    for sd in (-1, 1): box(ch.x + sd * 5 - 1.9, ch.x + sd * 5 + 1.9, -2.6, 2.4, ch.z + 3, ch.z + 4, Go, .3)
    # the neck: an S that folds when he thinks and stretches when he strikes
    H = V((lean * 1.4 + 2.2, -1, z + 26.6 + (0, 1.6, -3.6, -1)[a] if hot else z + 26.6 + s * .3)); N = fig.Skin().chain([ch + V((0, 0, 3)), ch + V((2.4, -.6, 6.4)), ch.lerp(H, .66) + V((-1.7, 0, 0)), H], [2.8, 1.9, 1.7, 2.3], Fe, .5); N.blob(H, (3.9, 3.5, 3.5), Fe, .4, (-1, 0, 0))
    for k in range(5): N.limb(ch + V((1.6 + k * .5, -3.4, 4.6)), ch + V((2 + k * .7, -5.2, .4 - k % 2 * 1.4)), .9, .3, '#fff6ea', .3)        # the long feathers on its breast
    N.paint(H + V((-.6, 0, 1.2)), (4.4, 4.4, 1.4), '#2a2c48', .3); N.build(.26, 1500, .3, seed=4, var=.35)
    B = plain('#ffb43a', .3); mo = 1 if a in (0, 1, 2) else 0; cyl(H + V((2.8, -.4, .1)), H + V((14.4, -2.2, -2.2)), 1.75, .22, B, 18); cyl(H + V((2.6, -.4, -.9)), H + V((12.6, -2, -3.4 - mo * 2.4)), 1.3, .2, plain('#d8862a', .35), 16)
    for t, l in ((-.2, 7.6), (.12, 6)): cyl(H + V((-2.6, .6, 1.6)), H + V((-2.6 - l, 1 + t * 4, .2 - t * 7)), .8, .15, plain('#2a2c48', .5), 8)       # the crest under the cap
    c1 = plain('#23456a', .5); cyl(H + V((-.2, 0, 2.2)), H + V((-.2, 0, 4.4)), 4.2, 4.6, c1, 34, .2); cyl(H + V((-.2, 0, 4.2)), H + V((-.7, .2, 6)), 4.8, 6, c1, 34, .5); ball(H + V((-.7, .2, 6)), (5.9, 5.6, 1.1), c1, 4); cyl(H + V((-.2, 0, 2.2)), H + V((-.2, 0, 3.4)), 4.4, 4.5, plain('#e8303a', .4), 34, .1)
    ball(H + V((1.6, -2.4, 2.1)), (4.6, 4, .7), plain('#10121e', .12), 3); ball(H + V((.6, -4.8, 4.6)), (1.4, .7, 1.4), Go, 3); fig.mark(H + V((2, -3.4, .6)), dict(rows=['ooo', 'WIo', '.o.'], pal=dict(I='e8303a' if hot else '3a6aff')))
    P = V((-5.6, -5.6, z + .4)); Sa = fig.Skin().blob(P, (3.6, 2.2, 3.2), '#b8703a').limb(P + V((-2.6, .4, 1.6)), P + V((2.6, .4, 1.6)), 1.9, 1.9, '#8a4a24'); Sa.build(.28, mat=fig.cloth(None, rough=.5, wrinkle=.2), relax=3); cyl(P + V((1, .6, 3)), ch + V((3.6, -5, 3)), .5, .5, plain('#8a4a24', .6), 8); ball(P + V((0, -2.2, .4)), .9, Go, 2)
    d = (V((-.72, .42, .58)), V((-.5, .46, .8)), V((.98, -.1, -.22)), V((.9, -.1, .42)))[a] if hot else V((-.82, .5, .5)); d.normalize(); barrier(hr - d * 5.4, hr + d * 19, 1.25, 1, hot and a < 3)
    if a == 2:
        for k in range(5): t = k / 5 * TAU; ball(hr + d * 19 + V((cos(t) * 3.4, -1, sin(t) * 2.2)), (.9, .7, .7), plain('#e8dcc8', .8), 1)
    turned(-.2)


def cart(i):
    """A shopping cart that nobody pushes: a wire basket full of what others threw away, and something in it that is having the time of its life."""
    a = i - 4; f = i % 4; hot = a >= 0; W = plain('#c8d4ec', .22, .55); Wd = plain('#7888b0', .3, .5); K = plain('#20222e', .5); Rd = plain('#ff4a4a', .35)
    tilt = (-.16, -.24, .13, -.32)[a] if hot else (.02, -.03, .03, -.02)[f]; hop = (0, 1.4, 1.2, 0)[a] if hot else (0, .6, 0, .4)[f]; piv = V((-8, 0, 2)) if tilt < 0 else V((9, 0, 2))
    def T(x, y, z): dx, dz = x - piv.x, z - piv.z; return V((piv.x + dx * cos(tilt) + dz * sin(tilt), y, piv.z - dx * sin(tilt) + dz * cos(tilt) + hop))
    z0, z1 = 9, 20.5
    def rim(z, k, m, r):
        c = [(-10.4 + k, -6.4 + k * .3), (12.6 - k, -5.6 + k * .3), (12.6 - k, 5.6 - k * .3), (-10.4 + k, 6.4 - k * .3)]
        for j in range(4): (x0, y0), (x1, y1) = c[j], c[(j + 1) % 4]; cyl(T(x0, y0, z), T(x1, y1, z), r, r, m, 10)
    rim(z1, 0, W, .85); rim(z0 + 3.8, 1.6, Wd, .42); rim(z0 + 7.6, .8, Wd, .42); rim(z0, 2.4, W, .7)
    for x in range(-9, 13, 3): cyl(T(x, -6.3, z1), T(x * .8 + .4, -5.4, z0), .42, .42, W, 8)
    for y in (-4, 0, 4): cyl(T(12.6, y, z1), T(10.2, y * .9, z0), .42, .42, W, 8)
    cyl(T(-10.4, -6.2, z1), T(-14.6, -6, z1 + 3.4), .8, .8, W, 10); cyl(T(-10.4, 6.2, z1), T(-14.6, 6, z1 + 3.4), .8, .8, W, 10); cyl(T(-14.6, -6.6, z1 + 3.4), T(-14.6, 6.6, z1 + 3.4), 1.35, 1.35, Rd, 14, .2)      # the handle
    for y in (-5, 5): cyl(T(-9, y, 4.4), T(10, y, 4.4), .75, .75, Wd, 10); cyl(T(-8, y, 4.4), T(-8.4, y, z0), .75, .75, Wd, 10); cyl(T(8, y, 4.4), T(9, y, z0), .75, .75, Wd, 10)
    for x in (-8, 9):
        for y in (-5.4, 5.4): c = T(x, y, 2); sh = (f * .8 + x) if not hot else a * 1.3; cyl(c + V((0, -.8, 0)), c + V((0, .8, 0)), 2.1, 2.1, K, 20, .2); cyl(c + V((0, -.95, 0)), c + V((0, -.8, 0)), .9, .9, W, 12); cyl(c + V((cos(sh) * 1.3, -.9, sin(sh) * 1.3)), c + V((-cos(sh) * 1.3, -.9, -sin(sh) * 1.3)), .3, .3, W, 6)
    # what it carries: black bags, a cone, and a rubber duck that has seen everything
    B = fig.Skin(); [B.blob(T(x, y, z), r, c) for x, y, z, r, c in ((-5, 0, 18, (5.6, 5, 6), '#3a4468'), (6, 1, 17, (5.6, 4.6, 5), '#2c3454'), (.6, -.6, 21.4, (5.4, 4.6, 5.4), '#465278'), (1, 0, 13, (9.4, 4.8, 4), '#2c3454'))]
    B.limb(T(-6.4, 0, 23), T(-7.4, 0, 26), 1.3, 1.9, '#5a6890').build(.3, mat=fig.cloth(None, rough=.25, wrinkle=.7, scale=.5, gloss=.5), relax=2)
    c0, c1 = T(8, .6, 20), T(10.6, .6, 29); [cyl(c0.lerp(c1, k / 4), c0.lerp(c1, (k + 1) / 4), 3.6 - k * .8, 2.8 - k * .8, plain('#ff8a2a' if k % 2 == 0 else '#fff6ea', .4), 24) for k in range(4)]
    d = T(-.6, -1.4, 28); Y = plain('#ffd42e', .25); ball(d, (3.1, 2.4, 2), Y, 3); ball(d + V((1.6, -.2, 2.7)), 1.85, Y, 3); cyl(d + V((3, -.5, 2.5)), d + V((5, -.8, 2.3)), 1.05, .5, plain('#ff7a2a', .3), 12); cyl(d + V((-2.4, 0, .8)), d + V((-4.2, 0, 2.4)), 1.3, .2, Y, 12); fig.mark(d + V((2.2, -2, 3.2)), dict(rows=['o'], pal={}))
    # two eyes and a grin in the dark between the bags
    y = -6.1; ec = T(1.2, y, 19.6); ball(ec, (5, 1.7, 3.4), plain('#0a0814', .9), 3); col = 'ffe03a' if not hot else ('ff8a3a', 'ff5a3a', 'ff5a3a', '9ad8ff')[a]
    for x in (-2, 2.4): fig.mark(T(1.2 + x, y - 1.8, 20.4), dict(rows=['ooo', 'IIo', 'III'] if hot and a < 3 and x < 0 else ['ooo', 'oII', 'III'] if hot and a < 3 else ['II', 'II'] if a < 3 else ['I.I', '.I.', 'I.I'], pal=dict(I=col)))
    for k in range(5): ball(T(-1 + k * 1.1, y - 1.6, 17.7 - (0 if k in (0, 4) else .7)), (.55, .4, .6), plain('#fffbe8', .3), 1)
    if a == 2: [ball(V((-11 - k * 2.6, -5 + k % 2 * 3, 1 + k * .8)), .8 - k * .12, glow('#ffc04a', 2.6), 1) for k in range(5)]
    if a == 3: [cyl(T(-12 + k * 3, 3, 27 + k % 2), T(-12.6 + k * 3, 3, 30 + k % 2 * 2), .5, .2, plain('#dfe6f6', .8), 6) for k in range(3)]
    turned(-.2)


def sheep(i):
    """One of a hundred: all wool, a dark sleepy face, a night cap, and a number in its ear. Lifts its head when the one in front is gone."""
    a = i - 4; f = i % 4; look, butt = a in (0, 1), a in (2, 3); q = f / 4 * TAU; hop = 0 if a >= 0 else abs(sin(q)) * 1.5; z = 8.6 + hop; Wo, Wl, Da = '#f4ecdc', '#fffdf4', '#3e3650'; go = (0, 0, -1.2, 2)[a] if butt else 0; rnd = random.Random(7)
    L = fig.Skin()
    for x, y, ph in ((-4.4, -2.6, 0), (4, -2.6, .5), (-3.4, 2.6, .5), (5, 2.6, 0)): s = 0 if a >= 0 else sin(q + ph * TAU); L.limb((x + go, y, z - 2), (x + s * 2.4 + go * .4, y, .9 + max(0, cos(q + ph * TAU)) * (1.2 if a < 0 else 0)), 1.3, 1.05, Da)
    L.build(.24, mat=fig.cloth(None, rough=.6, wrinkle=.05), relax=3)
    B = fig.Skin().blob((go, 0, z + 1.6), (8, 5.8, 5.6), Wo, .5)
    for k in range(26): t = rnd.random() * TAU; u = rnd.uniform(-.55, 1); r = math.sqrt(1 - u * u); B.blob((go + cos(t) * r * 7.6, sin(t) * r * 5.4, z + 1.8 + u * 5.2), rnd.uniform(2, 2.9), Wl if u > .1 else Wo, .45)
    B.blob((go - 8.2, 0, z + 2.6), (2, 1.8, 1.9), Wl, .4); B.paint(lambda p: .55 * fig.smooth(z - .6, z - 4, p.z), 0, '#a898b8'); B.build(.28, 900, .34, seed=5, var=.18, mat=fig.fur_mat(.8, .2))
    H = V((9.4 + go * 1.4, -1, z + (6.4 if look else 1.2 if butt else 4.2) + (0 if a >= 0 else sin(q) * .5))); tn = (-1.6, 1.8)[a] if look else 0; F = fig.Skin().blob(H, (3.3, 3, 3.5), Da, .1).limb(H + V((.6, -.4, -.6)), H + V((3.4 + tn * .3, -1.2, -2.4)), 2.5, 1.9, Da, .1).limb((5.4 + go, 0, z + 2.6), H, 3.2, 2.6, Da, .1)
    for sd in (-1, 1): F.limb(H + V((-1, sd * 2.6, .8)), H + V((-2.4, sd * 5.8, -.6)), 1.2, .8, Da, .1)
    F.build(.24, mat=fig.cloth(None, rough=.55, wrinkle=.05), relax=3); ball(H + V((-1, -1, 3)), (3, 2.8, 2), plain(Wl, .9), 3)
    # the night cap, its bobble always a little behind
    cb, cs = plain('#5a7cf0', .7), plain('#fff6ea', .8); tip = V((-6.6, .6, 1.6)) if not look else V((-4.6, .6, 5.6)); pts = [H + V((-.8, -.4, 3.6)), H + V((-2.2, 0, 7)), H + V((-5, .3, 6.6 if not look else 8.4)), H + tip + V((-1.6, 0, 1.2 + (0 if a >= 0 else cos(q) * 1.1)))]; rs = (3.5, 2.6, 1.7, .9)
    for k in range(3):
        for j in range(4): u, w = j / 4, (j + 1) / 4; cyl(pts[k].lerp(pts[k + 1], u), pts[k].lerp(pts[k + 1], w), rs[k] + (rs[k + 1] - rs[k]) * u, rs[k] + (rs[k + 1] - rs[k]) * w, cs if (k * 4 + j) % 4 == 3 else cb, 20)
        ball(pts[k + 1], rs[k + 1], cb, 2)
    ring(pts[0], 3.4, 1, cs, 'Z'); ball(pts[3] + V((-.6, 0, -.6)), 1.9, cs, 3)
    t = H + V((-2.2, -6.2, -1.8)); box(t.x - 1.7, t.x + 1.7, t.y - .4, t.y + .2, t.z - 1.9, t.z + 1.5, plain('#ffd23a', .35), .2)       # the number in its ear
    fig.mark(H + V((1.7 + tn * .4, -3, .8)), dict(rows=['WW', 'Wo'] if look else ['oo', 'WI'] if not butt else ['oo.', 'IIo'], pal=dict(I='14101c' if not butt else 'ff5a4a')))
    if butt: [ball(H + V((3 + k, -2, -3.6 - k * .4)), .7, plain('#dfe6f6', .6), 1) for k in range(3)]
    turned(-.26)


FIGS = dict(tollman=(76, 74, 34, 66, range(8), tollman), cart=(66, 54, 34, 46, range(8), cart), sheep=(50, 42, 24, 35, range(8), sheep))
