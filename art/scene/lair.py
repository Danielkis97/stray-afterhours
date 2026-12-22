"""Mother Murk's lair, the picture behind her entrance: a drain with teeth, a hill of eggs, still water.
  FIG_CPU=1 blender --background --factory-startup -t 6 --python art/scene/lair.py -- <out.png> [samples]     (then pack.py)"""
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'figures'), os.path.join(HERE, '..', 'street')]
import bpy
import fig, kit
from fig import V
from depths import skull, bone
from mathutils import Matrix
out = sys.argv[sys.argv.index('--') + 1:]; n = int(out[1]) if len(out) > 1 else 48; TAU = math.tau
s = kit.setup(); kit.clear()
if os.environ.get('FIG_CPU'): s.cycles.device = 'CPU'
for o in list(bpy.data.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
s.world.node_tree.nodes['Background'].inputs[1].default_value = .16
rnd = random.Random(9); ball, cyl, box, plain, glow = kit.ball, kit.cyl, kit.box, kit.plain, kit.glow


def light(p, col, power, size=20):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = power; l.color = kit.rgb(col); l.shadow_soft_size = size; o = bpy.data.objects.new('l', l); o.location = p; s.collection.objects.link(o)


def ring(c, R, r, mat, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=14, location=c, rotation=rot); o = bpy.context.object; o.data.materials.append(mat); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return o


# --- the wall, stone by stone, with a round hole for the drain
C, R = V((0, 60, 92)), 58; stones = [plain(c, .7) for c in ('#23404c', '#1c3440', '#2c4c58', '#203a4a')]
box(-260, 260, 73, 76, -20, 230, plain('#0a161c', .9)); kit.cut(bpy.context.scene.collection.objects[-1], cyl(C + V((0, -40, 0)), C + V((0, 60, 0)), R + 1, R + 1, plain('#0a161c', .9), 48))
for j in range(24):
    z = -8 + j * 9.4; x = -216 + (j % 2) * 9
    while x < 216:
        w = 15 + rnd.random() * 7; cx = x + w / 2
        if math.hypot(cx - C.x, z + 4.5 - C.z) > R + 9: d = rnd.random() * 2.4; box(x + .5, x + w - .5, 60 - d, 74, z + .5, z + 8.9, stones[rnd.randrange(4)], 1.1)
        x += w
for k in range(30):       # the arch round the hole
    a = k / 30 * TAU; m = Matrix.Translation(C + V((math.cos(a) * (R + 6), -3, math.sin(a) * (R + 6)))) @ Matrix.Rotation(-a, 4, 'Y'); o = box(-6.5, 6.5, -5, 14, -6.9, 6.9, stones[k % 4] if k % 5 else plain('#355a62', .6), 1.6); o.matrix_world = m
ring(C + V((0, -4, 0)), R - .5, 3.4, kit.painted('#7a4a34', .6, .7, .4, metal=.4)); ring(C + V((0, 2, 0)), R - 5, 4, plain('#a83a5a', .2))
iv = plain('#f4e8c8', .25)
for q, (rr, m, l, w) in enumerate(((R - 4, 26, 21, 4.4), (R - 14, 20, 15, 3.3))):      # it has grown teeth
    for k in range(m): a = (k + q * .5) / m * TAU; e = C + V((math.cos(a) * rr, 2 + q * 12, math.sin(a) * rr)); L = l * (.8 + rnd.random() * .4); cyl(e, e + V((-math.cos(a) * L, -7 - q * 2, -math.sin(a) * L)), w, .3, iv, 12)
ring(C + V((0, 16, 0)), R - 14, 3.4, plain('#7c2444', .25)); ring(C + V((0, 34, 0)), R - 24, 5, plain('#46142c', .4)); cyl(C + V((0, 80, 0)), C + V((0, 81, 0)), R * 1.4, R * 1.4, glow('#1c8f86', .5), 48); [ring(C + V((0, 44 + k * 12, 0)), R - 26 - k * 5, 4, plain(('#2c5a5c', '#1f4648')[k % 2], .4)) for k in range(4)]; cyl(C + V((0, 78, 0)), C + V((0, 79, 0)), 15, 15, glow('#7af4dc', .95), 40); light(C + V((0, 40, 0)), '#5affd8', 70000, 14); light((0, -30, 150), '#6ae0d0', 90000, 40); light((-150, -90, 150), '#5a7ae0', 120000, 50); light((150, -90, 150), '#8a5ae0', 100000, 50)
# --- side pipes, slime and hanging clutches
rust = kit.painted('#8a5636', .8, .7, .45, metal=.4); slime = plain('#7ae0a0', .12)
for sx in (-1, 1):
    x = sx * 128; cyl((x, 50, 200), (x, 50, 108), 11, 11, rust, 28); ball((x, 50, 108), (12.5, 12.5, 12.5), rust, 4); cyl((x, 50, 108), (sx * 172, 50, 108), 11, 11, rust, 28)
    for z in (168, 132): ring((x, 50, z), 12.4, 2.4, rust, (0, 0, 0))
    for k in range(6): X = x + sx * (6 + k * 6); L = 8 + rnd.random() * 22; cyl((X, 38.5, 100), (X, 38.5, 100 - L), 1.7, .7, slime, 10); ball((X, 38.5, 100 - L), (1.6, 1.6, 2.4), slime, 2)
W, skin = plain('#5a2a26', .4), fig.cloth(None, rough=.25, wrinkle=.4, scale=.3, gloss=.7)
eggs = ['#ff9c24', '#ffb43a', '#ffcf66']


def yolk(c):
    if ('yolk', c) in kit.MATS: return kit.MATS[('yolk', c)]
    g = kit.N('yolk'); q = kit.rgb(c); g.set('Base Color', q); g.set('Roughness', .16); g.set('Emission Color', kit.shade(q, .8) if c != eggs[2] else q); g.set('Emission Strength', .42); g.set('Coat Weight', .8); kit.MATS[('yolk', c)] = g.m; return g.m


def egg(p, r, k=0):
    ball(p, (r, r * .85, r * 1.18), yolk(eggs[k % 3]), 4); ring(p + V((0, -r * .12, 0)), r * 1.03, r * .1, plain('#6a2c1e', .25)).scale = (1, 1.15, 1); q = k * 1.9; ball(p + V((math.cos(q) * r * .2, -r * .74, math.sin(q) * r * .25)), (r * .46, r * .1, r * .55), plain('#5a2408', .5), 3); ball(p + V((-r * .36, -r * .78, r * .58)), (r * .19, r * .08, r * .26), glow('#fff6d8', 2), 2)


for i, (x, z, r, y) in enumerate(((-88, 132, 9, 30), (-104, 112, 7, 26), (90, 140, 8, 34), (104, 118, 10, 24), (76, 158, 6, 40), (-72, 156, 6.4, 40), (-140, 78, 8, 10), (142, 84, 7.6, 12))):
    egg(V((x, y, z)), r, i)
    for q in (-1, 0, 1): cyl((x + q * r * .5, y, z + r * .9), (x + q * r * 1.6, y + 8, 196), .9, .7, W, 8)
# --- the hill
S = fig.Skin(); S.step = 1.2; S.blob((0, 8, 4), (74, 34, 22), '#4a2220').blob((-4, 14, 20), (46, 24, 24), '#8a4a30').blob((30, 10, 12), (34, 22, 18), '#7a3e2a').blob((-36, 8, 10), (34, 22, 17), '#7a3e2a')
for i in range(17): a = i / 17 * TAU; c, q = math.cos(a), math.sin(a); r = 98 + (i % 3) * 16; S.chain([V((c * 56, 6 + q * 24, 9)), V((c * 80, 4 + q * 34, 6)), V((c * r, 2 + q * 44, 1))], (8, 5.4, 1.6), '#4a2220')
S.build(1.3, mat=skin, relax=3)
hill = [(-2, 40, 13.5), (-24, 33, 10.5), (21, 34, 11.4), (-42, 21, 9.2), (42, 22, 9.8), (2, 21, 12), (-19, 14, 9.6), (24, 13, 10), (-60, 11, 7.4), (61, 11, 7.6), (-36, 6, 7.2), (6, 5, 7.6), (43, 4, 7), (-10, 55, 7.6), (12, 56, 6.6), (-52, 1, 5), (76, 3, 5.4), (-76, 3, 5.6)]
for i, (x, z, r) in enumerate(hill): egg(V((x, -14 - (44 - z) * .35, z + 4)), r, i)
light((0, -60, 58), '#ffb050', 16000, 26); light((-60, -50, 30), '#ff9a3a', 6000, 14); light((64, -50, 30), '#ff9a3a', 6000, 14)
b = plain('#eadfc2', .5)
for x, y, z, k, a in ((-96, -50, 6, 2.5, .3), (92, -52, 6, 2.9, -.4), (112, -44, 4, 2., .2), (-120, -40, 4, 1.8, -.2), (34, -62, 3, 2., .1)): skull(x, y, z + 3, k, a, b)
for i in range(6): x = -84 + i * 8; cyl((x, -48, 0), (x + 4, -52, 15 - i), 1.5, 1.2, b, 10); cyl((x + 4, -52, 15 - i), (x + 11, -52, 24 - i * 1.6), 1.2, .5, b, 10)
for x0, x1, y in ((58, 82, -62), (-64, -40, -66), (100, 124, -60)): bone(V((x0, y, 3)), V((x1, y + 6, 5)), 1.6)
# --- the water before it, and rubble at the sides
g = kit.N('water'); g.set('Base Color', (.004, .02, .024)); g.set('Roughness', .07); g.set('Specular IOR Level', .9); g.bump(g.noise(.09, 3, .5, (1, .35, 1)), .22, 1.6); o = box(-240, 240, -260, 62, -14, -2.2, g.m); 
for i in range(26): sx = rnd.choice((-1, 1)); x = sx * (118 + rnd.random() * 46); y = -120 + rnd.random() * 90; r = 6 + rnd.random() * 10; o = box(-r, r, -r * .7, r * .7, -r * .6, r * .6, stones[i % 4], 1.4); o.matrix_world = Matrix.Translation((x, y, r * .2)) @ Matrix.Rotation(rnd.random() * 3, 4, 'Z') @ Matrix.Rotation(rnd.random() * .5, 4, 'X')
for i in range(9): x = rnd.uniform(-130, 130); y = rnd.uniform(-140, -70); egg(V((x, y, -1)), 2.6 + rnd.random() * 2, i)
# --- the picture
w, h, EL = 320, 179, math.radians(9); cam = s.camera; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1280, 716, 100; s.render.film_transparent = False
cam.data.type = 'PERSP'; cam.data.lens = 62; cam.data.clip_end = 3000; cam.location = (0, -570, 122); cam.rotation_euler = (math.pi / 2 - math.radians(4.8), 0, 0)
s.cycles.samples = n; s.cycles.use_denoising = True; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.filepath = os.path.splitext(os.path.abspath(out[0]))[0] + '.exr'; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(s.render.filepath); import array; a = array.array('f', bytes(1280 * 716 * 16)); im.pixels.foreach_get(a); open(os.path.splitext(os.path.abspath(out[0]))[0] + '.raw', 'wb').write(a.tobytes()); os.remove(s.render.filepath); print('DONE lair')
