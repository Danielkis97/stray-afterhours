"""Probe render: one frame of the Run clip from 8 directions. Blender --background art/cat.blend --python art/sprite_probe.py -- out_dir"""
import bpy, math, sys, os
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)
scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
for tr in rig.animation_data.nla_tracks:
    tr.mute = tr.name != 'Run'

scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 256
scene.view_settings.view_transform = 'Standard'

cam_data = bpy.data.cameras.new('SpriteCam'); cam_data.type = 'ORTHO'; cam_data.ortho_scale = 4.6
cam = bpy.data.objects.new('SpriteCam', cam_data); scene.collection.objects.link(cam); scene.camera = cam
sun = bpy.data.lights.new('Key', 'SUN'); sun.energy = 3.5
key = bpy.data.objects.new('Key', sun); scene.collection.objects.link(key); key.rotation_euler = (math.radians(40), 0, math.radians(-35))
fill = bpy.data.lights.new('Fill', 'SUN'); fill.energy = 1.2
f = bpy.data.objects.new('Fill', fill); scene.collection.objects.link(f); f.rotation_euler = (math.radians(70), 0, math.radians(150))
world = scene.world or bpy.data.worlds.new('W'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

elev = math.radians(55); dist = 12; target = Vector((0, 0, 1.6))
scene.frame_set(6)
for d in range(8):
    yaw = d * math.pi / 4
    rig.rotation_euler = (0, 0, yaw)
    cam.location = target + Vector((0, -dist * math.cos(elev), dist * math.sin(elev)))
    cam.rotation_euler = (math.pi / 2 - elev, 0, 0)
    scene.render.filepath = os.path.join(out, f'dir{d}.png')
    bpy.ops.render.render(write_still=True)
print('PROBE_DONE', flush=True)
