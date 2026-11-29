import * as THREE from 'three';

/**
 * The cut-away clipping plane, shared by the model and the clinic-case objects so both are sliced together.
 * AnatomyModel moves it every frame; when the cut-away is off it is parked far away and clips nothing.
 */
export const cutPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e9);

export function parkCutPlane() {
  cutPlane.set(new THREE.Vector3(0, 1, 0), 1e9);
}
