"""One dweller for each lower floor of the Depths: the Kettle Crab, the Drowned Guest, the Conductor. Four frames of walking, four of the move."""
import math, random
import fig, kit
from fig import V
from flyers import turned
from sewer import ring
TAU = math.tau; ball, cyl, box, plain, glow, painted = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow, kit.painted
sin, cos = math.sin, math.cos


def kettle(i):
    """A dented copper boiler that grew legs. Fire behind the grate, a valve for a hat; before it boils over it squats and glows."""
    a = i - 4; f = i % 4; hot = a >= 0; sq = (0, -1.4, -2, .8)[a] if hot else (0, .7, 0, .7)[f]; sw = (.3, .8, 1.5, .4)[a] if hot else 0
    Cu = plain('#e8824a', .34, .25); Cd = plain('#a84a2a', .5, .2); Br = plain('#ffc85a', .25, .5); I = plain('#8290b4', .4, .3); K = glow('#06040a', 0); z = 15.5 + sq
    for s in (-1, 1):
        for k in range(3):
            q = f / 4 * TAU + k * 2.1 + (s > 0) * math.pi; lift = 0 if hot else max(0, sin(q)) * 3.4; go = 0 if hot else cos(q) * 2.6; y = (-7.5, -1, 6)[k]; r = (17.5, 21, 18)[k] + sw
            h, kn, ft = V((s * 8.5, y * .7, z - 2)), V((s * (r - 4.5) + go * .5, y * 1.2, z + 3.4 + lift * .6)), V((s * r + go, y * 1.55, .8 + lift))
            cyl(h, kn, 2.4, 2.1, I, 14); ball(kn, 2.9, Br, 3); cyl(kn, ft, 2.3, .9, I, 14); ball(h, 2.6, Br, 2)
    ball((0, 0, z), (11.6 + sw, 10 + sw, 10.4 + sw * .7), Cu, 4); ball((0, .3, z - 1.4), (11.5 + sw, 9.9 + sw, 9.6 + sw * .7), Cd, 4); ring((0, 0, z + .6), 11.7 + sw, .95, Br, 'Z', 48).scale = (1, .87, 1)
    for k in range(18): t = k / 18 * TAU; ball((cos(t) * (12.3 + sw), sin(t) * (10.6 + sw), z + .6), .62, plain('#fff0c0', .2, .7), 1)
    top = z + 9.2 + sw * .7 + (2.2 if a in (1, 2) else 0); cyl((0, 0, top - .8), (0, 0, top + 1.2), 6.4, 5.4, Br, 30, .3); cyl((0, 0, top + 1), (0, 0, top + 3), 3.4, 1.6, Cu, 24); cyl((0, 0, top + 2.6), (0, 0, top + 6), .8, .8, I, 10)
    ring((0, 0, top + 6), 2.6, .7, plain('#e0382e', .25), 'Z'); [cyl((cos(t) * 2.6, sin(t) * 2.6, top + 6), (-cos(t) * 2.6, -sin(t) * 2.6, top + 6), .4, .4, plain('#e0382e', .25), 8) for t in (.4, 1.97)]
    cyl((-9.4, 1, z + 5), (-15, 0, z + 11), 2.5, 1.5, Cu, 18, .2); cyl((-14.6, 0, z + 10.6), (-16.4, -.2, z + 12.4), 2.2, 2.4, Br, 18, .2)        # the spout
    # the fire door: a face of sorts
    y = -9.4 - sw; cyl((1.4, y + 2.2, z - .6), (1.4, y - .6, z - .6), 6, 5.7, I, 34, .3); cyl((1.4, y - .5, z - .6), (1.4, y - .75, z - .6), 4.6, 4.6, glow(('#ff6a1a', '#ff8a2a', '#ffc04a', '#ff5a1a')[a] if hot else '#ff5a1a', (1.5, 2.2, 3, .8)[a] if hot else .9), 30)
    for x in (-1.2, 1.4, 4): cyl((x, y - 1, z - 5), (x, y - 1, z + 3.8), .55, .55, I, 8)
    for x, r in ((-1.8, 1.9), (4.9, 1.5)): ball((x, y + .9, z + 7.6), (r + .7, 1.4, r + .7), Br, 3); ball((x, y - .1, z + 7.6), (r, .9, r), plain('#fdf6dc', .1), 3); fig.mark(V((x + .4, y - 1, z + 7.6)), dict(rows=['oo', 'oo'], pal=dict(o='e8241c' if hot else '14101c')))
    cyl((9.6, -5.4, z - 1), (13.2, -7.6, z - 1), 2.6, 2.6, Br, 22, .2); cyl((13.2, -7.6, z - 1), (13.4, -7.75, z - 1), 2.1, 2.1, plain('#fbf4e0', .3), 22); cyl((13.5, -7.9, z - 1), (13.5 + (.9 if hot else -.7), -8.2, z + .5), .28, .2, plain('#e0241c', .4), 6)   # the gauge
    for x, dz in ((-6, -6), (-3, -7.6), (7.4, -6.6)): ball((x, -7.6, z + dz), (1.3, .8, 1), plain('#4ab89a', .7), 2)      # verdigris
    turned(-.16)


