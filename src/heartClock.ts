/**
 * One clock for the beating heart. The 3D scene and the ERP panel both read it, so the model,
 * the ECG and the action potential can never drift apart. It is deliberately outside the store:
 * it changes every frame, and nothing should re-render for that.
 */
import { beatAt, REST_CYCLE, type Beat } from './anatomy/heartPhys';

interface Clock {
  /** Cycles since the start, including the fraction of the current one. */
  u: number;
  bpm: number;
  playing: boolean;
  last: number;
  /** Bumped whenever a setting changes, so React panels can follow. */
  n: number;
}

const clock: Clock = { u: 0, bpm: 75, playing: true, last: 0, n: 0 };
const listeners = new Set<() => void>();
const changed = () => { clock.n++; listeners.forEach((f) => f()); };

export const cycleMs = () => 60000 / clock.bpm;

/** Advance the clock; called once a frame by the viewer. Returns where the beat is now. */
export function tick(nowMs: number): Beat {
  if (!clock.last) clock.last = nowMs;
  const dt = Math.min(nowMs - clock.last, 120); // a background tab must not jump several beats
  clock.last = nowMs;
  if (clock.playing) clock.u += dt / cycleMs();
  return beatAt(clock.u, cycleMs());
}

/** Where the beat is now, without advancing anything. */
export const beatNow = (): Beat => beatAt(clock.u, cycleMs());

export const isPlaying = () => clock.playing;
export const bpm = () => clock.bpm;
export const version = () => clock.n;

export function setPlaying(on: boolean) {
  clock.playing = on;
  clock.last = 0;
  changed();
}

export function setBpm(v: number) {
  clock.bpm = Math.round(Math.max(30, Math.min(200, v)));
  changed();
}

/** Step to one point in the cycle (0–1) with the beat paused, for looking at one moment. */
export function scrubTo(u: number) {
  clock.u = Math.floor(clock.u) + Math.max(0, Math.min(0.999, u));
  changed();
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export { REST_CYCLE };
