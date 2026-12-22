# Orbit MedNova — React version

Interactive 3D anatomy for the **Head & Neck**, the **Eye & Orbit**, **First-Year Foundation** and the
**beating Heart**, built with
**Vite + React + TypeScript + React Three Fiber** (Three.js for React).

The site has two pages:

| Page | File | What it is |
|---|---|---|
| Home page | `index.html` | Landing page with a rotating 3D model (plain HTML, 3D code in `src/hero/`) |
| 3D app | `head-neck.html` | The anatomy viewer (React). Shows all four models |

## Run it

You need [Node.js LTS](https://nodejs.org/). Then, in this folder:

```powershell
npm install
npm run dev
```

Open http://localhost:5173 for the home page, or
http://localhost:5173/head-neck.html to go straight to the 3D app.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with instant reload |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

To put it online, upload `dist/` to any static host (Netlify, Vercel, Cloudflare
Pages, GitHub Pages), or connect the repo and use build command `npm run build`,
output folder `dist`.

## The anatomy model files

The models are included in `public/models/`: `head-neck.glb`, `eye.glb`, `foundation.glb` and `heart.glb`. To
rebuild or replace them, see [public/models/README.md](public/models/README.md).

If `head-neck.glb` is missing, the app uses a simpler built-in model instead.
The other three have no built-in version, so without their file the page shows an error.

## Where things are

```
index.html              Home page (text and styling)
head-neck.html          Page that loads the 3D app
src/
  main.tsx, App.tsx     Start of the 3D app; puts the viewer and panels together
  models.ts             The models the app can show, and their settings
  config.ts             Where the model files and the Draco decoder are
  store.ts              Shared state (selection, layers, explode…)
  quiz.ts               Quiz rules and scoring
  styles.css            Styling of the 3D app
  anatomy/
    data.ts             Head & Neck names, descriptions, clinical notes, layers  ← edit content here
    eyeInfo.ts          The same for the eye and orbit                           ← and here
    eyeClinic.ts        Eye examination guide and clinical cases                 ← and here
    foundationInfo.ts   Names, cards, colours and mesh-name rules of the foundation model  ← and here
    foundationGuide.ts  First-year topics and anatomical planes                 ← and here
    heartInfo.ts        Names, cards, colours and mesh-name rules of the heart   ← and here
    heartGuide.ts       The heart's "Cycle" topics                               ← and here
    heartPhys.ts        The cardiac cycle: ECG, action potentials, ERP and RRP
    nameMap.ts          Matches mesh names in a GLB to the entries in data.ts and eyeInfo.ts
    proceduralModel.ts  Built-in Head & Neck model (fallback)
    loadRig.ts          Loads the GLB; falls back to the built-in model for Head & Neck
    rig.ts              Layers, opacity, explode, highlight — works for every model
    palette.ts          Colours for the GLB models
    skinMaterial.ts     The see-through skin
  heartClock.ts         The one clock the beating heart and its traces both read
  viewer/
    Viewer.tsx          The 3D scene: lights, environment, shadows, controls
    AnatomyModel.tsx    The model with click / hover handlers
    BodyPlanes.tsx      The anatomical planes of the foundation model
    CameraRig.tsx       Camera views and "focus on structure"
    CategoryExplode.tsx The Head & Neck exploded view: one labelled group per category
    categoryLayout.ts   Grid positions and camera distance for that view
    cutPlane.ts         The plane that slices the model in the cut-away view
  clinic/               3D scenes for the clinical cases
  camera/               Camera mode
  ar/                   View in AR
  hero/                 The 3D model on the home page
  ui/                   Top bar, layers / structures / clinic panel, info panel, quiz bar, tooltip
public/                 Logo, model files, Draco decoder (unpacks the models)
tools/                  Blender scripts that made the model files
```

## Models

Switch in the top bar of the 3D app, or by address:

- **Head & Neck** — `/head-neck.html` (default)
  - **Separate by category** (Layers tab) moves each layer, in one piece, to its own labelled place. Hidden layers leave no gap.
    Set `explodeBy` in `src/models.ts` to `'parts'` for the older view where every part moves outward.
- **Eye & Orbit** — `/head-neck.html?model=eye`: the eyeball layer by layer, eye muscles, orbit nerves and vessels,
  the optic nerve to the chiasm and the seven orbit bones (hidden at first; switch them on in the Layers tab). Extras:
  - **Cut-away** switch (Layers tab) slices the eyeball and orbit open to show the inside.
  - **Explode** separates the eyeball front-to-back (cornea → iris → lens → vitreous → retina → sclera).
  - **Clinic** tab (or `/head-neck.html?model=eye#clinic`): how to examine the eye, and 8 clinical cases
    in the EyeRounds layout (history → examination → diagnosis → discussion → treatment), each linked to the structures on the model.
    Content: `src/anatomy/eyeClinic.ts`; info cards: `src/anatomy/eyeInfo.ts`.
  - **See it in 3D** (in each case): *Healthy / Disease / Treatment* changes the model itself and adds labelled
    objects — e.g. the bowed iris and laser iridotomy, detached retina and gas bubble, aneurysm and coils,
    pituitary tumour, floor fracture and titanium plate, cataract and lens implant — plus a picture of what the
    patient sees. Scenes: `src/clinic/caseScenes.ts` (tools in `src/clinic/sceneKit.ts`).

- **First-Year Foundation** — `/head-neck.html?model=foundation`: the whole skeleton (axial and appendicular in different
  colours), joints coloured by type, example muscles and lymphoid organs (both hidden at first).
  - **Topics** tab: seven general-anatomy topics, each linked to the structures on the model. Content: `src/anatomy/foundationGuide.ts`.
  - **Anatomical planes** (Topics and Layers tabs): median, paramedian, coronal and transverse.
  - The info cards have not been checked by an anatomy expert yet.

Models are defined in `src/models.ts`.

## Quiz, camera mode and AR

All three are in the top bar of the 3D app and work with every model.

- **Quiz** (or `/head-neck.html#quiz`): 10 rounds of “find the …”; the best score for each model is kept in the browser.
- **Camera**: the model floats over the live camera picture, without AR. On phones the motion sensors keep it in place
  as you look around; on a computer the webcam is the background and you drag to rotate. Code: `src/camera/`.
- **View in AR** (or `/head-neck.html#ar`, which loads the page ready for AR):
  - Android Chrome / Meta Quest: WebXR — find a surface, tap to place, tap parts to identify,
    pinch to resize, twist to rotate; buttons for layers and explode. Code: `src/ar/`.
  - iPhone / iPad Safari: Apple Quick Look, from a USDZ built on the fly from the visible layers (without the skin).
  - Elsewhere: a dialog with a QR code to open the page on a phone.
- On a phone, AR and camera mode need the site on **https** (any static host), so `localhost` can't be used to test them there.
