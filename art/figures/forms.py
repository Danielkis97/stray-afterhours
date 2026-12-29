"""Which way the skin of every rendered figure and street prop faces: builds a frame like build.py does and renders only its
normals and a mark for what shines (no lights, one ray, one thread). The rest is done by forms_pack.py, which also starts this:

    blender --background --factory-startup -t 1 --python art/figures/forms.py -- silverback figures:bruiser street:car ... [--one <frame>]
"""
import sys, os, json, math, time
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); STREET = os.path.join(HERE, '..', 'street'); sys.path[:0] = [HERE, STREET]
os.environ.setdefault('FIG_SS', '6')
import array, bpy, bmesh, kit; from mathutils import Matrix, Vector as V
OUT = os.path.join(HERE, 'cache-n'); os.makedirs(OUT, exist_ok=True); ME = int(os.environ.get('FORM_WORKER') or 0); SS = kit.SS
GLASS = ('glass', 'pane', 'shield', 'iceskin', 'icem', 'iceback', 'metal')


class Balls:
    """fig.Skin puts hundreds of balls into one mesh, and every ball more makes the next one slower. This collects the same
    balls in lists: the skin comes out the same, in a fraction of the time."""
    ONE = {}
    def __init__(s): s.verts = []; s.faces = []; s.n = 0
    def ball(s, _bm, subdivisions, radius, matrix):
        if subdivisions not in Balls.ONE:
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1); bm.verts.index_update(); Balls.ONE[subdivisions] = [v.co.copy() for v in bm.verts], [i for f in bm.faces for i in (v.index for v in f.verts)]; bm.free()
        co, tri = Balls.ONE[subdivisions]; m = matrix @ Matrix.Diagonal((radius, radius, radius, 1)); n = s.n; put = s.verts.extend
        for v in co: put(m @ v)
        s.faces.extend([n + i for i in tri]); s.n += len(co)
    def to_mesh(s, me):
        k = len(s.faces) // 3; me.vertices.add(s.n); me.vertices.foreach_set('co', array.array('f', s.verts)); me.loops.add(len(s.faces)); me.loops.foreach_set('vertex_index', s.faces); me.polygons.add(k); me.polygons.foreach_set('loop_start', list(range(0, 3 * k, 3))); me.update(calc_edges=True)
    def free(s): pass


def quick(fig):
    class ops: create_icosphere = staticmethod(lambda bm, **k: bm.ball(bm, **k))
    class fake: new = Balls
    fake.ops = ops; old = fig.Skin.build; none = V((0, 0, 0))
    def build(skin, vox=.3, strands=0, *a, **k):
        fig.bmesh = fake
        if not strands: skin.at = lambda p: (none, none, 0)      # without fur nobody asks for the colour of the skin
        try: return old(skin, vox, strands, *a, **k)
        finally: fig.bmesh = bmesh; skin.__dict__.pop('at', None)
    fig.Skin.build = build


def shines(m):
    """Metal, glass and lacquer, told by what the material is made of; the value counts only where nothing is linked to it."""
    if m.name.split('.')[0] in GLASS: return True
    b = m.node_tree.nodes.get('Principled BSDF')
    if not b: return False
    v = lambda k: 0. if b.inputs[k].is_linked else b.inputs[k].default_value
    return v('Metallic') >= .3 or v('Coat Weight') >= .3 or 0 < v('Roughness') <= .36


def bare(m):
    """Only the relief of a material is wanted: its colours (and the slow occlusion behind them) are cut off. The direction goes
    into a picture of its own: the pass for normals turns round what is seen from behind, and with it the hairs along the edge."""
    t = m.node_tree; b = t.nodes.get('Principled BSDF'); out = t.nodes.new('ShaderNodeOutputAOV'); out.aov_name = 'way'
    if b and b.inputs['Normal'].is_linked: t.links.new(b.inputs['Normal'].links[0].from_socket, out.inputs['Color'])
    else:
        g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = -2; a.inputs[2].default_value = 1; k = t.nodes.new('ShaderNodeVectorMath'); k.operation = 'SCALE'
        t.links.new(g.outputs['Backfacing'], a.inputs[0]); t.links.new(g.outputs['Normal'], k.inputs[0]); t.links.new(a.outputs[0], k.inputs['Scale']); t.links.new(k.outputs[0], out.inputs['Color'])
    for k in ('Base Color', 'Roughness', 'Metallic', 'Emission Color', 'Emission Strength', 'Coat Weight', 'Sheen Weight', 'Specular IOR Level') if b else ():
        for l in list(b.inputs[k].links): m.node_tree.links.remove(l)


