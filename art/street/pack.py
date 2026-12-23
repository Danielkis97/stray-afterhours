"""Turns the raw renders in art/street/cache into the game atlas (plain Python with numpy, outside Blender).

    py art/street/pack.py

Writes src/night/gfx/street/atlas.png, glow.png and atlas.json, plus cache/sheet.png to look at.
"""
import ast, glob, hashlib, json, math, multiprocessing, os, re, struct, sys, zlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache'); OUT = os.environ.get('STREET_OUT') or os.path.join(HERE, '..', '..', 'src', 'night', 'gfx', 'street')
INK = np.array([0x14, 0x11, 0x1f], float); KZ = 1 / math.tan(math.radians(50))    # screen pixels per unit of height, like kit.py
TUNE = dict(m_pound=dict(phase=(0, 0)), m_bars=dict(phase=(0, 0)), tree=dict(colors=18, sharp=.35, dark=.5), bush=dict(colors=16, sharp=.4), lamp=dict(reach=9), neon=dict(reach=10), roof_mast=dict(reach=8), billboard=dict(colors=32), gate=dict(colors=40), merchant=dict(colors=40), workshop=dict(colors=34),
            lookout=dict(colors=32, reach=24), radio=dict(colors=32, reach=20), mortar=dict(reach=25), stash=dict(colors=32, reach=26), shrine=dict(colors=30), ufo=dict(dark=0), chest=dict(dark=0), boat=dict(dark=0),
            truck=dict(colors=40), claw=dict(colors=40), dealer=dict(colors=30), atm=dict(reach=22), chute=dict(dark=0), **{k: dict(dark=0, colors=24) for k in ('tub', 'clowncar', 'cow', 'scooter', 'fridge', 'disco', 'coffin', 'cardbox')},
            **{'f_' + k: dict(dark=0, outline=False, colors=20, phase=(0, 0)) for k in ('win', 'pan', 'box', 'ac', 'shut', 'door', 'gar', 'shop', 'sdoor', 'awn', 'cor', 'esc', 'pipe')})


def raw(path):
    with open(path, 'rb') as f: w, h = np.fromfile(f, np.int32, 2); a = np.fromfile(f, np.float32)
    return a.reshape(h, w, 4)[::-1].astype(float)


# --- down to game pixels -------------------------------------------------------------------------------------------
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)


def area(a, w, h):
    """Exact area average down to w x h (the height is not an integer factor because of the camera stretch)."""
    H, W = a.shape[:2]; a = a.reshape(H, W, -1)
    c = np.concatenate([np.zeros((1, W, a.shape[2])), np.cumsum(a, 0)], 0); e = np.linspace(0, H, h + 1); i = np.minimum(e.astype(int), H - 1); f = (e - i)[:, None, None]
    ce = c[i] * (1 - f) + c[i + 1] * f; r = np.diff(ce, axis=0) / (H / h)
    return r.reshape(h, w, W // w, -1).mean(2)


def boxed(a, r):
    """Mean over a square of 2r + 1, edges clipped."""
    for ax in (0, 1):
        n = a.shape[ax]; c = np.concatenate([np.zeros_like(np.take(a, [0], ax)), np.cumsum(a, ax)], ax); i = np.arange(n); hi, lo = np.minimum(i + r + 1, n), np.maximum(i - r, 0)
        a = (np.take(c, hi, ax) - np.take(c, lo, ax)) / (hi - lo).reshape([-1 if k == ax else 1 for k in range(a.ndim)])
    return a


def grid(a, w, h, n, dx=0., dy=0.):
    """The render on n x n samples per game pixel, the grid moved by a fraction of a pixel."""
    for ax, m, d in ((0, h, dy), (1, w, dx)):
        N = a.shape[ax]; e = np.clip((np.arange(m * n + 1) / n + d) * N / m, 0, N); c = np.concatenate([np.zeros_like(np.take(a, [0], ax)), np.cumsum(a, ax)], ax)
        i = np.minimum(e.astype(int), N - 1); s = [1] * a.ndim; s[ax] = -1; f = (e - i).reshape(s); v = np.take(c, i, ax) * (1 - f) + np.take(c, i + 1, ax) * f
        a = np.diff(v, axis=ax) / (N / m / n)
    return a


def block(a, w, h, n): return a.reshape(h, n, w, n, -1).transpose(0, 2, 1, 3, 4).reshape(h, w, n * n, -1)


M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]])
AB = np.array([1, 1.45, 1.45])    # hue counts more than lightness: that is what tells small things apart


def linear(c): c = np.clip(c, 0, 1); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lab(c): return np.cbrt(np.maximum(linear(c) @ M1.T, 0)) @ M2.T * AB
def unlab(l): return srgb(((l / AB) @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)


def tones(px, k, apart):
    """The palette of the full-size render: k-means, started from the colours that lie furthest apart, so that a red eye or a brass knob gets a tone of its own."""
    rs = np.random.RandomState(1); px = px[rs.permutation(len(px))[:7000]]; c = px.mean(0)[None]; d = ((px - c) ** 2).sum(1)
    while len(c) < min(k + 8, len(px)): c = np.vstack([c, px[np.argmax(d)]]); d = np.minimum(d, ((px - c[-1]) ** 2).sum(1))
    for _ in range(14):
        l = ((px[:, None] - c[None]) ** 2).sum(2).argmin(1); n = np.bincount(l, minlength=len(c)); c = np.array([px[l == i].mean(0) if n[i] else c[i] for i in range(len(c))])
    c, n = c[n > 2], n[n > 2].astype(float)
    while len(c) > 2:    # tones that nobody can tell apart become one
        D = ((c[:, None] - c[None]) ** 2).sum(2) ** .5 + np.eye(len(c)) * 9; i, j = divmod(D.argmin(), len(c))
        if D[i, j] > apart and len(c) <= k: break
        c[i] = (c[i] * n[i] + c[j] * n[j]) / (n[i] + n[j]); n[i] += n[j]; c = np.delete(c, j, 0); n = np.delete(n, j)
    return c


def even(a, m, r, eps):
    """Takes the mottling out of a surface and leaves its edges alone (a guided filter)."""
    k = np.maximum(boxed(m, r), .02); f = lambda x: boxed(x * m, r) / k; u = f(a); v = np.maximum(f(a * a) - u * u, 0); q = v / (v + eps ** 2); return f(q) * a + f(u - q * u)


def around(a, fill):
    """The eight neighbours of every pixel; the first four share an edge with it."""
    p = np.pad(a, 1, constant_values=fill); h, w = a.shape
    return np.stack([p[1 + y:1 + y + h, 1 + x:1 + x + w] for y, x in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1))])


def outline_of(solid): return around(solid, False)[:4].any(0) & ~solid


