import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { useStore, type ViewName } from '../store';
import { boxOf, centerOf } from '../anatomy/rig';
import { MODEL } from '../models';
import { bestGrid, categoryLayoutOf } from './categoryLayout';

const VIEWS: Record<ViewName, [number, number, number]> = {
  front: [0, 0.3, 1], side: [1, 0.25, 0], back: [0, 0.3, -1], top: [0, 1, 0.15], home: [0.45, 0.22, 1],
};
const viewDist = () => (window.innerWidth < 700 ? 12.5 : 9.6);
export const viewPos = (v: ViewName) => new THREE.Vector3(...VIEWS[v]).normalize().multiplyScalar(viewDist());

/** Distance that shows a structure of this size with some of its surroundings. */
const fitDist = (size: THREE.Vector3) => THREE.MathUtils.clamp(size.length() * 3.2, 1.1, 9.6);

interface Tween { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number }

/** Flies the camera to preset views or to a selected structure. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const request = useStore((s) => s.cameraRequest);
  const tween = useRef<Tween | null>(null);
  /** Category view: the group the camera is looking at, and where that group was last frame. */
  const anchor = useRef<{ group: THREE.Group; last: THREE.Vector3 } | null>(null);
  const lastDist = useRef(0);

  /** Distance that shows the whole model: further away the more the categories are separated. */
  const overviewDist = (settled: boolean) => {
    const { rig, explode, layers, isolated } = useStore.getState();
    if (!rig || MODEL.explodeBy !== 'category') return viewDist();
    const l = categoryLayoutOf(rig);
    if (!settled) return THREE.MathUtils.lerp(viewDist(), l.fit || viewDist(), l.spread);
    if (!explode) return viewDist();
    const only = isolated ? rig.layerOf(isolated) : null;
    const n = l.groups.filter((g) => (only ? g.id === only : layers[g.id].on)).length || 1;
    const cam = camera as THREE.PerspectiveCamera;
    return THREE.MathUtils.lerp(viewDist(), bestGrid(l, n, window.innerWidth, window.innerHeight, cam.fov).dist, explode);
  };

  useEffect(() => {
    // In motion-sensor camera mode the phone steers the view; preset views don't apply.
    if (!request || !controls || useStore.getState().gyro) return;
    let pos: THREE.Vector3, target: THREE.Vector3;
    if (request.kind === 'view') {
      pos = viewPos(request.view).setLength(overviewDist(true));
      anchor.current = null;
      target = new THREE.Vector3();
    } else {
      const rig = useStore.getState().rig;
      if (!rig) return;
      target = centerOf(rig, request.key);
      const group = MODEL.explodeBy === 'category' && categoryLayoutOf(rig).groups.find((g) => g.id === rig.layerOf(request.key))?.group;
      anchor.current = group ? { group, last: group.position.clone() } : null;
      const dir = request.dir ? new THREE.Vector3(...request.dir).normalize()
        // A whole body has a best side for each structure: the back for triceps, the front for the sternum.
        : MODEL.wholeBody ? new THREE.Vector3(...(MODEL.backView?.includes(request.key) ? VIEWS.back : VIEWS.home)).normalize()
          : camera.position.clone().sub(controls.target).normalize();
      const bySize = MODEL.wholeBody || MODEL.focusBySize;
      const dist = request.dist ?? (bySize ? fitDist(boxOf(rig, request.key).getSize(new THREE.Vector3())) : 3.4);
      pos = target.clone().addScaledVector(dir, window.innerWidth < 700 ? dist * 1.9 : dist);
    }
    tween.current = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, start: performance.now(), dur: 900 };
  }, [request, controls, camera]);

  useFrame(() => {
    const { arMode, gyro } = useStore.getState();
    if (MODEL.explodeBy === 'category' && controls && !arMode && !gyro) {
      const dist = overviewDist(false);
      const a = anchor.current;
      if (a) {
        // Keep the structure in view while its group moves.
        const moved = a.group.position.clone().sub(a.last);
        if (moved.lengthSq() > 1e-12) {
          a.last.copy(a.group.position);
          const t = tween.current;
          for (const p of [camera.position, controls.target, ...(t ? [t.p0, t.p1, t.t0, t.t1] : [])]) p.add(moved);
        }
      } else if (!tween.current && lastDist.current && Math.abs(dist - lastDist.current) > 1e-6) {
        // Step back as the categories separate, keeping the visitor's own zoom.
        camera.position.sub(controls.target).multiplyScalar(dist / lastDist.current).add(controls.target);
      }
      lastDist.current = dist;
    }
    const tw = tween.current;
    if (!tw || !controls) return;
    let t = Math.min(1, (performance.now() - tw.start) / tw.dur);
    t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in-out
    camera.position.lerpVectors(tw.p0, tw.p1, t);
    controls.target.lerpVectors(tw.t0, tw.t1, t);
    controls.update();
    if (t >= 1) tween.current = null;
  });

  return null;
}