def dark(s):
    s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.cycles.samples = 1; s.cycles.max_bounces = 0; s.cycles.use_adaptive_sampling = False; s.cycles.pixel_filter_type = 'BOX'; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = True
    vl = bpy.context.view_layer; vl.use_pass_material_index = True; a = vl.aovs.get('way') or vl.aovs.add(); a.name = 'way'; a.type = 'COLOR'; im = s.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'NONE'


def shoot(path, w, h, ax, ay, EL, street):
    """The same camera as fig.render and kit.render."""
    for m in bpy.data.materials: m.pass_index = int(shines(m)); bare(m)
    s = bpy.context.scene; cam = s.camera; r = s.render; r.resolution_x = w * SS; r.resolution_y = round(h * SS * math.sin(EL)) if street else h * SS; r.resolution_percentage = 100; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w
    up = V((0, math.sin(EL), math.cos(EL))); back = V((0, -math.cos(EL), math.sin(EL))); cam.location = V((w / 2 - ax, 0, 0)) + up * ((ay - h / 2) * (math.sin(EL) if street else 1)) + back * 500
    r.filepath = path + '.exr'; bpy.ops.render.render(write_still=True)


def jobs(names):
    """(id, setup, build, size) of everything asked for. An id is the name of the frame in the cache of the colours."""
    import fig, quads, flyers, thugs, bosses, sewer, dwellers, pals, newcomers
    if not os.environ.get('FORM_SLOW'): quick(fig)
    ALL = {**flyers.FIGS, **thugs.FIGS, **sewer.FIGS, **dwellers.FIGS, **pals.FIGS, **newcomers.FIGS}
    for a in names:
        at, _, name = a.rpartition(':')
        if at == 'street':
            import models
            if name not in models.PROPS: print('NO MODEL', name, flush=True); continue
            fn, variants, w, h, ax, ay = models.PROPS[name]
            for v in variants: yield f's-{name}-{v}', kit, (lambda v=v: fn(v)), (w[v] if isinstance(w, dict) else (w, h, ax, ay))
            continue
        if name in bosses.KINDS: mod, F, _link = bosses.load(name); size, fn = (208, 178, 102, 172), mod.build
        elif name in ALL: *size, fr, fn = ALL[name]; F = dict(enumerate(fr))
        else: q = quads.QUADS[name]; size = q['w'] + 8, q['h'] + 4, round(q['w'] * .46) + 5, q['h'] - 2; F = dict(enumerate(quads.frames(name))); fn = lambda p, name=name: quads.quad(name, p)
        for k in F: yield f'{name}-{k}', fig, (lambda k=k, fn=fn, F=F: (fig.MARKS.clear(), fn(F[k]))), tuple(size)


def allowed():
    try: return ME < int(open(os.path.join(OUT, 'allow')).read() or 1)
    except (OSError, ValueError): return ME < 1


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]; one = args[args.index('--one') + 1] if '--one' in args else None; args = [a for a in args if a != '--one' and a != one]; on = None
    for id, stage, build, (w, h, ax, ay) in jobs(args):
        p = os.path.join(OUT, id)
        if (one and not id.endswith('-' + one)) or os.path.exists(p + '.json'): continue
        if not one and not allowed(): break
        try: os.close(os.open(p + '.lock', os.O_CREAT | os.O_EXCL))
        except FileExistsError: continue
        if on is not stage: on = stage; stage.setup(); dark(bpy.context.scene)
        t = time.time()
        try: kit.clear(); build(); t1 = time.time(); shoot(p, w, h, ax, ay, stage.EL, stage is kit); json.dump(dict(id=id, w=w, h=h, ax=ax, ay=ay, el=math.degrees(stage.EL)), open(p + '.json', 'w')); print('DONE', id, round(t1 - t, 1), round(time.time() - t1, 1), flush=True)
        except Exception as e: print('FAILED', id, type(e).__name__, e, flush=True); open(p + '.failed', 'w').write(repr(e)); continue
        finally: os.path.exists(p + '.lock') and os.remove(p + '.lock')
