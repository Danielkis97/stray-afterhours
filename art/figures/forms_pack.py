"""Directions of the figures and street props: from the renders of forms.py to a second sheet beside every colour sheet (*.n.webp).

    py -I art/figures/forms_pack.py run [boss|figures|street|<name> ...]    renders what is missing, in the background, shrinks it and writes every sheet that is complete (goes on where it was; an empty file cache-n/pause makes it rest)
    py -I art/figures/forms_pack.py pack [boss|figures|street|<name> ...]   writes the sheets again; a boss or a figure of which a frame is missing is left out
    py -I art/figures/forms_pack.py fit                                     the light that is painted into the sheets, for BAKED_FIG and BAKED_PROP in form.ts
    py -I art/figures/forms_pack.py left                                    how many frames are missing

One byte for a pixel: the number of its direction (src/night/gfx/form.ts, docs/FORM.md), 32 more if it shines, 255 where nothing is.
FORM_COLOURS is the folder that holds figures/cache and street/cache with the colour renders (only read)."""
import json, math, os, re, struct, subprocess, sys, time
for v in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS'): os.environ.setdefault(v, '1')
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
import pack; S = pack.S
ART = os.environ.get('FORM_COLOURS') or os.path.join(HERE, '..'); N = os.path.join(HERE, 'cache-n'); GFX = os.path.join(HERE, '..', '..', 'src', 'night', 'gfx')
BOSSES = ['ratking', 'dogcatcher', 'fatcat', 'gatorking', 'pigeonqueen', 'silverback', 'madamenine', 'scrapjaw', 'mothmother', 'landlord', 'broodmother']    # as they come in the game
DIRS = np.array([(0, 0, 1)] + [(math.sin(p) * math.cos(k / n * 2 * math.pi), math.sin(p) * math.sin(k / n * 2 * math.pi), math.cos(p)) for n, p in ((6, math.radians(28)), (11, math.radians(54)), (14, math.radians(80))) for k in range(n)])
GROUND = re.compile(r'^(roof_|f_)')       # painted into the ground or the walls, never a body


# ------------------------------------------------------------------ one render -> a direction for every game pixel
def exr(path):
    """The uncompressed picture Blender writes: {channel: array}."""
    f = open(path, 'rb'); d = np.fromfile(path, np.uint8); assert f.read(4) == b'\x76\x2f\x31\x01'; multi = bool(struct.unpack('<i', f.read(4))[0] & 0x1000); parts = []; out = {}
    def word():
        b = b''
        while (c := f.read(1)) != b'\0': b += c
        return b.decode()
    while True:
        A = {}; n = word()
        if not n: break
        while n: t = word(); A[n] = f.read(struct.unpack('<i', f.read(4))[0]); n = word()
        parts.append(A)
        if not multi: break
    size = []
    for A in parts:
        x0, y0, x1, y1 = struct.unpack('<4i', A['dataWindow']); b = A['channels']; i = 0; ch = []; assert A['compression'][0] == 0
        while b[i]: e = b.index(b'\0', i); ch.append((b[i:e].decode(), struct.unpack('<i', b[e + 1:e + 5])[0])); i = e + 17
        size.append((x1 - x0 + 1, y1 - y0 + 1, ch))
    for (w, h, ch), o in zip(size, [np.frombuffer(f.read(8 * h), np.uint64) for _w, h, _c in size]):
        line = sum(w * (2 if t == 1 else 4) for _, t in ch); k = 12 if multi else 8; rows = np.stack([d[int(p) + k:int(p) + k + line] for p in o]); at = 0
        for c, t in ch: z = w * (2 if t == 1 else 4); out[c.split('.', 1)[-1]] = np.frombuffer(rows[:, at:at + z].tobytes(), {0: np.uint32, 1: np.float16, 2: np.float32}[t]).reshape(h, w); at += z
    f.close(); return out


def colours(id):
    """The colour render of the same frame, for the grid the sprite was cut with."""
    if id.startswith('s-'): return os.path.join(ART, 'street', 'cache', id[2:])
    return os.path.join(ART, 'figures', 'cache', id)