def silhouette(cov):
    """Which pixels belong to the thing: half covered, thin poles and wires kept whole, no crumbs and no nicks along the edge."""
    # Half covered pixels ask along the edge they lie on, so that a straight edge stays straight.
    q = np.pad(cov, 3); H = np.stack([q[3:-3, 3 + i:q.shape[1] - 3 + i] for i in range(-3, 4)]); V = np.stack([q[3 + i:q.shape[0] - 3 + i, 3:-3] for i in range(-3, 4)])
    along = np.where(H.var(0) < V.var(0), H.mean(0), V.mean(0)); flat = np.minimum(H.var(0), V.var(0)) < .03; s = np.where(flat & (np.abs(cov - .5) < .3), along, cov) > .5; p = np.pad(cov, 1)
    for a, b in ((p[1:-1, :-2], p[1:-1, 2:]), (p[:-2, 1:-1], p[2:, 1:-1])):    # a pole between two columns belongs to one of them
        s |= (cov > .27) & (a < .5) & (b < .5) & (cov >= a) & (cov > b) & (np.minimum(a, b) < .12) & (a + b + cov > .62)
    for _ in range(2):
        n = around(s, False); e = n[:4].sum(0); s = s & ~((e <= 1) & (n.sum(0) <= 2) & (cov < .66)) | ((e >= 3) & (cov > .22))
    return s


def pixelate(beauty, emit, shadow, w, h, colors=40, sat=1.12, outline=True, sharp=.5, reach=None, anchor=(0, 0), dark=1., apart=.035, calm=1., keep=1.6, phase=None, n=6, smooth=.02, alone=.0065, bare=None):
    """The full-size render as pixel art. Every game pixel gets one tone of the picture's palette: the one most of its area agrees on, with small
    things that stand out counting for more than the ground they lie on. Nothing is averaged across an edge, so there are no half-tones."""
    if phase is None: phase = best_phase(beauty, w, h)
    dx, dy = phase; b = grid(beauty, w, h, n, dx, dy); al = b[..., 3]; cov = area(al[..., None], w, h)[..., 0]; solid = silhouette(cov)
    col = srgb(b[..., :3] / np.maximum(al, .02)[..., None]); m = (al > .5)[..., None].astype(float); r = n + n // 2
    avg = boxed(col * m, r) / np.maximum(boxed(m, r), .02); dev = np.abs(lab(col)[..., 0] - lab(avg)[..., 0])
    # Where everything is restless (leaves, gravel) nothing stands out; a line on a calm wall does.
    busy = boxed(dev[..., None] * m, 3 * n) / np.maximum(boxed(m, 3 * n), .02); stand = np.clip((dev / (.035 + 1.6 * busy[..., 0]) - .6) / 1.2, 0, 1.4); sharp = sharp * np.clip(1.5 - busy / .07, .15, 1)
    # A little local contrast, more colour, and shadows that lean violet like the painted city.
    col = col + (col - avg) * sharp; g = col @ np.array([.3, .59, .11]); col = g[..., None] + (col - g[..., None]) * sat
    t = np.clip((.3 - g) / .3, 0, 1)[..., None] * .35; col = np.clip(col * (1 - t) + t * np.array([.085, .07, .15]), 0, 1)
    out = np.zeros((h, w, 4)); eo = np.zeros((h, w, 4))
    if solid.any():
        L = even(lab(col), m, 2 * n, smooth) if smooth else lab(col); pal = tones(L[al > .8] if (al > .8).any() else L[al > .1], colors, apart); k = len(pal)
        u = (np.arange(n) + .5) / n * 2 - 1; mid = np.exp(-(u[:, None] ** 2 + u[None] ** 2) * .55).reshape(-1)
        S = block(L, w, h, n)[solid]; W = block((al * (1 + keep * stand))[..., None], w, h, n)[solid][..., 0] * mid + 1e-6; T = .13 ** 2
        D = np.zeros((len(S), k))
        for i in range(k): D[:, i] = (np.minimum(((S - pal[i]) ** 2).sum(2), T) * W).sum(1) / W.sum(1)
        lb = np.full((h, w), -1); lb[solid] = D.argmin(1); yy, xx = np.nonzero(solid); wt = np.array([1, 1, 1, 1, .6, .6, .6, .6])
        for it in range(6):    # calm surfaces: a lone pixel joins its neighbours unless the render insists on it
            for q in range(4):
                N = around(lb, -1)[:, solid]; c = D.copy()
                for j in range(8): ok = N[j] >= 0; c[ok] += .0006 * calm * wt[j]; c[ok, N[j][ok]] -= .0006 * calm * wt[j]
                f = (yy % 2) * 2 + xx % 2 == q; lb[yy[f], xx[f]] = c[f].argmin(1)
        N = around(lb, -1)[:, solid]; me = lb[solid]; far = ((pal[:, None] - pal[None]) ** 2).sum(2) > .055 ** 2; kin = ((N >= 0) & ~far[me, N]).any(0); c = np.where((N[:, :, None] == np.arange(k)).any(0), D, 9.)    # orphans join the neighbour that suits them best
        q = ~kin & (N >= 0).any(0) & (c.min(1) - D[np.arange(len(me)), me] < alone); lb[yy[q], xx[q]] = c[q].argmin(1)
        out[solid, :3] = unlab(pal[lb[solid]]) * 255; out[solid, 3] = 255
        # What shines by itself: pixels whose tone comes from a glowing part of the render.
        e = grid(emit, w, h, n, dx, dy)[..., :3] / np.maximum(al, .3)[..., None]; E = block(e, w, h, n)[solid]; near = ((S - pal[lb[solid]][:, None]) ** 2).sum(2) < .1 ** 2; W2 = W * (near + .02); W2 /= W2.sum(1)[:, None]
        B = block(b[..., :3] / np.maximum(al, .3)[..., None], w, h, n)[solid]; on = (W2 * ((E.max(2) > .12) & (E.max(2) > .4 * B.max(2)))).sum(1) > .5; ec = (E * W2[..., None]).sum(1); eo[yy[on], xx[on], :3] = srgb(ec[on]) * 255; eo[yy[on], xx[on], 3] = 255
        for i in range(k):    # one tone, one light
            q = on & (lb[solid] == i)
            if q.any() and eo[yy[q], xx[q], :3].std(0).max() < 26: eo[yy[q], xx[q], :3] = eo[yy[q], xx[q], :3].mean(0)
    if outline:
        ring = outline_of(solid)
        if bare:    # (ground colour, rows above the anchor): a mound of sand or snow at the foot melts into the ground instead of getting a dark edge
            t = lab(out[..., :3] / 255) - lab(np.array(rgb8(bare[0])) / 255.); soil = solid & (np.hypot(t[..., 1], t[..., 2]) < .045) & (np.abs(t[..., 0]) < .22) & (np.arange(h)[:, None] >= anchor[1] - bare[1])
            ring &= (around(solid & ~soil, False)[:4]).any(0)
        out[ring, :3] = INK; out[ring, 3] = 255
    if shadow is not None:
        s = area(shadow[..., None], w, h)[..., 0] * dark; s = boxed(s[..., None], 1)[..., 0]
        if reach:    # a thin pole: only the shadow at its foot
            yy, xx = np.mgrid[0:h, 0:w]; s = np.where(((xx - anchor[0]) / reach) ** 2 + ((yy - anchor[1]) / (reach * .5)) ** 2 < 1, s, 0)
        free = out[..., 3] == 0
        for th, a in ((.16, 0x40), (.34, 0x70), (.55, 0x98)):
            m = s > th; c = around(m, False).sum(0); m = (m & (c > 2)) | (c > 5); m &= free; out[m, :3] = (5, 6, 12); out[m, 3] = a
    return np.clip(np.round(out), 0, 255).astype(np.uint8), np.clip(np.round(eo), 0, 255).astype(np.uint8)


