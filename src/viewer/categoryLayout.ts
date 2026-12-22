/**
 * Exploded view "by category": every layer (skin, muscles, vessels…) stays in one piece and
 * moves to its own place in a grid, instead of all parts scattering outward.
 * Switched on per model with `explodeBy: 'category'` in models.ts.
 */
import * as THREE from 'three';
import { LAYERS, type LayerId } from '../anatomy/data';
import type { AnatomyRig } from '../anatomy/rig';
import { MODEL } from '../models';

export interface CategoryGroup {
  id: LayerId;
  group: THREE.Group;
  /** Centre and size of the assembled layer, in the root's own coordinates. */
  centre: THREE.Vector3;
  size: THREE.Vector3;
  /** Current place in the grid (eased towards its target), relative to the grid's centre. */
  cell: THREE.Vector2;
}

export interface CategoryLayout {
  groups: CategoryGroup[];
  /** One grid cell: room for the largest layer from any side, plus space for a label. */
  cellW: number;
  cellH: number;
  depth: number;
  /** 0 = assembled, 1 = fully separated. */
  spread: number;
  /** Camera distance that fits the current grid. */
  fit: number;
}

/** A whole body is seen from further away, so its labels need more room (they keep their size on screen). */
export const LABEL_SPACE = MODEL.wholeBody ? 1.1 : 0.55;

const cache = new WeakMap<AnatomyRig, CategoryLayout>();

/** Puts the meshes of each layer into one group, so a layer moves as a whole. Runs once per model. */
export function categoryLayoutOf(rig: AnatomyRig): CategoryLayout {
  const hit = cache.get(rig);
  if (hit) return hit;
  rig.root.updateWorldMatrix(true, true);
  const toRoot = rig.root.matrixWorld.clone().invert();
  const groups: CategoryGroup[] = [];
  for (const { id } of LAYERS) {
    const meshes = rig.meshes.filter((m) => m.userData.layer === id);
    if (!meshes.length) continue;
    const box = new THREE.Box3();
    for (const m of meshes) box.expandByObject(m);
    box.applyMatrix4(toRoot);
    const group = new THREE.Group();
    group.name = `category-${id}`;
    rig.root.add(group);
    for (const m of meshes) group.attach(m);
    groups.push({
      id, group, cell: new THREE.Vector2(),
      centre: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()),
    });
  }
  const depth = Math.max(...groups.map((g) => g.size.z));
  const layout: CategoryLayout = {
    groups,
    cellW: Math.max(...groups.map((g) => Math.max(g.size.x, g.size.z))) * (MODEL.wholeBody ? 1.6 : 1.06),
    cellH: Math.max(...groups.map((g) => g.size.y)) + LABEL_SPACE,
    depth, spread: 0, fit: 0,
  };
  cache.set(rig, layout);
  return layout;
}

/** Camera distance that fits cols × rows cells into the free part of the screen (between the side panels). */
function distFor(l: CategoryLayout, cols: number, rows: number, w: number, h: number, fov: number) {
  const freeW = w > 960 ? w - 2 * 324 : w - 24;
  const freeH = h - 84 - 44;
  const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const byH = (rows * l.cellH) / (2 * tan * (Math.max(freeH, 120) / h));
  const byW = (cols * l.cellW) / (2 * tan * (Math.max(freeW, 120) / h));
  return Math.max(byH, byW) + l.depth * 0.3;
}

/** The number of columns that shows `n` groups largest on this screen. */
export function bestGrid(l: CategoryLayout, n: number, w: number, h: number, fov: number) {
  let best = { cols: 1, dist: Infinity };
  for (let cols = 1; cols <= n; cols++) {
    const dist = distFor(l, cols, Math.ceil(n / cols), w, h, fov);
    if (dist < best.dist - 1e-6) best = { cols, dist };
  }
  return best;
}

/** Centre of cell i when n groups are laid out in rows, top left first; a short last row is centred. */
export function cellAt(l: CategoryLayout, i: number, n: number, cols: number, target: THREE.Vector2) {
  const rows = Math.ceil(n / cols);
  const row = Math.floor(i / cols);
  const inRow = row === rows - 1 ? n - row * cols : cols;
  return target.set(((i % cols) - (inRow - 1) / 2) * l.cellW, ((rows - 1) / 2 - row) * l.cellH);
}
