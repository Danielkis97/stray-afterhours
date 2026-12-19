"""Rooftop furniture: the city painter (gfx/city.ts) stamps these onto the roofs. Origin: middle of the front edge, on the roof."""
import math, random
import bpy, bmesh
from mathutils import Matrix, Vector
from kit import *


def brick(col, mortar='#8a8274', size=1.5, seed=0):
    """Bricks by position: rows along z, so walls need no unwrapping."""
    key = ('brick', col, mortar, size, seed)
    if key in MATS: return MATS[key]
    g = N('brick'); c = rgb(col)
    sp = g.n('ShaderNodeSeparateXYZ'); g.link(g.co, sp.inputs[0]); ad = g.n('ShaderNodeMath', operation='ADD'); g.link(sp.outputs[0], ad.inputs[0]); g.link(sp.outputs[1], ad.inputs[1])
    cb = g.n('ShaderNodeCombineXYZ'); g.link(ad.outputs[0], cb.inputs[0]); g.link(sp.outputs[2], cb.inputs[1])
    t = g.n('ShaderNodeTexBrick'); g.link(cb.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1
    t.inputs['Brick Width'].default_value = size * 2.6; t.inputs['Row Height'].default_value = size * 1.5; t.inputs['Mortar Size'].default_value = size * .17; t.inputs['Mortar Smooth'].default_value = .2
    t.inputs['Color1'].default_value = (*shade(c, .62), 1); t.inputs['Color2'].default_value = (*tuple(min(1, x * 1.25) for x in c), 1); t.inputs['Mortar'].default_value = (*shade(rgb(mortar), .45), 1)
    b = g.mix(g.mul(g.step(g.noise(.22 + seed * .01, 5), .45, .75), .6), t.outputs[0], shade(c, .3))
    b = g.mix(g.mul(g.step(g.ao(2), .9, .3), .7), b, (.012, .01, .018))
    g.set('Base Color', b); g.set('Roughness', .85)
    inv = g.n('ShaderNodeMath', operation='SUBTRACT'); inv.inputs[0].default_value = 1; g.link(t.outputs[1], inv.inputs[1]); g.bump(inv.outputs[0], .6, .4)
    MATS[key] = g.m; return g.m


def stone(col, wear=.6, seed=0): return painted(col, grime=.85, gloss=.85, wear=wear, seed=seed)


def fan(x, y, z, r, n=5):
    """A fan under a wire ring, lying on top of a box."""
    K = plain('#0d0f16', .5); B = plain('#aab2c2', .35, .6); W = plain('#c8ced8', .3, .7)
    up = Vector((0, 0, 1)); c = Vector((x, y, z))
    cyl(c - up * .4, c + up * .12, r, r, K); cyl(c + up * .1, c + up * .9, r * .24, r * .2, B)
    for i in range(n):
        a = i / n * math.tau; u = Vector((math.cos(a), math.sin(a), 0)); s = up.cross(u)
        bm = bmesh.new(); bm.faces.new([bm.verts.new(c + p) for p in (u * r * .2 - s * r * .12 + up * .3, u * r * .88 - s * r * .22 + up * .3, u * r * .88 + s * r * .26 + up * .75, u * r * .2 + s * r * .12 + up * .6)]); obj('blade', bm, B)
    k = 28
    for i in range(k):
        p = [c + up * .8 + Vector((math.cos(t), math.sin(t), 0)) * r * 1.02 for t in (i / k * math.tau, (i + 1) / k * math.tau)]; cyl(p[0], p[1], .42, .42, W, 6)


def roof_ac(v):
    P = painted(['#b4bcc8', '#9aa6b4', '#c4beb0'][v], rust=.35, grime=.8, gloss=.4, wear=.6, seed=200 + v); K = plain('#14161f'); S = plain('#8a909c', .4, .7)
    w = 13 if v == 1 else 9
    for x in (-w + 2, w - 2): box(x - 1, x + 1, .6, 9.6, 0, 1.6, K, .1)
    box(-w, w, 0, 11, 1.4, 9.6, P, .6)
    if v == 1: fan(-6, 5.6, 9.7, 4.3); fan(6.2, 5.6, 9.7, 4.3)
    else: fan(0, 5.6, 9.7, 4.5)
    if v == 2: cyl((9, 3, 5), (13, 3, 5), 1.5, 1.5, S); cyl((13, 3, 5), (13, 3, 0), 1.5, 1.5, S); ball((13, 3, 5), 1.5, S, 2)
    for i in range(int(w * 2 / 1.9) - 1): box(-w + 1.4 + i * 1.9, -w + 2.3 + i * 1.9, -.25, .3, 2.6, 8.2, K, 0)
    box(w - 3, w - 1, -.5, .2, 6.4, 8.2, glow('#6affb0', .5), .1)


def roof_vent(v):
    S = plain('#b4bccb', .28, .8); K = plain('#14161f')
    if v == 0:    # a turbine vent
        cyl((0, 4, 0), (0, 4, 4), 3.1, 2.8, painted('#8a929e', rust=.4, gloss=.4)); cyl((0, 4, 4), (0, 4, 4.8), 3.5, 3.5, S); ball((0, 4, 7.4), (3.2, 3.2, 2.9), K)
        for i in range(14):
            a = i / 14 * math.tau; pts = []
            for k in range(7): t = -1.2 + k * .4; r = math.cos(t) * 4.1; pts.append((math.cos(a + t * .3) * r, 4 + math.sin(a + t * .3) * r, 7.4 + math.sin(t) * 3.6))
            for p, q in zip(pts, pts[1:]): cyl(p, q, .5, .5, S, 6)
        cyl((0, 4, 10.6), (0, 4, 11.5), 1.6, 1.2, S)
    else:         # a goose neck
        P = painted('#8e96a4', rust=.5, gloss=.38, seed=210); pts = [(0, 5, 0), (0, 5, 8), (0, 4.4, 10.4), (0, 2.6, 11.6), (0, .8, 10.8), (0, .2, 8.6)]
        for a, b in zip(pts, pts[1:]): cyl(a, b, 2.2, 2.2, P); ball(b, 2.2, P, 2)
        cyl((0, .2, 8.8), (0, 0, 7.4), 2.3, 2.9, P); cyl((0, 5, 0), (0, 5, 1.2), 3.4, 3.2, P)


def roof_chimney(v):
    B = brick(['#a05a44', '#7e6258', '#8a5a6a'][v], seed=v); C = stone('#9a948c', seed=3); K = plain('#0c0a10', .9)
    box(-4.6, 4.6, 0, 7, 0, 15, B, .2); box(-5.4, 5.4, -.8, 7.8, 14.6, 16.6, C, .4)
    for x in ((-2.3, 2.3) if v != 1 else (0,)):
        T = plain('#b8683e', .7); cyl((x, 3.5, 16.4), (x, 3.5, 20.6), 1.7, 1.45, T); cyl((x, 3.5, 20), (x, 3.5, 20.9), 1.9, 1.9, T); cyl((x, 3.5, 20.8), (x, 3.5, 21), 1.3, 1.3, K)


def roof_stair(v):
    W = brick('#8a6a62', seed=4) if v == 0 else stone('#767a8c', seed=5); R = painted('#59607a', rust=.4, seed=221); D = painted(['#3a5a8a', '#8a3a3a'][v], rust=.3, gloss=.3, seed=222); K = plain('#101119')
    box(-10, 10, 0, 11, 0, 17, W, .25); box(-11, 11, -1.4, 12, 17, 18.4, R, .3)
    for i in range(7): box(-10.6 + i * 3.4, -10.1 + i * 3.4, -1.3, 11.9, 18.3, 19, R, .1)
    box(-2.6, 5.2, -.4, .2, 0, 13, K, 0); box(-1.8, 4.4, -.8, .1, 0, 12.2, D, .2); box(.1, 2.5, -1.1, -.6, 7.6, 10.4, glass('#1a2a44', '#ffd890', .9), .1); ball((3.6, -1.1, 5.6), .5, plain('#e0c070', .3, .8), 2)
    cyl((1.3, -.4, 14.6), (1.3, -2, 14.8), .4, .4, K, 8); cyl((1.3, -2, 14.8), (1.3, -2, 13.9), .5, 1.6, K); ball((1.3, -2, 13.8), .95, glow('#ffe0a0', 1.4), 2)
    box(-8.2, -4.6, -.4, .2, 7, 11, glass('#16243a', '#ffcf80', .5), .1); box(-8.6, -4.2, -.7, .2, 6.2, 7.2, stone('#a8a498'), .1)


def roof_tank(v):
    W = wood(['#96643e', '#7c5a48'][v], 'z', seed=6 + v); L = painted('#4c4650', rust=.6, gloss=.5, wear=.7, seed=230); H = plain('#2a2a34', .4, .7); R = painted(['#6a4a42', '#4f6070'][v], rust=.35, seed=231); cy = 8.4
    for x in (-6, 6):
        for y in (cy - 5.6, cy + 5.6): cyl((x, y, 0), (x * .93, y, 11.5), .8, .75, L, 8); box(x - 1.2, x + 1.2, y - 1.2, y + 1.2, 0, .8, L, .1)
    for a, b in ((-6, 6), (6, -6)): cyl((a, cy - 5.6, 1.6), (b * .95, cy - 5.6, 10), .35, .35, L, 6)
    box(-7.4, 7.4, cy - 7, cy + 7, 11, 12.2, L, .2); cyl((0, cy, 12), (0, cy, 27), 7.5, 7.5, plain('#1c120e'))
    for i in range(26): o = box(7.1, 8.1, -.86, .86, 12.2, 27, W, .12); o.matrix_world = Matrix.Translation((0, cy, 0)) @ Matrix.Rotation(i / 26 * math.tau, 4, 'Z')
    for z in (14.6, 19.6, 24.6): cyl((0, cy, z), (0, cy, z + .55), 8.35, 8.35, H, 40)
    cyl((0, cy, 26.8), (0, cy, 32.6), 9.2, .9, R, 14, smooth=False, bevel=.15); ball((0, cy, 33), 1., R, 2)
    for x in (8.9, 11): cyl((x, 4, .4), (x, 4, 25), .35, .35, L, 6)
    for i in range(11): cyl((8.9, 4, 2 + i * 2.2), (11, 4, 2 + i * 2.2), .28, .28, L, 6)


def roof_sky(v):
    F = painted('#6e7688', rust=.25, gloss=.35, seed=240); G = glass('#5a3a1a', '#ffce86', 1.0) if v else glass('#1c3650')
    box(-10, 10, 0, 12, 0, 3, F, .3); prism([(-9.2, 3), (0, 8), (9.2, 3)], .8, 11.2, G, .1)
    for y in (.6, 4.1, 7.7, 11.2):
        for s in (-1, 1): cyl((s * 9.4, y, 3.1), (0, y, 8.3), .42, .42, F, 6)
    cyl((0, .4, 8.3), (0, 11.5, 8.3), .6, .6, F, 8)
    for s in (-1, 1): cyl((s * 4.8, .5, 5.7), (s * 4.8, 11.4, 5.7), .36, .36, F, 6)


def bowl(c, r, depth, d, mat):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .001], context='VERTS')
    M = Matrix.Translation(c) @ Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for v in bm.verts: v.co = M @ Vector((v.co.x * r, v.co.y * r, v.co.z * depth))
    o = obj('bowl', bm, mat, smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .35; return o


def roof_dish(v):
    P = painted(['#d4d8e0', '#c8c0b0'][v], rust=.15, grime=.5, gloss=.4, wear=.4, seed=250 + v); S = plain('#555b6a', .4, .7); d = Vector((-.55 if v == 0 else .5, -.6, .7)).normalized(); c = Vector((0, 4, 8)); r = 6.2
    cyl((0, 4.6, 0), (0, 4.6, 7), .9, .8, S, 10); cyl((0, 4.6, 0), (0, 4.6, .8), 3, 3, S); bowl(c + d * 1.2, r, 2.4, d, P)
    u = d.orthogonal().normalized(); w = d.cross(u)
    for k in range(3): a = k / 3 * math.tau + .5; cyl(c + d * 1.2 + (u * math.cos(a) + w * math.sin(a)) * r * .9, c + d * 5.6, .28, .28, S, 6)
    ball(c + d * 5.8, 1.1, plain('#c84a4a', .35), 2)


def roof_mast(v):
    L = painted('#8c93a4', rust=.35, gloss=.35, wear=.6, seed=260); R = painted('#c84438', rust=.2, seed=261); h = 34 if v == 0 else 27; y = 2.5
    for s in ((-2.2, -1.2), (2.2, -1.2), (0, 2.2)): cyl((s[0], y + s[1], 0), (s[0] * .3, y + s[1] * .3, h * .72), .42, .36, L, 6)
    for i in range(6):
        z = 2 + i * h * .115; k = 1 - .7 * z / (h * .72); q = 1 - .7 * (z + h * .1) / (h * .72); s = 1 if i % 2 else -1
        cyl((-2.2 * k * s, y - 1.2 * k, z), (2.2 * q * s, y - 1.2 * q, z + h * .1), .26, .26, R if i % 2 else L, 6)
    cyl((0, y, h * .7), (0, y, h), .4, .3, L, 8)
    for z, w in (((.76, 5), (.84, 4), (.92, 3)) if v == 0 else ((.8, 4.4),)): cyl((-w, y, h * z), (w, y, h * z), .32, .32, L, 6)
    if v: cyl((-3, y - .8, h * .6), (-3, y - 1.5, h * .6), 2.6, 2.6, plain('#d8dce4', .4)); cyl((-3, y, h * .6), (0, y, h * .6), .4, .4, L, 6)
    ball((0, y, h + .7), 1.25, glow('#ff3a3a', 1.6), 2)


def roof_solar(v):
    F = plain('#aab0bc', .35, .7); C1 = glass('#16305e'); L = plain('#7c9cd0', .3)
    for k in range(3):
        x0 = -14.2 + k * 9.7; x1 = x0 + 8.9
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((x0, -.2, 1.6), (x1, -.2, 1.6), (x1, 11.4, 9.2), (x0, 11.4, 9.2))]); o = obj('pv', bm, C1); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .5; s.offset = 0
        at = lambda a, b: (x0 + (x1 - x0) * a, -.2 + 11.6 * b - .25, 1.6 + 7.6 * b + .45)
        for x in (x0 + 1, x1 - 1): cyl((x, 10.6, 0), (x, 10.6, 8.4), .4, .4, F, 6); cyl((x, 1, 0), (x, 1, 2), .4, .4, F, 6)
        for a in (0, 1): cyl(at(a, 0), at(a, 1), .4, .4, F, 6)
        for b in (0, 1): cyl(at(0, b), at(1, b), .4, .4, F, 6)
        cyl(at(.5, 0), at(.5, 1), .2, .2, L, 6)
        for b in (.25, .5, .75): cyl(at(0, b), at(1, b), .2, .2, L, 6)


