/**
 * Landing-page hero: the same head & neck model as the 3D app (public/models/head-neck.glb),
 * slowly turning, cycling through layers, with a "Class of 2026" graduation cap on top.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadRig } from '../anatomy/loadRig';
import { applyOpacity, applyVisibility, centerOf, type AnatomyRig, type LayerState } from '../anatomy/rig';
import { LAYERS, type LayerId } from '../anatomy/data';
import { makeGradCap, type GradCap } from './gradCap';
import { mergeForHero } from './merge';

const wrap = document.querySelector<HTMLElement>('.hero-visual')!;
const canvas = document.getElementById('heroCanvas') as HTMLCanvasElement;
const chip = document.getElementById('layerChip')!;
const anchorsEl = document.getElementById('anchors')!;
const statCount = document.getElementById('statCount');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
// 1.5 looks the same on phones/retina here and draws ~45% fewer pixels than 2.
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.HemisphereLight(0xfff4e2, 0x8a7a66, 0.6));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb8ff, 1.4); rim.position.set(-4, 2, -3); scene.add(rim);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const turntable = new THREE.Group();
scene.add(turntable);

// Glowing base rings.
const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.2, 96).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x4f97ee, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
ring.position.y = -2.25; scene.add(ring);
const ring2 = ring.clone(); ring2.material = (ring.material as THREE.MeshBasicMaterial).clone();
ring2.scale.setScalar(1.25); (ring2.material as THREE.MeshBasicMaterial).opacity = 0.25; scene.add(ring2);

// Cycling layer showcase.
const ALL = LAYERS.map((l) => l.id);
const states: { label: string; on: LayerId[] }[] = [
  { label: 'Hologram skin', on: ['skin', 'vessels', 'nerves', 'organs', 'bones'] },
  { label: 'Muscles', on: ['skin', 'muscles', 'vessels', 'organs', 'bones', 'nerves'] },
  { label: 'Vessels & nerves', on: ['vessels', 'nerves', 'organs', 'bones'] },
  { label: 'Skeleton & brain', on: ['bones', 'nerves'] },
];
const layers = Object.fromEntries(ALL.map((id) => [id, { on: false, op: 0 }])) as LayerState;
const target = Object.fromEntries(ALL.map((id) => [id, 0])) as Record<LayerId, number>;
let si = 0;
function applyState(i: number) {
  ALL.forEach((id) => { target[id] = states[i].on.includes(id) ? 1 : 0; });
  chip.textContent = 'Layer · ' + states[i].label;
}
applyState(0);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduced) setInterval(() => { si = (si + 1) % states.length; applyState(si); }, 3600);

// Labels pinned to structures. `p` is a fallback position if the structure isn't found.
const anchorDefs = [
  { label: 'Cerebrum', sub: 'Nervous system', key: 'brain', p: [0.25, 3.35, 0.3] },
  { label: 'Common carotid', sub: 'Arterial', key: 'cca', p: [-0.31, 0.75, 0.16] },
  { label: 'Hyoid bone', sub: 'C3 level', key: 'hyoid', p: [0, 1.58, 0.44] },
  { label: 'C1 · Atlas', sub: 'Cervical spine', key: 'atlas', p: [0.4, 1.98, -0.48] },
].map((a) => {
  const el = document.createElement('div');
  el.className = 'anchor right';
  el.innerHTML = `<span class="stem"></span><span class="pin"></span><span class="tag">${a.label}<small>${a.sub}</small></span>`;
  el.style.opacity = '0';
  anchorsEl.appendChild(el);
  return { ...a, el, local: new THREE.Vector3(...(a.p as [number, number, number])) };
});

/** Top of the head and its size there, measured from the skin, in the model's own coordinates. */
function measureCrown(rig: AnatomyRig) {
  rig.root.updateMatrixWorld(true);
  const toRoot = rig.root.matrixWorld.clone().invert();
  const skin = rig.meshes.filter((m) => m.userData.layer === 'skin');
  const meshes = skin.length ? skin : rig.meshes;
  const v = new THREE.Vector3(), mat = new THREE.Matrix4();
  let top = -Infinity;
  const pts: THREE.Vector3[] = [];
  for (const m of meshes) {
    const pos = m.geometry.getAttribute('position');
    mat.multiplyMatrices(toRoot, m.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 40000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mat);
      pts.push(v.clone());
      if (v.y > top) top = v.y;
    }
  }
  // The crown: everything within ~half a head-height of the top.
  const band = pts.filter((p) => p.y > top - 0.55);
  const box = new THREE.Box3().setFromPoints(band);
  const c = box.getCenter(new THREE.Vector3());
  return { crown: new THREE.Vector3(c.x, top, c.z), width: box.max.x - box.min.x, depth: box.max.z - box.min.z };
}

