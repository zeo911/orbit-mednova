/**
 * Heart model (?model=heart): the four chambers, the valves, the coronary vessels, the roots of the
 * great vessels and a schematic conduction system. Rules turn the atlas's mesh names into structure
 * keys; HEART_INFO holds the cards. The cards are written for first- and second-year students.
 */
import type { StructureInfo } from './data';
import type { Rule } from './nameMap';

const MY = 'muscles' as const;  // myocardium and chambers
const VA = 'organs' as const;   // valves
const CO = 'nerves' as const;   // conduction system
const CV = 'vessels' as const;  // coronary vessels
const GV = 'bones' as const;    // great vessels

export const HEART_RULES: Rule[] = [
  // ---- conduction system (drawn by tools/export_heart.py) ----
  [/sinoatrial node/, 'h-sanode', CO],
  [/atrioventricular node/, 'h-avnode', CO],
  [/internodal/, 'h-internodal', CO],
  [/bundle of his/, 'h-his', CO],
  [/right bundle branch/, 'h-rbb', CO],
  [/left bundle branch/, 'h-lbb', CO],
  [/purkinje/, 'h-purkinje', CO],

  // ---- valves (before the chambers: their names contain chamber names) ----
  [/semilunar leaflet of pulmonary valve/, 'h-pulmvalve', VA],
  [/coronary leaflet|non coronary leaflet/, 'h-aorticvalve', VA],
  [/leaflet of right atrioventricular valve/, 'h-tricuspid', VA],
  [/leaflet of left atrioventricular valve/, 'h-mitral', VA],

  // ---- chambers and muscle ----
  [/papillary muscle/, 'h-papillary', MY],
  [/^left atrium/, 'h-la', MY],
  [/^right atrium/, 'h-ra', MY],
  [/^left ventricle/, 'h-lv', MY],
  [/^right ventricle/, 'h-rv', MY],

  // ---- coronary vessels ----
  [/anterior interventricular artery|septal branches/, 'h-lad', CV],
  [/circumflex artery of heart/, 'h-cx', CV],
  [/^left coronary artery/, 'h-lca', CV],
  [/^right coronary artery|inferolateral branch of right coronary/, 'h-rca', CV],
  [/coronary sinus/, 'h-coronarysinus', CV],
  [/cardiac vein|vein of left ventricle/, 'h-cardiacveins', CV],

  // ---- great vessels ----
  [/aorta|aortic arch/, 'h-aorta', GV],
  [/pulmonary trunk|bifurcation of pulmonary trunk/, 'h-pulmtrunk', GV],
  [/pulmonary artery/, 'h-pulmarteries', GV],
  [/superior vena cava/, 'h-svc', GV],
  [/vena cava/, 'h-ivc', GV],
  [/pulmonary vein/, 'h-pulmveins', GV],
];

const s = (name: string, sys: string, desc: string, clin: string): StructureInfo => ({ name, sys, desc, clin });