def roof_garden(v):
    W = wood('#9a6a42', 'x', seed=9); E = plain('#241812', .95); rnd = random.Random(v + 3)
    for i in range(2): box(-11.4, 11.4, 0, 1, i * 2.7 + .1, i * 2.7 + 2.6, W, .2); box(-11.4, 11.4, 9.4, 10.4, i * 2.7 + .1, i * 2.7 + 2.6, W, .2)
    for s in (-11.4, 10.4): box(s, s + 1, 0, 10.4, 0, 5.4, W, .2)
    box(-10.6, 10.6, .8, 9.8, 0, 4.7, E, 0)
    if v == 2:    # a little greenhouse frame over the bed
        F = plain('#cfd6de', .4, .5); leaves([(-6, 5, 6.6, 3, 2.6), (0, 5, 7, 3.2, 3), (6, 5, 6.6, 3, 2.6)], 1500, 1.6, leaf('#2a7040', '#86d868', 3), 3)
        for x in (-10.6, -3.6, 3.6, 10.6):
            pts = [(x, .6, 4.8), (x, .6, 8.6), (x, 5.2, 12.6), (x, 9.8, 8.6), (x, 9.8, 4.8)]
            for a, b in zip(pts, pts[1:]): cyl(a, b, .36, .36, F, 6)
        for y, z in ((.6, 8.6), (5.2, 12.6), (9.8, 8.6), (.6, 5)): cyl((-10.6, y, z), (10.6, y, z), .36, .36, F, 6)
        return
    cl = [(-7.6 + i * 3.8, rnd.uniform(3.4, 6.6), 6.4 + rnd.uniform(0, 1.4), 2.6, 2.4) for i in range(5)]
    leaves(cl, 2100, 1.7, leaf(*[('#2a6a3a', '#84cc62'), ('#4a6a2a', '#b4d45c')][v % 2], v), v)
    for i in range(10): x = rnd.uniform(-9, 9); ball((x, rnd.uniform(1.2, 3.4), rnd.uniform(6.4, 9)), 1., plain([['#ff5a3a', '#ff7a4a', '#ffb04a'], ['#ffffff', '#ff8ac0', '#c88aff']][v % 2][i % 3], .4), 2)


