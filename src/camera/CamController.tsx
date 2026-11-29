/**
 * Lives inside the <Canvas>. In camera mode it:
 *  - hides the desk rings / shadow (the room is the backdrop) and widens the field of view,
 *  - with motion sensors: points the 3D camera the way the phone points, and puts the model in front of you,
 *  - one finger turns the model, two fingers resize it.
 */
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { useStore } from '../store';
import { viewPos } from '../viewer/CameraRig';
import { gyroQ } from './camera';

interface Props {
  holder: RefObject<THREE.Group | null>;
  decor: RefObject<THREE.Group | null>;
}

export function CamController({ holder, decor }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null;
  const gl = useThree((s) => s.gl);
  const camOn = useStore((s) => s.camOn);
  const gyro = useStore((s) => s.gyro);
  const recenterN = useStore((s) => s.recenterN);
  const wasOn = useRef(false);

  const placeInFront = () => {
    const h = holder.current;
    if (!h) return;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(gyroQ);
    dir.y = THREE.MathUtils.clamp(dir.y, -0.45, 0.45);
    dir.normalize();
    // Portrait phones see a narrow slice sideways, so stand the model further off there.
    h.position.copy(dir).multiplyScalar(innerWidth < innerHeight ? 11.5 : 8);
    h.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0); // face toward you
    h.scale.setScalar(1);
  };

  // Enter / leave camera mode.
  useEffect(() => {
    if (decor.current) decor.current.visible = !camOn;
    camera.fov = camOn ? 55 : 35;
    camera.updateProjectionMatrix();
    if (!camOn && wasOn.current) {
      holder.current?.position.set(0, 0, 0);
      holder.current?.rotation.set(0, 0, 0);
      holder.current?.scale.setScalar(1);
      camera.position.copy(viewPos('home'));
      camera.quaternion.identity();
      if (controls) { controls.target.set(0, 0, 0); controls.update(); }
    }
    wasOn.current = camOn;
  }, [camOn, camera, controls, holder, decor]);

  // Motion sensors took over: stand at the centre of the room, model in front of you.
  useEffect(() => {
    if (!gyro) return;
    camera.position.set(0, 0, 0);
    camera.quaternion.copy(gyroQ);
    placeInFront();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gyro]);

  // "Bring it in front of me"
  useEffect(() => {
    if (recenterN && useStore.getState().gyro) placeInFront();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterN]);

  // Gestures in motion-sensor mode: drag turns the model, pinch resizes it.
  useEffect(() => {
    const el = gl.domElement;
    let drag: { x: number; r: number } | null = null;
    let pinch: { d: number; s: number } | null = null;
    const on = () => useStore.getState().gyro && holder.current;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const down = (e: PointerEvent) => { const h = on(); if (h && e.isPrimary) drag = { x: e.clientX, r: h.rotation.y }; };
    const move = (e: PointerEvent) => { const h = on(); if (h && drag && !pinch && e.isPrimary) h.rotation.y = drag.r + (e.clientX - drag.x) * 0.012; };
    const up = () => { drag = null; };
    const tStart = (e: TouchEvent) => { const h = on(); if (h && e.touches.length >= 2) pinch = { d: dist(e.touches), s: h.scale.x }; };
    const tMove = (e: TouchEvent) => {
      const h = on();
      if (h && pinch && e.touches.length >= 2) h.scale.setScalar(THREE.MathUtils.clamp(pinch.s * dist(e.touches) / pinch.d, 0.3, 3));
    };
    const tEnd = (e: TouchEvent) => { if (e.touches.length < 2) pinch = null; };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    el.addEventListener('touchstart', tStart, { passive: true });
    el.addEventListener('touchmove', tMove, { passive: true });
    el.addEventListener('touchend', tEnd, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      el.removeEventListener('touchstart', tStart);
      el.removeEventListener('touchmove', tMove);
      el.removeEventListener('touchend', tEnd);
    };
  }, [gl, holder]);

  // The phone steers the camera.
  useFrame(() => {
    if (!useStore.getState().gyro) return;
    camera.position.set(0, 0, 0);
    camera.quaternion.copy(gyroQ);
  });

  return null;
}
