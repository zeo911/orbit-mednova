# Real anatomy model

`head-neck.glb` here is cut from the **Z-Anatomy** atlas (CC BY-SA 4.0 — see
`LICENSE-head-neck.txt`; keep the credit line on the page). To rebuild it, e.g. with a
different cut height or detail level:

```powershell
C:\Users\IGFI\blender\blender.exe -b <path>\Z-Anatomy\Startup.blend --factory-startup --python tools\export_head_neck.py -- public\models\head-neck.glb 1.38 700000
```

(`Startup.blend` is inside `Z-Anatomy.zip` from https://github.com/Z-Anatomy/The-blend.
The last two numbers are the cut height in metres and the triangle budget.)

`eye.glb` (the **Eye & Orbit** page, `?model=eye`) is cut from the same file — the right eye,
its muscles, vessels and nerves, the visual pathway back to the optic chiasm, and the orbit bones:

```powershell
C:\Users\IGFI\blender\blender.exe -b <path>\Z-Anatomy\Startup.blend --factory-startup --python tools\export_eye.py -- public\models\eye.glb 350000
```

`foundation.glb` (the **First-Year Foundation** page, `?model=foundation`) comes from the same file too — the whole
skeleton, the joints, the example muscles and the lymphoid organs:

```powershell
C:\Users\IGFI\blender\blender.exe -b <path>\Z-Anatomy\Startup.blend --factory-startup --python tools\export_foundation.py -- public\models\foundation.glb 650000
```

`heart.glb` (the **Heart** page, `?model=heart`) is cut from the same file — the four chambers, the
valves and papillary muscles, the coronary vessels and the roots of the great vessels. The conduction
system is **not** in the atlas: the script draws it as simple tubes along the atlas's own septum and
papillary muscles, so its course is right but its thickness and branching are schematic.

```powershell
C:\Users\IGFI\blender\blender.exe -b <path>\Z-Anatomy\Startup.blend --factory-startup --python tools\export_heart.py -- public\models\heart.glb
```

That script writes an uncompressed file; it was then compressed with
`npx @gltf-transform/cli weld` and `draco`.

Same licence and credit as above. To add another model page, add an entry in `src/models.ts`.

## Using a different model

Save it as **`head-neck.glb`** in this folder. The app picks it up automatically
(the top bar then says "Real anatomy model"). Without it, the built-in procedural
model is shown.

## Where to get one

| Source | Licence | Notes |
|---|---|---|
| [Z-Anatomy](https://www.z-anatomy.com/) | CC BY-SA 4.0 | Full-body atlas as a Blender file. Delete everything below the clavicles, export the rest. You must credit Z-Anatomy and BodyParts3D. |
| [BodyParts3D](https://lifesciencedb.jp/bp3d/) | CC BY-SA 2.1 JP | One OBJ per structure; import the head and neck parts into Blender. |
| [Open Anatomy (SPL Head & Neck Atlas)](https://www.openanatomy.org/) | Free / research | Built from real MRI/CT. Open in 3D Slicer, export the models, finish in Blender. |
| Sketchfab / TurboSquid / Zygote | Check each model | Commercial models are the most polished. Make sure the licence allows web use. |
| Your own CT/MRI | Yours (de-identified!) | 3D Slicer + TotalSegmentator → export segments → Blender. |

## Exporting from Blender

1. **Keep each structure a separate object, named in English** (e.g. `Mandible`,
   `Sternocleidomastoid muscle.L`, `Common carotid artery.R`). The names are
   matched to the info cards by `src/anatomy/nameMap.ts`. Left/right copies
   are merged into one structure automatically.
2. Reduce the polygon count (Decimate modifier) — aim for under ~1.5 million
   triangles in total so it runs on phones.
3. *File → Export → glTF 2.0*, format **glTF Binary (.glb)**, tick
   *Apply Modifiers*, and under *Compression* enable **Draco** (much smaller file).
4. Save as `public/models/head-neck.glb`.

The model is scaled and centred automatically, so units don't matter.

## Adding info for new structures

Unmatched meshes still work — they show their own name and a guessed layer.
To give one a proper card:

1. Add a rule in `src/anatomy/nameMap.ts`, e.g. `[/digastric/, 'digastric', 'muscles']`
2. Add an entry for `digastric` in `INFO` in `src/anatomy/data.ts`.
