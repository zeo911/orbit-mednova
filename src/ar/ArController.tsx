/**
 * Lives inside the <Canvas>. While a WebXR AR session runs it:
 *  - finds real surfaces (hit-test) and shows a ring where the model would go,
 *  - on a screen tap: identifies the tapped structure, or places/moves the model on the surface.
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../store';
import { isPickable } from '../anatomy/rig';
import { arGesture, AR_SCALE } from './gesture';

interface Props {
  holder: RefObject<THREE.Group | null>; // moved / scaled / turned in AR
  model: RefObject<THREE.Group | null>; // the model's offset inside the holder
  decor: RefObject<THREE.Group | null>; // desk rings & shadows, hidden in AR
  deskY: number;
}

function makeShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.25)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.position.y = 0.005;
  m.renderOrder = -1;
  m.visible = false;
  return m;
}

export function ArController({ holder, model, decor, deskY }: Props) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const reticle = useRef<THREE.Mesh>(null);
  const shadow = useMemo(makeShadow, []);
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.07, 0.09, 40).rotateX(-Math.PI / 2), []);
  const st = useRef({ hitSource: null as XRHitTestSource | null, hitRequested: false, placed: false });

  useEffect(() => {
    gl.xr.enabled = true;
    const h = holder.current;
    h?.add(shadow);

    const onStart = () => {
      const s = st.current;
      s.placed = false; s.hitRequested = false; s.hitSource = null;
      if (h) { h.visible = false; h.scale.setScalar(AR_SCALE); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); }
      if (model.current) model.current.position.y = 0.5;
      if (decor.current) decor.current.visible = false;
      shadow.visible = true;
      document.body.classList.add('in-ar');
      useStore.getState().select(null);
      useStore.setState({ arMode: true, arMsg: 'Move your phone slowly to find a surface…', hovered: null });
    };
    const onEnd = () => {
      const s = st.current;
      s.hitSource?.cancel();
      s.hitSource = null;
      if (reticle.current) reticle.current.visible = false;
      if (h) { h.visible = true; h.scale.setScalar(1); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); }
      if (model.current) model.current.position.y = deskY;
      if (decor.current) decor.current.visible = true;
      shadow.visible = false;
      document.body.classList.remove('in-ar');
      useStore.getState().select(null);
      useStore.setState({ arMode: false, arMsg: '' });
    };
    gl.xr.addEventListener('sessionstart', onStart);
    gl.xr.addEventListener('sessionend', onEnd);

    // Screen taps arrive as "select" events on controller 0.
    const controller = gl.xr.getController(0);
    scene.add(controller);
    const ray = new THREE.Raycaster();
    const rot = new THREE.Matrix4();
    const onSelect = () => {
      if (arGesture.busy()) return; // that was a pinch, not a tap
      const s = st.current;
      const { rig, layers, selected, select } = useStore.getState();
      if (s.placed && h?.visible && rig) {
        rot.identity().extractRotation(controller.matrixWorld);
        ray.ray.origin.setFromMatrixPosition(controller.matrixWorld);
        ray.ray.direction.set(0, 0, -1).applyMatrix4(rot);
        const hit = ray.intersectObjects(rig.meshes.filter((m) => isPickable(m, layers)), false)[0];
        const k = (hit?.object.userData.key as string) ?? null;
        if (k) { select(k === selected ? null : k); return; }
      }
      // Otherwise: place (or move) the model where the ring is, turned to face the viewer.
      const r = reticle.current;
      if (!r?.visible || !h) return;
      h.position.setFromMatrixPosition(r.matrix);
      const cam = gl.xr.getCamera().getWorldPosition(new THREE.Vector3());
      h.rotation.set(0, Math.atan2(cam.x - h.position.x, cam.z - h.position.z), 0);
      h.visible = true;
      if (!s.placed) useStore.setState({ arMsg: 'Placed! Tap a part to learn about it. Tap the floor to move it.' });
      s.placed = true;
    };
    controller.addEventListener('select', onSelect);

    return () => {
      gl.xr.removeEventListener('sessionstart', onStart);
      gl.xr.removeEventListener('sessionend', onEnd);
      controller.removeEventListener('select', onSelect);
      scene.remove(controller);
      h?.remove(shadow);
    };
  }, [gl, scene, holder, model, decor, deskY, shadow]);

  useFrame((_, __, frame?: XRFrame) => {
    if (!frame || !useStore.getState().arMode) return;
    const s = st.current;
    const session = gl.xr.getSession();
    const ref = gl.xr.getReferenceSpace();
    if (!session || !ref) return;
    if (!s.hitRequested) {
      s.hitRequested = true;
      session.requestReferenceSpace('viewer')
        .then((vs) => session.requestHitTestSource?.({ space: vs }))
        .then((src) => { s.hitSource = src ?? null; })
        .catch(() => {});
    }
    const r = reticle.current;
    if (!s.hitSource || !r) return;
    const res = frame.getHitTestResults(s.hitSource);
    const pose = res.length ? res[0].getPose(ref) : undefined;
    if (pose) {
      r.visible = true;
      r.matrix.fromArray(pose.transform.matrix);
      if (!s.placed && useStore.getState().arMsg.startsWith('Move')) useStore.setState({ arMsg: 'Surface found — tap to place the model.' });
    } else r.visible = false;
  });

  return (
    <mesh ref={reticle} geometry={ringGeo} matrixAutoUpdate={false} visible={false}>
      <meshBasicMaterial color="#4f97ee" />
    </mesh>
  );
}
