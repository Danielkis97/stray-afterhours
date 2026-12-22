"""py art/fx/pack.py : brings the rendered volumes down to one data sheet for gfx/fxsheet.ts.
Red = glow, green = lit smoke, blue = coverage. One row per book, 128 px a frame, 32 levels a channel (keeps it small)."""
import glob, json, os
from PIL import Image
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', '..', 'src', 'night', 'gfx', 'fxsheet'); S = 128
# the painted explosion of gfx/fxbook beat the rendered one (22.12.), so did its smoke: both stay out
BOOKS = {'ring0': 10, 'flame0': 16}
LOOP = 4  # a fire has four frames more than it shows: they are faded into its first ones, so it runs round without a jump
rows, box = [], {}
for name, n in BOOKS.items():
    f = sorted(glob.glob(f'{H}/cache/{name}_*.png'))
    more = LOOP if name.startswith('flame') else 0
    if len(f) != n + more: print('skipped', name, len(f), 'of', n + more); continue
    row = np.zeros((S, S * 16, 3), np.uint8)
    pic = [np.asarray(Image.open(p).convert('RGBA').resize((S, S), Image.BOX), float) for p in f]
    for i in range(more): k = (i + 1) / (more + 1); pic[i] = pic[i] * k + pic[n + i] * (1 - k)
    pic = pic[:n]
    while pic and (pic[-1][..., 3] > 102).sum() < 40: pic.pop()  # what has blown away needs no frame
    n = len(pic)
    # the smoke uses the whole range from its shadow to its lit side
    g = np.concatenate([a[..., 1][(a[..., 3] > 102) & (a[..., 0] < 60)] for a in pic]); lo, hi = (np.percentile(g, 8), np.percentile(g, 94)) if len(g) else (0, 255)
    for a in pic: a[..., 1] = np.clip((a[..., 1] - lo) / max(1, hi - lo), 0, 1) * 170
    for i, a in enumerate(pic[:n]):
        q = lambda c: np.round(c / 255 * 31) / 31 * 255
        row[:, i * S:(i + 1) * S] = np.stack([q(a[..., 0]), q(a[..., 1]), q(a[..., 3])], -1).round().astype(np.uint8)
    box[name] = [len(rows), n]; rows.append(row)
os.makedirs(OUT, exist_ok=True)
Image.fromarray(np.concatenate(rows)).save(os.path.join(OUT, 'fx.png'), optimize=True)
json.dump({'size': S, 'books': box}, open(os.path.join(OUT, 'fx.json'), 'w'))
print(box, os.path.getsize(os.path.join(OUT, 'fx.png')) // 1024, 'KB')
