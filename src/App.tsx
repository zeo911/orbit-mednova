import { useEffect, useState } from 'react';
import { MODEL } from './models';
import { loadRig } from './anatomy/loadRig';
import { useStore } from './store';
import { Viewer } from './viewer/Viewer';
import { TopBar } from './ui/TopBar';
import { LeftPanel } from './ui/LeftPanel';
import { InfoPanel } from './ui/InfoPanel';
import { Tooltip } from './ui/Tooltip';
import { QuizBar, Toast } from './ui/QuizBar';
import { ArOverlay } from './ar/ArOverlay';
import { ArDialog } from './ar/ArDialog';
import { detectAR } from './ar/xr';
import { startQuiz } from './quiz';
import { openSearchLink } from './deepLink';
import { CamFeed, CamPrompt, RecenterButton } from './camera/CamUI';
import { ErpPanel } from './ui/ErpPanel';

export default function App() {
  const rig = useStore((s) => s.rig);
  const progress = useStore((s) => s.loadProgress);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    document.title = `${MODEL.title} — Orbit MedNova`;
    loadRig((p) => useStore.getState().setLoadProgress(p)).catch((e: Error) => {
      console.error(e);
      if (alive) setError(e.message);
      return null;
    }).then((r) => {
      if (!r) return;
      if (!alive) return;
      useStore.getState().setRig(r);
      openSearchLink();
      // Deep links kept from the old site: #quiz starts the quiz, #ar offers AR.
      if (location.hash === '#quiz') setTimeout(startQuiz, 400);
      if (location.hash === '#ar') {
        detectAR().then((s) => {
          if (s.webxr || s.quickLook) useStore.getState().showToast('Tap “View in AR” to start.', 2500);
          else useStore.getState().setArDialog(true);
        });
      }
    });
    return () => { alive = false; };
  }, []);

  return (
    <div className="app">
      <CamFeed />
      <Viewer />
      <TopBar />
      <LeftPanel />
      <InfoPanel />
      {MODEL.beat && <ErpPanel />}
      <Tooltip />
      <QuizBar />
      <Toast />
      <ArOverlay />
      <ArDialog />
      <CamPrompt />
      <RecenterButton />
      {!rig && (
        <div className="loader">
          {error ? (
            <p>Could not load the {MODEL.title} model. {error}</p>
          ) : (
            <>
              <div className="spinner" />
              <p>Loading model{progress > 0 ? ` · ${Math.round(progress * 100)}%` : '…'}</p>
            </>
          )}
        </div>
      )}
      <p className="disclaimer">
        For education only — not for diagnosis or clinical decisions.
        {rig?.source === 'glb' && (
          <>
            {' · '}3D model:{' '}
            <a href="https://github.com/Z-Anatomy/The-blend" target="_blank" rel="noreferrer">Z-Anatomy</a> (
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>), based on{' '}
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a> © DBCLS (CC BY-SA 2.1 JP)
          </>
        )}
      </p>
    </div>
  );
}