let rig: AnatomyRig | null = null;
let cap: GradCap | null = null;
let firstFrame = true;

loadRig().then(async (full) => {
  if (statCount) statCount.textContent = String(full.keys.length);

  // Measure on the full model (its own coordinates): label positions and the top of the head.
  full.root.updateMatrixWorld(true);
  for (const a of anchorDefs) {
    if (full.byKey.has(a.key)) a.local.copy(full.root.worldToLocal(centerOf(full, a.key)));
  }
  const { crown, width, depth } = measureCrown(full);

  // Then batch it for speed; the merged model keeps the same coordinates.
  const r = mergeForHero(full);
  r.root.position.set(0, -1.75, 0.15);
  turntable.add(r.root);

  const c = makeGradCap(crown, width, depth);
  r.root.add(c.group);

  // Compile every shader up front (hidden layers too), so the page doesn't freeze
  // when the model first appears or when a layer fades in.
  r.root.traverse((o) => { o.visible = true; });
  try { await renderer.compileAsync(scene, camera); } catch { /* falls back to compiling on first draw */ }

  rig = r;
  cap = c;
}).catch((e) => console.error('Hero model failed to load', e));

// Sizing.
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.position.set(0, 0.35, w < 700 ? 14 : 13.2);
  camera.lookAt(0, 0.15, 0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(wrap);
resize();

// Drag to rotate; a tap (not a drag) opens the Head & Neck page.
let rotY = 0.5, vel = 0.0028, dragging = false, lastX = 0, tilt = 0, tiltT = 0;
let downAt: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true; lastX = e.clientX; downAt = { x: e.clientX, y: e.clientY };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* not supported */ }
});
canvas.addEventListener('pointerup', (e) => {
  if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 6) location.href = 'head-neck.html';
  downAt = null;
});
canvas.addEventListener('pointermove', (e) => {
  if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; rotY += dx * 0.01; vel = dx * 0.0006; }
  else { const r = canvas.getBoundingClientRect(); tiltT = ((e.clientY - r.top) / r.height - 0.5) * 0.25; }
});
addEventListener('pointerup', () => { dragging = false; });

const v = new THREE.Vector3(), pivot = new THREE.Vector3(), camDir = new THREE.Vector3();
let visible = true;
new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(wrap);
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!visible) return;
  if (!dragging) { vel += (0.0028 - vel) * 0.02; if (!reduced) rotY += vel * dt * 60; }
  tilt += (tiltT - tilt) * 0.05;
  turntable.rotation.set(tilt, rotY, 0);
  const t = clock.elapsedTime;
  ring.material.opacity = 0.35 + 0.2 * Math.sin(t * 2);
  ring2.scale.setScalar(1.2 + 0.08 * Math.sin(t * 1.3));

  if (rig) {
    // Only touch the ~1,200 parts while a layer is fading.
    let fading = false;
    for (const id of ALL) {
      const d = target[id] - layers[id].op;
      if (Math.abs(d) < 0.002) { layers[id].op = target[id]; continue; }
      layers[id].op += d * Math.min(1, dt * 4);
      fading = true;
    }
    if (fading || firstFrame) {
      for (const id of ALL) layers[id].on = layers[id].op > 0.02;
      applyVisibility(rig, layers, null);
      applyOpacity(rig, layers);
      firstFrame = false;
    }
    cap?.update(reduced ? 0 : t);
  }
  renderer.render(scene, camera);
  if (!rig) return;

  // Project labels; fade them when their structure turns away.
  turntable.updateMatrixWorld(true);
  pivot.set(0, 1.9, -0.1); rig.root.localToWorld(pivot);
  camDir.copy(camera.position).sub(pivot).normalize();
  const w = wrap.clientWidth, h = wrap.clientHeight;
  const midX = pivot.clone().project(camera).x;
  for (const a of anchorDefs) {
    v.copy(a.local); rig.root.localToWorld(v);
    const facing = v.clone().sub(pivot).normalize().dot(camDir);
    const s = v.project(camera);
    const x = (s.x * 0.5 + 0.5) * w, y = (-s.y * 0.5 + 0.5) * h;
    a.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    a.el.style.opacity = Math.max(0, Math.min(1, (facing + 0.1) / 0.35)).toFixed(2);
    const right = s.x >= midX;
    a.el.classList.toggle('right', right);
    a.el.classList.toggle('left', !right);
  }
});
