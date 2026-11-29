/**
 * Quiz mode: "Find the <structure>" — click it on the model.
 * 10 rounds; a first-try hit scores a point; after two misses the answer is shown.
 */
import { INFO, infoOf } from './anatomy/data';
import { QUIZ_IDLE, useStore } from './store';
import { MODEL } from './models';

const BEST_KEY = MODEL.id === 'head-neck' ? 'orbit-hn-best' : `orbit-${MODEL.id}-best`;
const get = () => useStore.getState();
const setQuiz = (patch: Partial<typeof QUIZ_IDLE>) => useStore.setState((s) => ({ quiz: { ...s.quiz, ...patch } }));

let used = new Set<string>();
let timers: ReturnType<typeof setTimeout>[] = [];
const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/** Structures that can be asked: visible, clickable, and — when there are enough — ones with a written info card. */
function pool(): string[] {
  const { rig, layers } = get();
  if (!rig) return [];
  const all = rig.keys.filter((k) => {
    const l = rig.layerOf(k);
    return k !== 'skin' && l && layers[l].on && layers[l].op > 0.15;
  });
  const curated = all.filter((k) => INFO[k]);
  return curated.length >= 10 ? curated : all;
}

function flash(k: string | null, ms = 900) {
  useStore.setState({ flash: k });
  if (k) later(() => useStore.setState({ flash: null }), ms);
}

function feedback(f: 'ok' | 'bad') {
  setQuiz({ feedback: f });
  later(() => setQuiz({ feedback: null }), 600);
}

function next() {
  const q = get().quiz;
  if (q.round >= q.total) return finish();
  const p = pool().filter((k) => !used.has(k));
  if (!p.length) return finish();
  const target = p[Math.floor(Math.random() * p.length)];
  used.add(target);
  setQuiz({ target, round: q.round + 1, tries: 0 });
}

export function startQuiz() {
  const s = get();
  clearTimers();
  s.setIsolated(null);
  s.select(null);
  s.setPanel(null);
  if (s.layers.skin.op > 0.4) s.setLayerOpacity('skin', 0.3); // see what you're looking for
  used = new Set();
  useStore.setState({ quiz: { ...QUIZ_IDLE, active: true }, flash: null });
  next();
}

export function answerQuiz(k: string | null) {
  const q = get().quiz;
  if (!q.active || !q.target || !k) return;
  const s = get();
  if (k === q.target) {
    if (q.tries === 0) setQuiz({ score: q.score + 1 });
    feedback('ok');
    s.showToast(`Correct — ${infoOf(k).name}`);
    flash(k);
    next();
    return;
  }
  const tries = q.tries + 1;
  setQuiz({ tries });
  feedback('bad');
  s.showToast(`That’s the ${infoOf(k).name}. Try again.`);
  if (tries >= 2) reveal(1800, 'Here it is — the');
}

function reveal(ms: number, prefix: string) {
  const { target } = get().quiz;
  if (!target) return;
  setQuiz({ target: null }); // ignore clicks while showing the answer
  flash(target, ms);
  get().focus(target);
  get().showToast(`${prefix} ${infoOf(target).name}`, ms + 400);
  later(next, ms);
}

export const skipQuiz = () => reveal(1600, 'This is the');

function finish() {
  const { score, round, total } = get().quiz;
  const answered = Math.min(round, total);
  stopQuiz();
  let best = 0;
  try {
    best = Number(localStorage.getItem(BEST_KEY)) || 0;
    if (score > best) localStorage.setItem(BEST_KEY, String(score));
  } catch { /* private mode */ }
  get().showToast(`Quiz complete: ${score} / ${answered}` + (score > best ? ' — new best!' : best ? ` (best ${best})` : ''), 3500);
}

export function stopQuiz() {
  clearTimers();
  useStore.setState({ quiz: QUIZ_IDLE, flash: null });
}
