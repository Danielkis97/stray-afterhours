"""The last train of the Lost Line (floor five of The Depths): a metro of the thirties that never stopped running.
Built along x with its nose to the right, centred on the origin; a quarter turn makes it come at the camera or leave it."""
import math, random
import bpy, bmesh
from kit import *

L, D = 62, 31      # half length, half width


def loft(profile, x0, x1, mat, bevel=.5):
    """A cross-section (y, z) pulled along x."""
    bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for y, z in profile]; b = [bm.verts.new((x1, y, z)) for y, z in profile]
    bm.faces.new(a); bm.faces.new(b[::-1]); n = len(a)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return obj('loft', bm, mat, bevel)


def hull(z0, z1, inset=0.): d = D - inset; return [(-d, z0), (d, z0), (d, z1), (-d, z1)]


def metro(v):
    head, tail, way = v in (1, 3), v == 4, v >= 2       # way: running up or down the picture
    red = painted('#7c2430', rust=.4, grime=.6, gloss=.3, coat=.4, seed=3); cream = painted('#c9bd9c', rust=.35, grime=.7, gloss=.35, coat=.3, seed=5)
    roof = painted('#5a5f68', rust=.6, grime=.8, gloss=.5, metal=.4, seed=7); dark = plain('#14161e', .6); iron = painted('#4a4e58', rust=.6, gloss=.4, metal=.6, seed=2); brass = plain('#d0a04a', .25, .9)
    ghost = glow('#7affd8', 1.3); warm = glow('#fff0b8', 3.2); stop = glow('#ff2a2a', 2.6); shine = glow('#e8fff6', 2.2)
    x1 = L - 5 if head or tail else L - 1
    box(-L + 3, x1 - 2, -D + 5, D - 5, 0, 7, dark, .5)
    for bx in (-40, 38):
        for s in (-1, 1):
            box(bx - 15, bx + 15, s * (D - 3) - 1.5, s * (D - 3) + 1.5, 2, 6.4, iron, .5)
            for q in (-9, 9): cyl((bx + q, s * (D - 2.6), 3.6), (bx + q, s * (D - .6), 3.6), 3.6, 3.6, iron)
    loft(hull(6, 24), -L + 1, x1, red); loft(hull(24, 41, .5), -L + 1, x1, cream); loft(hull(23.2, 25, -.6), -L + 1, x1, brass, .2); loft(hull(6, 8, -.8), -L + 1, x1, iron, .2); loft(hull(40, 42, -.9), -L + 1, x1, iron, .3)
    loft([(-D - .3, 41.6), (D + .3, 41.6), (D - 3, 46.5), (D - 10, 49.6), (0, 51), (-D + 10, 49.6), (-D + 3, 46.5)], -L + 1.4, x1 - .4, roof, .6)
    for x in range(-54, 56, 9): loft([(-D + 3, 46.6), (D - 3, 46.6), (D - 10, 50.2), (0, 51.7), (-D + 10, 50.2)], x - .5, x + .5, iron, .1)
    for x in (-38, 0, 34):     # ventilators, and light leaking out of the hatches
        box(x - 8, x + 8, -7, 7, 50, 54, iron, .8); [box(x - 6.6, x + 6.6, y - .5, y + .5, 53.9, 54.5, ghost, 0) for y in (-4, 0, 4)]
    for s in (-1, 1): cyl((-L + 2, s * 17, 50), (x1 - 2, s * 17, 50), .7, .7, brass, 10)
    for s in (-1, 1):          # windows and doors down both sides
        y = s * D
        def pane(a, b, z0, z1, m, out): box(a, b, min(y, y + s * out), max(y, y + s * out), z0, z1, m, .25)
        for x in (-51, -39, -13, -1, 11, 37, 49):
            if x > x1 - 8: continue
            pane(x - 5, x + 5, 26.6, 39, iron, .7); pane(x - 4, x + 4, 27.8, 37.8, ghost, 1.); pane(x - 4.4, x + 4.4, 34.2, 34.9, iron, 1.3)
        for x in (-26, 24):
            pane(x - 7.4, x + 7.4, 8, 40, iron, .8); [pane(x + q - 3.1, x + q + 3.1, 9, 39, red, 1.4) for q in (-3.4, 3.4)]; [pane(x + q - 2, x + q + 2, 26, 37, ghost, 1.8) for q in (-3.4, 3.4)]; pane(x - 9, x + 9, 5.6, 7, brass, 2.4)
        # Somebody still rides it.
        for x, h in ((-38, 6.6), (12, 7.2), (-14, 6)): pane(x - 1.9, x + 1.9, 27.8, 27.8 + h * .62, dark, 1.35); cyl((x, y, 27.8 + h * .84), (x, y + s * 1.4, 27.8 + h * .84), 1.7, 1.7, dark, 12)
        if s < 0 and not v: label('LOST LINE', -1, -D - 1, 15.6, 6.3, cream, bold=.03)
    if head or tail:           # the face: a round brow, two panes, a lamp under the roof, and teeth where the buffer was
        loft([(-D + 2, 6), (D - 2, 6), (D - 2, 24), (-D + 2, 24)], x1, L - 1, red, 1.4); loft([(-D + 3, 24), (D - 3, 24), (D - 4, 41), (-D + 4, 41)], x1, L - 2, cream, 1.4); loft([(-D + 4, 41), (D - 4, 41), (D - 11, 48), (0, 50), (-D + 11, 48)], x1, L - 2, roof, 1)
        f = L - 2
        for s in (-1, 1):
            a, b = sorted((s * 4, s * 22)); box(f, f + 1, a - 1, b + 1, 26.4, 38.8, iron, .3); box(f + .6, f + 1.4, a, b, 27.6, 37.8, ghost if head else plain('#1c3a3c', .1), .3)
            cyl((f, s * 21, 16), (f + 3, s * 21, 16), 5.2, 5.6, brass, 24); cyl((f + 2.6, s * 21, 16), (f + 3.6, s * 21, 16), 4.3, 4.3, warm if head else stop, 24)
        box(f, f + 1.6, -13, 13, 42, 47.6, iron, .4); box(f + 1.2, f + 2, -12, 12, 42.8, 46.8, dark, 0)
        o = label('LAST' if head else '404', 0, 0, 0, 4.8, glow('#ffc04a', 2.4), bold=.04); o.matrix_world = Matrix.Translation((f + 2.3, 0, 44.6)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
        if head: cyl((f, 0, 21), (f + 3, 0, 21), 3.4, 3.8, brass, 24); cyl((f + 2.6, 0, 21), (f + 3.6, 0, 21), 2.9, 2.9, shine, 24)
        box(f, f + 4, -D + 3, D - 3, 7, 10, iron, .6)
        iv = plain('#e8dcc0', .4)
        for i in range(9): y = -20 + i * 5; cyl((f + 1, y, 9), (f + 6.5, y * 1.06, .6), 1.9, .3, iv, 10)
    if way: turn(-math.pi / 2)
