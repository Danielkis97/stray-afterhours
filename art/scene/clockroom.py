"""The room behind the dial, where Perpetua winds the clock: py art/scene/clockroom.py <out.png>  (1080 x 603, for raster.py)
Everything lies on a height map; the moon comes through the glass, a lantern stands on the floor."""
import sys
import numpy as np
from PIL import Image
W, H = 1080, 603; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); rnd = np.random.default_rng(13)
col = np.zeros((H, W, 3), np.float32); hgt = np.zeros((H, W), np.float32); glow = np.zeros((H, W, 3), np.float32); back = np.ones((H, W), np.float32)  # back: how much the moon reaches a place from behind
def blur(a, r):
    k = np.exp(-(np.arange(-int(r * 3) - 1, int(r * 3) + 2) / r) ** 2 / 2).astype(np.float32); k /= k.sum(); h = len(k) // 2
    for ax in (0, 1): p = np.pad(np.float32(a), [(h, h) if ax == i else (0, 0) for i in (0, 1)], 'edge'); a = sum(w * np.roll(p, -i, ax) for i, w in enumerate(k)); a = a[:H] if ax == 0 else a[:, :W]
    return a
def noise(s, k=1): return blur(rnd.random((H, W)).astype(np.float32), s) * s * 3.2 * k
C = lambda s: np.array([int(s[i:i + 2], 16) / 255. for i in (1, 3, 5)], np.float32) ** 2.2
def put(m, c, h=None, b=None):
    m = np.clip(m, 0, 1)[..., None]; col[:] = col * (1 - m) + np.asarray(c, np.float32) * m
    if h is not None: hgt[:] = np.where(m[..., 0] > .5, h, hgt)
    if b is not None: back[:] = back * (1 - m[..., 0]) + b * m[..., 0]
def edge(d, soft=1.): return np.clip(.5 - d / soft, 0, 1)
def shade(cx, cy, r, a=.5): col[:] *= (1 - a * np.clip(1 - np.hypot(X - cx, Y - cy) / r, 0, 1) ** 1.5)[..., None]
# The wall: big stones, darker to the corners.
row = np.floor(Y / 46); bx = (X + (row % 2) * 58) % 116; by = Y % 46; joint = np.minimum(np.minimum(bx, 116 - bx), np.minimum(by, 46 - by)); tone = np.sin(row * 12.9 + np.floor((X + (row % 2) * 58) / 116) * 78.2) * .5 + .5
put(np.ones((H, W)), C('#4a4668') * (.55 + .5 * tone[..., None]) * (.8 + .4 * noise(3)[..., None])); hgt[:] = np.clip(joint, 0, 5) * 1.1 + noise(4) * 3
col[:] *= (.35 + .65 * np.clip(joint / 3, 0, 1))[..., None]
# The dial from inside: milky glass, the moon behind it, its figures the wrong way round, thirteen of them.
DX, DY, R = 540, 262, 214; d = np.hypot(X - DX, Y - DY); ang = np.arctan2(Y - DY, X - DX)
put(edge(d - R - 30, 2), C('#7a5a34'), 18 + 10 * np.sqrt(np.clip(1 - ((d - R - 15) / 15) ** 2, 0, 1)))
for i in range(26): a = i / 26 * 2 * np.pi; q = np.hypot(X - DX - np.cos(a) * (R + 15), Y - DY - np.sin(a) * (R + 15)); put(edge(q - 5, 2), C('#c89a4a'), 30 + np.sqrt(np.clip(25 - q * q, 0, 25)))
glass = edge(d - R, 2); m = np.hypot(X - DX + 82, Y - DY + 74); moon = edge(m - 46, 3)
cl = np.clip((noise(20, 1.6) + noise(9, .5) - 1.05) * 1.6 + .5, 0, 1) * np.clip(1.3 - np.abs(Y - DY + 30) / 190, 0, 1); sky = C('#22406e') * (.5 + .5 * np.exp(-(m / 210) ** 2))[..., None] + C('#7ab8e0') * (np.exp(-(m / 88) ** 2) * .55)[..., None]; sky += cl[..., None] * C('#5a86b4') * .32
crater = np.zeros((H, W), np.float32)
for cx, cy, cr in ((-16, -12, 11), (14, 6, 14), (-6, 20, 8), (22, -20, 6), (-28, 8, 6)): crater = np.maximum(crater, edge(np.hypot(X - DX + 82 - cx, Y - DY + 74 - cy) - cr, 2))
sky = sky * (1 - moon[..., None]) + C('#fdfbe8') * moon[..., None] * (.86 - .4 * crater)[..., None]
put(glass, sky, 2, 3.); city = 0
for i in range(26):   # the city far below, seen through the glass
    x0 = 320 + i * 17.5; hh = 34 + 62 * abs(np.sin(i * 2.1 + .4)) * (.5 + .5 * abs(np.sin(i * .7))); b = (np.abs(X - x0) < 9) & (Y > DY + R - 52 - hh); city = np.maximum(city, b)
