import { infoOf } from '../anatomy/data';
import { skipQuiz, stopQuiz } from '../quiz';
import { useStore } from '../store';

export function QuizBar() {
  const q = useStore((s) => s.quiz);
  if (!q.active) return null;
  const answered = Math.max(0, q.round - 1);
  return (
    <div className={`quizbar glass ${q.feedback ?? ''}`} role="status">
      <div>
        <p className="eyebrow">Find the</p>
        <b className="target">{q.target ? infoOf(q.target).name : '…'}</b>
      </div>
      <span className="score">{q.score} / {answered} · Q{q.round}/{q.total}</span>
      <button className="btn" onClick={skipQuiz} disabled={!q.target}>Skip</button>
      <button className="btn" onClick={stopQuiz}>End</button>
    </div>
  );
}

export function Toast() {
  const t = useStore((s) => s.toast);
  return <div className={`toast ${t ? 'show' : ''}`} aria-live="polite">{t?.msg}</div>;
}
