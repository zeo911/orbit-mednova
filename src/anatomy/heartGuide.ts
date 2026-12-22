/**
 * "Cycle" tab of the heart model: the cardiac cycle, the conduction system, the coronary supply
 * and the valves, each linked to the model. `keys` are structure keys (see heartInfo.ts).
 */
import type { Topic } from './foundationGuide';

export const HEART_TOPICS: Topic[] = [
  {
    title: '1. One heartbeat', hook: 'What happens in 0.8 seconds',
    intro: 'At 75 beats a minute one cycle lasts about 0.8 s: atrial contraction 0.1 s, ventricular contraction 0.3 s, then 0.4 s when the whole heart is relaxed. Watch the strip below the model as it beats.',
    groups: [
      { label: 'Atrial systole', text: 'The P wave is followed by atrial contraction, which tops up the ventricles. At rest it adds only about 20 per cent of the filling; during exercise it matters much more.', keys: ['h-ra', 'h-la'] },
      { label: 'Ventricular systole', text: 'The QRS complex starts ventricular contraction. Pressure rises with every valve shut (isovolumetric contraction), the semilunar valves then open and blood is ejected. The first heart sound is the atrioventricular valves closing, the second the semilunar valves.', keys: ['h-lv', 'h-rv', 'h-aorticvalve', 'h-pulmvalve'] },
      { label: 'Diastole', text: 'The T wave is ventricular repolarisation. The ventricles relax, pressure falls below the atria, the atrioventricular valves open and filling begins again. The coronary arteries fill now, not during systole.', keys: ['h-mitral', 'h-tricuspid', 'h-lca'] },
    ],
  },
  {
    title: '2. Conduction and the ECG', hook: 'Where each wave comes from',
    intro: 'The impulse starts in the sinoatrial node and must pass the atrioventricular node, the only electrical bridge between atria and ventricles.',
    groups: [
      { label: 'P wave', text: 'The sinoatrial node fires and the atria depolarise through the internodal pathways.', keys: ['h-sanode', 'h-internodal'] },
      { label: 'PR interval', text: 'The slow atrioventricular node holds the impulse for about 0.1 s, so the atria can empty before the ventricles contract. The normal PR interval is 0.12–0.20 s.', keys: ['h-avnode'] },
      { label: 'QRS complex', text: 'The bundle of His, the two bundle branches and the Purkinje fibres spread the impulse through both ventricles in under 0.12 s, from the apex upwards.', keys: ['h-his', 'h-rbb', 'h-lbb', 'h-purkinje'] },
      { label: 'Pacemakers in order', text: 'Sinoatrial node 60–100 a minute, atrioventricular junction 40–60, ventricular (Purkinje) 20–40. The fastest one sets the rate; the others take over only if it fails.', keys: ['h-sanode', 'h-avnode', 'h-purkinje'] },
    ],
  },
  {
    title: '3. Refractory periods', hook: 'Why the heart cannot cramp',
    intro: 'Use the premature beat slider under the traces. Slide it early and the stimulus falls inside the effective refractory period, so nothing happens; a little later it gives a weak, slowly conducted beat; later still, a normal one.',
    groups: [
      { label: 'Effective refractory period', text: 'From the upstroke until the cell has repolarised to about −50 mV, the fast sodium channels are inactivated and no propagated beat can be started. In ventricular muscle this lasts roughly 250 ms, almost the whole contraction, so skeletal-muscle style tetanus is impossible and the ventricle always has time to fill.', keys: ['h-lv'] },
      { label: 'Relative refractory period', text: 'A short window near the end of repolarisation in which a stronger than usual stimulus does start a beat, but a weak and slowly conducted one. A stimulus landing here (on the T wave) can set off a dangerous rhythm.', keys: ['h-rv'] },
      { label: 'Atria versus ventricles', text: 'The atrial action potential and its refractory period are much shorter, which is why the atria can fibrillate at 400–600 a minute while the atrioventricular node, with the longest refractory period of all, protects the ventricles.', keys: ['h-ra', 'h-avnode'] },
    ],
  },
  {
    title: '4. Coronary supply', hook: 'Which artery feeds what',
    groups: [
      { label: 'Left side', text: 'The left main stem divides into the anterior interventricular (LAD) artery, which supplies the front wall, the apex and the front two-thirds of the septum, and the circumflex artery, which supplies the side wall.', keys: ['h-lca', 'h-lad', 'h-cx'] },
      { label: 'Right side', text: 'The right coronary artery supplies the right chambers, the back of the septum in most people, and usually both the sinoatrial and the atrioventricular node.', keys: ['h-rca'] },
      { label: 'Venous drainage', text: 'The great, middle and small cardiac veins empty into the coronary sinus, which opens into the right atrium.', keys: ['h-cardiacveins', 'h-coronarysinus'] },
    ],
  },
];
