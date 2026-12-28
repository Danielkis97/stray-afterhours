"""Renders the figures (long jobs: quiet.ps1): blender --background --factory-startup --python art/figures/build.py -- <figure>:<frame,frame..> ... [--fast]"""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import fig, kit, quads, flyers, thugs, bosses, sewer, dwellers, pals, newcomers
ALL = {**flyers.FIGS, **thugs.FIGS, **sewer.FIGS, **dwellers.FIGS, **pals.FIGS, **newcomers.FIGS}; args = sys.argv[sys.argv.index('--') + 1:]; fast = '--fast' in args; CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True); s0 = fig.setup()
if os.environ.get("FIG_CPU"): s0.cycles.device = "CPU"   # beside a game the graphics card stays free
for a in args:
    if a.startswith('--'): continue
    name, _, sel = a.partition(':'); boss = name in bosses.KINDS
    if boss: mod, F, link = bosses.load(name); w, h, ax, ay, fn = 208, 178, 102, 172, mod.build; json.dump(link, open(os.path.join(CACHE, name + '.links'), 'w'))
    elif name in ALL: w, h, ax, ay, fr, fn = ALL[name]; F = dict(enumerate(fr))
    else: q = quads.QUADS[name]; w, h, ax, ay = q['w'] + 8, q['h'] + 4, round(q['w'] * .46) + 5, q['h'] - 2; F = dict(enumerate(quads.frames(name))); fn = lambda p: quads.quad(name, p)
    for k in ([k if boss else int(k) for k in sel.split(',')] if sel else list(F)):
        if '--queue' in args:      # several processes share the work: take a frame nobody has rendered or is rendering
            q = os.path.join(CACHE, f'{name}-{k}')
            if os.path.exists(q + '.json'): continue
            try: os.close(os.open(q + '.lock', os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
        t = time.time(); kit.clear(); fig.MARKS.clear(); fn(F[k])
        t1 = time.time(); p = os.path.join(CACHE, f'{name}-{k}'); m = fig.render(w, h, ax, ay, p, int(os.environ.get('FIG_SPP') or (32 if fast else 96))); json.dump(dict(name=name, k=str(k), w=w, h=h, ax=ax, ay=ay, marks=m), open(p + '.json', 'w')); os.path.exists(p + '.lock') and os.remove(p + '.lock'); print('DONE', name, k, round(t1 - t, 1), round(time.time() - t1, 1), flush=True)
