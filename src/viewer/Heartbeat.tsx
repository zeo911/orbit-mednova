/**
 * The beating heart: the chambers squeeze in time with the cardiac cycle and the conduction
 * system lights up as the impulse passes through it. Only the heart model uses this.
 *
 * The movement is schematic — a smooth squeeze of each group of parts about its own centre, not a
 * simulation of how the wall really thickens and twists.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../store';
import { applyExplode, matsOf, type AnatomyRig } from '../anatomy/rig';
import { CONDUCTION, scaleT } from '../anatomy/heartPhys';
import { cycleMs, tick } from '../heartClock';

/** Parts that move with the atria, and parts that move with the ventricles. */
const ATRIAL = new Set(['h-la', 'h-ra', 'h-sanode', 'h-internodal', 'h-avnode']);
const VENTRICULAR = new Set(['h-lv', 'h-rv', 'h-papillary', 'h-tricuspid', 'h-mitral', 'h-lad', 'h-cx', 'h-rca', 'h-cardiacveins', 'h-coronarysinus', 'h-his', 'h-rbb', 'h-lbb', 'h-purkinje']);
/** How far each group shrinks when fully contracted. */
const SQUEEZE = { atria: 0.085, ventricles: 0.07 };

interface Moving { mesh: THREE.Mesh; base: THREE.Vector3; toCentre: THREE.Vector3; amount: number; group: 'atria' | 'ventricles' }

export function Heartbeat({ rig }: { rig: AnatomyRig }) {
  const beating = useStore((s) => s.beating);
  const ex = useRef(0);

  const { moving, lit } = useMemo(() => {
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const centre: Record<'atria' | 'ventricles', THREE.Vector3> = { atria: new THREE.Vector3(), ventricles: new THREE.Vector3() };
    for (const g of ['atria', 'ventricles'] as const) {
      const keys = g === 'atria' ? ATRIAL : VENTRICULAR;
      box.makeEmpty();
      for (const m of rig.meshes) if (keys.has(m.userData.key as string)) box.expandByObject(m);
      if (!box.isEmpty()) box.getCenter(centre[g]);
    }
    const moving: Moving[] = [];
    for (const mesh of rig.meshes) {
      const key = mesh.userData.key as string;
      const group = ATRIAL.has(key) ? 'atria' : VENTRICULAR.has(key) ? 'ventricles' : null;
      if (!group) continue;
      const base = (mesh.userData.base as THREE.Vector3).clone();
      // Scaling a mesh works about its own origin, so move it as well to keep the group's centre still.
      const toCentre = mesh.parent!.worldToLocal(centre[group].clone()).sub(base);
      moving.push({ mesh, base, toCentre, amount: SQUEEZE[group], group });
    }
    const lit = CONDUCTION.map((c) => ({ ...c, meshes: rig.byKey.get(c.key) ?? [] })).filter((c) => c.meshes.length);
    return { moving, lit };
  }, [rig]);

  // Put everything back where it belongs when the beat is switched off.
  useEffect(() => {
    if (beating) return;
    for (const m of moving) {
      m.mesh.scale.setScalar(1);
      m.mesh.position.copy(m.base).addScaledVector(m.mesh.userData.dir as THREE.Vector3, ex.current);
    }
    for (const c of lit) {
      for (const mesh of c.meshes) {
        matsOf(mesh).forEach((mt, i) => {
          if (!mt.emissive) return;
          const o0 = mesh.userData.mats0[i];
          mt.emissive.setHex(o0.emissive);
          mt.emissiveIntensity = o0.emissiveIntensity;
        });
      }
    }
  }, [beating, moving, lit]);

  useFrame((_, dt) => {
    const beat = tick(performance.now());
    // The exploded view is applied here too, so the two don't fight over each mesh's position.
    const target = useStore.getState().explode * 1.6;
    ex.current += (target - ex.current) * Math.min(1, dt * 8);
    if (!beating) {
      if (Math.abs(target - ex.current) > 0.0005) applyExplode(rig, ex.current);
      return;
    }
    for (const m of moving) {
      const s = 1 - m.amount * (m.group === 'atria' ? beat.atria : beat.ventricles);
      m.mesh.scale.setScalar(s);
      m.mesh.position.copy(m.base)
        .addScaledVector(m.mesh.userData.dir as THREE.Vector3, ex.current)
        .addScaledVector(m.toCentre, 1 - s);
    }

    const { selected, hovered } = useStore.getState();
    const cycle = cycleMs();
    for (const c of lit) {
      const from = scaleT(c.from, cycle);
      const to = scaleT(c.to, cycle);
      const inside = beat.t >= from && beat.t <= to;
      const glow = inside ? Math.sin(((beat.t - from) / (to - from)) * Math.PI) : 0;
      for (const mesh of c.meshes) {
        if (mesh.userData.key === selected || mesh.userData.key === hovered) continue;
        matsOf(mesh).forEach((mt, i) => {
          if (!mt.emissive) return;
          const o0 = mesh.userData.mats0[i];
          if (glow > 0.01) { mt.emissive.setHex(0xffe08a); mt.emissiveIntensity = 1.6 * glow; }
          else { mt.emissive.setHex(o0.emissive); mt.emissiveIntensity = o0.emissiveIntensity; }
        });
      }
    }
  });

  return null;
}
