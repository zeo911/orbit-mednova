/**
 * 3D scenes for the clinic cases (eye model): what each disease looks like on the model, and what treatment does.
 * Each stage changes the real anatomy (via SceneKit) and adds labelled extra objects.
 * Positions come from the model's own structures, so they follow the anatomy if the model is re-exported.
 *
 * Model space: +z front, +y up, -x lateral (temple side, right eye), +x medial (nose side). R = eye radius.
 */
import * as THREE from 'three';
import type { LayerId } from '../anatomy/data';
import { GLOBE, SceneKit, pulse } from './sceneKit';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** How one eye's vision looks to the patient. */
export type Vis = 'clear' | 'haze' | 'brown' | 'lowerDark' | 'dark' | 'temporal' | 'double';
export interface Vision { left: Vis; right: Vis; note: string }

export interface StageSpec {
  /** Slice the model open to see inside. */
  cutaway?: boolean;
  /** Camera: look at this structure from this direction (model space), at this distance. */
  camera: { key: string; dir: [number, number, number]; dist: number };
  layerOps?: Partial<Record<LayerId, number>>;
  /** "What you see on the model". */
  shows: string[];
  vision: Vision;
  build: (k: SceneKit) => void;
}

export type Stage = 'disease' | 'treatment';
export type CaseScene = Record<Stage, StageSpec>;

const SIDE: [number, number, number] = [1, 0.18, 0.05];
/** For views inside the eye: fade the nerves, which otherwise cross in front of the cut. */
const INSIDE: Partial<Record<LayerId, number>> = { nerves: 0.22 };

/* ---------- shared pieces ---------- */

/** Upper eyelid shell over the eye. `cover` = how far down it reaches (radians from the top; ~1.2 normal, ~1.85 drooping). */
function upperLid(k: SceneKit, centre: THREE.Vector3, cover: number, color = 0xdcae94, r = 1.12) {
  const g = new THREE.SphereGeometry(r * k.R, 48, 24, Math.PI / 2 - 1.15, 2.3, 0, cover);
  // Semi-transparent so the eye underneath stays visible.
  const m = k.mesh(g, color, { double: true, rough: 0.7, clearcoat: 0.1, opacity: 0.55 });
  m.position.copy(centre);
  return m;
}

function lowerLid(k: SceneKit, centre: THREE.Vector3, color = 0xdcae94, r = 1.12) {
  const g = new THREE.SphereGeometry(r * k.R, 48, 16, Math.PI / 2 - 1.1, 2.2, Math.PI / 2 + 0.45, 0.85);
  const m = k.mesh(g, color, { double: true, rough: 0.7, clearcoat: 0.1, opacity: 0.55 });
  m.position.copy(centre);
  return m;
}

/** Small particles moving along a path, in a loop. */
function flow(k: SceneKit, pts: THREE.Vector3[], n: number, color: number, r: number, speed = 0.25) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const dots = Array.from({ length: n }, () => k.sphere(pts[0], r, color, { emissive: color, ei: 0.6, opacity: 0.9 }));
  k.animate((t) => dots.forEach((d, i) => d.position.copy(curve.getPointAt(((t * speed) + i / n) % 1))));
}

/* ======================================================================= */

