import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useStore } from '../store';
import { MODEL } from '../models';
import { applyExplode, applyHighlight, applyOpacity, applyVisibility, isPickable, matsOf } from '../anatomy/rig';
import { answerQuiz } from '../quiz';
import { cutPlane, parkCutPlane } from './cutPlane';
import { CategoryExplode } from './CategoryExplode';
import { Heartbeat } from './Heartbeat';

/** The model itself. Clicks and hovers are plain React event props on the 3D object. */
export function AnatomyModel({ centreY }: { centreY: number }) {
  const rig = useStore((s) => s.rig);
  const layers = useStore((s) => s.layers);
  const isolated = useStore((s) => s.isolated);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const flash = useStore((s) => s.flash);
  const quizActive = useStore((s) => s.quiz.active);
  const select = useStore((s) => s.select);
  const hover = useStore((s) => s.hover);
  const canvas = useThree((s) => s.gl.domElement);

  useEffect(() => { if (rig) applyVisibility(rig, layers, isolated); }, [rig, layers, isolated]);
  useEffect(() => { if (rig) applyOpacity(rig, layers); }, [rig, layers]);
  // During the quiz, hovering must not give the answer away.
  useEffect(() => {
    if (rig) applyHighlight(rig, selected ?? flash, quizActive ? null : hovered);
  }, [rig, selected, flash, hovered, quizActive]);

  // Cut-away: a clipping plane through the pivot structure, on the layers the model lists.
  const cutaway = useStore((s) => s.cutaway);
  const gl = useThree((s) => s.gl);
  const plane = cutPlane;
  const keep = useMemo(() => new THREE.Vector3(...(MODEL.cutaway?.keep ?? [0, 0, 1])), []);
  const cutLayers = useMemo(() => new Set(MODEL.cutaway?.layers ?? []), []);
  useEffect(() => {
    if (!rig) return;
    gl.localClippingEnabled = true;
    for (const m of rig.meshes) {
      const on = cutaway && cutLayers.has(m.userData.layer);
      for (const mt of matsOf(m)) {
        if ((mt.clippingPlanes?.length ?? 0) === (on ? 1 : 0)) continue;
        mt.clippingPlanes = on ? [plane] : null;
        mt.needsUpdate = true;
      }
    }
  }, [rig, cutaway, gl, plane, cutLayers]);

  // Smoothly ease towards the exploded-view slider value.
  const cur = useRef(0);
  useFrame((_, dt) => {
    if (!rig) return;
    // The model can move (AR placement), so the plane follows it every frame.
    if (cutaway) plane.setFromNormalAndCoplanarPoint(keep, rig.pivot).applyMatrix4(rig.root.matrixWorld);
    else parkCutPlane();
    if (MODEL.explodeBy === 'category') return; // moved by <CategoryExplode>
    if (MODEL.beat) return; // moved by <Heartbeat>, which also applies the exploded view
    const target = useStore.getState().explode * 1.6;
    if (Math.abs(target - cur.current) < 0.0005) return;
    cur.current += (target - cur.current) * Math.min(1, dt * 8);
    applyExplode(rig, cur.current);
  });

  if (!rig) return null;

  /** Every clickable structure under the pointer, nearest first. */
  const hitsOf = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const { layers: layersNow, cutaway: cut } = useStore.getState();
    return e.intersections.filter((i) => isPickable(i.object, layersNow)
      // Raycasts ignore clipping, so skip hits on the sliced-off half.
      && !(cut && cutLayers.has(i.object.userData.layer) && plane.distanceToPoint(i.point) < 0));
  };
  // Mostly see-through parts (cornea, vitreous…) let clicks through to what's behind them;
  // the skin is never clickable at all (see isPickable).
  const isGlass = (o: THREE.Object3D) => (o.userData.mats0?.[0]?.opacity ?? 1) < 0.4;
  const pickKey = (e: ThreeEvent<PointerEvent | MouseEvent>): string | null => {
    const hits = hitsOf(e);
    const hit = hits.find((i) => !isGlass(i.object)) ?? hits[0];
    return (hit?.object.userData.key as string) ?? null;
  };

  return (
    <>
    {MODEL.explodeBy === 'category' && <CategoryExplode rig={rig} centreY={centreY} />}
    {MODEL.beat && <Heartbeat rig={rig} />}
    <primitive
      object={rig.root}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (e.pointerType !== 'mouse') return;
        const k = pickKey(e);
        hover(k, k ? { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } : null);
        canvas.style.cursor = k ? 'pointer' : 'grab';
      }}
      onPointerOut={() => { hover(null); canvas.style.cursor = 'grab'; }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 6) return; // that was a drag to rotate, not a click
        const k = pickKey(e);
        const { quiz } = useStore.getState();
        if (quiz.active) {
          // See-through parts in front of the clicked one (cornea over the iris) count as clicked too.
          const hits = hitsOf(e);
          const solid = hits.findIndex((i) => !isGlass(i.object));
          const seen = solid < 0 ? hits : hits.slice(0, solid + 1);
          const t = quiz.target;
          answerQuiz(t && seen.some((i) => i.object.userData.key === t) ? t : k);
        } else select(k);
      }}
    />
    </>
  );
}