def roof_laundry(v):
    S = plain('#6a7080', .4, .7); R = plain('#d8d8d0', .7); rnd = random.Random(v); w = 16; n = 16
    for x in (-w, w): cyl((x, 3, 0), (x, 3, 15), .55, .5, S, 8); cyl((x, .6, 14.4), (x, 5.4, 14.4), .4, .4, S, 6); cyl((x, 3, 0), (x, 3, .8), 1.8, 1.6, S, 12)
    sag = lambda x: 14.4 - 1.8 * (1 - (x / w) ** 2)
    for i in range(n): a = -w + 2 * w * i / n; b = -w + 2 * w * (i + 1) / n; cyl((a, 1.4, sag(a)), (b, 1.4, sag(b)), .2, .2, R, 5)
    x = -w + 2; cols = ['#f0e8d8', '#d84a4a', '#4a86d8', '#f0cc4a', '#62b878', '#c86ad0']; k = v
    while x < w - 4:
        cw = min(rnd.uniform(4, 6.4), w - 1 - x); h = rnd.uniform(6, 9.4); bm = bmesh.new(); g = []
        for j in range(7): g.append([bm.verts.new((x + cw * i / 8, 1.4 + math.sin(i * 1.1 + k) * .5 * (.3 + j / 6), sag(x + cw * i / 8) - h * j / 6)) for i in range(9)])
        for j in range(6):
            for i in range(8): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        o = obj('cloth', bm, plain(cols[k % 6], .85), smooth=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .25
        for q in (.1, .9): box(x + cw * q - .25, x + cw * q + .25, .8, 1.2, sag(x) - .9, sag(x) + .7, wood('#d8b070', 'z'), 0)
        x += cw + rnd.uniform(.6, 1.6); k += 1


def roof_pipe(v):
    w = (28, 16)[v]; m = (4, 2)[v]; P = painted('#9aa2b0', rust=.5, grime=.7, gloss=.38, seed=270 + v); Q = painted('#a8603c', rust=.5, seed=272); S = plain('#3a3f4c')
    cyl((-w, 3, 3.4), (w, 3, 3.4), 1.8, 1.8, P); cyl((-w, 6.4, 2.6), (w, 6.4, 2.6), 1.2, 1.2, Q)
    for s in (-w, w): ball((s, 3, 3.4), 1.8, P, 2); cyl((s, 3, 3.4), (s, 3, 0), 1.8, 1.8, P); ball((s, 6.4, 2.6), 1.2, Q, 2); cyl((s, 6.4, 2.6), (s, 6.4, 0), 1.2, 1.2, Q)
    for i in range(m): x = -w + w * 2 * (i + .5) / m; cyl((x - .6, 3, 3.4), (x + .6, 3, 3.4), 2.6, 2.6, P, bevel=.2); box(x + 3, x + 4, 1.2, 7.4, 0, 1.8, S, .1)
    x = w * .3; cyl((x, 3, 5), (x, 3, 7.4), .4, .4, S, 8); cyl((x, 3, 7.2), (x, 3, 7.8), 2., 2., plain('#d84438', .4), 20, bevel=.2)