def phase(id, m):
    street = id.startswith('s-'); name = id[2:].rsplit('-', 1)[0] if street else ''; t = (S.TUNE.get(name) or {}).get('phase') if street else None
    if t: return t
    p = colours(id); first = colours(f's-{name}-0') if street else p
    if os.path.exists(first + '.a.raw'): p = first      # every variant of a prop sits on the grid of its first one
    a = np.memmap(p + '.a.raw', np.float32, 'r', 8); w, h = m['w'], m['h']; W, H = np.fromfile(p + '.a.raw', np.int32, 2); a = a.reshape(H, W, 4)[::-1]
    if not street and W % w == 0 and H % h == 0:      # empty rows and columns say nothing about the grid
        al = np.asarray(a[..., 3]); k = W // w; y, x = np.where(al.any(1))[0] // k, np.where(al.any(0))[0] // k; y0, y1, x0, x1 = max(0, y[0] - 1), min(h, y[-1] + 2), max(0, x[0] - 1), min(w, x[-1] + 2); a = a[y0 * k:y1 * k, x0 * k:x1 * k]; w, h = int(x1 - x0), int(y1 - y0)
    return S.best_phase(np.array(a, float), w, h)


def shrink(id):
    """36 rays of a game pixel become one direction: the one most of them agree on. Kept as it is measured, packing decides the rest."""
    m = json.load(open(os.path.join(N, id + '.json'))); w, h, el = m['w'], m['h'], math.radians(m['el']); c = exr(os.path.join(N, id + '.exr')); g = lambda k: c[k].astype(np.float32)
    X, Y, Z, I = g('way.R'), g('way.G'), g('way.B'), g('Material Index.X'); v = np.stack([X, -(Y * math.sin(el) + Z * math.cos(el)), -Y * math.cos(el) + Z * math.sin(el)], -1); l = np.linalg.norm(v, axis=-1); hit = l > .3
    v[..., 2] = np.maximum(v[..., 2], 0); v /= np.maximum(np.linalg.norm(v, axis=-1), 1e-6)[..., None]     # a hair that leans away over the edge counts as seen edge on
    n = 6; dx, dy = phase(id, m); H, W = hit.shape; iy = np.floor((np.arange(h * n) / n + .5 / n + dy) * H / h).astype(int); ix = np.floor((np.arange(w * n) / n + .5 / n + dx) * W / w).astype(int); ok = ((iy >= 0) & (iy < H))[:, None] & ((ix >= 0) & (ix < W))[None]
    iy, ix = np.clip(iy, 0, H - 1), np.clip(ix, 0, W - 1); q = v[iy][:, ix]; q[~(hit[iy][:, ix] & ok)] = 0; mat = I[iy][:, ix]; B = S.block(q, w, h, n); M = S.block(mat[..., None], w, h, n)[..., 0]; on = (np.abs(B).sum(-1) > 0); cov = on.mean(-1); some = cov > .12
    P = B[some].astype(np.float32); K = on[some].astype(np.float32); near = np.einsum('aik,ajk->aij', P, P) > .82; best = (near * K[:, None]).sum(2).argmax(1); take = near[np.arange(len(P)), best] * K; a = (P * take[..., None]).sum(1); a /= np.maximum(np.linalg.norm(a, axis=1), 1e-6)[:, None]
    out = np.zeros((h, w, 5), np.int8); out[some, :3] = np.round(a * 120); out[some, 3] = np.round((M[some] * take).sum(1) / np.maximum(take.sum(1), 1) * 100); out[..., 4] = np.round(cov * 100); np.savez_compressed(os.path.join(N, id + '.tmp.npz'), f=out, phase=np.array((dx, dy))); os.replace(os.path.join(N, id + '.tmp.npz'), os.path.join(N, id + '.npz')); os.remove(os.path.join(N, id + '.exr'))


