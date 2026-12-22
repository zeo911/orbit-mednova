import { useMemo, type CSSProperties } from 'react';
import { LAYERS, infoOf, type Layer } from '../anatomy/data';
import { searchStructures } from '../anatomy/search';
import { useStore } from '../store';
import { MODEL } from '../models';
import { ClinicTab } from './ClinicTab';
import { PlaneToggles, TopicsTab } from './TopicsTab';

/** Only the layers the loaded model actually has (the eye has no skin, for example). */
export function usePresentLayers(): Layer[] {
  const rig = useStore((s) => s.rig);
  return useMemo(() => {
    if (!rig) return LAYERS;
    const have = new Set(rig.meshes.map((m) => m.userData.layer));
    return LAYERS.filter((l) => have.has(l.id));
  }, [rig]);
}

const dotStyle = (l: Layer): CSSProperties => ({
  background: l.color2 ? `linear-gradient(135deg, ${l.color} 50%, ${l.color2} 50%)` : l.color,
});
const rangeStyle = (v: number) => ({ '--p': `${v * 100}%` }) as CSSProperties;

function LayersTab() {
  const layers = useStore((s) => s.layers);
  const setLayerOn = useStore((s) => s.setLayerOn);
  const setLayerOpacity = useStore((s) => s.setLayerOpacity);
  const explode = useStore((s) => s.explode);
  const setExplode = useStore((s) => s.setExplode);
  const showAll = useStore((s) => s.showAll);
  const cutaway = useStore((s) => s.cutaway);
  const setCutaway = useStore((s) => s.setCutaway);
  const present = usePresentLayers();
  const byCategory = MODEL.explodeBy === 'category';

  return (
    <div className="pane">
      {present.map((l) => {
        const st = layers[l.id];
        return (
          <div key={l.id} className={`layer ${st.on ? '' : 'off'}`}>
            <label>
              <span className="dot" style={dotStyle(l)} />
              {l.label}
              <span className="switch">
                <input type="checkbox" checked={st.on} onChange={(e) => setLayerOn(l.id, e.target.checked)} />
                <span />
              </span>
            </label>
            <input type="range" min={0} max={1} step={0.01} value={st.op} style={rangeStyle(st.op)}
              aria-label={`${l.label} opacity`} onChange={(e) => setLayerOpacity(l.id, +e.target.value)} />
          </div>
        );
      })}

      <div className="explode">
        <span>{byCategory ? 'Separate by category' : 'Explode layers'}</span>
        <input type="range" min={0} max={1} step={0.01} value={explode} style={rangeStyle(explode)}
          aria-label={byCategory ? 'Separate the model by category' : 'Explode layers apart'} onChange={(e) => setExplode(+e.target.value)} />
      </div>
      {MODEL.cutaway && (
        <div className="layer cut">
          <label>
            Cut-away (slice the eye open)
            <span className="switch">
              <input type="checkbox" checked={cutaway} onChange={(e) => setCutaway(e.target.checked)} />
              <span />
            </span>
          </label>
        </div>
      )}
      {MODEL.planes && <PlaneToggles />}
      <button className="btn wide" onClick={showAll}>Show everything</button>
    </div>
  );
}

function StructuresTab() {
  const rig = useStore((s) => s.rig);
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const q = useStore((s) => s.structQuery);
  const setQ = useStore((s) => s.setStructQuery);

  const groups = useMemo(() => {
    if (!rig) return [];
    const found = searchStructures(rig, q).keys;
    return LAYERS.map((l) => ({
      layer: l,
      keys: found
        .filter((k) => rig.layerOf(k) === l.id)
        .sort((a, b) => infoOf(a).name.localeCompare(infoOf(b).name)),
    })).filter((g) => g.keys.length);
  }, [rig, q]);

  return (
    <div className="pane">
      <input className="search" type="search" placeholder="Search structures…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="structs">
        {groups.map((g) => (
          <div key={g.layer.id}>
            <h4><span className="dot" style={dotStyle(g.layer)} />{g.layer.label}</h4>
            {g.keys.map((k) => (
              <button key={k} className={k === selected ? 'sel' : ''} onClick={() => select(k, true)}>{infoOf(k).name}</button>
            ))}
          </div>
        ))}
        {!groups.length && <div className="empty">No structures match that search.</div>}
      </div>
    </div>
  );
}

export function LeftPanel() {
  const tab = useStore((s) => s.leftTab);
  const setTab = useStore((s) => s.setLeftTab);
  const panel = useStore((s) => s.panel);
  return (
    <aside className={`panel left glass ${panel === 'left' ? 'open' : ''}`}>
      <div className="tabs" role="tablist">
        {MODEL.topics && <button role="tab" aria-selected={tab === 'topics'} onClick={() => setTab('topics')}>{MODEL.topicsLabel ?? 'Topics'}</button>}
        <button role="tab" aria-selected={tab === 'layers'} onClick={() => setTab('layers')}>Layers</button>
        <button role="tab" aria-selected={tab === 'list'} onClick={() => setTab('list')}>Structures</button>
        {MODEL.clinic && <button role="tab" aria-selected={tab === 'clinic'} onClick={() => setTab('clinic')}>Clinic</button>}
      </div>
      {tab === 'layers' ? <LayersTab /> : tab === 'list' ? <StructuresTab /> : tab === 'topics' ? MODEL.topics && <TopicsTab topics={MODEL.topics} /> : MODEL.clinic && <ClinicTab clinic={MODEL.clinic} />}
    </aside>
  );
}
