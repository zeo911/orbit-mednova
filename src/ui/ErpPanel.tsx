/**
 * The analysis strip beside the beating heart: lead II of the ECG over the action potential of
 * one cardiac cell, with its effective and relative refractory periods marked, and a premature
 * stimulus you can slide through the cycle to see when the cell answers and when it cannot.
 *
 * It is drawn on a canvas from the same clock that drives the model, so the trace, the marker and
 * the heart are always at the same moment of the cycle.
 */
import { useEffect, useRef, useState } from 'react';
import { CELLS, ecg, potential, premature, scaleT, type CellKind } from '../anatomy/heartPhys';
import { beatNow, bpm, cycleMs, isPlaying, scrubTo, setBpm, setPlaying, subscribe } from '../heartClock';
import { useStore } from '../store';

const INK = '#1b2230';
const MUTED = '#6a645a';
const BLUE = '#2a72e0';
const ORANGE = '#ee7418';
const GREEN = '#1d7a3d';
const PAD = { l: 34, r: 10, t: 8, b: 16 };
const ECG_H = 62;
const GAP = 16;

function draw(cv: HTMLCanvasElement, cell: CellKind, coupling: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext('2d')!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  c.font = '600 10px system-ui, sans-serif';
  c.textBaseline = 'middle';

  const cycle = cycleMs();
  const beat = beatNow();
  const x = (ms: number) => PAD.l + (ms / cycle) * (w - PAD.l - PAD.r);
  const apTop = PAD.t + ECG_H + GAP;
  const apH = h - apTop - PAD.b;
  const mv = (v: number) => apTop + ((cell.peak + 10 - v) / (cell.peak + 10 - (cell.rest - 10))) * apH;
  const ecgMid = PAD.t + ECG_H * 0.62;

  // ---- refractory bands (drawn first, so the traces sit on top) ----
  const t0 = scaleT(cell.t0, cycle);
  const span = (ms: number) => ms * (0.55 + 0.45 * (cycle / 800));
  const erpEnd = t0 + span(cell.erp);
  const rrpEnd = erpEnd + span(cell.rrp);
  c.fillStyle = 'rgba(238, 116, 24, 0.14)';
  c.fillRect(x(t0), apTop, x(erpEnd) - x(t0), apH);
  c.fillStyle = 'rgba(238, 116, 24, 0.06)';
  c.fillRect(x(erpEnd), apTop, x(rrpEnd) - x(erpEnd), apH);
  c.strokeStyle = 'rgba(238, 116, 24, 0.5)';
  c.setLineDash([3, 3]);
  c.lineWidth = 1;
  for (const t of [erpEnd, rrpEnd]) {
    c.beginPath(); c.moveTo(x(t), apTop); c.lineTo(x(t), apTop + apH); c.stroke();
  }
  c.setLineDash([]);
  // ---- axes ----
  c.strokeStyle = 'rgba(40, 32, 20, 0.18)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(PAD.l, apTop); c.lineTo(PAD.l, apTop + apH); c.lineTo(w - PAD.r, apTop + apH);
  c.stroke();
  c.fillStyle = MUTED;
  c.textAlign = 'right';
  for (const v of [0, -50, -90]) {
    if (v < cell.rest - 5) continue;
    c.fillText(String(v), PAD.l - 4, mv(v));
    c.strokeStyle = 'rgba(40, 32, 20, 0.10)';
    c.beginPath(); c.moveTo(PAD.l, mv(v)); c.lineTo(w - PAD.r, mv(v)); c.stroke();
  }
  c.fillText('mV', PAD.l - 4, apTop - 2);
  c.fillText('II', PAD.l - 4, ecgMid);
  c.textAlign = 'left';
  c.fillText(`0`, PAD.l, h - 6);
  c.textAlign = 'right';
  c.fillText(`${Math.round(cycle)} ms`, w - PAD.r, h - 6);
  c.textAlign = 'left';

  const trace = (from: number, to: number, y: (ms: number) => number, color: string, width: number) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'round';
    c.beginPath();
    for (let ms = from; ms <= to; ms += cycle / 400) {
      const px = x(ms);
      const py = y(ms);
      if (ms === from) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
  };

  // ---- the two traces ----
  trace(0, cycle, (ms) => ecgMid - ecg(ms, cycle) * (ECG_H * 0.46), INK, 1.6);
  trace(0, cycle, (ms) => mv(potential(cell, ms, cycle)), BLUE, 2);

  // Band labels last, on a soft backing, so a trace can never swallow them.
  const tag = (text: string, at: number) => {
    const w2 = c.measureText(text).width;
    c.fillStyle = 'rgba(247, 243, 234, 0.82)';
    c.fillRect(at - 2, apTop + 2, w2 + 4, 14);
    c.fillStyle = ORANGE;
    c.fillText(text, at, apTop + 9);
  };
  tag(`ERP ${cell.erp} ms`, x(t0) + 7);
  if (x(rrpEnd) - x(erpEnd) > 30) tag('RRP', x(erpEnd) + 5);

  // ---- premature stimulus ----
  const stim = t0 + span(coupling);
  if (stim < cycle) {
    const r = premature(cell, coupling);
    const col = r.outcome === 'blocked' ? ORANGE : r.outcome === 'slow' ? '#b07400' : GREEN;
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(x(stim), PAD.t); c.lineTo(x(stim), apTop + apH); c.stroke();
    c.setLineDash([]);
    c.fillStyle = col;
    c.fillText('S2', x(stim) + 4, PAD.t + 6);
    if (r.outcome === 'blocked') {
      // No propagated beat: only the stimulus artefact.
      c.beginPath(); c.moveTo(x(stim), mv(cell.rest)); c.lineTo(x(stim), mv(cell.rest + 12)); c.stroke();
    } else {
      const weak = r.outcome === 'slow';
      const cell2: CellKind = { ...cell, t0: stim / (0.45 + 0.55 * (cycle / 800)), peak: weak ? cell.peak - 45 : cell.peak, apd: weak ? cell.apd * 0.8 : cell.apd };
      c.setLineDash(weak ? [5, 3] : []);
      trace(stim, Math.min(cycle, stim + span(cell.apd) + 20), (ms) => mv(potential(cell2, ms, cycle)), col, 1.8);
      c.setLineDash([]);
    }
  }

  // ---- where the heart is right now ----
  c.strokeStyle = 'rgba(27, 34, 48, 0.55)';
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x(beat.t), PAD.t); c.lineTo(x(beat.t), apTop + apH); c.stroke();
  c.fillStyle = INK;
  c.beginPath(); c.arc(x(beat.t), mv(potential(cell, beat.t, cycle)), 3, 0, Math.PI * 2); c.fill();
}

