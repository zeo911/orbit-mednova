/**
 * Maps mesh names from a real anatomy model (Z-Anatomy, BodyParts3D, a commercial model,
 * or your own 3D Slicer export) onto the structure keys used by INFO in data.ts.
 *
 * Each name is first sorted into a "kind" (artery, nerve, muscle…), and only rules of that
 * kind are tried — so "Superior thyroid artery" never matches the thyroid gland, and
 * "Mandibular nerve" never matches the mandible.
 * Anything that doesn't match still works: it gets a readable name and a layer.
 * To add a structure: add a rule here and (optionally) an INFO entry in data.ts.
 */
import type { LayerId } from './data';
import { MODEL } from '../models';

export type Rule = [RegExp, string, LayerId];

const RULES: Rule[] = [
  [/skin|integument|epidermis/, 'skin', 'skin'],

  // Eye (both models contain it; content in eyeInfo.ts)
  [/^sclera/, 'sclera', 'organs'],
  [/^cornea/, 'cornea', 'organs'],
  [/^iris/, 'iris', 'organs'],
  [/^lens$/, 'lens', 'organs'],
  [/^retina$/, 'retina', 'organs'],
  [/vitreous/, 'vitreous', 'organs'],
  [/anterior chamber/, 'antchamber', 'organs'],
  [/suspensory ligament of eyeball|zonul/, 'zonule', 'organs'],
  [/lacrimal gland/, 'lacrimalgland', 'organs'],
  [/lacrimal sac|lacrimal canalic|nasolacrimal/, 'lacrimaldrain', 'organs'],
  [/superior rectus/, 'sr', 'muscles'],
  [/inferior rectus/, 'ir', 'muscles'],
  [/medial rectus/, 'mr', 'muscles'],
  [/lateral rectus/, 'lr', 'muscles'],
  [/superior oblique/, 'so', 'muscles'],
  [/inferior oblique/, 'io', 'muscles'],
  [/levator palpebrae/, 'lps', 'muscles'],
  [/^optic nerve/, 'cn2', 'nerves'],
  [/optic chiasm/, 'chiasm', 'nerves'],
  [/optic tract/, 'optictract', 'nerves'],
  [/^oculomotor nerve/, 'cn3', 'nerves'],
  [/^trochlear nerve/, 'cn4', 'nerves'],
  [/^abducens nerve/, 'cn6', 'nerves'],
  [/^trigeminal nerve/, 'cn5', 'nerves'],
  [/^ophthalmic nerve/, 'cn5_1', 'nerves'],
  [/^maxillary nerve/, 'cn5_2', 'nerves'],
  [/^ophthalmic arter/, 'ophthalmicart', 'vessels'],
  [/central retinal arter/, 'cra', 'vessels'],
  [/ciliary arter/, 'ciliaryart', 'vessels'],
  [/ophthalmic vein/, 'ophthalmicvein', 'vessels'],
  [/cavernous sinus|intercavernous sinus/, 'cavsinus', 'vessels'],

  // Organs & glands (before bones, so "submandibular gland" isn't read as the mandible)
  [/parotid gland|^parotid/, 'parotid', 'organs'],
  [/submandibular gland/, 'submandibular', 'organs'],
  [/thyroid gland|lobe of thyroid|isthmus of thyroid/, 'thyroidgland', 'organs'],
  [/eyeball|bulbus oculi|^eye$/, 'eye', 'organs'],
  [/pharyn/, 'pharynx', 'organs'],
  [/trachea/, 'trachea', 'organs'],
  [/oesophag|esophag/, 'esophagus', 'organs'],

  // Bones & cartilage
  [/thyroid cartilage/, 'thyroidcart', 'bones'],
  [/cricoid cartilage|^cricoid/, 'cricoid', 'bones'],
  [/^mandible|mandible$/, 'mandible', 'bones'],
  [/tooth|teeth|incisor|canine|premolar|molar/, 'teeth', 'bones'],
  [/zygomatic bone|zygomatic arch/, 'zygomatic', 'bones'],
  [/maxilla|nasal bone|vomer|palatine bone|lacrimal bone|nasal concha/, 'maxilla', 'bones'],
  [/mastoid process/, 'mastoid', 'bones'],
  [/frontal bone|parietal bone|occipital bone|calvari|cranium/, 'cranium', 'bones'],
  [/sphenoid bone|ethmoid bone|temporal bone/, 'skullbase', 'bones'],
  [/intervertebral disc/, 'disc', 'bones'],
  [/^atlas|\bc1\b|first cervical vertebra/, 'atlas', 'bones'],
  [/^axis|\bc2\b|second cervical vertebra/, 'axis', 'bones'],
  [/\bc3\b|third cervical vertebra/, 'c3', 'bones'],
  [/\bc4\b|fourth cervical vertebra/, 'c4', 'bones'],
  [/\bc5\b|fifth cervical vertebra/, 'c5', 'bones'],
  [/\bc6\b|sixth cervical vertebra/, 'c6', 'bones'],
  [/\bc7\b|seventh cervical vertebra|vertebra prominens/, 'c7', 'bones'],
  [/^hyoid/, 'hyoid', 'bones'],
  [/^clavicle/, 'clavicle', 'bones'],
  [/manubrium/, 'manubrium', 'bones'],

  // Brain & spinal cord
  [/^cerebellum$/, 'cerebellum', 'nerves'],
  [/^spinal cord|medulla oblongata|brainstem|brain stem|^pons$/, 'spinalcord', 'nerves'],

  // Nerves
  [/vagus nerve|vagal/, 'vagus', 'nerves'],
  [/accessory nerve/, 'accessory', 'nerves'],
  [/hypoglossal nerve/, 'hypoglossal', 'nerves'],
  [/phrenic nerve/, 'phrenic', 'nerves'],

  // Muscles
  [/sternocleidomastoid/, 'scm', 'muscles'],
  [/trapezius/, 'trapezius', 'muscles'],
  [/masseter/, 'masseter', 'muscles'],
  [/temporalis/, 'temporalis', 'muscles'],
  [/sternohyoid|sternothyroid|omohyoid|thyrohyoid/, 'strap', 'muscles'],
  [/anterior scalene|scalenus anterior/, 'scalene', 'muscles'],

  // Vessels
  [/common carotid/, 'cca', 'vessels'],
  [/internal carotid/, 'ica', 'vessels'],
  [/external carotid/, 'eca', 'vessels'],
  [/superficial temporal arter/, 'sta', 'vessels'],
  [/^facial arter/, 'facialart', 'vessels'],
  [/^vertebral arter/, 'vertebral', 'vessels'],
  [/internal jugular/, 'ijv', 'vessels'],
  [/external jugular/, 'ejv', 'vessels'],
];

