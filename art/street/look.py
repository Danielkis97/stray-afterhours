"""Contact sheet of full-size renders: py look.py out.png cols name..."""
import sys, os, glob
from PIL import Image
out, cols, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
H = os.path.dirname(os.path.abspath(__file__))
fs = [f for n in names for f in sorted(glob.glob(os.path.join(H, 'cache', n + '-[0-9]*-hd.png')))]
ims = [Image.open(f).convert('RGB') for f in fs]; w = max(i.width for i in ims); h = max(i.height for i in ims)
s = Image.new('RGB', (w * cols, h * -(-len(ims) // cols)), (52, 54, 70))
for i, im in enumerate(ims): s.paste(im, (i % cols * w, i // cols * h + h - im.height))
if s.width > 2000: s = s.resize((2000, s.height * 2000 // s.width), Image.LANCZOS)
s.save(out)