put(glass * city, C('#152a4a'), None, 1.6); win = (rnd.random((H // 9 + 1, W // 7 + 1)) > .72).repeat(9, 0).repeat(7, 1)[:H, :W] & (X % 7 > 3) & (Y % 9 > 4); put(glass * city * win * (Y > DY + 40), C('#ffd27a') * 1.5, None, 2.)
def iron(m, h=9): put(m, C('#2c2440'), h, .25)
for i in range(13):
    a = i / 13 * 2 * np.pi - np.pi / 2; u = (X - DX) * np.cos(a) + (Y - DY) * np.sin(a); v = -(X - DX) * np.sin(a) + (Y - DY) * np.cos(a)
    n = 1 + i % 3; bars = np.min([np.abs(v - (j - (n - 1) / 2) * 11) for j in range(n)], 0); iron(edge(np.maximum(bars - 2.8, np.abs(u - R + 34) - 19), 1.5) * glass)
    iron(edge(np.maximum(np.abs(v) - 1.6, -(u - 40)), 1.5) * edge(-(R - 62 - d) * -1, 1.5) * glass, 6)
for r, w in ((R - 6, 6), (R - 62, 3), (42, 4)): iron(edge(np.abs(d - r) - w, 1.5), 11)
def bar(x0, y0, x1, y1, w0, w1):
    L = np.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; u = (X - x0) * ux + (Y - y0) * uy; v = -(X - x0) * uy + (Y - y0) * ux; w = w0 + (w1 - w0) * np.clip(u / L, 0, 1); return np.maximum(np.abs(v) - w, np.maximum(-u, u - L)), v, w
for a, l, w in ((-np.pi / 2 - 2 * np.pi / 13, 118, 9), (-np.pi / 2, 176, 6)): q, _, _ = bar(DX - np.cos(a) * 30, DY - np.sin(a) * 30, DX + np.cos(a) * l, DY + np.sin(a) * l, w, 2.5); iron(edge(q, 1.5), 16)
# Wheels: plates with teeth, a rim, spokes, a hub. Those before the glass are dark with a bright rim, the others stand in the lantern light.
def wheel(cx, cy, r, teeth, spokes, c, z, turn=0., thick=.2, b=.3):
    shade(cx + 14, cy + 20, r * 1.35, .55); q = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx) + turn; t = np.clip(np.sin(a * teeth) * 2.2, -1, 1) * r * .055; out = q - r - t; hole = np.maximum(q - r * (1 - thick), -(q - r * .26))
    sp = np.min([np.abs(np.sin(a - i * np.pi / spokes)) * q for i in range(spokes)], 0); web = np.maximum(hole, -(sp - r * .075)); body = np.maximum(out, -web)
    m = edge(body, 1.5); bev = np.clip(np.minimum(-body, r * .07), 0, r * .07) * 1.5; put(m, C(c) * (.82 + .35 * noise(3)[..., None]), z + bev, b)
    ring = np.abs(q - r * (1 - thick / 2)); put(edge(ring - r * .018, 1.2) * m, C(c) * .4, z - 2); hub = q - r * .17; put(edge(hub, 1.5), C('#d8a850'), z + 8 + np.sqrt(np.clip((r * .17) ** 2 - q * q, 0, None)) * .8, b); put(edge(q - r * .05, 1.5), C('#241a2a'), z + 4)
    for i in range(spokes * 2): e = i / spokes * np.pi - turn; k = np.hypot(X - cx - np.cos(e) * r * (1 - thick / 2), Y - cy - np.sin(e) * r * (1 - thick / 2)); put(edge(k - r * .035, 1.2), C('#f0c870'), z + 8 + np.sqrt(np.clip((r * .035) ** 2 - k * k, 0, None)))
wheel(902, 118, 96, 26, 4, '#8a6236', 26, .2); wheel(1012, 262, 78, 20, 3, '#a87a3e', 40, .5); wheel(176, 92, 74, 20, 3, '#9a6a3a', 26, .1); wheel(66, 236, 108, 28, 4, '#8a5a34', 36, .35); wheel(214, 330, 62, 18, 3, '#b8863e', 52, .0)
wheel(842, 354, 72, 20, 3, '#9a7440', 48, .3); wheel(560, 262, 30, 12, 2, '#b8863e', 60, .1, .3)
# Two beams under the roof, chains with weights, the pendulum.
for y0, hh in ((0, 34), (34, 12)): put((Y >= y0) & (Y < y0 + hh), C('#5a3a2c') * (.5 + .6 * noise(2)[..., None] * (Y[..., None] < 34) + .3), 70 - np.abs(Y - y0 - hh / 2) * .5, .1); shade(540, 60, 700, .0)
for x0 in (118, 486, 640, 968):
    put((np.abs(X - x0) < 15) & (Y < 46), C('#3a3448'), 84, .1)
def chain(x0, y1, w=5):
    k = (Y % 15) / 15; put((np.abs(np.abs(X - x0) - w * .55 * np.sin(k * np.pi) ** .5) < 1.7) & (Y > 44) & (Y < y1), C('#c89a4a'), 60, .3)
for x0, y1, w, hh in ((318, 306, 19, 84), (352, 224, 15, 62), (764, 262, 19, 92)):
    chain(x0, y1); q = np.abs(X - x0); put((q < w) & (Y > y1) & (Y < y1 + hh), C('#b88a44') * (.75 + .35 * noise(2)[..., None]), 60 + np.sqrt(np.clip(w * w - q * q, 0, None)), .3)
    for yy in (y1 + 3, y1 + hh - 7): put((q < w + 3) & (np.abs(Y - yy) < 4), C('#f0c870'), 66 + np.sqrt(np.clip((w + 3) ** 2 - q * q, 0, None)), .3)
# The floor: boards running to the dial, the light of the window on them with the shadow of its bars.
F = 468; t = np.clip((Y - F) / (H - F), 0, 1); u = (X - DX) / (.55 + t * 1.15); bd = np.abs((u % 64) - 32); tn = np.sin(np.floor(u / 64) * 37.1) * .5 + .5; fl = Y >= F
put(fl, C('#6a4632') * (.5 + .45 * tn[..., None]) * (.75 + .5 * noise(2)[..., None]), np.clip(32 - bd, 0, 3) * 1.4 + 3, 0.); col[:] *= np.where(fl, .35 + .65 * np.clip((32 - bd) / 2.2, 0, 1), 1)[..., None]; put((Y > F - 7) & (Y < F + 1), C('#3a2630'), 20, .2)
pool = fl * edge(np.hypot(u + 10, (t - .36) * 330) - 172, 26); bars = np.min([np.abs(u + 10 - q) for q in (-104, -36, 36, 104)], 0); pool *= .35 + .65 * np.clip((bars - 5) / 5, 0, 1)
# Her stool, the big key, a lantern, and the clocks she never finished.
def box(x0, y0, x1, y1, c, z): put((X >= x0) & (X < x1) & (Y >= y0) & (Y < y1), C(c) * (.8 + .4 * noise(2)[..., None]), z + np.clip(np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)), 0, 5), .1)
def clock(cx, cy, r, c):
    shade(cx + 6, cy + 10, r * 1.7, .5); q = np.hypot(X - cx, Y - cy); put(edge(q - r, 1.5), C(c), 70 + np.sqrt(np.clip(r * r - q * q, 0, None)) * .4, .1); put(edge(q - r * .76, 1.5), C('#e8dcc0'), 72, .1)
    for a, l in ((rnd.random() * 6.28, .62), (rnd.random() * 6.28, .42)): k, _, _ = bar(cx, cy, cx + np.cos(a) * r * l, cy + np.sin(a) * r * l, 1.8, 1.4); put(edge(k, 1.2), C('#241a2a'), 72)
