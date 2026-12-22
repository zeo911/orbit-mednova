/**
 * A "rig" wraps any head & neck model — the built-in procedural one or a real GLB —
 * behind one interface, so the viewer and UI don't care where the meshes came from.
 *
 * Every pickable mesh must carry `userData.key` (structure id, e.g. "mandible")
 * and `userData.layer` (one of LAYERS). makeRig() fills in the rest.
 */
import * as THREE from 'three';
import { EXPLODE_FACTOR, type LayerId } from './data';
import { MODEL } from '../models';

export type LayerState = Record<LayerId, { on: boolean; op: number }>;

export interface AnatomyRig {
  source: 'procedural' | 'glb';
  root: THREE.Group;
  /** Explode centre, in the root's own coordinates (also where the cut-away plane passes). */
  pivot: THREE.Vector3;
  meshes: THREE.Mesh[];
  byKey: Map<string, THREE.Mesh[]>;
  keys: string[];
  layerOf: (key: string) => LayerId | null;
}

type AnyMat = THREE.Material & {
  emissive?: THREE.Color;
  emissiveIntensity?: number;
  uniforms?: Record<string, { value: unknown }>;
};

export const matsOf = (m: THREE.Mesh): AnyMat[] => (Array.isArray(m.material) ? m.material : [m.material]) as AnyMat[];

/**
 * @param pivot  parts explode outward from here (default: centre of the model)
 * @param axis   structures that explode front-to-back instead, by this amount (+ = forward), e.g. the layers of the eyeball
 */
export function makeRig(root: THREE.Group, source: AnatomyRig['source'], pivot?: THREE.Vector3, axis: Record<string, number> = {}): AnatomyRig {
  root.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.userData.key && m.userData.layer) meshes.push(m);
  });

  const piv = pivot ?? new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
  const box = new THREE.Box3();

  for (const m of meshes) {
    // Each mesh gets its own material copies so highlighting one doesn't light up its neighbours.
    m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();

    box.setFromObject(m);
    const c = box.getCenter(new THREE.Vector3());
    const d = c.clone().sub(piv);
    const ax = axis[m.userData.key as string];
    if (ax !== undefined) {
      d.set(0, 0, ax);
    } else {
      d.y *= 0.55;
      if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize().multiplyScalar(EXPLODE_FACTOR[m.userData.layer as LayerId] ?? 0.5);
    }

    // The explode direction is in world space; convert it into the mesh parent's local space.
    const parent = m.parent!;
    const a = parent.worldToLocal(c.clone());
    const b = parent.worldToLocal(c.clone().add(d));

    m.userData.base = m.position.clone();
    m.userData.dir = b.sub(a);
    m.userData.mats0 = matsOf(m).map((mt) => ({
      emissive: mt.emissive ? mt.emissive.getHex() : 0,
      emissiveIntensity: mt.emissiveIntensity ?? 1,
      opacity: mt.opacity,
      transparent: mt.transparent,
    }));
  }

  const byKey = new Map<string, THREE.Mesh[]>();
  for (const m of meshes) {
    const k = m.userData.key as string;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k)!.push(m);
  }

  return {
    source,
    root,
    pivot: root.worldToLocal(piv.clone()),
    meshes,
    byKey,
    keys: [...byKey.keys()],
    layerOf: (k) => (byKey.get(k)?.[0].userData.layer as LayerId) ?? null,
  };
}

export function applyVisibility(rig: AnatomyRig, layers: LayerState, isolated: string | null) {
  for (const m of rig.meshes) {
    const layer = m.userData.layer as LayerId;
    m.visible = layers[layer].on && (!isolated || m.userData.key === isolated);
  }
}

export function applyOpacity(rig: AnatomyRig, layers: LayerState) {
  for (const m of rig.meshes) {
    const op = layers[m.userData.layer as LayerId].op;
    matsOf(m).forEach((mt, i) => {
      if (mt.uniforms?.uOpacity) { mt.uniforms.uOpacity.value = op; return; }
      const o0 = m.userData.mats0[i];
      mt.opacity = o0.opacity * op;
      mt.depthWrite = mt.opacity > 0.6;
      // Only a change of `transparent` needs the shader re-checked; flagging needsUpdate every
      // call made the GPU driver re-validate ~1,000 materials each frame.
      const transparent = o0.transparent || mt.opacity < 0.999;
      if (mt.transparent !== transparent) { mt.transparent = transparent; mt.needsUpdate = true; }
    });
  }
}

export function applyExplode(rig: AnatomyRig, v: number) {
  for (const m of rig.meshes) m.position.copy(m.userData.base).addScaledVector(m.userData.dir, v);
}

export function applyHighlight(rig: AnatomyRig, selected: string | null, hovered: string | null) {
  for (const m of rig.meshes) {
    const k = m.userData.key;
    matsOf(m).forEach((mt, i) => {
      if (mt.uniforms?.uHi) { mt.uniforms.uHi.value = k === selected || k === hovered ? 1 : 0; return; }
      if (!mt.emissive) return;
      const o0 = m.userData.mats0[i];
      if (k === selected) { mt.emissive.setHex(0x2c6be0); mt.emissiveIntensity = 0.55; }
      else if (k === hovered) { mt.emissive.setHex(0xee7418); mt.emissiveIntensity = 0.35; }
      else { mt.emissive.setHex(o0.emissive); mt.emissiveIntensity = o0.emissiveIntensity; }
    });
  }
}

/**
 * World-space box around a structure (all its meshes). In a whole-body model a paired structure
 * is represented by its right side: the middle of both would be empty space.
 */
export function boxOf(rig: AnatomyRig, key: string) {
  const box = new THREE.Box3();
  rig.root.updateMatrixWorld(true);
  const all = rig.byKey.get(key) ?? [];
  const side = (m: THREE.Mesh) => /\.([lr])$/.exec((m.userData.sourceName as string | undefined) ?? '')?.[1];
  const right = MODEL.wholeBody && all.every(side) ? all.filter((m) => side(m) === 'r') : [];
  for (const m of right.length ? right : all) box.expandByObject(m);
  return box;
}

/** World-space centre of a structure. */
export function centerOf(rig: AnatomyRig, key: string, target = new THREE.Vector3()) {
  const box = boxOf(rig, key);
  return box.isEmpty() ? target.set(0, 0, 0) : box.getCenter(target);
}

/** Can the user click this mesh? Skin is a see-through shell, so clicks pass through it. */
export function isPickable(m: THREE.Object3D, layers: LayerState) {
  const layer = m.userData.layer as LayerId | undefined;
  if (!layer || layer === 'skin' || !m.visible) return false;
  return layers[layer].on && layers[layer].op > 0.15;
}
