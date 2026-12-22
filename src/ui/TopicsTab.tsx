import { PLANES, PLANE_IDS, type Topic } from '../anatomy/foundationGuide';
import { useStore } from '../store';
import { MODEL } from '../models';
import { Parts } from './ClinicTab';

/** Switches for the anatomical planes. */
export function PlaneToggles({ notes = false }: { notes?: boolean }) {
  const planes = useStore((s) => s.planes);
  const toggle = useStore((s) => s.togglePlane);
  return (
    <div className="planes">
      <h4>Anatomical planes</h4>
      {PLANE_IDS.map((id) => (
        <div key={id} className="layer">
          <label>
            <span className="dot" style={{ background: PLANES[id].color }} />
            {PLANES[id].label}
            <span className="switch">
              <input type="checkbox" checked={planes.includes(id)} onChange={() => toggle(id)} />
              <span />
            </span>
          </label>
          {notes && <p>{PLANES[id].note}</p>}
        </div>
      ))}
    </div>
  );
}

function TopicCard({ t }: { t: Topic }) {
  return (
    <details className="card">
      <summary>{t.title}<small>{t.hook}</small></summary>
      {t.intro && <p>{t.intro}</p>}
      {t.planes && <PlaneToggles notes />}
      {t.groups.map((g) => (
        <div key={g.label} className="topic">
          <h5>{g.label}</h5>
          <p>{g.text}</p>
          {g.keys && <Parts keys={g.keys} />}
        </div>
      ))}
    </details>
  );
}

export function TopicsTab({ topics }: { topics: Topic[] }) {
  return (
    <div className="pane clinic">
      <h4>{MODEL.topicsLabel ? `${MODEL.topicsLabel}: what to look at` : 'First-year topics'}</h4>
      <p className="note">{MODEL.beat
        ? 'Open a topic and use its buttons to find each structure on the model. The strip below the heart shows where the beat is in the cycle.'
        : 'Open a topic and use its buttons to find each structure on the model. Muscles and lymph nodes are hidden until you pick one or switch them on in the Layers tab.'}</p>
      {topics.map((t) => <TopicCard key={t.title} t={t} />)}
    </div>
  );
}
