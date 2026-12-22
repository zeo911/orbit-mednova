import { useId, useState } from 'react';
import { infoOf } from '../anatomy/data';
import type { Clinic, ClinicCase, ExamStep } from '../anatomy/eyeClinic';
import { CASE_SCENES, type Stage, type Vis, type Vision } from '../clinic/caseScenes';
import { useStore } from '../store';

/** Buttons that show a structure on the model (only those the model actually has). */
export function Parts({ keys }: { keys: string[] }) {
  const rig = useStore((s) => s.rig);
  const select = useStore((s) => s.select);
  const selected = useStore((s) => s.selected);
  const have = keys.filter((k) => rig?.byKey.has(k));
  if (!have.length) return null;
  return (
    <div className="parts">
      <span>Show on model:</span>
      {have.map((k) => (
        <button key={k} className={k === selected ? 'sel' : ''} onClick={() => select(k, true)}>{infoOf(k).name}</button>
      ))}
    </div>
  );
}

/* ---------- "what the patient sees": two small visual fields ---------- */

function Scene({ dx = 0, op = 1 }: { dx?: number; op?: number }) {
  return (
    <g opacity={op} transform={`translate(${dx} 0)`}>
      <rect x={-30} y={4} width={60} height={30} fill="#8fd0f5" />
      <rect x={-30} y={34} width={60} height={30} fill="#86c06a" />
      <circle cx={13} cy={-14 + 26} r={5} fill="#ffd23c" />
      <rect x={-14} y={22} width={14} height={14} fill="#c0533a" />
      <path d="M -17 22 L -7 13 L 3 22 Z" fill="#7a2f22" />
      <rect x={6} y={26} width={3} height={10} fill="#6b4a2b" />
      <circle cx={7.5} cy={24} r={6} fill="#3f8f3a" />
    </g>
  );
}

function Eye({ kind, side, cx }: { kind: Vis; side: 'left' | 'right'; cx: number }) {
  const id = useId().replace(/:/g, '');
  const outer = side === 'left' ? -1 : 1; // temporal half is on the outside
  return (
    <g transform={`translate(${cx} 0)`}>
      <clipPath id={id}><circle cx={0} cy={34} r={27} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform="translate(0 0)" filter={kind === 'haze' || kind === 'brown' ? 'url(#vf-blur)' : undefined}><Scene /></g>
        {kind === 'double' && <Scene dx={7} op={0.45} />}
        {kind === 'haze' && <rect x={-30} y={4} width={60} height={60} fill="#fff" opacity={0.55} />}
        {kind === 'brown' && <rect x={-30} y={4} width={60} height={60} fill="#8a6326" opacity={0.5} />}
        {kind === 'lowerDark' && <path d="M -30 64 L -30 40 Q -15 33 0 40 T 30 38 L 30 64 Z" fill="#141414" opacity={0.92} />}
        {kind === 'dark' && <rect x={-30} y={4} width={60} height={60} fill="#141414" opacity={0.93} />}
        {kind === 'temporal' && <rect x={outer < 0 ? -30 : 0} y={4} width={30} height={60} fill="#141414" opacity={0.93} />}
      </g>
      <circle cx={0} cy={34} r={27} fill="none" stroke="#16202e" strokeOpacity={0.25} />
      <text x={0} y={74} textAnchor="middle" fontSize={9} fontWeight={700} fill="#5b6675">{side === 'left' ? 'Left eye' : 'Right eye'}</text>
    </g>
  );
}

function VisionView({ v }: { v: Vision }) {
  return (
    <div className="vision">
      <svg viewBox="0 0 150 80" role="img" aria-label={`What the patient sees: ${v.note}`}>
        <defs><filter id="vf-blur"><feGaussianBlur stdDeviation="1.6" /></filter></defs>
        <Eye kind={v.left} side="left" cx={40} />
        <Eye kind={v.right} side="right" cx={110} />
      </svg>
      <p>{v.note}</p>
    </div>
  );
}

/* ---------- 3D stepper ---------- */

function Stepper({ id }: { id: string }) {
  const view = useStore((s) => s.caseView);
  const setCaseView = useStore((s) => s.setCaseView);
  const scene = CASE_SCENES[id];
  if (!scene) return null;
  const cur: Stage | null = view?.id === id ? view.stage : null;
  const spec = cur ? scene[cur] : null;
  const btn = (stage: Stage | null, label: string) => (
    <button aria-pressed={cur === stage} onClick={() => setCaseView(stage ? { id, stage } : null)}>{label}</button>
  );
  return (
    <div className="stepper">
      <h5>See it in 3D</h5>
      <div className="seg">
        {btn(null, 'Healthy')}
        {btn('disease', 'Disease')}
        {btn('treatment', 'Treatment')}
      </div>
      {spec && (
        <>
          <ul className="shows">{spec.shows.map((s) => <li key={s}>{s}</li>)}</ul>
          <h5>What the patient sees</h5>
          <VisionView v={spec.vision} />
        </>
      )}
    </div>
  );
}

/* ---------- cards ---------- */

function Exam({ e }: { e: ExamStep }) {
  return (
    <details className="card">
      <summary>{e.title}</summary>
      <p><b>How:</b> {e.how}</p>
      <p><b>What it tells you:</b> {e.tells}</p>
      <Parts keys={e.keys} />
    </details>
  );
}

function Case({ c }: { c: ClinicCase }) {
  const [shown, setShown] = useState(false);
  const active = useStore((s) => s.caseView?.id === c.id);
  const setCaseView = useStore((s) => s.setCaseView);
  return (
    <details className={`card case ${active ? 'active' : ''}`} onToggle={(ev) => {
      if (!(ev.currentTarget as HTMLDetailsElement).open) {
        setShown(false);
        if (useStore.getState().caseView?.id === c.id) setCaseView(null);
      }
    }}>
      <summary>{c.title}<small>{c.hook}</small></summary>
      <h5>History</h5>
      <p>{c.story}</p>
      <h5>Examination</h5>
      <ul>{c.findings.map((f) => <li key={f}>{f}</li>)}</ul>
      <Stepper id={c.id} />
      {!shown ? (
        <button className="btn wide" onClick={() => setShown(true)}>What is the diagnosis? — reveal</button>
      ) : (
        <>
          <h5>Diagnosis</h5>
          <p className="dx">{c.diagnosis}</p>
          <h5>Discussion</h5>
          <p>{c.why}</p>
          <h5>Treatment</h5>
          <ul>{c.treatment.map((t) => <li key={t}>{t}</li>)}</ul>
          <Parts keys={c.keys} />
          {c.ref && (
            <p className="ref">Related real case: <a href={c.ref.url} target="_blank" rel="noreferrer">{c.ref.title}</a> (EyeRounds)</p>
          )}
        </>
      )}
    </details>
  );
}

export function ClinicTab({ clinic }: { clinic: Clinic }) {
  return (
    <div className="pane clinic">
      <h4>How to examine the eye</h4>
      {clinic.exams.map((e) => <Exam key={e.title} e={e} />)}
      <h4>Clinical cases</h4>
      <p className="note">Read the history and examination, use “See it in 3D” to watch the disease and its treatment on the model, decide what you think, then reveal the answer.</p>
      {clinic.cases.map((c) => <Case key={c.id} c={c} />)}
      {clinic.library && (
        <p className="note">More real cases: <a href={clinic.library.url} target="_blank" rel="noreferrer">{clinic.library.title}</a></p>
      )}
      <p className="note">Teaching examples only — follow local clinical guidelines for real patients.</p>
    </div>
  );
}
