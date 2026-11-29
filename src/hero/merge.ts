/**
 * For the landing-page hero only: merges the model's ~1,200 parts into a few batches
 * (one per layer + colour), with lighter materials. The hero never picks single parts,
 * so this keeps the look while cutting the draw calls ~10×, which matters on laptops and phones.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRig, matsOf, type AnatomyRig } from '../anatomy/rig';

function cheaper(mat: THREE.Material): THREE.Material {
  const p = mat as THREE.MeshPhysicalMaterial;
  if (!p.isMeshPhysicalMaterial) return mat; // e.g. the hologram skin shader
  const s = new THREE.MeshStandardMaterial({
    color: p.color, map: p.map, roughness: p.roughness, metalness: p.metalness,
    side: p.side, transparent: p.transparent, opacity: p.opacity,
  });
  s.name = p.name;
  return s;
}

function matKey(mat: THREE.Material): string {
  const m = mat as THREE.MeshStandardMaterial;
  return [m.type, m.name, m.color?.getHexString() ?? '', m.map?.uuid ?? '', m.side, m.transparent, m.opacity.toFixed(2)].join('|');
}

function attrSignature(g: THREE.BufferGeometry) {
  return Object.keys(g.attributes).sort().join(',') + (g.index ? '|i' : '|n');
}

export function mergeForHero(rig: AnatomyRig): AnatomyRig {
  rig.root.updateMatrixWorld(true);
  const toRoot = rig.root.matrixWorld.clone().invert();
  const buckets = new Map<string, { mat: THREE.Material; layer: string; order: number; geos: THREE.BufferGeometry[] }>();

  for (const m of rig.meshes) {
    const mats = matsOf(m);
    // Multi-material meshes are rare here; batch them by their first material.
    const mat = mats[0];
    const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, m.matrixWorld));
    if (Array.isArray(m.material)) g.clearGroups();
    // Keep only what the materials need, so geometries can merge.
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!(mat as THREE.MeshStandardMaterial).map && g.getAttribute('uv')) g.deleteAttribute('uv');
    const key = `${m.userData.layer}|${matKey(mat)}|${attrSignature(g)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { mat, layer: m.userData.layer, order: m.renderOrder, geos: [] }));
    b.geos.push(g);
  }

  const root = new THREE.Group();
  root.name = rig.root.name + '-merged';
  let i = 0;
  for (const b of buckets.values()) {
    const merged = b.geos.length > 1 ? mergeGeometries(b.geos, false) : b.geos[0];
    const parts = merged ? [merged] : b.geos; // if a set can't merge, keep its parts
    for (const g of parts) {
      const mesh = new THREE.Mesh(g, cheaper(b.mat));
      mesh.userData.layer = b.layer;
      mesh.userData.key = `${b.layer}-${i++}`;
      mesh.renderOrder = b.order;
      root.add(mesh);
    }
  }
  for (const m of rig.meshes) m.geometry.dispose();
  return makeRig(root, rig.source);
}
