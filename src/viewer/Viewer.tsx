import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useStore } from '../store';
import { MODEL } from '../models';
import { centerOf } from '../anatomy/rig';
import { infoOf } from '../anatomy/data';
import { AnatomyModel } from './AnatomyModel';
import { BodyPlanes } from './BodyPlanes';
import { CaseScenes } from '../clinic/CaseSceneRunner';
import { CameraRig, viewPos } from './CameraRig';
import { ArController } from '../ar/ArController';
import { CamController } from '../camera/CamController';

const DESK_Y = -1.75;

/** Soft studio reflections, generated locally (no HDR download needed). */
function RoomEnv() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

function BaseRings() {
  return (
    <group position={[0, DESK_Y - 0.5, 0]}>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.15, 1.2, 96]} />
        <meshBasicMaterial color="#4f97ee" transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.42, 1.44, 96]} />
        <meshBasicMaterial color="#4f97ee" transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A label pinned in 3D to the selected structure; it follows the structure when exploded. */
function SelectedLabel() {
  const rig = useStore((s) => s.rig);
  const selected = useStore((s) => s.selected);
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (rig && selected && ref.current) centerOf(rig, selected, ref.current.position);
  });
  if (!rig || !selected) return null;
  return (
    <group ref={ref}>
      <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="pin-label"><span />{infoOf(selected).name}</div>
      </Html>
    </group>
  );
}

/** Hands the renderer and model holder to code outside the React tree (AR launcher, gestures). */
function Register({ holder }: { holder: RefObject<THREE.Group | null> }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => { if (holder.current) useStore.getState().setGl(gl, holder.current); }, [gl, holder]);
  return null;
}

export function Viewer() {
  const autoRotate = useStore((s) => s.autoRotate);
  const arMode = useStore((s) => s.arMode);
  const gyro = useStore((s) => s.gyro);
  const select = useStore((s) => s.select);
  const apart = useStore((s) => MODEL.explodeBy === 'category' && s.explode > 0);
  const holder = useRef<THREE.Group>(null);
  const model = useRef<THREE.Group>(null);
  const decor = useRef<THREE.Group>(null);

  return (
    <Canvas
      className="stage"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 35, near: 0.01, far: 100, position: viewPos('home').toArray() }}
      onPointerMissed={(e) => { if (e.type === 'click') select(null); }}
    >
      <RoomEnv />
      <hemisphereLight args={[0xfff4e2, 0x8a7a66, 0.55]} />
      <directionalLight position={[3, 5, 4]} intensity={1.5} />
      <directionalLight position={[-4, 2, -3]} intensity={1.2} color={0x7fb8ff} />

      <group ref={holder}>
        <group ref={model} position-y={DESK_Y}>
          {/* centreY: the camera's target, in the model's own coordinates */}
          <AnatomyModel centreY={-DESK_Y} />
          {MODEL.planes && !apart && !arMode && <BodyPlanes />}
        </group>
        <group ref={decor}>
          {/* The desk belongs to the assembled model; separated categories float in a grid. */}
          {!apart && <BaseRings />}
          {!apart && <ContactShadows position={[0, DESK_Y - 0.49, 0]} opacity={0.35} scale={6} blur={2.6} far={4.5} />}
        </group>
      </group>
      {!arMode && <SelectedLabel />}

      <OrbitControls makeDefault enabled={!arMode && !gyro} enableDamping dampingFactor={0.08} minDistance={MODEL.wholeBody || MODEL.focusBySize ? 0.5 : 1.6} maxDistance={MODEL.explodeBy === 'category' ? 60 : 16} autoRotate={autoRotate && !arMode && !gyro} autoRotateSpeed={1.2} />
      <CameraRig />
      <CaseScenes />
      <ArController holder={holder} model={model} decor={decor} deskY={DESK_Y} />
      <CamController holder={holder} decor={decor} />
      <Register holder={holder} />
    </Canvas>
  );
}
