"""Original Stray game models. Run with Blender --background --python this_file.
Meshes, armatures and authored animation clips export to web-ready GLB files.
No downloaded third-party character models or paid generation services.
"""
import bpy, math, os, json
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'models')
os.makedirs(OUT, exist_ok=True)

def material(name, rgb, rough=.6, metal=0, emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    if emission:
        bs.inputs['Emission Color'].default_value=(*rgb,1); bs.inputs['Emission Strength'].default_value=emission
    return m

def reset():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)

def smooth(o):
    for p in o.data.polygons: p.use_smooth=True

parts=[]
def finish(o, name, mat, bone='Spine'):
    o.name=name; o.data.materials.append(mat); smooth(o)
    if bone:
        group=o.vertex_groups.new(name=bone); group.add(list(range(len(o.data.vertices))),1,'REPLACE')
    parts.append(o); return o

def sphere(name, loc, scale, mat, bone='Head', seg=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc)
    o=bpy.context.object; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,mat,bone)

def cube(name, loc, scale, mat, bone='Spine', bevel=.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        b=o.modifiers.new('Soft manufactured edges','BEVEL'); b.width=bevel; b.segments=3
        bpy.ops.object.modifier_apply(modifier=b.name)
    return finish(o,name,mat,bone)

def tube(name, points, radius, mat, bone='Head'):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.resolution_u=6; c.bevel_depth=radius; c.bevel_resolution=2
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(points)-1)
    for p,co in zip(s.bezier_points,points): p.co=co; p.handle_left_type='AUTO'; p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o.select_set(False); return finish(o,name,mat,bone)

