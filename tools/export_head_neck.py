"""
Cut the head & neck out of the Z-Anatomy atlas and export it as a web-ready GLB.

Run with Blender 4.x (headless):
  blender -b Startup.blend --factory-startup --python tools/export_head_neck.py -- public/models/head-neck.glb [CUT_Z] [TARGET_TRIS]

  CUT_Z        height in metres below which everything is cut away (default 1.40 = just below the sternal notch)
  TARGET_TRIS  rough triangle budget for the whole model (default 700000)

Source: Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D (CC BY-SA 2.1 JP).
Parts under non-commercial licences (inner ear, kidney) are excluded.
"""
import bpy, bmesh, sys, json
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else 'head-neck.glb'
CUT = float(args[1]) if len(args) > 1 else 1.40
TARGET = int(args[2]) if len(args) > 2 else 700000

LAYER_BY_TOP = {
    '1: Skeletal system': 'bones',
    '4: Muscular system': 'muscles',
    '5: Cardiovascular system': 'vessels',
    '7: Nervous system & Sense organs': 'nerves',
    '8: Visceral systems': 'organs',
    '9: Regions of human body': 'skin',
}
# Non-commercial-licensed or non-anatomical bits we never ship.
EXCLUDE_WORDS = ('inner ear', 'cochlea', 'semicircular', 'vestibul', 'kidney', 'cross section', '-path', '-curve')

# ---- map every collection to its top-level system collection ----
top_of = {}
def walk(col, top):
    for c in col.children:
        t = top or c
        top_of[c.name] = t.name
        walk(c, t)
walk(bpy.context.scene.collection, None)

def layer_of(o):
    for c in o.users_collection:
        lay = LAYER_BY_TOP.get(top_of.get(c.name, c.name))
        if lay:
            return lay
    return None

def world_z_range(o):
    zs = [(o.matrix_world @ Vector(c)).z for c in o.bound_box]
    return min(zs), max(zs)

# ---- pick objects ----
picked = []
skipped = {'hidden': 0, 'landmark': 0, 'excluded': 0, 'below': 0}
for o in bpy.data.objects:
    if o.type not in ('MESH', 'CURVE'):
        continue
    lay = layer_of(o)
    if not lay:
        continue
    n = o.name.lower()
    if any(w in n for w in EXCLUDE_WORDS):
        skipped['excluded'] += 1; continue
    zmin, zmax = world_z_range(o)
    if zmax < CUT:
        skipped['below'] += 1; continue
    # "Skeletal system.g" etc. are 3D title texts floating beside the body; drop anything off-body.
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    xs, ys = [v.x for v in bb], [v.y for v in bb]
    if o.name.endswith('.g') or abs((min(xs) + max(xs)) / 2) > 0.3 or abs((min(ys) + max(ys)) / 2) > 0.3 or max(xs) - min(xs) > 0.6:
        skipped['excluded'] += 1; continue
    # Note: Z-Anatomy sets hide_render on most real parts, so it can't be used as a filter.
    # "(Mandibular symphysis).j" etc. are landmark overlays on bones/muscles/skin, not separate parts.
    if o.name.startswith('(') and lay in ('bones', 'muscles', 'skin'):
        skipped['landmark'] += 1; continue
    picked.append((o, lay))

print('PICKED', len(picked), 'SKIPPED', skipped)

# ---- lighten modifiers / curves before evaluation ----
for o, lay in picked:
    for m in o.modifiers:
        if m.type == 'SUBSURF':
            m.levels = min(m.levels, 1)
        # Skin is shown as a see-through shell; a thickened (solidified) double surface makes it milky.
        if lay == 'skin' and m.type == 'SOLIDIFY':
            m.show_viewport = False
    if o.type == 'CURVE':
        o.data.resolution_u = min(o.data.resolution_u, 6)
        o.data.bevel_resolution = min(o.data.bevel_resolution, 2)

dg = bpy.context.evaluated_depsgraph_get()
out_col = bpy.data.collections.new('EXPORT')
bpy.context.scene.collection.children.link(out_col)

made = []
for o, lay in picked:
    oe = o.evaluated_get(dg)
    try:
        me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=False, depsgraph=dg)
    except Exception as e:
        print('SKIP (eval failed)', o.name, e); continue
    if not me or len(me.polygons) == 0:
        continue
    me.transform(o.matrix_world)
    zmin, zmax = world_z_range(o)
    if zmin < CUT:
        bm = bmesh.new(); bm.from_mesh(me)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, CUT), plane_no=(0, 0, 1), clear_inner=True)
        bm.to_mesh(me); bm.free()
        if len(me.polygons) == 0:
            continue
    # Object-level materials (link='OBJECT') are lost by new_from_object — copy them across.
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

# ---- decimate (small parts keep their detail) ----
for ob in made:
    t = tris(ob)
    r = max(ratio, min(1.0, 600 / max(t, 1)))
    if r < 0.999:
        m = ob.modifiers.new('dec', 'DECIMATE')
        m.ratio = r
        m.use_collapse_triangulate = True

# Export names = original names (Blender would add ".001" while the originals exist).
for o, _ in picked:
    o.name = o.name + '__src'
for ob in made:
    ob.name = ob['zname']

# ---- export ----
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

final = sum(len(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons) for ob in made)
summary = {}
for ob in made:
    summary[ob['layer']] = summary.get(ob['layer'], 0) + 1
print('EXPORTED', OUT, 'objects', len(made), 'by layer', json.dumps(summary), 'approx tris', final)
