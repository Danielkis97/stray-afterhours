"""A painted scene -> the big pixels of the game: 360 x 201 in 40 colours, shown at whole steps (main.ts sceneSize).
py art/scene/raster.py <in> <out.webp>   The lairs, the roof and the wet alley were smooth paintings until 26.12.; the figures in front are not."""
import sys
from PIL import Image, ImageEnhance, ImageFilter
B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; W, H = 360, 201
im = im.filter(ImageFilter.GaussianBlur(w / W * .28)).resize((W, H), Image.Resampling.BOX).filter(ImageFilter.UnsharpMask(1.1, 130, 2)); im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.08)).enhance(1.1)
pal = im.quantize(40, method=Image.Quantize.MEDIANCUT, kmeans=2); p = im.load()
for y in range(H):                      # soft areas become steps: a small ordered dither before the palette
    for x in range(W): d = (B[(y & 3) * 4 + (x & 3)] / 15 - .5) * 9; p[x, y] = tuple(max(0, min(255, int(v + d))) for v in p[x, y])
im.quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB').save(sys.argv[2], lossless=True, method=6); print(sys.argv[2], im.size)