def person(f, hot, step=3.4, stoop=0.):
    """Feet, knees and hips of a walk seen from the front three quarters."""
    q = f / 4 * TAU; s = 0 if hot else sin(q); up = 0 if hot else abs(cos(q)) * .8
    return [(V((sd * 2.9 + s * sd * step * .5, -.6 + s * sd * step * .7, .9 + (max(0, s * sd) * 1.6))), V((sd * 3.1 + s * sd * step * .3, -1.6, 7.4 + up))) for sd in (-1, 1)], up


def guest(i):
    """A bather who never found the door: striped costume, yellow cap, goggles, blue skin, and a towel that never dried."""
    a = i - 4; f = i % 4; hot = a >= 0; legs, up = person(f, hot); lean = (-2.4, -3.2, 3.4, 2)[a] if hot else sin(f / 4 * TAU) * .5; Sk, Sd, Rd, Wh = '#86c4c0', '#3e7a8a', '#d23a5a', '#f6f0e6'
    H = V((lean * 1.2 + .6, -1, 33.4 + up)); B = fig.Skin(); hip = V((0, 0, 13.4 + up)); ch = V((lean * .7, 0, 23 + up))
    for (ft, kn), sd in zip(legs, (-1, 1)): B.limb(hip + V((sd * 2.8, 0, -.6)), kn, 3.1, 2.3, Sk).limb(kn, ft + V((0, 0, .6)), 2.2, 1.6, Sk).limb(ft, ft + V((1.8, -3, -.2)), 1.5, 1.2, Sk)
    B.blob(hip + V((0, -.6, 3)), (7.4, 6.4, 6.6), Rd).blob(ch, (7, 5.6, 5.6), Rd).limb(ch + V((-5.8, 0, 2.6)), ch + V((5.8, 0, 2.6)), 2.7, 2.7, Sk).limb(ch + V((0, 0, 4)), H + V((0, 0, -3)), 2.6, 2.6, Sk)
    B.paint(lambda p: 1 if 9.6 < p.z - up < 25.4 and abs(p.x) < 9 and (p.z - up) % 4.4 < 2.1 else 0, 0, Wh); B.paint(lambda p: .5 * fig.smooth(9, 0, p.z), 0, Sd)
    hr = ((-10, -5, 27), (-9, -6, 38), (15, -8, 29), (13, -8, 25))[a] if hot else (9 + sin(f / 4 * TAU) * 1.6, -6, 14.6); er = ((-3, -7, 24), (0, -5, 34), (10, -6, 27), (9, -6, 24))[a] if hot else (9.6, -3, 20); hl = (-9.4 - sin(f / 4 * TAU) * 1.5, -4.6, 13.6) if not hot else (-10, -2, 17)
    for s0, e, h in ((ch + V((6, -1, 2.4)), V(er), V(hr)), (ch + V((-6, -1, 2.4)), V((-10, -2, 20)), V(hl))): e = e + V((0, 0, up)); h = h + V((0, 0, up)); B.limb(s0, e, 2.2, 1.8, Sk).limb(e, h, 1.8, 1.5, Sk).blob(h, (2.1, 1.9, 1.9), Sk)
    B.build(.3, mat=fig.cloth(None, rough=.22, wrinkle=.12, scale=.35, gloss=.4), relax=4)
    F = fig.Skin().blob(H, (6.1, 5.4, 6.1), Sk).blob(H + V((.8, -3.4, -2.4)), (3.6, 2.6, 2.8), Sk); F.paint(lambda p: .55 * fig.smooth(H.z - 1, H.z - 6, p.z), 0, Sd); F.build(.26, mat=fig.cloth(None, rough=.25, wrinkle=.05, gloss=.4), relax=4)
    Y = plain('#ffcf3a', .22); ball(H + V((0, .7, 1.9)), (6.7, 6.2, 5.6), Y, 4); ring(H + V((0, .4, 1.1)), 6.55, .65, plain('#e8a020', .3), 'Z').scale = (1, .93, 1)
    for k in range(3): ball(H + V((-3.4 + k * 3.2, -3.6, 5.4 - abs(k - 1) * .7)), (1.5, 1.2, 1.2), plain(('#ff6a8a', '#ffffff', '#ff6a8a')[k], .4), 2)          # rubber flowers
    for x in (-1.9, 3.3): ring(H + V((x, -5.6, -.2)), 2.1, .62, plain('#1c2438', .3), 'Z').rotation_euler = (math.pi / 2, 0, 0); ball(H + V((x, -5.4, -.2)), (1.9, .7, 1.9), glow('#ff5a4a' if hot else '#7affd8', 1.6), 3); ball(H + V((x - .7, -6.2, .7)), (.5, .3, .5), glow('#ffffff', 2), 1)
    ball(H + V((.9, -6, -3.8)), (1.7 if hot else 1.1, .6, 1.5 if hot else .55), plain('#123040', .6), 2)
    # the towel: folded over the arm, swung back, thrown
    P = V(hr) + V((0, 0, up)); W, R = plain('#eef6ee', .85), plain('#e84a6a', .85)
    if not hot: T = [P + V((.4, -1.4, 1.6)), P + V((.8, -2, -3)), P + V((1.2, -2, -7.5)), P + V((.7 + sin(f / 4 * TAU), -2.2, -11.5))]
    else: T = [[P, P + V((-4, 0, -4)), P + V((-7, 0, -10)), P + V((-6, 0, -15))], [P, P + V((-6, 1, 2)), P + V((-12, 1, -1)), P + V((-15, 1, -7))], [P, P + V((4, -1, 1)), P + V((8, -1, -.4)), P + V((11.4, -1, -3))], [P, P + V((2, -1, -4)), P + V((4, -1, -9)), P + V((3.6, -1, -14))]][a]
    for k in range(3):
        for j in range(8): u = j / 8; p = T[k].lerp(T[k + 1], u); w = 2.7 + (k + u) * .55; ball(p, (w if not hot or a == 3 else 1.6 + (k + u) * .3, 1.1, 1.9 if not hot or a == 3 else w), R if (k * 8 + j) % 9 in (6, 7) else W, 2)
    dr = plain('#a8f4ff', .05); rnd = random.Random(i)
    for k in range(7): ball((rnd.uniform(-9, 9), -8 - rnd.random() * 2, rnd.uniform(3, 27)), (.5, .5, .95), dr, 2)
    ball((0, -1, .2), (12, 7, .5), plain('#3a8a9a', .05), 3); ball(H + V((-6, 0, -1)), 1.4, plain(Sk, .3), 2)
    turned(-.24)


