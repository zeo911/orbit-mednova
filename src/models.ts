/**
 * The anatomy models the site can show. Pick one with ?model=<id> in the address (default: head & neck).
 * Each model is a GLB in public/models/ plus a few settings for how it is shown.
 */
import type { LayerId } from './anatomy/data';
import type { Rule } from './anatomy/nameMap';
import { EYE_CLINIC, type Clinic } from './anatomy/eyeClinic';
import { FOUNDATION_LOOK, FOUNDATION_RULES } from './anatomy/foundationInfo';
import { FOUNDATION_TOPICS, type Topic } from './anatomy/foundationGuide';
import { HEART_LOOK, HEART_RULES } from './anatomy/heartInfo';
import { HEART_TOPICS } from './anatomy/heartGuide';

export type ModelId = 'head-neck' | 'eye' | 'foundation' | 'heart';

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
  /** Dots in the Layers panel, where the model's own colours differ from the usual ones. */
  layerColors?: Partial<Record<LayerId, string>>;
  /** 'parts': every part moves outward. 'category': each layer stays whole and gets its own labelled place. */
  explodeBy: 'parts' | 'category';
  /** How far each layer moves outward in the exploded view (only for 'parts'). */
  explode: Record<LayerId, number>;
  /** Scale the model so its height (or its largest side) is this many units. `lift` raises a centred model. */
  fit: { by: 'height' | 'max'; size: number; centred?: boolean; lift?: number };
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
  /** Course topics, shown in the "Topics" tab. */
  topics?: Topic[];
  /** Name of that tab and its heading, when "Topics" is not the right word. */
  topicsLabel?: string;
  /** Offer the anatomical planes (Layers tab). */
  planes?: boolean;
  /**
   * Whole-body model: "focus" zooms to the size of the structure, and goes to the right one of a pair
   * instead of the empty space between the two sides.
   */
  wholeBody?: boolean;
  /** Zoom "focus" to the size of the structure, without the other whole-body behaviour. */
  focusBySize?: boolean;
  /** Structures of a whole-body model that are best seen from behind. */
  backView?: string[];
  /**
   * The model file already says which layer each part belongs to, so `rules` only name the
   * structure and the layer in the file is kept (the heart: a vein of the heart is a coronary
   * vessel, while the venae cavae are great vessels).
   */
  trustLayer?: boolean;
  /** Keep "left" and "right" in a part's name, because the two sides are different structures. */
  keepSides?: boolean;
  /** Beating heart: the chambers squeeze with the cardiac cycle and the ERP strip is shown. */
  beat?: boolean;
  /** Layers switched off when the model opens (still in the Layers panel, and used by clinical cases). */
  hiddenAtStart?: LayerId[];
  /** Layers that start partly see-through, so what lies inside can be seen. */
  startOpacity?: Partial<Record<LayerId, number>>;
}

const HEAD: ModelDef = {
  id: 'head-neck',
  title: 'Head & Neck',
  subtitle: '3D anatomy',
  short: 'Head & Neck',
  file: 'head-neck.glb',
  procedural: true,
  layerLabels: {},
  explodeBy: 'category',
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
  explodeBy: 'parts',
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

/** First-year general anatomy: skeleton, joints, example muscles and lymphoid organs of the whole body. */
const FOUNDATION: ModelDef = {
  id: 'foundation',
  title: 'Foundation',
  subtitle: 'first-year anatomy',
  short: 'Foundation',
  file: 'foundation.glb',
  procedural: false,
  // The site's six layers, reused for the groups this course teaches.
  layerLabels: {
    organs: 'Axial skeleton',
    bones: 'Appendicular skeleton',
    nerves: 'Joints & ligaments',
    muscles: 'Example muscles',
    vessels: 'Lymphatic system',
  },
  layerColors: { organs: '#d9a24f', bones: '#d9cfb8', nerves: '#4fa67a', vessels: '#1fb52e' },
  explodeBy: 'category',
  explode: { skin: 0, muscles: 1.2, vessels: 0.6, nerves: 0.4, organs: 0.5, bones: 0.8 },
  fit: { by: 'height', size: 4.34 },
  rules: FOUNDATION_RULES,
  look: FOUNDATION_LOOK,
  topics: FOUNDATION_TOPICS,
  planes: true,
  wholeBody: true,
  backView: ['f-scapula', 'f-sacrum', 'f-coccyx', 'f-ribs-floating', 'f-triceps', 'f-wristext', 'f-dorsalint', 'f-scapfix', 'f-ln-popliteal', 'f-spinelig', 'f-ribjoints'],
  hiddenAtStart: ['muscles', 'vessels'],
};

/** The beating heart, with the cardiac cycle and the refractory periods beside it. */
const HEART: ModelDef = {
  id: 'heart',
  title: 'Heart',
  subtitle: 'beating · ECG & refractory periods',
  short: 'Heart',
  file: 'heart.glb',
  procedural: false,
  layerLabels: {
    muscles: 'Chambers & myocardium',
    organs: 'Valves',
    nerves: 'Conduction system',
    vessels: 'Coronary vessels',
    bones: 'Great vessels',
  },
  layerColors: { muscles: '#b8433b', organs: '#e0d8c4', nerves: '#e0b400', vessels: '#c8322a', bones: '#6f8fb8' },
  explodeBy: 'parts',
  explode: { skin: 0, muscles: 0.5, vessels: 0.9, nerves: 0.7, organs: 1.1, bones: 0.6 },
  // Lifted, so the strip of traces along the bottom does not cover the apex.
  fit: { by: 'max', size: 3.1, centred: true, lift: 1.0 },
  rules: HEART_RULES,
  look: HEART_LOOK,
  trustLayer: true,
  keepSides: true,
  // The conduction system and the valves sit inside the muscle, so the muscle starts see-through.
  startOpacity: { muscles: 0.55 },
  // Structures here range from a whole ventricle to a 4 mm node, so focus zooms to each one's size.
  focusBySize: true,
  topics: HEART_TOPICS,
  topicsLabel: 'Cycle',
  beat: true,
};

export const MODELS: ModelDef[] = [HEAD, EYE, FOUNDATION, HEART];

function pick(): ModelDef {
  const id = new URLSearchParams(location.search).get('model');
  return MODELS.find((m) => m.id === id) ?? HEAD;
}

/** The model this page shows. Switching models reloads the page. */
export const MODEL = pick();

export const modelHref = (m: ModelDef) => (m.id === HEAD.id ? location.pathname : `${location.pathname}?model=${m.id}`);
