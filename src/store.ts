/**
 * App state shared by the 3D scene and the UI panels.
 * Any component can read or change it; the scene reacts automatically.
 */
import { create } from 'zustand';
import type * as THREE from 'three';
import { LAYERS, type LayerId } from './anatomy/data';
import type { AnatomyRig, LayerState } from './anatomy/rig';
import { MODEL } from './models';

export type ViewName = 'home' | 'front' | 'side' | 'back' | 'top';

interface CameraRequest { kind: 'view'; view: ViewName; n: number }
/** Look at a structure; optionally from a given direction (model space) and distance. */
interface FocusRequest { kind: 'focus'; key: string; n: number; dir?: [number, number, number]; dist?: number }

/** A clinic case shown on the model (see src/clinic/caseScenes.ts). */
export interface CaseView { id: string; stage: 'disease' | 'treatment' }

export interface QuizState {
  active: boolean;
  round: number;
  total: number;
  score: number;
  target: string | null;
  tries: number;
  feedback: 'ok' | 'bad' | null;
}

interface State {
  rig: AnatomyRig | null;
  /** Renderer and the group that carries the model — needed by AR, which runs outside React's tree. */
  gl: THREE.WebGLRenderer | null;
  holder: THREE.Group | null;

  /** A structure briefly highlighted without opening its card (quiz answers). */
  flash: string | null;
  toast: { msg: string; n: number } | null;
  quiz: QuizState;
  arMode: boolean;
  /** Hint shown at the top of the AR view. */
  arMsg: string;
  arDialog: boolean;
  loadProgress: number;
  /** Live camera mode: the camera feed is the background (see src/camera). */
  camOn: boolean;
  /** Camera mode with the phone's motion sensors steering the view (the model stays put in the room). */
  gyro: boolean;
  /** The "See it in your room" card offered on phones. */
  camPrompt: boolean;
  /** Bumped to put the model back in front of the viewer in camera mode. */
  recenterN: number;

  layers: LayerState;
  selected: string | null;
  hovered: string | null;
  hoverPos: { x: number; y: number } | null;
  isolated: string | null;
  explode: number;
  /** Slice the model open (only for models that define a cut-away). */
  cutaway: boolean;
  caseView: CaseView | null;
  autoRotate: boolean;
  panel: 'left' | 'right' | null; // which sheet is open on phones

  /** Camera moves are requests the scene picks up (n makes repeated requests distinct). */
  cameraRequest: CameraRequest | FocusRequest | null;

  setRig: (rig: AnatomyRig) => void;
  setGl: (gl: THREE.WebGLRenderer, holder: THREE.Group) => void;
  showToast: (msg: string, ms?: number) => void;
  setArDialog: (open: boolean) => void;
  setLoadProgress: (p: number) => void;
  setLayerOn: (id: LayerId, on: boolean) => void;
  setLayerOpacity: (id: LayerId, op: number) => void;
  showAll: () => void;
  select: (key: string | null, focus?: boolean) => void;
  hover: (key: string | null, pos?: { x: number; y: number } | null) => void;
  setIsolated: (key: string | null) => void;
  setExplode: (v: number) => void;
  setCutaway: (on: boolean) => void;
  setCaseView: (v: CaseView | null) => void;
  /** Camera request with an id, for components outside the store. */
  nextRequest: () => number;
  setAutoRotate: (on: boolean) => void;
  setPanel: (p: State['panel']) => void;
  goToView: (view: ViewName) => void;
  focus: (key: string) => void;
  reset: () => void;
}

const initialLayers = (): LayerState => {
  const s = {} as LayerState;
  for (const l of LAYERS) s[l.id] = { on: !MODEL.hiddenAtStart?.includes(l.id), op: l.id === 'skin' ? 0.85 : 1 };
  return s;
};

let req = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const QUIZ_IDLE: QuizState = { active: false, round: 0, total: 10, score: 0, target: null, tries: 0, feedback: null };

export const useStore = create<State>((set, get) => ({
  rig: null,
  gl: null,
  holder: null,
  flash: null,
  toast: null,
  quiz: QUIZ_IDLE,
  arMode: false,
  arMsg: '',
  arDialog: false,
  loadProgress: 0,
  camOn: false,
  gyro: false,
  camPrompt: false,
  recenterN: 0,
  layers: initialLayers(),
  selected: null,
  hovered: null,
  hoverPos: null,
  isolated: null,
  explode: 0,
  cutaway: false,
  caseView: null,
  autoRotate: false,
  panel: null,
  cameraRequest: null,

  setRig: (rig) => set({ rig }),
  setGl: (gl, holder) => set({ gl, holder }),
  showToast: (msg, ms = 1800) => {
    clearTimeout(toastTimer);
    set({ toast: { msg, n: ++req } });
    toastTimer = setTimeout(() => set({ toast: null }), ms);
  },
  setArDialog: (arDialog) => set({ arDialog }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),

  setLayerOn: (id, on) => {
    const { layers, selected, rig } = get();
    const deselect = !on && selected && rig?.layerOf(selected) === id;
    set({ layers: { ...layers, [id]: { ...layers[id], on } }, ...(deselect ? { selected: null } : {}) });
  },
  setLayerOpacity: (id, op) => set((s) => ({ layers: { ...s.layers, [id]: { ...s.layers[id], op } } })),
  showAll: () => set((s) => {
    const layers = { ...s.layers };
    for (const l of LAYERS) layers[l.id] = { ...layers[l.id], on: true };
    return { layers, isolated: null };
  }),

  select: (key, focus) => {
    const { rig, layers } = get();
    const patch: Partial<State> = { selected: key };
    // Picking from the list turns its layer back on if it was hidden.
    const lid = key && rig?.layerOf(key);
    if (lid && !layers[lid].on) patch.layers = { ...layers, [lid]: { ...layers[lid], on: true } };
    if (key && window.innerWidth <= 960) patch.panel = 'right';
    if (!key && get().panel === 'right') patch.panel = null;
    if (key && focus) patch.cameraRequest = { kind: 'focus', key, n: ++req };
    set(patch);
  },
  hover: (hovered, hoverPos = null) => set({ hovered, hoverPos }),
  setIsolated: (isolated) => {
    const { rig, layers } = get();
    const lid = isolated && rig?.layerOf(isolated);
    if (lid && !layers[lid].on) set({ isolated, layers: { ...layers, [lid]: { ...layers[lid], on: true } } });
    else set({ isolated });
  },
  setExplode: (explode) => set({ explode }),
  setCutaway: (cutaway) => {
    const view = MODEL.cutaway?.view;
    set({ cutaway, ...(cutaway && view ? { cameraRequest: { kind: 'view', view, n: ++req } } : {}) });
  },
  setCaseView: (caseView) => set({ caseView }),
  nextRequest: () => ++req,
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setPanel: (panel) => set({ panel }),
  goToView: (view) => set({ cameraRequest: { kind: 'view', view, n: ++req } }),
  focus: (key) => set({ cameraRequest: { kind: 'focus', key, n: ++req } }),
  reset: () => set({ explode: 0, cutaway: false, caseView: null, cameraRequest: { kind: 'view', view: 'home', n: ++req } }),
}));
