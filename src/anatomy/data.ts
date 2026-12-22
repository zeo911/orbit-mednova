/**
 * Anatomy content for the Head & Neck model — the single source of truth.
 * (In the old site this list was copied into both pages; now every page imports it.)
 * Eye & orbit entries are in eyeInfo.ts, first-year foundation entries in foundationInfo.ts.
 */
import { MODEL } from '../models';
import { EYE_INFO } from './eyeInfo';
import { FOUNDATION_INFO } from './foundationInfo';
import { HEART_INFO } from './heartInfo';

export type LayerId = 'skin' | 'muscles' | 'vessels' | 'nerves' | 'organs' | 'bones';

export interface Layer {
  id: LayerId;
  label: string;
  color: string;
  color2?: string;
}

export interface StructureInfo {
  name: string;
  sys: string;
  desc: string;
  clin: string;
}

const BASE_LAYERS: Layer[] = [
  { id: 'skin', label: 'Skin', color: '#55c6ff' },
  { id: 'muscles', label: 'Muscles', color: '#c94b44' },
  { id: 'vessels', label: 'Vessels', color: '#e2483c', color2: '#3a8de0' },
  { id: 'nerves', label: 'Nervous system', color: '#ff9f2e' },
  { id: 'organs', label: 'Organs & airway', color: '#4f9fc4' },
  { id: 'bones', label: 'Bones & cartilage', color: '#d6c8ab' },
];

/** The layers, with names that fit the current model (e.g. "Orbit bones" for the eye). */
export const LAYERS: Layer[] = BASE_LAYERS.map((l) => {
  const color = MODEL.layerColors?.[l.id];
  return { ...l, label: MODEL.layerLabels[l.id] ?? l.label, ...(color ? { color, color2: undefined } : {}) };
});

export const LAYER_BY_ID = Object.fromEntries(LAYERS.map((l) => [l.id, l])) as Record<LayerId, Layer>;

/** How far each layer moves outward in the exploded view. */
export const EXPLODE_FACTOR: Record<LayerId, number> = MODEL.explode;

