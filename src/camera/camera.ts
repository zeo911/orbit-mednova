/**
 * Live camera mode (ported from the old site): the device camera fills the background and the
 * model floats in front of you. On phones the motion sensors turn the 3D camera, so the model
 * stays put in the room while you move around it. On computers the webcam is a backdrop and
 * the usual mouse controls still work.
 *
 * Works on almost any phone or laptop — unlike WebXR AR, which needs ARCore / Quick Look.
 */
import * as THREE from 'three';
import { useStore } from '../store';

/** The phone's orientation as a camera rotation (looking out of the back of the phone). */
export const gyroQ = new THREE.Quaternion();

export const isCoarse = () => matchMedia('(pointer: coarse)').matches;
export const canUseCamera = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;

let stream: MediaStream | null = null;

const zee = new THREE.Vector3(0, 0, 1);
const eul = new THREE.Euler();
const qa = new THREE.Quaternion();
const qFix = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);

function orientToQuat(q: THREE.Quaternion, alpha: number, beta: number, gamma: number, screenAngle: number) {
  eul.set(beta, alpha, -gamma, 'YXZ');
  q.setFromEuler(eul).multiply(qFix).multiply(qa.setFromAxisAngle(zee, -screenAngle));
}

function onOrient(e: DeviceOrientationEvent) {
  const st = useStore.getState();
  // Desktop browsers may fire empty events; ignore them.
  if (!st.camOn || (e.alpha == null && e.beta == null)) return;
  const d = THREE.MathUtils.degToRad;
  const angle = d(screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0);
  orientToQuat(gyroQ, d(e.alpha ?? 0), d(e.beta ?? 0), d(e.gamma ?? 0), angle);
  if (!st.gyro) {
    useStore.setState({ gyro: true });
    document.body.classList.add('gyro');
    st.showToast('Move your phone to look around · drag to turn · pinch to resize', 3200);
  }
}

type IOSOrientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

export async function startCamera() {
  const st = useStore.getState();
  useStore.setState({ camPrompt: false });
  if (st.camOn) return;
  if (!canUseCamera()) {
    st.showToast('The camera needs a secure (https://) address.', 4000);
    return;
  }
  // iPhone (and newer Chrome) ask for motion access; it has to be requested straight from the tap.
  // We listen either way: if access is refused no events arrive and the model just stays draggable.
  const DOE = (typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : undefined) as IOSOrientation | undefined;
  if (DOE?.requestPermission) {
    try { await DOE.requestPermission(); } catch { /* not allowed here */ }
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (e) {
    const blocked = (e as DOMException)?.name === 'NotAllowedError';
    st.showToast(blocked ? 'Camera permission was blocked. Allow it in your browser settings and try again.' : 'Could not open the camera on this device.', 4000);
    return;
  }
  const video = document.getElementById('cam-feed') as HTMLVideoElement | null;
  if (video) {
    video.srcObject = stream;
    try { await video.play(); } catch { /* autoplay is allowed for muted video */ }
    // Front cameras and laptop webcams act like a mirror.
    const facing = stream.getVideoTracks()[0]?.getSettings().facingMode;
    video.classList.toggle('mirror', facing === 'user' || (!facing && !isCoarse()));
  }
  document.body.classList.add('cam-on');
  useStore.setState({ camOn: true, autoRotate: false });
  addEventListener('deviceorientation', onOrient);
  if (!isCoarse()) st.showToast('Camera on. Drag to rotate the model.', 2500);
}

export function stopCamera() {
  removeEventListener('deviceorientation', onOrient);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  const video = document.getElementById('cam-feed') as HTMLVideoElement | null;
  if (video) video.srcObject = null;
  document.body.classList.remove('cam-on', 'gyro');
  useStore.setState({ camOn: false, gyro: false });
}

export const toggleCamera = () => (useStore.getState().camOn ? stopCamera() : startCamera());
export const recenter = () => useStore.setState((s) => ({ recenterN: s.recenterN + 1 }));
