/**
 * The cardiac cycle behind the beating heart and the ERP panel.
 *
 * One clock drives both, so the model, the ECG and the action potential always agree.
 * Times are in milliseconds from the start of the P wave, at the resting rate; they are
 * scaled with the heart rate, except the QRS, which barely changes with rate.
 */

/** Resting cycle used to write the numbers below (75 beats/min). */
export const REST_CYCLE = 800;

export interface CellKind {
  id: 'ventricle' | 'atrium' | 'sanode';
  label: string;
  /** When phase 0 starts, in the cycle. */
  t0: number;
  /** Action potential duration (ms) — to the end of phase 3. */
  apd: number;
  /** Effective refractory period (ms) from the upstroke: no propagated beat can be started. */
  erp: number;
  /** Relative refractory period (ms), straight after the ERP: a strong stimulus gives a weak, slow beat. */
  rrp: number;
  /** Resting (or most negative) potential, and the peak, in mV. */
  rest: number;
  peak: number;
  note: string;
}

/**
 * ERP and APD are the textbook values for a resting adult heart; they shorten as the rate rises.
 * Reported ventricular ERP in the electrophysiology lab is 170–290 ms, atrial 150–360 ms.
 */
export const CELLS: CellKind[] = [
  {
    id: 'ventricle', label: 'Ventricular muscle', t0: 170, apd: 300, erp: 250, rrp: 50, rest: -90, peak: 20,
    note: 'The long plateau (phase 2) keeps the cell refractory for almost the whole contraction, so ventricular muscle cannot be tetanised and has time to fill again.',
  },
  {
    id: 'atrium', label: 'Atrial muscle', t0: 10, apd: 150, erp: 140, rrp: 30, rest: -80, peak: 15,
    note: 'A shorter plateau makes the atrial action potential and its refractory period much shorter, which is why the atria can fibrillate at very high rates.',
  },
  {
    id: 'sanode', label: 'SA node (pacemaker)', t0: 0, apd: 180, erp: 220, rrp: 60, rest: -60, peak: 5,
    note: 'No stable resting potential: the funny current drifts phase 4 up to threshold, and the upstroke is carried by calcium, not sodium. Its refractory period outlasts repolarisation.',
  },
];

/** Mechanical events of one cycle, as a fraction of the cycle (resting rate). */
export const EVENTS = {
  atrialSystole: [0.0, 0.14],
  ventricularSystole: [0.21, 0.56],
} as const;

export interface Beat {
  /** 0–1 through the cycle. */
  u: number;
  /** ms from the start of the P wave. */
  t: number;
  cycle: number;
  /** 0 = relaxed, 1 = fully contracted. */
  atria: number;
  ventricles: number;
}

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Contraction: quick squeeze, slower release. */
function squeeze(u: number, from: number, to: number): number {
  if (u < from || u > to) return 0;
  const p = (u - from) / (to - from);
  return p < 0.4 ? ease(p / 0.4) : 1 - ease((p - 0.4) / 0.6);
}

export function beatAt(u: number, cycle: number): Beat {
  const w = u - Math.floor(u);
  return {
    u: w,
    t: w * cycle,
    cycle,
    atria: squeeze(w, EVENTS.atrialSystole[0], EVENTS.atrialSystole[1]),
    ventricles: squeeze(w, EVENTS.ventricularSystole[0], EVENTS.ventricularSystole[1]),
  };
}

/** How much of the cycle each part of the conduction system is firing. */
export const CONDUCTION: { key: string; from: number; to: number }[] = [
  { key: 'h-sanode', from: 0, to: 70 },
  { key: 'h-internodal', from: 10, to: 90 },
  { key: 'h-avnode', from: 80, to: 160 },
  { key: 'h-his', from: 150, to: 175 },
  { key: 'h-rbb', from: 165, to: 195 },
  { key: 'h-lbb', from: 165, to: 195 },
  { key: 'h-purkinje', from: 185, to: 225 },
];

/** Milliseconds stretch with the cycle, except the QRS, which hardly changes with rate. */
export const scaleT = (ms: number, cycle: number) => (ms * (0.45 + 0.55 * (cycle / REST_CYCLE)));

/**
 * Membrane potential (mV) of one cell type, `ms` after the start of the P wave.
 * Phases: 0 upstroke, 1 early repolarisation, 2 plateau, 3 repolarisation, 4 resting.
 */
export function potential(cell: CellKind, ms: number, cycle: number): number {
  const span = cell.apd * (0.55 + 0.45 * (cycle / REST_CYCLE));
  let x = ms - scaleT(cell.t0, cycle);
  while (x < -cycle / 2) x += cycle;
  const { rest, peak } = cell;
  if (cell.id === 'sanode') {
    // Pacemaker: a slow drift up to threshold (-40 mV), then a rounded upstroke and repolarisation.
    const thr = -40;
    if (x < 0) {
      const p = 1 + x / (cycle - span);
      return rest + (thr - rest) * Math.max(0, p) ** 1.6;
    }
    if (x < span * 0.25) return thr + (peak - thr) * ease(x / (span * 0.25));
    if (x < span) return peak + (rest - peak) * ease((x - span * 0.25) / (span * 0.75));
    return rest;
  }
  if (x < 0) return rest;
  const up = 6;
  if (x < up) return rest + (peak - rest) * (x / up);                                   // phase 0
  const plateauTop = cell.id === 'atrium' ? -5 : 8;
  const p1 = span * 0.08;
  if (x < p1) return peak + (plateauTop - peak) * ease((x - up) / (p1 - up));           // phase 1
  const p2 = span * 0.72;
  if (x < p2) return plateauTop - 10 * ((x - p1) / (p2 - p1));                          // phase 2
  if (x < span) return (plateauTop - 10) + (rest - (plateauTop - 10)) * ease((x - p2) / (span - p2)); // phase 3
  return rest;                                                                          // phase 4
}

/** Lead II, built from the waves of one cycle. Returns mV. */
export function ecg(ms: number, cycle: number): number {
  const s = (t: number) => scaleT(t, cycle);
  const bump = (at: number, width: number, h: number) => {
    const d = (ms - at) / width;
    return Math.abs(d) > 1 ? 0 : h * Math.cos((d * Math.PI) / 2) ** 2;
  };
  return (
    bump(s(40), s(45), 0.15)                     // P
    + bump(170, 12, -0.1)                        // Q
    + bump(190, 18, 1.1)                         // R
    + bump(215, 16, -0.22)                       // S
    + bump(s(170) + 270, s(110), 0.3)            // T
  );
}

export interface StimResult {
  /** ms after the upstroke of the normal beat. */
  coupling: number;
  outcome: 'blocked' | 'slow' | 'normal';
  text: string;
}

/** What a premature stimulus (S2) does, at this coupling interval. */
export function premature(cell: CellKind, coupling: number): StimResult {
  if (coupling < cell.erp) {
    return { coupling, outcome: 'blocked', text: `Inside the effective refractory period (${cell.erp} ms): the sodium channels are still inactivated, so no propagated beat follows.` };
  }
  if (coupling < cell.erp + cell.rrp) {
    return { coupling, outcome: 'slow', text: `Inside the relative refractory period: a stronger stimulus gives a beat, but its upstroke is slow and small, so it conducts slowly — the setting for re-entry.` };
  }
  return { coupling, outcome: 'normal', text: 'The cell has recovered: the premature beat looks and conducts like a normal one.' };
}