export const INFO: Record<string, StructureInfo> = {
  ...EYE_INFO,
  ...FOUNDATION_INFO,
  ...HEART_INFO,
  skin: { name: 'Skin & superficial fascia', sys: 'Integumentary', desc: 'Outer covering of the head and neck. In the neck the superficial fascia also contains the thin platysma muscle and the external jugular vein.', clin: 'Neck incisions are placed along skin-tension (Langer’s) lines so scars heal flat and less visibly.' },

  cranium: { name: 'Cranium (calvaria)', sys: 'Skeletal', desc: 'Bony vault built from the frontal, parietal, temporal, occipital, sphenoid and ethmoid bones, joined by fibrous sutures. Protects the brain.', clin: 'The pterion — where four bones meet at the temple — overlies the middle meningeal artery. A fracture here can cause an extradural haematoma.' },
  skullbase: { name: 'Skull base', sys: 'Skeletal', desc: 'Floor of the cranial cavity, pierced by foramina for cranial nerves and vessels, including the foramen magnum for the brainstem.', clin: 'Basilar skull fractures may show Battle’s sign (bruising over the mastoid) or “raccoon eyes”.' },
  maxilla: { name: 'Maxilla & nasal aperture', sys: 'Skeletal', desc: 'The paired maxillae form the upper jaw, the front of the hard palate, part of the orbital floor and the margins of the piriform (nasal) aperture. They contain the maxillary sinuses.', clin: 'Le Fort I–III fracture patterns describe how the midface separates from the skull base.' },
  orbit: { name: 'Orbit', sys: 'Skeletal', desc: 'Pyramidal bony socket formed by seven bones. Holds the eyeball, extraocular muscles, nerves, vessels and orbital fat.', clin: 'A blow-out fracture of the thin orbital floor can trap the inferior rectus, causing double vision on looking up.' },
  zygomatic: { name: 'Zygoma & zygomatic arch', sys: 'Skeletal', desc: 'The cheekbone. Its temporal process joins the temporal bone to form the arch, which gives origin to masseter.', clin: 'A depressed arch fracture can press on the coronoid process and limit mouth opening.' },
  mandible: { name: 'Mandible', sys: 'Skeletal', desc: 'The only movable bone of the skull: a U-shaped body with two rami that articulate at the temporomandibular joints. Holds the lower teeth.', clin: 'The mandible often fractures in two places (ring principle). The inferior alveolar nerve runs inside it, so fractures can numb the lower lip.' },
  teeth: { name: 'Teeth', sys: 'Skeletal / dental', desc: 'Adults have 32 permanent teeth set in alveolar sockets of the maxilla and mandible: incisors, canines, premolars and molars.', clin: 'Infection from lower molars can spread to the floor of the mouth (Ludwig’s angina) and threaten the airway.' },
  mastoid: { name: 'Mastoid process', sys: 'Skeletal', desc: 'Projection of the temporal bone behind the ear. Attachment of sternocleidomastoid; filled with air cells that connect to the middle ear.', clin: 'Untreated middle-ear infection can spread into the air cells (mastoiditis).' },
  atlas: { name: 'C1 — Atlas', sys: 'Skeletal', desc: 'Ring-shaped first cervical vertebra with no body. It carries the skull at the atlanto-occipital joints (the “yes” nod).', clin: 'Axial loading, such as diving into shallow water, can burst the ring — a Jefferson fracture.' },
  axis: { name: 'C2 — Axis', sys: 'Skeletal', desc: 'Carries the dens (odontoid process), the pivot the atlas turns around (the “no” rotation).', clin: 'Hangman’s fracture: bilateral fracture through the pars of C2 from forced hyperextension.' },
  c3: { name: 'C3 vertebra', sys: 'Skeletal', desc: 'Typical cervical vertebra: small body, bifid spinous process and transverse foramina carrying the vertebral artery. The hyoid sits at this level.', clin: 'Cervical spine injury must be assumed in any major head trauma until cleared.' },
  c4: { name: 'C4 vertebra', sys: 'Skeletal', desc: 'Typical cervical vertebra at the level of the upper thyroid cartilage and the carotid bifurcation.', clin: 'C4 contributes to the phrenic nerve (C3–C5), which drives the diaphragm.' },
  c5: { name: 'C5 vertebra', sys: 'Skeletal', desc: 'Typical cervical vertebra. The C5 root supplies the shoulder abductors and biceps.', clin: 'C5–C6 is one of the most common levels for cervical disc prolapse.' },
  c6: { name: 'C6 vertebra', sys: 'Skeletal', desc: 'Level of the cricoid cartilage, where the larynx becomes the trachea and the pharynx becomes the oesophagus. Its anterior (carotid) tubercle is prominent.', clin: 'The carotid tubercle of C6 is a landmark for stellate ganglion block.' },
  c7: { name: 'C7 — Vertebra prominens', sys: 'Skeletal', desc: 'Long, non-bifid spinous process that is easy to feel at the base of the neck. The vertebral artery usually does not pass through its transverse foramen.', clin: 'Used as the starting landmark when counting vertebrae down the back.' },
  disc: { name: 'Intervertebral discs', sys: 'Skeletal', desc: 'Fibrocartilage pads with a gel-like nucleus pulposus inside an annulus fibrosus. They absorb load and allow movement.', clin: 'C5–C6 and C6–C7 herniations commonly compress the C6 and C7 nerve roots.' },
  hyoid: { name: 'Hyoid bone', sys: 'Skeletal', desc: 'U-shaped bone at C3 held in place only by muscles and ligaments. It anchors the tongue and suspends the larynx.', clin: 'A fractured hyoid is a classic forensic sign of manual strangulation.' },
  clavicle: { name: 'Clavicle', sys: 'Skeletal', desc: 'S-shaped strut between the sternum and scapula; forms the lower border of the posterior triangle of the neck.', clin: 'Most clavicle fractures occur at the junction of the middle and lateral thirds.' },
  manubrium: { name: 'Manubrium of sternum', sys: 'Skeletal', desc: 'Upper part of the sternum. Its jugular (suprasternal) notch is a key surface landmark at the root of the neck.', clin: 'Tracheal deviation is checked by palpating just above the suprasternal notch.' },
  thyroidcart: { name: 'Thyroid cartilage', sys: 'Cartilage / larynx', desc: 'Largest laryngeal cartilage. Its two laminae meet in front as the laryngeal prominence (Adam’s apple) at C4–C5.', clin: 'The cricothyroid membrane lies just below it — the site for an emergency cricothyroidotomy.' },
  cricoid: { name: 'Cricoid cartilage', sys: 'Cartilage / larynx', desc: 'The only complete cartilage ring in the airway, at C6. Marks the start of the trachea and oesophagus.', clin: 'Cricoid pressure was historically used during rapid-sequence intubation to compress the oesophagus.' },

  brain: { name: 'Cerebrum', sys: 'Nervous', desc: 'Largest part of the brain: two hemispheres divided by the longitudinal fissure, with the cortex folded into gyri and sulci.', clin: 'Middle cerebral artery strokes typically cause weakness of the opposite face and arm.' },
  cerebellum: { name: 'Cerebellum', sys: 'Nervous', desc: 'Sits in the posterior cranial fossa and coordinates movement, balance and motor learning.', clin: 'Lesions cause same-side ataxia, intention tremor and difficulty with rapid alternating movements.' },
  spinalcord: { name: 'Brainstem & spinal cord', sys: 'Nervous', desc: 'The medulla continues through the foramen magnum as the spinal cord, which runs in the vertebral canal carrying ascending and descending tracts.', clin: '“C3, 4, 5 keeps the diaphragm alive” — cord injury at or above this level can stop breathing.' },
  vagus: { name: 'Vagus nerve (CN X)', sys: 'Nervous', desc: 'Runs down the carotid sheath between the carotid artery and the internal jugular vein. Motor to the larynx and pharynx and parasympathetic to the chest and abdomen.', clin: 'Its recurrent laryngeal branch is at risk in thyroid surgery; injury causes hoarseness.' },
  accessory: { name: 'Accessory nerve (CN XI)', sys: 'Nervous', desc: 'Motor to sternocleidomastoid and trapezius. It crosses the posterior triangle just under the skin.', clin: 'Injury during lymph-node biopsy in the posterior triangle causes a drooping shoulder and weak shrug.' },
  hypoglossal: { name: 'Hypoglossal nerve (CN XII)', sys: 'Nervous', desc: 'Motor nerve to the tongue muscles; loops forward below the mandible above the hyoid.', clin: 'With a lesion, the protruded tongue deviates toward the injured side.' },
  phrenic: { name: 'Phrenic nerve', sys: 'Nervous', desc: 'Formed from C3–C5 roots. Descends on the front of anterior scalene into the chest to supply the diaphragm.', clin: 'Diaphragm irritation can be felt as referred pain at the shoulder tip.' },

  eye: { name: 'Eyeball', sys: 'Special sense', desc: 'About 24 mm across, moved by six extraocular muscles supplied by CN III, IV and VI.', clin: 'A fixed, dilated pupil can signal oculomotor nerve compression from raised intracranial pressure.' },
  pharynx: { name: 'Pharynx', sys: 'Digestive / respiratory', desc: 'Fibromuscular tube from the skull base to C6, shared by air and food: nasopharynx, oropharynx and laryngopharynx.', clin: 'A pharyngeal pouch (Zenker’s diverticulum) can form through a weak area in its back wall.' },
  trachea: { name: 'Trachea', sys: 'Respiratory', desc: 'Airway from C6 to the carina, kept open by 16–20 C-shaped cartilage rings that are open at the back.', clin: 'A tracheostomy is usually placed through the 2nd–4th rings.' },
  esophagus: { name: 'Oesophagus', sys: 'Digestive', desc: 'Muscular tube from the pharynx at C6 to the stomach. Lies behind the trachea and in front of the vertebral bodies.', clin: 'Narrowest at its start (cricopharyngeus) — a common place for swallowed objects to lodge.' },
  thyroidgland: { name: 'Thyroid gland', sys: 'Endocrine', desc: 'Two lobes joined by an isthmus over tracheal rings 2–4. Produces T3, T4 and calcitonin.', clin: 'It moves up on swallowing because it is wrapped in pretracheal fascia — a key sign when examining a neck lump.' },
  parotid: { name: 'Parotid gland', sys: 'Salivary', desc: 'Largest salivary gland, in front of and below the ear. The facial nerve divides into its branches inside it.', clin: 'Parotid surgery puts the facial nerve at risk.' },
  submandibular: { name: 'Submandibular gland', sys: 'Salivary', desc: 'Salivary gland under the body of the mandible. Its duct opens beside the frenulum of the tongue.', clin: 'The most common site of salivary stones.' },

  scm: { name: 'Sternocleidomastoid', sys: 'Muscular', desc: 'From the manubrium and clavicle to the mastoid process. Divides the neck into anterior and posterior triangles. One side turns the face to the opposite side.', clin: 'Shortening of this muscle in infants causes congenital torticollis (wry neck). Supplied by CN XI.' },
  trapezius: { name: 'Trapezius', sys: 'Muscular', desc: 'Large superficial muscle from the occiput and spinous processes to the clavicle and scapula. Elevates, retracts and rotates the scapula.', clin: 'Tested with a resisted shoulder shrug to check the accessory nerve.' },
  masseter: { name: 'Masseter', sys: 'Muscular', desc: 'Strong muscle of chewing from the zygomatic arch to the ramus of the mandible. Closes the jaw.', clin: 'Supplied by the mandibular branch of the trigeminal nerve (V3); felt by asking the patient to clench.' },
  temporalis: { name: 'Temporalis', sys: 'Muscular', desc: 'Fan-shaped muscle filling the temporal fossa and inserting on the coronoid process. Closes and retracts the jaw.', clin: 'Temporal headaches can come from temporalis tension or from the superficial temporal artery running over it.' },
  strap: { name: 'Infrahyoid (strap) muscles', sys: 'Muscular', desc: 'Thin muscles running from the sternum to the hyoid and larynx. They pull the hyoid and larynx down after swallowing.', clin: 'Supplied by the ansa cervicalis; retracted to reach the thyroid during surgery.' },
  scalene: { name: 'Anterior scalene', sys: 'Muscular', desc: 'From cervical transverse processes to the first rib; raises rib 1. The phrenic nerve runs on its front surface.', clin: 'The subclavian artery and brachial plexus pass behind it — compression here causes thoracic outlet syndrome.' },

  cca: { name: 'Common carotid artery', sys: 'Arterial', desc: 'Rises in the carotid sheath and divides at the upper border of the thyroid cartilage (C4) into internal and external carotids.', clin: 'The carotid pulse is felt beside the larynx; the bifurcation is a common site for atherosclerotic plaque.' },
  ica: { name: 'Internal carotid artery', sys: 'Arterial', desc: 'Gives no branches in the neck. Enters the skull through the carotid canal to supply the brain and eye.', clin: 'Narrowing can cause transient ischaemic attacks and brief loss of vision in one eye.' },
  eca: { name: 'External carotid artery', sys: 'Arterial', desc: 'Supplies the neck, face and scalp through eight branches, including the superior thyroid, lingual, facial and maxillary arteries.', clin: 'Can be tied off to control severe bleeding from the face or nose without endangering the brain.' },
  facialart: { name: 'Facial artery', sys: 'Arterial', desc: 'Branch of the external carotid that hooks over the mandible at the front edge of masseter, then winds up beside the mouth and nose.', clin: 'Its pulse can be felt where it crosses the lower border of the mandible.' },
  sta: { name: 'Superficial temporal artery', sys: 'Arterial', desc: 'End branch of the external carotid; its pulse is felt just in front of the ear.', clin: 'A tender, thickened artery in an older person suggests giant cell arteritis — urgent, because it can cause blindness.' },
  vertebral: { name: 'Vertebral artery', sys: 'Arterial', desc: 'Arises from the subclavian artery, climbs through the transverse foramina of C6–C1, then enters the foramen magnum to form the basilar artery.', clin: 'Tearing (dissection) after neck trauma can cause a posterior-circulation stroke.' },
  ijv: { name: 'Internal jugular vein', sys: 'Venous', desc: 'Drains the brain, face and neck. Runs in the carotid sheath lateral to the carotid artery, under sternocleidomastoid.', clin: 'Used for central venous access and for estimating jugular venous pressure.' },
  ejv: { name: 'External jugular vein', sys: 'Venous', desc: 'Superficial vein crossing sternocleidomastoid, draining the scalp and side of the face.', clin: 'Becomes visible when venous pressure is raised; can be used for emergency IV access.' },
};

/** Info for any key — falls back to a readable name for structures that have no entry yet (e.g. from a GLB). */
export function infoOf(key: string): StructureInfo {
  return INFO[key] ?? { name: prettify(key), sys: '', desc: '', clin: '' };
}

export function prettify(s: string): string {
  const t = s.replace(/[_.]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}