export const CASE_SCENES: Record<string, CaseScene> = {
  /* ---------------- 1. Acute angle-closure glaucoma ---------------- */
  glaucoma: {
    disease: {
      cutaway: true,
      camera: { key: 'iris', dir: SIDE, dist: 3.2 },
      layerOps: INSIDE,
      shows: [
        'Iris bowed forward against the cornea — the drainage angle is shut',
        'Very shallow anterior chamber',
        'Fluid (blue dots) trapped behind the iris',
        'Hazy cornea and red eye; arrows = high pressure',
      ],
      vision: { left: 'clear', right: 'haze', note: 'Right eye blurred, with coloured halos around lights' },
      build: (k) => {
        const ib = k.box('iris');
        const ic = ib.getCenter(V());
        const irisR = ib.getSize(V()).y / 2;
        const ac = k.box('antchamber');
        k.transform('antchamber', k.scaling(1, 1, 0.45, V(ic.x, ic.y, ac.max.z)));
        k.transform('iris', k.translation(0, 0, 0.07));
        k.tint('cornea', { color: 0xe6eef1, opacity: 0.8 });
        k.tint('sclera', { color: 0xf0c2ba });
        // pressure arrows
        const arrows: THREE.Mesh[] = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const dir = V(Math.cos(a) * 0.35, Math.sin(a), Math.cos(a) * 0.9).normalize();
          const c = k.mesh(new THREE.ConeGeometry(0.07 * k.R, 0.22 * k.R, 16), 0xd7263d, { emissive: 0xd7263d, ei: 0.5 });
          c.position.copy(k.P).addScaledVector(dir, 1.22 * k.R);
          c.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
          arrows.push(c);
        }
        k.animate((t) => arrows.forEach((c) => c.scale.setScalar(0.85 + 0.3 * pulse(t, 4))));
        // aqueous trapped behind the iris
        const dots = Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return { a, s: k.sphere(V(), 0.03 * k.R, 0x3a8de0, { emissive: 0x3a8de0, ei: 0.7 }) };
        });
        k.animate((t) => dots.forEach(({ a, s }, i) => {
          const rr = irisR * (0.62 + 0.08 * Math.sin(t * 2 + i));
          s.position.set(ic.x + Math.cos(a + t * 0.2) * rr * 0.4, ic.y + Math.sin(a + t * 0.2) * rr, ib.min.z - 0.05 * k.R);
        }));
        k.label('Pressure 56 mmHg (normal 10–21)', k.v(0, 1.25, 0), V(0, 0.55, 0.2), 'red');
        k.label('Iris pushed forward — angle closed', V(ic.x, ic.y + irisR * 0.92, ib.max.z), V(0, 0.45, 1.25), 'red');
        k.label('Shallow anterior chamber', V(ic.x, ic.y - irisR * 0.3, ac.max.z - 0.05 * k.R), V(0, -0.85, 1.2));
        k.label('Fluid trapped behind the iris', V(ic.x, ic.y - irisR * 0.6, ib.min.z - 0.05 * k.R), V(0, -1.05, -0.4), 'blue');
      },
    },
    treatment: {
      cutaway: true,
      camera: { key: 'iris', dir: SIDE, dist: 3.2 },
      layerOps: INSIDE,
      shows: [
        'Green beam: YAG laser makes a tiny hole near the top of the iris (iridotomy)',
        'Fluid (blue dots) now flows through the hole to the drainage angle',
        'The iris falls back, the angle opens and the pressure returns to normal',
        'Done in both eyes; drops and acetazolamide lower the pressure first',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Vision clears once the pressure is down and the cornea is clear again' },
      build: (k) => {
        const ib = k.box('iris');
        const ic = ib.getCenter(V());
        const irisR = ib.getSize(V()).y / 2;
        const hole = V(ic.x - 0.12 * k.R, ic.y + irisR * 0.78, ic.z);
        const thick = Math.max(ib.getSize(V()).z, 0.04 * k.R);
        k.rod(hole.clone().setZ(ib.min.z - 0.01 * k.R), hole.clone().setZ(ib.max.z + 0.01 * k.R), 0.06 * k.R, 0x120808);
        const beam = k.rod(hole, hole.clone().add(V(0, 0.25 * k.R, 3.2 * k.R)), 0.018 * k.R, 0x37e07a, { emissive: 0x37e07a, ei: 1, opacity: 0.8 });
        k.animate((t) => { (beam.material as THREE.MeshPhysicalMaterial).opacity = 0.25 + 0.65 * pulse(t, 6); });
        flow(k, [
          V(ic.x - 0.12 * k.R, ic.y + irisR * 0.4, ib.min.z - 0.08 * k.R),
          V(hole.x, hole.y, ib.min.z - 0.05 * k.R),
          V(hole.x, hole.y, ib.max.z + thick),
          V(hole.x, hole.y + irisR * 0.2, ib.max.z + 0.12 * k.R),
          V(hole.x, ic.y + irisR * 1.02, ib.max.z + 0.02 * k.R),
        ], 9, 0x3a8de0, 0.03 * k.R, 0.22);
        k.label('Laser iridotomy: a tiny hole in the iris', hole, V(0, 0.75, 1.1), 'green');
        k.label('Fluid drains again → pressure 14 mmHg', V(ic.x, ic.y + irisR * 1.0, ib.max.z + 0.05 * k.R), V(0, 1.15, -0.6), 'blue');
      },
    },
  },

  /* ---------------- 2. Retinal detachment ---------------- */
  rd: {
    disease: {
      cutaway: true,
      camera: { key: 'vitreous', dir: SIDE, dist: 4 },
      layerOps: INSIDE,
      shows: [
        'Orange horseshoe: the retinal tear near the top',
        'The upper retina has lifted off the wall of the eye and billows into the vitreous',
        'Blue: fluid that leaked through the tear underneath it',
        'Dark specks: pigment floaters in the vitreous',
      ],
      vision: { left: 'clear', right: 'lowerDark', note: 'Upper retina detached → shadow rising from below in the right eye' },
      build: (k) => {
        // The retina sits at ~0.91 R; the detached part hangs further in.
        const cap = new THREE.SphereGeometry(0.78 * k.R, 64, 32, 0, Math.PI * 2, 0.08, 1.05);
        const p = cap.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const v = V(p.getX(i), p.getY(i), p.getZ(i));
          v.multiplyScalar(1 + 0.045 * Math.sin((7 * v.x) / k.R) * Math.cos((5 * v.z) / k.R));
          p.setXYZ(i, v.x, v.y, v.z);
        }
        cap.computeVertexNormals();
        // Detached retina looks grey-white and opaque.
        const flap = k.mesh(cap, 0xeadbd2, { double: true, opacity: 0.97, rough: 0.6, emissive: 0x6b5a52, ei: 0.25 });
        flap.position.copy(k.P).add(V(0, -0.14 * k.R, 0));
        k.animate((t) => { flap.position.y = k.P.y - k.R * (0.14 + 0.03 * Math.sin(t * 1.3)); });
        const fluid = k.mesh(new THREE.SphereGeometry(0.89 * k.R, 48, 24, 0, Math.PI * 2, 0.08, 1.05), 0x6fb8e0, { double: true, opacity: 0.4 });
        fluid.position.copy(k.P);
        const th = 0.62;
        const dir = V(-0.25, Math.cos(th), Math.sin(th)).normalize();
        const tearAt = k.P.clone().addScaledVector(dir, 0.86 * k.R);
        const tear = k.mesh(new THREE.TorusGeometry(0.11 * k.R, 0.028 * k.R, 10, 40, Math.PI * 1.55), 0xf07a1e, { emissive: 0xf07a1e, ei: 0.6 });
        tear.position.copy(tearAt);
        tear.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
        const specks = Array.from({ length: 9 }, (_, i) => ({ i, s: k.sphere(V(), 0.022 * k.R, 0x3b2a22) }));
        k.animate((t) => specks.forEach(({ i, s }) => s.position.copy(k.v(
          -0.3 + 0.08 * Math.sin(t * 0.5 + i), -0.2 + 0.4 * Math.sin(i * 1.7) + 0.06 * Math.sin(t * 0.7 + i * 2), -0.3 + 0.5 * Math.cos(i * 2.3),
        ))));
        k.label('Retinal tear', tearAt, V(0, 0.75, 1.05), 'red');
        k.label('Detached retina', k.v(-0.2, 0.62, -0.45), V(0, 0.95, -0.9));
        k.label('Fluid under the retina', k.v(-0.2, 0.86, -0.3), V(0, 0.45, -1.7), 'blue');
      },
    },
    treatment: {
      cutaway: true,
      camera: { key: 'vitreous', dir: SIDE, dist: 4 },
      layerOps: INSIDE,
      shows: [
        'Vitrectomy: the vitreous gel is removed and replaced with a gas bubble',
        'The bubble floats up and presses the retina back against the wall',
        'White dots: laser scars sealing the edge of the tear',
        'Grey band: the alternative — a silicone scleral buckle around the eye',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Vision blurred by the gas for weeks, then improves; better if the macula never detached' },
      build: (k) => {
        const th = 0.62;
        const dir = V(-0.25, Math.cos(th), Math.sin(th)).normalize();
        const tearAt = k.P.clone().addScaledVector(dir, 0.88 * k.R);
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          k.sphere(tearAt.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.17 * k.R).applyQuaternion(q)), 0.025 * k.R, 0xfdf6d8, { emissive: 0xfff2b0, ei: 0.5 });
        }
        const capT = 0.95;
        const bubble = new THREE.Group();
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.86 * k.R, 48, 24, 0, Math.PI * 2, 0, capT), k.mat(0xeaf6ff, { opacity: 0.45, clearcoat: 1, double: true }));
        const level = new THREE.Mesh(new THREE.CircleGeometry(0.86 * k.R * Math.sin(capT), 48), k.mat(0xb9dcf2, { opacity: 0.55, double: true }));
        level.rotation.x = -Math.PI / 2;
        level.position.y = 0.86 * k.R * Math.cos(capT);
        bubble.add(shell, level);
        bubble.position.copy(k.P);
        k.add(bubble);
        k.animate((t) => { bubble.position.y = k.P.y + 0.012 * k.R * Math.sin(t * 1.5); });
        const buckle = k.mesh(new THREE.TorusGeometry(1.04 * k.R, 0.06 * k.R, 12, 96), 0x9aa3ad, { rough: 0.6 });
        buckle.position.copy(k.P).add(V(0, 0, -0.05 * k.R));
        k.label('Gas bubble holds the retina flat', k.v(-0.2, 0.75, -0.2), V(0, 0.85, -1.0), 'blue');
        k.label('Laser seals the tear', tearAt, V(0, 0.75, 1.05), 'green');
        k.label('Or: scleral buckle (silicone band)', k.v(-0.2, -1.04, 0), V(0, -0.55, 0.9));
      },
    },
  },

  /* ---------------- 3. Central retinal artery occlusion ---------------- */
  crao: {
    disease: {
      cutaway: true,
      camera: { key: 'retina', dir: [1, 0.15, -0.25], dist: 3.8 },
      layerOps: INSIDE,
      shows: [
        'Yellow: a clot (embolus) stuck in the central retinal artery inside the optic nerve',
        'The retina it feeds turns pale and swollen',
        'Red spot at the back: the “cherry-red spot” — the thin fovea still shows the blood beneath',
        'Yellow ring marks the likely source: plaque in the internal carotid artery',
      ],
      vision: { left: 'clear', right: 'dark', note: 'Sudden painless loss of almost all vision in the right eye' },
      build: (k) => {
        k.tint('retina', { color: 0xece0d8 });
        const spot = k.sphere(k.v(-0.08, 0, -0.8), 0.12 * k.R, 0xd0142a, { emissive: 0xd0142a, ei: 0.7 });
        spot.scale.set(1, 1, 0.7);
        // Where the artery enters the optic nerve, just behind the eye (kept on the visible side of the cut).
        const at = k.v(-0.05, 0, -1.12);
        const clot = k.sphere(at, 0.11 * k.R, 0xf3d23c, { emissive: 0xf3c21c, ei: 0.7 });
        k.animate((t) => clot.scale.setScalar(0.85 + 0.3 * pulse(t, 5)));
        const ica = k.center('ica');
        const ring = k.mesh(new THREE.TorusGeometry(0.2 * k.R, 0.04 * k.R, 10, 40), 0xf3d23c, { emissive: 0xf3c21c, ei: 0.6 });
        ring.position.copy(ica);
        (ring.material as THREE.Material).clippingPlanes = [];
        k.animate((t) => ring.rotation.set(t * 0.8, t, 0));
        k.label('Clot in the retinal artery', at, V(0, -1.0, -0.2), 'red');
        k.label('Pale, swollen retina', k.v(-0.2, 0.7, -0.6), V(0, 0.7, 0.6));
        k.label('Cherry-red spot', k.v(-0.08, 0, -0.8), V(0, -0.6, 0.9), 'red');
        k.label('Source: carotid plaque', ica, V(0, 0.9, 0.6));
      },
    },
    treatment: {
      cutaway: true,
      camera: { key: 'retina', dir: [1, 0.15, -0.25], dist: 3.8 },
      layerOps: INSIDE,
      shows: [
        'Treated as a stroke: there is no reliable way to unblock the artery in time',
        'Glowing ring: find and treat the source — carotid ultrasound, heart rhythm and echo',
        'Then antiplatelets, statin, blood-pressure control; carotid surgery if severely narrowed',
        'In older patients check ESR/CRP first: giant cell arteritis needs steroids at once',
      ],
      vision: { left: 'clear', right: 'dark', note: 'Vision in the affected eye rarely recovers — the aim is to protect the brain and the other eye' },
      build: (k) => {
        k.tint('retina', { color: 0xe9cfc4 });
        const ica = k.center('ica');
        const ring = k.mesh(new THREE.TorusGeometry(0.24 * k.R, 0.045 * k.R, 10, 40), 0x37b26c, { emissive: 0x37b26c, ei: 0.8 });
        ring.position.copy(ica);
        (ring.material as THREE.Material).clippingPlanes = [];
        k.animate((t) => { ring.rotation.set(t * 0.8, t, 0); ring.scale.setScalar(0.9 + 0.25 * pulse(t, 3)); });
        k.tint(['ica', 'ophthalmicart'], { emissive: 0x37b26c, ei: 0.35 });
        k.label('Find & treat the source (stroke work-up)', ica, V(0, 0.8, 0.4), 'green');
        k.label('Check ESR/CRP — giant cell arteritis?', k.center('ophthalmicart'), V(0, -0.9, 0.6));
      },
    },
  },

  /* ---------------- 4. Third nerve palsy (aneurysm) ---------------- */
  cn3: {
    disease: {
      // Almost from the front: the eye's deviation shows, and the aneurysm (further back, towards the midline) appears to its right.
      camera: { key: 'cn3', dir: [0.28, 0.3, 1], dist: 4.6 },
      layerOps: { bones: 0.15, vessels: 0.5 },
      shows: [
        'Eye turned down and out — only lateral rectus (CN VI) and superior oblique (CN IV) still pull',
        'Greyed muscles: everything CN III supplies is paralysed, including the lid lifter',
        'Drooping upper lid (ptosis) and a large black pupil',
        'Red balloon: posterior communicating artery aneurysm pressing on CN III',
      ],
      vision: { left: 'clear', right: 'double', note: 'Double vision when the lid is lifted' },
      build: (k) => {
        const ib = k.box('iris');
        const ic = ib.getCenter(V());
        const irisR = ib.getSize(V()).y / 2;
        const nb = k.box('cn3');
        const M = k.rotation(16, -26);
        k.transform(GLOBE, M);
        const pupil = k.mesh(new THREE.CylinderGeometry(0.62 * irisR, 0.62 * irisR, 0.02 * k.R, 40).rotateX(Math.PI / 2), 0x0b0b0b, { rough: 0.2 });
        pupil.position.set(ic.x, ic.y, ib.max.z + 0.01 * k.R);
        pupil.applyMatrix4(M);
        upperLid(k, k.P, 1.7);
        k.tint(['sr', 'ir', 'mr', 'io', 'lps'], { color: 0x9c8a86 });
        k.tint('cn3', { emissive: 0xff7a00, ei: 0.6 });
        const at = V(nb.getCenter(V()).x, nb.getCenter(V()).y, nb.min.z + 0.12 * nb.getSize(V()).z);
        k.tint('cavsinus', { opacity: 0.12 });
        // Glowing so it stands out from the carotid artery it bulges from.
        const an = k.sphere(at, 0.36 * k.R, 0xff2d4a, { emissive: 0xff1030, ei: 0.6, clearcoat: 1, onTop: true });
        k.animate((t) => {
          an.scale.setScalar(0.92 + 0.12 * pulse(t, 5));
          (an.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.3 + 0.6 * pulse(t, 5);
        });
        const front = k.v(0, 0, 1).applyMatrix4(M);
        k.label('Eye turned down and out', front, V(-1.1, -0.6, 0.6));
        k.label('Drooping lid (ptosis)', k.v(0, 0.95, 0.6), V(-0.8, 0.7, 0.4));
        k.label('Large pupil', pupil.position, V(0.9, -0.7, 0.5));
        k.label('Aneurysm presses on CN III', at, V(0.6, 0.85, 0.2), 'red');
      },
    },
    treatment: {
      // Almost from the front: the eye's deviation shows, and the aneurysm (further back, towards the midline) appears to its right.
      camera: { key: 'cn3', dir: [0.28, 0.3, 1], dist: 4.6 },
      layerOps: { bones: 0.15, vessels: 0.5 },
      shows: [
        'Urgent CT angiography finds the aneurysm',
        'Metal coils are threaded in through an artery (endovascular coiling) and fill it so it cannot burst',
        'With the pressure off, CN III recovers over weeks to months',
        'Eye position, lid and pupil gradually return to normal',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Double vision usually improves as the nerve recovers (prisms or surgery if it doesn’t)' },
      build: (k) => {
        const nb = k.box('cn3');
        upperLid(k, k.P, 1.15);
        const at = V(nb.getCenter(V()).x, nb.getCenter(V()).y, nb.min.z + 0.12 * nb.getSize(V()).z);
        k.tint('cavsinus', { opacity: 0.12 });
        k.sphere(at, 0.32 * k.R, 0xff2d4a, { opacity: 0.28, onTop: true });
        const coil = k.mesh(new THREE.TorusKnotGeometry(0.15 * k.R, 0.025 * k.R, 160, 10, 3, 7), 0xcfd3da, { metal: 1, rough: 0.25, onTop: true });
        coil.position.copy(at);
        k.animate((t) => coil.rotation.set(t * 0.4, t * 0.6, 0));
        k.tint('cn3', { emissive: 0x37b26c, ei: 0.35 });
        k.label('Coils seal the aneurysm', at, V(0.6, 0.85, 0.2), 'green');
        k.label('CN III recovers over weeks–months', k.center('cn3'), V(0.4, -0.9, 0.5), 'green');
      },
    },
  },

  /* ---------------- 5. Pituitary tumour and the chiasm ---------------- */
  pit: {
    disease: {
      camera: { key: 'chiasm', dir: [0.7, 0.35, 1], dist: 4.4 },
      layerOps: { bones: 0.18 },
      shows: [
        'Purple: a pituitary tumour growing up out of the sella (bones made see-through)',
        'It pushes the optic chiasm (glowing) upward',
        'The crossing fibres in the middle of the chiasm carry the outer half of each eye’s view',
        'So both outer (temporal) fields are lost — bitemporal hemianopia',
      ],
      vision: { left: 'temporal', right: 'temporal', note: 'Outer half of the field lost in both eyes' },
      build: (k) => {
        const cb = k.box('chiasm');
        const c = cb.getCenter(V());
        k.transform(['chiasm', 'optictract'], k.translation(0, 0.2, 0));
        k.tint('chiasm', { emissive: 0xff8a00, ei: 0.6 });
        const tum = k.sphere(V(c.x, cb.min.y - 0.45 * k.R, c.z + 0.05 * k.R), 0.6 * k.R, 0xa86a9c, { rough: 0.55, clearcoat: 0.5, opacity: 0.92, onTop: true });
        tum.scale.set(1.15, 1, 1);
        k.animate((t) => {
          const s = 1 + 0.03 * pulse(t, 2);
          tum.scale.set(1.15 * s, s, s);
          k.meshes('chiasm').forEach((m) => (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + 0.5 * pulse(t, 3));
        });
        k.label('Pituitary tumour', tum.position, V(0.9, -0.8, 0.4), 'red');
        k.label('Optic chiasm squeezed', V(c.x, cb.max.y + 0.2 * k.R, c.z), V(0.3, 0.9, 0.4), 'red');
      },
    },
    treatment: {
      camera: { key: 'chiasm', dir: [0.7, 0.35, 1], dist: 4.4 },
      layerOps: { bones: 0.18 },
      shows: [
        'Silver rod: surgery through the nose and sphenoid sinus (transsphenoidal) removes the tumour',
        'The chiasm drops back and is no longer squeezed',
        'A prolactin-secreting tumour is treated with cabergoline tablets instead',
        'Visual fields often improve within weeks; hormones are checked for life',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Fields usually improve after decompression' },
      build: (k) => {
        const cb = k.box('chiasm');
        const c = cb.getCenter(V());
        const at = V(c.x, cb.min.y - 0.35 * k.R, c.z + 0.05 * k.R);
        k.sphere(at, 0.18 * k.R, 0xa86a9c, { opacity: 0.6, onTop: true });
        k.tint('chiasm', { emissive: 0x37b26c, ei: 0.35 });
        const tool = k.rod(at.clone().add(V(0, -0.1 * k.R, 0.25 * k.R)), at.clone().add(V(0, -0.9 * k.R, 3.6 * k.R)), 0.035 * k.R, 0xcfd3da, { metal: 1, rough: 0.25 });
        const base = tool.position.clone();
        k.animate((t) => tool.position.copy(base).add(V(0, -0.04, 0.16).multiplyScalar(k.R * Math.sin(t * 1.6))));
        k.label('Transsphenoidal surgery', at.clone().add(V(0, -0.5 * k.R, 1.8 * k.R)), V(0.6, -0.7, 0.4), 'green');
        k.label('Chiasm decompressed', V(c.x, cb.max.y, c.z), V(0.3, 0.9, 0.4), 'green');
      },
    },
  },

  /* ---------------- 6. Orbital floor blow-out fracture ---------------- */
  blowout: {
    disease: {
      cutaway: true,
      camera: { key: 'ir', dir: [1, 0.75, 0.55], dist: 4.2 },
      layerOps: { ...INSIDE, bones: 0.35 },
      shows: [
        'Broken pieces of the thin orbital floor pushed down into the maxillary sinus',
        'Inferior rectus (glowing) dragged down and trapped in the crack — the eye can’t look up',
        'Eye sits lower and further back (enophthalmos)',
        'Infra-orbital nerve (yellow glow) bruised → numb cheek; blood in the sinus',
      ],
      vision: { left: 'clear', right: 'double', note: 'Double vision, worst when looking up' },
      build: (k) => {
        const irb = k.box('ir');
        const floorY = irb.min.y - 0.1 * k.R;
        const hc = V(k.P.x - 0.12 * k.R, floorY, irb.getCenter(V()).z);
        k.transform('ir', k.translation(0, -0.3, 0));
        k.tint('ir', { emissive: 0xd7263d, ei: 0.45 });
        k.transform(GLOBE, k.translation(0, -0.08, -0.14));
        k.tint('cn5_2', { emissive: 0xffc400, ei: 0.7 });
        k.animate((t) => k.meshes('cn5_2').forEach((m) => (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + 0.6 * pulse(t, 3)));
        // Dark crack in the floor, with bone fragments hinged down into the maxillary sinus.
        // An open, jagged rim, so you can look through the hole into the sinus below.
        const crack = k.mesh(new THREE.RingGeometry(0.3 * k.R, 0.42 * k.R, 9).rotateX(-Math.PI / 2), 0x2a1510, { double: true, rough: 0.9 });
        crack.position.copy(hc).add(V(0, 0.01 * k.R, 0));
        for (let i = 0; i < 5; i++) {
          const f = k.mesh(new THREE.BoxGeometry(0.34 * k.R, 0.05 * k.R, 0.24 * k.R), 0xf1e6cc, { rough: 0.7, emissive: 0x5a4a30, ei: 0.2 });
          f.position.copy(hc).add(V(((i % 3) - 1) * 0.22 * k.R, -0.12 * k.R - (i % 2) * 0.12 * k.R, (Math.floor(i / 2) - 0.6) * 0.26 * k.R));
          f.rotation.set(0.7 + i * 0.25, i * 0.9, (i % 2 ? 1 : -1) * 0.6);
        }
        const blood = k.sphere(hc.clone().add(V(0, -0.6 * k.R, 0)), 0.38 * k.R, 0xa3161c, { opacity: 0.85, emissive: 0x5a0000, ei: 0.3 });
        k.label('Floor fractured into the sinus', hc, V(0, -0.75, -1.6), 'red');
        k.label('Blood in the maxillary sinus', blood.position, V(0, -0.7, 0.9), 'red');
        k.label('Inferior rectus trapped', irb.getCenter(V()).add(V(0, -0.3 * k.R, 0)), V(0, 0.4, -1.9), 'red');
        k.label('Numb cheek (infra-orbital nerve)', k.center('cn5_2'), V(0, 0.2, 2.1));
      },
    },
    treatment: {
      cutaway: true,
      camera: { key: 'ir', dir: [1, 0.75, 0.55], dist: 4.2 },
      layerOps: { ...INSIDE, bones: 0.35 },
      shows: [
        'The trapped muscle is freed and lifted back into the orbit',
        'Grey grid: a titanium mesh plate (or implant) rebuilds the orbital floor',
        'The eye returns to its normal height and position',
        'Urgent if the muscle is trapped (especially children); otherwise usually within ~2 weeks',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Double vision usually settles once the muscle is free' },
      build: (k) => {
        const irb = k.box('ir');
        const floorY = irb.min.y - 0.1 * k.R;
        const hc = V(k.P.x - 0.12 * k.R, floorY, irb.getCenter(V()).z);
        const g = new THREE.PlaneGeometry(0.85 * k.R, 0.75 * k.R, 8, 7).rotateX(-Math.PI / 2);
        const plate = k.mesh(g, 0xb8bec6, { metal: 0.9, rough: 0.3, double: true, opacity: 0.85 });
        plate.position.copy(hc);
        const grid = new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color: 0x59616b }));
        grid.position.copy(hc).add(V(0, 0.004 * k.R, 0));
        k.add(grid);
        for (const dx of [-0.3, 0.3]) k.rod(hc.clone().add(V(dx * k.R, 0.02 * k.R, 0.37 * k.R)), hc.clone().add(V(dx * k.R, -0.15 * k.R, 0.37 * k.R)), 0.025 * k.R, 0x8a929c, { metal: 1 });
        k.tint('ir', { emissive: 0x37b26c, ei: 0.3 });
        k.label('Titanium mesh rebuilds the floor', hc, V(0, -1.35, -1.0), 'green');
        k.label('Muscle freed', irb.getCenter(V()), V(0, -0.2, -1.9), 'green');
      },
    },
  },

  /* ---------------- 7. Orbital cellulitis ---------------- */
  cellulitis: {
    disease: {
      camera: { key: 'sclera', dir: [0.75, 0.3, 1], dist: 4.6 },
      layerOps: { bones: 0.3 },
      shows: [
        'Yellow: an abscess between the ethmoid bone and the medial rectus',
        'Red haze: infection and swelling filling the orbit',
        'Eye pushed forward and outward (proptosis); eyelids red and swollen',
        'Pulsing veins: infection can travel back to the cavernous sinus',
      ],
      vision: { left: 'clear', right: 'haze', note: 'Painful eye movements; any loss of vision or colour vision is an emergency' },
      build: (k) => {
        const mb = k.box('mr');
        const mc = mb.getCenter(V());
        const ab = k.sphere(V(mb.max.x + 0.16 * k.R, mc.y + 0.05 * k.R, mc.z + 0.15 * k.R), 0.32 * k.R, 0xe0c64a, { rough: 0.5, emissive: 0x806a10, ei: 0.4, onTop: true });
        ab.scale.set(0.55, 1, 1.7);
        k.transform(GLOBE, k.translation(-0.12, 0, 0.3));
        const eyeC = k.v(-0.12, 0, 0.32);
        upperLid(k, eyeC, 1.42, 0xd98a7c, 1.25);
        lowerLid(k, eyeC, 0xd98a7c, 1.25);
        const halo = k.sphere(k.v(0.15, 0, -0.3), 1.75 * k.R, 0xff3b2f, { opacity: 0.12, emissive: 0xff2010, ei: 0.5, double: true });
        k.animate((t) => { (halo.material as THREE.MeshPhysicalMaterial).opacity = 0.08 + 0.08 * pulse(t, 2.5); });
        k.tint('ethmoid', { color: 0xdba292 });
        k.tint(['ophthalmicvein', 'cavsinus'], { emissive: 0xff2010, ei: 0.5 });
        k.animate((t) => k.meshes(['ophthalmicvein', 'cavsinus']).forEach((m) => (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + 0.6 * pulse(t, 4)));
        k.label('Abscess from the ethmoid sinus', ab.position, V(1.0, 0.7, 0.3), 'red');
        k.label('Eye pushed forward (proptosis)', k.v(-0.12, 0, 1.32), V(-1.1, -0.5, 0.4));
        k.label('Swollen eyelids', k.v(-0.1, 1.1, 0.7), V(-0.9, 0.6, 0.2));
        k.label('Risk: cavernous sinus spread', k.center('cavsinus'), V(0.8, 0.8, 0), 'red');
      },
    },
    treatment: {
      camera: { key: 'sclera', dir: [0.75, 0.3, 1], dist: 4.6 },
      layerOps: { bones: 0.3 },
      shows: [
        'Admit for IV antibiotics; eye, ENT and paediatric teams together',
        'Silver tube: the abscess is drained through the nose (endoscopic sinus surgery)',
        'Swelling settles and the eye moves back into place',
        'Vision, colour vision and pupils checked several times a day',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Full recovery is expected with prompt treatment' },
      build: (k) => {
        const mb = k.box('mr');
        const mc = mb.getCenter(V());
        const at = V(mb.max.x + 0.16 * k.R, mc.y + 0.05 * k.R, mc.z + 0.15 * k.R);
        const ab = k.sphere(at, 0.12 * k.R, 0xd9c25a, { opacity: 0.7 });
        ab.scale.set(0.6, 1, 1.5);
        k.rod(at, at.clone().add(V(0.9 * k.R, -0.35 * k.R, 1.6 * k.R)), 0.03 * k.R, 0xcfd3da, { metal: 1, rough: 0.25 });
        k.sphere(k.v(0.15, 0, -0.3), 1.75 * k.R, 0xff3b2f, { opacity: 0.04, double: true });
        k.label('Abscess drained via the nose', at, V(1.0, 0.7, 0.3), 'green');
        k.label('IV antibiotics', k.v(0, 1.0, 0.2), V(-0.6, 0.8, 0.3), 'green');
      },
    },
  },

  /* ---------------- 8. Cataract ---------------- */
  cataract: {
    disease: {
      cutaway: true,
      camera: { key: 'lens', dir: SIDE, dist: 3 },
      layerOps: INSIDE,
      shows: [
        'The lens has turned yellow-brown and cloudy',
        'Yellow lines: light entering the eye is scattered instead of focused on the retina',
        'That causes blur, faded colours and glare from headlights',
      ],
      vision: { left: 'brown', right: 'brown', note: 'Dim, yellowed, blurry vision with glare' },
      build: (k) => {
        k.tint('lens', { color: 0xa77d3a, opacity: 0.97 });
        const lc = k.center('lens');
        const rays: THREE.Mesh[] = [];
        for (const dy of [-0.32, 0, 0.32]) rays.push(k.rod(lc.clone().add(V(0, dy * k.R, 2.4 * k.R)), lc.clone().add(V(0, dy * 0.6 * k.R, 0.1 * k.R)), 0.012 * k.R, 0xffd23c, { emissive: 0xffc400, ei: 0.8 }));
        for (let i = 0; i < 7; i++) {
          const a = -1.1 + i * 0.37;
          rays.push(k.rod(lc.clone().add(V(0, 0, -0.08 * k.R)), lc.clone().add(V(-0.1 * k.R, Math.sin(a) * 0.75 * k.R, -Math.cos(a) * 0.55 * k.R - 0.1 * k.R)), 0.009 * k.R, 0xffd23c, { emissive: 0xffc400, ei: 0.8, opacity: 0.7 }));
        }
        k.animate((t) => rays.forEach((r, i) => { (r.material as THREE.MeshPhysicalMaterial).opacity = 0.35 + 0.55 * pulse(t * 2 + i * 0.4, 2); }));
        k.label('Cloudy yellow-brown lens', lc, V(0, 0.95, 0.7), 'red');
        k.label('Light scattered → glare & blur', lc.clone().add(V(0, -0.4 * k.R, -0.4 * k.R)), V(0, -0.85, -0.9));
      },
    },
    treatment: {
      cutaway: true,
      camera: { key: 'lens', dir: SIDE, dist: 3 },
      layerOps: INSIDE,
      shows: [
        'Silver probe: through a 2–3 mm cut at the edge of the cornea, ultrasound breaks up and removes the cloudy lens (phacoemulsification)',
        'A folded artificial lens (IOL) is slipped into the empty lens capsule',
        'Clear optic with two blue loops (haptics) that hold it centred',
        'Day case under local anaesthetic; vision often clears within days',
      ],
      vision: { left: 'clear', right: 'clear', note: 'Clear, bright vision; glasses may still be needed for reading' },
      build: (k) => {
        const lb = k.box('lens');
        const lc = lb.getCenter(V());
        const lr = lb.getSize(V()).y / 2;
        k.tint('lens', { opacity: 0 });
        const iol = new THREE.Group();
        iol.add(new THREE.Mesh(new THREE.CylinderGeometry(0.48 * lr, 0.48 * lr, 0.06 * k.R, 48).rotateX(Math.PI / 2), k.mat(0xeaf6ff, { opacity: 0.6, clearcoat: 1 })));
        for (const s of [1, -1]) {
          const pts = [V(0.42, 0.18), V(0.82, 0.55), V(0.62, 0.92), V(0.22, 1.0)].map((p) => V(p.x * s * lr, p.y * s * lr, 0));
          iol.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.014 * k.R, 8), k.mat(0x3f74d0, { emissive: 0x1f4fa0, ei: 0.3 })));
        }
        iol.position.copy(lc);
        k.add(iol);
        k.animate((t) => iol.rotation.set(0, 0, t * 0.25));
        const tip = lc.clone().add(V(-0.1 * k.R, 0.1 * lr, 0.15 * k.R));
        const from = k.v(-0.55, 0.35, 1.6);
        const probe = k.rod(tip, from, 0.03 * k.R, 0xcfd3da, { metal: 1, rough: 0.25 });
        const base = probe.position.clone();
        const d = from.clone().sub(tip).normalize();
        k.animate((t) => probe.position.copy(base).addScaledVector(d, (0.1 + 0.12 * Math.sin(t * 2)) * k.R));
        k.label('Phaco probe removes the cloudy lens', tip, V(0, 0.95, 1.0), 'green');
        k.label('New clear lens implant (IOL)', lc.clone().add(V(0, -0.5 * lr, 0)), V(0, -0.95, -0.9), 'blue');
      },
    },
  },
};