type Kind = 'vessels' | 'nerves' | 'muscles' | null;

function kindOf(n: string): Kind {
  if (/arter|\bvein|venous|\bsinus\b|plexus venosus/.test(n)) return 'vessels';
  if (/nerve|ganglion|plexus|\bramus\b|\bbranch(es)? of .*nerve/.test(n)) return 'nerves';
  if (/muscle|musculus|\bbelly\b|\bhead of\b.*muscle|tendon/.test(n)) return 'muscles';
  return null;
}

function guessLayer(n: string): LayerId {
  const k = kindOf(n);
  if (k) return k;
  if (/skin/.test(n)) return 'skin';
  if (/brain|cerebr|cortex|lobe|gyrus|sulcus|cord|ventricle|thalamus/.test(n)) return 'nerves';
  if (/bone|vertebra|cartilage|skull|ligament|process|tooth/.test(n)) return 'bones';
  return 'organs';
}

/** "Sternocleidomastoid muscle.L" / "(Deep branch of …).r" → "sternocleidomastoid muscle" (sides merge into one structure). */
export function normalizeName(raw: string): string {
  const n = raw
    .toLowerCase()
    .replace(/\.\d{3}$/, '') // Blender duplicate suffix ".001"
    .replace(/\.(l|r|j|el|er|ol|or)$/, '') // Z-Anatomy side / joint suffixes
    .replace(/[()]/g, ' ')
    .replace(/[_\-.]+/g, ' ');
  // Sides usually merge into one structure — but not in the heart, where left and right are
  // different chambers, valves and bundle branches.
  return (MODEL.keepSides ? n : n.replace(/\b(left|right|sin|dex|dexter|sinister)\b/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param raw          mesh / object name
 * @param sourceLayer  layer the model file itself says this part belongs to (e.g. from Z-Anatomy's system collections)
 */
export function mapMeshName(raw: string, sourceLayer?: LayerId): { key: string; layer: LayerId } {
  const n = normalizeName(raw);
  if (sourceLayer === 'skin') return { key: 'skin', layer: 'skin' };
  const kind = kindOf(n);
  // The model's own rules are explicit, so when the file's layers are trusted they are not
  // second-guessed by the kind of name ("Great cardiac vein" is a coronary vessel, not a layer).
  if (MODEL.trustLayer && sourceLayer) {
    for (const [re, key] of MODEL.rules) if (re.test(n)) return { key, layer: sourceLayer };
  }
  for (const [re, key, layer] of [...(MODEL.trustLayer ? [] : MODEL.rules), ...RULES]) {
    if (kind && layer !== kind) continue;
    if (re.test(n)) return { key, layer };
  }
  return { key: n || 'unnamed structure', layer: sourceLayer ?? guessLayer(n) };
}
