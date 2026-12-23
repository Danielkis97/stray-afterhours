"""Collects the FOOT tables (collision sizes) of the open-world models for the game: py art/street/feet.py"""
import ast, json, os
H = os.path.dirname(os.path.abspath(__file__)); out = {}
for m in ('trees', 'plants', 'homely', 'outland', 'sights'):
    f = os.path.join(H, m + '.py')
    if not os.path.exists(f): continue
    for n in ast.parse(open(f, encoding='utf8').read()).body:
        if isinstance(n, ast.Assign) and any(getattr(t, 'id', '') == 'FOOT' for t in n.targets):
            for k, v in ast.literal_eval(n.value).items(): out[k] = list(v) if isinstance(v, (tuple, list)) else v
json.dump(out, open(os.path.join(H, '..', '..', 'src', 'night', 'gfx', 'street', 'feet.json'), 'w'), separators=(',', ':'), sort_keys=True); print('FEET', len(out))
