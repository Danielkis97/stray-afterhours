"""Renders the street props in Blender (Cycles). Then run pack.py with a normal Python to make the game atlas.

    blender --background --factory-startup --python art/street/build.py -- [names...] [--fast]
    py art/street/pack.py

With names, only those props are rendered again. The raw renders go to art/street/cache, which is not in git.
"""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit, models

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
fast = '--fast' in args; want = [a for a in args if not a.startswith('--')]
CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True)
s = kit.setup()
if os.environ.get('FIG_CPU'): s.cycles.device = 'CPU'   # beside a game the graphics card stays free
for name, (fn, variants, w, h, ax, ay) in models.PROPS.items():
    if want and name not in want: continue
    size = (w, h, ax, ay)
    for v in variants:
        if isinstance(size[0], dict): w, h, ax, ay = size[0][v]    # {variant: (w, h, ax, ay)} for variants of different sizes
        t = time.time(); kit.clear(); fn(v); p = os.path.join(CACHE, f'{name}-{v}')
        kit.render(w, h, ax, ay, p, 24 if fast else 128)
        json.dump(dict(name=name, v=v, w=w, h=h, ax=ax, ay=ay), open(p + '.json', 'w'))
        print('DONE', name, v, round(time.time() - t, 1), flush=True)
