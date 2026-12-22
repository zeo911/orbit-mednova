import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { PLANES, PLANE_IDS, type PlaneId } from '../anatomy/foundationGuide';
import { useStore } from '../store';

/** The model is 4.34 units tall and stands at y = -0.45 (see loadRig.ts). */
const MID = 1.72;
const H = 4.8;
const W = 2.3;
const D = 1.3;

/** Size, place and turn of each plane, and where its label sits. */
const SHAPES: Record<PlaneId, { size: [number, number]; pos: [number, number, number]; rot: [number, number, number]; tag: [number, number, number] }> = {
  median: { size: [D, H], pos: [0, MID, 0], rot: [0, Math.PI / 2, 0], tag: [0, H / 2 - 0.3, D / 2] },
  paramedian: { size: [D, H], pos: [-0.32, MID, 0], rot: [0, Math.PI / 2, 0], tag: [0, 0.95 - H / 2, D / 2] },
  coronal: { size: [W, H], pos: [0, MID, 0], rot: [0, 0, 0], tag: [W / 2, H / 2 - 0.7, 0] },
  transverse: { size: [W, D], pos: [0, MID, 0], rot: [-Math.PI / 2, 0, 0], tag: [W / 2, 0, 0] },
};

const ignore = () => null; // clicks pass through to the model

/** See-through anatomical planes, switched on in the Layers or Topics tab. */
export function BodyPlanes() {
  const on = useStore((s) => s.planes);
  return (
    <>
      {PLANE_IDS.filter((id) => on.includes(id)).map((id) => {
        const { size, pos, rot, tag } = SHAPES[id];
        return (
          <group key={id} position={pos}>
            <mesh rotation={rot} renderOrder={5} raycast={ignore}>
              <planeGeometry args={size} />
              <meshBasicMaterial color={PLANES[id].color} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <Html center position={tag} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <div className="cat-label"><span style={{ background: PLANES[id].color }} />{PLANES[id].label}</div>
            </Html>
          </group>
        );
      })}
    </>
  );
}
