/**
 * "Clinic" content for the eye model: how the eye is examined, and teaching cases.
 * `keys` are structure keys (see nameMap.ts / eyeInfo.ts) — they become buttons that show the part on the model.
 * For education only; not a substitute for clinical guidelines.
 */

export interface ExamStep {
  title: string;
  how: string;
  tells: string;
  keys: string[];
}

export interface ClinicCase {
  /** Matches the 3D scene in src/clinic/caseScenes.ts. */
  id: string;
  title: string;
  /** A related real case on EyeRounds (University of Iowa) for further reading. */
  ref?: { title: string; url: string };
  /** One line shown on the closed card. */
  hook: string;
  story: string;
  findings: string[];
  diagnosis: string;
  why: string;
  treatment: string[];
  keys: string[];
}

export interface Clinic {
  exams: ExamStep[];
  cases: ClinicCase[];
  library?: { title: string; url: string };
}

const ER = 'https://webeye.ophth.uiowa.edu/eyeforum/';

export const EYE_CLINIC: Clinic = {
  library: { title: 'EyeRounds case library (University of Iowa)', url: `${ER}cases.htm` },
  exams: [
    {
      title: 'Visual acuity',
      how: 'Snellen (or LogMAR) chart at 6 m, one eye at a time, with the patient’s glasses on. If vision is poor, repeat looking through a pinhole.',
      tells: 'How well the whole system works, above all the clarity of the cornea and lens and the health of the macula. Vision that improves with the pinhole just needs glasses.',
      keys: ['cornea', 'lens', 'retina'],
    },
    {
      title: 'Pupils',
      how: 'Shine a light in each eye and watch both pupils (direct and consensual reflex). Then swing the light from eye to eye: a pupil that dilates when lit is a relative afferent pupillary defect (RAPD).',
      tells: 'The light reflex goes in through the optic nerve (CN II) and comes out through the oculomotor nerve (CN III) to the iris. An RAPD means optic nerve or severe retinal disease on that side.',
      keys: ['cn2', 'cn3', 'iris'],
    },
    {
      title: 'Eye movements',
      how: 'Ask the patient to follow a target in an “H” pattern without moving their head; ask about double vision in each direction.',
      tells: 'Tests the six extraocular muscles and their nerves: CN VI (lateral rectus), CN IV (superior oblique) and CN III (the rest).',
      keys: ['sr', 'ir', 'mr', 'lr', 'so', 'io', 'cn3', 'cn4', 'cn6'],
    },
    {
      title: 'Visual fields',
      how: 'Confrontation: sit opposite the patient, each covers one eye, and compare fields using a moving finger or red pin. Formal perimetry maps them exactly.',
      tells: 'Where along the pathway the damage is: one eye only → retina or optic nerve; both outer halves → optic chiasm; the same half in both eyes → optic tract or further back.',
      keys: ['cn2', 'chiasm', 'optictract'],
    },
    {
      title: 'Fundoscopy',
      how: 'Look through the pupil with an ophthalmoscope (dilating drops help): first the red reflex, then the optic disc, vessels and macula.',
      tells: 'A swollen disc (papilloedema) suggests raised intracranial pressure; a deeply cupped disc suggests glaucoma; also shows diabetic and hypertensive changes, detachments and artery blockages.',
      keys: ['retina', 'cn2', 'cra', 'vitreous'],
    },
    {
      title: 'Slit lamp & fluorescein',
      how: 'A microscope with a thin beam of light shows the eye in cross-section. Orange fluorescein drops glow green under blue light wherever the corneal surface is broken.',
      tells: 'Scratches and ulcers of the cornea, inflammation cells in the anterior chamber, the depth of the chamber angle, and cataract in the lens.',
      keys: ['cornea', 'antchamber', 'iris', 'lens'],
    },
    {
      title: 'Eye pressure (tonometry)',
      how: 'Measured with a tonometer — a puff of air, or a small probe touching the numbed cornea. Normal is about 10–21 mmHg.',
      tells: 'High pressure is the main treatable risk factor for glaucoma; very high pressure with a painful red eye suggests acute angle closure.',
      keys: ['antchamber'],
    },
    {
      title: 'Imaging',
      how: 'OCT scans the retina layer by layer in seconds; CT shows orbital fractures and infection; MRI shows the optic nerve, chiasm and pituitary.',
      tells: 'OCT is now routine for macular disease and glaucoma follow-up; CT or MRI when the problem lies behind the eye.',
      keys: ['retina', 'chiasm', 'ethmoid'],
    },
  ],

  cases: [
    {
      id: 'glaucoma',
      ref: { title: 'Plateau iris (a cause of angle closure)', url: `${ER}cases/143-plateau-iris.htm` },
      title: 'The painful red eye in the cinema',
      hook: '62-year-old woman · sudden severe eye pain, halos, vomiting',
      story: 'A 62-year-old long-sighted woman develops severe pain in her right eye and headache while watching a film in a dark cinema. She sees coloured halos around lights and has vomited twice.',
      findings: ['Red eye with a hazy, cloudy cornea', 'Pupil fixed and mid-dilated', 'The eye feels rock-hard; pressure 56 mmHg', 'Shallow anterior chamber on the slit lamp'],
      diagnosis: 'Acute angle-closure glaucoma',
      why: 'In dim light the pupil dilates and the iris bunches up, blocking the drainage angle between the iris and cornea. Aqueous humour cannot leave the anterior chamber, so the pressure rises fast and can destroy the optic nerve within hours.',
      treatment: [
        'Emergency — same-day eye team.',
        'Lower the pressure with eye drops (e.g. timolol, apraclonidine, then pilocarpine to narrow the pupil) and oral or IV acetazolamide; IV mannitol if needed.',
        'Definitive: laser peripheral iridotomy (a small hole in the iris) in both eyes, so fluid can bypass the block.',
      ],
      keys: ['antchamber', 'iris', 'cornea', 'lens'],
    },
    {
      id: 'rd',
      title: 'Flashes, floaters and a curtain',
      hook: '55-year-old short-sighted man · flashing lights, then a shadow',
      story: 'A 55-year-old man with high short-sightedness noticed flashing lights and a shower of black floaters two days ago. Today a dark curtain is spreading up from the bottom of his vision in the right eye.',
      findings: ['Reduced vision and a field defect matching the “curtain”', 'Dilated fundoscopy: a grey, wrinkled, raised retina with a horseshoe tear above', 'Pigment cells floating in the vitreous'],
      diagnosis: 'Rhegmatogenous retinal detachment',
      why: 'With age the vitreous gel shrinks and pulls on the retina; a tear lets fluid pass underneath and lift it away from the back of the eye, where it loses its blood and oxygen supply.',
      treatment: [
        'Urgent — same day, especially while the macula is still attached.',
        'A tear without detachment: laser or freezing (cryotherapy) to seal it.',
        'Detachment: vitrectomy with a gas or oil bubble, a scleral buckle, or pneumatic retinopexy. Gas means special head positioning and no flying until it clears.',
      ],
      keys: ['retina', 'vitreous', 'sclera'],
    },
    {
      id: 'crao',
      title: 'Sudden painless blindness',
      hook: '71-year-old man · lost the sight of one eye in seconds',
      story: 'A 71-year-old man with high blood pressure and a heart murmur suddenly lost almost all vision in his right eye on waking. It does not hurt. Last month he had a brief “curtain” over the same eye that cleared in minutes.',
      findings: ['Vision: can only count fingers', 'Relative afferent pupillary defect on the right', 'Fundus: pale, swollen retina with a cherry-red spot at the macula; narrowed arteries'],
      diagnosis: 'Central retinal artery occlusion (an “eye stroke”)',
      why: 'An embolus, usually from a narrowed carotid artery or the heart, blocks the central retinal artery — an end artery with no back-up supply. The macula looks red because its thin centre still shows the choroid’s blood beneath.',
      treatment: [
        'Treat as a stroke: urgent stroke-team assessment.',
        'Check ESR/CRP straight away in older patients to rule out giant cell arteritis (needs immediate steroids to protect the other eye).',
        'Find the source: carotid ultrasound, ECG/heart monitoring, echo. Then antiplatelets, statin and blood-pressure control; carotid surgery if severely narrowed.',
      ],
      keys: ['cra', 'ophthalmicart', 'retina', 'cn2'],
    },
    {
      id: 'cn3',
      title: 'Drooping lid and double vision',
      hook: '46-year-old woman · worst headache of her life, eye “down and out”',
      story: 'A 46-year-old woman has had a sudden severe headache since this morning. Her right eyelid has dropped and when she lifts it she sees double.',
      findings: ['Right eye rests down and out', 'Complete ptosis (drooping lid)', 'Right pupil large and not reacting to light', 'Cannot move the eye up, down or inward'],
      diagnosis: 'Third nerve (oculomotor) palsy from a posterior communicating artery aneurysm',
      why: 'The aneurysm presses on CN III from outside, where the pupil fibres run — so the pupil is involved. Without CN III only the lateral rectus (CN VI) and superior oblique (CN IV) work, pulling the eye down and out, and levator palpebrae stops lifting the lid.',
      treatment: [
        'Emergency: urgent CT angiography (or MRA).',
        'Aneurysm treated by endovascular coiling or surgical clipping before it ruptures.',
        'Compare: a painless palsy that spares the pupil in a diabetic is usually microvascular and recovers in about 3 months.',
      ],
      keys: ['cn3', 'lps', 'iris', 'mr', 'sr', 'ir', 'io'],
    },
    {
      id: 'pit',
      ref: { title: 'Pituitary adenoma compressing the optic chiasm', url: `${ER}cases/177-pituitary-adenoma.htm` },
      title: 'Bumping into door frames',
      hook: '40-year-old man · keeps hitting things on both sides',
      story: 'A 40-year-old man has crashed his car mirror twice and keeps bumping into door frames on both sides. He has had headaches for months. Each eye alone reads the chart well.',
      findings: ['Normal visual acuity', 'Visual fields: loss of the outer (temporal) half in both eyes', 'Optic discs slightly pale'],
      diagnosis: 'Bitemporal hemianopia from a pituitary tumour pressing on the optic chiasm',
      why: 'The crossing fibres in the middle of the chiasm come from the nasal halves of both retinas, which see the temporal (outer) fields. A tumour growing up from the pituitary presses on exactly these fibres.',
      treatment: [
        'MRI of the pituitary and a full hormone panel (prolactin, cortisol, thyroid, growth hormone).',
        'A prolactin-secreting tumour usually shrinks with tablets (cabergoline).',
        'Others: surgery through the nose and sphenoid sinus (transsphenoidal), sometimes radiotherapy; fields are re-checked afterwards.',
      ],
      keys: ['chiasm', 'cn2', 'optictract', 'sphenoid'],
    },
    {
      id: 'blowout',
      title: 'Punched in the eye',
      hook: '22-year-old man · double vision looking up, numb cheek',
      story: 'A 22-year-old was punched in the right eye. The swelling is going down, but he sees double when he looks up and his cheek and upper lip feel numb.',
      findings: ['Restricted upward gaze of the right eye', 'Eye sits slightly sunken (enophthalmos)', 'Numbness over the cheek, side of the nose and upper lip'],
      diagnosis: 'Orbital floor “blow-out” fracture',
      why: 'A blow raises the pressure inside the orbit, and its thin floor (maxilla) gives way. The inferior rectus can be trapped in the crack, and the infra-orbital branch of the maxillary nerve (V2), which runs in the floor, is bruised.',
      treatment: [
        'CT of the orbits; check vision and the eye itself for injury.',
        'No nose-blowing (air can be forced into the orbit); antibiotics and ice as advised locally.',
        'Urgent surgery if the muscle is trapped — especially in children, where a “white-eyed” blow-out can trigger nausea and a slow heart rate. Otherwise repair within about 2 weeks if double vision or a sunken eye persists.',
      ],
      keys: ['ir', 'maxilla', 'cn5_2', 'io'],
    },
    {
      id: 'cellulitis',
      title: 'The child with a swollen eye',
      hook: '7-year-old · cold for a week, now a red bulging eye and fever',
      story: 'A 7-year-old girl had a cold for a week. Since yesterday her right eyelids are red and swollen, the eye is pushed forward, it hurts to move it and she has a fever.',
      findings: ['Proptosis (eye pushed forward)', 'Painful and restricted eye movements', 'Red flags to check: reduced vision, colour vision loss, RAPD'],
      diagnosis: 'Orbital (post-septal) cellulitis from ethmoid sinusitis',
      why: 'In children the ethmoid air cells are separated from the orbit only by the paper-thin lamina papyracea, so sinus infection spreads straight into the orbit. Valveless ophthalmic veins can carry it on to the cavernous sinus.',
      treatment: [
        'Admit; IV antibiotics; joint care by eye, ENT and paediatric teams.',
        'CT with contrast to look for an abscess, which is drained surgically.',
        'Check vision and pupils several times a day — loss of vision means the optic nerve is being compressed.',
      ],
      keys: ['ethmoid', 'mr', 'ophthalmicvein', 'cavsinus', 'cn2'],
    },
    {
      id: 'cataract',
      ref: { title: 'Morgagnian cataract', url: `${ER}cases/146-Morgagnian-Cataract.htm` },
      title: 'Glare and fading vision',
      hook: '76-year-old woman · gradual blur, dazzled by headlights',
      story: 'A 76-year-old woman has found reading and watching TV gradually harder over two years. She has stopped driving at night because oncoming headlights dazzle her.',
      findings: ['Visual acuity 6/24, not better with pinhole', 'Dimmed red reflex', 'Slit lamp: yellow-brown clouding of the lens nucleus'],
      diagnosis: 'Age-related cataract',
      why: 'The proteins of the lens slowly change and clump, so it scatters and absorbs light instead of focusing it cleanly on the retina.',
      treatment: [
        'Brighter light and updated glasses help early on.',
        'When it affects daily life: cataract surgery (phacoemulsification) — the cloudy lens is broken up with ultrasound and replaced by a clear plastic intraocular lens, usually under local anaesthetic as a day case.',
      ],
      keys: ['lens', 'zonule', 'iris'],
    },
  ],
};
