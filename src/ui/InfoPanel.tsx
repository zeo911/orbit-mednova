import { LAYER_BY_ID, infoOf } from '../anatomy/data';
import { useStore } from '../store';

export function InfoPanel() {
  const rig = useStore((s) => s.rig);
  const selected = useStore((s) => s.selected);
  const isolated = useStore((s) => s.isolated);
  const select = useStore((s) => s.select);
  const focus = useStore((s) => s.focus);
  const setIsolated = useStore((s) => s.setIsolated);
  const panel = useStore((s) => s.panel);

  const lid = selected && rig?.layerOf(selected);
  const layer = lid ? LAYER_BY_ID[lid] : null;
  const inf = selected ? infoOf(selected) : null;

  return (
    <aside className={`panel right glass ${panel === 'right' ? 'open' : ''}`} aria-live="polite">
      {!selected || !inf ? (
        <div className="info-empty">
          <p className="eyebrow">Explore</p>
          <h2>Click any structure</h2>
          <p>Drag to rotate, scroll or pinch to zoom. Hover to see names, click for details. Use the Layers panel to peel the model apart.</p>
        </div>
      ) : (
        <div className="info-card">
          <button className="close" aria-label="Close" onClick={() => select(null)}>×</button>
          {layer && <p className="chip"><span className="dot" style={{ background: layer.color }} />{layer.label}</p>}
          <h2>{inf.name}</h2>
          {inf.sys && <p className="sys">{inf.sys}</p>}
          {inf.desc ? <p>{inf.desc}</p> : <p className="muted">No description yet — add one for “{selected}” in src/anatomy/data.ts.</p>}
          {inf.clin && (
            <div className="clin">
              <b>Clinical note</b>
              <p>{inf.clin}</p>
            </div>
          )}
          <div className="actions">
            <button className="btn" onClick={() => focus(selected)}>Focus</button>
            <button className="btn" onClick={() => setIsolated(isolated === selected ? null : selected)}>
              {isolated === selected ? 'Show everything' : 'Isolate'}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
