/**
 * The analysis strip beside the beating heart: the ECG and the action potential of one cardiac
 * cell, with its effective refractory period shaded, and a premature stimulus you can slide
 * through the cycle to see when the cell answers and when it cannot.
 *
 * It comes in two sizes. The full one, with the controls, is for a big screen; the compact band is
 * for a phone and for camera mode, where the heart itself must stay in view. In AR the band is
 * drawn by <ArOverlay>, because only that element is shown over the camera picture.
 */
import { useEffect, useState } from 'react';
import { CELLS, premature } from '../anatomy/heartPhys';
import { bpm, isPlaying, scrubTo, setBpm, setPlaying, subscribe } from '../heartClock';
import { useStore } from '../store';
import { Trace } from './Trace';

export function ErpPanel() {
  const rig = useStore((s) => s.rig);
  const beating = useStore((s) => s.beating);
  const setBeating = useStore((s) => s.setBeating);
  const open = useStore((s) => s.erpOpen);
  const setOpen = useStore((s) => s.setErpOpen);
  const cellId = useStore((s) => s.erpCell);
  const setCellId = useStore((s) => s.setErpCell);
  const coupling = useStore((s) => s.erpCoupling);
  const setCoupling = useStore((s) => s.setErpCoupling);
  const camOn = useStore((s) => s.camOn);
  const camPrompt = useStore((s) => s.camPrompt);
  const select = useStore((s) => s.select);
  // A phone opens the band; camera mode always uses it, so the heart stays in the picture.
  const [small, setSmall] = useState(window.innerWidth <= 960);
  const [, bump] = useState(0);
  const cell = CELLS.find((x) => x.id === cellId)!;
  const compact = small || camOn;

  useEffect(() => subscribe(() => bump((n) => n + 1)), []);

  if (!rig) return null;
  // The "See it in your room" card uses the same corner of a phone screen; let it have it.
  if (camPrompt && window.innerWidth <= 960) return null;
  const result = premature(cell, coupling);
  const playing = isPlaying();
  const cellTabs = (
    <div className="erp-cells" role="tablist">
      {CELLS.map((x) => (
        <button key={x.id} role="tab" aria-selected={x.id === cellId} onClick={() => setCellId(x.id)}>
          {compact ? x.label.replace(' muscle', '').replace(' (pacemaker)', '') : x.label}
        </button>
      ))}
    </div>
  );

  if (!open) {
    return <button className="erp-tab glass" onClick={() => setOpen(true)}>Show ECG & ERP</button>;
  }

  if (compact) {
    return (
      <section className={`erp compact ${camOn ? 'over-cam' : 'glass'}`} aria-label="Cardiac cycle and refractory periods">
        <Trace cell={cell} coupling={coupling} compact dark={camOn} className="erp-canvas" />
        <div className="erp-mini-row">
          <button className="btn" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
          {cellTabs}
          {!camOn && <button className="btn" onClick={() => setSmall(false)}>Full size</button>}
          <button className="close" aria-label="Hide the traces" onClick={() => setOpen(false)}>×</button>
        </div>
      </section>
    );
  }

  return (
    <section className="erp glass" aria-label="Cardiac cycle and refractory periods">
      <header>
        <b>ECG &amp; action potential</b>
        {cellTabs}
        <button className="btn" onClick={() => setSmall(true)}>Shrink</button>
        <button className="close" aria-label="Hide the analysis" onClick={() => setOpen(false)}>×</button>
      </header>

      <Trace cell={cell} coupling={coupling} className="erp-canvas" />

      <div className="erp-row">
        <button className="btn" onClick={() => { setPlaying(!playing); setBeating(true); }}>{playing ? 'Pause' : 'Play'}</button>
        <label className="erp-slider">
          <span>Rate <b>{bpm()}</b>/min</span>
          <input type="range" min={40} max={180} value={bpm()} style={{ '--p': `${((bpm() - 40) / 140) * 100}%` } as React.CSSProperties}
            aria-label="Heart rate" onChange={(e) => setBpm(+e.target.value)} />
        </label>
        <label className="erp-slider">
          <span>Premature beat at <b>{coupling} ms</b></span>
          <input type="range" min={60} max={520} step={5} value={coupling} style={{ '--p': `${((coupling - 60) / 460) * 100}%` } as React.CSSProperties}
            aria-label="Coupling interval of the premature stimulus" onChange={(e) => setCoupling(+e.target.value)} />
        </label>
        {playing && (
          <label className="chk">
            <input type="checkbox" checked={beating} onChange={(e) => setBeating(e.target.checked)} /> Beat the model
          </label>
        )}
        {!playing && <button className="btn" onClick={() => scrubTo(0.21)}>Jump to systole</button>}
      </div>

      <p className={`erp-verdict ${result.outcome}`}>
        <b>{result.outcome === 'blocked' ? 'No beat' : result.outcome === 'slow' ? 'Weak, slow beat' : 'Normal beat'}</b> — {result.text}
      </p>
      <p className="erp-note">
        {cell.label}: action potential {cell.apd} ms, ERP {cell.erp} ms, then about {cell.rrp} ms relative refractory period, at 75 beats a minute.
        {' '}{cell.note}{' '}
        <button className="linkish" onClick={() => select(cellId === 'sanode' ? 'h-sanode' : cellId === 'atrium' ? 'h-ra' : 'h-lv', true)}>Show it on the model</button>
      </p>
    </section>
  );
}
