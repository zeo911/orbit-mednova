"""
Cut the right eye and orbit out of the Z-Anatomy atlas and export it as a web-ready GLB.

Run with Blender 4.x (headless):
  blender -b Startup.blend --factory-startup --python tools/export_eye.py -- public/models/eye.glb [TARGET_TRIS]

Keeps: the eyeball and its layers, the lacrimal apparatus, the extraocular muscles, the vessels and
nerves of the orbit, the visual pathway back to the optic chiasm/tract, and the orbit bones —
everything clipped to a box around the right orbit.

Source: Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D (CC BY-SA 2.1 JP).
"""
import bpy, bmesh, sys, json, re
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else 'eye.glb'
TARGET = int(args[1]) if len(args) > 1 else 350000

TOP_LAYER = {
    '1: Skeletal system': 'bones',
    '4: Muscular system': 'muscles',
    '5: Cardiovascular system': 'vessels',
    '7: Nervous system & Sense organs': 'nerves',
}
# Parts of the eyeball and tear apparatus sit in the nervous/sense-organ collection; show them as "organs".
GLOBE = re.compile(r'^sclera|^cornea|^iris|^lens|^retina|vitreous|anterior chamber|suspensory ligament of eyeball|zonular|^choroid\.|ciliary body|lacrimal (gland|sac|canalic)|ampulla of lacrimal|nasolacrimal', re.I)
# Only what belongs to the orbit and the visual pathway (the box also catches brain, nose and ear parts).
KEEP = {
    'bones': re.compile(r'^(frontal bone|sphenoid bone|ethmoid bone|lacrimal bone|maxilla|zygomatic bone|palatine bone|nasal bone)', re.I),
    'vessels': re.compile(r'ophthalm|ciliary|central retinal|^lacrimal artery|supra-?orbital|supratrochlear|ethmoidal artery|infra-?orbital|angular|cavernous sinus|intercavernous|internal carotid|palpebral|dorsal nasal|vorticose', re.I),
    'nerves': re.compile(r'optic|oculomotor|trochlear|abducens|ophthalmic|nasociliary|frontal nerve|lacrimal nerve|supra-?orbital|supratrochlear|infratrochlear|ciliary|maxillary nerve|infra-?orbital nerve|zygomatic nerve|trigeminal', re.I),
}
NO_SEPTAL = re.compile(r'septal|nasal branch|meningeal|cerebral|cerebellar|pontine', re.I)
EYE_MUSCLES = re.compile(r'(superior|inferior|medial|lateral) rectus muscle|(superior|inferior) oblique muscle|levator palpebrae|trochlea of superior oblique', re.I)
# Brain tissue near the orbit roof — left out so the visual pathway stands alone.
BRAIN = re.compile(r'gyr|sulc|lobe|lobule|cortex|nucleus|nuclei|plexus|ventric|cerebr|white matter|thalam|fissure|operculum|insula|amygd|hippoc|caudate|putamen|globus|capsule|corpus|fornix|commissure|olfactory|radiation|uncus|limen|pole|complex|area\b|substance|lamina|stria|tuber|body of|mamm|hypothal|peduncle|crus|tegment|pons|colliculus|brachium|geniculate', re.I)
EXCLUDE = re.compile(r'segment of eyeball|-curve|-path|cross section|inner ear|cochlea|semicircular|vestibul|meridian|equator|axis', re.I)

top_of = {}
def walk(col, top):
    for c in col.children:
        t = top or c
        top_of[c.name] = t.name
        walk(c, t)
walk(bpy.context.scene.collection, None)

def top_layer(o):
    for c in o.users_collection:
        lay = TOP_LAYER.get(top_of.get(c.name, c.name))
        if lay:
            return lay
    return None

def world_bb(o):
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb))), Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))

# ---- find the right eye ----
sclera = bpy.data.objects['Sclera.r']
lo, hi = world_bb(sclera)
E = (lo + hi) / 2
R = max(hi - lo) / 2
print('EYE CENTRE', tuple(round(v, 4) for v in E), 'RADIUS', round(R, 4))
side = 1 if E.x > 0 else -1  # which way is lateral

