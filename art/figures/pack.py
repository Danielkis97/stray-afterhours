"""Raw renders of the figures -> sprites. Eyes are set here, pixel by pixel."""
import glob, json, os, sys, importlib.util
import numpy as np
from PIL import Image
from clarify import clarify, NEED
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache')
sp = importlib.util.spec_from_file_location('streetpack', os.path.join(HERE, '..', 'street', 'pack.py')); sp_ = importlib.util.module_from_spec(sp); sp.loader.exec_module(sp_); S = sp_
TUNE = dict(**{k: dict(colors=20, sharp=.35, sat=1.2, gain=1.35) for k in ('hound', 'k9', 'bulldog', 'bandit')}, skunk=dict(colors=16, sharp=.3, gain=1.5), crow=dict(gain=2.1), possum=dict(colors=16, sharp=.35, gain=1.25), ghostcat=dict(colors=14, sharp=.3, gain=1.1), ratking=dict(colors=56, sharp=.5, sat=1.15, gain=1.7), mothmother=dict(colors=64, sharp=.3, sat=1.18, gain=1.35, knee=.5), scrapjaw=dict(colors=56, sharp=.3, sat=1.12, gain=1.25), landlord=dict(colors=56, sharp=.3, sat=1.2, gain=1.3, knee=.55), silverback=dict(colors=56, sharp=.3, sat=1.2, gain=1.5), **{k: dict(colors=28, sharp=.4, sat=1.2, gain=1.45) for k in ('gran', 'fingers', 'pip', 'thimble', 'echo')}, duchess=dict(colors=20, sharp=.35, gain=1.05))
BOSS = dict(colors=56, sharp=.5, sat=1.15, gain=1.45)
K = {'o': '14101c', 'W': 'ffffff'}
STAMPS = dict(eye=(["oooo", "oIIW", ".ooo"], {'I': 'ffd23a'}), lit=(["oooo", "oIIW", ".oIo"], {'I': 'ff5a3a'}))


def hexc(h): return [int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255]


def soften(b, knee):
    """Bright fur and cloth keep their folds: what is above `knee` is pressed together below white instead of being cut off."""
    if not knee: return
    m = np.maximum(b[..., :3].max(-1), 1e-6); w = np.where(m > knee, knee + (1.02 - knee) * (1 - np.exp(-(m - knee) / (1.02 - knee))), m); b[..., :3] *= (w / m)[..., None]


def sprite(meta):
    m = json.load(open(meta, encoding='utf-8')); p = meta[:-5]; b, e = S.raw(p + '.a.raw'), S.raw(p + '.e.raw'); t = dict(TUNE.get(m['name'], BOSS if m['w'] == 208 else {})); b[..., :3] *= t.pop('gain', 1.2); soften(b, t.pop('knee', 0)); s, g = S.pixelate(b, e, None, m['w'], m['h'], **t)
    for x, y, st in m['marks']:
        rows, pal = STAMPS[st] if isinstance(st, str) else (st['rows'], st['pal']); pal = {**K, **pal}; x0, y0 = round(x - len(rows[0]) / 2), round(y - len(rows) / 2)
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.' and 0 <= y0 + j < m['h'] and 0 <= x0 + i < m['w']: s[y0 + j, x0 + i] = hexc(pal[c])
    return m, s, g, b


if __name__ == '__main__':
    kinds = {}; ONLY = [a for a in sys.argv[1:] if not a.startswith('--')]   # names: only these, without writing the atlas
    for f in sorted(glob.glob(os.path.join(CACHE, '*.json'))):
        name = os.path.basename(f).rsplit('-', 1)[0]
        if (ONLY and name not in ONLY) or (not ONLY and os.path.exists(os.path.join(CACHE, name + '.links'))): continue     # bosses have their own sheets (pack_boss.py)
        done = f[:-5] + '.png'
        # A picture that is newer than its render is taken as it is (--fresh works everything out again).
        if '--hd' not in sys.argv and '--fresh' not in sys.argv and os.path.exists(done) and os.path.getmtime(done) >= max(os.path.getmtime(f), os.path.getmtime(f[:-5] + '.a.raw')):
            m = json.load(open(f, encoding='utf-8')); s = np.asarray(Image.open(done).convert('RGBA')).copy()
        else:
            m, s, g, b = sprite(f); S.png(done, s)
            if '--hd' in sys.argv: S.png(f[:-5] + '-hd.png', S.hd(b, np.zeros(b.shape[:2])))
        kinds.setdefault(m['name'], []).append((int(m['k']) if m['k'].isdigit() else -1, m, s))
    ADD = '--add' in sys.argv    # the named figures are put into the atlas that is there, every other strip stays as it is
    if ONLY and not ADD: sys.exit(0)
    # The atlas: every frame of a kind is cut to the same box, so one foot point serves them all.
    OUT = os.environ.get('FIG_OUT') or os.path.join(HERE, '..', '..', 'src', 'night', 'gfx', 'figures'); os.makedirs(OUT, exist_ok=True); items = []
    for n, fr in kinds.items():
        if any(k < 0 for k, _, _ in fr): continue    # bosses are not in the game yet
        fr.sort(key=lambda t: t[0]); al = np.max([s[..., 3] for _, _, s in fr], 0); ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]; y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
        if x0 == 0 or y0 == 0 or x1 == al.shape[1] or y1 == al.shape[0]: print('CUT OFF', n, x0, y0, x1, y1, al.shape)
        items.append((n, clarify(np.concatenate([s[y0:y1, x0:x1] for _, _, s in fr], 1), NEED.get(n, .7)), int(x1 - x0), int(y1 - y0), int(fr[0][1]['ax'] - x0), int(fr[0][1]['ay'] - y0), len(fr)))
    if ADD:
        old = np.asarray(Image.open(os.path.join(OUT, 'figures.png')).convert('RGBA')); new = {i[0] for i in items}
        items = [(n, old[y:y + h, :w * c].copy(), w, h, ax, ay, c) for n, (y, w, h, ax, ay, c) in json.load(open(os.path.join(OUT, 'figures.json'))).items() if n not in new] + items
    W = max(i[1].shape[1] for i in items); H = sum(i[1].shape[0] for i in items); A = np.zeros((H, W, 4), np.uint8); y = 0; box = {}
    for n, s, w, h, ax, ay, c in items: A[y:y + h, :s.shape[1]] = s; box[n] = [y, w, h, ax, ay, c]; y += h
    S.png(os.path.join(OUT, 'figures.png'), A); json.dump(box, open(os.path.join(OUT, 'figures.json'), 'w'), separators=(',', ':')); print('FIGURES', W, H, len(items))
