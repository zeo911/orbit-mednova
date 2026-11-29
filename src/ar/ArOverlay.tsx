/**
 * The controls drawn on top of the camera view during WebXR AR (the "DOM overlay").
 * The element must always exist so it can be handed to the AR session; CSS shows it only in AR.
 */
import { useEffect, useRef } from 'react';
import { LAYER_BY_ID, infoOf, type LayerId } from '../anatomy/data';
import { useStore } from '../store';
import { arGesture } from './gesture';
import { endWebXR } from './xr';
import { usePresentLayers } from '../ui/LeftPanel';

const AR_LAYERS: [LayerId, string][] = [['skin', 'Skin'], ['muscles', 'Muscles'], ['vessels', 'Vessels'], ['nerves', 'Nerves'], ['organs', 'Organs'], ['bones', 'Bones']];

export function ArOverlay() {
  const ref = useRef<HTMLDivElement>(null);
  const arMode = useStore((s) => s.arMode);
  const msg = useStore((s) => s.arMsg);
  const selected = useStore((s) => s.selected);
  const layers = useStore((s) => s.layers);
  const explode = useStore((s) => s.explode);
  const s = useStore.getState;
  const present = new Set(usePresentLayers().map((l) => l.id));

  useEffect(() => (ref.current ? arGesture.attach(ref.current) : undefined), []);

  const turn = (d: number) => { const h = s().holder; if (h) h.rotation.y += d; };
  const zoom = (f: number) => { const h = s().holder; if (h) h.scale.multiplyScalar(f); };
  const inf = selected ? infoOf(selected) : null;

  return (
    <div id="ar-overlay" ref={ref} className="ar-overlay" aria-hidden={!arMode}>
      <div className="ar-top">
        <p className="ar-msg">{msg}</p>
        <button className="ar-btn" onClick={endWebXR}>Exit AR</button>
      </div>

      {inf && selected ? (
        <div className="ar-info">
          <button className="close" aria-label="Close" onClick={() => s().select(null)}>×</button>
          <p className="chip">{LAYER_BY_ID[s().rig?.layerOf(selected) ?? 'bones'].label}</p>
          <h3>{inf.name}</h3>
          {inf.sys && <p className="sys">{inf.sys}</p>}
          {inf.desc && <p>{inf.desc}</p>}
          {inf.clin && <p className="clin"><b>Clinical:</b> {inf.clin}</p>}
        </div>
      ) : (
        arMode && <p className="ar-hint">Pinch to resize · twist with two fingers to rotate</p>
      )}

      <div className="ar-bottom">
        <button className="ar-btn" onClick={() => turn(-Math.PI / 8)} aria-label="Rotate left">⟲</button>
        <button className="ar-btn" onClick={() => turn(Math.PI / 8)} aria-label="Rotate right">⟳</button>
        <button className="ar-btn" onClick={() => zoom(0.8)} aria-label="Smaller">−</button>
        <button className="ar-btn" onClick={() => zoom(1.25)} aria-label="Bigger">+</button>
        <button className={`ar-btn ${explode > 0.5 ? 'on' : ''}`} onClick={() => s().setExplode(explode > 0.5 ? 0 : 1)}>Explode</button>
        {AR_LAYERS.filter(([id]) => present.has(id)).map(([id, label]) => (
          <button key={id} className={`ar-btn ${layers[id].on ? 'on' : ''}`} onClick={() => s().setLayerOn(id, !layers[id].on)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
