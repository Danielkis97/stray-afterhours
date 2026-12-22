"""py art/fx/preview.py out.png blast0 ... : the sheets in the game's fire colours at game size, enlarged."""
import sys, glob, os
from PIL import Image
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); FIRE = ["#ffffff", "#fff2a8", "#ffce3a", "#ff9420", "#f0501a", "#b02418"]; SMOKE = ["#8a6a68", "#65484f", "#46323f", "#2c2030"]
hx = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
def shade(im, n):
    a = np.asarray(im.convert("RGBA").resize((n, n), Image.BOX), float) / 255; R, G, A = a[..., 0], a[..., 1], a[..., 3]
    out = np.zeros((n, n, 4), np.uint8)
    hot = np.digitize(R, [0.10, 0.24, 0.42, 0.66, 0.9]); sm = np.digitize(G, [0.12, 0.26, 0.44])
    for k in range(1, 6): out[hot == k, :3] = hx((FIRE + FIRE)[5 - k])
    for k in range(4): out[(hot == 0) & (sm == k), :3] = hx(SMOKE[3 - k])
    out[..., 3] = np.where(A > 0.42, 255, 0); return Image.fromarray(out)
rows = []
for k in sys.argv[2:]:
    f = sorted(glob.glob(H + f"/cache/{k}_*.png")); row = Image.new("RGB", (len(f) * 192, 192), (42, 44, 64))
    for i, p in enumerate(f): m = shade(Image.open(p), 96).resize((192, 192), 0); row.paste(m, (i * 192, 0), m)
    rows.append(row)
o = Image.new("RGB", (max(r.width for r in rows), 192 * len(rows)), (42, 44, 64))
for i, r in enumerate(rows): o.paste(r, (0, i * 192))
o.save(sys.argv[1])