def conductor(i):
    """Cap, long coat, two rows of buttons, a lantern; under the peak nothing but two lamps. He floats a hand's width above the floor."""
    a = i - 4; f = i % 4; hot = a >= 0; bob = 0 if hot else sin(f / 4 * TAU) * 1.; sw = sin(f / 4 * TAU) * 1.4 if not hot else (0, 1.5, 2, 1)[a]; Co, Cd, Li = '#3c4e96', '#141a3c', '#8ab4ff'; z = 3 + bob; S = fig.Skin(); rnd = random.Random(4)
    S.limb((0, 0, z + 27), (0, 0, z + 14), 6.4, 6.8, Co).limb((0, 0, z + 14), (-.4 - sw * .3, .6, z + 4), 6.8, 9, Co).blob((0, 0, z + 26.4), (7.6, 5.8, 4.6), Co)
    for k in range(9): t = k / 9 * TAU; S.limb((cos(t) * 6.6 - sw * .3, sin(t) * 5, z + 6), (cos(t) * 8.8 - sw * (1 + k % 3 * .5), sin(t) * 6.6, z - 1.8 + (k % 3) * 1.4), 2.6, .8, Co)        # the hem comes apart into rags
    S.limb((-3, -4.6, z + 26), (-1, -6.4, z + 15), 2, 1.6, Cd).limb((3.4, -4.6, z + 26), (1.4, -6.4, z + 15), 2, 1.6, Cd)
    hr = ((9, -5, 33), (5, -8, 33.6), (5, -8, 34), (12, -6, 26))[a] if hot else (10.4, -5, 15 + bob); er = ((11, -3, 25), (11, -5, 27), (11, -5, 27), (11, -4, 22))[a] if hot else (10.4, -2, 20 + bob); hl = V((-11.4, -5, 17 + bob + (3 if hot else 0)))
    for s0, e, h in ((V((6.4, -.6, z + 26.6)), V(er), V(hr)), (V((-6.4, -.6, z + 26.6)), V((-10.6, -2, 21 + bob)), hl)): S.limb(s0, e, 3, 2.4, Co).limb(e, h, 2.4, 2.5, Co)
    S.paint(lambda p: .8 * fig.smooth(9, 0, p.z), 0, Li); S.paint(lambda p: .55 if p.y > 1 else 0, 0, Cd); S.build(.32, mat=fig.cloth(None, rough=.7, wrinkle=.45, scale=.3), relax=4)
    Go = plain('#f0c04a', .2, .85); Wh = plain('#eef0fa', .6); Bk = plain('#0a0c1a', .5)
    for h in (V(hr), hl): ball(h, (2.3, 2.1, 2.1), Wh, 3); [ball(h + V((1.2 * k, -1.2, 1)), (.8, .8, 1.1), Wh, 2) for k in (-1, 0, 1)]
    for k in range(4): [ball((s * (2.6 - k * .15), -6.3 - k * .25, z + 23 - k * 4), .85, Go, 2) for s in (-1, 1)]
    for s in (-1, 1): box(s * 6.8 - 2.2, s * 6.8 + 2.2, -3, 3, z + 29.2, z + 30.4, Go, .3)
    H = V((.6, -1, z + 35.4)); ball(H, (5.2, 4.8, 5.4), Bk, 4); C1 = plain('#2c3a78', .5); cyl(H + V((0, 0, 2.6)), H + V((0, 0, 5)), 5.9, 6.3, C1, 36, .2); cyl(H + V((0, .2, 5)), H + V((0, .4, 8)), 6.6, 7.6, C1, 36, .5); ball(H + V((0, .4, 8)), (7.5, 7.2, 1.4), C1, 4)
    cyl(H + V((0, 0, 2.5)), H + V((0, 0, 3.7)), 6.2, 6.3, Go, 36, .1); ball(H + V((.4, -3.6, 2.4)), (5.8, 5, .8), plain('#0e1020', .12), 3); ball(H + V((.4, -6.8, 6.2)), (1.7, .7, 1.7), Go, 3)
    for x in (-1.7, 2.7): ball(H + V((x, -4.4, .4)), (1.35, .7, 1.35), glow('#ff5a4a' if hot else '#bfeaff', 2.6), 3); fig.mark(H + V((x, -5.2, .4)), dict(rows=['oo', 'oo'], pal=dict(o='ff6a5a' if hot else 'd8f6ff')))
    for x, l in ((-3, 3.4), (4, 3.4)): cyl(H + V((x * .3 + .5, -4.4, -2.6)), H + V((x, -5, -3.6)), 1, .3, plain('#dfe6f6', .7), 10)      # a moustache on nothing
    if hot and a < 3: cyl(V(hr) + V((-1, -1.6, .6)), V(hr) + V((-3.4, -1.8, .8)), 1., 1.1, Go, 14, .1); ball(V(hr) + V((.2, -1.9, .8)), 1.4, Go, 2)         # the whistle
    L = hl + V((0, -.8, -2)); K = plain('#28304a', .3, .6); ring(L + V((0, 0, .4)), 1.8, .35, K, 'Z').rotation_euler = (math.pi / 2, 0, 0); cyl(L + V((0, 0, -1.4)), L + V((0, 0, -2.6)), 1.2, 3, K, 20); cyl(L + V((0, 0, -2.6)), L + V((0, 0, -7.4)), 2.4, 2.4, glow('#ffd86a' if not hot else '#8ad0ff', 2.2), 20); cyl(L + V((0, 0, -7.4)), L + V((0, 0, -8.6)), 3, 3, K, 20, .2)
    for t in (.6, 2.2, 3.8, 5.3): cyl(L + V((cos(t) * 2.7, sin(t) * 2.7, -2.6)), L + V((cos(t) * 2.7, sin(t) * 2.7, -7.4)), .35, .35, K, 6)
    for k in range(6): t = rnd.random() * TAU; ball((cos(t) * 8 - sw, -3 + sin(t) * 5, 1 + rnd.random() * 5), (.6, .6, .9), glow('#8ac8ff', 1.6), 1)
    turned(-.22)


FIGS = dict(kettle=(66, 56, 33, 49, range(8), kettle), guest=(60, 62, 30, 56, range(8), guest), conductor=(56, 66, 28, 59, range(8), conductor))
