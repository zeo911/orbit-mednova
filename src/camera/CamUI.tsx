/**
 * Camera-mode pieces outside the 3D canvas: the video backdrop, the "See it in your room"
 * card offered on phones, and the "Bring it in front of me" button.
 */
import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { MODEL } from '../models';
import { detectAR, launchAR } from '../ar/xr';
import { LINK_QUERY } from '../deepLink';
import { canUseCamera, isCoarse, recenter, startCamera } from './camera';

/** The camera picture, behind the transparent 3D canvas. */
export function CamFeed() {
  return <video id="cam-feed" className="cam-feed" playsInline muted autoPlay aria-hidden="true" />;
}

export function CamPrompt() {
  const open = useStore((s) => s.camPrompt);
  const rig = useStore((s) => s.rig);
  const [ar, setAr] = useState(false);

  // Offer the camera on phones once the model is ready (not when a #quiz / #ar or search link was followed).
  useEffect(() => {
    if (!rig || !isCoarse() || !canUseCamera() || location.hash || LINK_QUERY) return;
    detectAR().then((s) => setAr(s.webxr));
    const t = setTimeout(() => { if (!useStore.getState().camOn) useStore.setState({ camPrompt: true }); }, 700);
    return () => clearTimeout(t);
  }, [rig]);

  if (!open) return null;
  const close = () => useStore.setState({ camPrompt: false });
  return (
    <div className="cam-prompt glass" role="dialog" aria-label="Open camera">
      <b>See it in your room</b>
      <p>Open your camera and the {MODEL.title.toLowerCase()} appears in front of you. Move your phone to look around it, drag to turn it, pinch to resize.</p>
      <div className="row2">
        <button className="btn primary" onClick={startCamera}>Open camera</button>
        {ar && <button className="btn" onClick={() => { close(); launchAR(); }}>Place on a table (AR)</button>}
        <button className="btn" onClick={close}>Not now</button>
      </div>
    </div>
  );
}

export function RecenterButton() {
  const gyro = useStore((s) => s.gyro);
  const panel = useStore((s) => s.panel); // a phone sheet is open: keep out of its way
  if (!gyro || panel) return null;
  return <button className="btn cam-recenter" onClick={recenter}>Bring it in front of me</button>;
}
