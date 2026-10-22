"""Turn high-resolution Blender renders into crisp pixel sprites.

Downsample with area averaging, harden alpha, reduce the palette and wrap
every silhouette in a one-pixel ink outline so sprites read on dark streets.
"""
import numpy as np
from PIL import Image

INK = (23, 27, 43)


def pixelate(img: Image.Image, size: int, colors: int = 28, outline=True) -> Image.Image:
    img = img.convert('RGBA')
    small = img.resize((size, size), Image.Resampling.BOX)
    a = np.array(small).astype(np.int32)
    alpha = a[..., 3]
    solid = alpha > 110
    # Un-premultiply soft edges before we harden them.
    rgb = a[..., :3]
    a[..., 3] = np.where(solid, 255, 0)
    out = Image.fromarray(np.dstack([rgb, a[..., 3]]).astype(np.uint8), 'RGBA')
    if colors:
        q = out.convert('RGB').quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
        out = Image.fromarray(np.dstack([np.array(q), a[..., 3]]).astype(np.uint8), 'RGBA')
    if outline:
        arr = np.array(out)
        mask = arr[..., 3] > 0
        grown = mask.copy()
        grown[1:, :] |= mask[:-1, :]
        grown[:-1, :] |= mask[1:, :]
        grown[:, 1:] |= mask[:, :-1]
        grown[:, :-1] |= mask[:, 1:]
        edge = grown & ~mask
        arr[edge] = (*INK, 255)
        out = Image.fromarray(arr, 'RGBA')
    return out


def sheet(images, columns, scale=1, bg=None):
    w, h = images[0].size
    rows = (len(images) + columns - 1) // columns
    canvas = Image.new('RGBA', (w * columns, h * rows), bg or (0, 0, 0, 0))
    for i, im in enumerate(images):
        canvas.paste(im, ((i % columns) * w, (i // columns) * h), im)
    if scale != 1:
        canvas = canvas.resize((canvas.width * scale, canvas.height * scale), Image.Resampling.NEAREST)
    return canvas


if __name__ == '__main__':
    import sys, glob, os
    src, size, dst = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    files = sorted(glob.glob(os.path.join(src, '*.png')))
    ims = [pixelate(Image.open(f), size) for f in files]
    sheet(ims, 8, 4, (52, 57, 76, 255)).save(dst)
    print('SHEET', dst, len(ims))
