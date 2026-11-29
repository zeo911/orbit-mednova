/**
 * Shown when this device can't do AR (e.g. a desktop computer): how to open the page on a phone,
 * with a QR code of the current address.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useStore } from '../store';

function qrSvg(text: string) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

export function ArDialog() {
  const open = useStore((s) => s.arDialog);
  const setOpen = useStore((s) => s.setArDialog);
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  const url = typeof location !== 'undefined' ? location.href.split('#')[0] : '';
  const host = typeof location !== 'undefined' ? location.hostname : '';
  const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const https = typeof location !== 'undefined' && location.protocol === 'https:';
  const svg = useMemo(() => (url ? qrSvg(url) : ''), [url]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.download = 'orbit-head-neck-qr.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <dialog ref={ref} className="ar-dialog glass" onClose={() => setOpen(false)}>
      <button className="close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
      <p className="eyebrow">Augmented reality</p>
      <h2>Open this page on your phone</h2>
      <p>AR places the model on a real table through your phone’s camera. It works on:</p>
      <ul>
        <li><b>Android</b> — Chrome, on phones with Google Play Services for AR</li>
        <li><b>iPhone / iPad</b> — Safari (opens Apple’s AR viewer)</li>
        <li><b>Meta Quest</b> — the Quest browser</li>
      </ul>
      <div className="qr-row">
        <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <div>
          <p className="muted-s">Scan with your phone’s camera:</p>
          <input className="search" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
          <div className="actions">
            <button className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
            <button className="btn" onClick={download}>Download QR code</button>
          </div>
        </div>
      </div>
      {local && <p className="warn">This address (localhost) only works on this computer. Put the site online first (e.g. Netlify) so a phone can open it.</p>}
      {!local && !https && <p className="warn">AR needs a secure (https://) address. The 3D view will work on the phone, but AR won’t until the site is on https.</p>}
    </dialog>
  );
}