export function ErpPanel() {
  const rig = useStore((s) => s.rig);
  const beating = useStore((s) => s.beating);
  const setBeating = useStore((s) => s.setBeating);
  const open = useStore((s) => s.erpOpen);
  const setOpen = useStore((s) => s.setErpOpen);
  const select = useStore((s) => s.select);
  const [cellId, setCellId] = useState<CellKind['id']>('ventricle');
  const [coupling, setCoupling] = useState(200);
  const [, bump] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const cell = CELLS.find((x) => x.id === cellId)!;

  useEffect(() => subscribe(() => bump((n) => n + 1)), []);
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const loop = () => { if (cv.current) draw(cv.current, cell, coupling); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open, cell, coupling]);

  if (!rig) return null;
  const result = premature(cell, coupling);
  const playing = isPlaying();

  if (!open) {
    return <button className="erp-tab glass" onClick={() => setOpen(true)}>Show ERP analysis</button>;
  }
  return (
    <section className="erp glass" aria-label="Cardiac cycle and refractory periods">
      <header>
        <b>ECG &amp; action potential</b>
        <div className="erp-cells" role="tablist">
          {CELLS.map((x) => (
            <button key={x.id} role="tab" aria-selected={x.id === cellId} onClick={() => setCellId(x.id)}>{x.label}</button>
          ))}
        </div>
        <button className="close" aria-label="Hide the analysis" onClick={() => setOpen(false)}>×</button>
      </header>

      <canvas ref={cv} className="erp-canvas" />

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