# ------------------------------------------------------------------ directions -> numbers that lie in calm patches
def shift(a, y, x, fill=0):
    b = np.full_like(a, fill); H, W = a.shape[:2]; b[max(0, y):H + min(0, y), max(0, x):W + min(0, x)] = a[max(0, -y):H + min(0, -y), max(0, -x):W + min(0, -x)]; return b


EIGHT = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]


def numbers(id, solid):
    """v for every pixel of the sprite; solid: which pixels it has. The dark edge and what no ray hit take what stands beside them."""
    f = np.load(os.path.join(N, id + '.npz'))['f'].astype(np.float32); v = f[..., :3] / 120; have = solid & (f[..., 4] > 45); h, w = solid.shape; fit = float(have.sum()) / max(1, (f[..., 4] > 55).sum())
    # Leaves and flowers: every one faces its own way. Where hardly a pixel agrees with its neighbours the clump gives the direction, not the leaf.
    same = sum((shift(have, y, x, False) & have & ((shift(v, y, x) * v).sum(-1) > .87)).astype(np.float32) for y, x in EIGHT); beside = sum((shift(have, y, x, False) & have).astype(np.float32) for y, x in EIGHT); k = have[..., None].astype(np.float32)
    calm = S.boxed(same[..., None], 2)[..., 0] / np.maximum(S.boxed(beside[..., None], 2)[..., 0], .01); t = (np.clip((.5 - calm) / .15, 0, 1) * have)[..., None] * .85; m = S.boxed(S.boxed(v * k, 2), 1); m /= np.maximum(np.linalg.norm(m, axis=-1), 1e-6)[..., None]
    v = v * (1 - t) + m * t; v /= np.maximum(np.linalg.norm(v, axis=-1), 1e-6)[..., None]
    for _ in range(1):      # fur and folds settle a little, along the same surface only
        s = v * 2.; k = np.full((h, w), 2.)
        for y, x in EIGHT:
            o = shift(v, y, x); g = shift(have, y, x, False) & have & ((o * v).sum(-1) > .72); u = g * (1. if y == 0 or x == 0 else .6); s += o * u[..., None]; k += u
        l = np.linalg.norm(s, axis=-1); v = np.where(have[..., None], s / np.maximum(l, 1e-6)[..., None], 0)
    D = 1 - v @ DIRS.T; lb = np.where(have, D.argmin(-1), 99); yy, xx = np.mgrid[0:h, 0:w]
    for it in range(5):
        for c in range(4):
            E = D.copy()
            for y, x in EIGHT:
                o = shift(lb, y, x, 99); g = o < 32; E[yy[g], xx[g], o[g]] -= .016 if y == 0 or x == 0 else .009
            q = have & ((yy % 2) * 2 + xx % 2 == c); lb[q] = E.argmin(-1)[q]
    sh = have & (f[..., 3] > 50)
    for _ in range(2):      # a lone shiny pixel in cloth is a speck, a lone dull one in steel a hole
        n = sum(shift(sh, y, x, False).astype(int) for y, x in EIGHT); sh = have & ((sh & (n > 1)) | (n > 6))
    out = np.where(have, lb + sh * 32, 255).astype(np.uint8)
    for _ in range(24):
        gap = solid & (out == 255)
        if not gap.any() or not (out < 255).any(): break
        new = out.copy()
        for y, x in EIGHT: o = shift(out, y, x, 255); q = gap & (new == 255) & (o < 255); new[q] = o[q]
        out = new
    out[solid & (out == 255)] = 0; return out, fit


# ------------------------------------------------------------------ sheets
def number(path): r = np.asarray(Image.open(path).convert('RGB'))[..., 0]; return np.where(r == 255, 255, r >> 2).astype(np.uint8)
def rgba(path): return np.asarray(Image.open(path).convert('RGBA'))


def save(path, A):
    pal = []
    for i in range(256): d = DIRS[i & 31]; pal += [255, 0, 0] if i > 63 else [i * 4, int(128 + 127 * d[1]), int(128 + 127 * d[0])]
    im = Image.fromarray(A); im.putpalette(pal); im.convert('RGB').save(path, 'WEBP', lossless=True, quality=100, method=6, exact=True); assert (np.asarray(Image.open(path).convert('RGB'))[..., 0] == np.array(pal[::3])[A]).all(); return os.path.getsize(path)      # two thirds of a PNG


