# Orbit MedNova — React version

Interactive Head & Neck 3D anatomy, built with **Vite + React + TypeScript +
React Three Fiber** (Three.js for React).

## Run it

You need [Node.js LTS](https://nodejs.org/). Then, in this folder:

```powershell
npm install
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with instant reload |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

To put it online, upload `dist/` to any static host (Netlify, Vercel, Cloudflare
Pages, GitHub Pages), or connect the repo and use build command `npm run build`,
output folder `dist`.

## Using a real anatomy model

Drop a `head-neck.glb` into `public/models/` — see
[public/models/README.md](public/models/README.md) for where to get one and how
to export it. Without it, the built-in procedural model is used.

## Where things are

```
src/
  anatomy/
    data.ts             Structure names, descriptions, clinical notes, layers  ← edit content here
    nameMap.ts          Matches mesh names in a GLB to the entries in data.ts
    proceduralModel.ts  Built-in model (fallback)
    loadRig.ts          Loads the GLB if present, else the built-in model
    rig.ts              Layers, opacity, explode, highlight — works for both models
  viewer/
    Viewer.tsx          The 3D scene: lights, environment, shadows, controls
    AnatomyModel.tsx    The model with click / hover handlers
    CameraRig.tsx       Camera views and "focus on structure"
  ui/                   Top bar, layers panel, info panel, tooltip
  store.ts              Shared state (selection, layers, explode…)
```

## Models

Switch in the top bar, or by address:

- **Head & Neck** — `/` (default)
- **Eye & Orbit** — `/?model=eye`: the eyeball layer by layer, eye muscles, orbit nerves and vessels,
  the optic nerve to the chiasm and the seven orbit bones. Extras:
  - **Cut-away** switch (Layers tab) slices the eyeball and orbit open to show the inside.
  - **Explode** separates the eyeball front-to-back (cornea → iris → lens → vitreous → retina → sclera).
  - **Clinic** tab (or `/?model=eye#clinic`): how to examine the eye, and 8 clinical cases
    in the EyeRounds layout (history → examination → diagnosis → discussion → treatment), each linked to the structures on the model.
    Content: `src/anatomy/eyeClinic.ts`; info cards: `src/anatomy/eyeInfo.ts`.
  - **See it in 3D** (in each case): *Healthy / Disease / Treatment* changes the model itself and adds labelled
    objects — e.g. the bowed iris and laser iridotomy, detached retina and gas bubble, aneurysm and coils,
    pituitary tumour, floor fracture and titanium plate, cataract and lens implant — plus a picture of what the
    patient sees. Scenes: `src/clinic/caseScenes.ts` (tools in `src/clinic/sceneKit.ts`).

Models are defined in `src/models.ts`.

## Quiz and AR

- **Quiz** (top bar, or open the page with `#quiz`): 10 rounds of “find the …”; best score is kept in the browser.
- **View in AR** (or `#ar`):
  - Android Chrome / Meta Quest: WebXR — find a surface, tap to place, tap parts to identify,
    pinch to resize, twist to rotate; buttons for layers and explode. Code: `src/ar/`.
  - iPhone / iPad Safari: Apple Quick Look, from a USDZ built on the fly from the visible layers.
  - Elsewhere: a dialog with a QR code to open the page on a phone.
- AR needs the site on **https** (any static host). It can't be tested on `localhost` from a phone.

## Not ported yet from the original site

Home page and camera mode (model floating over the phone's camera feed without AR).
