"""
Cut the heart (chambers, valves, papillary muscles, coronary vessels, roots of the great vessels)
out of the Z-Anatomy atlas, add a schematic conduction system, and export it as a GLB.

Run with Blender 5.x (headless):
  blender -b Startup.blend --factory-startup --python tools/export_heart.py -- public/models/heart.glb

Layers used by the site (see HEART in src/models.ts):
  muscles = chambers and papillary muscles, organs = valves, vessels = coronary vessels,
  bones = great vessels, nerves = conduction system

The atlas has no conduction system. It is drawn here as simple tubes laid along the atlas's own
septum and papillary muscles: right in its course, schematic in its thickness and branching.

Source: Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D (CC BY-SA 2.1 JP).
"""
import bpy, bmesh, sys, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else 'heart.glb'

PARTS = {
    'muscles': ['Left atrium', 'Left ventricle', 'Right atrium', 'Right ventricle',
                'Anterior papillary muscle of right ventricle', 'Inferior papillary muscle of right ventricle',
                'Septal papillary muscle of right ventricle', 'Inferior papillary muscle of left ventricle'],
    'organs': ['Anterior semilunar leaflet of pulmonary valve', 'Left semilunar leaflet of pulmonary valve',
               'Right semilunar leaflet of pulmonary valve', 'Left coronary leaflet', 'Right coronary leaflet',
               'Non-coronary leaflet', 'Inferior leaflet of right atrioventricular valve',
               'Septal leaflet of right atrioventricular valve', 'Posterior leaflet of left atrioventricular valve'],
    'vessels': ['Left coronary artery', 'Right coronary artery', 'Anterior interventricular artery',
                'Circumflex artery of heart', 'Right inferolateral branch of right coronary artery',
                'Septal branches of anterior interventricular artery', 'Coronary sinus', 'Great cardiac vein',
                'Middle cardiac vein', 'Inferior vein of left ventricle', "Inferior vein of left ventricle (//Posterior '')"],
    'bones': ['Ascending aorta', 'Aortic arch', 'Thoracic aorta', 'Pulmonary trunk', 'Bifurcation of pulmonary trunk',
              'Left pulmonary artery', 'Right pulmonary artery', 'Superior vena cava', 'Inferior vena cava (thoracic part)',
              'Left superior pulmonary vein', 'Left inferior pulmonary vein', 'Right superior pulmonary vein',
              'Right inferior pulmonary vein'],
}
# Long vessels are cut to a stump: (point on the plane, normal towards the part that goes).
CUTS = {
    'Thoracic aorta': ((0, 0, 1.285), (0, 0, -1)),
    'Inferior vena cava (thoracic part)': ((0, 0, 1.222), (0, 0, -1)),
    'Left pulmonary artery': ((0, 0, 1.318), (0, 0, -1)),
}

dg = bpy.context.evaluated_depsgraph_get()
out_col = bpy.data.collections.new('EXPORT')
bpy.context.scene.collection.children.link(out_col)
made, src = [], []

def add(me, name, layer):
    ob = bpy.data.objects.new(name + '__x', me)
    ob['zname'], ob['layer'] = name, layer
    out_col.objects.link(ob)
    made.append(ob)
    return ob

for layer, names in PARTS.items():
    for n in names:
        o = bpy.data.objects.get(n)
        if not o:
            print('MISSING', n); continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0:
            me.flip_normals()
        if n in CUTS:
            co, no = CUTS[n]
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
            bm.to_mesh(me); bm.free()
        for i, slot in enumerate(o.material_slots):
            if slot.material:
                if i < len(me.materials): me.materials[i] = slot.material
                else: me.materials.append(slot.material)
        for p in me.polygons:
            p.use_smooth = True
        add(me, n.split(' (//')[0], layer)
        src.append(o)

# ---- schematic conduction system ----
def tree(name):
    me = next(ob for ob in made if ob['zname'] == name).data
    return BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])
