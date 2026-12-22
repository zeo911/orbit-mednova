/**
 * Starting AR:
 *  - Android Chrome / Quest browser → WebXR "immersive-ar" with hit-testing (place the model on a real surface)
 *  - iPhone / iPad Safari          → Apple Quick Look, from a USDZ file built on the fly
 *  - anything else                 → a dialog explaining how to open the page on a phone
 */
import * as THREE from 'three';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { useStore } from '../store';

export interface ArSupport { webxr: boolean; quickLook: boolean }

let support: Promise<ArSupport> | null = null;

export function detectAR(): Promise<ArSupport> {
  support ??= (async () => {
    let webxr = false;
    try { webxr = !!(navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar'))); } catch { webxr = false; }
    let quickLook = false;
    try { quickLook = !webxr && document.createElement('a').relList.supports('ar'); } catch { quickLook = false; }
    return { webxr, quickLook };
  })();
  return support;
}

export async function launchAR() {
  const s = await detectAR();
  if (s.webxr) return startWebXR();
  if (s.quickLook) return launchQuickLook();
  useStore.getState().setArDialog(true);
}

async function startWebXR() {
  const { gl, showToast } = useStore.getState();
  const overlay = document.getElementById('ar-overlay');
  if (!gl || !navigator.xr) return;
  try {
    const session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay'],
      ...(overlay ? { domOverlay: { root: overlay } } : {}),
    });
    gl.xr.setReferenceSpaceType('local');
    await gl.xr.setSession(session);
  } catch (e) {
    console.error(e);
    showToast('Could not start AR on this device.', 3000);
  }
}

export function endWebXR() {
  useStore.getState().gl?.xr.getSession()?.end();
}

/* ----- iPhone / iPad: Quick Look ----- */

let usdzUrl: string | null = null;
let usdzKey = '';

async function exportUSDZ(): Promise<string> {
  const { rig, layers, isolated } = useStore.getState();
  if (!rig) throw new Error('Model not loaded');
  // Rebuild only when what's visible changes.
  const key = JSON.stringify([layers, isolated]);
  if (usdzUrl && key === usdzKey) return usdzUrl;

  const copy = rig.root.clone(true);
  // Separated categories face the screen, not the room, so AR gets the assembled model.
  for (const o of copy.children) if (o.name.startsWith('category-')) o.position.set(0, 0, 0);
  const drop: THREE.Object3D[] = [];
  copy.traverse((o) => {
    // Hidden parts and the hologram skin (a custom shader Quick Look can't show) are left out.
    if ((o as THREE.Mesh).isMesh && (!o.visible || o.userData.layer === 'skin')) drop.push(o);
  });
  drop.forEach((o) => o.removeFromParent());

  const wrap = new THREE.Group();
  copy.position.set(0, 0.47, 0); // stand it on the floor
  wrap.add(copy);
  wrap.scale.setScalar(0.1); // 1 model unit ≈ 10 cm → about life size
  wrap.updateMatrixWorld(true);

  const data = await new USDZExporter().parseAsync(wrap, { quickLookCompatible: true });
  if (usdzUrl) URL.revokeObjectURL(usdzUrl);
  usdzUrl = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'model/vnd.usdz+zip' }));
  usdzKey = key;
  return usdzUrl;
}

async function launchQuickLook() {
  const { showToast } = useStore.getState();
  showToast('Preparing AR model…', 6000);
  try {
    const url = await exportUSDZ();
    const a = document.createElement('a');
    a.rel = 'ar';
    a.href = `${url}#allowsContentScaling=1`;
    a.appendChild(document.createElement('img')); // Safari requires an <img> child for rel="ar"
    document.body.appendChild(a);
    a.click();
    a.remove();
    useStore.setState({ toast: null });
  } catch (e) {
    console.error(e);
    showToast('Could not prepare the AR model on this device.', 3000);
  }
}
