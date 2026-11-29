/**
 * The anatomy models the site can show. Pick one with ?model=<id> in the address (default: head & neck).
 * Each model is a GLB in public/models/ plus a few settings for how it is shown.
 */
import type { LayerId } from './anatomy/data';
import type { Rule } from './anatomy/nameMap';
import { EYE_CLINIC, type Clinic } from './anatomy/eyeClinic';

export type ModelId = 'head-neck' | 'eye';

export interface ModelDef {
  id: ModelId;
  title: string;
  subtitle: string;
  /** Short name for the model switcher. */
  short: string;
  file: string;
  /** Use the built-in procedural model when the GLB is missing. */
  procedural: boolean;
  layerLabels: Partial<Record<LayerId, string>>;
  /** How far each layer moves outward in the exploded view. */
  explode: Record<LayerId, number>;
  /** Scale the model so its height (or its largest side) is this many units. */
  fit: { by: 'height' | 'max'; size: number; centred?: boolean };
  /** Extra name rules, tried before the shared ones in nameMap.ts. */
  rules: Rule[];
  /** Explode outward from the centre of this structure (default: centre of the whole model). */
  pivotKey?: string;
  /** Structures that explode along the front–back axis instead (+ = forward), e.g. the layers of the eyeball. */
  explodeAxis?: Record<string, number>;
  /** Per-structure colour / see-through overrides. */
  look?: Record<string, { color?: number; opacity?: number }>;
  /**
   * The "cut-away" switch slices these layers with a plane through the pivot structure.
   * `keep` points to the half that stays; `view` is the camera view that looks at the cut face.
   */
  cutaway?: { layers: LayerId[]; keep: [number, number, number]; view: 'side' | 'front' | 'top' };
  /** Exam guide and clinical cases, shown in the "Clinic" tab. */
  clinic?: Clinic;
  /** Layers switched off when the model opens (still in the Layers panel, and used by clinical cases). */
  hiddenAtStart?: LayerId[];
}

const HEAD: ModelDef = {
  id: 'head-neck',
  title: 'Head & Neck',
  subtitle: '3D anatomy',
  short: 'Head & Neck',
  file: 'head-neck.glb',
  procedural: true,
  layerLabels: {},
  explode: { skin: 1.7, muscles: 1.2, vessels: 0.85, nerves: 0.6, organs: 0.5, bones: 0.28 },
  fit: { by: 'height', size: 4.34 },
  rules: [],
};

const EYE: ModelDef = {
  id: 'eye',
  title: 'Eye & Orbit',
  subtitle: 'neuroanatomy',
  short: 'Eye',
  file: 'eye.glb',
  procedural: false,
  layerLabels: {
    organs: 'Eyeball & tear glands',
    muscles: 'Eye muscles',
    nerves: 'Nerves & visual pathway',
    bones: 'Orbit bones',
  },
  explode: { skin: 0, muscles: 0.9, vessels: 0.55, nerves: 0.35, organs: 0.7, bones: 1.5 },
  fit: { by: 'max', size: 5, centred: true },
  // In the eye model each orbit bone is its own structure (the head model groups them).
  rules: [
    [/^frontal bone/, 'frontal', 'bones'],
    [/^sphenoid bone/, 'sphenoid', 'bones'],
    [/^ethmoid bone/, 'ethmoid', 'bones'],
    [/^lacrimal bone/, 'lacrimalbone', 'bones'],
    [/^palatine bone/, 'palatine', 'bones'],
    [/^nasal bone/, 'nasalbone', 'bones'],
    [/^maxilla/, 'maxilla', 'bones'],
    [/^zygomatic bone/, 'zygomatic', 'bones'],
  ],
  pivotKey: 'sclera',
  explodeAxis: {
    cornea: 1.5, antchamber: 1.15, iris: 0.8, lens: 0.4, zonule: 0.4, vitreous: -0.1, retina: -0.85, sclera: -1.7,
  },
  look: {
    sclera: { color: 0xf3eee4 },
    cornea: { color: 0xcfe9f7, opacity: 0.35 },
    antchamber: { color: 0xc6e8f7, opacity: 0.14 },
    iris: { color: 0x4f7fae },
    lens: { color: 0xf1e2ad, opacity: 0.75 },
    zonule: { color: 0xece2c6, opacity: 0.8 },
    vitreous: { color: 0xd3ebf2, opacity: 0.22 },
    retina: { color: 0xd45a3c },
    lacrimalgland: { color: 0xdea06a },
    lacrimaldrain: { color: 0xe6b29c },
  },
  // Right eye: the medial half (towards the nose, +x) is removed, so the "Side" view looks straight at the cut.
  // Nerves stay whole, so the optic nerve can be followed back to the chiasm.
  cutaway: { layers: ['organs', 'muscles', 'bones', 'vessels'], keep: [-1, 0, 0], view: 'side' },
  clinic: EYE_CLINIC,
  // Open on the eye itself; the orbit bones hid most of it. Cases that need bones still show them.
  hiddenAtStart: ['bones'],
};

export const MODELS: ModelDef[] = [HEAD, EYE];

function pick(): ModelDef {
  const id = new URLSearchParams(location.search).get('model');
  return MODELS.find((m) => m.id === id) ?? HEAD;
}

/** The model this page shows. Switching models reloads the page. */
export const MODEL = pick();

export const modelHref = (m: ModelDef) => (m.id === HEAD.id ? location.pathname : `${location.pathname}?model=${m.id}`);
