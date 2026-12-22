/**
 * Picks the model: a real GLB at MODEL_URL if one is there, otherwise the procedural model.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_URL, DRACO_DECODER_URL } from '../config';
import { buildProceduralModel } from './proceduralModel';
import { mapMeshName } from './nameMap';
import { makeRig, type AnatomyRig } from './rig';
import { makeSkinMaterial } from './skinMaterial';
import { atlasColor } from './palette';
import { LAYERS, type LayerId } from './data';
import { MODEL } from '../models';

/** Head & neck stands with its base here — the same as the procedural model, so camera views and AR scale fit. */
const TARGET_MIN_Y = -0.45;

async function glbExists(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { method: 'HEAD' });
    // Dev servers answer unknown paths with index.html, so check it's not HTML.
    return r.ok && !(r.headers.get('content-type') ?? '').includes('text/html');
  } catch {
    return false;
  }
}

function nameFor(o: THREE.Object3D): string {
  // glTF exporters often name the node, not the mesh ("Mandible" → child "Mandible_1" / "Mesh_0").
  const generic = /^(mesh|object|node|primitive)?[_\s]?\d*$/i;
  let cur: THREE.Object3D | null = o;
  while (cur) {
    if (cur.name && !generic.test(cur.name)) return cur.name;
    cur = cur.parent;
  }
  return o.name;
}

const LAYER_IDS = new Set<LayerId>(LAYERS.map((l) => l.id));

function extrasOf(o: THREE.Object3D): Record<string, unknown> {
  // A node with several materials becomes a Group of meshes; the extras sit on the group.
  let cur: THREE.Object3D | null = o;
  for (let i = 0; cur && i < 3; i++, cur = cur.parent) if (cur.userData?.layer || cur.userData?.zname) return cur.userData;
  return {};
}

/**
 * Atlas colour + physically based look: soft tissue gets a moist clear-coat sheen, bone stays matte.
 * Textured models keep their own colour map.
 */
function toPhysical(mat: THREE.Material, layer: LayerId, partName: string, cache: Map<string, THREE.Material>) {
  const std = mat as THREE.MeshStandardMaterial;
  if (!std.isMeshStandardMaterial) return mat;
  const color = std.map ? std.color.getHex() : atlasColor(std.name, partName, layer);
  const cacheKey = `${std.uuid}|${color}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;
  const wet = layer === 'muscles' || layer === 'vessels' || layer === 'organs' || layer === 'nerves';
  const p = new THREE.MeshPhysicalMaterial({
    color, map: std.map, normalMap: std.normalMap,
    roughness: layer === 'bones' ? 0.6 : 0.45, metalness: 0,
    clearcoat: wet ? 0.5 : 0.05, clearcoatRoughness: 0.35,
    sheen: layer === 'muscles' ? 0.5 : 0, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffb3a8),
    side: std.side, transparent: std.transparent, opacity: std.opacity,
  });
  p.name = std.name;
  cache.set(cacheKey, p);
  return p;
}

async function loadGlb(url: string, onProgress?: (p: number) => void): Promise<AnatomyRig> {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_URL);
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await loader.loadAsync(url, (e) => e.total && onProgress?.(e.loaded / e.total));
  draco.dispose();

  const model = gltf.scene;
  const skinMat = makeSkinMaterial(false);
  const physCache = new Map<string, THREE.Material>();

  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // Our Blender export stores the original name and system layer as glTF "extras" on the node.
    const extras = extrasOf(m);
    const srcName = (extras.zname as string) ?? nameFor(m);
    const srcLayer = LAYER_IDS.has(extras.layer as LayerId) ? (extras.layer as LayerId) : undefined;
    const { key, layer } = mapMeshName(srcName, srcLayer);
    m.userData.key = key;
    m.userData.layer = layer;
    m.userData.sourceName = srcName;

    if (layer === 'skin') {
      m.material = skinMat;
      m.renderOrder = 10;
    } else {
      m.material = Array.isArray(m.material)
        ? m.material.map((x) => toPhysical(x, layer, srcName, physCache))
        : toPhysical(m.material, layer, srcName, physCache);
    }
  });

  // Per-structure looks from models.ts (e.g. a see-through cornea). Every mesh gets its own copy.
  const looks = MODEL.look ?? {};
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const look = looks[m.userData.key as string];
    const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
      if (!look && !MODEL.cutaway) return x;
      const c = x.clone() as THREE.MeshPhysicalMaterial;
      if (look?.color !== undefined && c.color) c.color.setHex(look.color);
      if (look?.opacity !== undefined) { c.opacity = look.opacity; c.transparent = true; c.depthWrite = false; }
      // A sliced-open part must show its inner surface too.
      if (MODEL.cutaway) c.side = THREE.DoubleSide;
      return c;
    });
    m.material = Array.isArray(m.material) ? mats : mats[0];
    if (look?.opacity !== undefined) m.renderOrder = 2;
  });

  // Normalise size and position.
  const root = new THREE.Group();
  root.name = `Orbit-${MODEL.id}`;
  root.add(model);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const { by, size: target, centred, lift = 0 } = MODEL.fit;
  const s = target / ((by === 'height' ? size.y : Math.max(size.x, size.y, size.z)) || 1);
  model.scale.multiplyScalar(s);
  box.setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  // Head & neck stands on the desk; a centred model floats at the camera's target (the model group sits at y = -1.75).
  const minY = centred ? 1.75 + lift - (box.max.y - box.min.y) / 2 : TARGET_MIN_Y;
  model.position.add(new THREE.Vector3(-c.x, minY - box.min.y, -c.z));

  root.updateMatrixWorld(true);
  let pivot: THREE.Vector3 | undefined;
  if (MODEL.pivotKey) {
    const pb = new THREE.Box3();
    model.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.key === MODEL.pivotKey) pb.expandByObject(o); });
    if (!pb.isEmpty()) pivot = pb.getCenter(new THREE.Vector3());
  }
  return makeRig(root, 'glb', pivot, MODEL.explodeAxis);
}

export async function loadRig(onProgress?: (p: number) => void): Promise<AnatomyRig> {
  // Load straight away (no HEAD check first): saves a round trip and lets the page's
  // <link rel="preload"> be reused. A missing file fails to parse and falls through below.
  try {
    return await loadGlb(MODEL_URL, onProgress);
  } catch (e) {
    if (!MODEL.procedural) {
      throw (await glbExists(MODEL_URL)) ? e : new Error(`${MODEL_URL} is missing — see public/models/README.md.`);
    }
    console.warn(`Could not load ${MODEL_URL}; using the built-in model instead.`, e);
  }
  const { root, pivot } = buildProceduralModel();
  return makeRig(root, 'procedural', pivot);
}
