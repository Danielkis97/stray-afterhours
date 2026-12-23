"""The last touch on a packed sprite (owner 23.12.: "as if everything were smeared"): fur and feathers from the render are one
grey patch at game size. Single stray pixels go into what lies round them, light and shadow move apart, and where a dark part
meets a light one the dark side becomes a line. Eyes, teeth, lamps and the outline stay as they are. Works on one strip."""
import numpy as np


def _shift(a, dy, dx):
    o = np.zeros_like(a); h, w = a.shape[:2]
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = a[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]; return o


NB = ((0, 1), (0, -1), (1, 0), (-1, 0))


def clarify(s, amount=1.0):
    rgb, on = s[..., :3].astype(float), s[..., 3] > 200; W = np.array([.3, .59, .11]); lum = lambda c: (c * W).sum(-1) / 255
    inner = on.copy()
    for d in NB: inner &= _shift(on, *d)
    mx, mn = rgb.max(-1), rgb.min(-1); sat = (mx - mn) / np.maximum(1, mx); L = lum(rgb)
    keep = (~inner) | (L > .86) | ((sat > .72) & (L > .3)) | (L < .06)      # outline, glints, eyes, lamps, pupils
    # 1. a pixel unlike all four round it, which are like each other
    N = np.stack([_shift(rgb, *d) for d in NB]); far = np.abs(N - rgb).sum(-1).min(0); mid = np.median(N, 0); calm = np.abs(N - mid).sum(-1).max(0)
    lone = inner & ~keep & (far > 34) & (calm < 110); rgb[lone] = mid[lone]; L = lum(rgb)
    # 2. room between light and shadow: round the middle of the neighbourhood, and over the whole figure where it is dull
    m = np.zeros_like(L); n = np.zeros_like(L)
    for dy in range(-2, 3):
        for dx in range(-2, 3): m += _shift(np.where(on, L, 0), dy, dx); n += _shift(on.astype(float), dy, dx)
    m /= np.maximum(1, n); v = L[inner & ~keep]
    if v.size < 20: return s
    lo, hi = np.percentile(v, 6), np.percentile(v, 94); wide = min(1.5, max(1., .62 / max(.2, hi - lo))); c = (lo + hi) / 2
    T = m + (L - m) * (1 + .45 * amount); T = c + (T - c) * (1 + (wide - 1) * amount) + .03 * amount
    # 3. the dark side of an edge becomes a line, the light side a lit edge
    up = np.stack([np.where(_shift(inner, *d), _shift(L, *d), L) for d in NB]) - L; edge = up.max(0)
    T = np.where(edge > .13, T * (1 - .3 * amount), T); T = np.where((-up[[0, 2]].min(0) > .13) & (edge < .06), T + .06 * amount, T)
    T = np.clip(T, .045, .97); k = np.clip(T / np.maximum(.02, L), .35, 2.2)[..., None]
    out = rgb * k; over = np.maximum(0, out.max(-1, keepdims=True) - 250) / 250; out = np.minimum(255, out + (255 - out) * np.clip(over, 0, .5))
    cool = np.array([18., 14., 44.]); dark = np.clip((.22 - T) / .22, 0, 1)[..., None] * .35 * amount; out = out * (1 - dark) + cool * dark      # shadows lean to the violet of the night
    o = s.copy(); ok = inner & ~keep; o[ok, :3] = np.clip(out[ok], 0, 255).astype(np.uint8); return o


# How much each of them needs; people in clear clothes only a little.
NEED = dict(rat=1.15, plaguerat=1.1, possum=1, bandit=1.1, crow=1.2, pigeon=1.2, bomber=1.15, seagull=1, moth=1.1, drone=1.1, hound=.9, k9=.9, skunk=.9, bruiser=1, sniper=.7, shaman=.6, officer=.45, catcher=.5, conductor=.4, guest=.4, kettle=.4, sludge=.4, ghostcat=.6, goldrat=.6, nest=.5, wisp=0)