def cylinder(name, loc, radius, depth, mat, bone='Spine', rotate=(math.pi/2,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=radius,depth=depth,location=loc,rotation=rotate)
    return finish(bpy.context.object,name,mat,bone)

def rig_and_export(species):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); character=bpy.context.object; character.name='Stray_'+species
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.armature_add(); rig=bpy.context.object; rig.name='StrayRig'; bpy.ops.object.mode_set(mode='EDIT')
    edit=rig.data.edit_bones; edit.remove(edit[0]); bones={}
    specs=[('Root',(0,0,0),(0,0,.5),None),('Hips',(0,0,.85),(0,0,1.25),'Root'),('Spine',(0,0,1.22),(0,0,2.02),'Hips'),('Head',(0,0,2.03),(0,0,2.9),'Spine'),
      ('LegL',(-.31,0,.94),(-.31,0,.53),'Hips'),('ShinL',(-.31,0,.53),(-.31,0,.12),'LegL'),('LegR',(.31,0,.94),(.31,0,.53),'Hips'),('ShinR',(.31,0,.53),(.31,0,.12),'LegR'),
      ('ArmL',(-.61,0,1.86),(-.72,0,1.35),'Spine'),('HandL',(-.72,0,1.35),(-.71,-.12,1.02),'ArmL'),('ArmR',(.61,0,1.86),(.72,0,1.35),'Spine'),('HandR',(.72,0,1.35),(.71,-.12,1.02),'ArmR'),('Tail',(0,.3,1.06),(0,.8,1.2),'Hips')]
    for name,head,tail,parent in specs:
        b=edit.new(name); b.head=head; b.tail=tail
        if parent: b.parent=bones[parent]
        bones[name]=b
    bpy.ops.object.mode_set(mode='OBJECT'); character.parent=rig
    mod=character.modifiers.new('Skeleton','ARMATURE'); mod.object=rig
    # Rest-pose geometry has explicit rigid weights. Segmented cuffs conceal joint boundaries.
    for b in rig.pose.bones: b.rotation_mode='XYZ'
    def key(frame, rotations={}, root=(0,0,0)):
        for b in rig.pose.bones:
            b.rotation_euler=rotations.get(b.name,(0,0,0)); b.location=(0,0,0)
            if b.name=='Root': b.location=root
            b.keyframe_insert('rotation_euler',frame=frame); b.keyframe_insert('location',frame=frame)
    def clip(name,frames,fn):
        rig.animation_data_create(); rig.animation_data.action=None
        for f in range(1,frames+1,2):
            r,position=fn((f-1)/(frames-1)); key(f,r,position)
        r,position=fn(1); key(frames,r,position)
        action=rig.animation_data.action; action.name=name
        track=rig.animation_data.nla_tracks.new(); track.name=name; strip=track.strips.new(name,1,action); strip.action_frame_start=1; strip.action_frame_end=frames
        rig.animation_data.action=None
    tau=math.pi*2
    clip('Idle',61,lambda t:({'Spine':(.015*math.sin(t*tau),0,0),'Head':(.01,0,.025*math.sin(t*tau)),'ArmL':(.08,0,-.05),'ArmR':(.08,0,.05),'Tail':(0,.14*math.sin(t*tau),0)},(0,0,.018*math.sin(t*tau))))
    def run(t):
        s=math.sin(t*tau); c=math.cos(t*tau)
        return {'Spine':(.13,0,.04*s),'Head':(-.08,.02*s,0),'LegL':(.67*s,0,0),'LegR':(-.67*s,0,0),'ShinL':(max(0,-s)*.7,0,0),'ShinR':(max(0,s)*.7,0,0),'ArmL':(-.45*s-.15,0,-.09),'ArmR':(.45*s-.15,0,.09),'HandL':(-.4,0,0),'HandR':(-.4,0,0),'Tail':(.1,.25*s,0)},(0,0,.045*abs(c))
    clip('Run',21,run)
    def dash(t):
        s=math.sin(math.pi*t)
        return {'Spine':(.55*s,0,0),'Head':(-.22*s,0,0),'ArmL':(-.95*s,0,-.25*s),'ArmR':(-.95*s,0,.25*s),'LegL':(.5*s,0,0),'LegR':(-.6*s,0,0),'ShinL':(.6*s,0,0),'Tail':(.5*s,0,0)},(0,0,-.12*s)
    clip('Dash',13,dash)
    def fire(t):
        s=math.sin(math.pi*t)
        return {'Spine':(-.06*s,0,-.12*s),'Head':(.04*s,0,.05*s),'ArmR':(-1.3*s,0,-.12*s),'HandR':(-.5*s,0,0),'ArmL':(-.9*s,0,.3*s)},(0,0,0)
    clip('Fire',13,fire)
    def shock(t):
        anticipation=max(0,1-abs(t-.2)/.2); release=max(0,1-abs(t-.55)/.45)
        return {'Spine':(.18*anticipation-.2*release,0,0),'Head':(-.1*anticipation,0,0),'ArmL':(-.3,0,-1.25*release),'ArmR':(-.3,0,1.25*release),'LegL':(.22*anticipation,0,-.12*release),'LegR':(.22*anticipation,0,.12*release)},(0,0,-.12*anticipation+.12*release)
    clip('Shockwave',31,shock)
    clip('Hit',11,lambda t:({'Spine':(-.22*math.sin(t*math.pi),0,.12*math.sin(t*math.pi)),'Head':(.15*math.sin(t*math.pi),0,0)},(0,0,0)))
    for tr in rig.animation_data.nla_tracks: tr.mute=True
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True);character.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art',species+'.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,species+'.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_nla_strips=True,export_skins=True,export_materials='EXPORT',export_force_sampling=True,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=14,export_draco_normal_quantization=10)
    print('MODEL_EXPORTED',species,len(character.data.vertices),len(character.data.polygons),flush=True)

