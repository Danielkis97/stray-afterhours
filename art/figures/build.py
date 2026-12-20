"""Renders the figures: blender --background --factory-startup --python art/figures/build.py -- <figure>:<frame,frame..> ... [--fast]"""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import fig, kit, quads, flyers, thugs
try: import fatcat
except ImportError: fatcat = None
ALL = {**flyers.FIGS, **thugs.FIGS}; args = sys.argv[sys.argv.index('--') + 1:]; fast = '--fast' in args; CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True); fig.setup()
for a in args:
    if a.startswith('--'): continue
    name, _, sel = a.partition(':'); boss = name in ('fatcat',)
    if boss: F = fatcat.frames(); w, h, ax, ay, fn = 208, 178, 102, 172, fatcat.build
    elif name in ALL: w, h, ax, ay, fr, fn = ALL[name]; F = dict(enumerate(fr))
    else: q = quads.QUADS[name]; w, h, ax, ay = q['w'] + 8, q['h'] + 4, round(q['w'] * .46) + 5, q['h'] - 2; F = dict(enumerate(quads.frames(name))); fn = lambda p: quads.quad(name, p)
    for k in ([k if boss else int(k) for k in sel.split(',')] if sel else list(F)):
        t = time.time(); kit.clear(); fig.MARKS.clear(); fn(F[k])
        t1 = time.time(); p = os.path.join(CACHE, f'{name}-{k}'); m = fig.render(w, h, ax, ay, p, 32 if fast else 96); json.dump(dict(name=name, k=str(k), w=w, h=h, ax=ax, ay=ay, marks=m), open(p + '.json', 'w')); print('DONE', name, k, round(t1 - t, 1), round(time.time() - t1, 1), flush=True)