def boss(kind):
    p = os.path.join(GFX, 'figures', f'boss_{kind}'); C = rgba(p + '.png'); box = json.load(open(p + '.json')); link = json.load(open(os.path.join(ART, 'figures', 'cache', kind + '.links'))); A = np.full(C.shape[:2], 255, np.uint8); fits = []; miss = 0
    for n, (x, y, w, h, x0, y0) in box.items():
        n = link.get(n, n); id = f'{kind}-{n}'
        if not os.path.exists(os.path.join(N, id + '.npz')): miss += 1; continue
        solid = np.zeros((178, 208), bool); solid[y0:y0 + h, x0:x0 + w] = C[y:y + h, x:x + w, 3] > 200; v, fit = numbers(id, solid); A[y:y + h, x:x + w] = v[y0:y0 + h, x0:x0 + w]; fits.append((fit, n))
    if miss: print('BOSS', kind, 'not yet:', miss, 'pictures missing', flush=True); return      # half a sheet would flicker between measured and guessed
    if fits: print('BOSS', kind, len(fits), 'pictures', save(p + '.n.webp', A) // 1024, 'KB, worst fit', [(round(a, 3), b) for a, b in sorted(fits)[:3]], flush=True)


def figures():
    p = os.path.join(GFX, 'figures', 'figures'); C = rgba(p + '.png'); A = np.full(C.shape[:2], 255, np.uint8); fits = []; miss = []
    for n, (y, w, h, ax, ay, c) in json.load(open(p + '.json')).items():
        if not all(os.path.exists(os.path.join(N, f'{n}-{k}.npz')) for k in range(c)): miss.append(n); continue
        for k in range(c):
            id = f'{n}-{k}'
            m = json.load(open(os.path.join(N, id + '.json'))); x0, y0 = m['ax'] - ax, m['ay'] - ay; solid = np.zeros((m['h'], m['w']), bool); solid[y0:y0 + h, x0:x0 + w] = C[y:y + h, k * w:(k + 1) * w, 3] > 200; v, fit = numbers(id, solid); A[y:y + h, k * w:(k + 1) * w] = v[y0:y0 + h, x0:x0 + w]; fits.append((fit, id))
    if fits: print('FIGURES', len(fits), 'pictures', len(miss), 'figures missing', miss[:4], save(p + '.n.webp', A) // 1024, 'KB, worst fit', [(round(a, 3), b) for a, b in sorted(fits)[:8]], flush=True)


def props():
    """What of the street atlas stands in the street, with the place of its anchor."""
    return {k: b for k, b in json.load(open(os.path.join(GFX, 'street', 'atlas.json'))).items() if not GROUND.match(k)}


def street():
    p = os.path.join(GFX, 'street', 'atlas'); C = rgba(p + '.png'); A = np.full(C.shape[:2], 255, np.uint8); fits = []; miss = []
    for k, (x, y, w, h, ax, ay, *_r) in props().items():
        id = 's-' + k.replace(':', '-')
        if not os.path.exists(os.path.join(N, id + '.npz')): miss.append(id); continue
        m = json.load(open(os.path.join(N, id + '.json'))); x0, y0 = m['ax'] - ax, m['ay'] - ay; full = np.zeros((m['h'] + 200, m['w'] + 200), bool); full[y0 + 100:y0 + 100 + h, x0 + 100:x0 + 100 + w] = C[y:y + h, x:x + w, 3] == 255; v, fit = numbers(id, full[100:100 + m['h'], 100:100 + m['w']]); big = np.full(full.shape, 255, np.uint8); big[100:100 + m['h'], 100:100 + m['w']] = v; A[y:y + h, x:x + w] = big[y0 + 100:y0 + 100 + h, x0 + 100:x0 + 100 + w]; fits.append((fit, k))
    if fits: print('STREET', len(fits), 'pictures', len(miss), 'missing', miss[:4], save(p + '.n.webp', A) // 1024, 'KB, worst fit', [(round(a, 3), b) for a, b in sorted(fits)[:12]], flush=True)


# ------------------------------------------------------------------ the light that is painted in
def fit(pairs, rounds=40):
    """Factor of every direction: two pixels of the same stuff close to each other differ by nothing but their light. Least
    absolute error, so that seams, shadows and spots that are really darker do not count. pairs: (direction, direction, log a - log b)."""
    A = np.concatenate([p[0] for p in pairs]); B = np.concatenate([p[1] for p in pairs]); D = np.concatenate([p[2] for p in pairs]); g = np.zeros((32, 3)); n = np.bincount(np.concatenate([A, B]), minlength=32)
    for c in range(3):
        x = np.zeros(32)
        for _ in range(rounds):
            w = 1 / np.maximum(np.abs(x[A] - x[B] - D[:, c]), .02); M = np.zeros((32, 32)); np.add.at(M, (A, A), w); np.add.at(M, (B, B), w); np.add.at(M, (A, B), -w); np.add.at(M, (B, A), -w); r = np.zeros(32); np.add.at(r, A, w * D[:, c]); np.add.at(r, B, -w * D[:, c])
            x = np.linalg.solve(M + np.eye(32) * (1e-3 * w.sum() / 32), r)
        g[:, c] = x
    return g, n


def stuff(C, V):
    """Pairs out of one cut: same material as far as the colour tells, up to seven pixels apart, no ink, nothing burnt out."""
    c = C[..., :3].astype(np.float32) / 255; lum = c @ np.array([.3, .59, .11], np.float32); ok = (C[..., 3] == 255) & (V < 64) & (lum > .09) & (c.max(-1) < .985); chroma = np.log(np.maximum(c, .02)); out = []
    for y, x in ((0, 3), (3, 0), (2, 2), (2, -2), (0, 7), (7, 0), (5, 5), (5, -5)):
        o = shift(ok, -y, -x, False) & ok; d = chroma - shift(chroma, -y, -x); hue = d - d.mean(-1, keepdims=True); v, u = V & 31, shift(V, -y, -x) & 31; o &= (V >> 5 == shift(V, -y, -x) >> 5) & (np.abs(hue).max(-1) < .25) & (np.abs(d).max(-1) < 1.2) & (v != u); out.append((v[o].astype(int), u[o].astype(int), d[o]))
    out = [np.concatenate([p[k] for p in out]) for k in range(3)]; i = np.random.RandomState(1).permutation(len(out[0]))[:150000]; return tuple(p[i] for p in out)     # every sheet has the same say


def baked():
    figs = [stuff(rgba(p), number(p[:-4] + '.n.webp')) for p in [os.path.join(GFX, 'figures', f'boss_{b}.png') for b in BOSSES] + [os.path.join(GFX, 'figures', 'figures.png')] if os.path.exists(p[:-4] + '.n.webp')]; p = os.path.join(GFX, 'street', 'atlas.png'); prop = [stuff(rgba(p), number(p[:-4] + '.n.webp'))]
    for name, q in (('BAKED_FIG', figs), ('BAKED_PROP', prop)):
        g, n = fit(q); k = np.exp(g); k /= (k * n[:, None]).sum(0) / n.sum(); l = k @ [.3, .59, .11]; print(name, 'pairs', sum(len(a[0]) for a in q)); print('  each', ', '.join(f'{v:.2f}' for v in l)); print('  rgb', ', '.join(f'{v:.2f}' for v in k.flatten())); print('  pixels', n.tolist())


# ------------------------------------------------------------------ the queue
def wanted(names):
    """(argument for forms.py, ids it brings) in the order they are met in the game."""
    out = []; names = names or ['boss', 'figures', 'street']
    for n in names:
        for b in (BOSSES if n == 'boss' else [n] if n in BOSSES else []): out.append((b, [f'{b}-{t}' for t in sorted(set(json.load(open(os.path.join(ART, 'figures', 'cache', b + '.links'))).values()))]))
        F = json.load(open(os.path.join(GFX, 'figures', 'figures.json')))
        for f in (F if n == 'figures' else [n] if n in F else []): out.append((f, [f'{f}-{k}' for k in range(F[f][5])]))
        T = {}
        for k in (props() if n.split(':')[0] == 'street' else ()): a, _, v = k.partition(':'); T.setdefault(a, []).append(f's-{a}-{v}')
        for a, ids in T.items():
            if n in ('street', 'street:' + a): out.append(('street:' + a, ids))
    return out


def missing(jobs): return [(a, [i for i in ids if not os.path.exists(os.path.join(N, i + '.json')) and not os.path.exists(os.path.join(N, i + '.failed'))]) for a, ids in jobs]


def run(names):
    """One Blender while somebody is at the computer, three when nobody is; everything at the lowest priority."""
    import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)
    exe = os.environ.get('BLENDER') or r'H:\Programme\Blender 5.2\blender.exe'; away = os.environ.get('FORM_AWAY'); os.makedirs(N, exist_ok=True); jobs = wanted(names); work = {}; asked = 0; done = set(); many = 1; bad = {}
    for f in os.listdir(N):
        if f.endswith('.lock') or f.endswith('.tmp.npz') or (f.endswith('.exr') and not os.path.exists(os.path.join(N, f[:-4] + '.json'))): os.remove(os.path.join(N, f))
    try:
        while True:
            if time.time() - asked > 120:
                asked = time.time(); many = 1
                if away:
                    try: many = 3 if subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', away], capture_output=True, text=True, timeout=60, creationflags=0x08000040).stdout.split()[:1] == ['free'] else 1
                    except Exception: pass
                if os.path.exists(os.path.join(N, 'pause')): many = 0
                open(os.path.join(N, 'allow'), 'w').write(str(many))
            todo = [a for a, ids in missing(jobs) if ids]
            for i in range(many):
                if i in work and work[i].poll() is None: continue
                if todo and bad.get(i, 0) < 20:
                    bad[i] = bad.get(i, 0) + 1; log = open(os.path.join(N, f'w{i}.log'), 'a'); work[i] = subprocess.Popen([exe, '--background', '--factory-startup', '-t', '1', '--python', os.path.join(HERE, 'forms.py'), '--', *todo], stdout=log, stderr=log, env={**os.environ, 'FORM_WORKER': str(i)}, creationflags=0x08000040)
            ready = [f[:-4] for f in os.listdir(N) if f.endswith('.exr') and os.path.exists(os.path.join(N, f[:-4] + '.json'))]
            for id in ready[:12]:
                try: shrink(id)
                except Exception as e: print('SHRINK', id, repr(e), flush=True); os.replace(os.path.join(N, id + '.exr'), os.path.join(N, id + '.bad'))
            for a, ids in jobs:      # a boss that is complete gets its sheet at once
                if a in BOSSES and a not in done and all(os.path.exists(os.path.join(N, i + '.npz')) for i in ids): done.add(a); boss(a)
            if not todo and not ready and all(p.poll() is not None for p in work.values()): break
            if not ready: time.sleep(4)
    finally:
        for p in work.values():
            if p.poll() is None: p.kill()
    figures(); street(); print('READY', left(names), 'missing', flush=True)


def left(names): return sum(len(ids) for _, ids in missing(wanted(names)))


if __name__ == '__main__':
    what, *names = sys.argv[1:]
    if what == 'run': run(names)
    elif what == 'left': print(left(names), 'of', sum(len(i) for _, i in wanted(names)))
    elif what == 'shrink': [shrink(i) for i in names]
    elif what == 'fit': baked()
    elif what == 'pack':
        names = names or ['boss', 'figures', 'street']
        for b in BOSSES:
            if 'boss' in names or b in names: boss(b)
        if 'figures' in names: figures()
        if 'street' in names: street()