def best_phase(beauty, w, h, n=6):
    """Moves the pixel grid by up to a third of a pixel to where edges fall between pixels instead of through them."""
    al = beauty[..., 3:4]; a = np.concatenate([srgb(beauty[..., :3] / np.maximum(al, .02)) * al, al], 2); b = grid(a, w, h, n); p = np.pad(b, ((2, 2), (2, 2), (0, 0))); best = None
    for y in range(-2, 3):
        for x in range(-2, 3):
            q = block(p[2 + y:2 + y + h * n, 2 + x:2 + x + w * n], w, h, n); v = q.var(2).sum() * (1 + .004 * (abs(x) + abs(y)))
            if best is None or v < best[0]: best = (v, x / n, y / n)
    return best[1:]


# --- letters -------------------------------------------------------------------------------------------------------
# Nothing written is modelled: signs are stamped on whole pixels after the shrinking. The small font is the game's own (gfx/font.ts).
def _small():
    t = open(os.path.join(HERE, '..', '..', 'src', 'night', 'gfx', 'font.ts'), encoding='utf8').read(); t = t[t.index('GLYPHS'):t.index('};')]; g = {}
    for a, b, c in re.findall(r'(?:"((?:\\.|[^"\\])+)"|\b([A-Z0-9])): "([01]{15})"', t): g[(a or b).replace('\\', '')] = [c[i:i + 3].replace('1', '#').replace('0', '.') for i in range(0, 15, 3)]
    g[' '] = ['..'] * 5
    for k in '.!:': g[k] = [r[1] for r in g[k]]
    return g


def _font(rows, *lines):
    """Glyphs drawn side by side: one line of characters, then the rows of the picture, a space between two glyphs."""
    g = {}
    for i in range(0, len(lines), rows + 1):
        cols = [l.split() for l in lines[i + 1:i + 1 + rows]]
        for k, ch in enumerate(lines[i].split()): g[ch] = [c[k] for c in cols]
    g[' '] = ['...'] * rows; return g


BOLD = _font(7,
    ' A     B     C     D     E     F     G     H     I   J     K     L     M ',
    '.###. ####. .#### ####. ##### ##### .#### ##.## ### ...## ##.## ##... #...#',
    '##.## ##.## ##... ##.## ##... ##... ##... ##.## .#. ...## ##.## ##... ##.##',
    '##.## ##.## ##... ##.## ##... ##... ##... ##.## .#. ...## ####. ##... #####',
    '##### ####. ##... ##.## ####. ####. ##.## ##### .#. ...## ###.. ##... #####',
    '##.## ##.## ##... ##.## ##... ##... ##.## ##.## .#. ##.## ####. ##... #.#.#',
    '##.## ##.## ##... ##.## ##... ##... ##.## ##.## .#. ##.## ##.## ##... #...#',
    '##.## ####. .#### ####. ##### ##... .#### ##.## ### .###. ##.## ##### #...#',
    ' N     O     P     Q     R     S     T     U     V     W     X     Y     Z ',
    '##..# .###. ####. .###. ####. .#### ###### ##.## ##.## #...# ##.## ##..## #####',
    '##..# ##.## ##.## ##.## ##.## ##... ###### ##.## ##.## #...# ##.## ##..## ...##',
    '###.# ##.## ##.## ##.## ##.## ##... ..##.. ##.## ##.## #.#.# .###. ##..## ..##.',
    '##### ##.## ####. ##.## ####. .###. ..##.. ##.## ##.## ##### .###. .####. .##..',
    '#.### ##.## ##... ##.## ##.## ...## ..##.. ##.## ##.## ##### .###. ..##.. ##...',
    '#..## ##.## ##... ##.## ##.## ...## ..##.. ##.## .###. ##.## ##.## ..##.. ##...',
    '#..## .###. ##... .#### ##.## ####. ..##.. .###. ..#.. #...# ##.## ..##.. #####',
    ' 0     1    2     3     4     5     6     7     8     9    !   .   $ ',
    '.###. .##. .###. ####. ##.## ##### .###. ##### .###. .###. ## .. ..#..',
    '##.## ###. ##.## ...## ##.## ##... ##... ...## ##.## ##.## ## .. .####',
    '##.## .##. ...## ...## ##.## ####. ##... ..##. ##.## ##.## ## .. #.#..',
    '##.## .##. ..##. .###. ##### ...## ####. ..##. .###. .#### ## .. .###.',
    '##.## .##. .##.. ...## ...## ...## ##.## .##.. ##.## ...## .. .. ..#.#',
    '##.## .##. ##... ...## ...## ##.## ##.## .##.. ##.## ...## ## ## ####.',
    '.###. #### ##### ####. ...## .###. .###. .##.. .###. .###. ## ## ..#..')
# Spray paint: fat, a little uneven, only the letters the writers use.
TAG = _font(10,
    '   S        T        R        A        Y        N       I     E',
    '..#####. ######## ######.. ..####.. ##....## ##...### ##### #######',
    '.####### ######## #######. .######. ###..### ###..### ##### #######',
    '###..... ######## ###..### .######. ###..### ####.### .###. ###....',
    '####.... ..####.. ###..### ###..### .######. ####.### .###. ###....',
    '.######. ..####.. #######. ###..### .######. ######## .###. ######.',
    '..###### ..####.. ######.. ######## ..####.. ######## .###. ######.',
    '.....### ..###... ###.###. ######## ..####.. ###.#### .###. ###....',
    '##...### ..###... ###..### ###..### ..###... ###.#### .###. ###....',
    '#######. ..###... ###..### ###..### ..###... ###..### ##### #######',
    '.#####.. ..###... ###..### ###..### ..###... ###...## ##### #######')
