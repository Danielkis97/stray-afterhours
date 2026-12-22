"""lair.raw (1280 x 716, linear) -> a painting in game pixels, 640 x 358 doubled: py art/scene/pack.py <in.raw> <out.webp>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.fromfile(sys.argv[1], np.float32).reshape(716, 1280, 4)[::-1, :, :3].astype(float); a = a.reshape(358, 2, 640, 2, 3).mean((1, 3)) * float(sys.argv[3] if len(sys.argv) > 3 else 1.)
hot = np.clip(a - .75, 0, 3); im = [Image.fromarray(np.uint8(np.clip(hot[..., k] * 90, 0, 255))).filter(ImageFilter.GaussianBlur(9)) for k in range(3)]; a = a + np.stack([np.asarray(i) / 255. for i in im], -1) * .5      # light bleeds a little
a = a / (1 + a * .28); a = np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - .055); g = a @ np.array([.3, .59, .11]); a = g[..., None] + (a - g[..., None]) * 1.25
blur = np.stack([np.asarray(Image.fromarray(np.uint8(np.clip(a[..., k], 0, 1) * 255)).filter(ImageFilter.GaussianBlur(1.2))) / 255. for k in range(3)], -1); a = np.clip(a + (a - blur) * .8, 0, 1)
q = Image.fromarray(np.uint8(a * 255)).quantize(72, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE).convert('RGB'); q.resize((1280, 716), 0).save(sys.argv[2], quality=88, method=6); print(sys.argv[2])
