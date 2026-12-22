import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { LAYER_BY_ID } from '../anatomy/data';
import type { AnatomyRig } from '../anatomy/rig';
import { useStore } from '../store';
import { bestGrid, categoryLayoutOf, cellAt, LABEL_SPACE } from './categoryLayout';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

/**
 * Moves each category to its place in the grid and labels it.
 * The grid always faces the viewer, so turning the view turns every group on the spot and none hides another.
 * In AR and motion-sensor mode the viewer walks or looks around, so the groups stand in one fixed row instead.
 */
export function CategoryExplode({ rig, centreY }: { rig: AnatomyRig; centreY: number }) {
  const layout = useMemo(() => categoryLayoutOf(rig), [rig]);
  const labels = useRef<(THREE.Group | null)[]>([]);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const tmp = useMemo(() => ({ right: new THREE.Vector3(), up: new THREE.Vector3(), cell: new THREE.Vector2() }), []);

  useFrame((_, dt) => {
    const { explode, layers, isolated, arMode, gyro } = useStore.getState();
    const ease = Math.min(1, dt * 8);
    const wasTogether = layout.spread < 0.001;
    layout.spread += (explode - layout.spread) * ease;
    if (Math.abs(explode - layout.spread) < 0.0005) layout.spread = explode;
    const v = layout.spread;

    // Only the categories on screen get a place, so hiding one closes the gap.
    const only = isolated ? rig.layerOf(isolated) : null;
    const shown = layout.groups.filter((g) => (only ? g.id === only : layers[g.id].on));
    const fixed = arMode || gyro;
    const n = Math.max(shown.length, 1);
    const grid = bestGrid(layout, n, size.width, size.height, camera.fov);
    const cols = fixed ? n : grid.cols;
    layout.fit += (grid.dist - layout.fit) * (wasTogether || !layout.fit ? 1 : ease);

    if (fixed) { tmp.right.copy(X); tmp.up.copy(Y); } else {
      tmp.right.copy(X).applyQuaternion(camera.quaternion);
      tmp.up.copy(Y).applyQuaternion(camera.quaternion);
    }

    layout.groups.forEach((g, i) => {
      const at = shown.indexOf(g);
      if (at >= 0) g.cell.lerp(cellAt(layout, at, n, cols, tmp.cell), wasTogether ? 1 : ease);
      const p = g.group.position;
      if (v === 0) p.set(0, 0, 0);
      else {
        // In a fixed row the groups keep standing at their own height.
        p.set(-g.centre.x, fixed ? 0 : centreY - g.centre.y, -g.centre.z)
          .addScaledVector(tmp.right, g.cell.x)
          .addScaledVector(tmp.up, fixed ? 0 : g.cell.y - LABEL_SPACE / 2)
          .multiplyScalar(v);
      }
      const label = labels.current[i];
      const tag = tags.current[i];
      if (!label || !tag) return;
      label.position.copy(g.centre).add(p)
        .addScaledVector(tmp.up, g.size.y / 2 + LABEL_SPACE * 0.45);
      tag.style.opacity = at < 0 || arMode ? '0' : String(THREE.MathUtils.clamp((v - 0.35) / 0.3, 0, 1));
    });
  });

  return (
    <>
      {layout.groups.map((g, i) => (
        <group key={g.id} ref={(o) => { labels.current[i] = o; }}>
          <Html center zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
            <div className="cat-label" ref={(o) => { tags.current[i] = o; }} style={{ opacity: 0 }}>
              <span style={{ background: LAYER_BY_ID[g.id].color }} />{LAYER_BY_ID[g.id].label}
            </div>
          </Html>
        </group>
      ))}
    </>
  );
}