# Little pictures, one letter per colour ('.' stays as it is).
ICON = dict(
    paw=['..#.#..', '#.#.#.#', '#.....#', '..###..', '.#####.', '.##.##.'],
    bigpaw=['..##.##..', '..##.##..', '##.....##', '##.###.##', '..#####..', '.#######.', '.#######.', '..##.##..'],
    heart=['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
    fish=['..####..#', '.######.#', '#o#######', '.######.#', '..####..#'],
    leaf=['.....##', '..####.', '.##o##.', '##o###.', '#o###..', 'o......'],
    cup=['#.###.#', '#######', '#.###.#', '..###..', '...#...', '.#####.'],
    hazard=['....#....', '...###...', '...#k#...', '..##k##..', '..##k##..', '.#######.', '.###k###.', '#########'],
    drop=['..#..', '.###.', '.###.', '#o###', '#o###', '.###.'],
    bone=['##...##', '#######', '##...##'],
    star=['..#..', '..#..', '#####', '.###.', '.#.#.'],
    coin=['.###.', '#o###', '#o###', '#o###', '.###.'],
    skull=['.###.', '#k#k#', '#####', '.###.', '.#.#.'],
    moon=['.###.', '##...', '##...', '##...', '.###.'],
    bolt=['..##.', '.##..', '####.', '.##..', '##...'],
    eye=['.###.', '#kko#', '#kkk#', '.###.'],
    taco=['...####..', '.#o#o##..', '.#######.', '#########', '#########'],
    bones=['..#.#.#..', '#o######.', '..#.#.#..'],
    crown=['#.#.#', '#.#.#', '#####', '#####', '.....'],
)


def rgb8(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def written(text, font, own=()):
    """The word as rows of a picture. {name} puts a little picture between the letters; those in own keep a colour of their own."""
    parts = []
    for t in re.findall(r'\{\w+\}|.', text.upper()): parts.append([q.replace('#', chr(0xE000 + list(own).index(t[1:-1].lower()))) if t[1:-1].lower() in own else q for q in ICON[t[1:-1].lower()]] if t[0] == '{' else font.get(t) or font['X'])
    H = max(map(len, parts)); rows = [''] * H
    for i, g in enumerate(parts):
        top = (H - len(g) + 1) // 2
        for y in range(H): rows[y] += ('.' if i else '') + (g[y - top] if 0 <= y - top < len(g) else '.' * len(g[0]))
    return rows


def stamp(spr, em, m, at, text='', font='bold', face='#fff2d8', foot=None, edge=None, shade=None, glow=None, plate=None, pad=(2, 1), rim=None, lit=0, move=(0, 0), ink='#1a1424', light='#ffffff', rows=None, colors=None, tint=None):
    """Writes on a sprite. at: the middle of the word in the model's own units; face / foot: colour of the upper / lower rows; edge: a line all round;
    shade: only below and to the right; plate: a board behind it with a rim (rim lit above, dark below); glow: the letters shine (0..1), lit: the board shines too;
    rows + colors: a picture of its own instead of a word."""
    H, W = spr.shape[:2]; tint = tint or {}; colors = {**(colors or {}), **{chr(0xE000 + i): c for i, c in enumerate(tint.values())}}; r = rows or written(text, SMALL if font == 'small' else TAG if font == 'tag' else BOLD, tuple(tint)); h, w = len(r), len(r[0])
    x0 = int(np.floor(m['ax'] + at[0] - w / 2 + .5)) + move[0]; y0 = int(np.floor(m['ay'] - at[1] - at[2] * KZ - h / 2 + .5)) + move[1]; on = np.zeros((H + 8, W + 8), bool); hue = {}
    for y in range(h):
        for x in range(w):
            c = r[y][x]
            if c != '.' and 0 <= y0 + y < H and 0 <= x0 + x < W: on[y0 + y + 4, x0 + x + 4] = True; hue[y0 + y, x0 + x] = rgb8(colors.get(c) or (ink if c == 'k' else light if c == 'o' else foot if foot and y >= h * .55 else face))
    def fill(mask, c): mask = mask[4:-4, 4:-4]; spr[mask] = (*rgb8(c), 255); em[mask] = 0
    if plate:
        a, b = pad; q = np.zeros_like(on); q[y0 - b + 4:y0 + h + b + 4, x0 - a + 4:x0 + w + a + 4] = True; fill(q, plate)
        if lit: em[q[4:-4, 4:-4]] = (*[int(v * lit) for v in rgb8(plate)], 255)
        if rim:
            up, down = rim if isinstance(rim, tuple) else (rim, rim); o = around(q, False)[:4].any(0) & ~q; top = np.roll(q, -1, 0) | np.roll(q, -1, 1); fill(o, down); fill(o & top, up)
    if edge: fill(around(on, False).any(0) & ~on, edge)
    if shade: fill((np.roll(on, 1, 0) | np.roll(np.roll(on, 1, 0), 1, 1)) & ~on, shade)
    for (y, x), c in hue.items():
        spr[y, x] = (*c, 255); em[y, x] = (*[int(round(v * glow)) for v in c], 255) if glow else 0

SMALL = _small()
CREAM = dict(face='#fff2d8', foot='#e4cc9c'); PAPER = dict(p='#f8eed8', q='#c8b494', R='#ff4a4a', k='#6a5a62', o='#ffffff', h='#ff3a5a', a='#f0943a', g='#ffc02e', n='#7a86b0', b='#3a9ad8', B='#34308a', s='#ffe27a')
NOTICE = [    # what is pinned to the board: a lost cat, a reward, one that has been found, fish on Friday, a paper torn away, a concert at night
    ['ppppRpppp', 'ppapppapp', 'ppaaaaapp', 'ppakakapp', 'ppaaaaapp', 'ppppppppp', 'pkkkkkkkp', 'pkkkkpppp', 'qqqqqqqqq'],
    ['ppppRpppp', 'pppgggppp', 'ppgogggpp', 'ppgogggpp', 'pppgggppp', 'ppppppppp', 'pkkkkkkkp', 'ppkkkkkpp', 'qqqqqqqqq'],
    ['ppppRpppp', 'ppnpppnpp', 'ppnnnnnpp', 'ppnknknpp', 'pphhnhhpp', 'phhhhhhhp', 'pphhhhhpp', 'ppphhhppp', 'qqqqhqqqq'],
    ['ppppRpppp', 'ppppppppp', 'pppbbbpbp', 'ppbobbbbp', 'pppbbbpbp', 'ppppppppp', 'pkkkkkkkp', 'pkkkkkppp', 'qqqqqqqqq'],
    ['ppppRpppp', 'ppppppppp', 'pkkkkkkkp', 'pkkkppppp', 'pppp.pppp', 'pp.q..qpp', 'q......q.', '.........', '.........'],
    ['BBBBRBBBB', 'BBBBsBBBB', 'BBBBsBBBB', 'BBsssssBB', 'BBBsssBBB', 'BBBsBsBBB', 'BBBBBBBBB', 'BooooooB'+'B', 'BBBBBBBBB']]
PEEL = dict(rows=['.....w', '....wc', '...wcc', '..wccc', '.wcccc', 'wccccc'], colors=dict(w='#ffffff', c='#b8a888'))    # the corner of a poster that has come loose
# The small ones, set by hand: a stray asleep, a mouse, the stone cat, and what lies about.
ASLEEP = ['.a...a.........', '.aa.aa..hhhh...', '.hhhhh.haaaaaa.', '.akaka.aadaadaa', '.aallaaaadaadaa', '..alaaaaaaaaaad', '.dddddddaaaaadd', 'dddddddddddaadd', '.dddddddddddd..']
FUR = dict(red=dict(a='#f0a050', h='#ffc884', d='#b8602a', l='#fff0d8', k='#4a2418'), grey=dict(a='#8a90b0', h='#b8bed8', d='#565c80', l='#e4e8f6', k='#26263c'), black=dict(a='#4a4668', h='#726e96', d='#2c2842', l='#d8d4ec', k='#0c0a16'))
MOUSE = dict(rows=['pp.pp....', 'pgggp....', 'gkgkggg..', 'ggpghhgg.', '.gggggggp', '..g.g.gpp'], colors=dict(g='#b0acc2', h='#d4d0e2', p='#ffa0b4', k='#1a1424'), edge='#14111f')
STONECAT = dict(rows=['s.....d', 'ss...sd', 'shhhssd', 'shhhssd', 'skhhksd', 'sshpssd', '.sssdd.', '.hssd..', 'shhsssd', 'shhsssd', 'shhsssd', 'ssdsdsd'], colors=dict(h='#eef0fa', s='#c0c6dc', d='#8088a8', k='#2a2e48', p='#9aa0bc'), edge='#14111f')
WHEEL = dict(rows=['.oos.', 'ookss', 'okkks', 'osksd', '.sdd.'], colors=dict(o='#fffaf0', s='#e8d8b8', d='#a8906c', k='#3a3044'), edge='#2a1c20')
CANS = dict(k='#141226', l='#bfe6ff', A='#ff9a8a', a='#f0402e', B='#fff0a0', b='#ffc02e', C='#b8ffb0', c='#3fc860', D='#a8e4ff', d='#2f90f0', E='#ffd0ea', e='#ff5ab0', F='#ffffff', f='#c8d0e4')


def shelves(v):
    """Three shelves of four cans, two pixels each. One slot is empty: that can lies in the tray below."""
    out = []
    for j in range(3):
        row = [('kk' if (i, j) == ((v + 1) % 4, 1) else 'AaBbCcDdEeFf'[((i * 5 + j * 2 + v) % 6) * 2:][:2]) for i in range(4)]; out += ['k'.join(row)] * 2 + ['k'.join(c[1] * 2 for c in row)] + (['l' * 11] if j < 2 else [])
    return out


DRINK = [('COLA', '#5c0c18', '#fff0e0'), ('H2O', '#0c2460', '#e8f6ff'), ('KOFI', '#5a2c08', '#fff4d0')]


def bloom(c, low, eye='#ffc02e'): return dict(rows=['.c.', 'cyc', '.l.'], colors=dict(c=c, l=low, y=eye))


BLOOMS = [bloom('#ff8ac0', '#d84a8c'), bloom('#ffe27a', '#e0a030', '#c8501c'), bloom('#ffffff', '#b8b8dc'), bloom('#d0a0ff', '#8c58d0')]
BEDS = {**{f'planter:{v}': [dict(at=(x, 1.4, z), **BLOOMS[(i * 3 + v) % 4]) for i, (x, z) in enumerate(((-9.4, 14.8), (-5.4, 11.6), (-1.4, 15.8), (2.6, 11.8), (6.6, 15), (10, 11.4)))] for v in range(4)},
        **{f'bush:{v}': [dict(at=(x, .4, z), **BLOOMS[(i + v) % 3]) for i, (x, z) in enumerate(((-5, 5.4), (-.4, 9.4), (4.6, 6.4), (.4, 3.4)))] for v in (0, 3)}}


def pile(*what):
    """Three round things in a tray, one lying on two others. Each: (light, colour, dark, stem)."""
    out = [['.'] * 9 for _ in range(7)]; cols = {}
    for n, ((x, y), c) in enumerate(zip(((3, 0), (0, 3), (5, 3)), what)):
        for j, r in enumerate(('.ss.', 'aHaa', 'aaad', '.dd.') if c[3] else ('.aa.', 'aHaa', 'aaad', '.dd.')):
            for i, q in enumerate(r):
                if q != '.': k = 'Hads'.index(q); out[y + j][x + i] = chr(0xE100 + n * 4 + k); cols[out[y + j][x + i]] = c[k]
    return dict(rows=[''.join(r) for r in out], colors=cols, edge='#1c1216')


def fishes(c, l, d):
    """One big fish on crushed ice."""
    return dict(rows=['wwwwwwwww', 'wwwaaawwa', 'wHHHHawaa', 'akaaaaaai', 'waaaaaiaa', 'iwdddiwwd', 'wiwwiwwiw'], colors=dict(a=c, H=l, d=d, w='#e6f6ff', i='#a4c8e4', k='#1a1424'), edge='#1c1216')


def bottles(*c):
    """Two round flasks side by side, each with a cork and its own light."""
    return [dict(at=(0, 0, 0), rows=['.ww.', '.nn.', 'nhcc', 'chcc', 'cccc', '.dd.'], colors=dict(w='#d8a868', n=l, h='#ffffff', c=q, d=k), glow=.9, edge='#1c1216') for q, l, k in c]


APPLE = ('#ffc0a8', '#f0402e', '#a81c24', None); GREEN = ('#e8ffa8', '#86d03c', '#4a8a28', None); ORANGE = ('#fff0b0', '#ffa42a', '#c8641a', None)
BUN = [('#ffffff', '#f6e4c4', '#c0a078', None), ('#ffe8a8', '#f0b050', '#b87028', None), ('#ffc89a', '#d8783a', '#8a4420', None)]
TRAY = (-10.6, -.1, 10.4)
GOODS = {'stall:0': [dict(at=(TRAY[0], 2.6, 15.4), **pile(APPLE, APPLE, APPLE)), dict(at=(TRAY[1], 2.6, 15.4), **pile(ORANGE, ORANGE, ORANGE)), dict(at=(TRAY[2] - 2, 2.6, 15.4), rows=['....', '....', '....', '.aa.', 'aHaa', 'aaad', '.dd.'], colors=dict(H=GREEN[0], a=GREEN[1], d=GREEN[2]), edge='#1c1216'), dict(at=(11.4, 1.6, 15.2), **MOUSE)],
         'stall:1': [dict(at=(TRAY[i], 2.6, 15.4), **fishes(*q)) for i, q in enumerate((('#4a78b8', '#8ab8f0', '#2c4a80'), ('#f0704a', '#ffb494', '#a83c34'), ('#e8a828', '#ffe08a', '#a0641c')))] + [dict(at=(5.5, 6, 35.4), rows=[r[::-1] for r in ASLEEP], colors=FUR['grey'], edge='#14111f')],
         'stall:2': [dict(at=(TRAY[i], 2.6, 15.4), **pile(q, q, q)) for i, q in enumerate(BUN)],
         'stall:3': [{**f, 'at': (TRAY[i] + (j - .5) * 5, 2.6, 15.6)} for i, q in enumerate(((0, 1), (2, 3), (4, 0))) for j, f in enumerate(bottles(*[(('#ff5ad0', '#ffb8ec', '#a82a90'), ('#3ad8f8', '#b0f4ff', '#1a88b0'), ('#58e868', '#c0ffc0', '#2a9a48'), ('#ffb42a', '#ffe8a0', '#b8701a'), ('#a070ff', '#d8c4ff', '#6438c0'))[k] for k in q]))]}
# What somebody left at the landmarks (at: pixels from the anchor): the striker leans at the gong beside an offering, a white stray sits on the crane's hook
# because nobody can reach it there, a duck waits at the sluice, the speaker has been mended with tape, a mouse looks through the spilled crates, a nest box in a tree.
STRIKER = dict(rows=['.....n', '....nm', '....n.', '...nm.', '...n..', '..nm..', '..n...', '.rrr..', 'hccco.', 'hcccd.', 'hcccd.', '.ddd..'], colors=dict(n='#d8a868', m='#8a5a30', r='#e0403a', h='#fff4dc', c='#ecd8b0', o='#ecd8b0', d='#a88c64'), edge='#1a1220')
SITTING = dict(rows=['a.a....', 'aaaa...', 'kaka...', 'aaaa...', '.aaad..', '.aaaad.', '.aaaad.', '.aadadd', '......d', '.....dd'], colors=dict(a='#f6eee2', d='#b0a4bc', k='#2a2438'), edge='#14111f')
DUCK = dict(rows=['.yyy...', '.yky...', 'ooyy..y', '..yyyyy', '.yyyyyd', '..dddd.'], colors=dict(y='#ffd84a', k='#1a1424', o='#ff8a2a', d='#d09020'), edge='#1a1424')
LEFT = {'m_gong': [dict(at=(-33, 5, 0), **STRIKER), dict(at=(0, -3, 0), **pile(ORANGE, ORANGE, ORANGE))], 'm_crane': [dict(at=(46, 72, 0), **SITTING)], 'm_sluice': [dict(at=(17, 1, 0), **DUCK)],
        'm_speaker': [dict(at=(-.5, 32, 0), rows=['t...t', '.t.t.', '..t..', '.t.t.', 't...t'], colors=dict(t='#e8dcc0'))], 'm_wreck:0': [dict(at=(-11, -4, 0), **MOUSE)], 'm_wreck:1': [dict(at=(-5, -3, 0), **MOUSE)],
        'tree:4': [dict(at=(0, -.5, 14), rows=['..r..', '.rrr.', 'rrrrr', '.wkw.', '.wkw.', '.www.'], colors=dict(r='#c8483a', w='#e8c890', k='#1a1424'), edge='#1c1216')]}
NEON = [('#ff6ae0', ['............', '#....##....#', '##..####..##', '############', '############', '############', '............', '############', '............']),
        ('#74f4ff', ['...#..#.....', '..#..#......', '............', '#########...', '###########.', '#########.#.', '###########.', '.#######....', '..#####.....']),
        ('#ffe06a', ['......##....', '.......##...', '........##..', '###########.', '############', '###########.', '........##..', '.......##...', '......##....']),
        ('#a0ffb4', ['...##..##...', '...##..##...', '##.##..##.##', '##........##', '....####....', '...######...', '..########..', '..########..', '...##..##...'])]
PHONE = [dict(at=(0, -.1, 14.2), rows=['y' * 11] * 6 + ['r' * 11] + ['y' * 11] * 6, colors=dict(y='#ffdc9a', r='#c83434'), glow=.55),
         dict(at=(0, -.1, 14.2), rows=['...........', '..kkkkk....', '..kwwwk....', '..kwkwkk...', '..kwwwk.k..', '..kkkkk..k.', '.........k.', '........k..', '.......k...', '.......kkk.', '........kk.', '........kk.', '.......kkk.'], colors=dict(w='#c4ccda', k='#1a1424'))]
# prop or prop:variant -> what is written on it
STAMPS = {
    'shelter': [dict(at=(0, -8.6, 47), text='{heart} SHELTER', face='#fff4d4', foot='#ffcf7a', shade='#17301f', glow=.75, tint=dict(heart='#ff5a86')), dict(at=(-29, 2, 12.6), rows=ASLEEP, colors=FUR['red'], edge='#2a1418'), dict(at=(15.8, 3, 11), **MOUSE), dict(at=(0, -8.2, 39.6), rows=['yyykkk' * 10 + 'yy'], colors=dict(y='#ffc83a', k='#1a1824'))],
    'm_pound': [dict(at=(-1, -8.4, 37), text='ANIMAL CONTROL', font='small', face='#fff6e0', shade='#17301f')],
    'merchant': [dict(at=(0, 3.4, 49.4), text='GEAR', face='#fff0a8', foot='#ffc23a', edge='#3a1450', glow=.8), dict(at=(-11.6, 4, 19.6), rows=['...ggg...', '..hsgss..', '.hhsgsss.', '.hssgsss.', '.sssgssd.', '.skkgkkd.', '.skkgkkd.', '.ssdgddd.', '..dd.dd..'], colors=dict(h='#f0f4ff', s='#b4c0d8', d='#74809c', g='#ffc83a', k='#141020'), edge='#1c1018')],
    'portal': [dict(at=(0, -6.6, 12.4), text='NIGHT SHIFT', face='#ffd8fa', foot='#ff5adc', edge='#3a0f4a', glow=.9)],
    'locker': [dict(at=(-10.8 + i * 10.8, -.8, 23.2), text=str(i + 1), **CREAM, shade='#1a1a30') for i in range(3)] + [dict(at=(-10.6, -.8, 8.4), text='{bigpaw}', face='#ff7ae0', foot='#ff4fc8', glow=.7)],
    'board': [dict(at=(-11 + (i % 3) * 11, 1.4, 31.4 - (i // 3) * 12.2), rows=r, colors=PAPER, shade='#3c2620') for i, r in enumerate(NOTICE)] + [dict(at=(9.4, 4, 48.6), rows=[r[::-1] for r in ASLEEP], colors=FUR['red'], edge='#14111f')],
    'fountain': [dict(at=(0, 12, 33.6), **STONECAT)], 'mirror': [dict(at=(x, 1.8, 11.4), rows=['.g.', 'ccl', 'ccl', 'ccl'], colors=dict(g='#ffd25c', c=c, l=l), edge='#2a1418') for x, c, l in ((-7.6, '#ff5a9a', '#c8306c'), (-3.4, '#4ad8ec', '#2492b0'), (7.6, '#fff2dc', '#c8b494'))],
    'workshop': [dict(at=(x, y, 18.4), **WHEEL) for x, y in ((-9.6, 8), (2.8, 8), (-9.6, 1.6))] + [dict(at=(12.4, .9, 17), **WHEEL)],
    'statue': [dict(at=(0, -.2, 5.2), rows=['hhhhhhhhhhh', 'gkkgkkkgkkg', 'ggggggggggg', 'ddddddddddd'], colors=dict(h='#ffe89a', g='#e0a83c', d='#8a5a1c', k='#5a3a14')), dict(at=(-9.6, -2, 2.6), rows=['.pp.yy..', 'ppoyoypp', '.pgyygop', '..gggpp.', '...gg...', '..www...'], colors=dict(p='#ff7ab0', y='#ffd84a', o='#ffffff', g='#4aa860', w='#f6ecd2'), edge='#14111f')],
    **BEDS, **GOODS, **LEFT, **{f'neon:{v}': [dict(at=(.4, 34.5, 0), rows=r, face=c, plate='#1e1a30', pad=(5, 2), glow=1)] for v, (c, r) in enumerate(NEON)},
    'billboard:0': [dict(at=(0, 1.4, 41.6), text='CATNIP', face='#fff0a8', foot='#ffc83a', shade='#16245a', glow=.8), dict(at=(0, 1.4, 31), text='FRESH {leaf}', font='small', face='#ffffff', glow=.7, tint=dict(leaf='#6ae07a')), dict(at=(16.6, 1.4, 28.6), **PEEL)],
    'billboard:1': [dict(at=(0, 1.4, 41.6), text='DERBY', face='#ffffff', foot='#ffb8dc', shade='#4a0f34', glow=.8), dict(at=(0, 1.4, 31), text='TONIGHT', font='small', face='#ffe27a', glow=.7)],
    'billboard:2': [dict(at=(0, 1.4, 41.6), text='FISH', face='#fff6b8', foot='#ffd84a', shade='#0c3a2c', glow=.8), dict(at=(0, 1.4, 30.4), text='{fish}{fish}{fish}', face='#a8f0ff', glow=.7), dict(at=(16.6, 1.4, 28.6), **PEEL)],
    'billboard:3': [dict(at=(0, 1.4, 41.6), text='STRAY', face='#ffffff', foot='#ffd89a', shade='#4a1e0a', glow=.8), dict(at=(0, 1.4, 31), text='{paw} TOWN {paw}', font='small', face='#ffe8c0', glow=.7, tint=dict(paw='#ffd25c'))],
    **{f'dumpster:{v}': [dict(at=(0, -.8, 7.4), text=('RAT', 'YUM', '{bones}')[v % 3], font='small', face='#fff2d8', shade='#14141e')] for v in range(6)},
    'barrel:0': [dict(at=(0, -.1, 7.2), text='{hazard}', face='#ffd23a', foot='#f0a020')], 'barrel:1': [dict(at=(0, -.1, 7.2), text='{drop}', face='#bfe8ff', foot='#7ac0ff')], 'barrel:2': [dict(at=(0, -.1, 7.2), rows=['kyykkyykk', 'yykkyykky', 'ykkyykkyy', 'kkyykkyyk'], colors=dict(y='#ffd23a'))],
    'trash:1': [dict(at=(-2.6, 2, 13), text='{bones}', face='#f6f0e0', foot='#c8c0b0', ink='#1a1424', light='#1a1424')],
    **{f'vending:{v}': [dict(at=(-.6 if len(DRINK[v][0]) > 3 else 0, 0, 23.8), text=DRINK[v][0], font='small', face=DRINK[v][2], shade=DRINK[v][1], glow=.8), dict(at=(-1.7, 0, 12.2), rows=shelves(v), colors=CANS, glow=.6), dict(at=(-1.7, 0, 3.2), rows=['k' * 11, 'kkk' + 'dDdeEebBb'[v * 3:][:3] + 'k' * 5, 'k' * 11], colors=CANS)] for v in range(3)},
    'phone_booth': [dict(at=(0, -.5, 25.8), text='TEL', font='small', face='#8e2028', plate='#fff0c8', pad=(1, 1), lit=.7)] + PHONE,
    'car:2': [dict(at=(.5, 1.9, 6.7), rows=['kkookkookkookkookkookkookk', 'ookkookkookkookkookkookkoo'], ink='#241a18', light='#fff0b8')], 'car:3': [dict(at=(-8.4, -.1, 10.6), text='FISH', font='small', face='#fff6e0', shade='#0f3a34')],
    'wagon:0': [dict(at=(-27.5, 1.5, 13.8), text='STRAY', face='#f0e2c0', foot='#c8b48a', shade='#38120e'), dict(at=(29, 1.5, 13.8), text='421', face='#f0e2c0', foot='#c8b48a', shade='#38120e'), dict(at=(-6, 1, 14.4), rows=['sks.sks', 'sks.sks', '.s...s.'], colors=dict(s='#ffe27a', k='#2a1a20'), glow=.8)],
    'wagon:1': [dict(at=(0, 1.6, 14), text='STRAY', font='tag', face='#ff7ac4', foot='#f0308c', edge='#1a1030', glow=.25), dict(at=(34.5, 1.5, 13.6), text='404', face='#b8f8ff', foot='#3ad0f0', edge='#10202c', glow=.25), dict(at=(-36, 1.5, 13.8), text='{bigpaw}', face='#ffe06a', foot='#f0a820', edge='#1a1030', glow=.25)],
    'wagon:2': [dict(at=(22, 4.5, 15.8), text='OIL', face='#d83a2c', foot='#a8241e'), dict(at=(-22, 4.3, 15.5), text='{drop}', face='#241a14', light='#d8a020')],
    'wagon:3': [dict(at=(-34, .9, 12.8), text='77', face='#f0e2c0', foot='#c8b48a', shade='#1a1624'), dict(at=(3, .9, 12.8), text='NIT', font='tag', face='#d0ff7a', foot='#7ae02a', edge='#120c20', glow=.25), dict(at=(21.5, .9, 12.8), text='E', font='tag', face='#4a465e', foot='#3e3a50', edge='#a8ff4a'), dict(at=(35.5, 2, 0), rows=['.w..', '.ss.', 'hggd', 'hggd', 'wwww', 'hggd', 'hggd'], colors=dict(w='#f4f0ff', s='#8a88a8', h='#d0ff7a', g='#7ae02a', d='#3a8a1a'), edge='#120c20')],
    **{f'container:{v}': [dict(at=(-4.7, .1, 8.9), text=t, face='#fff4dc', foot='#d8c8a4', shade=c)] for v, (t, c) in enumerate((('KAT', '#4a140e'), ('NOVA', '#0f2450'), ('GRN', '#0f3820'), ('SOL', '#5a380a'), ('STRAY', '#2c1244')))},
    'truck': [dict(at=(5.4, 3.9, 33.8), text='TACO', face='#ff9af0', foot='#ff4fd8', glow=.9)],
    'atm': [dict(at=(0, -.2, 27.2), text='ATM', font='small', face='#7affc0', glow=.9), dict(at=(0, .1, 17), text='$', face='#e8fff2', plate='#1f8a56', pad=(3, 0), lit=.6, glow=.9)],
    'claw:0': [dict(at=(0, -1.2, 36.6), text='CLAW', face='#ffb8f4', foot='#ff5ae0', glow=.9)], 'claw:1': [dict(at=(0, -1.2, 36.6), text='CLAW', face='#4a1070')],
    'cardbox:0': [dict(at=(5.4, -.2, 6.6), text='{paw}', face='#5c3412')], 'cardbox:1': [dict(at=(5.4, -.2, 6.6), text='{paw}', face='#5c3412'), dict(at=(-4.8, -.4, 6.5), rows=['ww.ww', 'wk.wk'], colors=dict(w='#fff6c0'), glow=.8)],
    **{f'cardbox:{v}': [dict(at=(8, -.3, 9.2), text='{paw}', face='#5c3412')] + ([dict(at=(-7.2, -.5, 9.1), rows=['www.www', 'wkk.wkk', 'wkk.wkk'], colors=dict(w='#fff6c0'), glow=.8)] if v == 3 else []) for v in (2, 3)},
    'radio': [dict(at=(0, .5, 50.6), text='99.9', font='small', face='#ff8ae8', glow=.9)], 'van': [dict(at=(-10, .3, 16.6), text='{paw}', face='#2f9a62'), dict(at=(-8, .3, 8.6), text='EXIT', font='small', face='#ffffff')],
    'metro:0': [dict(at=(-1, -32, 15.8), text='LOST LINE', font='small', face='#fff2d0', shade='#3a0f18')], 'metro:3': [dict(at=(0, -62, 45.3), text='LAST', face='#ffe08a', foot='#ffb03a', glow=.9)], 'metro:4': [dict(at=(0, -62, 45.3), text='404', face='#ffe08a', foot='#ffb03a', glow=.9)],
}


for _f in ('trees', 'plants', 'homely', 'outland', 'sights'):    # the open world keeps its words next to its models: a plain table STAMPS = {'w_name' or 'w_name:0': [dict...]} (literals only, so {'at': ..., 'text': ...})
    _f = os.path.join(HERE, _f + '.py')
    for _n in ast.parse(open(_f, encoding='utf8').read()).body if os.path.exists(_f) else ():
        if isinstance(_n, ast.Assign) and any(getattr(t, 'id', '') == 'STAMPS' for t in _n.targets): STAMPS.update(ast.literal_eval(_n.value))
        if isinstance(_n, ast.Assign) and any(getattr(t, 'id', '') == 'SHRINK' for t in _n.targets): TUNE.update(ast.literal_eval(_n.value))    # SHRINK = {'w_name' or 'w_name:0': {'reach': 12, ...}}: what pixelate should know, literals only as well


def sprite(m, b, e, s):
    """One prop, finished: shrunk and written on."""
    o = {**TUNE.get(m['name'], {}), **TUNE.get(f"{m['name']}:{m['v']}", {})}; first = os.path.join(CACHE, f"{m['name']}-0.a.raw")
    if 'phase' not in o and m['v'] and os.path.exists(first): o['phase'] = best_phase(raw(first), m['w'], m['h'])    # all pictures of one thing sit on the same grid, or its animation would tremble
    spr, em = pixelate(b, e, s, m['w'], m['h'], anchor=(m['ax'], m['ay']), **o)
    for k in (m['name'], f"{m['name']}:{m['v']}"):
        for t in STAMPS.get(k, ()): stamp(spr, em, m, **t)
    return spr, em


def png(path, a):
    h, w = a.shape[:2]; raw = b''.join(b'\0' + a[y].tobytes() for y in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b''))


def hd(beauty, shadow, bg=(52, 54, 70)):
    """The full-size render over a flat street tone, for looking at the models themselves."""
    al = beauty[..., 3:4]; c = srgb(beauty[..., :3] / np.maximum(al, .001)) * 255; b = np.array(bg, float) * (1 - shadow[..., None] * .75)
    return np.dstack([np.clip(c * al + b * (1 - al), 0, 255), np.full(al.shape, 255)]).astype(np.uint8)


def one(job):
    """One finished sprite. It is kept beside its render until the render, its own tuning or this file changes, so packing takes seconds."""
    meta, code = job; m = json.load(open(meta)); p = meta[:-5]; name = f"{m['name']}:{m['v']}"
    key = hashlib.sha1(repr((code, m, [T.get(q) for T in (STAMPS, TUNE) for q in (m['name'], name)], [(os.path.getmtime(p + x), os.path.getsize(p + x)) for x in ('.a.raw', '.e.raw', '.s.raw')], os.path.getmtime(first) if os.path.exists(first := os.path.join(CACHE, m['name'] + '-0.a.raw')) else 0)).encode()).hexdigest(); f = p + '.npz'
    try:
        with np.load(f) as z:
            if str(z['key']) == key: return name, z['s'], z['e'], m['ax'], m['ay']
    except Exception: pass
    b, e, s = (raw(p + x) for x in ('.a.raw', '.e.raw', '.s.raw')); s = s[..., 3]; png(p + '-hd.png', hd(b, s)); c, g = sprite(m, b, e, s); np.savez_compressed(f, key=key, s=c, e=g); return name, c, g, m['ax'], m['ay']


def code_of():
    return hashlib.sha1(open(os.path.abspath(__file__), 'rb').read()).hexdigest()


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only = [o for o in os.environ.get('ONLY', '').split(',') if o]    # ONLY=w_oak,w_fir with STREET_OUT=somewhere: a quick look at a few props
    metas = [m for m in sorted(glob.glob(os.path.join(CACHE, '*.json'))) if not only or any(os.path.basename(m).startswith(o) for o in only)]
    code = code_of()
    with multiprocessing.Pool(min(8, len(metas) or 1)) as pool: items = pool.map(one, [(m, code) for m in metas], 1)
    tiles = []
    # Light and shade only, spread evenly around the middle grey; mortar (modelled in blue) is marked in the green channel.
    for n in ('gravel', 'cobble', 'brick', 'block', 'stucco', 'panel', 'corr', 'rtile', 'slate', 'seam', 'sedum', 'tar', 'asphalt', 'slab', 'grass', 'dirt', 'conc', 'plank'):
        f = os.path.join(CACHE, f'ground-{n}.raw'); r = raw(f)[..., :3]; ground = n in ('gravel', 'cobble')
        g = srgb(area(r, 120, 120) @ (np.array([.3, .59, .11]) if ground else np.full(3, 1 / 3)))
        if not ground: q = np.pad(g, 1, mode='wrap'); g = g + (g - (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4) * .5
        g = (g - g.mean()) / g.std(); v = np.clip(128 + g * 42, 0, 255)
        mask = area((r[..., 2] > 3.2 * r[..., 0]).astype(float)[..., None], 120, 120)[..., 0] > .5 if n == 'brick' else np.zeros((120, 120), bool)
        if not ground: v = np.round(v / 6) * 6
        tiles.append(np.dstack([v, np.where(mask, 255, 0), v * 0, v * 0 + 255]).clip(0, 255).astype(np.uint8))
    png(os.path.join(OUT, 'ground.png'), np.concatenate(tiles, 1))
    items.sort(key=lambda i: (-i[1].shape[0], i[0]))
    W = 512; x = y = row = 0; pos = {}
    for k, s, e, ax, ay in items:    # shelves, tallest first
        h, w = s.shape[:2]
        if x + w > W: x = 0; y += row; row = 0
        pos[k] = [x, y, w, h, ax, ay, int(e[..., 3].any())]; x += w; row = max(row, h)
    H = y + row; A = np.zeros((H, W, 4), np.uint8); G = np.zeros((H, W, 4), np.uint8)
    for k, s, e, ax, ay in items:
        x, y, w, h = pos[k][:4]; A[y:y + h, x:x + w] = s; G[y:y + h, x:x + w] = e
    png(os.path.join(OUT, 'atlas.png'), A); png(os.path.join(OUT, 'glow.png'), G)
    json.dump(pos, open(os.path.join(OUT, 'atlas.json'), 'w'), separators=(',', ':'))
    bg = np.full((H, W, 3), (52, 54, 70), float); al = A[..., 3:] / 255
    flat = np.dstack([bg * (1 - al) + A[..., :3] * al, np.full((H, W, 1), 255.)]).astype(np.uint8)
    png(os.path.join(OUT if os.environ.get('STREET_OUT') else CACHE, 'sheet.png'), np.repeat(np.repeat(flat, 3, 0), 3, 1))
    print('ATLAS', W, H, len(items))
