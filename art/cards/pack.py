"""py art/cards/pack.py : the rendered backdrops as one strip of game pixels (src/night/gfx/cardart/scenes.png), 40 colours each."""
import json, os
from PIL import Image, ImageEnhance
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', '..', 'src', 'night', 'gfx', 'cardart'); NAMES = ['fire', 'frost', 'volt', 'toxic', 'none', 'gold']
os.makedirs(OUT, exist_ok=True); have = [n for n in NAMES if os.path.exists(f'{H}/cache/{n}.png')]; strip = Image.new('RGB', (100 * max(1, len(have)), 86))
for i, n in enumerate(have):
    m = Image.open(f'{H}/cache/{n}.png').convert('RGB').resize((100, 86), Image.LANCZOS)
    m = ImageEnhance.Color(ImageEnhance.Contrast(m).enhance(1.12)).enhance(1.2).quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB'); strip.paste(m, (i * 100, 0))
strip.save(f'{OUT}/scenes.png', optimize=True); json.dump(have, open(f'{OUT}/scenes.json', 'w')); print(have, os.path.getsize(f'{OUT}/scenes.png') // 1024, 'KB')
