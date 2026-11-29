/**
 * Atlas colours for real models whose own colours don't survive export (e.g. Z-Anatomy,
 * whose shaders are Blender-only). Chosen from the material name first, then the part name,
 * then the layer. Edit freely.
 */
import type { LayerId } from './data';

const BY_MATERIAL: [RegExp, number][] = [
  [/arter/i, 0xc8322a],
  [/vein|venous|sinus/i, 0x2f6fc4],
  [/lymph/i, 0x8fbf6a],
  [/nerve|nucleus.*fib/i, 0xf2c14e],
  [/white matter|corpus|commissure/i, 0xf1e7dc],
  [/nucleus/i, 0xd9897c],
  [/cerebell/i, 0xd88f88],
  [/lobe|gyr|sulc|cortex|brain/i, 0xe7aaa2],
  [/teeth|tooth|enamel/i, 0xf6f2e6],
  [/cartilage|disc/i, 0x9fcad6],
  [/ligament|tendon|capsule|fascia/i, 0xdcd3bf],
  [/bone/i, 0xe8dbbd],
  [/gland/i, 0xd8a160],
  [/mucosa|tongue/i, 0xd77f7a],
  [/eye|sclera|cornea/i, 0xf7f4ee],
  [/lens/i, 0xcfe6f2],
  [/iris/i, 0x4f7fae],
];

const BY_PART: [RegExp, number][] = [
  [/arter|aorta/i, 0xc8322a],
  [/vein|venous|sinus/i, 0x2f6fc4],
  [/nerve|ganglion|plexus/i, 0xf2c14e],
  [/cartilage|intervertebral disc/i, 0x9fcad6],
  [/ligament|membrane/i, 0xdcd3bf],
  [/tooth|teeth|incisor|canine|molar/i, 0xf6f2e6],
  [/gland/i, 0xd8a160],
  [/tongue|pharyn|larynx|trachea|oesophag|esophag|palate/i, 0xd77f7a],
];

const BY_LAYER: Record<LayerId, number> = {
  skin: 0xe9c2a6,
  muscles: 0xb8433b,
  vessels: 0xc8322a,
  nerves: 0xe7aaa2, // brain tissue; actual nerves are caught by the name rules above
  organs: 0xd9968c,
  bones: 0xe8dbbd,
};

export function atlasColor(materialName: string, partName: string, layer: LayerId): number {
  for (const [re, c] of BY_MATERIAL) if (re.test(materialName)) return c;
  for (const [re, c] of BY_PART) if (re.test(partName)) return c;
  return BY_LAYER[layer];
}
