"""Boss renders -> one sheet per boss: py art/figures/pack_boss.py <kind> ... Every frame is trimmed; equal frames share one place."""
import json, os, sys
for v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS"): os.environ.setdefault(v, "1")
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import pack
from PIL import Image
OUT = os.environ.get('FIG_OUT') or os.path.join(pack.HERE, '..', '..', 'src', 'night', 'gfx', 'figures'); W = 1400


def gentle():      # four quiet workers: the computer stays free for other things
    import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)


# Pale bodies burn out under the lamps of the street: (curve, height, colour) of a boss whose tones are pulled down.
TONE = {'madamenine': (1.45, .9, 1.18)}


def tone(q, kind):
    if kind not in TONE: return
    curve, high, rich = TONE[kind]; p = np.array(q.getpalette()[:765], float).reshape(-1, 3) / 255; l = p @ [.3, .59, .11]
    c = p * (l ** curve * high / np.maximum(l, 1e-6))[:, None]; m = c.mean(1, keepdims=True); c = (m + (c - m) * rich) * [.97, .97, 1.04]
    q.putpalette((np.clip(c, 0, 1) * 255).round().astype(np.uint8).flatten().tolist())


def cutout(a):
    kind, n = a; s = pack.sprite(os.path.join(pack.CACHE, f'{kind}-{n}.json'))[1]; ys, xs = np.where(s[..., 3].any(1))[0], np.where(s[..., 3].any(0))[0]; x0, x1, y0, y1 = int(xs[0]), int(xs[-1]) + 1, int(ys[0]), int(ys[-1]) + 1
    if x0 == 0 or y0 == 0 or x1 == s.shape[1] or y1 == s.shape[0]: print('CUT OFF', kind, n, x0, y0, x1, y1, flush=True)
    return n, x0, y0, s[y0:y1, x0:x1].copy()


def sheet(kind):
    link = json.load(open(os.path.join(pack.CACHE, kind + '.links'))); boxes = {}
    with ProcessPoolExecutor(4, initializer=gentle) as ex: cut = list(ex.map(cutout, [(kind, n) for n in sorted(set(link.values()))]))
    cut.sort(key=lambda c: -c[3].shape[0]); x = y = row = 0; place = []
    for n, x0, y0, a in cut:
        h, w = a.shape[:2]
        if x + w > W: x = 0; y += row; row = 0
        place.append((x, y, a)); boxes[n] = [x, y, w, h, x0, y0]; x += w; row = max(row, h)
    A = np.zeros((y + row, W, 4), np.uint8)
    for x, y, a in place: A[y:y + a.shape[0], x:x + a.shape[1]] = a
    # One palette of 255 tones per boss: a third of the bytes, no difference to see.
    solid = A[..., 3] > 127; im = Image.fromarray(A[..., :3]); im.paste((0, 0, 0), mask=Image.fromarray((~solid * 255).astype(np.uint8))); q = im.quantize(255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); tone(q, kind); ix = np.array(q); ix[~solid] = 255; o = Image.fromarray(ix, 'P'); o.putpalette(q.getpalette()[:765] + [0, 0, 0])
    f = os.path.join(OUT, f'boss_{kind}.png'); o.save(f, optimize=True, transparency=255); json.dump({n: boxes[t] for n, t in link.items()}, open(f[:-4] + '.json', 'w'), separators=(',', ':')); print('BOSS', kind, A.shape[1], A.shape[0], len(cut), 'frames', os.path.getsize(f) // 1024, 'KB')


if __name__ == '__main__':
    for kind in sys.argv[1:]: sheet(kind)
