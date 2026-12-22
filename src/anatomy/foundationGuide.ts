/**
 * "Topics" tab of the foundation model: the general-anatomy topics of first year, in teaching order,
 * each linked to the model. `keys` are structure keys (see foundationInfo.ts).
 */
export type PlaneId = 'median' | 'paramedian' | 'coronal' | 'transverse';

export const PLANES: Record<PlaneId, { label: string; color: string; note: string }> = {
  median: { label: 'Median (midsagittal) plane', color: '#e2483c', note: 'Vertical, through the midline: equal right and left halves.' },
  paramedian: { label: 'Paramedian (sagittal) plane', color: '#e0b400', note: 'Parallel to the median plane: unequal right and left parts.' },
  coronal: { label: 'Coronal (frontal) plane', color: '#4f6fe0', note: 'Vertical, at a right angle to the median plane: front and back parts.' },
  transverse: { label: 'Transverse (horizontal) plane', color: '#2fae66', note: 'At a right angle to the other planes: upper and lower parts.' },
};
export const PLANE_IDS = Object.keys(PLANES) as PlaneId[];

export interface TopicGroup { label: string; text: string; keys?: string[] }
export interface Topic { title: string; hook: string; intro?: string; planes?: boolean; groups: TopicGroup[] }

export const FOUNDATION_TOPICS: Topic[] = [
  {
    title: '1. Position, planes and movements', hook: 'The language of anatomy', planes: true,
    intro: 'The model stands in the anatomical position: upright, face and palms forwards, arms by the sides, legs together. Every term assumes this position.',
    groups: [
      { label: 'Terms of position', text: 'Anterior/posterior: nearer the front/back. Superior/inferior: nearer the head/feet. Medial/lateral: nearer to/further from the midline. Proximal/distal: nearer to/further from the root of a limb. Superficial/deep: nearer to/further from the skin.' },
      { label: 'Medial and lateral', text: 'In the forearm the radius is lateral. In the leg the tibia is medial.', keys: ['f-radius', 'f-ulna', 'f-tibia', 'f-fibula'] },
      { label: 'Movements', text: 'Flexion bends, extension straightens. Abduction moves away from the median plane, adduction towards it. Rotation turns a part around its long axis. Circumduction combines flexion, abduction, extension and adduction.', keys: ['f-shoulder', 'f-hip', 'f-elbow'] },
    ],
  },
  {
    title: '2. Layers of the body', hook: 'From skin to bone',
    intro: 'From outside in: skin, superficial fascia, deep fascia, muscles, bones. This model shows the two deepest layers; switch Muscles on in the Layers tab to see them over the bones.',
    groups: [
      { label: 'Muscle over bone', text: 'In the thigh the muscles surround the femur, and deep fascia divides them into compartments.', keys: ['f-sartorius', 'f-rectusfemoris', 'f-femur'] },
    ],
  },
  {
    title: '3. Skeletal system', hook: 'Parts, types and growth of bones',
    groups: [
      { label: 'Axial skeleton', text: 'Skull, vertebral column, ribs and sternum (gold on the model).', keys: ['f-skull', 'f-thoracic', 'f-ribs-true', 'f-sternum'] },
      { label: 'Upper limb', text: 'Pectoral girdle, arm, forearm and hand: 8 carpals, 5 metacarpals, 14 phalanges.', keys: ['f-clavicle', 'f-scapula', 'f-humerus', 'f-radius', 'f-ulna', 'f-carpals', 'f-metacarpals', 'f-phalanges-hand'] },
      { label: 'Lower limb', text: 'Pelvic girdle, thigh, leg and foot: 7 tarsals, 5 metatarsals, 14 phalanges.', keys: ['f-hipbone', 'f-femur', 'f-patella', 'f-tibia', 'f-fibula', 'f-tarsals', 'f-metatarsals', 'f-phalanges-foot'] },
      { label: 'Types by shape', text: 'Long: humerus. Short: carpals and tarsals. Flat: scapula. Irregular: vertebrae. Pneumatic (air-filled): maxilla, in the skull. Sesamoid (inside a tendon): patella.', keys: ['f-humerus', 'f-tarsals', 'f-scapula', 'f-lumbar', 'f-skull', 'f-patella'] },
      { label: 'Growing end and nutrient artery', text: 'The nutrient artery points away from the growing end: “to the elbow I go, from the knee I flee”. The growing ends are at the shoulder, wrist and knee.', keys: ['f-humerus', 'f-radius', 'f-femur', 'f-tibia'] },
    ],
  },
  {
    title: '4. Vertebral column', hook: '33 vertebrae, 5 regions, 4 curves',
    groups: [
      { label: 'Regions', text: '7 cervical, 12 thoracic, 5 lumbar, 5 sacral (fused) and 4 coccygeal vertebrae. Use the Side view to see the curves.', keys: ['f-cervical', 'f-thoracic', 'f-lumbar', 'f-sacrum', 'f-coccyx'] },
      { label: 'Primary curves', text: 'Thoracic and sacral: they remain from the C-shape of the fetus.', keys: ['f-thoracic', 'f-sacrum'] },
      { label: 'Secondary curves', text: 'Cervical (holding up the head) and lumbar (standing and walking).', keys: ['f-cervical', 'f-lumbar'] },
      { label: 'Tell them apart', text: 'Foramen transversarium: cervical. Rib facets: thoracic. Neither, with a large body: lumbar.', keys: ['f-cervical', 'f-thoracic', 'f-lumbar'] },
    ],
  },
  {
    title: '5. Joints', hook: 'Fibrous, cartilaginous, synovial',
    intro: 'Joints are classed by what lies between the bones. On the model, fibrous joints are purple, cartilaginous joints blue and synovial joints green.',
    groups: [
      { label: 'Fibrous', text: 'Sutures of the skull, gomphosis (teeth) and syndesmosis.', keys: ['f-skull', 'f-teeth', 'f-syndesmosis'] },
      { label: 'Primary cartilaginous', text: 'Hyaline cartilage, no movement. The main example is the growth plate, which has turned to bone in this adult skeleton. The first rib’s joint with the sternum remains.', keys: ['f-costal'] },
      { label: 'Secondary cartilaginous', text: 'Fibrocartilage that stays for life, slight movement.', keys: ['f-disc', 'f-symphysis'] },
      { label: 'Synovial, plane', text: 'Flat surfaces that glide.', keys: ['f-intercarpal', 'f-intertarsal'] },
      { label: 'Synovial, uniaxial', text: 'Hinge (elbow), pivot (radioulnar) and condylar (knee).', keys: ['f-elbow', 'f-radioulnar', 'f-knee'] },
      { label: 'Synovial, biaxial', text: 'Ellipsoid (wrist) and saddle (base of the thumb).', keys: ['f-wrist', 'f-trapezium'] },
      { label: 'Synovial, polyaxial', text: 'Ball and socket: hip and shoulder.', keys: ['f-hip', 'f-shoulder'] },
      { label: 'Inside a joint', text: 'Some synovial joints contain cartilage or ligaments.', keys: ['f-menisci', 'f-cruciate'] },
    ],
  },
  {
    title: '6. Muscular system', hook: 'Fibre patterns and roles',
    groups: [
      { label: 'Parallel', text: 'Long fibres: more range, less power.', keys: ['f-sartorius'] },
      { label: 'Unipennate', text: 'Fibres join the tendon from one side.', keys: ['f-fpl', 'f-palmarint'] },
      { label: 'Bipennate', text: 'Fibres join a central tendon from both sides.', keys: ['f-rectusfemoris', 'f-dorsalint'] },
      { label: 'Multipennate', text: 'Many bipennate units together: more power, less range.', keys: ['f-deltoid', 'f-subscapularis'] },
      { label: 'Prime mover and antagonist', text: 'In elbow flexion brachialis is the prime mover and triceps the antagonist.', keys: ['f-brachialis', 'f-triceps'] },
      { label: 'Fixator', text: 'Steadies one attachment so that the other can move.', keys: ['f-scapfix', 'f-deltoid'] },
      { label: 'Synergist', text: 'Prevents an unwanted movement at a joint in between.', keys: ['f-wristext'] },
    ],
  },
  {
    title: '7. Lymphatic system', hook: 'Vessels, nodes, ducts and spleen',
    intro: 'Lymph vessels return extra tissue fluid to the veins through lymph nodes. The model has the nodes and lymphoid organs, but not the vessels or ducts.',
    groups: [
      { label: 'Lymph nodes', text: 'Main groups that can be felt: neck, axilla and groin.', keys: ['f-ln-cervical', 'f-ln-axillary', 'f-ln-inguinal', 'f-ln-popliteal'] },
      { label: 'Ducts', text: 'The right lymphatic duct drains the right upper quadrant of the body. The thoracic duct drains the rest: it starts at the cisterna chyli and ends where the left subclavian and internal jugular veins meet.', keys: ['f-ln-abdominal', 'f-ln-thoracic'] },
      { label: 'Lymphoid organs', text: 'Spleen, thymus and tonsils.', keys: ['f-spleen', 'f-thymus', 'f-tonsil'] },
    ],
  },
];
