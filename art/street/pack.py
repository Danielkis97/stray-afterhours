"""Turns the raw renders in art/street/cache into the game atlas (plain Python with numpy, outside Blender).

    py art/street/pack.py

Writes src/night/gfx/street/atlas.png, glow.png and atlas.json, plus cache/sheet.png to look at.
"""
import glob, json, os, struct, sys, zlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache'); OUT = os.environ.get('STREET_OUT') or os.path.join(HERE, '..', '..', 'src', 'night', 'gfx', 'street')
INK = np.array([0x14, 0x11, 0x1f], float)
TUNE = dict(tree=dict(colors=18, sharp=.35, dark=.5), bush=dict(colors=16, sharp=.4), lamp=dict(reach=9), neon=dict(reach=10), roof_mast=dict(reach=8), billboard=dict(colors=32), gate=dict(colors=40), merchant=dict(colors=40), workshop=dict(colors=34),
            lookout=dict(colors=32, reach=24), radio=dict(colors=32, reach=20), mortar=dict(reach=25), stash=dict(colors=32, reach=26), shrine=dict(colors=30), ufo=dict(dark=0), chest=dict(dark=0), boat=dict(dark=0),
            truck=dict(colors=40), claw=dict(colors=40), dealer=dict(colors=30), atm=dict(reach=22), chute=dict(dark=0), **{k: dict(dark=0, colors=24) for k in ('tub', 'clowncar', 'cow', 'scooter', 'fridge', 'disco', 'coffin', 'cardbox')},
            **{'f_' + k: dict(dark=0, outline=False, colors=20) for k in ('win', 'pan', 'box', 'ac', 'shut', 'door', 'gar', 'shop', 'sdoor', 'awn', 'cor', 'esc', 'pipe')})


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


def palette(px, k):
    """k-means in a lightness-weighted space: few clean tones per sprite instead of the mush of a plain downscale."""
    px = px * np.array([.9, 1.15, .8]); rs = np.random.RandomState(1); k = min(k, len(px))
    c = px[rs.choice(len(px), 1)]
    while len(c) < k:
        d = ((px[:, None] - c[None]) ** 2).sum(2).min(1); c = np.vstack([c, px[np.argmax(d)]])
    for _ in range(24):
        l = ((px[:, None] - c[None]) ** 2).sum(2).argmin(1)
        for i in range(k):
            if (l == i).any(): c[i] = px[l == i].mean(0)
    l = ((px[:, None] - c[None]) ** 2).sum(2).argmin(1)
    return (c / np.array([.9, 1.15, .8]))[l]


def pixelate(beauty, emit, shadow, w, h, colors=26, sat=1.12, outline=True, sharp=.55, reach=None, anchor=(0, 0), dark=1.):
    b = area(beauty, w, h); al = b[..., 3]; solid = al > .5
    col = srgb(b[..., :3] / np.maximum(al, .02)[..., None])
    # A little local contrast: what separates neighbouring pixels is what reads at this size.
    acc = np.zeros_like(col); wt = np.zeros((h, w, 1)); P = np.pad(col * solid[..., None], ((1, 1), (1, 1), (0, 0))); S = np.pad(solid[..., None].astype(float), ((1, 1), (1, 1), (0, 0)))
    for dy in (0, 1, 2):
        for dx in (0, 1, 2): acc += P[dy:dy + h, dx:dx + w]; wt += S[dy:dy + h, dx:dx + w]
    col = col + (col - acc / np.maximum(wt, 1)) * sharp
    g = col @ np.array([.3, .59, .11]); col = g[..., None] + (col - g[..., None]) * sat
    # Shadows lean violet, like the painted city.
    t = np.clip((.3 - g) / .3, 0, 1)[..., None] * .35; col = col * (1 - t) + t * np.array([.085, .07, .15])
    col = np.clip(col, 0, 1) * 255
    out = np.zeros((h, w, 4))
    if solid.any(): out[solid, :3] = palette(col[solid], colors); out[solid, 3] = 255
    if outline:
        g = np.zeros_like(solid); g[1:] |= solid[:-1]; g[:-1] |= solid[1:]; g[:, 1:] |= solid[:, :-1]; g[:, :-1] |= solid[:, 1:]
        ring = g & ~solid; out[ring, :3] = INK; out[ring, 3] = 255
    if shadow is not None:
        s = area(shadow[..., None], w, h)[..., 0] * dark
        if reach:    # a thin pole: only the shadow at its foot
            yy, xx = np.mgrid[0:h, 0:w]; s = np.where(((xx - anchor[0]) / reach) ** 2 + ((yy - anchor[1]) / (reach * .5)) ** 2 < 1, s, 0)
        free = out[..., 3] == 0
        for th, a in ((.16, 0x40), (.34, 0x70), (.55, 0x98)):
            m = free & (s > th); out[m, :3] = (5, 6, 12); out[m, 3] = a
    e = area(emit, w, h); ec = e[..., :3] / np.maximum(al, .3)[..., None]; on = solid & (ec.max(2) > .12)
    eo = np.zeros((h, w, 4)); eo[on, :3] = srgb(ec[on]) * 255; eo[on, 3] = 255
    return np.clip(np.round(out), 0, 255).astype(np.uint8), np.clip(np.round(eo), 0, 255).astype(np.uint8)


def png(path, a):
    h, w = a.shape[:2]; raw = b''.join(b'\0' + a[y].tobytes() for y in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b''))


def hd(beauty, shadow, bg=(52, 54, 70)):
    """The full-size render over a flat street tone, for looking at the models themselves."""
    al = beauty[..., 3:4]; c = srgb(beauty[..., :3] / np.maximum(al, .001)) * 255; b = np.array(bg, float) * (1 - shadow[..., None] * .75)
    return np.dstack([np.clip(c * al + b * (1 - al), 0, 255), np.full(al.shape, 255)]).astype(np.uint8)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); items = []
    only = [o for o in os.environ.get('ONLY', '').split(',') if o]    # ONLY=w_oak,w_fir with STREET_OUT=somewhere: a quick look at a few props
    for meta in sorted(glob.glob(os.path.join(CACHE, '*.json'))):
        m = json.load(open(meta))
        if only and not any(m['name'].startswith(o) for o in only): continue
        p = meta[:-5]; b, e, s = (raw(p + x) for x in ('.a.raw', '.e.raw', '.s.raw'))
        s = s[..., 3]
        spr, em = pixelate(b, e, s, m['w'], m['h'], anchor=(m['ax'], m['ay']), **TUNE.get(m['name'], {}))
        png(p + '-hd.png', hd(b, s)); items.append((f"{m['name']}:{m['v']}", spr, em, m['ax'], m['ay']))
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
