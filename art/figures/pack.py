"""Raw renders of the figures -> sprites. Eyes are set here, pixel by pixel."""
import glob, json, os, sys, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, 'cache')
sp = importlib.util.spec_from_file_location('streetpack', os.path.join(HERE, '..', 'street', 'pack.py')); sp_ = importlib.util.module_from_spec(sp); sp.loader.exec_module(sp_); S = sp_
TUNE = dict(**{k: dict(colors=20, sharp=.35, sat=1.2, gain=1.35) for k in ('hound', 'k9', 'bulldog', 'bandit')}, skunk=dict(colors=16, sharp=.3, gain=1.5), crow=dict(gain=2.1), possum=dict(colors=16, sharp=.35, gain=1.25), ghostcat=dict(colors=14, sharp=.3, gain=1.1), ratking=dict(colors=56, sharp=.5, sat=1.15, gain=1.7))
BOSS = dict(colors=56, sharp=.5, sat=1.15, gain=1.45)
K = {'o': '14101c', 'W': 'ffffff'}
STAMPS = dict(eye=(["oooo", "oIIW", ".ooo"], {'I': 'ffd23a'}), lit=(["oooo", "oIIW", ".oIo"], {'I': 'ff5a3a'}))


def hexc(h): return [int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255]


def sprite(meta):
    m = json.load(open(meta, encoding='utf-8')); p = meta[:-5]; b, e = S.raw(p + '.a.raw'), S.raw(p + '.e.raw'); t = dict(TUNE.get(m['name'], BOSS if m['w'] == 208 else {})); b[..., :3] *= t.pop('gain', 1.2); s, g = S.pixelate(b, e, None, m['w'], m['h'], **t)
    for x, y, st in m['marks']:
        rows, pal = STAMPS[st] if isinstance(st, str) else (st['rows'], st['pal']); pal = {**K, **pal}; x0, y0 = round(x - len(rows[0]) / 2), round(y - len(rows) / 2)
        for j, r in enumerate(rows):
            for i, c in enumerate(r):
                if c != '.' and 0 <= y0 + j < m['h'] and 0 <= x0 + i < m['w']: s[y0 + j, x0 + i] = hexc(pal[c])
    return m, s, g, b


if __name__ == '__main__':
    kinds = {}
    for f in sorted(glob.glob(os.path.join(CACHE, '*.json'))):
        m, s, g, b = sprite(f); S.png(f[:-5] + '.png', s)
        if '--hd' in sys.argv: S.png(f[:-5] + '-hd.png', S.hd(b, np.zeros(b.shape[:2])))
        kinds.setdefault(m['name'], []).append((int(m['k']) if m['k'].isdigit() else -1, m, s))
    # The atlas: every frame of a kind is cut to the same box, so one foot point serves them all.
    OUT = os.environ.get('FIG_OUT') or os.path.join(HERE, '..', '..', 'src', 'night', 'gfx', 'figures'); os.makedirs(OUT, exist_ok=True); items = []
    for n, fr in kinds.items():
        if any(k < 0 for k, _, _ in fr): continue    # bosses are not in the game yet
        fr.sort(key=lambda t: t[0]); al = np.max([s[..., 3] for _, _, s in fr], 0); ys, xs = np.where(al.any(1))[0], np.where(al.any(0))[0]; y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
        if x0 == 0 or y0 == 0 or x1 == al.shape[1] or y1 == al.shape[0]: print('CUT OFF', n, x0, y0, x1, y1, al.shape)
        items.append((n, np.concatenate([s[y0:y1, x0:x1] for _, _, s in fr], 1), int(x1 - x0), int(y1 - y0), int(fr[0][1]['ax'] - x0), int(fr[0][1]['ay'] - y0), len(fr)))
    W = max(i[1].shape[1] for i in items); H = sum(i[1].shape[0] for i in items); A = np.zeros((H, W, 4), np.uint8); y = 0; box = {}
    for n, s, w, h, ax, ay, c in items: A[y:y + h, :s.shape[1]] = s; box[n] = [y, w, h, ax, ay, c]; y += h
    S.png(os.path.join(OUT, 'figures.png'), A); json.dump(box, open(os.path.join(OUT, 'figures.json'), 'w'), separators=(',', ':')); print('FIGURES', W, H, len(items))