rv, lv, ra = tree('Right ventricle'), tree('Left ventricle'), tree('Right atrium')
snap = lambda t, p, off=0.0: (lambda h: h[0] + h[1] * off)(t.find_nearest(Vector(p)))

def tube(name, paths, r):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = '3D', r, 2, 6, True
    for pts in paths:
        s = cu.splines.new('BEZIER')
        s.bezier_points.add(len(pts) - 1)
        for bp, p in zip(s.bezier_points, pts):
            bp.co, bp.handle_left_type, bp.handle_right_type = p, 'AUTO', 'AUTO'
    ob = bpy.data.objects.new(name + '_c', cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    add(bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())), name, 'nerves')

def blob(name, at, size):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + at
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    add(me, name, 'nerves')

SA = snap(ra, (-0.030, -0.034, 1.338))                # front of the SVC opening
AV = Vector((0.007, -0.020, 1.290))                   # septum, above the septal tricuspid leaflet
HIS = Vector((0.014, -0.029, 1.300))                  # membranous septum, just under the aortic valve
FORK = Vector((0.026, -0.038, 1.296))                 # top of the muscular septum
seg = lambda t, a, b, n, off=0.0: [snap(t, Vector(a).lerp(Vector(b), i / n), off) for i in range(1, n + 1)]
rv_ant, lv_inf, apex = (0.031, -0.068, 1.249), (0.060, -0.030, 1.256), (0.066, -0.066, 1.248)
blob('Sinoatrial node', SA, (0.0026, 0.0026, 0.0052))
blob('Atrioventricular node', AV, (0.0032, 0.0024, 0.0024))
tube('Internodal pathways', [[SA, *seg(ra, SA, AV, 5), AV], [SA, *seg(ra, SA, (-0.02, -0.005, 1.29), 3), *seg(ra, (-0.02, -0.005, 1.29), AV, 3), AV]], 0.0007)
tube('Bundle of His', [[AV, HIS, FORK]], 0.0015)
tube('Right bundle branch', [[FORK, *seg(rv, FORK, (0.040, -0.060, 1.262), 4), *seg(rv, (0.040, -0.060, 1.262), rv_ant, 2)]], 0.0011)
lbb = FORK.lerp(Vector((0.040, -0.042, 1.285)), 1)
tube('Left bundle branch', [[FORK, lbb], [lbb, *seg(lv, lbb, apex, 4)], [lbb, *seg(lv, lbb, lv_inf, 4)]], 0.0011)
fan = lambda t, a, ends: [[Vector(a), *seg(t, a, e, 4)] for e in ends]
tube('Purkinje fibres',
     fan(rv, snap(rv, rv_ant), [(0.0, -0.065, 1.262), (0.012, -0.078, 1.290), (0.050, -0.076, 1.258), (0.005, -0.045, 1.246)])
     + fan(lv, snap(lv, apex), [(0.078, -0.045, 1.275), (0.066, -0.055, 1.30), (0.079, -0.055, 1.262)])
     + fan(lv, snap(lv, lv_inf), [(0.075, -0.012, 1.285), (0.045, -0.005, 1.27), (0.076, -0.03, 1.265)]), 0.0005)
print('NODES', [round(x, 4) for x in SA], [round(x, 4) for x in AV])

for o in src: o.name += '__src'
for ob in made: ob.name = ob['zname']
bpy.ops.object.select_all(action='DESELECT')
for ob in made: ob.select_set(True)
bpy.context.view_layer.objects.active = made[0]
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_extras=True, export_yup=True,
    export_texcoords=False, export_normals=True, export_cameras=False, export_lights=False, export_animations=False)
print('EXPORTED', OUT, json.dumps({k: sum(1 for o in made if o['layer'] == k) for k in [*PARTS, 'nerves']}),
      'TRIS', sum(len(p.vertices) - 2 for o in made for p in o.data.polygons))