box(38, 474, 196, 566, '#5a3a2c', 60); box(46, 482, 188, 520, '#3a2630', 58); box(46, 526, 188, 560, '#3a2630', 58)
clock(74, 446, 30, '#b8863e'); clock(134, 452, 24, '#8a4a3a'); clock(178, 456, 19, '#4a7a80'); clock(90, 503, 15, '#8a8aa0'); clock(136, 543, 15, '#b8863e')
box(866, 500, 962, 516, '#8a5a3a', 70); [box(x0, 516, x0 + 11, 588, '#6a4230', 64) for x0 in (874, 943)]
k, v, w = bar(792, 584, 858, 420, 8, 8); shade(840, 560, 90, .5); put(edge(k, 1.5), C('#d8a850'), 76 + np.sqrt(np.clip(w * w - v * v, 0, None)), .1)
for cx, cy in ((843, 394), (886, 411)): q = np.hypot(X - cx, Y - cy); put(edge(np.abs(q - 21) - 7, 1.5), C('#e8b850'), 78 + np.sqrt(np.clip(49 - (q - 21) ** 2, 0, None)), .1)
LX, LY = 1012, 520; shade(LX, 580, 90, .5); box(LX - 24, LY - 40, LX + 24, LY + 52, '#3a3040', 74); lit = (np.abs(X - LX) < 17) & (np.abs(Y - LY) < 28); put(lit, C('#ffcf6a') * 2.6, 70, .1); box(LX - 30, LY - 50, LX + 30, LY - 38, '#5a4a50', 78); put(edge(np.abs(np.hypot(X - LX, (Y - LY + 52) * 1.1) - 18) - 2.5, 1.5) * (Y < LY - 50), C('#8a7a70'), 78)
put((np.abs(X - LX) < 2) & (np.abs(Y - LY) < 28), C('#3a3040'), 74)
# Light: the lantern from the lower right, warm; the moon through the glass on the edges of what stands before it, cold.
gy, gx = np.gradient(blur(hgt, .9)); n = np.stack([-gx, -gy, np.full_like(gx, 1.15)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
def lamp(lx, ly, lz, c, p, r): L = np.stack([lx - X, ly - Y, np.full_like(X, lz)], -1); q = np.linalg.norm(L, axis=-1); return (np.clip((n * L).sum(-1) / q, 0, 1) * p / (1 + (q / r) ** 2))[..., None] * C(c)
light = C('#4a4a8a') * (.17 + .12 * n[..., 1:2] * -1) + lamp(LX - 40, LY - 40, 120, '#ffa050', 1.7, 230) + lamp(60, 640, 160, '#ff7a3a', .5, 230) + lamp(DX, DY, 60, '#7ab8ff', 1.5, 230) + lamp(DX - 60, DY - 60, 300, '#6a98e8', .3, 400)
a = col * light; a += col * np.clip(back - 1, 0, 3)[..., None] * .3; a = np.where((glass > .5)[..., None] & (back > 2.5)[..., None], col * 1.1, a); a += pool[..., None] * col * C('#8ac4ff') * 2.6; a = np.where(lit[..., None], col, a)
halo = np.exp(-(np.hypot(X - LX, Y - LY) / 130) ** 2)[..., None] * C('#ff9a42') * .2 + np.exp(-(np.hypot(X - DX, Y - DY) / 300) ** 2)[..., None] * C('#5a9ae0') * .1
ray = np.clip(1 - np.abs((X - DX + 20) - (Y - DY) * -.25) / 190, 0, 1) * np.clip((Y - DY + 120) / 200, 0, 1) * (Y < F + 60) * (.6 + .4 * np.sin((X + Y * .25) * .05)); a += halo + (ray * .035)[..., None] * C('#a8dcff')
a = a / (1 + a * .4); a = np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - .055); g = a @ np.array([.3, .59, .11], np.float32); a = g[..., None] + (a - g[..., None]) * 1.18
Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).save(sys.argv[1])
