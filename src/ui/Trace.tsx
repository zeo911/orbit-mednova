/**
 * The traces themselves: lead II of the ECG over the action potential of one cardiac cell, with
 * its refractory periods shaded, drawn from the same clock that beats the model.
 *
 * Two sizes. The full one, with axes and labels, sits under the model on a big screen. The compact
 * one is a thin band that can lie over the camera picture in AR, where the heart must stay visible.
 */
import { useEffect, useRef } from 'react';
import { ecg, potential, premature, scaleT, type CellKind } from '../anatomy/heartPhys';
import { beatNow, cycleMs } from '../heartClock';

const ORANGE = '#ee7418';
const GREEN = '#1d7a3d';

interface Look { ink: string; muted: string; blue: string; orange: string; green: string; grid: string; tag: string; band: string; band2: string }
const LIGHT: Look = {
  ink: '#1b2230', muted: '#6a645a', blue: '#2a72e0', orange: ORANGE, green: GREEN,
  grid: 'rgba(40, 32, 20, 0.10)', tag: 'rgba(247, 243, 234, 0.82)',
  band: 'rgba(238, 116, 24, 0.14)', band2: 'rgba(238, 116, 24, 0.06)',
};
/** Over a camera picture: light ink on a dark band. */
const DARK: Look = {
  ink: '#f4f1ea', muted: '#cbc4b6', blue: '#8ab7ff', orange: '#ffb061', green: '#6fd99a',
  grid: 'rgba(255, 255, 255, 0.14)', tag: 'rgba(20, 24, 32, 0.7)',
  band: 'rgba(255, 176, 97, 0.2)', band2: 'rgba(255, 176, 97, 0.09)',
};

export interface TraceOpts { compact?: boolean; dark?: boolean }

export function drawTrace(cv: HTMLCanvasElement, cell: CellKind, coupling: number, { compact = false, dark = false }: TraceOpts = {}) {
  const L = dark ? DARK : LIGHT;
  const pad = compact ? { l: 8, r: 8, t: 4, b: 4 } : { l: 34, r: 10, t: 8, b: 16 };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext('2d')!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  c.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
  c.textBaseline = 'middle';
  c.textAlign = 'left';

  const cycle = cycleMs();
  const beat = beatNow();
  const usable = h - pad.t - pad.b;
  const ecgH = compact ? usable * 0.42 : 62;
  const gap = compact ? 4 : 16;
  const x = (ms: number) => pad.l + (ms / cycle) * (w - pad.l - pad.r);
  const apTop = pad.t + ecgH + gap;
  const apH = h - apTop - pad.b;
  const mv = (v: number) => apTop + ((cell.peak + 10 - v) / (cell.peak + 10 - (cell.rest - 10))) * apH;
  const ecgMid = pad.t + ecgH * 0.62;

  // ---- refractory bands ----
  const t0 = scaleT(cell.t0, cycle);
  const span = (ms: number) => ms * (0.55 + 0.45 * (cycle / 800));
  const erpEnd = t0 + span(cell.erp);
  const rrpEnd = erpEnd + span(cell.rrp);
  c.fillStyle = L.band;
  c.fillRect(x(t0), apTop, x(erpEnd) - x(t0), apH);
  c.fillStyle = L.band2;
  c.fillRect(x(erpEnd), apTop, x(rrpEnd) - x(erpEnd), apH);
  c.strokeStyle = L.orange;
  c.globalAlpha = 0.5;
  c.setLineDash([3, 3]);
  c.lineWidth = 1;
  for (const t of [erpEnd, rrpEnd]) {
    c.beginPath(); c.moveTo(x(t), apTop); c.lineTo(x(t), apTop + apH); c.stroke();
  }
  c.setLineDash([]);
  c.globalAlpha = 1;

  // ---- axes ----
  c.strokeStyle = L.grid;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(pad.l, apTop); c.lineTo(pad.l, apTop + apH); c.lineTo(w - pad.r, apTop + apH);
  c.stroke();
  if (!compact) {
    c.fillStyle = L.muted;
    c.textAlign = 'right';
    for (const v of [0, -50, -90]) {
      if (v < cell.rest - 5) continue;
      c.fillText(String(v), pad.l - 4, mv(v));
      c.strokeStyle = L.grid;
      c.beginPath(); c.moveTo(pad.l, mv(v)); c.lineTo(w - pad.r, mv(v)); c.stroke();
    }
    c.fillText('mV', pad.l - 4, apTop - 2);
    c.fillText('II', pad.l - 4, ecgMid);
    c.textAlign = 'left';
    c.fillText('0', pad.l, h - 6);
    c.textAlign = 'right';
    c.fillText(`${Math.round(cycle)} ms`, w - pad.r, h - 6);
    c.textAlign = 'left';
  }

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
  trace(0, cycle, (ms) => ecgMid - ecg(ms, cycle) * (ecgH * 0.46), L.ink, compact ? 1.4 : 1.6);
  trace(0, cycle, (ms) => mv(potential(cell, ms, cycle)), L.blue, compact ? 1.6 : 2);

  // Band labels last, on a soft backing, so a trace can never swallow them.
  const tag = (text: string, at: number) => {
    const tw = c.measureText(text).width;
    c.fillStyle = L.tag;
    c.fillRect(at - 2, apTop + 2, tw + 4, compact ? 12 : 14);
    c.fillStyle = L.orange;
    c.fillText(text, at, apTop + (compact ? 8 : 9));
  };
  tag(compact ? `ERP ${cell.erp}` : `ERP ${cell.erp} ms`, x(t0) + (compact ? 4 : 7));
  if (x(rrpEnd) - x(erpEnd) > 30) tag('RRP', x(erpEnd) + 5);

  // ---- premature stimulus ----
  const stim = t0 + span(coupling);
  if (stim < cycle) {
    const r = premature(cell, coupling);
    const col = r.outcome === 'blocked' ? L.orange : r.outcome === 'slow' ? (dark ? '#f5d06a' : '#b07400') : L.green;
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(x(stim), pad.t); c.lineTo(x(stim), apTop + apH); c.stroke();
    c.setLineDash([]);
    c.fillStyle = col;
    c.fillText('S2', x(stim) + 4, pad.t + 6);
    if (r.outcome === 'blocked') {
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
  c.strokeStyle = dark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(27, 34, 48, 0.55)';
  c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x(beat.t), pad.t); c.lineTo(x(beat.t), apTop + apH); c.stroke();
  c.fillStyle = L.ink;
  c.beginPath(); c.arc(x(beat.t), mv(potential(cell, beat.t, cycle)), 3, 0, Math.PI * 2); c.fill();
}

/** The canvas, redrawn every frame while it is on screen. */
export function Trace({ cell, coupling, compact, dark, className, live = true }:
{ cell: CellKind; coupling: number; className?: string; live?: boolean } & TraceOpts) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // One frame straight away, so the band is never blank — and again if it is sized later,
    // which is what happens to the AR overlay: it is hidden, and so has no size, until AR starts.
    const paint = () => { if (cv.current) drawTrace(cv.current, cell, coupling, { compact, dark }); };
    paint();
    const ro = cv.current ? new ResizeObserver(paint) : null;
    if (cv.current && ro) ro.observe(cv.current);
    if (!live) return () => ro?.disconnect();
    let raf = 0;
    const loop = () => { if (cv.current) drawTrace(cv.current, cell, coupling, { compact, dark }); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
  }, [cell, coupling, compact, dark, live]);
  return <canvas ref={cv} className={className} aria-label={`ECG and ${cell.label} action potential`} />;
}
