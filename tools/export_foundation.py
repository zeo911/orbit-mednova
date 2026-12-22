"""
Cut the first-year foundation model (whole skeleton, joints, example muscles, lymphoid organs)
out of the Z-Anatomy atlas and export it as a web-ready GLB.

Run with Blender 4.x or 5.x (headless):
  blender -b Startup.blend --factory-startup --python tools/export_foundation.py -- public/models/foundation.glb [TARGET_TRIS]

Layers used by the site (see FOUNDATION in src/models.ts):
  organs = axial skeleton, bones = appendicular skeleton, nerves = joints,
  muscles = example muscles, vessels = lymphatic system

Source: Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D (CC BY-SA 2.1 JP).
"""
import bpy, sys, json, re

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else 'foundation.glb'
TARGET = int(args[1]) if len(args) > 1 else 650000

top_of = {}
def walk(col, top):
    for c in col.children:
        t = top or c
        top_of[c.name] = t.name
        walk(c, t)
walk(bpy.context.scene.collection, None)

def system_of(o):
    for c in o.users_collection:
        t = top_of.get(c.name, c.name)
        if t[:2] in ('1:', '3:', '4:', '6:'):
            return t[0]
    return None

# Ear ossicles, larynx, nose cartilage and the air spaces belong to later courses.
SKIP_BONES = re.compile(r'arytenoid|corniculate|cricoid|thyroid|septal cartilage|alar cartilage|incus|malleus|stapes|^sinus of|cells of ethmoid|triradiate', re.I)
SKIP_JOINTS = re.compile(r'thyrohyoid|cricothyroid|cricopharyngeal|crico-|quadrangular|epiglott|nucleus pulposus|stylohyoid|pterygospinous|intercostal membrane|fat pad|frenula|triradiate', re.I)
APPENDICULAR = re.compile(r'clavicle|scapula|humerus|radius|ulna|metacarpal|metatarsal|phalanx|hip bone|femur|patella|tibia|fibula|calcaneus|talus|navicular|cuboid|cuneiform|scaphoid|lunate|triquetrum|pisiform|trapez|capitate|hamate|sesamoid', re.I)
MUSCLES = re.compile(r'^(sartorius muscle|rectus femoris muscle|flexor pollicis longus|(palmar|dorsal) interossei muscles( of hand)?|(acromial|clavicular|scapular spinal) part of deltoid muscle|subscapularis muscle|(long|short) head of biceps brachii|brachialis muscle|(long|lateral|medial) head of triceps brachii|extensor carpi radialis (longus|brevis)|(humeral|ulnar) head of extensor carpi ulnaris|(ascending|transverse|descending) part of trapezius muscle|rhomboid (major|minor) muscle|serratus anterior muscle)(\.[lr])?$', re.I)

picked = []
for o in bpy.data.objects:
    n = o.name
    if o.type != 'MESH' or not len(o.data.polygons) or n.endswith(('.g', '.j', '.i')):
        continue
    s = system_of(o)
    if s == '1' and not n.startswith('(') and not SKIP_BONES.search(n):
        picked.append((o, 'bones' if APPENDICULAR.search(n) else 'organs'))
    elif s == '3' and not n.startswith('(') and not SKIP_JOINTS.search(n):
        picked.append((o, 'nerves'))
    elif s == '4' and MUSCLES.search(n):
        picked.append((o, 'muscles'))
    elif s == '6':
        picked.append((o, 'vessels'))
print('PICKED', len(picked))

for o, _ in picked:
    for m in o.modifiers:
        if m.type == 'SUBSURF':
            m.levels = min(m.levels, 1)

dg = bpy.context.evaluated_depsgraph_get()
out_col = bpy.data.collections.new('EXPORT')
bpy.context.scene.collection.children.link(out_col)
made = []
for o, lay in picked:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
    if not me or not len(me.polygons):
        print('EMPTY', o.name); continue
    me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0:
        me.flip_normals()  # mirrored left-side parts
    for i, slot in enumerate(o.material_slots):
        if slot.material and i < len(me.materials):
            me.materials[i] = slot.material
        elif slot.material:
            me.materials.append(slot.material)
    ob = bpy.data.objects.new(o.name + '__x', me)
    ob['zname'] = o.name
    ob['layer'] = lay
    out_col.objects.link(ob)
    made.append(ob)

tris = lambda ob: sum(len(p.vertices) - 2 for p in ob.data.polygons)
total = sum(tris(ob) for ob in made)
ratio = min(1.0, TARGET / max(total, 1))
print('MADE', len(made), 'TRIS', total, 'RATIO', round(ratio, 3))
for ob in made:
    r = max(ratio, min(1.0, 600 / max(tris(ob), 1)))
    if r < 0.999:
        m = ob.modifiers.new('dec', 'DECIMATE')
        m.ratio = r
        m.use_collapse_triangulate = True

for o, _ in picked:
    o.name = o.name + '__src'
for ob in made:
    ob.name = ob['zname']
bpy.ops.object.select_all(action='DESELECT')
for ob in made:
    ob.select_set(True)
bpy.context.view_layer.objects.active = made[0]
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', use_selection=True, export_apply=True,
    export_extras=True, export_yup=True, export_texcoords=False, export_normals=True,
    export_cameras=False, export_lights=False, export_animations=False,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
)
summary = {}
for ob in made:
    summary.setdefault(ob['layer'], []).append(ob['zname'])
print('EXPORTED', OUT, json.dumps({k: len(v) for k, v in summary.items()}))
if len(args) > 2:
    json.dump(summary, open(args[2], 'w'))
