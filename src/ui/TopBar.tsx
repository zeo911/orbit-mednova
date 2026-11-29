import { useStore, type ViewName } from '../store';
import { startQuiz, stopQuiz } from '../quiz';
import { launchAR } from '../ar/xr';
import { MODEL, MODELS, modelHref } from '../models';

const VIEWS: [ViewName, string][] = [['front', 'Front'], ['side', 'Side'], ['back', 'Back'], ['top', 'Top']];

/** Head & Neck | Eye — each model is its own page (?model=…). */
function ModelSwitch() {
  return (
    <nav className="models" aria-label="Anatomy model">
      {MODELS.map((m) => (
        <a key={m.id} href={modelHref(m)} aria-current={m.id === MODEL.id ? 'page' : undefined}>{m.short}</a>
      ))}
    </nav>
  );
}

export function TopBar() {
  const rig = useStore((s) => s.rig);
  const autoRotate = useStore((s) => s.autoRotate);
  const setAutoRotate = useStore((s) => s.setAutoRotate);
  const goToView = useStore((s) => s.goToView);
  const reset = useStore((s) => s.reset);
  const setPanel = useStore((s) => s.setPanel);
  const panel = useStore((s) => s.panel);
  const quizActive = useStore((s) => s.quiz.active);
  const actions = (
    <>
      <button className="accent" onClick={() => (quizActive ? stopQuiz() : startQuiz())} disabled={!rig}>
        {quizActive ? 'End quiz' : 'Quiz'}
      </button>
      <button className="accent" onClick={launchAR} disabled={!rig}>View in AR</button>
    </>
  );

  return (
    <header className="topbar glass">
      <a className="brand" href={`${import.meta.env.BASE_URL}index.html`}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={28} height={28} />
        <span>Orbit <b>MedNova</b></span>
      </a>
      <h1>{MODEL.title} <small>{MODEL.subtitle}</small></h1>
      <ModelSwitch />

      <nav className="views" aria-label="Camera views">
        {VIEWS.map(([v, label]) => (
          <button key={v} onClick={() => goToView(v)}>{label}</button>
        ))}
        <label className="chk">
          <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} /> Auto-rotate
        </label>
        <button onClick={reset}>Reset</button>
        {actions}
      </nav>

      {rig && (
        <span className={`badge ${rig.source}`} title={rig.source === 'glb' ? `Loaded from public/models/${MODEL.file}` : 'No GLB found in public/models — showing the built-in model'}>
          {rig.source === 'glb' ? 'Real anatomy model' : 'Built-in model'}
        </span>
      )}

      <div className="mob">
        <ModelSwitch />
        {actions}
        <button onClick={() => setPanel(panel === 'left' ? null : 'left')}>Layers</button>
        <button onClick={() => setPanel(panel === 'right' ? null : 'right')}>Info</button>
      </div>
    </header>
  );
}
