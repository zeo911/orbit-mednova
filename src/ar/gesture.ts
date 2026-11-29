/**
 * Two-finger gestures on the AR overlay: pinch to resize, twist to rotate the placed model.
 * A tap that ends a gesture must not also count as a "place / identify" tap, hence busy().
 */
import * as THREE from 'three';
import { useStore } from '../store';

/** Model units → metres in AR (the model is about 33 cm tall when placed). */
export const AR_SCALE = 0.075;
let pinch: { d: number; ang: number; s: number; r: number } | null = null;
let until = 0;

const dist = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
const angle = (a: Touch, b: Touch) => Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX);
const onControl = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('button, .ar-info');

export const arGesture = {
  busy: () => !!pinch || performance.now() < until,

  attach(el: HTMLElement) {
    const start = (e: TouchEvent) => {
      const h = useStore.getState().holder;
      if (!useStore.getState().arMode || !h || e.touches.length < 2 || onControl(e.target)) return;
      const [a, b] = [e.touches[0], e.touches[1]];
      pinch = { d: dist(a, b), ang: angle(a, b), s: h.scale.x, r: h.rotation.y };
      until = Infinity;
    };
    const move = (e: TouchEvent) => {
      const h = useStore.getState().holder;
      if (!pinch || !h || e.touches.length < 2) return;
      const [a, b] = [e.touches[0], e.touches[1]];
      h.scale.setScalar(THREE.MathUtils.clamp((pinch.s * dist(a, b)) / pinch.d, AR_SCALE * 0.25, AR_SCALE * 6));
      h.rotation.y = pinch.r - (angle(a, b) - pinch.ang);
    };
    const end = (e: TouchEvent) => {
      if (pinch && e.touches.length < 2) { pinch = null; until = performance.now() + 450; }
    };
    // Taps on buttons / the info card must not reach the 3D scene as "select".
    const beforeSelect = (e: Event) => { if (onControl(e.target)) e.preventDefault(); };

    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end, { passive: true });
    el.addEventListener('beforexrselect', beforeSelect);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('beforexrselect', beforeSelect);
    };
  },
};