export const HEART_INFO: Record<string, StructureInfo> = {
  // ---- chambers ----
  'h-ra': s('Right atrium', 'Chamber · deoxygenated blood',
    'Receives the superior and inferior venae cavae and the coronary sinus. Its smooth posterior part comes from the embryonic sinus venosus; the rough anterior part and the auricle carry pectinate muscles, and the crista terminalis divides the two. The fossa ovalis marks the closed foramen ovale on the septum.',
    'The sinoatrial node sits in its wall, so disease here causes sinus node problems. The atria contribute only about a fifth of ventricular filling at rest, which is why atrial fibrillation is tolerated until the rate rises.'),
  'h-la': s('Left atrium', 'Chamber · oxygenated blood',
    'Receives four pulmonary veins and opens into the left ventricle through the mitral valve. Mostly smooth-walled, with pectinate muscle only in its auricle.',
    'It lies in front of the oesophagus, so an enlarged left atrium (classically in mitral stenosis) shows on a barium swallow. Clots form in its auricle in atrial fibrillation and can travel to the brain.'),
  'h-rv': s('Right ventricle', 'Chamber · pulmonary pump',
    'Pumps into the pulmonary trunk. Its wall is about 3–5 mm thick, with coarse trabeculae carneae, three papillary muscles and the moderator band, which carries the right bundle branch to the anterior papillary muscle. The smooth outflow tract leads to the pulmonary valve.',
    'It is a volume pump against low resistance, so it copes poorly with a sudden rise in pulmonary pressure, as in a large pulmonary embolus.'),
  'h-lv': s('Left ventricle', 'Chamber · systemic pump',
    'Pumps into the aorta against systemic pressure, so its wall is about three times thicker than the right (roughly 8–12 mm). It has two large papillary muscles and forms the apex of the heart, in the fifth intercostal space in the midclavicular line.',
    'Its thick wall and high pressure make it the chamber most at risk when a coronary artery blocks. The apex beat moves down and out when it enlarges.'),
  'h-papillary': s('Papillary muscles', 'Myocardium',
    'Cone-shaped muscles that rise from the ventricular wall and pull on the chordae tendineae. They tighten just before the ventricle contracts and hold the atrioventricular valve cusps closed, instead of pulling them open.',
    'Rupture of a papillary muscle a few days after a heart attack causes sudden severe mitral regurgitation and pulmonary oedema.'),

  // ---- valves ----
  'h-tricuspid': s('Tricuspid valve', 'Right atrioventricular valve',
    'Three cusps — anterior, septal and posterior (inferior) — between the right atrium and ventricle, tethered by chordae tendineae to the papillary muscles. It closes at the start of ventricular contraction, making the first heart sound with the mitral valve.',
    'Heard at the lower left sternal border. Regurgitation here raises the jugular venous pressure and gives a pulsatile liver.'),
  'h-mitral': s('Mitral valve', 'Left atrioventricular valve',
    'Two cusps, anterior and posterior, between the left atrium and ventricle. The anterior cusp also forms part of the left ventricular outflow tract.',
    'Heard at the apex. Rheumatic fever narrows it, and a floppy (prolapsing) cusp is a common cause of a late systolic murmur with a click.'),
  'h-aorticvalve': s('Aortic valve', 'Semilunar valve',
    'Three semilunar cusps — right coronary, left coronary and non-coronary — at the start of the aorta. Behind each cusp is a sinus of Valsalva; the right and left coronary arteries arise from two of them. It closes when ventricular pressure falls below aortic pressure, and that closure fills the coronary arteries.',
    'A bicuspid valve from birth is the common reason for calcific stenosis before the age of 65. Severe stenosis gives angina, fainting and breathlessness.'),
  'h-pulmvalve': s('Pulmonary valve', 'Semilunar valve',
    'Three semilunar cusps — anterior, right and left — at the start of the pulmonary trunk. Closure of this valve and the aortic valve makes the second heart sound; the pulmonary cusp closes slightly later on breathing in, which splits the sound.',
    'Heard in the second left intercostal space. Pulmonary stenosis is part of the tetralogy of Fallot.'),

  // ---- conduction system ----
  'h-sanode': s('Sinoatrial (SA) node', 'Conduction system · pacemaker',
    'A group of pacemaker cells at the top of the crista terminalis, where the superior vena cava meets the right atrium. It has no stable resting potential: the funny current drifts it up to threshold about 60–100 times a minute, which makes it the pacemaker of the whole heart.',
    'Its artery comes from the right coronary artery in about 60 per cent of people, so an inferior heart attack can slow the rate. In sick sinus syndrome a pacemaker is needed.'),
  'h-internodal': s('Internodal pathways', 'Conduction system',
    'Preferential routes of atrial muscle that carry the impulse from the sinoatrial node to the atrioventricular node, with Bachmann’s bundle crossing to the left atrium. They are working muscle fibres, not insulated nerves.',
    'Atrial depolarisation spreading through them is the P wave on the ECG.'),
  'h-avnode': s('Atrioventricular (AV) node', 'Conduction system',
    'Lies in the floor of the right atrium at the apex of the triangle of Koch, between the coronary sinus, the septal tricuspid cusp and the tendon of Todaro. It conducts slowly, delaying the impulse by about 0.1 second so the atria can empty before the ventricles contract, and its long refractory period protects the ventricles from very fast atrial rates.',
    'This delay is the PR interval. Blocking the node with vagal manoeuvres or adenosine stops a re-entry tachycardia that uses it.'),
  'h-his': s('Bundle of His', 'Conduction system',
    'The only muscular bridge across the fibrous skeleton, from the atrioventricular node through the membranous septum to the top of the muscular interventricular septum, where it divides.',
    'If the atrioventricular node fails, a focus here paces the heart at about 40–60 beats a minute with narrow QRS complexes.'),
  'h-rbb': s('Right bundle branch', 'Conduction system',
    'A thin branch that runs down the right side of the interventricular septum and crosses in the moderator band to the anterior papillary muscle of the right ventricle.',
    'Being thin and supplied by one artery, it blocks easily: right bundle branch block widens the QRS and gives an RSR′ pattern in V1.'),
  'h-lbb': s('Left bundle branch', 'Conduction system',
    'Fans out on the left side of the septum into an anterior and a posterior fascicle, which reach the two papillary muscles of the left ventricle.',
    'Left bundle branch block usually means underlying heart disease, and it hides the ECG changes of a heart attack.'),
  'h-purkinje': s('Purkinje fibres', 'Conduction system',
    'Large, fast-conducting fibres that spread under the endocardium of both ventricles, carrying the impulse at about 2–4 metres a second. They depolarise the ventricle from the apex upwards, so blood is squeezed towards the outflow valves; this spread is the QRS complex.',
    'As a last resort they can pace the heart, but only at about 20–40 beats a minute with wide QRS complexes.'),

  // ---- coronary vessels ----
  'h-lca': s('Left coronary artery', 'Coronary artery',
    'Arises from the left aortic sinus and, after a short left main stem, divides into the anterior interventricular (left anterior descending) and circumflex arteries.',
    'Disease of the left main stem threatens most of the left ventricle and is usually treated with bypass surgery.'),
  'h-lad': s('Anterior interventricular artery (LAD)', 'Coronary artery',
    'Runs in the anterior interventricular groove to the apex, giving septal branches to the front two-thirds of the septum and a diagonal branch to the front wall of the left ventricle.',
    'The most commonly blocked artery. Occlusion causes an anterior heart attack with ST elevation in the chest leads, and it also supplies both bundle branches.'),
  'h-cx': s('Circumflex artery', 'Coronary artery',
    'Winds round the left side of the heart in the coronary sulcus, giving the left marginal branch to the side wall of the left ventricle.',
    'Occlusion causes a lateral heart attack, seen in leads I, aVL, V5 and V6.'),
  'h-rca': s('Right coronary artery', 'Coronary artery',
    'Arises from the right aortic sinus and runs in the right coronary sulcus, giving the right marginal branch and, in about 85 per cent of people, the posterior interventricular artery — a right-dominant circulation. It usually supplies both the sinoatrial and the atrioventricular node.',
    'An inferior heart attack (leads II, III and aVF) is usually its territory and often comes with a slow pulse or heart block.'),
  'h-coronarysinus': s('Coronary sinus', 'Cardiac vein',
    'The main vein of the heart, lying in the posterior coronary sulcus and draining into the right atrium between the inferior vena cava and the tricuspid valve. It receives the great, middle and small cardiac veins.',
    'Used as a route for pacing the left ventricle in cardiac resynchronisation therapy.'),
  'h-cardiacveins': s('Cardiac veins', 'Cardiac veins',
    'The great cardiac vein runs with the anterior interventricular artery, the middle cardiac vein with the posterior one, and both end in the coronary sinus. Small anterior cardiac veins drain straight into the right atrium.',
    'Because veins run with the arteries, a vein graft can be placed alongside a blocked artery without disturbing drainage.'),

  // ---- great vessels ----
  'h-aorta': s('Aorta', 'Great vessel · systemic',
    'Leaves the left ventricle through the aortic valve. Its ascending part gives the coronary arteries, the arch gives the brachiocephalic trunk, the left common carotid and the left subclavian arteries, and it continues as the thoracic aorta.',
    'The arch is a common site for an aneurysm or a tear (dissection), which gives tearing chest pain spreading to the back.'),
  'h-pulmtrunk': s('Pulmonary trunk', 'Great vessel · pulmonary',
    'Carries deoxygenated blood from the right ventricle and divides, below the arch of the aorta, into the right and left pulmonary arteries. The ligamentum arteriosum joins it to the arch.',
    'A saddle embolus caught at this division blocks both lungs and can be fatal in minutes.'),
  'h-pulmarteries': s('Pulmonary arteries', 'Great vessel · pulmonary',
    'The right artery is longer and passes behind the ascending aorta and superior vena cava; the left is shorter and arches over the left main bronchus. They are the only arteries in the adult that carry deoxygenated blood.',
    'They are shown blue here to follow the usual teaching colours, not their anatomical appearance.'),
  'h-svc': s('Superior vena cava', 'Great vessel · systemic veins',
    'Formed behind the first right costal cartilage by the two brachiocephalic veins, and drains the head, neck, upper limbs and chest wall into the right atrium.',
    'A tumour in the right upper lobe can compress it: the face and arms swell and the neck veins fill.'),
  'h-ivc': s('Inferior vena cava', 'Great vessel · systemic veins',
    'Pierces the diaphragm at the level of the eighth thoracic vertebra and opens into the lowest part of the right atrium, guarded by a rudimentary valve.',
    'Its opening is used to reach the heart for catheters and pacing leads from the groin.'),
  'h-pulmveins': s('Pulmonary veins', 'Great vessel · pulmonary',
    'Two from each lung carry oxygenated blood to the left atrium, and they are the only veins in the adult that do so.',
    'Abnormal electrical activity in the muscle sleeves around their openings starts most atrial fibrillation, which is why they are the target of ablation.'),
};

/** Teaching colours: red where the blood is oxygenated, blue where it is not. */
const COLOURS: [RegExp, number][] = [
  [/^h-(ra|rv)$/, 0xa04b4b],
  [/^h-(la|lv)$/, 0xb8433b],
  [/^h-papillary/, 0x9e3f38],
  [/^h-(tricuspid|mitral|aorticvalve|pulmvalve)/, 0xeae3d2],
  [/^h-(sanode|avnode)/, 0xf0c419],
  [/^h-(internodal|his|rbb|lbb|purkinje)/, 0xe0b400],
  [/^h-(lca|lad|cx|rca)/, 0xc8322a],
  [/^h-(coronarysinus|cardiacveins)/, 0x2f6fc4],
  [/^h-(aorta|pulmveins)/, 0xc8322a],
  [/^h-(pulmtrunk|pulmarteries|svc|ivc)/, 0x2f6fc4],
];

export const HEART_LOOK: Record<string, { color?: number; opacity?: number }> = Object.fromEntries(
  Object.keys(HEART_INFO).flatMap((k) => {
    const c = COLOURS.find(([re]) => re.test(k));
    return c ? [[k, { color: c[1] }]] : [];
  }),
);