# Clip box (Blender metres, -Y is the front of the body).
x_lat = E.x + side * 0.032          # just past the lateral orbital rim
x_med = -side * 0.012               # across the midline, to keep the optic chiasm
box_x = (min(x_lat, x_med), max(x_lat, x_med))
ch_lo, ch_hi = world_bb(bpy.data.objects['Optic chiasm.r'])
box_y = (E.y - 0.022, ch_hi.y + 0.008)  # from in front of the cornea back to just behind the optic chiasm
box_z = (E.z - 0.030, E.z + 0.032)
print('BOX', box_x, box_y, box_z)

def overlaps(o):
    a, b = world_bb(o)
    return a.x < box_x[1] and b.x > box_x[0] and a.y < box_y[1] and b.y > box_y[0] and a.z < box_z[1] and b.z > box_z[0]

picked, skipped = [], {}
def skip(why):
    skipped[why] = skipped.get(why, 0) + 1

for o in bpy.data.objects:
    if o.type not in ('MESH', 'CURVE'):
        continue
    lay = top_layer(o)
    if not lay:
        continue
    n = o.name
    if n.startswith(('(', '[')) or n.endswith(('.j', '.g', '.i')) or EXCLUDE.search(n):
        skip('landmark/excluded'); continue
    if not overlaps(o):
        skip('outside'); continue
    # The box crosses the midline to reach the chiasm; of the left side keep only the visual pathway.
    if n.endswith('.l') and not re.search(r'^optic', n, re.I):
        skip('left side'); continue
    if GLOBE.search(n):
        lay = 'organs'
    elif lay == 'muscles' and not EYE_MUSCLES.search(n):
        skip('other muscle'); continue
    elif lay == 'nerves' and BRAIN.search(n) and not re.search(r'^optic', n, re.I):
        skip('brain'); continue
    elif lay in KEEP and (not KEEP[lay].search(n) or NO_SEPTAL.search(n)):
        skip('not orbit'); continue
    a, b = world_bb(o)
    if max(b - a) > 0.25:
        skip('too big'); continue
    picked.append((o, lay))

print('PICKED', len(picked), 'SKIPPED', skipped)

for o, lay in picked:
    if o.type == 'CURVE':
        o.data.resolution_u = min(o.data.resolution_u, 10)
        o.data.bevel_resolution = min(o.data.bevel_resolution, 3)
    for m in o.modifiers:
        if m.type == 'SUBSURF':
            m.levels = min(m.levels, 2 if lay == 'organs' else 1)

dg = bpy.context.evaluated_depsgraph_get()
out_col = bpy.data.collections.new('EXPORT')
bpy.context.scene.collection.children.link(out_col)

PLANES = [((box_x[0], 0, 0), (-1, 0, 0)), ((box_x[1], 0, 0), (1, 0, 0)),
          ((0, box_y[0], 0), (0, -1, 0)), ((0, box_y[1], 0), (0, 1, 0)),
          ((0, 0, box_z[0]), (0, 0, -1)), ((0, 0, box_z[1]), (0, 0, 1))]

made = []
for o, lay in picked:
    try:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
    except Exception as e:
        print('SKIP (eval failed)', o.name, e); continue
    if not me or len(me.polygons) == 0:
        continue
    me.transform(o.matrix_world)
    bm = bmesh.new(); bm.from_mesh(me)
    for co, no in PLANES:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        # clear_outer drops the side the normal points to.
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
    bm.to_mesh(me); bm.free()
    if len(me.polygons) < 4:
        continue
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
    t = tris(ob)
    # The eyeball itself keeps its detail; bones and the rest share the budget.
    floor = 6000 if ob['layer'] == 'organs' else 800
    r = max(ratio, min(1.0, floor / max(t, 1)))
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
    export_draco_position_quantization=16, export_draco_normal_quantization=10,
)

summary = {}
for ob in made:
    summary.setdefault(ob['layer'], []).append(ob['zname'])
for k, v in summary.items():
    print('LAYER', k, len(v), '|', ', '.join(sorted(v)))
print('EXPORTED', OUT, 'objects', len(made))
