/**
 * Shows the selected clinic case (disease or treatment) on the model. Lives inside the <Canvas>.
 * Remembers the user's layer and cut-away settings and puts them back when the case is closed.
 */
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../store';
import { applyExplode, applyHighlight, applyOpacity, type LayerState } from '../anatomy/rig';
import type { LayerId } from '../anatomy/data';
import { SceneKit } from './sceneKit';
import { CASE_SCENES } from './caseScenes';

export function CaseScenes() {
  const rig = useStore((s) => s.rig);
  const view = useStore((s) => s.caseView);
  const kit = useRef<SceneKit | null>(null);
  const t0 = useRef(0);
  const saved = useRef<{ layers: LayerState; cutaway: boolean } | null>(null);

  useEffect(() => {
    if (!rig) return;
    const st = useStore.getState();
    kit.current?.revert();
    kit.current = null;
    const spec = view ? CASE_SCENES[view.id]?.[view.stage] : undefined;

    if (!spec) {
      if (saved.current) {
        useStore.setState({ layers: saved.current.layers, cutaway: saved.current.cutaway });
        saved.current = null;
      }
    } else {
      saved.current ??= { layers: st.layers, cutaway: st.cutaway };
      // Build on the assembled model, not an exploded one.
      applyExplode(rig, 0);
      const k = new SceneKit(rig);
      spec.build(k);
      kit.current = k;
      t0.current = performance.now();
      const layers = { ...saved.current.layers };
      for (const [id, op] of Object.entries(spec.layerOps ?? {})) layers[id as LayerId] = { on: true, op: op! };
      const { key, dir, dist } = spec.camera;
      useStore.setState({
        layers, cutaway: !!spec.cutaway, explode: 0, selected: null,
        cameraRequest: { kind: 'focus', key, dir, dist, n: st.nextRequest() },
      });
    }
    const now = useStore.getState();
    applyOpacity(rig, now.layers);
    applyHighlight(rig, now.selected, now.hovered);
  }, [rig, view]);

  useEffect(() => () => { kit.current?.revert(); kit.current = null; }, []);

  useFrame(() => kit.current?.update((performance.now() - t0.current) / 1000));
  return null;
}