def build(species):
    global parts
    reset(); parts=[]
    fur=material('Mint jade fur' if species=='cat' else 'Moss skin' if species=='frog' else 'Ceramic shell',(.10,.54,.37) if species=='cat' else (.40,.56,.12) if species=='frog' else (.70,.78,.81),.62)
    shade=material('Fur shadow',(.055,.24,.17) if species=='cat' else (.19,.29,.05),.8)
    paper=material('Ivory',(.85,.86,.75),.72); pink=material('Petal',(.76,.24,.36),.8)
    ink=material('Rubber',(.018,.026,.035),.6); cloth=material('Technical canvas',(.07,.12,.16) if species=='cat' else (.70,.22,.10) if species=='frog' else (.16,.30,.43),.9)
    trim=material('Stitch and metal',(.88,.60,.18),.4,.5); lens=material('Obsidian lenses',(.018,.035,.05),.16,.7)
    sole=material('Shoe soles',(.53,.57,.55),.85); light=material('Flash core',(.75,.92,1),.25,.2,2)
    # A compact adult silhouette: fitted jacket, boots, articulated gloves and layered collar.
    sphere('Torso',(0,0,1.47),(.58,.34,.62),cloth,'Spine')
    cube('Jacket front',(0,-.29,1.45),(.80,.13,.66),cloth,'Spine',.11)
    tube('Collar',[(-.36,-.28,1.91),(0,-.4,1.82),(.36,-.28,1.91)],.07,paper,'Spine')
    cube('Zipper',(0,-.375,1.48),(.025,.025,.53),trim,'Spine',.008)
    for side,suffix in [(-1,'L'),(1,'R')]:
        x=side*.31
        sphere('Trouser '+suffix,(x,0,.79),(.24,.24,.30),cloth,'Leg'+suffix)
        cube('Knee panel '+suffix,(x,-.18,.58),(.32,.11,.24),ink,'Leg'+suffix,.07)
        sphere('Lower leg '+suffix,(x,0,.39),(.20,.21,.25),cloth,'Shin'+suffix)
        cube('Sneaker '+suffix,(x,-.12,.16),(.46,.65,.25),paper,'Shin'+suffix,.09)
        cube('Outsole '+suffix,(x,-.13,.065),(.47,.67,.10),sole,'Shin'+suffix,.035)
        for z in [.15,.21]: cube('Lace '+suffix,(x,-.43,z),(.27,.025,.025),ink,'Shin'+suffix,.007)
        sphere('Shoulder '+suffix,(side*.57,0,1.80),(.25,.25,.28),cloth,'Arm'+suffix)
        sphere('Sleeve '+suffix,(side*.70,0,1.53),(.20,.21,.30),cloth,'Arm'+suffix)
        cylinder('Cuff '+suffix,(side*.72,0,1.28),.20,.15,paper,'Hand'+suffix,rotate=(0,0,0))
        sphere('Glove '+suffix,(side*.72,-.06,1.13),(.21,.23,.22),fur,'Hand'+suffix)
        for j in range(3): sphere('Finger '+suffix,(side*.72+(j-1)*.10,-.23,1.12),(.056,.09,.13),fur,'Hand'+suffix,seg=12,rings=8)
        cube('Pocket '+suffix,(side*.29,-.37,1.27),(.27,.05,.22),ink,'Spine',.035)
        cube('Jacket piping '+suffix,(side*.51,-.03,1.63),(.018,.56,.02),trim,'Spine',.005)
    # Camera is both a direct NFT reference and the game's flash weapon.
    for x in [-.27,.27]: tube('Camera strap',[(x,-.02,1.99),(x,-.43,1.72),(x,-.42,1.25)],.028,ink,'Spine')
    cube('Instant camera',(0,-.49,1.46),(.74,.32,.53),paper,'Spine',.055)
    cube('Camera grip',(0,-.55,1.25),(.76,.33,.16),ink,'Spine',.025)
    cylinder('Lens barrel',(0,-.71,1.47),.20,.18,ink,'Spine')
    cylinder('Glass',(0,-.815,1.47),.14,.025,lens,'Spine')
    cylinder('Glass glint',(-.04,-.835,1.52),.036,.005,light,'Spine')
    cube('Flash',(-.24,-.67,1.60),(.17,.025,.14),light,'Spine',.015)
    cube('Viewfinder',(.24,-.67,1.60),(.11,.025,.10),ink,'Spine',.012)
    for i,rgb in enumerate([(.8,.1,.1),(.92,.42,.1),(.9,.7,.1),(.1,.5,.3),(.1,.3,.7)]): cube('Rainbow stripe',(i*.035-.07,-.657,1.34),(.035,.012,.16),material('Rainbow'+str(i),rgb),'Spine',.002)
    # Smooth tapered head, layered snout, inset brows. Sunglasses replace the old toy eyes.
    sphere('Neck',(0,0,2.02),(.34,.31,.28),fur,'Head')
    if species=='robot':
        cube('Robot head',(0,0,2.57),(1.42,.98,1.02),paper,'Head',.23)
        cube('Face screen',(0,-.50,2.58),(1.17,.12,.62),ink,'Head',.17)
        for side in [-1,1]: cylinder('Optic',(side*.30,-.585,2.64),.20,.045,light,'Head'); cylinder('Optic pupil',(side*.30,-.62,2.64),.08,.015,ink,'Head')
        for side in [-1,1]: cylinder('Headphone',(side*.77,0,2.65),.31,.20,trim,'Head',rotate=(0,math.pi/2,0))
        tube('Antenna',[(.50,0,3.05),(.53,0,3.38),(.65,0,3.44)],.025,ink,'Head'); sphere('Antenna light',(.65,0,3.44),(.07,.07,.07),light,'Head')
        for x in [-.22,0,.22]:cube('Mouth light',(x,-.57,2.35),(.1,.02,.035),trim,'Head',.01)
    else:
        sphere('Cranium',(0,0,2.57),(.72,.50,.66),fur,'Head',seg=32,rings=20)
        sphere('Jaw',(0,-.16,2.29),(.54,.42,.35),fur,'Head')
        for side in [-1,1]: sphere('Cheek',(side*.28,-.42,2.40),(.30,.19,.23),fur,'Head')
        if species=='cat':
            for side in [-1,1]:
                ear=sphere('Cat ear',(side*.54,0,3.02),(.23,.17,.40),fur,'Head');ear.rotation_euler.y=side*.32
                inner=sphere('Cat inner ear',(side*.55,-.14,3.07),(.13,.035,.25),pink,'Head');inner.rotation_euler.y=side*.32
                tube('Fur tufts',[(side*.56,-.06,2.45),(side*.76,-.06,2.48),(side*.65,-.08,2.57)],.032,fur,'Head')
                for k in range(3): tube('Whisker',[(side*.32,-.57,2.39-k*.055),(side*.67,-.57,2.40-k*.07),(side*.87,-.51,2.44-k*.10)],.009,ink,'Head')
            sphere('Nose',(0,-.61,2.44),(.10,.055,.06),pink,'Head')
            tube('Mouth',[(-.19,-.575,2.30),(-.08,-.60,2.28),(0,-.615,2.32),(.08,-.60,2.28),(.19,-.575,2.30)],.012,ink,'Head')
            tube('Rabbit headband',[(-.68,.02,2.88),(-.48,-.02,3.17),(0,-.03,3.25),(.48,-.02,3.17),(.68,.02,2.88)],.065,paper,'Head')
            for side in [-1,1]:
                e=sphere('Rabbit ear',(side*.32,0,3.59),(.18,.12,.46),paper,'Head'); e.rotation_euler.y=side*.17
                e=sphere('Rabbit velvet',(side*.32,-.105,3.61),(.105,.023,.34),pink,'Head');e.rotation_euler.y=side*.17
            tube('Tail',[(0,.29,1.05),(.27,.51,.99),(.59,.66,1.2),(.64,.67,1.54),(.48,.63,1.67)],.10,fur,'Tail')
        else:
            for side in [-1,1]:sphere('Frog eye bump',(side*.44,-.01,3.04),(.30,.32,.28),fur,'Head')
            tube('Wide smile',[(-.45,-.42,2.37),(-.20,-.56,2.30),(0,-.59,2.29),(.20,-.56,2.30),(.45,-.42,2.37)],.018,shade,'Head')
            sphere('Cap crown',(0,.02,3.10),(.64,.47,.30),ink,'Head')
            cube('Cap brim',(0,-.45,3.10),(1.05,.56,.07),ink,'Head',.035)
            cube('Cap patch',(0,-.39,3.25),(.36,.05,.15),paper,'Head',.03)
        for side in [-1,1]:
            # Raised gold rims, dark convex lenses, highlights and a lowered brow line.
            sphere('Gold eyewear',(side*.32,-.48,2.75),(.35,.12,.255),trim,'Head')
            sphere('Lens',(side*.32,-.56,2.75),(.30,.065,.205),lens,'Head')
            sphere('Lens reflection',(side*.32-.09,-.622,2.83),(.065,.008,.025),paper,'Head',seg=12,rings=8)
        tube('Glasses bridge',[(-.08,-.59,2.79),(0,-.60,2.82),(.08,-.59,2.79)],.03,trim,'Head')
        for side in [-1,1]:tube('Eyewear arm',[(side*.60,-.49,2.78),(side*.70,-.10,2.80),(side*.61,.22,2.78)],.028,trim,'Head')
    rig_and_export(species)

for species in ['cat','frog','robot']: build(species)
print('ALL_MODELS_READY',flush=True)
