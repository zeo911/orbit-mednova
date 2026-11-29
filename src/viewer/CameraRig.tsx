import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { useStore, type ViewName } from '../store';
import { centerOf } from '../anatomy/rig';

const VIEWS: Record<ViewName, [number, number, number]> = {
  front: [0, 0.3, 1], side: [1, 0.25, 0], back: [0, 0.3, -1], top: [0, 1, 0.15], home: [0.45, 0.22, 1],
};
const viewDist = () => (window.innerWidth < 700 ? 12.5 : 9.6);
export const viewPos = (v: ViewName) => new THREE.Vector3(...VIEWS[v]).normalize().multiplyScalar(viewDist());

interface Tween { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number }

/** Flies the camera to preset views or to a selected structure. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const request = useStore((s) => s.cameraRequest);
  const tween = useRef<Tween | null>(null);

  useEffect(() => {
    // In motion-sensor camera mode the phone steers the view; preset views don't apply.
    if (!request || !controls || useStore.getState().gyro) return;
    let pos: THREE.Vector3, target: THREE.Vector3;
    if (request.kind === 'view') {
      pos = viewPos(request.view);
      target = new THREE.Vector3();
    } else {
      const rig = useStore.getState().rig;
      if (!rig) return;
      target = centerOf(rig, request.key);
      const dir = request.dir ? new THREE.Vector3(...request.dir).normalize() : camera.position.clone().sub(controls.target).normalize();
      const dist = request.dist ?? 3.4;
      pos = target.clone().addScaledVector(dir, window.innerWidth < 700 ? dist * 1.9 : dist);
    }
    tween.current = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, start: performance.now(), dur: 900 };
  }, [request, controls, camera]);

  useFrame(() => {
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
