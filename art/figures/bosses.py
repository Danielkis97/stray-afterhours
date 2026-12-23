"""The bosses: their poses come from the game (poses.cjs, poses.json), their models from one module each."""
import importlib, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); KINDS = [k for k in ('fatcat', 'ratking', 'gatorking', 'pigeonqueen', 'silverback', 'madamenine', 'scrapjaw', 'mothmother', 'landlord', 'dogcatcher', 'broodmother') if os.path.exists(os.path.join(HERE, k + '.py'))]


def load(kind):
    """(module, frames, links): '<phase><animation><frame>' -> pose. Poses that make the same picture are rendered once."""
    m = importlib.import_module(kind); D = json.load(open(os.path.join(HERE, 'poses.json')))[kind]; F, seen, link = {}, {}, {}
    for v in (0, 1):
        for n, q in D[v].items():
            if getattr(m, 'never', lambda n, v: False)(n, v): continue      # a move this phase does not have
            q = {**(m.norm(q, v, n) if getattr(m, 'named', False) else m.norm(q, v)), 'rage': v}; key = json.dumps(q, sort_keys=True); name = f'{v}{n}'
            if key not in seen: seen[key] = name; F[name] = q
            link[name] = seen[key]
    return m, F, link
